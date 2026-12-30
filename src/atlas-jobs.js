import {label} from './vehicles.js'
import {metres} from './atlas-places.js'

const $=id=>document.getElementById(id)
const cash=n=>'Rs '+n.toLocaleString('en')
const medal=name=>name.charAt(0).toUpperCase()+name.slice(1)
function clock(t,precise=false){
  const n=precise?Math.round(t*100):Math.ceil(t)
  const s=precise?Math.floor(n/100):n
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+(precise?'.'+String(n%100).padStart(2,'0'):'')
}
const groups={story:'Around town',momo:'Momo',taxi:'Taxi',ring:'Ring Road',gully:'Gully',walk:'On foot',photo:'On foot',flight:'In the air',wonders:'Wonders',flags:'Flags'/*two*/,travel:'To the other city'/*one*/}
function details(m){
/*two*/  if(m.kind==='travel')return m.price
/*one*/  if(m.kind==='taxi')return 'Pick up a passenger'
  const info=[m.kind==='photo'?'Photo':groups[m.kind]]
  if(m.vehicle)info.push(label(m.vehicle))
  else if(m.kind==='photo')info.push('on foot')
  if(m.gold)info.push('Gold '+clock(m.gold))
  return info.join(' · ')
}
export function jobGroups(list){
  const result=new Map([...new Set(Object.values(groups))].map(k=>[k,[]]))
  const story=/*city*/globalThis.POKHARA?'Sunita’s veranda':/*end*/'Mina’s kitchen'
  if(list.some(m=>m.chapter))result.set(story,[])
  for(const m of list){
    const record=!m.unlocked?'After '+m.lockedBy:
      m.score!=null&&!m.done?m.score+' / '+m.steps.length:
      m.medal?medal(m.medal)+' · '+clock(m.best,true):m.done?'Complete':''
/*city*/    if(m.shelf&&!result.has(m.shelf))result.set(m.shelf,[])
/*end*/    result.get(/*city*/m.shelf??/*end*/(m.chapter?story:groups[m.kind])).push({name:/*city*/m.part?m.part+' · '+m.title:/*end*/m.chapter?m.chapter+' · '+m.title:m.title,ne:m.place,at:m.at,stop:m.at,
      fact:m.blurb,job:m.kind,record,detail:details(m),locked:!m.unlocked})
  }
  return [...result].sort(([a],[b])=>Number(b===story)-Number(a===story))
}

// What somebody says: the name on its own line, the words under it, long enough to be read.
let speechTimer
export function speak(who,line){
  const place=$('speech')
  clearTimeout(speechTimer);place.textContent=''
  if(!line)return
  const words=document.createElement('p'),name=document.createElement('b')
  name.textContent=who;words.append(name,' ',line);place.append(words)
  // As wide as its longest line: evenly broken lines would leave a hollow plate.
  const all=document.createRange();all.selectNodeContents(words)
  words.style.width=Math.ceil(all.getBoundingClientRect().width)+42+'px'
  speechTimer=setTimeout(()=>place.textContent='',Math.min(9000,Math.max(3400,1700+line.length*55)))
}
let finishTimer,countFrame
export function finish({medal:name,time,reward,best}){
  const card=$('jobFinish')
  $('finishMedal').textContent=medal(name);card.dataset.medal=name
  $('finishTime').textContent=clock(time,true)
  $('finishBest').textContent=clock(best,true)
  const amount=$('finishCash'),started=performance.now()
  cancelAnimationFrame(countFrame)
  function count(now){
    const t=card.hidden?1:Math.min(1,Math.max(0,(now-started)/750))
    amount.textContent='+'+cash(Math.round(reward*(1-(1-t)**3)))
    if(t<1)countFrame=requestAnimationFrame(count)
  }
  amount.textContent='+'+cash(0)
  countFrame=requestAnimationFrame(count)
  $('toast').hidden=true;card.hidden=false;clearTimeout(finishTimer)
  finishTimer=setTimeout(()=>card.hidden=true,4000)
}
export function jobHUD(jobs,text){
  const stage=$('stage'),end=$('jobFinish'),cue=$('airCue'),panel=$('taskHUD')
  let balance,timer,offer,previous
  const auto=$('autoJob'),pass=$('passMark'),aside=$('asideMark'),left=new Map()
  auto.onclick=()=>jobs.book?.auto()
  // The small marks under a job. Each is there only while it matters; its line runs out with it.
  function mark(el,share){
    const on=share>0
    if(el.hidden===on)el.hidden=!on
    const n=Math.ceil(share*48)
    if(on&&left.get(el)!==n){left.set(el,n);el.lastElementChild.style.scale=n/48+' 1'}
  }
  function marks(state){
    const can=!!jobs.book&&!state.fight,on=!!state.auto
    if(auto.hidden===can)auto.hidden=!can
    if(auto.ariaPressed!==String(on))auto.setAttribute('aria-pressed',on)
    mark(aside,state.aside?.left??0)
    mark(pass,state.combo?(state.until-state.time)/12:0)
    if(state.combo){text('passCount','×'+state.combo);text('passPay','Clean pass · Rs '+state.passPay)}
  }
  $('dropJob').onclick=()=>jobs.quit()
  $('jobOffer').onclick=()=>jobs.begin()
  end.onclick=()=>end.hidden=true
  window.addEventListener('keydown',e=>{
    // Driving keys go on working while the result is up.
    if(end.hidden||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/^(Key[WASDHGCV]|Arrow|Shift|Space)/.test(e.code))return
    end.hidden=true
    // F puts the card away. The next F starts the next job, once it can be read.
    if(['Escape','Enter','KeyF'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation()}
  },true)
  function showMission(state,s,yaw){
    if(panel.hidden===!!state){
      panel.hidden=!state;stage.classList.toggle('onTask',!!state)
      if(state&&!state.opening)$('toast').hidden=true
    }
    if(state&&!end.hidden)end.hidden=true
    const flight=/*city*/(/*end*/state?.kind==='flight'/*city*/||(s?.excursion||s?.beyond)&&state)/*end*/&&state.target&&s
    if(cue.hidden===!!flight)cue.hidden=!flight
    if(!state)return
    marks(state)
    const {title,instruction,checkpoint=state.step,total=state.stepCount,timeLeft,hold=0,progress=0}=state
    text('taskTitle',(state.replay?'Replay · ':'')+(title??'Mission'))
    const touch=stage.classList.contains('touch')
    const tip=state.id==='firstWalk'?(touch?'Move with the stick · Follow the gold line':'WASD to move · Follow the gold line'):
      state.id==='firstRide'?(touch?'Push up to pedal · Pull back to stop by the car':'W to pedal · S to stop by the car'):
      state.id==='firstDrive'?(touch?'Keep left · Pull back to stop at the pond':'Keep left · S to stop by the pond'):null
    text('taskInstruction',tip??instruction??'')
    // How far is always there. A count only where there is something to count.
    const far=flight||state.hidden||!s?.taskTarget?'':s.routing?'…':metres(s.distance)
    const count=total>1?(checkpoint??1)+' / '+total:state.vehicle?flight?'FLY':'RIDE':'ON FOOT'
    text('taskCount',(state.auto?'AUTO · ':'')+count+(far?' · '+far:''))
    const timed=Number.isFinite(timeLeft),due=state.deadline&&timed
    text('taskTime',timed?clock(timeLeft):state.late?'BASE PAY':'')
    $('taskTime').classList.toggle('due',!!due)
    $('taskTime').classList.toggle('urgent',timed&&timeLeft<(due?30:10))
    const held=state.aside?.held||hold,pct=Math.round((held||progress)*100)
    if(previous!==pct){$('taskBar').style.width=pct+'%';previous=pct}
    $('taskBar').classList.toggle('holding',held>0)
    if(flight){
      const [x,z,h]=state.target,dx=x-s.pos[0],dz=z-s.pos[1]
      s.airTarget=s.taskTarget=true;s.front=-1;s.rail=s.pos;s.label=title;s.waypoint=state.target
      s.distance=Math.hypot(dx,dz);s.routing=false
      cue.firstElementChild.style.transform='rotate('+(Math.atan2(dx,-dz)-yaw)+'rad)'
      text('airDist',metres(Math.hypot(dx,dz))+(h!=null?' · '+Math.round(h)+' m alt':''))
    }
  }
  function update(s,yaw){
    showMission(jobs.state(),s,yaw)
    const next=end.hidden?jobs.offer:null
    if(next!==offer){
      offer=next;$('jobOffer').hidden=!offer
      if(offer){
        text('offerTitle',(offer.done&&!offer.generated&&offer.best!=null?'Replay · ':'')+offer.title)
        text('offerMeta',offer.intro&&!offer.done?(stage.classList.contains('touch')?'Tap to start':'Press F to start'):details(offer))
      }
    }
    // Leave free exploration unmarked until a pickup is close. Explicit
    // pins, Auto, stamps and the second leg of a delivery take precedence.
    const quiet=!s.waypoint&&!s.auto&&!s.detour&&
      (s.phase===2||s.distance>(s.phase?600:120)||!!offer||!!s.ride&&!s.phase||!end.hidden||stage.classList.contains('unconscious'))
    const mission=$('mission'),hide=quiet&&!s.ride
    if(mission.hidden!==hide)mission.hidden=hide
    mission.classList.toggle('exitOnly',quiet&&!!s.ride)
    if(quiet){
      s.front=-1;s.rail=s.pos;s.goal=null;s.progress=0
    }
    if(balance!==jobs.money){
      if(balance!=null){
        clearTimeout(timer);stage.classList.add('paid')
        timer=setTimeout(()=>stage.classList.remove('paid'),4500)
      }
      balance=jobs.money;if(jobs.work)jobs.work.balance(balance);else text('money',cash(balance))
      text('pauseMoney',cash(balance))
    }
  }
  // The opening offer and its active instruction replace the old timed
  // sequence. No hints expire while choosing a direction or learning a control.
  function clearHint(){$('hint').hidden=true}
  return {showMission,update,firstTime:clearHint,moved:clearHint,mapped:clearHint}
}
