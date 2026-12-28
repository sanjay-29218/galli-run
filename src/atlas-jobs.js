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
const groups={story:'Around town',momo:'Momo',taxi:'Taxi',ring:'Ring Road',gully:'Gully',walk:'On foot',photo:'On foot',flight:'In the air',wonders:'Wonders',flags:'Flags'}
function details(m){
  const info=[m.kind==='photo'?'Photo':groups[m.kind]]
  if(m.vehicle)info.push(label(m.vehicle))
  else if(m.kind==='photo')info.push('on foot')
  if(m.gold)info.push('Gold '+clock(m.gold))
  return info.join(' · ')
}
export function jobGroups(list){
  const result=new Map([...new Set(Object.values(groups))].map(k=>[k,[]]))
  for(const m of list){
    const record=!m.unlocked?'After '+m.lockedBy:
      m.score!=null&&!m.done?m.score+' / '+m.steps.length:
      m.medal?medal(m.medal)+' · '+clock(m.best,true):m.done?'Complete':''
    result.get(groups[m.kind]).push({name:m.title,ne:m.place,at:m.at,stop:m.at,
      fact:m.blurb,job:m.kind,record,detail:details(m),locked:!m.unlocked})
  }
  return [...result]
}

// Tiny enamel badges. Each cut is a single stroke at a 16-unit scale.
const badges={
  story:'M-5 5V-4L0-6L5-4V5L0 3ZM0-6V3',
  momo:'M-6 2Q-6-2 0-5Q6-2 6 2Q6 6 0 6Q-6 6-6 2M-2 1L0-5L2 1',
  taxi:'M-6 3V-1L-4-4H4L6-1V3ZM-4 3V5M4 3V5M-5-1H5',
  ring:'M-5 4V-4H5V2H0V-4M-5 0H5',
  gully:'M-6-5L1-2L-2 2L5 5M4 1L5 5H1',
  walk:'M0-4L-1-5L0-6L1-5ZM-5 1L-1-2L3 1H5M-1-2L0 1L4 6M0 1L-5 6',
  photo:'M-6-3H-3L-2-5H2L3-3H6V5H-6ZM2 1A2 2 0 1 1-2 1A2 2 0 1 1 2 1',
  flight:'M0-6V6M-6 1L0-3L6 1M-3 6L0 4L3 6',
  wonders:'M0-6L2-2L6-2L3 1L4 6L0 3L-4 6L-3 1L-6-2L-2-2Z',
  flags:'M-4 6V-6L5-2L-4 1'
}
for(const key in badges)badges[key]=new Path2D(badges[key])
export function jobIcon(c,p,x,y,r){
  c.save();c.translate(x,y);c.scale(r/10,r/10)
  c.strokeStyle='#fff2d8';c.lineWidth=2;c.fillStyle=p.locked?'#70675b':'#145844'
  c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();c.stroke()
  c.lineCap=c.lineJoin='round';c.lineWidth=1.6;c.stroke(badges[p.job]);c.restore()
}

let finishTimer
export function finish({medal:name,time,reward,best,bonus=0}){
  const card=$('jobFinish')
  $('finishMedal').textContent=medal(name);card.dataset.medal=name
  $('finishTime').textContent=clock(time,true)
  $('finishBest').textContent=clock(best,true)
  $('finishCash').textContent='+'+cash(reward-bonus)+(bonus?' + '+bonus+' clean':'')
  $('toast').hidden=true;card.hidden=false;clearTimeout(finishTimer)
  finishTimer=setTimeout(()=>card.hidden=true,5000)
}
export function jobHUD(jobs,text){
  const stage=$('stage'),end=$('jobFinish'),cue=$('airCue'),panel=$('taskHUD')
  let balance,timer,offer,previous
  $('dropJob').onclick=()=>jobs.quit()
  $('jobOffer').onclick=()=>jobs.begin()
  end.onclick=()=>end.hidden=true
  window.addEventListener('keydown',e=>{
    // Driving keys go on working while the result is up.
    if(end.hidden||e.repeat||e.key!=='Escape'&&e.key!=='Enter')return
    end.hidden=true;e.preventDefault();e.stopImmediatePropagation()
  },true)
  function showMission(state,s,yaw){
    if(panel.hidden===!!state){
      panel.hidden=!state;stage.classList.toggle('onTask',!!state)
      if(state&&!state.opening)$('toast').hidden=true
    }
    if(state&&!end.hidden)end.hidden=true
    const flight=state?.kind==='flight'&&state.target&&s
    if(cue.hidden===!!flight)cue.hidden=!flight
    if(!state)return
    const {title,instruction,checkpoint=state.step,total=state.stepCount,timeLeft,hold=0,progress=0}=state
    text('taskTitle',title??'Mission')
    const touch=stage.classList.contains('touch')
    const tip=state.id==='firstWalk'?(touch?'Stick to walk · Follow the arrows':'WASD · Follow the arrows'):
      state.id==='firstRide'?(touch?'Stick up to pedal · Down to stop':'W to pedal · S to stop'):
      state.id==='firstDrive'?(touch?'Stick down to stop at the pond':'Keep left · S to stop by the pond'):null
    text('taskInstruction',tip??instruction??'')
    text('taskCount',total?'CHECKPOINT '+(checkpoint??1)+' / '+total:'MISSION')
    text('taskTime',Number.isFinite(timeLeft)?clock(timeLeft):'')
    $('taskTime').classList.toggle('urgent',Number.isFinite(timeLeft)&&timeLeft<10)
    const pct=Math.round((hold||progress)*100)
    if(previous!==pct){$('taskBar').style.width=pct+'%';previous=pct}
    $('taskBar').classList.toggle('holding',hold>0)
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
    if(jobs.offer!==offer){
      offer=jobs.offer;$('jobOffer').hidden=!offer
      $('mission').hidden=!!offer?.intro&&!offer.done
      if(offer){
        if(offer.intro&&!offer.done)end.hidden=true
        text('offerTitle',offer.title)
        text('offerMeta',offer.intro&&!offer.done?(stage.classList.contains('touch')?'Tap to start':'Press F to start'):details(offer))
      }
    }
    if(balance!==jobs.money){
      if(balance!=null){
        clearTimeout(timer);stage.classList.add('paid')
        timer=setTimeout(()=>stage.classList.remove('paid'),4500)
      }
      balance=jobs.money;text('money',cash(balance));text('pauseMoney',cash(balance))
    }
  }
  // The opening offer and its active instruction replace the old timed
  // sequence. No hints expire while choosing a direction or learning a control.
  function clearHint(){$('hint').hidden=true}
  return {showMission,update,firstTime:clearHint,moved:clearHint,mapped:clearHint}
}
