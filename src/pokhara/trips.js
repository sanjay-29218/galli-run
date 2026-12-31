import {rise} from '../terrain.js'
import {tandem,glide,boardBoat,row,ashore,afloat,dockAt,zipline,slide,docks,launch,field,zipEnd,landings,boardRaft,haul} from './activities.js'
import {seats,sitDown,swing,stepOff} from './swings.js'
import {tripWorld} from './trip-world.js'
import {zip as station} from './places/zip.js'
import {kit as hills} from './hills/index.js' // HILLS: bungee, raft, ultralight, downhill, viewpoints
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const swings=seats.map(seat=>({point:seat.at,radius:1.65,label:'Sit on swing',make:()=>sitDown(seat)}))
const starts=[
  {point:launch,radius:32,label:'Tandem paraglide',make:tandem},
  {point:station.at,radius:28,label:'Ride the zipline',make:zipline},
  ...docks.map((d,i)=>({point:d.ashore,radius:i?14:38,label:'Row a doonga',make:()=>boardBoat(.09,i)})),
  ...landings.map((d,i)=>({point:d.ashore,radius:7,label:'Take the rope ferry',make:()=>boardRaft(i)}))
]
export function excursions({data,index,session,stage,notify,world,canPlay,release,refresh,audio,way}){
  hills.host={session,stage,notify,world,release,audio,way}
  const w=tripWorld(data,index)
  const ui=document.createElement('div')
  ui.id='excursions'
  ui.innerHTML=`<style>
    #excursions{max-width:100%;text-align:center;color:var(--chuna);font:700 15px/1.4 DM,sans-serif;pointer-events:none}
    #excursions div{width:max-content;max-width:100%;margin:auto;padding:7px 16px;background:#17110ed4;border-radius:4px}
    #excursions b{color:var(--haldi);font-variant-numeric:tabular-nums}#excursions small{display:block;font-size:13px}
    #excursions button{pointer-events:auto;touch-action:none;display:inline-flex;align-items:center;gap:12px;min-height:48px;margin:8px 4px 0;padding:7px 20px 6px;font:400 21px/1.15 var(--sign);color:var(--chuna);background:var(--plate-2);border:2px solid var(--brass);border-radius:4px}
    #excursions kbd{margin-left:-10px;font:800 14px/1 DM,sans-serif;color:var(--lac);background:var(--chuna);border-radius:4px;border-bottom:3px solid #b9a983;padding:7px 10px 6px}
    #excursions [hidden],#excursions[hidden],.atlas #excursions,.welcoming #excursions,.excursion #ride,.excursion #jumpBtn,.excursion #action,.excursion #hint,.excursion #fightButtons,.excursion #handBtns,.excursion #gestureBtn,.excursion #actions,.excursion #work,#stage:has(#excursions:not([hidden])) :is(#ride,#hint),#stage:has(#hillsport:not([hidden])) #hint{display:none!important}
    @media(max-width:760px){#excursions{font-size:13px}#excursions button{font-size:18px;padding-inline:14px}}
    /* Upright, the buttons keep to the right of the thumb stick, and those of a short screen clear of the taxi. */
    @media(max-width:600px) and (orientation:portrait){.touch #excursions{box-sizing:border-box;width:calc(100vw - 2*var(--left));text-align:right}
      .touch #excursions button{white-space:nowrap}
      .touch.excursion #excursions{padding-left:140px}
      .touch #excursions div{margin-left:50%;translate:calc(-50% - 70px);max-width:calc(100% + 140px);text-align:center}}
    @media(max-width:600px) and (max-height:600px) and (orientation:portrait){
      .touch:not(.excursion) #excursions{text-align:left}
      /* The job offer lifts the boatman's call beside Hire taxi. Leave the controls still. */
      .touch:not(.excursion):has(#excursions:not([hidden])) #speech{align-self:flex-start}
      .touch:not(.excursion):has(#excursions:not([hidden])) #speech p{max-width:calc(100vw - var(--left) - var(--right) - 120px);font-size:15px;padding:7px 10px}
      .touch:has(#excursions:not([hidden])):has(#speech p) #where{display:none}}
  </style><div><b></b><small></small></div><button></button><button>Brake</button><button>Spiral</button>`
  // One of the plates at the foot of the picture: they stand on each other, so none covers another.
  document.getElementById('actions').before(ui)
  const [action,brake,spiral]=ui.querySelectorAll('button'),help=ui.querySelector('small'),meter=ui.querySelector('b')
  const held=new Set()
  for(const button of [brake,spiral]){
    button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);held.add(button)}
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=()=>held.delete(button)
  }
  let active=null,near=null,auto=true
  const clear=()=>{
    active=near=null;held.clear();stage.classList.remove('excursion');ui.hidden=true
  }
  clear()
  const visit=session.visit,reset=session.reset
  session.visit=(...args)=>{clear();return visit(...args)}
  session.reset=(...args)=>{clear();return reset(...args)}
  function finish(pos,message,ms=2800){
    const h=active.heading
    release();session.visit(pos,h);world.recenter(h);notify(message,ms);refresh()
  }
  function interact(){
    if(!canPlay())return false
    if(active){
      if(hills.ready?.sports.press(active))return true
      if(active.kind==='swing'){
        active.leaving=true
        return true
      }
      if(active.phase==='rowing'){
        const landed=ashore(active,w)
        if(landed)finish(landed,'Back on shore')
        else notify('Stop beside a jetty to step ashore',1900)
      }else if(active.kind==='tandem')auto=!auto
      return true
    }
    const s=session.state()
    const start=available(s)
    if(!start)return false
    if(start.act){start.act(s);refresh();return true}
    const next=start.make(w)
    if(next.craft&&!afloat(next,w)){notify('Wait for the boat to pass',1600);return true}
    session.stop();release()
    active=next;auto=true
    session.step(0,null,{excursion:active})
    stage.classList.add('excursion')
    world.recenter(active.heading)
    refresh()
    return true
  }
  action.onclick=interact
  function available(s){
    if(s.ride||s.water||s.auto||s.airborne||!canPlay())return null
    let start=hills.ready?.boats.offer(s.pos)??starts.find(p=>distance(s.pos,p.point)<=p.radius)
    // The two reach circles overlap. Offer the plank the player is beside.
    for(const seat of swings){
      const d=distance(s.pos,seat.point)
      if(d<=seat.radius&&(!start||d<distance(s.pos,start.point)))start=seat
    }
    if(!start)return hills.ready?.sports.offer(s)
    // One key, one thing: beside a scooter E takes the scooter, unless one stands at the very jetty.
    return start&&distance(s.pos,start.point)>7&&world.bike?.(...s.pos)?null:start
  }
  function hud(s,touch,dt){
    near=available(s)
    ui.hidden=!!hills.ready?.sports.hud(active,s,touch,dt)&&!!active||!active&&!near
    if(ui.hidden)return
    const r=active,fly=r?.kind==='tandem',boat=r?.phase==='rowing',raft=r?.kind==='raft'
    const entry=r?null:near
    hills.ready?.boats.layout(ui,r??entry)
    const dock=boat&&dockAt(r)
    const seated=r?.kind==='swing'
    action.hidden=!!r&&!fly&&!dock&&(!seated||r.leaving)
    const label=(touch?'':'<kbd>E</kbd>')+(entry?.label??(seated?'Step off':boat?'Step ashore':auto?'Fly freely':'Guide me'))
    if(action.innerHTML!==label)action.innerHTML=label
    brake.hidden=!touch||!r||!!r.leaving
    brake.textContent=fly?'Flare':'Brake'
    spiral.hidden=!touch||!fly
    ui.querySelector('div').hidden=!r
    if(!r)return
    if(seated){
      meter.textContent=r.leaving?'Stopping…':'Phewa Lake'
      help.textContent=r.leaving?'':touch?'Push up to swing · Hold Brake to slow down':'W to swing · S or Space to slow down'
      return
    }
    const speed=Math.round(Math.abs(r.v)*3.6)+' km/h'
    meter.textContent=fly?Math.round(r.agl)+' m AGL · '+speed+' · Lift '+r.lift.toFixed(1)+' m/s':
      boat?speed+' · '+(dock?dock.name:r.craft&&touch?hills.ready.boats.nearest(r.pos):docks.map(d=>Math.round(distance(d.water,r.pos))+' m to '+d.name).join(' · ')):
      raft?Math.round(Math.abs(landings[1-r.from].u-r.u))+' m to '+landings[1-r.from].name:
      speed+' · '+Math.round(r.y-rise(...r.pos))+' m high · '+Math.ceil(r.length-r.travel)+' m left'
    help.textContent=fly?(touch?'Stick to turn · Pull back to brake':'A/D turn · S brake · Shift spiral · Space flare')+(auto?' · Assisted landing':' · Free flight'):
      r.craft?r.craft.help(touch):boat?(touch?'Push to row · Steer with stick':'W/S row · A/D steer · Space brake'):
      raft?(touch?'Push up to help pull the rope':'W to help pull the rope · Space to stop'):(touch?'Hold Brake to slow down':'S to slow down · Automatic landing')
  }
  function tick(dt,input){
    const r=active
    if(!r)return false
    const own=hills.ready?.sports.tick(r,dt,input)
    if(own){
      if(own.at){if(own.heading!=null)r.heading=own.heading;finish(own.at,own.text,own.long?6500:undefined)}
      if(active)session.step(dt,null,{excursion:r})
      return true
    }
    const stop=input.drift||held.has(brake)
    if(r.kind==='swing'){
      swing(r,dt,{pull:input.throttle,brake:stop})
      if(r.leaving&&Math.abs(r.a)<.055&&Math.abs(r.w)<.23)finish(stepOff(r),'Back on your feet',1200)
    }else if(r.kind==='tandem'){
      const weight=input.steer,spiralling=input.boost||held.has(spiral)
      glide(r,dt,{run:auto||r.phase!=='flying',weight,spiral:spiralling,
        brake:input.throttle<0?-input.throttle:undefined,flare:stop},w)
      if(r.result){
        const wet=r.result.water
        const unsafe=wet||index.inside(...r.pos,.4)||index.roof(...r.pos)>1
        finish(unsafe?field:r.pos,wet?'Splash! Rescued at Phewa landing':r.result.field?'Landed at Phewa':'Back on the ground')
      }
    }else if(r.phase==='rowing'){
      row(r,dt,{pull:input.throttle,steer:input.steer,brake:stop},w)
    }else if(r.kind==='raft'){
      haul(r,dt,{pull:input.throttle,brake:stop||input.throttle<0})
      if(r.phase==='arrived')finish(landings[1-r.from].ashore,r.from?'Back on the town bank':'Welcome to Fish Tail Lodge')
    }else{
      slide(r,dt,{go:true,brake:stop||input.throttle<0})
      if(r.phase==='arrived')finish(zipEnd,'Welcome to Hemja')
    }
    if(active)session.step(dt,null,{excursion:r})
    return true
  }
  // Auto can take the same boat offered to the player at the ghat.
  // Check the intended jetty before releasing the walking guide.
  const canBoard=point=>available({...session.state(),auto:false})?.point===point
  return {interact,canBoard,hud,tick,get active(){return active}}
}
