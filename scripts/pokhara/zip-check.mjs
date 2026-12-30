import assert from 'node:assert/strict'
import {zipline,slide,cable,zipTop,zipEnd} from '../../src/pokhara/activities.js'
const w={ground:(x,z)=>x===zipTop[0]?620:20}
const times=[]
for(const brake of [false,true]){
  const r=zipline(w)
  slide(r,1,{});assert.equal(r.travel,0)
  assert.ok(cable(r,.5)[1]<(r.high+r.low)/2)
  let i=0
  for(;i<2400&&r.phase!=='arrived';i++){
    const prev=r.travel
    slide(r,.05,{go:true,brake:brake&&i<600})
    assert.ok(r.travel>=prev&&r.v<=39)
  }
  assert.equal(r.phase,'arrived')
  assert.ok(Math.hypot(r.pos[0]-zipEnd[0],r.pos[1]-zipEnd[1])<.01)
  assert.equal(r.v,0)
  times.push(i*.05)
}
assert.ok(times[1]>times[0])
console.log('Unassisted and hand-braked runs (s)',times)
