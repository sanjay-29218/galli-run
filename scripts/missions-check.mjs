// Run with --bake after replacing valley.bin. Only the signed lane references
// and distances between stops ship. Re-route everything on an ordinary check.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {valley} from './load.mjs'
import {network,length,field,footpath} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {BIKES} from '../src/ride.js'
import {CARS} from '../src/car.js'
import {CRAFT} from '../src/flight.js'
import {lanePoint} from '../src/missions.js'
import {PRICE} from '../src/economy/prices.js'
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const {nodes,edges}=graph,home=field(graph,data.stops[0]).cost
const begin=performance.now(),bake=process.argv.includes('--bake')
const lane=n=>index.lane(Math.abs(n)-1)
const from=n=>n>0?lane(n).from:lane(n).to,to=n=>from(-n),metres=n=>Math.sqrt(lane(n).d2)
const point=n=>lanePoint(index,n).at
const links=nodes.map(()=>[])
for(let i=0;i<index.laneCount;i++){
  const l=index.lane(i)
  if(l.k<1||l.w<2||!Number.isFinite(home[l.from]))continue
  if(l.way>=0)links[l.from].push(i+1)
  if(l.way<=0)links[l.to].push(-i-1)
}
const clear=[new Map(),new Map()]
function usable(n,car){
  const l=lane(n)
  if(car&&l.w<4)return false
  const memo=clear[+car]
  if(memo.has(l.id))return memo.get(l.id)
  const samples=Math.ceil(metres(n)/1.2)
  let ok=true
  for(let j=0;j<=samples;j++){
    const x=l.a[0]+j*l.dx/samples,z=l.a[1]+j*l.dz/samples
    if(index.inside(x,z,car?.95:.43)){ok=false;break}
  }
  memo.set(l.id,ok)
  return ok
}
// Directed A* over junctions. A leg includes the last half of the
// departure lane and first half of the arrival lane, both in traffic order.
const cost=new Float64Array(nodes.length),via=new Int32Array(nodes.length)
const paths=new Map()
function route(a,b,mode){
  const key=[a,b,mode].join()
  if(paths.has(key))return paths.get(key)
  const root=to(a),end=from(b),car=mode==='cab'||mode==='ring'
  const heap=[]
  function put(n,d,e){
    cost[n]=d;via[n]=e
    const score=d+length(nodes[n],nodes[end])
    let i=heap.length
    while(i){
      const p=(i-1)>>1
      if(heap[p][0]<=score)break
      heap[i]=heap[p];i=p
    }
    heap[i]=[score,d,n]
  }
  cost.fill(Infinity);put(root,0,0)
  while(heap.length){
    const [,d,n]=heap[0],last=heap.pop()
    if(heap.length){
      let i=0
      for(;;){
        let k=2*i+1
        if(k>=heap.length)break
        if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++
        if(heap[k][0]>=last[0])break
        heap[i]=heap[k];i=k
      }
      heap[i]=last
    }
    if(n===end)break
    if(d>cost[n])continue
    for(const e of links[n]){
      const l=lane(e),v=to(e)
      if(mode==='ring'&&l.name!=='Ring Road')continue
      const w=d+metres(e)*(mode==='cab'&&l.k<2?1.45:mode==='gully'&&l.k>1?2:1)
      if(w<cost[v]&&usable(e,car))put(v,w,e)
    }
  }
  if(!Number.isFinite(cost[end]))return null
  const path=[b]
  for(let v=end;v!==root;v=from(via[v]))path.push(via[v])
  path.push(a);path.reverse()
  for(const e of path){
    const l=lane(e)
    assert(edges[from(e)].has(to(e))&&(!l.way||Math.sign(e)===l.way))
  }
  const d=path.reduce((s,e)=>s+metres(e),0)-(metres(a)+metres(b))/2
  paths.set(key,{path,d})
  return paths.get(key)
}
function candidates([x,z],mode,minWidth=5.4){
  const car=mode==='cab'||mode==='ring',out=[]
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)
    for(const l of index.lanesIn(Math.floor(x/64)+i,Math.floor(z/64)+j)){
      if(!Number.isFinite(home[l.from])||l.d2<36||!l.k||l.w<(car?minWidth:2.4))continue
      if(mode==='ring'?l.name!=='Ring Road':mode==='gully'?l.k!==1:mode==='local'?false:!l.name||mode!=='cab'&&l.name==='Ring Road'||/short cut|margaa|hotel|drive|service|boutique|hyatt/i.test(l.name))continue

      for(const s of [1,-1]){
        if(l.way&&l.way!==s)continue
        const n=s*(l.id+1),p=point(n)
        if(length(p,[x,z])>240)continue
        out.push(n)
      }
    }
  return out.sort((a,b)=>length([x,z],point(a))-length([x,z],point(b))).filter(n=>!index.inside(...point(n),car?1.65:.98)&&usable(n,car))
}
const components=[]
function connected(n,car){
  if(!components[+car]){
    const base=from(candidates([-1200,-2050],'ring')[0])
    function flood(back){
      const list=[base],seen=new Set(list)
      for(const v of list)for(const e of back?reverse[v]:links[v]){
        const t=back?from(e):to(e)
        if(!seen.has(t)&&usable(e,car)){seen.add(t);list.push(t)}
      }
      return seen
    }
    const reverse=nodes.map(()=>[])
    for(const out of links)for(const e of out)reverse[to(e)].push(e)
    components[+car]=[flood(false),flood(true)]
  }
  const [out,back]=components[+car]
  return out.has(from(n))&&back.has(to(n))
}
const loops=[
 [[310,-155],[120,-380],[245,-700],[520,-415],[500,-85],[205,250],[32,6]],
 [[4900,-1580],[5240,-1626],[5530,-1640],[5740,-1690],[5500,-2050],[5230,-2070],[4860,-1850]],
 [[1260,3620],[1400,3790],[1590,3920],[1785,4090],[1890,3770],[1840,3480],[1420,3370]],
 [[235,-920],[466,-940],[533,-1140],[255,-1220],[-100,-1070],[-74,-820],[100,-730]],
 [[2830,1530],[3000,1700],[3140,1940],[2830,1950],[2560,1770],[2600,1460],[2760,1140]],
 [[-2690,3198],[-2420,3250],[-1980,3310],[-1510,3290],[-1390,3620],[-1870,3750],[-2490,3630]],
 [[76,340],[345,348],[455,523],[342,782],[100,730],[-157,568],[-167,325]],
 [[827,-797],[1110,-807],[1300,-580],[1050,-368],[810,-350],[613,-460],[575,-740]],
 [[730,3020],[550,2740],[245,2590],[333,2210],[660,2350],[893,2580],[960,2880]],
 [[-1040,-1500],[-1210,-1700],[-1480,-1580],[-1575,-1300],[-1310,-1080],[-1075,-1170],[-795,-1430]]
]
const dashes=[
 [[-100,-450],[336,-178]],
 [[403,-357],[90,-820]],
 [[-450,420],[148,660]],
 [[180,-1120],[486,-545]],
 [[900,3420],[1460,3750]],
 [[-650,-324],[-102,-313]],
 [[-900,650],[-386,991]]
]
const ranks=[[460,345],[880,-765],[4520,797],[3700,-1530],[-2710,1420],[2720,1830],[748,3040],[320,-1270],[1120,1280],[510,670],[3970,2440],[-1210,-2020],[5200,-1620],[1590,4010]]
function trace(anchors,mode,closed=false){
  const sets=anchors.map(p=>candidates(p,mode))
  for(let i=0;i<sets.length;i++)assert(sets[i].length,'no lane '+mode+' '+anchors[i])
  function linked(n){return mode==='ring'||connected(n,false)}
  const path=[sets[0].find(linked)],dist=[]
  assert(path[0],'disconnected start '+anchors[0])
  for(let j=1;j<sets.length+closed;j++){
    let winner,best=Infinity
    const last=path.at(-1),p=point(last),goal=anchors[j%anchors.length]
    for(const b of sets[j]?.slice(0,16)??[path[0]]){
      if(length(p,point(b))<85||!linked(b))continue
      const leg=route(last,b,mode)
      if(!leg)continue
      const u=leg.d+length(goal,point(b))*3+(leg.path[1]===-last||leg.path.at(-2)===-b?135:0)
      if(u<best){best=u;winner=leg}
      if(u<length(p,goal)*1.2)break
    }
    assert(winner,'gap '+mode+' '+p+' to '+goal)
    path.push(winner.path.at(-1));dist.push(Math.round(winner.d))
  }
  if(bake)console.log(mode,path.map(n=>lane(n).name||'-').join(' / '),dist.join())
  return [path,dist]
}
function gates([stops],mode,spacing){
  const out=[stops[0]],ds=[]
  for(let k=1;k<stops.length;k++){
    const {path}=route(stops[k-1],stops[k],mode)
    let d=-metres(path[0])/2
    for(const n of path){
      const m=metres(n)
      d+=m/2
      if(n===path.at(-1)||(d>=spacing&&length(point(n),point(path.at(-1)))>spacing*.62&&m>=3&&!index.inside(...point(n),mode==='ring'?1.65:1))){
        ds.push(Math.round(d));out.push(n);d=0
      }
      d+=m/2
    }
  }
  return [out,ds]
}
const runs=loops.map(a=>trace(a,'momo',true))
// What the arrows show ignores one-way streets, as everybody does: medals go by that length.
const shown=(a,b)=>Math.round(field(graph,from(b)).cost[to(a)]+(metres(a)+metres(b))/2)
const legs=([path,ds])=>ds.map((d,i)=>Math.min(d,shown(path[i],path[i+1])))
const ways=runs.map(legs)
const gullies=dashes.map(a=>gates(trace(a,'gully'),'gully',64))
const circuit=gates(trace([[-2695,1424],[-1200,-2050],[2210,-3840],[3660,-1620],[4490,1010],[3960,2420],[1400,5270],[-860,2370]],'ring',true),'ring',350)
const taxis=ranks.map(p=>{
  const list=candidates(p,'cab').filter(n=>connected(n,true))
  const result=list.find(n=>lane(n).k>=2&&lane(n).name!=='Ring Road')??list[0]
  assert(result,'cab '+p)
  return result
})
if(bake)console.log(taxis.map(n=>[n,lane(n).name,point(n)]))
const fares=taxis.map(a=>taxis.map(b=>a===b?0:Math.round(route(a,b,'cab')?.d||0)))
assert(fares.every(row=>row.filter(Boolean).length===taxis.length-1),'cab ranks disconnected')
// Select public lanes near the story beats. Prefer a through route over
// a dead end which would require turning the vehicle around after a stop.
function story(mode,anchors,minWidth){
  const car=mode==='cab'||mode==='ring'
  const sets=anchors.map(p=>candidates(p,mode,minWidth).filter(n=>connected(n,car)).slice(0,16))
  const path=[],ds=[]
  for(let j=0;j<sets.length;j++){
    let best=Infinity,found
    for(const n of sets[j]){
      const a=path.at(-1),leg=a&&route(a,n,mode)
      if(a&&(!leg||leg.d<28))continue
      const t=anchors[j+1],dir=lanePoint(index,n).heading
      const wrong=t&&Math.cos(Math.atan2(t[0]-point(n)[0],point(n)[1]-t[1])-dir)<-.1
      const score=length(anchors[j],point(n))*4+(leg?.d??0)+(wrong?80:0)+
        (leg&&(leg.path[1]===-a||leg.path.at(-2)===-n)?145:0)
      if(score<best){found=n;best=score}
    }
    assert(found,'No '+mode+' lane near '+anchors[j])
    if(j)ds.push(Math.round(route(path.at(-1),found,mode).d))
    path.push(found)
  }
  if(bake)console.log('story',mode,path.map(n=>[n,...point(n).map(Math.round),lane(n).name]),ds)
  return [path,ds]
}
const firstDrive=story('cab',[[166,280],[506,-193]],5)
const firstRide=story('local',[[-195,238],point(firstDrive[0][0])])
// The last cycling stop must coincide with the car handover, including direction.
firstRide[0][1]=firstDrive[0][0]
firstRide[1][0]=Math.round(route(...firstRide[0],'local').d)
const outings={
  firstRide,firstDrive,
  climb:story('local',[[-2520,3240],[-2930,3290],[-3170,2985],[-3370,2888]]),
  descent:story('local',[[-3360,2960],[-3090,3330],[-2760,3310],[-2390,3240]]),
  kopan:story('local',[[5360,-1830],[5140,-2880],[5420,-4050]]),
  tihar:story('local',[[311,-198],[135,-390],[175,-660],[325,-921]]),
  night:story('cab',[[2790,1985],[1110,1300],[785,753],[650,-870]]),
  bus:story('ring',[[-1155,-2070],[2760,-3750],[3702,-1250],[4000,3015],[1540,5250],[-1430,2310],[-2685,1460]])
}
const hillWay=legs(outings.kopan)
const chapters={
  steam:story('local',[[321,-127],[230,-240],[135,-355],[83,-454]]),
  parcel:story('cab',[[560,595],[595,422],[580,225],[560,-39],[567,-241]]),
  brass:story('cab',[[865,-746],[905,-522],[916,-313],[936,-80]]),
  spark:gates(outings.descent,'local',95).map((a,i)=>a.slice(12,15-i)),
  shower:story('cab',[[2340,1720],[1850,1580],[1270,1330]]),
  lamps:story('cab',[[4000,-1550],[4215,-1610],[4760,-1570],[5175,-1620]])
}
const stops=chapters.parcel[0]
chapters.bus=stops.slice(1).map((b,i)=>route(stops[i],b,'cab').path.slice(1,-1))
const storySource=new URL('../src/jobs-story.js',import.meta.url)
const storyStamp='const chapters='+JSON.stringify(chapters)
if(bake)writeFileSync(storySource,readFileSync(storySource,'utf8').replace(/\/\/ Map bake\n[^]*?\/\/ End bake/,'// Map bake\n'+storyStamp+'\n// End bake'))
else assert(readFileSync(storySource,'utf8').includes(storyStamp),'chapter routes changed, re-bake')
const baked={runs,ways,gullies,circuit,taxis,fares,outings,hillWay}
const source=new URL('../src/missions.js',import.meta.url)
const stamp=Object.entries(baked).map(([k,v])=>'const '+k+'='+JSON.stringify(v)).join('\n')
if(bake){
  writeFileSync(source,readFileSync(source,'utf8').replace(/\/\/ Map bake\n[^]*?\/\/ End bake/,'// Map bake\n'+stamp+'\n// End bake'))
  process.exit()
}
assert(readFileSync(source,'utf8').includes(stamp),'map changed, check routes and re-bake')

import {Batch} from '../src/batch.js'
for(const p of places){
  const batch=new Batch()
  p.draw(batch,true)
  index.shapeOf(batch.data,10)
}
import {createMissions} from '../src/missions.js'
import {pilot} from '../src/jobs-pilot.js'
import {boardUp,flyStep} from '../src/flight.js'
import {pathTo} from '../src/navigation.js'
import {gzipSync} from 'node:zlib'
globalThis.TERRAIN=gzipSync(readFileSync(new URL('../data/terrain.bin',import.meta.url))).toString('base64')
const {rise}=await import('../src/terrain.js?missions')
const options={data,index,graph,places}
const game=(obj={})=>createMissions({...options,save:{get:()=>obj,set:s=>Object.assign(obj,JSON.parse(JSON.stringify(s)))}})
const find=(g,id)=>g.list().find(m=>m.id===id)
const list=game().list()
// Seed only prerequisites. Also exercise the actual handovers below.
function ready(m,save={}){
  save.records={}
  while(m.requires){
    save.records[m.requires]={best:90,medal:'gold'}
    m=list.find(a=>a.id===m.requires)
  }
  return game(save)
}
const mode=m=>m.mode??(m.kind==='taxi'?'cab':m.kind)
for(const [id,sign] of [['climb',1],['kopan',1],['descent',-1]]){
  const m=list.find(m=>m.id===id),gain=rise(...m.steps.at(-1).at)-rise(...m.at)
  console.log(id,'net elevation',gain.toFixed(1),'m')
  assert(gain*sign>15)
}
const linked=l=>Number.isFinite(home[l.from])
const walkLinks=new Map()
function access(p){
  const key=p.join()
  if(walkLinks.has(key))return walkLinks.get(key)
  const near=(x,z)=>index.nearest(x,z,linked)?.d<.48
  const open=(x,z)=>near(x,z)||!index.inside(x,z,.4)&&!!index.push(x,z,.4)
  const anchor=index.closest(...p,linked)
  const approach=footpath(p,open,q=>near(...q),q=>Math.max(0,anchor.d-length(q,p))*.8,60000,.72)
  assert(approach,'no walk from '+p)
  const hit=index.nearest(...(approach.at(-1)??p),linked)
  const result={approach,id:hit.t<.5?hit.lane.from:hit.lane.to}
  walkLinks.set(key,result)
  return result
}
function sidewalk(a,b){
  const u=access(a),v=access(b)
  const path=pathTo(field(graph,v.id),u.id)
  assert.equal(path.at(-1),v.id)
  return [...u.approach,...path.map(i=>nodes[i]),...v.approach.slice().reverse(),b]
}
function verify(m,g=ready(m)){
  assert.equal(g.near(m.at)?.id,m.id,'overlapping start '+m.id)
  let d=0,a=m.lane
  for(const t of [m,...m.steps]){
    const [x,z,y]=t.at
    assert(x>data.bounds[0]+30&&z>data.bounds[1]+30&&x<data.bounds[2]-30&&z<data.bounds[3]-30)
    if(y>0)assert.equal(index.hit(x,z,y,CRAFT[m.vehicle].radius),null,m.id+' at '+t.at)
    else assert(!index.inside(x,z,CARS[m.vehicle]?1.6:.44),'wall '+m.id+' '+t.at)
    if(!t.lane&&y==null)access(t.at)
    if(!t.lane)continue
    const l=lane(t.lane),side=(x-l.a[0])*l.dz-(z-l.a[1])*l.dx
    assert(side*Math.sign(t.lane)>-1e-6&&(!l.way||Math.sign(t.lane)===l.way))
    assert.deepEqual(t.at,point(t.lane))
    if(a===t.lane)continue
    const leg=route(a,t.lane,mode(m))
    assert(leg,m.id+' route '+a+' to '+t.lane)
    d+=leg.d;a=t.lane
  }
  if(m.lane)assert(Math.abs(m.distance-d)<=m.steps.length*.51,m.id+' length '+m.distance+' vs '+d)
}
function check(fn){
  try{fn()}catch(e){console.error(e.message.slice(0,400),e.stack.split('\n').find(l=>l.includes('at ')));process.exitCode=1}
}
for(const m of list)check(()=>verify(m))
assert(find(game(),'flags').steps.length>=38)
console.log('Reachable:',walkLinks.size,'walking approaches,',paths.size,'directed legs.')
const player=(m,pos=m.at)=>({pos,heading:0,speed:0,vehicle:m.vehicle,y:0,airborne:false,crash:0})
const sky={bounds:data.bounds,ground:(x,z)=>index.raised(x,z)??0,roof:index.roof,hit:index.hit}
const clamp=(v,a=-1,b=1)=>Math.min(b,Math.max(a,v))
function fly(g,m,average){
  const {at,heading,give}=g.request,r=boardUp(give,at,0,heading),dt=.1,heli=give==='heli'
  assert.equal(index.hit(...at,0,CRAFT[give].radius),null)
  const p=player(m,r.pos)
  for(let i=0;i<12000&&g.state();i++){
    const s=g.state(),[x,z,y]=s.target,d=length(r.pos,s.target)
    const diff=Math.atan2(x-r.pos[0],r.pos[1]-z)-r.heading,angle=Math.atan2(Math.sin(diff),Math.cos(diff))
    let throttle=1,climb=clamp((y-r.y)/8),steer=clamp(angle*2.5)
    if(heli){
      throttle=m.gold?(average?.59:1):clamp((d-2)/85,0,1)*Math.max(0,Math.cos(angle))
      if(!m.gold&&d<18){throttle=0;steer=0}
      if(s.step===1&&r.y<45)throttle=0
      if(!y)climb=d<40?-1:clamp((110-r.y)/8)
    }else{
      steer=clamp(angle*1.4-r.roll*.38)
      if(s.step>=10)throttle=r.v>46?-.25:.32
      if(s.step===12){climb=-1;throttle=d<235?-1:0}
    }
    const {crash}=flyStep(r,dt,{throttle,steer,climb},sky)
    assert(!crash,'aircraft impact '+m.id+' '+r.pos)
    Object.assign(p,{heading:r.heading,y:r.y,speed:r.v,airborne:!r.landed})
    g.update(dt,p)
  }
  assert(!g.state(),m.id+' stuck '+JSON.stringify(g.state())+' at '+r.pos+' y '+r.y)
}
// Exercise the real Auto controller at frame cadence, independently of the benchmark bot.
for(const m of list.filter(m=>m.kind==='flight')){
  const g=ready(m)
  assert(g.start(m.id))
  const {give,at,heading}=g.request,r=boardUp(give,at,0,heading)
  const p=player(m,r.pos)
  const dt=1/30
  for(let n=0;g.state()&&n<36000;n++){
    const input=pilot(g.state(),r,{})
    for(let i=0;i<2;i++)assert(!flyStep(r,dt/2,input,sky).crash,'Auto crashed '+m.id)
    g.update(dt,Object.assign(p,{heading:r.heading,y:r.y,speed:r.v,airborne:!r.landed}))
  }
  assert(find(g,m.id).done,'Auto stuck '+m.id+' step '+g.state()?.step+' at '+r.pos+' y '+r.y)
  console.log('Auto finished',m.id)
}
// A speed-limited bot. Move along the graph, not as the crow flies.
// Slow for tight bends, brake at hand-offs, accelerate from rest.
function streets(g,m,average,crash=false){
  const p=player(m),v=BIKES[m.vehicle]??CARS[m.vehicle],kind=mode(m)
  const cruise=v?v.top*(average?(m.kind==='ring'?.56:m.vehicle==='cycle'?.51:.45):m.kind==='ring'?.96:.91):average?3.15:4.2
  let a=m.lane
  // Every public approach can add a flag. The complete walk now has
  // more than 100 targets, each of which still has to advance below.
  const maxSteps=Math.max(100,m.steps.length)
  for(let steps=0;g.state()&&steps<maxSteps;steps++){
    const s=g.state(),t=m.steps.find(t=>t.at===s.target)
    let points
    if(!a)points=sidewalk(p.pos,t.at)
    else if(a===t.lane)points=[t.at]
    else{
      // Along the shown route where the medals go by it, else in traffic order.
      if(m.kind==='momo'||/bhaktapur|juju|pottery/.test(m.id))points=pathTo(field(graph,from(t.lane)),to(a)).map(n=>nodes[n])
      else points=route(a,t.lane,kind).path.slice(1).map(n=>nodes[from(n)])
      points.push(t.at);a=t.lane
    }
    const limit=points.map(()=>cruise)
    if(t.slow!=null)limit[points.length-1]=0
    if(v){
      for(let k=points.length-2;k>=0;k--){
        const q=points[k],prev=points[k-1]??p.pos,next=points[k+1],d=length(q,next)
        const cos=((q[0]-prev[0])*(next[0]-q[0])+(q[1]-prev[1])*(next[1]-q[1]))/(length(prev,q)*d||1)
        limit[k]=Math.min(cruise,Math.sqrt(limit[k+1]**2+2*v.brake*d),Math.sqrt(30/Math.max(.02,1-cos)))
      }
    }
    for(let j=0;j<points.length;j++){
      const q=points[j],dist=length(p.pos,q),x=p.pos[0],z=p.pos[1]
      // Allow extra time on climbs. No credit for coasting downhill.
      const uphill=m.id==='kopan'||m.id==='climb'||m.id==='descent'
      const grade=uphill&&dist?Math.max(0,(rise(...q)-rise(x,z))/dist):0
      const max=cruise/(1+grade*(m.vehicle==='cycle'?4:1.2))
      for(let t=0;t<dist;){
        const speed=v?Math.min(max,Math.sqrt(p.speed**2+2*v.accel*1.5),Math.sqrt(limit[j]**2+2*v.brake*(dist-t))):cruise
        const advance=Math.min(1.5,dist-t)
        t+=advance
        p.pos=[x+(q[0]-x)*t/dist,z+(q[1]-z)*t/dist]
        p.speed=speed;p.y=index.level(...p.pos)
        if(crash&&steps===1)p.crash=4
        g.update(advance/speed,p)
        if(!g.state())return
      }
      if(v)p.speed=Math.min(p.speed,limit[j])
    }
    p.pos=t.at;p.speed=limit.at(-1)
    if(t.fight){
      g.update(.2,p);assert(g.state(),'arriving alone cannot win a fight')
      s.defeated=t.fight
    }
    if(t.photo){
      p.heading=t.heading+Math.PI
      g.update(1.2,p);assert(g.state(),'photo facing away')
      p.heading=t.heading
    }
    g.update(t.hold??.04,p)
    if(m.chapter)for(let i=0;i<60&&g.state()?.target===t.at;i++)g.update(.1,p)
    assert(!g.state()||g.state().target!==t.at,'stuck '+m.id+' '+s.step+' '+s.instruction)
  }
}
function play(id,average=false,crash=false){
  const save={},g=ready(list.find(m=>m.id===id),save),m=find(g,id)
  assert(g.start(id));assert(!g.start(id))
  if(m.vehicle)assert.equal(g.request.give,m.vehicle)
  if(m.kind==='flight')fly(g,m,average)
  else streets(g,m,average,crash)
  const done=g.events.find(e=>e[0]==='done')?.[1]
  assert(done,id+' failed '+g.events.at(-1))
  assert(!g.state()&&!g.request&&done.reward>0)
  const again=game(save)
  assert.equal(again.money,g.money)
  if(!m.generated){
    const restored=find(again,id)
    assert(restored.done&&restored.best===done.time&&restored.medal===done.medal)
  }
  if(m.gold)assert.equal(done.medal,average?'bronze':'gold',id+' time '+done.time+' cutoffs '+[m.gold,m.silver,m.bronze])
  return done
}
for(const m of list){
  check(()=>{
    const fast=play(m.id)
    const avg=(m.gold||m.opening||m.intro)&&play(m.id,true)
    console.log(m.id,fast.time,avg?avg.time:'',m.gold?[m.gold,m.silver,m.bronze].join('/'):'')
  })
}
// Every generated combination is assembled solely from the checked, directed
// legs above. Verify the actual output, including continuity through wraparound.
const unique=new Set()
for(let seed=0;seed<500;seed++){
  const g=game({seed,rides:seed,rank:seed%taxis.length}),m=find(g,'special'),taxi=find(g,'taxi')
  assert(m.steps.length>=3&&m.steps.length<=5)
  unique.add(m.steps.map(t=>t.lane).join())
  verify(m,g);verify(taxi,g)
  for(const job of [m,taxi]){
    assert(g.start(job.id));g.quit()
    assert(!g.state()&&!g.request)
  }
}
assert(unique.size>100)
const tutorial={},fresh=game(tutorial)
assert(!fresh.start('firstDrive')&&!fresh.start('descent'))
let start=nodes[data.stops[0]]
for(const id of ['firstWalk','firstRide','firstDrive']){
  const m=fresh.near(start)
  assert.equal(m.id,id)
  assert(fresh.start(id))
  streets(fresh,m,true)
  assert(m.done)
  start=m.steps.at(-1).at
}
assert(find(game(tutorial),'lost').unlocked)
const firstMinutes=Object.values(tutorial.records).reduce((s,r)=>s+r.best,0)/60
console.log('Opening walk, cycle and car',firstMinutes.toFixed(2),'min')
assert(firstMinutes<5&&tutorial.stamps[0])
assert.equal(play('night').reward-play('night',false,true).reward,35)
assert(play('taxi').reward>play('taxi',false,true).reward)
for(const m of list){
  for(let k=0;k<m.steps.length;k++){
    const progress={},g=ready(m,progress),p=player(m)
    const active=find(g,m.id)
    assert(g.start(m.id))
    for(let j=0;j<k&&g.state();j++){
      const s=g.state(),t=active.steps.find(t=>t.at===s.target)
      p.pos=t.at;p.y=t.at[2]??0;p.airborne=p.y>0;p.heading=t.heading??0
      g.update(t.hold??.05,p)
      if(m.chapter)for(let i=0;i<60&&g.state()?.target===t.at;i++)g.update(.1,p)
    }
    assert.equal(g.state()?.step,k+1,m.id+' before quit')
    if(m.chapter){
      const resumed=game(progress)
      assert(resumed.start(m.id))
      assert.equal(resumed.state().step,k+1,m.id+' reload')
      assert.equal(resumed.state().time,k?g.state().since:0)
    }
    g.quit();assert(!g.state()&&!g.request)
  }
}
// Partial collections survive a reload, and replaying a completed journal
// starts at page one. A saved token must never pay twice.
const family=list.filter(m=>m.chapter),diary={money:PRICE.gorkha}
assert.equal(family.length,8)
for(const m of family){
  const run=game(diary)
  assert(run.start(m.id))
  if(m.vehicle==='heli')fly(run,find(run,m.id),true)
  else streets(run,find(run,m.id),true)
  assert(!run.state()&&find(game(diary),m.id).done,m.id+' lost on reload')
}
const shop=game(diary),balance=shop.money,basket=125+180+60+PRICE.gorkha
assert(shop.extra.buy('teal')&&shop.extra.buy('shell')&&shop.extra.buy('sun')&&shop.extra.buy('gorkha'))
assert.equal(shop.money,balance-basket)
assert(shop.extra.buy('gorkha')&&!shop.extra.buy('missing'))
assert.deepEqual(game(diary).extra.wardrobe,shop.extra.wardrobe)
assert.equal(game(diary).money,balance-basket)
assert(!game().extra.buy('gorkha'))
const late=game()
late.start('momo-0');late.update(9999,player(find(late,'momo-0')))
assert(late.state()?.late)
streets(late,find(late,'momo-0'),true)
assert(find(late,'momo-0').done)
// Score a vehicle once, only after passing it, and lose the chain on contact.
const passing=game(),ride=find(passing,'momo-0'),rider=player(ride)
assert(passing.start(ride.id))
rider.speed=8
function overtake(car){
  rider.cars=[car]
  for(const offset of [-4,4]){
    Object.assign(car,{x:rider.pos[0]+2,z:rider.pos[1]+offset,fx:0,fz:-1,speed:5})
    passing.update(.5,rider)
  }
}
const car={}
overtake(car);overtake(car);overtake({})
assert.equal(passing.state().passPay,15)
// A car glimpsed ahead may leave the traffic pool without ever being overtaken.
// The job must not retain it or its route for the rest of the shift.
for(let n=0;n<1000;n++){
  rider.cars=[{x:rider.pos[0]+2,z:rider.pos[1]-4,fx:0,fz:-1,speed:5}]
  passing.update(.01,rider)
}
assert(passing.state().near instanceof WeakMap||passing.state().near.size<500,'retained '+passing.state().near.size+' cars')
rider.crash=1;passing.update(.1,rider)
assert.equal(passing.state().passPay,0)
rider.crash=rider.speed=0
passing.update(36,rider)
assert.equal(passing.state().extra,30)
const journal={},first=game(journal),flag=find(first,'flags').tokens[1],onFoot=player(find(first,'flags'),flag.at)
first.update(.1,onFoot)
const reloaded=game(journal)
reloaded.update(.1,onFoot)
assert.equal(reloaded.money,25)
const previous=find(reloaded,'wonders').score
assert.equal(find(reloaded,'wonders').steps.length,places.length)
assert.deepEqual(new Set(find(reloaded,'wonders').steps.map(s=>s.name)),new Set(places.map(p=>p.name)))
reloaded.start('wonders')
onFoot.pos=reloaded.state().target
reloaded.update(.1,onFoot)
const resumed=game(journal)
resumed.start('wonders')
assert.equal(resumed.state().step,previous+2)
const old=game({flags:Array(38).fill(true),stamps:Array(10).fill(true)})
const oldFlags=find(old,'flags')
assert.equal(oldFlags.score,oldFlags.tokens.filter(t=>t.slot<24||t.site==null).length)
assert(oldFlags.tokens.every(t=>t.site==null||![3,4,6,7,8,9,10,11,12,16,22,32,41,43,44,49,50,52,57,61,64,65,68,69,70,71,72].includes(t.site)))
assert(oldFlags.tokens.some(t=>t.site===67))
console.log(places.length,'album pages,',oldFlags.tokens.length,'prayer flag stops')
assert.equal(find(old,'wonders').score,10)
assert(!find(old,'wonders').done&&old.start('wonders')&&old.state().step===11)
// A collected detour in a pre-expansion journal stays a detour.
const prior=places.slice(0,24).flatMap(p=>p.stops).filter(s=>!['Apron','Grand staircase','Singha Durbar'].includes(s[2])).length
const savedFlags=Array(prior+14).fill(false)
savedFlags[prior]=true
const migrated=find(game({flags:savedFlags}),'flags')
assert.equal(migrated.score,1)
assert(migrated.tokens.at(-6).done)
const retired=Array(find(game(),'flags').slots).fill(false)
const mosqueSlot=places.slice(0,43).flatMap(p=>p.stops).filter(s=>!['Apron','Grand staircase','Singha Durbar'].includes(s[2])).length
retired[mosqueSlot]=retired[mosqueSlot+1]=true
const kept=game({flags:retired,money:50})
assert.equal(find(kept,'flags').score,0)
assert.equal(kept.money,50)
const invalid=[null,'bad',{money:-10,flags:{},records:{steps:{best:-1}}},{seed:NaN,money:Infinity,stamps:'xxx'}]
for(const input of invalid)assert.equal(createMissions({...options,save:{get:()=>input}}).money,0)
const broken=createMissions({...options,save:{get(){throw Error()},set(){throw Error()}}})
assert(broken.start('north'))
broken.update(9999,player(find(broken,'north')))
assert(!broken.state()&&broken.events.at(-1)[0]==='fail')
const g=game(),p=player(find(g,'taxi'),[0,0])
g.update(.1,p)
assert.equal(g.near(p.pos).id,'taxi')
g.start('taxi');assert(!g.request)
g.quit()
g.start('lap');p.vehicle='baagh'
const mark=performance.now()
for(let i=0;i<60000;i++)g.update(.01,p)
const ms=(performance.now()-mark)/60000
assert(g.state()&&ms<.1)
console.log(list.length,'missions, 500 seeds,',unique.size,'distinct chains, update',ms.toFixed(6),'ms, total',((performance.now()-begin)/1000).toFixed(2),'s')

