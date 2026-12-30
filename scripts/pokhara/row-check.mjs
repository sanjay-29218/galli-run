import assert from 'node:assert/strict'
import {boardBoat,row,ashore,docks} from '../../src/pokhara/activities.js'
for(const from of [0,1]){
  const w={water:(x,z)=>x> -1430&&x< -1302}
  const r=boardBoat(0,from)
  const dest=docks[1-from]
  for(let i=0;i<2000&&Math.hypot(r.pos[0]-dest.water[0],r.pos[1]-dest.water[1])>3;i++)row(r,.05,{pull:1},w)
  assert.equal(ashore({...r,v:1},w),null,'cannot step ashore at speed')
  assert.ok(Math.abs(r.v)<=.8,'held stroke slows for the opposite pier')
  row(r,2,{brake:true},w)
  assert.deepEqual(ashore(r,w),dest.ashore)
  const p=r.pos.slice()
  row(r,2,{pull:1},w)
  assert.deepEqual(r.pos,p)
}
const r=boardBoat(),w={water:()=>true,current:()=>[.3,0]}
row(r,2,{},w)
assert.ok(r.pos[0]>docks[0].water[0]+.59)
row(r,2,{pull:1,steer:1},w)
assert.ok(r.turn>.5&&r.v>1)
row(r,20,{pull:1},{water:(x,z)=>z<200&&x< -1295})
assert.ok(r.pos[0]< -1295&&r.pos[1]<200)
console.log('Bidirectional crossings, mooring, drift, steering and shore stop passed')
