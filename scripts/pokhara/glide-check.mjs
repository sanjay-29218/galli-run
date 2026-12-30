import assert from 'node:assert/strict'
import {glide,tandem,launch,field,liftAt} from '../../src/pokhara/activities.js'
const world={ground:(x,z)=>Math.max(0,620-(z-launch[1])*.38)}
assert.ok(liftAt(world,...launch,10)>1)
assert.ok(liftAt({ground:()=>0,warm:()=>1},0,0,30)>2)
const r=tandem(world)
glide(r,2,{},world)
assert.deepEqual(r.pos,launch)
glide(r,4,{run:true},world)
assert.equal(r.phase,'flying')
glide(r,12,{},world)
assert.ok(Number.isFinite(r.y)&&Number.isFinite(r.roll),'released inputs must stay finite')
const heading=r.heading
glide(r,2,{weight:.5},world)
assert.ok(r.heading>heading&&r.roll<.3)
glide(r,3,{weight:1,spiral:true},world)
assert.ok(r.roll>.9&&r.vy< -3)
for(const hz of [20,60]){
  const t=tandem(world)
  // Hold run to let the tandem pilot guide the approach.
  for(let i=0;i<hz*420&&t.phase!=='landed';i++){
    glide(t,1/hz,{run:true},world)
  }
  console.log(hz,t.pos,t.result)
  assert.ok(t.result?.field&&t.result.soft)
}
