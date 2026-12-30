// Plays every job to its end by really moving, without a browser: the real session, vehicles,
// routes, rules and Auto. No traffic and no people here; scripts/jobs-page-check.mjs has them.
//   For Pokhara: sh scripts/pokhara/run scripts/jobs-play-check.mjs
//   node scripts/jobs-play-check.mjs [id,id…] [--who auto,careful,good,quick] [--out dir] [--trace] [--jobs 4]
// Drivers: auto = the Auto button. careful, good and quick follow the shown route with the same
// keys a person has; they differ in top speed, bends and braking.
import {fork} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {cpus} from 'node:os'
const argv=process.argv.slice(2),opt=(name,other)=>{const i=argv.indexOf('--'+name);return i<0?other:argv[i+1]??true}
const only=argv[0]&&!argv[0].startsWith('--')?argv[0].split(','):null
const lake=process.env.GALLI_CITY==='pokhara',out=opt('out',lake?'checks/jobs-play-pokhara':'checks/jobs-play'),trace=argv.includes('--trace'),share=opt('share')
// What a run needs: a person's cruise as a share of top speed, sideways pull in bends, braking, and the
// most one dares in a lane under 5 m (m/s).
const people={careful:{cruise:.58,side:2.6,brake:3,lane:8,look:.5},good:{cruise:.86,side:4.6,brake:5,lane:12,look:.45},quick:{cruise:1.12,side:6.4,brake:6.5,lane:17,look:.42}}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
if(share===undefined)await lead()
else await work()

async function lead(){
  mkdirSync(out,{recursive:true})
  const n=+opt('jobs',Math.min(6,Math.max(1,cpus().length-3))),rows=[]
  let taken=0,total=1
  const failed=await Promise.all(Array.from({length:n},(_,i)=>new Promise(done=>{
    const child=fork(fileURLToPath(import.meta.url),[...argv,'--share',i+'/'+n],{execArgv:[...process.execArgv,'--max-old-space-size=3000']})
    // Whoever is free takes the next run, the long ones first.
    child.on('message',r=>{if(!r.next){rows.push(r);if(!r.ok||trace)console.log(line(r));return}total=r.next;child.send(taken<total?taken++:-1)})
    child.on('exit',code=>done(code))
  })))
  rows.sort((a,b)=>a.order-b.order)
  writeFileSync(out+'/runs.json',JSON.stringify(rows,null,1))
  writeFileSync(out+'/table.md',table(rows))
  const bad=rows.filter(r=>r.wrong.length)
  for(const r of bad)console.log('WRONG',r.id,r.who,r.wrong.join('; '))
  console.log(rows.length,'runs,',rows.filter(r=>r.ok).length,'finished,',bad.length,'with a fault ·',out+'/table.md')
  process.exit(failed.some(Boolean)||bad.length?1:0)
}
function line(r){return [r.id,r.who,r.ok?'done':'NOT DONE '+r.why,r.time+' s',r.medal??'',r.reward?'Rs '+r.reward:'',r.metres+' m',r.bumps+' bumps',r.stuck.length?'stuck '+JSON.stringify(r.stuck.slice(0,4)):'',r.notes.join(' | ')].filter(Boolean).join(' · ')}
function table(rows){
  const jobs=[...new Set(rows.map(r=>r.id))],cell=r=>!r?'':r.ok?(r.time<100?r.time.toFixed(0):Math.round(r.time))+' s'+(r.bronze||r.deadline||r.kind==='taxi'?' '+r.medal:'')+(r.bumps?' · '+r.bumps+'×':''):'**no**: '+r.why
  const head=['Job','Goes by','m','Gold / silver / bronze s','Auto','Careful','Good','Quick','Pay Rs (careful–quick)','Rs per minute','Seen']
  const lines=['# Every job played to the end','','Without traffic or people. `n×` is the number of bumps. Times without a medal have no limit.','','| '+head.join(' | ')+' |','|'+head.map(()=>'---').join('|')+'|']
  for(const id of jobs){
    const all=rows.filter(r=>r.id===id),a=all[0],by=who=>all.find(r=>r.who===who),paid=all.filter(r=>r.ok&&r.who!=='auto')
    const pay=paid.length?[Math.min(...paid.map(r=>r.reward)),Math.max(...paid.map(r=>r.reward))]:null,best=by('good')??by('careful')
    lines.push('| '+[a.title+' `'+id+'`',a.vehicle??'foot',a.length,a.bronze?[a.gold,a.silver,a.bronze].join(' / '):a.deadline?'by '+a.deadline:'–',cell(by('auto')),cell(by('careful')),cell(by('good')),cell(by('quick')),
      pay?pay[0]===pay[1]?pay[0]:pay.join('–'):'–',best?.ok?Math.round(best.reward/best.time*60):'–',[...new Set(all.flatMap(r=>r.wrong.concat(r.notes)))].join('; ')||'–'].join(' | ')+' |')
  }
  return lines.join('\n')+'\n'
}

async function work(){
  // Before anything reads the ground, or Pokhara is flat.
  if(lake)globalThis.galliHasTerrain=true
  const chain=s=>{let o='';for(let n=s.front,i=0;n>=0&&i<4;n=s.field.next[n],i++)o+=graph.nodes[n].map(Math.round)+'('+Math.round(s.field.cost?.[n])+'/'+Math.round(s.field.far?.[n])+') ';return o}
  // The few page things jobs-book.js and quests.js touch.
  const el=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='querySelectorAll'?()=>[el(),el(),el()]:k==='style'||k==='classList'||k==='dataset'?el():t[k]??el(),set:(t,k,v)=>{t[k]=v;return true},apply:()=>el()})
  globalThis.document={getElementById:()=>el(),createElement:()=>el(),head:el(),body:el()}
  let saved={};globalThis.localStorage={getItem:()=>JSON.stringify(saved),setItem(){}}
  const {valley}=await import('./load.mjs'),{cityIndex}=await import('../src/spatial.js'),{network,footpath}=await import('../src/navigation.js')
  const {within}=await import('../src/survey.js'),{places}=await import('../src/places/index.js'),{newSession}=await import('../src/session.js')
  const {quests}=await import('../src/quests.js'),{waypoints}=await import('../src/atlas-route.js'),{jobBook}=await import('../src/jobs-book.js')
  const {saga,sagaBook}=lake?await import('../src/pokhara/saga/index.js'):{}
  const {neighbourhood}=await import('../src/jobs-story.js'),{spec}=await import('../src/vehicles.js'),{pilot}=await import('../src/jobs-pilot.js')
  const {ahead:along,sight,bendSpeed,detour}=await import('../src/jobs-drive.js')
  const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data)),dt=1/30
  const session=newSession(data,index,graph)
  const who=String(opt('who','auto,careful,good,quick')).split(',')
  let said=[]
  // The boats, the wing and the cable of Pokhara, by the game's own rules.
  let trips=null,helm=null
  if(lake){
    const {initTerrain}=await import('../src/terrain.js')
    globalThis.galliHasTerrain=true;initTerrain(readFileSync('data/pokhara/terrain.bin'))
    trips=(await import('../src/pokhara/trips.js')).excursions({data,index,session,stage:el(),notify:t=>said.push(t),
      world:{recenter(){}},canPlay:()=>true,release(){},refresh(){}})
    helm=(await import('../src/pokhara/job-auto.js')).helm
  }
  const audio={play(){}},notify=t=>said.push(t)
  function game(rides=0,seed=0){
    // GALLI_SAGA: the answers of Pokhara's long story, such as {"story":"quiet","first":"goat"}.
    saved=lake?{pokhara:{rides,seed,saga:{answers:JSON.parse(process.env.GALLI_SAGA??'{}')}}}:{rides,seed}
    let ended=null
    const way=waypoints(index,session,()=>{},notify)
    const jobs=quests({data,index,graph,places,session,world:null,audio,notify,way,release(){},finish:e=>{ended=e},speak:(a,b)=>b&&said.push(b),refresh(){}})
    lake?globalThis.galliChapters(saga(neighbourhood),sagaBook(jobBook)):globalThis.galliChapters(neighbourhood,jobBook)
    return {jobs,way,get ended(){return ended}}
  }
  const first=game(),list=first.jobs.list().filter(m=>m.kind!=='flags'&&m.kind!=='wonders'&&m.kind!=='travel'&&m.id!=='thieves')
  // Fares and momo rushes are drawn by lot: play several.
  const runs=[]
  for(const m of list){
    if(only&&!only.includes(m.id))continue
    const draws=m.id==='taxi'?[0,1,2,3,4,5]:m.id==='special'?[0,1,2,3]:[0]
    for(const lot of draws)for(const w of who){
      if(w==='good'||w==='quick'){if(!m.vehicle||m.kind==='flight')continue}
      runs.push([m.id,w,lot])
    }
  }
  const long=runs.map((r,order)=>[...r,order,(list.find(m=>m.id===r[0]).distance??0)+(r[0]==='dawn'?9e3:0)]).sort((a,b)=>b[4]-a[4])
  for(;;){
    const n=await new Promise(done=>{process.once('message',done);process.send({next:long.length})})
    if(n<0)break
    const [id,w,lot,order]=long[n]
    process.send({order,...await play(id,w,lot)})
  }
  process.exit(0)

  async function play(id,who,lot){
    const g=game(lot,lot),{jobs,way}=g,m=jobs.list().find(m=>m.id===id)
    said=[]
    // The rank one stands at decides the fare.
    session.abandon();session.reset();session.events.length=0
    session.visit(m.at.slice(0,2),m.heading??0)
    m.unlocked=true
    const row={id:id+(lot?'#'+lot:''),who,title:m.title,kind:m.kind,vehicle:m.vehicle,length:Math.round(m.distance??m.steps.reduce((n,t,i)=>n+far(t.at,i?m.steps[i-1].at:m.spawn??m.at),0)),
      gold:m.gold,silver:m.silver,bronze:m.bronze,deadline:m.deadline,stuck:[],bumps:0,wrong:[],notes:[],metres:0}
    if(!jobs.begin(id)){row.why='did not start: '+said.join(' / ');row.wrong.push(row.why);return {...row,ok:false,time:0}}
    if(m.vehicle&&session.state().ride?.kind!==m.vehicle)row.wrong.push('no '+m.vehicle)
    for(const [i,t] of m.steps.entries()){
      if(t.at[2]>2||t.by==='doonga'||t.by==='tandem')continue
      const [x,z]=t.at,on=index.nearest(x,z)
      if(index.inside(x,z,.2)&&!(on?.d<1.2))row.wrong.push('stop '+(i+1)+' is inside a building')
      if(index.wet(x,z)&&!(on?.d<on?.lane.w/2+.5)&&!(index.raised(x,z)>.2))row.wrong.push('stop '+(i+1)+' is in water')
    }
    const human=people[who]??people.careful,limit=m.bronze?m.bronze*2.5+60:row.length/(m.vehicle?2.2:1.8)+240
    let t=0,last=null,still=0,back=0,side=1,path=null,target=null,jams=0,behind=0,turns=0,round=detour(index),moved=session.state().travel,step=0,since=0,legs=[],shot=0,best=Infinity,gain=0,took=false,around=false
    if(who==='auto'){if(!jobs.book.auto()){row.wrong.push('no Auto');return {...row,ok:false,why:'no Auto',time:0}}}
    while(jobs.state()&&t<limit){
      const s=session.state(),j=jobs.state(),r=s.ride
      way.guide(s)
      if(s.routing){await new Promise(setImmediate);continue}
      if(j.target!==target){
        if(target)legs.push(+(t-since).toFixed(1))
        target=j.target;path=null;since=t;best=Infinity;gain=t
      }
      const d=far(s.pos,target)
      // A run that gets no nearer for over a minute is over.
      const togo=r?.type==='air'?d+Math.abs((target[2]??0)-s.y):s.taskTarget?s.distance:d*2
      if(togo<best-3||j.hold||s.excursion?.kind==='tandem'){best=togo;gain=t}
      if(t-gain>70){row.why='no nearer for 70 s, ';break}
      let bars=r?{throttle:0,steer:0,drift:false,boost:false}:undefined,dir
      if(r?.type==='air')bars.climb=0
      if(who==='auto'){
        jobs.book.drive(s,bars,dt)
        if(bars&&r.type!=='air')bars.auto=j.auto
        if(!j.auto&&jobs.state()&&!took){took=true;row.notes.push('Auto let go')}
      }else if(lake&&j.afoot&&r){
        // Whoever is at the wheel stops and gets out where the road ends.
        if(session.leavable()&&Math.abs(r.v)<.5){session.dismount();continue}
        bars.throttle=r.v>.3?-1:0;bars.drift=r.v<=.3
      }else if(!r&&(s.excursion||j.board&&far(s.pos,target)<(lake?7.5:5))){}
      else if(!r)dir=walk(s,j)
      else if(r.type==='air')fly(s,j,bars)
      else drive(s,j,bars,human)
      // Somebody at the oars has keys: all or nothing.
      const key=v=>Math.abs(v)<.12?0:Math.sign(v),rest={steer:0,throttle:0,drift:false,boost:false}
      let oar=rest
      if(trips&&(trips.active||j.board)){
        oar=who==='auto'?helm(j,trips,rest,session):helm({...j,auto:true},trips,rest,session)
        if(who!=='auto')oar={...oar,steer:key(oar.steer),throttle:key(oar.throttle)}
      }
      if(!trips?.tick(dt,oar)){session.step(dt/2,dir,bars);session.step(dt/2,dir,bars)}
      t+=dt
      for(const [kind,v] of session.events.splice(0))if(kind==='bump'){row.bumps++;jobs.crash(v);if(row.stuck.length<30)row.stuck.push(['bump',...session.state().pos.map(Math.round),+v.toFixed(1)])}
      const now=session.state()
      if(now.speed<.4){still+=dt;if(still>6&&still-dt<=6&&!j.hold)row.stuck.push(['still',...now.pos.map(Math.round),'step '+j.step])}
      else still=0
      jobs.update(dt,now)
      if(trace&&t>=shot){shot+=+opt('every',5);console.log(id,who,Math.round(t),now.pos.map(n=>+n.toFixed(1)).join(),'v',now.speed.toFixed(1),'d',d.toFixed(0),'way',Math.round(s.distance),'lane',index.nearest(...s.pos)?.lane.id,'front',s.front,...(argv.includes('--route')?['h',now.heading.toFixed(1),'rail',s.rail?.map(Math.round).join(),'on',chain(s)]:[]),...(argv.includes('--route')&&bars?['bars',bars.throttle,+(bars.steer).toFixed(1),bars.drift?'brake':'']:[]),'step',j.step,j.instruction,now.ride?.type==='air'?'y '+now.y.toFixed(0):'')}
      if(!jobs.state()&&!g.ended)row.why='failed: '+said.at(-1)
    }
    const ok=!!g.ended,s=session.state(),j=jobs.state()
    if(!ok&&(!row.why||/^no nearer/.test(row.why)))row.why=(row.why??'')+'step '+j.step+' of '+j.stepCount+' after '+Math.round(t)+' s, '+Math.round(far(s.pos,j.target))+' m away at '+s.pos.map(Math.round)+', “'+j.instruction+'”'
    if(!ok)jobs.quit()
    Object.assign(row,{ok,time:+t.toFixed(1),medal:g.ended?.medal,reward:g.ended?.reward,metres:Math.round(session.state().travel-moved),legs})
    if(ok){
      const rank=['bronze','silver','gold'].indexOf(row.medal),timed=m.bronze||m.deadline
      if(timed&&g.ended.time>(m.bronze??m.deadline))row.wrong.push(who+' is late: '+Math.round(g.ended.time)+' s of '+(m.bronze??m.deadline))
      if(m.gold&&who==='good'&&rank<1)row.wrong.push('good only gets bronze')
      if(m.gold&&who==='quick'&&rank<2)row.wrong.push('gold is out of reach: '+Math.round(g.ended.time)+' s for '+m.gold)
      if(m.gold&&who==='careful'&&rank>1)row.notes.push('gold even when careful')
      if(row.metres>row.length*1.3+60)row.notes.push(who+' travels '+row.metres+' m')
    }else row.wrong.push(row.why)
    return row

    function open(a,b){const n=Math.ceil(far(a,b));for(let i=1;i<=n;i++)if(!session.free(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true}
    function ahead(s,left){return along(data.nodes,s,lake&&!s.ride&&s.front<0&&s.waypoint||target,left)}
    function walk(s,j){
      const d=far(s.pos,target),fast=4.2
      if(j.kind==='photo'||m.steps[j.step-1]?.photo){
        if(d<Math.min(1.6,j.radius*.6)){
          // Step once the way the picture faces, then stand.
          return Math.cos(s.heading-j.heading)<.97?[Math.sin(j.heading),-Math.cos(j.heading),1.5]:undefined
        }
      }else if(d<j.radius*.6)return
      // Close by one walks up to the mark by eye; further off along the arrows.
      // Over open ground one walks straight to what one sees.
      if(lake&&d<90&&!path&&open(s.pos,target))return [target[0]-s.pos[0],target[1]-s.pos[1],Math.min(fast,Math.max(1.5,d*2))]
      if(d<40&&path===null)path=footpath(s.pos,session.free,p=>far(p,target)<Math.min(1,j.radius*.5),p=>far(p,target),30000)??false
      if(d>45&&(!around||path&&far(s.pos,path.at(-1))<.6)){path=null;around=false}
      let to
      if(path&&far(s.pos,path.at(-1))<.6)path=null
      if(path){while(path.length>1&&far(s.pos,path[0])<.5)path.shift();to=path[0]}
      to??=ahead(s,3)
      // Something is in the way: look round for a way past it.
      if(still>1&&(!path||still>3)){still=0;const past=ahead(s,12);path=footpath(s.pos,session.free,p=>far(p,past)<1.2,p=>far(p,past),30000)??null;around=!!path;if(!path)row.stuck.push(['boxed',...s.pos.map(Math.round)])}
      const dx=to[0]-s.pos[0],dz=to[1]-s.pos[1]
      return Math.hypot(dx,dz)<.05?undefined:[dx,dz,Math.min(fast,Math.max(1.5,d*2))]
    }
    function drive(s,j,bars,k){
      const r=s.ride,v=r.v,top=spec(r.kind).top,big=spec(r.kind).length>4.7
      const gate=j.gate,rule=m.steps[j.step-1],d=s.distance??far(s.pos,target)
      const {width=.7,length=1.9}=spec(r.kind)
      const to=round.next(s,dt)??sight(data.nodes,index,s,target,3+length*.4+Math.abs(v)*k.look,width*.5+.1)
      const off=wrap(Math.atan2(to[0]-s.pos[0],s.pos[1]-to[1])-s.heading)
      const lane=index.nearest(...s.pos)?.lane
      let want=Math.min(top*k.cruise,lane&&lane.w<5?k.lane:99)
      want=Math.min(want,bendSpeed(data.nodes,index,s,target,k.side,k.brake,width,big?2.6:3.2))
      want=Math.min(want,Math.max(1.6,top*k.cruise*(1-Math.min(.92,Math.abs(off)*.95))))
      if(gate&&j.next){
        const turn=Math.abs(wrap(Math.atan2(j.next.at[0]-target[0],target[1]-j.next.at[1])-s.heading))
        if(turn>.9)want=Math.min(want,Math.sqrt(36+2*k.brake*Math.max(0,d)))
      }
      const slow=rule?.slow??(j.vehicle&&!gate&&j.step===j.stepCount?3:null)
      if(slow!=null){
        const rest=Math.max(0,far(s.pos,target)-j.radius*(slow<2?.35:.7)),end=slow<1.3?0:slow*.8
        want=Math.min(want,Math.sqrt(end*end+2*k.brake*.8*rest))
        // Come to a stand inside the mark.
        if(rest<=0&&end===0){bars.throttle=v>.35?-1:0;bars.drift=v<=.35;return}
      }
      if(j.id==='parcel'&&/bus|9–38|Catch/.test(j.instruction))want=Math.min(want,9)
      if(j.aside&&who!=='quick'){want=0}
      if(back>0){back-=dt;bars.throttle=-1;bars.steer=off>0?-1:1;return}
      // The way is behind and the street too narrow to turn in one go: back and forth.
      if(Math.abs(off)<1)turns=0
      behind=Math.abs(off)>1.7&&v<3&&v>.3?behind+dt:0
      if(behind>1.4){behind=0;back=Math.min(3.4,1.3+turns++*.6)}
      if(want>1&&Math.abs(v)<.5&&still>1.6){back=1.5+jams%3*.6;still=0;jams++;round.find(data.nodes,s,target,width);row.stuck.push(['back',...s.pos.map(Math.round)])}
      // Keys are all or nothing: tap them.
      bars.steer=Math.abs(off)<.035?0:Math.abs(off)<.12?(Math.floor(t*30)%3?0:Math.sign(off)):Math.sign(off)
      bars.throttle=v<want-.2?1:v>want+1.2?-1:0
      if(want===0){bars.throttle=v>.3?-1:0;bars.drift=v<=.3}
      bars.boost=k.cruise>1&&want>top*.9&&Math.abs(off)<.15
      if(who==='good'&&m.kind==='ring')bars.boost=false
    }
    function fly(s,j,bars){
      const p=pilot(j,s.ride,{throttle:0,steer:0,climb:0}),key=(n,e)=>Math.abs(n)<e?0:Math.sign(n)
      // The same intentions, given with keys that are up or down.
      const tap=(n,e)=>Math.abs(n)>.8||Math.floor(t*30)%10<Math.abs(n)*10?key(n,e):0
      bars.throttle=tap(p.throttle,.06);bars.steer=tap(p.steer,.08);bars.climb=tap(p.climb,.1)
    }
  }
}
