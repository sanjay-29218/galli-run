// sh scripts/pokhara/run scripts/pokhara/swim-check.mjs
// Use the actual Phewa shoreline, piers, excursion hand-off and rescue search.
import assert from 'node:assert/strict'
import {data,index,places} from './real.mjs'
import {newSession} from '../../src/session.js'
import {boardBoat,docks,landings,boardRaft} from '../../src/pokhara/activities.js'
const s=newSession(data,index)
const step=(frames,dir,input)=>{while(frames--)s.step(1/60,dir,input);return s.state()}
for(const [i,dock] of docks.entries()){
  s.visit(dock.ashore,0)
  assert(!step(10).water,dock.name+' landing')
  const excursion=boardBoat(.03,i)
  const q=step(60,null,{excursion})
  assert.equal(q.excursion.kind,'doonga')
  assert(!q.water&&q.breath===1,dock.name+' on board')
}
for(const [i,dock] of landings.entries()){
  s.visit(dock.ashore,0)
  assert(!index.wet(...dock.ashore)&&!step(10).water,dock.name+' ferry landing')
  const q=step(60,null,{excursion:boardRaft(i)})
  assert.equal(q.excursion.kind,'raft')
  assert(!q.water&&q.breath===1,dock.name+' on the ferry')
}
s.visit(docks[0].ashore,0)
s.events.length=0
let q=step(480,[-1,0,4])
assert(q.water?.swimming&&q.pos[0]<-1306,'walk off Barahi Ghat '+q.pos)
assert(s.events.some(([a])=>a==='splash'))
q=step(600,[1,0,4])
assert(!q.water&&q.wet,'back on the ghat '+q.pos)
s.visit([-1340,184],0)
q=step(45)
assert(q.water?.swimming&&q.water.depth>5)
assert(s.jump())
q=step(180)
assert(q.water.under&&q.breath<1&&q.y<-2.2&&!s.ashore())
assert(s.jump())
assert(!step(180).water.under)
assert(s.ashore())
q=step(12)
assert(!q.water&&!index.wet(...q.pos),'rescued to dry land '+q.pos)
s.visit([-1440,300],0)
step(4)
assert(s.jump())
s.events.length=0
q=step(60*22)
assert(q.breath===0&&s.events.some(([a])=>a==='drown'))
s.visit([-1416,235],0)
assert(step(10).water?.swimming)
for(let j=0;j<900&&s.state().water;j++)step(1,[-1,0,4])
q=step(15)
assert(!q.water&&q.wet&&q.pos[0]<=-1429,'climb onto Tal Barahi pier '+q.pos)
console.log('Phewa Lake: three dry landings, rowing, swim from shore, dive, rescue, drowning and island pier')

// Auto cannot start a walk to the airport with the recorder in the river.
const rail=places.find(p=>p.name==='Devi’s Falls').stops[0].slice(0,2)
assert(!index.column(...rail)&&s.free(...rail),'dry recording spot at Devi’s Falls')
s.visit(rail,0)
assert(!step(10).water&&s.go(data.stops[0]),'leave the rail on foot')
