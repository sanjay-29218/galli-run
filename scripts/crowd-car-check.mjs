// People and what stops them, in the whole game (whole-game.mjs).
// `car`: the player sits in a car that stands, or creeps, in a walker's way. Nobody walks
// through it, and nobody stands inside it for longer than it takes to step out.
// `post`: walkers beside their line meet a post that the line itself misses. The line may not
// walk on without them: within half a minute everybody is on their way again.
// `heli`: a helicopter stands in a street, left or with the player in it, or comes down on a car.
// `kerb`: somebody stands at the kerb where a walker comes along: past them or back, not nose to nose.
import {boot,root} from './whole-game.mjs'
const {BOUNDS}=await import('../src/vehicle-bounds.js'),{solid,streetObstacleHit}=await import('../src/streets-edge.js')
const part=process.argv[2]??'all',faults=[],{hypot,sin,cos,atan2,abs,min}=Math
const spots=[[-3581,2341],[899,-1471],[-297,228]]
let pictures=0
const run=async(s,each)=>{for(let n=0;n<s*30;n++){await root.pass(1000/30);pictures++;if(each?.(n/30)===false)return}}
const walkers=(g,near,far)=>{
  const p=g.session.state().pos
  return g.world.list.filter(w=>w.live&&w.at&&!w.still&&!w.job&&!w.reaction&&!w.cross&&!w.dead&&hypot(w.at[0]-p[0],w.at[1]-p[1])>near&&hypot(w.at[0]-p[0],w.at[1]-p[1])<far)
    .sort((a,b)=>hypot(a.at[0]-p[0],a.at[1]-p[1])-hypot(b.at[0]-p[0],b.at[1]-p[1]))
}
if(part==='all'||part==='car'){
  let tries=0,met=0,worst=0,longest=0
  for(const [i,at] of spots.entries()){
    const g=await boot({seed:70+i,start:[...at,0]});await run(4)
    for(let k=0;k<8;k++){
      const w=walkers(g,2,45).filter(w=>{
        const x=w.at[0]+sin(w.yaw)*4,z=w.at[1]-cos(w.yaw)*4
        return !g.index.inside(x,z,1.2)&&!g.world.cars().some(c=>hypot(c.x-x,c.z-z)<7)&&!g.world.list.some(o=>o.live&&o.at&&hypot(o.at[0]-x,o.at[1]-z)<2.6)
      })[k%3]
      if(!w){await run(2);continue}
      // Across their path or along it, four metres ahead.
      const pos=[w.at[0]+sin(w.yaw)*4,w.at[1]-cos(w.yaw)*4],heading=w.yaw+(k%2?Math.PI/2:Math.PI)
      if(g.session.state().ride)g.session.dismount()
      g.session.mount('sedan',pos,heading,g.index.level(...pos));tries++
      const creep=k%4===1?1.3:0,since=new Map();let near=false
      await run(9,()=>{
        const s=g.session.state();if(!s.ride)return false
        s.ride.v=creep
        const b=BOUNDS.sedan,u=sin(s.heading),v=-cos(s.heading)
        for(const o of g.world.list){
          if(!o.live||!o.at||o.dead||o.reaction||o.fight||o.entry||o.job?.seat){since.delete(o);continue}
          const x=o.at[0]-s.pos[0]-u*b.offset,z=o.at[1]-s.pos[1]-v*b.offset
          const d=min(b.l-abs(x*u+z*v),b.w-abs(z*u-x*v))
          if(d>-.7)near=true
          if(d>.15){const t=(since.get(o)??0)+1/30;since.set(o,t);worst=Math.max(worst,d);longest=Math.max(longest,t)}else since.delete(o)
        }
      })
      met+=near
    }
  }
  console.log(`car: ${tries} stops in somebody's way, ${met} met, longest inside ${longest.toFixed(2)} s, deepest ${worst.toFixed(2)} m`)
  if(met<6)faults.push(`only ${met} meetings: nothing was tested`)
  if(longest>.7)faults.push(`somebody stands ${longest.toFixed(1)} s inside the player's car`)
}
if(part==='all'||part==='post'){
  let planted=0,left=0,longest=0
  for(const [i,at] of spots.entries()){
    const g=await boot({seed:80+i,start:[...at,0]});await run(4)
    const held=new Map()
    for(const w of walkers(g,3,40).slice(0,8)){
      const u=sin(w.yaw),v=-cos(w.yaw),side=planted%2?1:-1,off=[-v*side*.45,u*side*.45]
      const q=[w.at[0]+off[0],w.at[1]+off[1]],post=[q[0]+u*.9+off[0]*.55,q[1]+v*.9+off[1]*.55]
      if(g.index.inside(...q,.3)||streetObstacleHit(...q,.3)||g.world.list.some(o=>o!==w&&o.live&&o.at&&hypot(o.at[0]-post[0],o.at[1]-post[1])<.7))continue
      w.off2=off;w.rest=3;solid(post,.18);solid([q[0]+u*.9,q[1]+v*.9],.05);planted++;held.set(w,{at:[...w.at],t:0})
    }
    await run(32,()=>{
      for(const [w,h] of held){
        if(!w.live){held.delete(w);continue}
        if(w.still||w.reaction||w.job||hypot(w.at[0]-h.at[0],w.at[1]-h.at[1])>.4){h.at=[...w.at];h.t=0;continue}
        h.t+=1/30;longest=Math.max(longest,h.t)
        if(process.env.LOUD&&Math.floor(h.t/3)!==Math.floor((h.t-1/30)/3))console.log(`  ${h.t.toFixed(0)} s ${w.kind} at ${w.at.map(v=>v.toFixed(2))}, line ${w.pos.map(v=>v.toFixed(2))}, off ${w.off2?.map(v=>v.toFixed(2))}, held ${w.held?.toFixed(1)}, turns ${w.turns?.toFixed(1)}, pace ${w.pace?.toFixed(2)}, lost ${w.lost?.toFixed(2)}, waiting ${!!w.waiting}, aside ${JSON.stringify(w.aside)}, rest ${w.rest?.toFixed(1)}, yaw ${w.yaw.toFixed(2)}`)
      }
    })
    left+=[...held.values()].filter(h=>h.t>8).length
  }
  console.log(`post: ${planted} walkers beside a post, ${left} still leaning at the end, longest ${longest.toFixed(1)} s`)
  if(planted<10)faults.push(`only ${planted} posts: nothing was tested`)
  if(longest>10)faults.push(`somebody stands ${longest.toFixed(0)} s before a post they could walk round`)
}
if(part==='all'||part==='kerb'){
  let pairs=0,longest=0
  for(const [i,at] of [...spots,[3181,-1486]].entries()){
    const g=await boot({seed:90+i,start:[...at,0]});await run(4)
    const held=new Map(),used=new Set()
    for(const w of walkers(g,3,48).filter(w=>w.kerb)){
      const o=g.world.list.find(o=>o!==w&&o.live&&!o.job&&!o.child&&!used.has(o)&&!held.has(o)&&o.at&&hypot(o.at[0]-w.at[0],o.at[1]-w.at[1])>4)
      if(used.has(w)||!o)continue
      // The walker close to the edge of the road, the other one a small step ahead on the inside:
      // there is no room to give way but the road.
      const [a,b]=g.data.nodes[w.a],l=hypot(w.dx,w.dz),c=[a+w.dx/l*w.t,b+w.dz/l*w.t],k=(w.kerb+.36)/abs(w.off),n=[(w.pos[0]-c[0])/abs(w.off),(w.pos[1]-c[1])/abs(w.off)]
      const pos=[c[0]+n[0]*(w.kerb+.36),c[1]+n[1]*(w.kerb+.36)],u=sin(w.yaw),v=-cos(w.yaw),q=[pos[0]+u*.24+n[0]*.11,pos[1]+v*.24+n[1]*.11]
      if(g.index.inside(...q,.25)||streetObstacleHit(...q,.27)||hypot(pos[0]-w.pos[0],pos[1]-w.pos[1])>1.5)continue
      w.off*=k;w.pos=pos;w.at=[...pos];w.shove=w.base=null;w.goal=null;w.until=60
      o.still=true;o.stuck=false;o.aside=o.cross=o.companion=null;o.pos=[...q];o.at=[...q];o.shove=null;o.base=null;o.off2=[0,0];o.newPose=true
      used.add(o);used.add(w);pairs++;held.set(w,{at:[...w.at],t:0})
    }
    await run(28,()=>{
      for(const [w,h] of held){
        if(!w.live){held.delete(w);continue}
        if(w.still||w.reaction||w.job||hypot(w.at[0]-h.at[0],w.at[1]-h.at[1])>.4){h.at=[...w.at];h.t=0;continue}
        h.t+=1/30;longest=Math.max(longest,h.t)
      }
    })
  }
  console.log(`kerb: ${pairs} walkers met somebody standing, longest wait ${longest.toFixed(1)} s`)
  if(pairs<10)faults.push(`only ${pairs} pairs: nothing was tested`)
  if(longest>10)faults.push(`somebody waits ${longest.toFixed(0)} s in front of a person who stands`)
}
if(part==='all'||part==='heli'){
  let cars=0,people=0,near=0,longest=0,on=0,tries=0
  for(const [i,at] of [[3181,-1486],[-2707,1423],[899,-1471],[-297,228]].entries()){
    const g=await boot({seed:60+i,start:[...at,0]});await run(3)
    const p=g.session.state().pos,since=new Map()
    // In the lane of the next vehicle, or of a walker where nothing drives.
    const c=g.world.cars().filter(c=>!c.parked&&c.speed>2&&hypot(c.x-p[0],c.z-p[1])<60).sort((a,b)=>hypot(a.x-p[0],a.z-p[1])-hypot(b.x-p[0],b.z-p[1]))[0],w=walkers(g,4,40)[0]
    const pos=c?[c.x+c.fx*16,c.z+c.fz*16]:[w.at[0]+sin(w.yaw)*4,w.at[1]-cos(w.yaw)*4],turn=(c?atan2(c.fx,-c.fz):w.yaw)+1.1
    if(i%2)g.world.air.park('heli',...pos,g.index.level(...pos),turn);else g.session.mount('heli',pos,turn,g.index.level(...pos))
    const u=sin(turn),v=-cos(turn),body=(x,z,r)=>{const t=Math.max(-1.33,min(1.96,(x-pos[0])*u+(z-pos[1])*v));return hypot(x-pos[0]-t*u,z-pos[1]-t*v)-.92-r}
    await run(30,t=>{
      if(t<1.5)return
      for(const o of [...g.world.list.filter(o=>o.live&&o.at&&!o.dead&&!o.reaction),...g.world.cars()]){
        const d=o.at?body(...o.at,0):Math.min(...[-1,-.5,0,.5,1].map(k=>body(o.x+o.fx*k*(o.l-o.w),o.z+o.fz*k*(o.l-o.w),o.w)))
        if(d<1.5)near++
        if(d<-.3){const t=(since.get(o)??0)+1/30;since.set(o,t);longest=Math.max(longest,t);if(t>.5&&t<.55)o.at?people++:cars++}else since.delete(o)
      }
    })
    // Down on a car that stands.
    const jeep=[pos[0]+40,pos[1]+40];g.world.traffic.park('jeep',...jeep,.4)
    if(g.session.state().ride)g.session.dismount()
    g.session.mount('heli',jeep,.4,g.index.level(...jeep)+7);tries++
    root.send(document.activeElement,'keydown',{code:'ShiftLeft',key:'Shift',repeat:false});await run(6);root.send(document.activeElement,'keyup',{code:'ShiftLeft',key:'Shift'})
    const s=g.session.state();if(s.ride&&s.y-g.index.level(...s.pos)<1.2&&hypot(s.pos[0]-jeep[0],s.pos[1]-jeep[1])<1.6)on++
  }
  console.log(`heli: ${near} looks at somebody beside it, ${cars} vehicles and ${people} people drove or walked through it (${longest.toFixed(1)} s), ${on} of ${tries} came down inside a jeep`)
  if(near<20)faults.push('nobody came near the helicopter: nothing was tested')
  if(cars+people)faults.push(`${cars} vehicles and ${people} people go through a helicopter in the street`)
  if(on)faults.push(`${on} helicopters stand inside a jeep`)
}
for(const f of faults)console.log('FAULT '+f)
console.log(`${pictures} pictures`)
console.log(faults.length?'FAIL':'ok')
process.exit(faults.length?1:0)
