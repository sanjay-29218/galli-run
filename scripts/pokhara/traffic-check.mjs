// Pokhara's traffic without a page: nothing drives through a wall or another car, leaves the road or
// stands for ever; and a car, a bus and a motorbike pass the Bhimsen temple, which stands in the road.
//   scripts/pokhara/run scripts/pokhara/traffic-check.mjs [seconds] [place]     all places side by side
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
const sites={Bhimsen:[1610,-2342],Bazaar:[1665,-2574],Lakeside:[-1066,269],Chipledhunga:[1430,-1500],Prithvi:[1930,-560],Mahendrapul:[1700,-1900],BusPark:[394,968],Airport:[981,1127],Pass:null}
const seconds=+(process.argv[2]||180),only=process.argv[3]
if(!only){
  const names=Object.keys(sites);let bad=0
  await Promise.all([0,1,2,3].map(async()=>{while(names.length){
    const n=names.shift(),c=spawn('nice',[process.execPath,...process.execArgv,process.argv[1],String(seconds),n],{stdio:'inherit'})
    if(await new Promise(r=>c.on('exit',r)))bad++
  }}))
  if(bad)throw Error(bad+' places failed')
  console.log('Traffic of Pokhara passes');process.exit()
}
const {valley}=await import('../load.mjs'),{cityIndex}=await import('../../src/spatial.js'),{network}=await import('../../src/navigation.js'),{within}=await import('../../src/survey.js')
const {places}=await import('../../src/places/index.js'),{footprint,CARS}=await import('../../src/car.js'),{BIKES}=await import('../../src/ride.js'),{createTraffic,intersects}=await import('../../src/traffic.js')
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
if(only==='Pass')await pass()
else{
  const p=sites[only],fps=15,t=createTraffic(null,{data},null,index,graph,data.nodes,false)
  const progress=new Map(),seen=new Set(),kinds=new Set(),marks={}
  let walls=0,overlap=0,out=0,slowest=0,near=0,n=0
  const note=(k,c)=>{(marks[k]??={})[c.kind+' '+Math.round(c.x)+','+Math.round(c.z)]=1}
  for(let i=0;i<seconds*fps;i++){
    t.update(p,0,1/fps,null);t.events()
    const cars=t.inspect()
    for(let j=0;j<cars.length;j++){
      const c=cars[j]
      for(let l=0;l<j;l++)if(intersects(c,cars[l])){overlap++;note('overlap',c)}
      if(c.parked)continue
      n++;seen.add(c.id);kinds.add(c.kind)
      if(Math.hypot(c.x-p[0],c.z-p[1])<60)near++
      const last=progress.get(c.id)
      if(!last||c.i-last.i>=1.2||c.behind)progress.set(c.id,{i:c.i,t:i})
      else if((i-last.t)/fps>slowest){slowest=(i-last.t)/fps;if(slowest>40)note('stuck',c)}
      if(i%4)continue
      const hit=index.nearest(c.x,c.z,l=>l.k>=1&&l.w>=4)
      if(!hit||hit.d>hit.lane.w/2+.05){
        const {lane:l}=c.path[Math.floor(c.i)].v,t=Math.max(0,Math.min(1,((c.x-l.a[0])*l.dx+(c.z-l.a[1])*l.dz)/l.d2))
        if(Math.hypot(c.x-l.a[0]-l.dx*t,c.z-l.a[1]-l.dz*t)>l.w/2+.05){out++;note('out',c)}
      }
      for(const [u,v,r] of footprint({width:c.w*2,length:c.l*2}))if(index.inside(c.x+v*c.fx-u*c.fz,c.z+v*c.fz+u*c.fx,r)){walls++;note('walls',c);break}
    }
  }
  console.log(only.padEnd(13),{cars:+(n/seconds/fps).toFixed(1),near:+(near/seconds/fps).toFixed(2),seen:seen.size,kinds:kinds.size,walls,overlap,out,slowest:+slowest.toFixed(1)},...Object.entries(marks).map(([k,v])=>k+' '+Object.keys(v).slice(0,6).join(' | ')))
  if(!seen.size||walls||out||overlap||slowest>60)process.exitCode=1
}
// The street from the south to the north of the temple and back, driven the way a player does.
async function pass(){
  const {newSession}=await import('../../src/session.js'),{bhimsen}=await import('../../src/pokhara/places/bhimsen.js')
  const s=newSession(data,index,graph),poly=bhimsen.solids[0]
  const inside=(x,z)=>{let w=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>z)!==(d>z)&&x<a+(z-b)*(c-a)/(d-b))w=!w}return w}
  const {lane}=index.nearest(1610.4,-2342.5,l=>l.k>=1&&l.w>=4)
  const ends=[[1604.6,-2333],[1600,-2390]].map(p=>{const h=index.nearest(...p,l=>l.k>=1&&l.w>=4),l=h.lane,t=Math.max(0,Math.min(1,((p[0]-l.a[0])*l.dx+(p[1]-l.a[1])*l.dz)/l.d2));return [l.a[0]+l.dx*t,l.a[1]+l.dz*t]})
  console.log('street',lane.name??'',lane.w,'from',ends.map(p=>p.map(v=>+v.toFixed(1))))
  for(const kind of ['taxi','bus','moto','jeep'].filter(k=>CARS[k]||BIKES[k]))for(const dir of [0,1]){
    const from=ends[dir],to=ends[1-dir],way=graph.route?.(from,to)??[from,to],line=(way.points??way).map(p=>Array.isArray(p)?p:[p.x,p.z]).concat([to])
    const first=line.find(p=>Math.hypot(p[0]-from[0],p[1]-from[1])>6)??to,h=Math.atan2(first[0]-from[0],from[1]-first[1])
    if(s.state().ride){for(let i=0;i<120&&s.state().ride&&!s.dismount();i++)s.step(1/60,undefined,{throttle:0,drift:true})}
    s.mount(kind,from,h)
    let k=0,bumps=0,cut=0,time=0
    for(;time<60*50;time++){
      const q=s.state();while(k<line.length-1&&Math.hypot(line[k][0]-q.pos[0],line[k][1]-q.pos[1])<6)k++
      if(Math.hypot(to[0]-q.pos[0],to[1]-q.pos[1])<5)break
      const want=Math.atan2(line[k][0]-q.pos[0],q.pos[1]-line[k][1]),d=Math.atan2(Math.sin(want-q.heading),Math.cos(want-q.heading))
      s.step(1/60,undefined,{throttle:q.speed>4.5?0:.7,steer:Math.max(-1,Math.min(1,d*2.5))})
      const v=CARS[kind]??BIKES[kind],l=(v.length??2)/2,w=(v.width??.7)/2,r=s.state(),S=Math.sin(r.heading),C=Math.cos(r.heading)
      for(const a of [-l,0,l])for(const b of [-w,w])if(inside(r.pos[0]+S*a+C*b,r.pos[1]-C*a+S*b)){cut++;break}
      for(const e of s.events.splice(0))if(e[0]==='bump')bumps++
    }
    const q=s.state(),left=Math.hypot(to[0]-q.pos[0],to[1]-q.pos[1])
    console.log('  '+kind.padEnd(5),dir?'southwards':'northwards',left<5?(time/60).toFixed(1)+' s':'STUCK at '+q.pos.map(v=>v.toFixed(1)),'bumps',bumps,'in the temple',cut)
    if(left>=5||cut)process.exitCode=1
  }
}
