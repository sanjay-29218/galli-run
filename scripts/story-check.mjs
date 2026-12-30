// The long story without a page: first its texts, choices, people and places, then every chapter
// ridden, walked, flown and followed to its end with the real session and vehicles.
//   node scripts/story-check.mjs [chapter,…] [--texts] [--trace] [--other]
// --other takes the second choice everywhere. No traffic and no people; the scenes are answered at once.
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network,footpath} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {typeOf,spec} from '../src/vehicles.js'
import {waypoints} from '../src/atlas-route.js'
import {autoDrive,ahead as along} from '../src/jobs-drive.js'
import {pilot} from '../src/jobs-pilot.js'
import {createStory,track} from '../src/story/rules.js'
import {chapters,people} from '../src/story/chapters.js'
import {places as placesFor} from '../src/story/spots.js'
import {paths} from '../src/story/paths.js'
const args=process.argv.slice(2),only=args[0]&&!args[0].startsWith('--')?args[0].split(','):null,trace=args.includes('--trace'),other=args.includes('--other')?1:0
const places5=(...a)=>placesFor(session,index,...a)
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),bad=[],say=(...a)=>console.log(...a)
const wrong=(...a)=>{bad.push(a.join(' '));say('WRONG',...a)}
globalThis.document={getElementById:()=>null}
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data)),session=newSession(data,index,graph)

// ---- texts, choices, people
{
  const keys={},used=new Set(),moves=new Set(['namaste','wave','thumb','laugh','clap','shrug','point','facepalm','dance','sit','pray','selfie','angry'])
  let words=0,lines=0,scenes=0,goals=0
  for(const c of chapters)for(const b of c.beats)if(b.pick)keys[b.pick.key]=b.pick.options.map(o=>o[0])
  for(const c of chapters)for(const b of c.beats){if(b.key)keys[b.key]=[true,false];if(b.care)keys[b.care]=[100,40]}
  // Every text under every value of every choice, one after another.
  const states=[Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,v[0]]))]
  for(const [k,v] of Object.entries(keys))states.push({...states[0],[k]:v[1]},{...Object.fromEntries(Object.entries(keys).map(([k,v])=>[k,v[1]])),[k]:v[0]})
  const watch=o=>new Proxy(o,{get:(t,k)=>{if(typeof k==='string'){used.add(k);if(!(k in keys))wrong('unknown choice',k)}return t[k]}})
  const ids=new Set()
  for(const c of chapters){
    if(ids.has(c.id))wrong(c.id,'twice');ids.add(c.id)
    if(!c.blurb||c.blurb.length>130)wrong(c.id,'blurb',c.blurb?.length)
    for(const [i,b] of c.beats.entries()){
      const where=c.id+' '+i
      b.scene?scenes++:goals++
      if(b.pick)for(const [,label,reply] of b.pick.options)if(!label||label.length>70||!reply||reply.length>130)wrong(where,'choice text',label)
      for(const s of states){
        const w=watch(s),v=x=>typeof x==='function'?x(w):x
        if(b.if)b.if(w)
        const names=[...(b.cast??[]),...(b.extra?v(b.extra):[])]
        if(names.length>5||new Set(names).size!==names.length)wrong(where,'cast',names)
        for(const n of names)if(!people[n])wrong(where,'nobody called',n)
        for(const l of [...(b.lines??[]),...(b.talk??[]),...(b.line?[b.line]:[])]){
          const who=v(l[0]),t=v(l[1])
          if(s===states[0]){lines++;words+=t.split(/\s+/).length}
          if(t.length>150)wrong(where,'long line',t.length,t)
          if(b.scene&&t&&who!=='You'&&!names.includes(who))wrong(where,who,'speaks and is not there')
          if(!b.scene&&!people[who]&&!['You','Customer','Neighbour'].includes(who))wrong(where,'who is',who)
          if(l[2]&&!moves.has(l[2]))wrong(where,'gesture',l[2])
        }
      }
      if(!b.scene&&!v0(b.say))wrong(where,'no instruction')
    }
    const last=c.beats.at(-1);if(!last.scene&&c.id!=='gate')wrong(c.id,'does not end with a scene')
  }
  for(const k in keys)if(!used.has(k))wrong('choice',k,'has no consequence')
  say(chapters.length,'chapters,',scenes,'scenes,',goals,'goals,',lines,'lines,',words,'words,',Object.keys(keys).length,'things that count later')
}
function v0(x){return typeof x==='function'?x({}):x}

// ---- places: dry, outside walls, on the connected streets or a short walk from them
const net=session.state().field.cost
const joined=l=>Number.isFinite(net[l.from])&&graph.edges[l.from].has(l.to)
for(const c of chapters){
  const all=[['start',c.at],...c.beats.flatMap((b,i)=>[b.go,b.from,b.at].filter(Boolean).map(p=>[i,p,b]))]
  for(const [i,p,b] of all){
    if(b?.on==='heli')continue
    const hit=index.closest(p[0],p[1],joined),q=[hit.lane.a[0]+hit.lane.dx*hit.t,hit.lane.a[1]+hit.lane.dz*hit.t],d=far(p,q)
    if(index.wet(...p))wrong(c.id,i,'in water',p)
    if(index.inside(p[0],p[1],.2)&&d>1)wrong(c.id,i,'in a wall',p,'street',q.map(Math.round))
    if(d>(b?.on?7:28))wrong(c.id,i,Math.round(d)+' m from a street',p,'→',q.map(Math.round),hit.lane.name)
  }
}
for(const name in paths){
  const t=track(name);let blocked=0
  for(let m=0;m<t.length;m+=2){const p=t.point(m);if(index.inside(p[0],p[1],.05)&&!(index.nearest(p[0],p[1])?.d<.5))blocked++}
  if(blocked)wrong('way',name,blocked,'points in walls')
}

if(!args.includes('--texts')){
  const saved={}
  let story=createStory({chapters,saved,save:o=>Object.assign(saved,JSON.parse(JSON.stringify(o)))})
  for(const [i,c] of chapters.entries()){
    if(only&&!only.includes(c.id))continue
    if(only)story=createStory({chapters,saved:{done:Object.fromEntries(chapters.slice(0,i).map(k=>[k.id,1])),picks:Object.fromEntries(chapters.slice(0,i).flatMap(k=>k.beats.filter(b=>b.pick).map(b=>[b.pick.key,b.pick.options[other][0]])))}})
    await play(story,c)
  }
  if(!only&&!story.finished)wrong('the story does not end')
  if(saved.run)wrong('something is still open')
  // What was kept is enough to go on: every chapter from the middle.
  for(const c of chapters){
    const kept={done:Object.fromEntries(chapters.slice(0,chapters.indexOf(c)).map(k=>[k.id,1])),picks:{},run:{id:c.id,beat:2}}
    const s=createStory({chapters,saved:kept});if(!s.start(c.id)||s.state()&&s.state().beat<2)wrong(c.id,'does not go on from where one stopped')
  }
  for(const junk of [{done:3,picks:[],run:'x'},{run:{id:'bag',beat:99}},{run:{id:'no',beat:1}}])createStory({chapters,saved:junk}).start('bag')
}
say(bad.length?bad.length+' faults':args.includes('--texts')?'Story: texts, choices and places are sound; no chapter was played':only?'Story: these chapters end: '+only.join(', '):'Story: everything reachable, every chapter ends')
process.exit(bad.length?1:0)

// Room for everybody who speaks, by the same search the page makes.
function stand(c,a){
  const n=(a.cast?.length??0)+(typeof a.extra==='function'?2:0),s=session.state()
  if(!n)return
  const set=places5(s.pos,n,s.heading,s.ride?.type==='car'?2.75:s.ride?1.95:1.65)
  if(set.spots.length<n)wrong(c.id,'“'+a.scene+'” has room for',set.spots.length,'of',n,'at',s.pos.map(Math.round).join())
}
async function play(story,c){
  const way=waypoints(index,session,()=>{},()=>{}),wheel=autoDrive(session,index),dt=1/30
  session.abandon();session.visit(c.at,c.heading??0)
  if(!story.start(c.id))return wrong(c.id,'does not start')
  let t=0,target=null,path=null,asked=0,still=0,stuck=0,lost=0,beatT=0,crash=0,row=[],from=session.state().travel
  const give=(kind,at,h)=>{
    const s=session.state(),same=s.ride?.kind===kind
    if(same&&(!at||far(at,s.pos)<45))return
    if(s.ride)session.dismount()??session.abandon()
    if(at&&far(at,session.state().pos)>45)session.visit(at,h??0)
    const q=session.spot(kind,at??session.state().pos,h??session.state().heading)
    session.mount(kind,q.at.slice(0,2),q.heading,typeOf(kind)==='air'?0:undefined)
    if(session.state().ride?.kind!==kind)wrong(c.id,'no',kind)
  }
  function news(){
    while(story.events.length){
      const [kind,a,b,d]=story.events.shift()
      if(kind==='scene'){
        const s=session.state();if(s.ride)s.ride.v=0
        if(a.where){if(s.ride)session.dismount()??session.abandon();session.visit(a.where,0)}
        stand(c,a)
        const next=a.pick?a.pick.options[other][0]:undefined
        story.next(next)
      }
      if(kind==='give')give(a,b,d)
      if(kind==='walk'&&session.state().ride)session.dismount()??session.abandon()
      if(kind==='goal'){row.push(Math.round(t-beatT));beatT=t;target=null;path=null;wheel.reset()}
      if(kind==='lost'){lost++;say('  lost:',a,'at',session.state().pos.map(Math.round).join());if(lost>2)return;story.retry()}
      if(kind==='back'&&far(a,session.state().pos)>12){if(session.state().ride)session.dismount()??session.abandon();session.visit(a.slice(0,2),b)}
      if(kind==='done')return
    }
  }
  news()
  while(story.active&&lost<=2&&t<2600){
    const s=session.state(),j=story.state(),b=story.beat,r=s.ride
    if(j.fight)j.defeated=j.fight
    if(j.target!==target&&r?.type!=='air'){target=j.target;path=null;way.mark(target.slice(0,2),'x',true)}
    way.guide(s)
    if(s.routing){if(++asked>20000){wrong(c.id,'the way is never found at beat',j.beat,s.pos.map(Math.round));story.quit();return}await new Promise(setImmediate);story.update(0,{pos:s.pos,y:s.y,speed:s.speed,heading:s.heading,vehicle:r?.kind??null,airborne:r?.type==='air'?!r.landed:!!s.airborne,crash:0});news();continue}
    asked=0
    let dir,bars
    if(r){
      bars={throttle:0,steer:0,drift:false,boost:false,climb:0}
      if(r.type==='air')pilot({target:j.target,step:2,total:9,gate:false},r,bars)
      else{
        wheel.drive({target:j.target,radius:j.radius,gate:!!(b.follow||b.race)},s,bars,dt,spec(r.kind))
        if(b.follow){
          const gap=far(s.pos,j.leader)
          if(gap<26)bars.throttle=r.v>.4?-1:0
          else if(gap<38)bars.throttle=Math.min(bars.throttle,r.v<(j.v??0)?.4:0)
        }
      }
    }else dir=walk(s,j,b)
    session.step(dt/2,dir,bars);session.step(dt/2,dir,bars)
    crash=0
    for(const [kind,v] of session.events.splice(0))if(kind==='bump')crash=Math.max(crash,v)
    t+=dt
    const n=session.state()
    still=n.speed<.3?still+dt:0
    if(still>25&&!j.hold){still=0;if(++stuck>3){wrong(c.id,'stuck at beat',j.beat,n.pos.map(Math.round),'“'+j.instruction+'”','target',j.target.map(Math.round));story.quit();return}}
    story.update(dt,{pos:n.pos,y:n.y,speed:n.speed,heading:n.heading,vehicle:n.ride?.kind??null,airborne:n.ride?.type==='air'?!n.ride.landed:!!n.airborne,crash})
    news()
    if(trace&&Math.floor(t)%10===0&&Math.floor(t)!==Math.floor(t-dt))say('  ',Math.round(t),n.pos.map(Math.round).join(),'v',n.speed.toFixed(1),story.state()?.instruction)
  }
  if(story.active){wrong(c.id,'not finished:',lost>2?'lost three times':'too long',story.state().instruction);story.quit();return}
  say((chapters.indexOf(c)+1+' '+c.id).padEnd(12),Math.round(t)+' s',Math.round(session.state().travel-from)+' m','goals',row.slice(1).concat(Math.round(t-beatT)).join(' '),lost?'lost '+lost:'')
  function walk(s,j,b){
    const goal=b.chase?j.leader:j.target,d=far(s.pos,goal)
    if(!b.chase&&d<j.radius*.6)return
    if(b.chase&&d<22)return [goal[0]-s.pos[0],goal[1]-s.pos[1],7]
    if(d<40&&path===null)path=footpath(s.pos,session.free,p=>far(p,goal)<Math.min(2,j.radius*.5),p=>far(p,goal),30000)??false
    if(d>45)path=null
    let to
    if(path){while(path.length>1&&far(s.pos,path[0])<.5)path.shift();to=path[0];if(far(s.pos,to)<.5)to=null}
    to??=along(data.nodes,s,j.target,3)
    if(still>1.5){still=0;stuck+=.2;const past=along(data.nodes,s,j.target,10);path=footpath(s.pos,session.free,p=>far(p,past)<1.2,p=>far(p,past),30000)??null}
    const dx=to[0]-s.pos[0],dz=to[1]-s.pos[1]
    return Math.hypot(dx,dz)<.05?undefined:[dx,dz,b.chase?7:4.2]
  }
}
