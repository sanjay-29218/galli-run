// Exercise real substeps and the same storey-specific walls that the player meets.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {newSession} from '../src/session.js'
import {encode,decode} from '../src/net/wire.js'
import {createMissions} from '../src/missions.js'
import {Batch} from '../src/batch.js'
import {sights} from '../src/insides/lookout.js'
import {places} from '../src/places/index.js'
import {tower,X,Z,polar,slot,radial,tread,BASE,DECK} from '../src/insides/dharahara.js'
const data=valley(),index=cityIndex(data,places),game=newSession(data,index)
// Index the horizontal faces by height. Walking a collision surface is
// only useful if a matching tread has actually been drawn underfoot.
const mesh=new Batch(),levels=new Map()
places.find(p=>p.interior===tower).draw(mesh,true)
const V=mesh.data
for(let i=0;i<V.length;i+=30){
  const h=V[i+1]
  if(h!==V[i+11]||h!==V[i+21])continue
  const key=Math.round(h*100)
  if(!levels.has(key))levels.set(key,[])
  levels.get(key).push(i)
}
function drawn([x,z],y){
  const faces=levels.get(Math.round(y*100))??[]
  assert(faces.some(i=>{
    const u=x-V[i],v=z-V[i+2],a=V[i+10]-V[i],b=V[i+12]-V[i+2],c=V[i+20]-V[i],d=V[i+22]-V[i+2]
    const det=a*d-b*c
    if(Math.abs(det)<1e-6)return false
    const t=(u*d-v*c)/det,s=(a*v-b*u)/det
    return t>=-.001&&s>=-.001&&t+s<=1.001
  }),'no tread drawn at '+[x,z,y])
}
for(let i=0;i<=480;i++)drawn(polar(i+.5,3.32),tread(i))
for(let i=0;i<48;i++)drawn(polar(i+.5,6.22),DECK)
for(const v of tower.visitors){
  drawn([v.x,v.z],v.level)
  assert(!index.inside(v.x,v.z,.2,null,v.level))
}
console.log('Dharahara mesh, triangles',V.length/30)

let journal
const save={get:()=>structuredClone(journal),set:v=>journal=structuredClone(v)}
const open=()=>createMissions({index,data,graph:game.graph,save})
const jobs=open()
assert.equal(jobs.tower('climb'),50)
for(let i=0;i<sights.length;i++)assert.equal(jobs.tower(i,sights.length),i===sights.length-1?100:0)
const again=open()
assert.equal(again.tower('climb'),0)
for(let i=0;i<sights.length;i++)assert.equal(again.tower(i,sights.length),0)
assert.equal(again.money,150)
assert.equal(again.tower().length,sights.length)

const state=game.state,dt=1/60
let seed=556,checks=0
const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
function check(){
  const {pos,y,lift,heading}=state()
  const remote=decode(encode({x:pos[0],z:pos[1],y,heading}))
  assert(Math.abs(remote.y-y)<.0051)
  if(lift)return
  assert(!index.inside(...pos,.32,null,y),'in wall at '+pos+' '+y)
  const floor=index.raised(...pos,y)??0
  assert(Math.abs(floor-y)<.5,'lost floor at '+pos+' '+y+' vs '+floor)
  checks++
}
function walk(p,pace=3.8){
  for(let i=0;i<900;i++){
    const {pos,y}=state(),dx=p[0]-pos[0],dz=p[1]-pos[1],d=Math.hypot(dx,dz)
    if(d<.075)return
    game.step(dt,[dx,dz,Math.min(pace,d*30)])
    check()
  }
  const {pos,y}=state()
  assert.fail('stuck at '+pos+' y='+y+' slot '+slot(...pos)+' toward '+p)
}
const rest=()=>{for(let i=0;i<36;i++)game.step(dt)}
const street=[298.5,529]
const path=[street,[298.5,539],[300,549],[316,551],[316,570],[X,585],[X,Z-6],polar(2,3.32)]
assert(index.nearest(...street).d<1)
function stairs(reverse){
  const seen=new Set()
  for(let i=0;i<=480;i++){
    const j=reverse?480-i:i
    const p=polar(j+.5,3.32)
    walk(p)
    const {pos,y}=state()
    assert(Math.abs((index.raised(...pos,y)??0)-tread(j))<.01,'wrong step '+j+' '+y)
    seen.add(tread(j).toFixed(2))
    if(i%7===4){
      const a=random()*Math.PI*2
      game.nudge(1.3*Math.sin(a),1.3*Math.cos(a))
      rest();check();walk(p)
    }
    if(i%56===10){
      const s=state()
      game.visit(s.pos,s.heading,null,s.y)
      assert(Math.abs(state().y-tread(j))<.02)
    }
  }
  assert.equal(seen.size,401)
  rest()
}
function balcony(){
  walk(polar(2,3.32));walk(polar(2,6.22));rest()
  for(let i=0;i<=96;i++){
    const p=polar(2+i/2,6.22)
    walk(p)
    if(i%4===2){
      const a=random()*Math.PI*2
      // Long shoves out at the guard, short ones toward the archways.
      const d=Math.sin(a)*Math.sin((2+i/2)*Math.PI/24)-Math.cos(a)*Math.cos((2+i/2)*Math.PI/24)>0?5:.93
      game.nudge(d*Math.sin(a),d*Math.cos(a))
      rest();check()
      assert(radial(...state().pos)<7&&Math.abs(state().y-DECK)<.01)
      walk(polar(slot(...state().pos),6.22));walk(p)
    }
  }
  rest()
  const s=state()
  game.visit(s.pos,s.heading,null,s.y)
  assert.equal(state().y,DECK);check()
  walk(polar(2,3.32));rest()
}
function lift(from,to){
  const act=tower.acts.find(a=>a.kind==='lift'&&a.y===from)
  assert(game.takeLift(act))
  for(let i=0;i<601&&state().lift;i++){
    game.nudge(1,1);game.step(dt,[1,1,7])
    check()
    if(i===299)assert(Math.abs(state().y-(from+to)/2)<.01)
    if(i<599)assert(state().lift)
  }
  assert(!state().lift)
  assert(Math.abs(state().y-to)<1e-6)
  check()
}
game.visit(street)
for(const p of path)walk(p)
stairs(false);balcony();stairs(true)
walk(polar(2,3.32));rest()
lift(BASE,DECK);balcony();lift(DECK,BASE)
for(const p of path.toReversed())walk(p)
rest();assert(state().y<.2)
console.log('Dharahara OK, both ways, every riser, gallery, lifts, pushes and reloads.',checks,'positions')
