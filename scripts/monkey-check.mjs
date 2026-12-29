// node scripts/monkey-check.mjs [first seed] [sessions] [--page]
// One action is a chord held for N simulation ticks. In Node use the same game
// controllers, in the page send keys and click the real HUD. Stop at the first
// bad step, then replay shorter subsequences from the same starting point.
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {quests} from '../src/quests.js'
import {streetFights} from '../src/fight-game.js'
import {jobBook} from '../src/jobs-book.js'
import {neighbourhood} from '../src/jobs-story.js'
import {waypoints} from '../src/atlas-route.js'
const pageMode=process.argv.includes('--page'),args=process.argv.slice(2).filter(x=>x!=='--page')
const first=Number(args[0]??2912),count=Number(args[1]??(pageMode?6:240))
const data=valley(),index=cityIndex(data,places)
function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function plan(seed){
  const rand=random(seed),pick=a=>a[Math.floor(rand()*a.length)]
  const fight=seed%7===0
  const keys=fight?['j','k','l','q','jj','w','s','wait','l','k']:['w','w','wa','wd','boost','s','Space','wait','e','f','t','drop','r','j','k']
  const steps=[['f',2],['f',1]]
  if(pageMode)steps.push(['m',9],['m',3],['Escape',10],['Escape',4])
  if(fight&&!pageMode&&seed%2===0)steps.push(['wait',1200])
  if(!fight)steps.push(['t',24],['e',6])
  for(let i=0;i<(pageMode?8:23);i++){
    const key=pick(keys)
    steps.push([key,Math.floor(5+rand()*(fight?40:/^w|wait|boost/.test(key)?140:35))])
  }
  return steps
}
function check(s,f,m,money,actors,vehicles){
  const ride=s.ride,dead=!!f.down
  if(![...s.pos,s.y,s.speed,s.heading,...(m?.target??[])].every(Number.isFinite))throw Error('nonfinite pose')
  if(+(!ride&&!dead)+(ride?.type==='air')+['bike','car'].includes(ride?.type)+dead!==1)throw Error('player modes')
  if(!Number.isSafeInteger(money)||money<0||!(f.hp>=0&&f.hp<=100)||dead!==(f.hp===0))throw Error('health or money')
  if(dead&&m)throw Error('job after knockout')
  if(m&&(!(m.step>=1&&m.step<=m.total)||!m.id))throw Error('job step')
  if(m?.auto&&m.vehicle&&ride?.kind!==m.vehicle)throw Error('Auto lost vehicle')
  if(new Set(actors).size!==actors.length||new Set(vehicles).size!==vehicles.length)throw Error('duplicate actor or vehicle')
  // Mapped covered passages are walkable. A plane can be above a roof.
  const blocked=ride?.type==='air'?index.hit(...s.pos,s.y,.01)!=null:
    index.inside(...s.pos,.01)&&!(index.nearest(...s.pos)?.d<.45)
  if(blocked)throw Object.assign(Error('inside wall'),{pos:s.pos,kind:ride?.kind,y:s.y,lane:index.nearest(...s.pos)?.d,job:m?.id})
}
let knockouts=0,recoveries=0
const noop=()=>{}
function nodePlayer(){
  const el=()=>({style:{},classList:{toggle:noop,add:noop,remove:noop,contains:()=>false},before:noop,append:noop,appendChild:noop,remove:noop,setAttribute:noop})
  globalThis.document={head:el(),body:el(),createElement:el,getElementById:el}
  const session=newSession(data,index),graph=session.graph,way=waypoints(index,session,noop,noop)
  return async seed=>{
    Math.random=random(seed)
    session.abandon();session.reset();way.clear()
    let save=null,active=null
    globalThis.localStorage={getItem:()=>save,setItem:(_,v)=>save=v}
    const audio={play:noop},common={session,index,places,audio,way,notify:noop,release:noop}
    const jobs=quests({...common,data,graph,world:null,refresh:noop,finish(){if(!active)throw Error('duplicate reward');active=null}})
    globalThis.galliChapters(neighbourhood,jobBook)
    const pool=['M02','M03','M07','M08','M15','M17'].map((kind,id)=>({kind,id,gender:'male',root:{},pos:[0,0],player:{crossFade:noop}}))
    const parked=[],world={combat:{fx:{burst:noop},inView:()=>false},crowd:{all:()=>pool,play:noop},cars:()=>[],recenter:noop,park:(kind,x,z,h)=>parked.push({kind,pos:[x,z],h:Math.PI-h})}
    const fight=streetFights({...common,world,jobs})
    const list=jobs.list(),job=seed%7===0?list.find(m=>m.id==='thieves'):list[seed%list.length]
    job.unlocked=true
    session.visit(job.at.slice(0,2),job.heading??0)
    jobs.update(1/60,session.state())
    const dt=1/30
    let down=false
    return ([key,ticks])=>{
      let s=session.state()
      if(!fight.incapacitated()){
        if(key==='f'){
          // F only accepts the offer currently beside the player.
          if(jobs.begin()){
            if(active)throw Error('second job')
            active=jobs.state()
          }
        }else if(key==='drop')jobs.quit()
        else if(key==='r'){fight.reset();jobs.quit();session.reset();way.clear();parked.length=0}
        else if(key==='t')jobs.book.auto()
        else if(key==='Space'&&!s.ride)session.jump()
        else if(key==='e'){
          if(s.ride){
            const p=session.dismount()
            if(p)parked.push({...p,h:p.heading})
          }else if(!s.airborne&&!s.auto){
            const i=parked.findIndex(p=>Math.hypot(p.pos[0]-s.pos[0],p.pos[1]-s.pos[1])<3)
            if(i>=0){const p=parked.splice(i,1)[0];session.mount(p.kind,p.pos,p.h)}
          }
        }else if(['j','jj','k','q'].includes(key))for(const c of key)fight.input(({j:'punch',k:'kick',q:'dodge'})[c])
      }
      const w=key.startsWith('w')&&key!=='wait'||key==='boost',turn=key==='wa'?-1:key==='wd'?1:0
      const h=s.heading+turn*.785+(key==='s'?Math.PI:0)
      for(let i=0;i<ticks;i++){
        s=session.state()
        const bars=s.ride?{throttle:+w-(key==='s'),steer:turn,boost:key==='boost',drift:key==='Space',climb:s.ride.type==='air'&&key==='Space'?1:0}:undefined
        let dir=!bars&&(w||key==='s')?[Math.sin(h),-Math.cos(h),key==='boost'?7:4.2]:undefined
        jobs.book.drive(s,bars,dt,dir)
        if(bars)bars.auto=jobs.state()?.auto
        dir=fight.tick(dt,s,dir,key==='l')
        for(let j=0;j<2;j++)session.step(dt/2,dir,bars)
        for(const [event,v] of session.events.splice(0))if(event==='bump'){jobs.crash(v);fight.crash(v)}
        s=session.state()
        if(!fight.down)jobs.update(dt,s)
        if(!!fight.down!==down){
          down=!!fight.down
          if(down)knockouts++
          else if(key!=='r'){
            recoveries++
            if(fight.inspect().hp!==100||s.ride||jobs.state())throw Error('stale hospital state')
          }
        }
        if(!jobs.state())active=null
        if(active!==jobs.state())throw Error('job replaced')
        check(s,fight.inspect(),active,jobs.money,pool.filter(w=>w.live).map(w=>w.id),parked)
      }
    }
  }
}
async function pagePlayer(browser){
  const {capturePage}=await import('./headless.mjs')
  // On software GL avoid rendering hundreds of intermediate frames while
  // the QA page loads. Restore normal visibility before the first input.
  const context=await browser.newContext({viewport:{width:580,height:360}})
  await context.addInitScript(()=>Object.defineProperty(document,'hidden',{configurable:true,get:()=>performance.getEntriesByName('open:drawn').length>0}))
  const p=await capturePage(context,580,360),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.evaluate(()=>{
    delete document.hidden
    const look=document.getElementById('mouseLook')
    if(look.checked)look.click()
    __probe.manualFrames(true)
    document.dispatchEvent(new Event('visibilitychange'))
    __probe.combatStep(2)
  })
  await p.keyboard.press('m');await p.evaluate(()=>__probe.combatStep(2))
  await p.waitForFunction(()=>!!__probe.jobs.book)
  await p.keyboard.press('m')
  const shot=async name=>{
    if(process.env.MONKEY_SHOTS)await p.screenshot({path:process.env.MONKEY_SHOTS+'-'+name+'.jpg',quality:78})
  }
  // Two keydowns before the next picture, then the on-screen offer.
  await p.evaluate(()=>{__probe.goto([-254,205],0);__probe.mount('taxi');__probe.combatStep(20)})
  await p.keyboard.press('e');await p.keyboard.press('f')
  const oldFare=await p.evaluate(()=>{__probe.combatStep(3);return __probe.jobs.state()?.id})
  await shot('fare')
  if(oldFare)throw Error('seed '+first+' taxi at -254,205: E F started a fare on foot')
  return async seed=>{
    await p.keyboard.press('r')
    await p.evaluate(seed=>{
      let state=seed
      Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
      const g=__probe,list=g.jobs.list().filter(j=>j.unlocked)
      const job=seed%7===0?list.find(m=>m.id==='thieves'):list[seed%list.length]
      g.goto(job.at.slice(0,2),job.heading??0)
      g.setTime([8,13,18,23][seed%4],'paused',true)
      g.setWeather({rain:seed%2,cloud:seed%2},true)
      g.combatStep(20)
    },seed)
    let previous
    return async ([key,n])=>{
      if(key==='drop'){
        if(await p.locator('#dropJob').isVisible())await p.locator('#dropJob').click()
      }else if(key==='jj'){await p.keyboard.press('j');await p.keyboard.press('j')}
      const held=key==='boost'?['Shift','w']:['drop','wait','jj'].includes(key)?[]:['wa','wd'].includes(key)?[...key]:[key]
      for(const k of held)await p.keyboard.down(k)
      const [s,f,m,money,actors,cars]=await p.evaluate(n=>{
        const g=__probe,f=g.combatStep(n),j=g.jobs.state()
        return [g.pose(),{hp:f.hp,down:f.down},j&&{id:j.id,step:j.step,total:j.total,target:j.target,auto:j.auto,vehicle:j.vehicle},g.jobs.money,
          g.walkers().filter(w=>w.live).map(w=>w.id),g.cars().map(c=>c.id)]
      },n)
      for(const k of held.reverse())await p.keyboard.up(k)
      if(key==='f'&&!previous&&m){
        await shot(m.id)
        const obscured=await p.evaluate(()=>{
          const button=document.getElementById('dropJob'),r=button.getBoundingClientRect()
          if(r.top<document.getElementById('mapBtn').getBoundingClientRect().bottom)return true
          return r.width>0&&!button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
        })
        if(obscured)throw Error('Drop button covered')
      }
      if(errors.length)throw Error(errors.shift())
      if(previous&&m&&previous!==m.id)throw Error('second job')
      previous=m?.id
      check(s,f,m,money,actors,cars)
    }
  }
}
let browser,ticks=0
try{
  if(pageMode)browser=await (await import('./headless.mjs')).openBrowser()
  const start=browser?await pagePlayer(browser):nodePlayer()
  for(let seed=first;seed<first+count;seed++){
    async function run(steps){
      const press=await start(seed)
      for(const [i,step] of steps.entries()){
        try{await press(step)}catch(e){return {e,steps:steps.slice(0,i+1)}}
      }
    }
    const steps=plan(seed),fault=await run(steps)
    if(fault){
      let shortest=fault.steps
      console.error('seed',seed,fault.e,'first failure',JSON.stringify(shortest))
      // Delete chunks, then single actions until every remaining key matters.
      for(let size=Math.floor(shortest.length/2);size;size=Math.floor(size/2)){
        for(let i=0;i+size<=shortest.length;){
          const next=await run(shortest.slice(0,i).concat(shortest.slice(i+size)))
          if(next?.e.message===fault.e.message){shortest=next.steps;i=0}else i++
        }
      }
      console.error('seed',seed,'shortest reproducer found',JSON.stringify(shortest))
      process.exitCode=1;break
    }
    ticks+=steps.reduce((t,[,n])=>t+n,0)
  }
  console.log({first,count,ticks,minutes:ticks/(pageMode?3600:1800),...!pageMode&&{knockouts,recoveries}})
}finally{await browser?.close()}
