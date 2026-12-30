// One purse and wardrobe, two sets of jobs: an old Kathmandu save goes to Pokhara and back.
//   node scripts/pokhara/save-check.mjs
import assert from 'node:assert/strict'
import {lakeSave} from '../../src/pokhara/save.js'
const box={},key='galli-run-1'
globalThis.localStorage={getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=String(v)}}
const read=()=>JSON.parse(box[key])
const old={money:1234,seed:7,rides:12,rank:3,wardrobe:{owned:['topi'],worn:'topi'},records:{roof:88},flags:5,stamps:[true,false]}
box[key]=JSON.stringify(old)
const lake=lakeSave(key),first=lake.get()
assert.equal(first.money,1234);assert.deepEqual(first.wardrobe,old.wardrobe)
assert.equal(first.records,undefined);assert.equal(first.stamps,undefined);assert.equal(first.seed,undefined)
lake.set({...first,money:1500,records:{race:201},stamps:[true],wardrobe:{owned:['topi','boots'],worn:'boots'}})
const home=read()
assert.equal(home.money,1500);assert.deepEqual(home.records,{roof:88});assert.deepEqual(home.stamps,[true,false]);assert.equal(home.rank,3)
assert.equal(home.wardrobe.worn,'boots')
// Kathmandu writes the whole object it read (src/missions.js) and must keep what is Pokhara's.
box[key]=JSON.stringify({...home,money:900,records:{...home.records,momo:70}})
const again=lakeSave(key).get()
assert.equal(again.money,900);assert.deepEqual(again.records,{race:201});assert.deepEqual(again.stamps,[true])
// Nothing saved, or something broken.
delete box[key];assert.equal(lakeSave(key).get().money,undefined)
box[key]='{';lakeSave(key).get()
console.log('Old save, both ways and an empty one passed')
const garage={cars:[{kind:'chari',city:'kathmandu'}],given:['scooter'],start:{city:'kathmandu',id:'room'}}
box[key]=JSON.stringify({...old,wardrobe:{owned:['teal','scooter']},economy:{...garage,owned:['down']}})
const visit=lake.get()
assert.deepEqual(visit.wardrobe.owned,['teal'])
assert.equal(visit.economy.cars,undefined)
const local={cars:[{kind:'taxi',city:'pokhara'}],given:['taxi'],start:{city:'pokhara',id:'flat'}}
lake.set({...visit,wardrobe:{owned:['teal','taxi']},economy:{...visit.economy,...local,owned:['down','kurta']}})
assert.deepEqual(read().wardrobe.owned,['teal','scooter'])
assert.deepEqual(read().economy,{...garage,owned:['down','kurta']})
assert.deepEqual(lake.get().wardrobe.owned,['teal','taxi'])
assert.deepEqual(read().pokhara.economy,local)
console.log('Garage, old shop keys and home starts stay in the respective city')
