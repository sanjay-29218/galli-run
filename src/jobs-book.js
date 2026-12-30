// Loaded with the big map. The pause sheet keeps driving controls clear on small screens.
import {pilot} from './jobs-pilot.js'
import {autoDrive} from './jobs-drive.js'
/*city*/import {onIsle,crossing} from './pokhara/isle.js'
/*end*/
import {spec} from './vehicles.js'
import {stock} from './jobs-story.js'
import {dressRider} from './jobs-gear.js'
/*city*/import {sky as lakeSky} from './pokhara/jobs.js'
/*end*/import {good,boardStyle} from './garage.js'
const $=id=>document.getElementById(id)
const cash=n=>'Rs '+n.toLocaleString('en')
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function jobBook({missions,session,index,world,notify,begin,way,release}){
  const {wardrobe,buy}=missions.extra
  const equip=world&&dressRider(world,wardrobe)
  const guide=$('guide'),dialog=document.createElement('dialog'),open=document.createElement('button')
  open.id='jobsOpen';open.textContent=/*city*/globalThis.POKHARA?'Sunita’s veranda · Garage':/*end*/'Mina’s kitchen · Garage'
  $('pauseTools').before(open)
  dialog.id='jobBook';dialog.setAttribute('aria-label',/*city*/globalThis.POKHARA?'Sunita’s veranda and garage':/*end*/'Mina’s kitchen and garage')
  const style=document.createElement('style')
  style.textContent=boardStyle
  document.head.append(style);document.body.append(dialog)
  function dismiss(){dialog.close();guide.close();release()}
  function show(message=''){
    const active=missions.state(),family=missions.list().filter(m=>m.chapter)
    const next=family.find(m=>!m.done),m=next??family[0]
    const at=family.indexOf(m),scrolled=dialog.scrollTop
    dialog.innerHTML=`<header><small>${/*city*/globalThis.POKHARA?'SUNITA’S VERANDA':/*end*/'MINA’S KITCHEN'} · ${next?m.chapter+' / '+family.length:'COMPLETE'}</small><button>Back</button></header>
      <div class="board"><section class="chapter"><div class="dots" aria-hidden="true">${family.map((f,i)=>`<i class="${f.done?'done':next&&i===at?'now':''}"></i>`).join('')}</div>
      <h2>${m.title}</h2><small>${m.place.toUpperCase()}</small><p><b>${m.speaker}</b>${m.blurb}</p>
      <button id="nextChapter">${active?active.auto?'Stop Auto':'Auto · current job':m.resume?'Resume · stop '+(m.resume.step+1):next?'Travel & start':/*city*/globalThis.POKHARA?'Play it again':/*end*/'Replay from Asan'}</button></section>
      <section class="shop"><div><h3><span lang="ne">ग्यारेज</span> Garage</h3><strong>${cash(missions.money)}</strong></div>
      <p>${wardrobe.owned.length} of ${stock.length} yours · Buy once, keep it · Call a ride while on foot</p><div class="goods"></div></section></div><footer role="status"></footer>`
    dialog.querySelector('header button').onclick=()=>dialog.close()
    const feedback=dialog.querySelector('footer')
    feedback.textContent=message
    $('nextChapter').onclick=()=>{
      if(active){dismiss();auto();return}
      const s=session.state()
      if(!session.leavable()||s.airborne){feedback.textContent='Stop or land first.';return}
      if(!m.vehicle){
        if(s.ride){
          const r=session.dismount()
          if(!r){feedback.textContent='Move to open ground first.';return}
          world?.park(r.kind,...r.pos,Math.PI-r.heading,r.y,0,r.fleet)
        }
        session.visit(m.resume?m.steps[m.resume.step-1].at:m.at,m.heading??0);world?.recenter(m.heading??0)
      }
      if(begin(m.id))dismiss()
      else feedback.textContent='Move to open ground first.'
    }
    for(const item of stock){
      const [key,title,,slot]=item,{el,btn,mine:owned,on,short}=good(item,wardrobe,missions.money)
      dialog.querySelector('.goods').append(el)
      btn.onclick=()=>{
        if(short){feedback.textContent=title+' · you have '+cash(missions.money)+', '+cash(short)+' more to go. Jobs and fares pay.';return}
        if(owned&&slot==='ride'){
          const s=session.state()
          if(active||s.ride||s.airborne||s.water||s.interior||s.onRoof){feedback.textContent='Finish the job and stand on foot.';return}
          if(missions.wallet.callRide){
            const message=missions.wallet.callRide(key)
            if(message)feedback.textContent=message
            else dismiss()
            return
          }
          // The economy pack can still be opening on a slow connection.
          const kind=key==='scooter'?'chari':key,place=session.spot(kind,s.pos,s.heading)
          session.mount(kind,place.at,place.heading);world?.recenter(place.heading)
          dismiss();return
        }
        if(buy(key)){
          show(!owned?title+' · yours to keep':title+(on?' removed':' equipped'))
          dialog.querySelector('[data-item="'+key+'"]').focus({preventScroll:true})
        }
      }
    }
    dialog.scrollTop=scrolled
  }
  open.onclick=()=>{show();dialog.showModal();dialog.scrollTop=0}
  const wheel=autoDrive(session,index/*city*/,globalThis.POKHARA?(x,z)=>world?.posts?.(x,z)??[]:null/*end*/)
  let sky,crossed=0
  function restore(){
    // Don't run past the next offer after finishing or dropping a job.
    if(session.state().auto)session.stop()
    if(sky){world.setWeather(sky,true);sky=null}
    crossed=0;wheel.reset()
  }
  function update(dt,s){
    equip?.(s)
    const m=missions.state()
    if(!m)return
/*city*/    if(globalThis.POKHARA&&world){
      // Someone in the story leaves a bicycle standing by the way.
      if(m.lend){const [kind,x,z,h]=m.lend;m.lend=null;if(!s.ride)world.park(kind,x,z,Math.PI-h,0,0)}
      const w=lakeSky(m,missions.list().find(j=>j.id===m.id))
      if(w){sky??=world.clock();world.setWeather(w)}
    }
/*end*/    if(m.id==='shower'&&world){
      sky??=world.clock()
      world.setWeather({cloud:1,rain:m.late?1:Math.max(0,.4-m.timeLeft/100)})
    }
    if(m.auto&&!compatible(m,s))stopAuto(m)
    if(m.auto&&!s.ride&&!s.auto/*city*/&&!s.excursion/*end*/){
      if(distance(s.pos,m.target)<m.radius){
        if(m.kind==='photo'/*city*/||m.photo/*end*/)session.nudge(0,0,m.heading)
      }/*city*/else if(globalThis.POKHARA&&way.active&&crossing(s,m.target)&&session.walkTo(crossing(s,m.target)))return
      // The sunrise photo is across the summit court, past the end of
      // the mapped stair. Follow a footpath there from the tea stop.
      else if(globalThis.POKHARA&&m.photo&&session.walkTo(m.target))return/*end*/
      else if(distance(s.pos,m.target)<36/*city*/+(m.board?34:globalThis.POKHARA&&onIsle(s.pos)?24:0)/*end*/&&session.walkTo(m.target))return
      // The street ends some way before the mark: across open ground from there.
      else if(/*city*/!crossed&&/*end*/way.goal!=null&&!session.go(way.goal)&&!crossed){crossed=1;session.walkTo(m.target)}
      crossed=Math.max(0,crossed-dt)
    }
  }
  // Do not walk away from a dropped bike or steer an unrelated vehicle.
  function stopAuto(m){
    m.auto=false;session.stop();wheel.reset()
  }
  function compatible(m,s){
    return m.any||m.vehicle===(s.ride?.kind??null)
  }
  function auto(){
    const m=missions.state()
    if(!m||m.fight)return false
    if(!m.auto&&!compatible(m,session.state())){notify(m.vehicle?'Get back on first.':'Continue on foot.');return true}
    m.auto=!m.auto
    // Auto goes to the job: its way comes back in place of a pin (quests.js).
    if(m.auto&&way.pinned)way.clear()
    if(!m.auto)session.stop()
    notify(m.auto?(session.state().ride?'Auto · steer to take over':'Auto · move to take over')+(m.gold?' · silver at most':''):'Auto off')
    return true
  }
  function drive(s,bars,dt,dir){
    const m=missions.state()
    if(!m?.auto)return
    if(!compatible(m,s))return stopAuto(m)
    if(way.pinned&&s.ride?.type!=='air'){m.auto=false;session.stop();notify('Auto off · you marked a place of your own');return}
    if(!bars){if(dir)m.auto=false;return}
    if(bars.steer||bars.throttle||bars.climb||bars.drift){m.auto=false;return}
    const r=s.ride
    if(r.type==='air')return pilot(m,r,bars)
/*city*/    if(m.afoot){bars.throttle=r.v>.3?-1:0;bars.drift=r.v<=.3;return}
/*end*/    if(!way.active)return
    way.guide(s)
    if(s.routing)return
    // A waiting customer is on the pavement. Stop Auto on the road beside them.
    const goal=m.work?{target:s.waypoint,radius:2.6}:m
    wheel.drive(goal,s,bars,dt,spec(r.kind)/*city*/,globalThis.POKHARA?world?.cars?.():null/*end*/)
  }
  const note=document.createElement('span')
  function receipt({bonus,tips,ending,title}){
    const card=$('jobFinish')
    if(!card)return
    const gains=[bonus?'Clean +'+bonus:'',tips?'Extra +'+tips:''].filter(Boolean)
    note.style.cssText='max-width:min(68vw,340px);white-space:normal;font-size:15px'
    note.textContent=[title,...gains,ending].filter(Boolean).join(' · ')
    card.append(note)
  }
  return {update,drive,auto,restore,receipt}
}
