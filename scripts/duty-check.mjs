// Jobs and the page's glue, without a browser: taxi duty from the nearest stand, Auto and the
// player's own pin, a job that cannot start.   node scripts/duty-check.mjs
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {newSession} from '../src/session.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {quests} from '../src/quests.js'
import {jobBook} from '../src/jobs-book.js'
import {neighbourhood} from '../src/jobs-story.js'
import {waypoints} from '../src/atlas-route.js'
const node=()=>new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>'':k in o?o[k]:node(),set:(o,k,v)=>(o[k]=v,true),apply:()=>node()})
globalThis.document={getElementById:node,createElement:node,querySelector:node,querySelectorAll:()=>[],addEventListener(){},head:node(),body:node()}
globalThis.addEventListener??=()=>{};globalThis.localStorage??={getItem:()=>null,setItem(){}}
const data=valley(),index=cityIndex(data,places),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),dt=1/30
function game(){
  const session=newSession(data,index),told=[],played=[],notify=t=>told.push(t),way=waypoints(index,session,()=>{},notify)
  const jobs=quests({data,index,graph:session.graph,places,session,world:null,audio:{play:n=>played.push(n)},notify,way,release(){},finish(){},speak:(a,b)=>b&&told.push(b),refresh(){}})
  globalThis.galliChapters(neighbourhood,jobBook)
  const step=(n=1)=>{for(let i=0;i<n;i++){const s=session.state();way.guide(s);jobs.update(dt,session.state())}}
  return {session,way,jobs,told,played,step}
}
const patan=[index.nearest(120,2700)].map(l=>[l.x??120,l.z??2700])[0]
{
  const {session,jobs}=game(),spot=session.spot('taxi',patan,0)
  session.visit(spot.at.slice(0,2),0);session.mount('taxi',spot.at.slice(0,2),spot.heading??0)
  // As takeover.js does it: at the wheel and on duty within one picture.
  assert(jobs.begin('taxi'));const m=jobs.state()
  const here=session.state().pos,other=jobs.list().find(t=>t.id==='taxi').at
  console.log('Taxi duty in Patan: stand',Math.round(far(here,other)),'m away, first stop',Math.round(far(here,m.target)),'m')
  assert(far(here,other)<1500&&far(here,m.target)<2500,'the nearest stand')
}
{
  const {session,way,jobs,told,step}=game()
  assert(jobs.begin('dash-1'));step(3);assert(way.active&&!way.pinned)
  jobs.book.auto();const s=session.state(),bars={throttle:0,steer:0};assert(jobs.state().auto)
  way.guide(s);jobs.book.drive(s,bars,dt);assert(jobs.state().auto)
  way.mark([s.pos[0]+300,s.pos[1]+200],'Mine');assert(way.pinned)
  way.guide(session.state());jobs.book.drive(session.state(),bars,dt)
  assert(!jobs.state().auto&&told.some(t=>/marked a place/.test(t)),'Auto stops for a pin')
  jobs.book.auto();assert(jobs.state().auto&&!way.pinned);step(2);assert(way.active&&!way.pinned,'and brings the way of the job back')
}
{
  const {session,jobs,told,played,step}=game()
  assert(jobs.begin('dash-1'));step(2);jobs.quit()
  told.length=played.length=0;const dismount=session.dismount;session.dismount=()=>null
  assert.equal(jobs.begin('dash-3'),false);step(3);session.dismount=dismount
  assert.deepEqual([told,played.filter(n=>n==='start'),jobs.state()],[['Move to open ground first.'],[],null],'nothing is announced')
}
const failures=[]
// Press E and F between two frames. An old offer must not put a pedestrian on duty.
{
  const {session,jobs,step}=game()
  session.mount('taxi',[-254,205],0);step(10)
  assert.equal(jobs.offer.id,'taxi')
  session.dismount();jobs.begin();step()
  if(jobs.state()&&session.state().ride?.kind!=='taxi')failures.push('fare started without a cab')
}
// Drop the job before its first frame. No opening announcements after cancellation.
{
  const {jobs,step,played,told}=game()
  assert(jobs.begin('steam'));assert(jobs.quit());step()
  if(played.length||told.join()!=='Job dropped.')failures.push('opening after Drop')
}
// Getting off during Auto should leave the player at the vehicle.
{
  const {session,jobs,step}=game()
  assert(jobs.begin('dash-1'));step();jobs.book.auto()
  session.dismount()
  jobs.book.drive(session.state(),undefined,dt);step()
  if(jobs.state().auto||session.state().auto)failures.push('Auto walked away from the job vehicle')
}
assert.deepEqual(failures,[])
console.log('duty rules OK')
