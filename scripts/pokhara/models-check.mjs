import assert from 'node:assert/strict'
import {Batch} from '../../src/batch.js'
import {tandem,boardBoat,zipline} from '../../src/pokhara/activities.js'
import {canopy,rider,hull,oars,trolley,wire,trestles,plank} from '../../src/pokhara/activity-models.js'
const w={ground:x=>x< -2000?620:0}
for(const r of [tandem(w),boardBoat(),zipline(w)]){
  const b=new Batch()
  if(r.kind==='doonga'){hull(b);oars(b,r)}
  if(r.kind==='zip'){wire(b,r);trolley(b)}
  if(r.kind==='tandem'){r.phase='flying';canopy(b);rider(b,r,false)}
  rider(b,r)
  assert.ok(b.data.buffer.subarray(0,b.data.length).every(Number.isFinite))
  console.log(r.kind,b.data.length/30)
}

for(const draw of [trestles,plank]){
  const b=new Batch()
  draw(b)
  const v=b.data.buffer.subarray(0,b.data.length)
  assert.ok(v.length&&v.length<300*30&&v.every(Number.isFinite))
  console.log(draw.name,v.length/30)
}
