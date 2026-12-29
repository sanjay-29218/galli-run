import {existsSync,readFileSync,statSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {network,field,length,pathTo,walker} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {newSession,PACE,SPRINT} from '../src/session.js'
import {cityIndex} from '../src/spatial.js'
import {BIKES,mountUp,rideStep} from '../src/ride.js'
import {places} from '../src/places/index.js'
import {TILE} from '../src/valley.js'
import {valley} from './load.mjs'
import {three} from '../src/three-kit.js'
import {scenes} from '../src/lobby-views.js'

// The late-loaded fleet receives only the constructors in the shared kit.
const vehicleFiles=new Set()
function checkKit(url){
  if(vehicleFiles.has(url.href))return
  vehicleFiles.add(url.href)
  const source=readFileSync(url,'utf8')
  for(const [,name] of source.matchAll(/\bT\.(\w+)/g))
    assert.ok(Object.hasOwn(three,name)&&three[name]!=null,url.pathname+' needs T.'+name+' in three-kit.js')
  for(const [,path] of source.matchAll(/^\s*(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?['"](\.[^'"]+)['"]/gm))
    checkKit(new URL(path,url))
}
for(const name of ['bikes-pro','cars-pro','big-pro','scooters-pro','fleet-view'])
  checkKit(new URL('../src/'+name+'.js',import.meta.url))

const data=valley(),index=cityIndex(data,places)
const graph=network(data.nodes,data.roads,within(data)), [spawn,shop,goal]=data.stops
// The way to the two stops, as the page shares it between its sessions.
const fields=[field(graph,shop),field(graph,goal)]
assert.ok(data.count>240000);assert.ok(data.roads.length>20000)
// Footprints unpack to sound shapes, in their own map tile.
let seen=0
for(let i=-75;i<=Math.ceil(data.bounds[2]/TILE);i+=3)for(let j=-90;j<105;j+=3)for(const [r,f,dm,,,,n] of data.tile(i,j)){
  assert.ok(dm>0&&r.length>=6&&f.every(k=>k>=0&&k*2<r.length)&&r.every(Number.isFinite));seen++
  if(n>=0){let x=0,z=0;for(let k=0;k<r.length;k+=2){x+=r[k];z+=r[k+1]}assert.ok(Math.floor(x/r.length*.2/TILE)===i&&Math.floor(z/r.length*.2/TILE)===j)}
}
assert.ok(seen>20000)
const a=field(graph,shop), b=field(graph,goal)
assert.ok(Math.abs(a.cost[spawn]-633.89)<.1)
assert.ok(Math.abs(b.cost[shop]-326.53)<.1)
const route=[...pathTo(a,spawn),...pathTo(b,shop).slice(1)]
assert.deepEqual(route,data.route)
assert.equal(route.length,59)
for(const [i,n] of route.entries()) {
  if(!i)continue
  const m=route[i-1]
  const e=graph.edges[m].get(n)
  assert.ok(e)
  assert.ok(data.roads.some(([,,,ns,open])=>open && ns.some((id,j)=>j>0&&(id===n&&ns[j-1]===m||id===m&&ns[j-1]===n))))
}
const dead=a.cost.findIndex(d=>!Number.isFinite(d))
const home=field(graph,shop).cost
// The Ring Road is one connected loop, and its streets lead back to the old town.
const ring=data.roads.filter(r=>r[1]==='Ring Road'&&r[4])
assert.ok(ring.length>80);assert.ok(ring.every(r=>r[3].every(n=>Number.isFinite(home[n]))))
const sectors=new Set(ring.flatMap(r=>r[3]).map(n=>Math.floor((Math.atan2(data.nodes[n][0]-1100,data.nodes[n][1]-600)+Math.PI)/(Math.PI/12))))
assert.ok(sectors.size>=24,'gap in the Ring Road')
for(const fps of [15,24,30,60,120]){
 const session=newSession(data,index,graph,fps===15?undefined:fields)
 assert.ok(session.stamps.every(Number.isFinite))
 assert.equal(session.go(-1),false)
 assert.equal(session.go(dead),false)
 assert.equal(session.go(spawn),false)
 session.run()
 for(let i=0;i<fps;i++)session.step(1/fps)
 const after=session.state()
 assert.ok(Math.abs(after.travel-PACE)<.00001)
 session.run()
 for(let i=0;i<fps;i++)session.step(1/fps)
 assert.deepEqual(session.state().pos,after.pos)
 session.run()
 for(let i=0;i<160*fps;i++)session.step(1/fps)
 const pickup=session.state()
 assert.equal(pickup.phase,1);assert.equal(pickup.auto,false)
 assert.deepEqual(pickup.pos,data.nodes[shop])
 session.run()
 for(let i=0;i<85*fps;i++)session.step(1/fps)
 const delivered=session.state()
 assert.equal(delivered.phase,2);assert.equal(delivered.auto,false)
 assert.equal(delivered.stamps.size,1);assert.ok(Math.abs(delivered.travel-960.426)<.01)
 assert.deepEqual(delivered.pos,data.nodes[goal])
 session.run()
 assert.equal(session.state().phase,0)
 assert.equal(session.state().travel,0)
}
const bonus=newSession(data,index,graph,fields)
assert.equal(bonus.go(bonus.stamps[1]),true)
for(let i=0;i<12000;i++)bonus.step(1/60)
assert.equal(bonus.state().stamps.size,1)
assert.equal(bonus.state().auto,false)
assert.equal(bonus.state().detour,false)
bonus.run()
for(let i=0;i<12000;i++)bonus.step(1/60)
assert.equal(bonus.state().phase,1)
bonus.run()
for(let i=0;i<12000;i++)bonus.step(1/60)
assert.equal(bonus.state().phase,2);assert.equal(bonus.state().stamps.size,0)
const w=walker(graph,spawn)
w.advance(4,a);const p1=w.point()
w.advance(2,field(graph,spawn))
assert.ok(Math.abs(length(p1,w.point())-2)<.0001)
w.advance(2,field(graph,spawn));assert.deepEqual(w.point(),data.nodes[spawn])
// Free movement: go anywhere that is open, never through a wall.
const lawful=([x,z])=>!index.inside(x,z,.27)||index.nearest(x,z)?.d<.46
let seed=+process.env.SEED||7
const random=()=>(seed=seed*16807%2147483647)/2147483647
let offLane=0,trapped=0
for(let trip=0;trip<24;trip++){
 const s=newSession(data,index,graph,fields)
 // Start from a different street each time.
 s.go(route[(trip*2)%50]);for(let i=0;i<12000&&s.state().auto;i++)s.step(1/60)
 let a=random()*6.28,here=s.state().pos
 for(let i=0;i<3600;i++){
  if(i%70===0)a+=(random()-.5)*2.6
  s.step(1/60,[Math.sin(a),-Math.cos(a),SPRINT])
  const p=s.state().pos
  assert.ok(lawful(p),'walked into a wall at '+p)
  assert.ok(length(here,p)<SPRINT/60*1.6+.03,'jumped at '+p)
  here=p;offLane=Math.max(offLane,index.nearest(...p)?.d??99)
 }
 // Every spot must have a way back to the delivery.
 if(s.state().phase<2){const before=s.state().phase;if(s.run()){for(let i=0;i<60000&&s.state().auto;i++)s.step(1/60);assert.equal(s.state().phase,before+1)}else trapped++}
}
assert.ok(offLane>5);assert.equal(trapped,0)
// The whole delivery can be walked by hand, following the arrows.
const hand=newSession(data,index,graph,fields)
for(let i=0;i<30000&&hand.state().phase<2;i++){
 const s=hand.state(),ahead=[s.rail,...hand.route().map(n=>data.nodes[n])]
 let target=ahead.at(-1),left=1.2
 for(let j=1;j<ahead.length;j++){const d=length(ahead[j-1],ahead[j]);if(d>=left){target=[ahead[j-1][0]+(ahead[j][0]-ahead[j-1][0])*left/d,ahead[j-1][1]+(ahead[j][1]-ahead[j-1][1])*left/d];break}left-=d}
 hand.step(1/60,[target[0]-s.pos[0],target[1]-s.pos[1],PACE])
}
assert.equal(hand.state().phase,2);assert.ok(hand.state().stamps.size<=1)
// Furniture is solid but never traps the player.
const crate=newSession(data,index,graph,fields),from=crate.state().pos
crate.obstacles=()=>[[from[0]+2,from[1],.5]]
for(let i=0;i<180;i++)crate.step(1/60,[1,0,PACE])
assert.ok(length(crate.state().pos,[from[0]+2,from[1]])>.78)
// Bikes: every kind reaches speed, stays out of walls and can always be left.
let quickest=0,crashes=0
for(const kind of Object.keys(BIKES)){
 const top={}
 for(let trip=0;trip<8;trip++){
  const s=newSession(data,index,graph,fields)
  s.go(route[(trip*7)%50]);for(let i=0;i<12000&&s.state().auto;i++)s.step(1/60)
  s.mount(kind,s.state().pos,random()*6.28)
  let steer=0,throttle=1,drift=false,boost=false
  for(let i=0;i<2700;i++){
   if(i%45===0){steer=(random()-.5)*2;throttle=random()<.85?1:-1;drift=random()<.15;boost=random()<.3}
   const before=s.state().pos
   s.step(1/60,undefined,{steer,throttle,drift,boost})
   const {pos,speed}=s.state()
   assert.ok(pos.every(Number.isFinite))
   assert.ok(!index.inside(...pos,.15)||index.nearest(...pos)?.d<.6,kind+' rode into a wall at '+pos)
   assert.ok(length(before,pos)<BIKES[kind].boost/60*2+.1,kind+' jumped at '+pos)
   assert.ok(speed<=BIKES[kind].boost+.5)
   top[kind]=Math.max(top[kind]??0,speed)
  }
  crashes+=s.events.filter(e=>e[0]==='bump').length
  const parked=s.dismount();assert.equal(parked.kind,kind);assert.equal(s.state().ride,null)
  assert.ok(s.free(...s.state().pos)||length(s.state().pos,parked.pos)<.01)
 }
 quickest=Math.max(quickest,top[kind])
}
assert.ok(quickest>12);assert.ok(crashes>10)
// Straight-line numbers in the open, with nothing in the way.
for(const [kind,k] of Object.entries(BIKES)){
 const r=mountUp(kind,[0,0],0);let t=0
 while(r.v<k.top*.9&&t<20){rideStep(r,1/60,{throttle:1},(x,z)=>[x,z]);t+=1/60}
 assert.ok(t<9,kind+' is slow off the line: '+t);const at=r.pos[1]
 for(t=0;r.v>.3&&t<9;t+=1/60)rideStep(r,1/60,{throttle:-1},(x,z)=>[x,z])
 assert.ok(at-r.pos[1]<32,kind+' needs too long to stop')
}
// Hand-built places: solid shapes, sensible arrival points, and stairs one can climb.
for(const p of places){
 for(const poly of p.solids??[])assert.ok(poly.length>2&&poly.every(q=>q.length>=2&&q.slice(0,2).every(Number.isFinite)),p.name)
 for(const [x,z] of p.stops??[]){
  const s=newSession(data,index,graph,fields);s.visit([x,z])
  assert.ok(length(s.state().pos,[x,z])<1.5,p.name+' arrival is blocked at '+[x,z])
  let moved=0
  for(let a=0;a<8;a++){s.visit([x,z]);for(let i=0;i<120;i++)s.step(1/60,[Math.sin(a*.785),-Math.cos(a*.785),PACE]);moved=Math.max(moved,length(s.state().pos,[x,z]))}
  assert.ok(moved>4,p.name+' arrival is boxed in')
 }
}
// A jump goes up and comes back down.
const hop=newSession(data,index,graph,fields);assert.ok(hop.jump());let peak=0
for(let i=0;i<120;i++){hop.step(1/60);peak=Math.max(peak,hop.state().y)}
assert.ok(peak>.5&&peak<1.2);assert.equal(hop.state().y,0);assert.equal(hop.state().airborne,false)
// The one file with everything inside, once it has been built.
const page=process.env.GALLI_OUT||'dist/Galli-Run.html',built=!!process.env.GALLI_OUT||existsSync(page)
if(built){
  const file=readFileSync(page)
  assert.ok(file.length<64000000)
  assert.doesNotMatch(file.toString(),/<script[^>]+src=|<link rel="stylesheet"/)
  for(const {id} of scenes){
    const name='scene-'+id+(id==='first'?'':'-small'),data=readFileSync('assets/lobby/'+name+'.avif')
    const prefix=id==='first'?'data:image/avif;base64,':`id="p-lobby-${name}">`
    assert.ok(file.includes(prefix+data.toString('base64')),'missing or incomplete scene: '+id)
  }
}else console.log('NOT CHECKED: the built page, for there is none in dist/')
console.log('OK:',data.count,'buildings, Ring Road loop, 59 route nodes, movement at 5 rates, detour, stamps, free walking, solid walls, jumping, riding,',places.length,built?'places, offline file':'places')
