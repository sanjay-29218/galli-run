// What the long story and the trekking days add to a job (src/missions.js), without a page: scenes and
// questions hold the clock, loads and hills cost breath, a hunt goes by ear, a storm pushes the boat, the
// light moves on, and the way on is kept. `extra` is what src/jobs-story.js gave for the other jobs.
import {chapters} from './chapters.js'
import {treks} from './treks.js'
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),clamp=v=>Math.max(0,Math.min(1,v))
export const own=m=>!!m?.saga
export function rules(town,ctx){
  const {saved,events,persist}=ctx,kept=saved.saga&&typeof saved.saga==='object'?saved.saga:{}
  // The answers one gave, and where one stopped.
  const story=saved.saga={answers:kept.answers&&typeof kept.answers==='object'?kept.answers:{},at:kept.at??null,rides:kept.rides===true}
  const jobs=[...chapters(ctx),...treks(ctx)]
  // The page puts its own in here (book.js). Without one, scenes are over at once and the first answer counts.
  const api={story,jobs,busy:()=>false,scene:null,ask:null,entered:null}
  const say=(who,line)=>events.push(['say','Street',who+' · '+line])
  const done=id=>!!ctx.saved.records?.['saga-'+id]||!!jobs.find(m=>m.id==='saga-'+id)?.done
  api.done=done
  for(const m of jobs)if(story.at?.id===m.id&&Number.isInteger(story.at.step)&&story.at.step>0&&story.at.step<m.steps.length&&story.at.time>=0)m.resume=story.at
  let on=null,job=null
  function start(s,m){
    on=own(m)?s:null;job=on?m:null
    if(!on){town.start(s,m);return}
    if(m.build)m.steps=m.build(story.answers)
    s.stepCount=m.steps.length
    town.start(s,m)
    s.part=m.part;s.breath=1;s.entry=0;s.waiting=false;s.eggs=m.eggs??0;s.shaken=0;s.lamps=0;s.ear=null;s.heard=-9;s.trend=0
    if(m.resume){s.eggs=m.resume.eggs??s.eggs;s.lamps=m.steps.slice(0,m.resume.step).filter(t=>t.lamp).length}
    else if(api.scene&&m.scene)api.scene(m)
  }
  function answer(s,m,key,value){
    story.answers[key]=value
    s.waiting=false
    if(m.build){
      // The step on hand is already in the game's hands: it changes in place.
      const n=s.step-1,now=m.steps[n],next=m.build(story.answers)
      for(const k in now)delete now[k]
      next[n]=Object.assign(now,next[n]);m.steps=next
      s.stepCount=s.total=next.length;s.target=now.at;s.radius=now.radius;s.heading=now.heading;s.instruction=now.instruction
      approach(s,m,now);api.entered?.(m,s,now)
    }
    const o=m.asks[key].options.find(o=>o[0]===value)
    if(o?.[3])say(...o[3].split(' · '))
    persist()
  }
  function approach(s,m,t){
    const a=m.steps[s.step-2]??{at:m.at,up:m.up}
    s.load=t.load??null
    s.way=Math.max(1,far(a.at,t.at))
    // Steps on the hills know their heights; the climbs of the story are all about as steep.
    s.grade=t.up!=null?(t.up-(a.up??t.up))/s.way:t.load==='doko'||t.lamp?.2:0
  }
  // A new step has begun.
  function enter(s,m,t){
    const first=!s.entry
    s.entry=s.step
    const from=m.steps[s.step-2]
    if(from?.lamp&&!first){s.lamps++;api.lamp?.()}
    approach(s,m,t);s.ear=null;s.trend=0
    if(!first)keep(s,m,from,t)
    api.entered?.(m,s,t)
    if(t.ask&&m.asks?.[t.ask]){
      if(api.ask){s.waiting=true;api.ask(m.asks[t.ask],v=>answer(s,m,t.ask,v))}
      else answer(s,m,t.ask,story.answers[t.ask]??m.asks[t.ask].options[0][0])
    }
  }
  // Only from where one can stand, and where the vehicle of the job can stand too.
  function keep(s,m,from,t){
    if(from.wet||from.deep||m.vehicle&&from.by!=='any'||t.trip||t.by==='tandem'||t.by==='doonga')return
    m.resume=story.at={id:m.id,step:s.step-1,time:s.time,hit:false,eggs:s.eggs}
    persist()
  }
  function tick(s,m,t,p,dt,inside,hit){
    if(!own(m))return town.tick(s,m,t,p,dt,inside,hit)
    // Nobody loses time by listening.
    if(api.busy()||s.waiting){s.time-=dt;return false}
    if(s.entry!==s.step)enter(s,m,t)
    if(s.waiting)return false
    if(town.tick(s,m,t,p,dt,inside,hit)===false)return false
    const d=far(p.pos,t.at)
    s.gone=clamp(1-d/(s.way??1))
    if(t.hunt){
      s.hidden=s.time-s.since<45&&!s.auto
      const near=Math.max(0,1-d/(t.deep?60:190));s.dog={at:t.at,near:Math.max(.12,near)}
      // Louder or fainter: a second ago against now, as an ear does it.
      if(!(s.time-s.heard<1.1)){s.trend=s.ear==null?0:Math.abs(s.ear-d)<1?0:s.ear>d?1:-1;s.ear=d;s.heard=s.time}
      s.instruction=t.instruction+(!s.hidden?' · somebody shows you the way':near>.82?' · very close now':s.trend>0?' · he gets louder':s.trend<0?' · he gets fainter':' · a bark, somewhere')
    }else{s.dog=null;s.hidden=false}
    if(t.deep&&!(p.y<-1.2)){
      s.hidden=false
      if(inside){s.instruction='He is under your feet · take the stairs down';return false}
    }
    if(m.eggs&&s.load&&!p.vehicle&&s.eggs>0){
      s.shaken=p.speed>5.4?s.shaken+dt:Math.max(0,s.shaken-dt*.5)
      if(s.shaken>1.6||p.crash){s.shaken=0;s.eggs--;say('Dilmaya',s.eggs===11?'I heard that. Eleven.':s.eggs===6?'Half. We call that scrambled.':s.eggs+' eggs.')}
    }
    if(m.storm){
      // It lets go of the lake while one rows home.
      s.gale=s.step>=s.stepCount-1?Math.max(0,(s.gale??1)-dt/45):Math.min(1,.35+s.time/60)
    }
    if(m.rival){
      const r=m.rival,left=Math.max(0,r.metres-s.time*r.pace)
      s.lead=left
      s.instruction=t.instruction+(left?' · '+r.name+' '+(left>950?(left/1000).toFixed(1)+' km':Math.round(left/10)*10+' m')+' from the finish':'')
    }
    if(t.dawn){s.music||=inside;s.open=Math.max(s.open??0,s.hold||0)}
    if(m.trek&&t.rest&&inside&&p.speed<.8)s.instruction=t.instruction.split(' · ')[0]+' · '+(t.photo?'look':'listen, drink, breathe')
  }
  // Breath, for walkers with a load and on the hills. It never stops anybody: whoever has none left walks.
  const out=[0,0,0]
  function pace(dt,dir,speed){
    const s=on
    if(!s||!s.load&&!job.trek)return dir
    const t=job.steps[s.step-1],boots=done('medals')?.5:1
    if(!dir||speed<2.4)s.breath=Math.min(1,s.breath+dt*(!dir||speed<.4?t?.rest?.5:.22:.08))
    else{
      const v=(speed-2.4)/1.8
      s.breath=Math.max(0,s.breath-dt*boots*v*(.0015+.03*Math.max(0,s.grade??0)+(s.load?.002:0)))
    }
    if(s.breath<=.02)s.winded=true
    else if(s.breath>.35)s.winded=false
    if(!dir)return dir
    const most=s.winded?2.1:s.load==='planks'?4.4:s.load?5.8:9
    if((dir[2]??4.2)<=most)return dir
    out[0]=dir[0];out[1]=dir[1];out[2]=most
    return out
  }
  // The builder's oar is felt in every boat, the storm only in its chapter. Both work on speed and
  // turning alone: where a hull can be is still decided by row() in activities.js.
  let clock=0
  function boat(dt,r){
    if(r.kind!=='doonga'||r.phase!=='rowing')return
    const quick=story.answers.name==='hawa'
    if(done('boat')&&r.pull>.4&&r.v>.5&&r.v<3.3)r.v+=dt*(quick?.42:.3)
    const gale=on&&job.storm?on.gale??0:0
    if(!gale)return
    clock+=dt
    const gust=Math.max(0,Math.sin(clock*.55)+.4*Math.sin(clock*1.7))*gale,off=Math.sin(r.heading-.9)
    r.turn-=dt*gust*off*(quick?.62:.36)
    r.v-=dt*gust*.34*Math.max(0,Math.cos(r.heading-4))*Math.min(1,Math.abs(r.v))
  }
  // Hour and sky of the moment, or nothing where the player's own stay.
  function hour(s,m){
    if(!m.light)return null
    const [a,b]=m.light,t=m.steps[s.step-1]
    let u=(s.step-1+(s.gone??0))/s.stepCount
    // The last morning waits at the edge of night until everybody stands there.
    if(m.dawn)u=t?.dawn?.55+.2*(s.open??0):s.step<5?Math.min(.55,u*1.1):.75+.25*(s.step-5+(s.gone??0))/(s.stepCount-4)
    return a+(b-a)*u
  }
  function sky(s,m){
    if(m.storm)return {cloud:.45+.55*(s.gale??.4),rain:.9*(s.gale??.4)}
    if(!m.dawn)return null
    const t=m.steps[s.step-1]
    // The whole point of the story: it opens while they stand there.
    return {cloud:s.step>4?.06:t?.dawn?.95-.89*clamp((s.open??0)*1.3):.95,rain:0}
  }
  function tips(s,m,hit){
    const more=town.tips(s,m,hit)
    if(!own(m))return more
    api.won={m,first:!m.done}
    m.resume=null;if(story.at?.id===m.id)story.at=null
    // Whoever has bought the scooter already gets what it cost.
    const twice=m.id==='saga-race'&&!story.rides&&town.wardrobe.owned.includes('scooter')?375:0
    return more+(s.eggs??0)*8+(m.trek?80:0)+twice
  }
  // Once, with the first time a chapter ends. Says what one got.
  function gift(id){
    const {wardrobe}=town
    if(id!=='saga-race'||story.rides)return
    story.rides=true
    if(!wardrobe.owned.includes('scooter'))wardrobe.owned.push('scooter')
    persist()
  }
  function lose(){on=job=null}
  Object.defineProperties(api,{state:{get:()=>on},job:{get:()=>job}})
  return Object.assign(api,{start,tick,tips,pace,boat,hour,sky,gift,lose,
    extra:{...town,jobs:[...town.jobs,...jobs],start,tick,tips,checkpoint:town.checkpoint}})
}
