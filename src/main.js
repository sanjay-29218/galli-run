import {batting} from './cricket-hud.js'
/*city*/import {excursions} from './pokhara/trips.js'
import {helm} from './pokhara/job-auto.js'
/*end*/import {atShop,shopFile} from './shop-signs.js'
import {initShopData} from './shop-data.js'
import { createWorld } from './world.js'
import {bench} from './bench.js'
import {graphicsMenu} from './graphics-menu.js'
import {Q,recipe,advice,firstLevel,pilot,stopwatch,gpuName,device} from './quality.js'
import { newSession,PACE,WALK,SPRINT } from './session.js'
import { cityIndex } from './spatial.js'
import {openValley} from './valley.js'
import {prepareMap,openNetwork} from './open-map.js'
import { places } from './places/index.js'
import { extras,sites } from './landmarks/index.js'
import {label as vehicleLabel,typeOf} from './vehicles.js'
import {metres,areas} from './atlas-places.js'
import {flying,flyMode} from './fly.js'
import {studio} from './atlas-photo.js'
import {BASE,DECK,radial} from './insides/dharahara.js'
import {brushWheel} from './life-wheels.js' // INSIDES
import {wheel,local as currentGesture,advance as advanceGesture,begin as beginGesture} from './emotes.js'
import {mouseLook} from './mouse-look.js'
import {pointerKind} from './pointer-kind.js'
import {preferences} from './atlas-settings.js'
import {jobHUD,finish,speak} from './atlas-jobs.js'
import {rise,initTerrain} from './terrain.js'
import { sound } from './sound.js'
import {onAir,label} from './radio/onair.js'
import {takeovers,takePrompt,refusal} from './takeover.js'
import {streetFights} from './fight-game.js'
import { quests } from './quests.js'
import {arrivals} from './arrival.js'
import {saved as savedCharacter} from './characters/profile.js'
import {gameDoor} from './games/door.js'
import { senses } from './senses.js'
import { atlas } from './atlas.js'
import { presets,timeLabel } from './weather.js'
import {loadAssets,breathe} from './assets.js'
import {WebGLRenderer} from 'three'
import {lobby} from './lobby.js'
/*two*/import {keepPlace} from './cities.js'
/*one*/import {NET_SERVER,FEEDBACK} from './net/config.js'
import {openEconomy} from './economy/open.js'
import {feastMenu} from './events/menu.js'
import {startTextureUploads} from './open-gpu.js'
import {talks} from './talk/load.js'
import {pictured} from './atlas-facts.js'
import {loadRooms} from './interiors/find.js'
import {steeringFeel} from './steering.js'
// Feedback is a separate pack, preloaded at its normal priority after the first frame.
async function openFeedback(game){
  const bytes=await globalThis.galliInflate(await globalThis.galliBlob('feedback'))
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  try{return (await import(url)).feedback(game)}finally{URL.revokeObjectURL(url)}
}
async function boot(opening){
const $=id=>document.getElementById(id)
window.galliBlob=opening.blob
window.galliBlobSync=opening.blobSync
window.galliTripArt=opening.tripArt
delete window.galliOpen
performance.mark('open:code')
const audio=opening.audio=sound({unlocked:opening.context})
audio.prepare()
if(opening.context)audio.start()
const savedHero=savedCharacter().character
const canvasEl=$('world')
// Parts of the picture set by hand count from the first picture on; replaced below once there is a city.
const graphics={late:false,changed(){this.late=true},redraw(){}}
const graphicsPage=graphicsMenu({changed:()=>graphics.changed(),redraw:()=>graphics.redraw()})
let earlyRenderer=null,earlyUpload=null
try{
  if(canvasEl.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})){
    earlyRenderer=new WebGLRenderer({canvas:canvasEl,alpha:false,antialias:false,powerPreference:'high-performance'})
    firstLevel(earlyRenderer.getContext(),$('quality').value,bench)
    earlyRenderer.resetState()
    earlyRenderer.info.autoReset=false;earlyRenderer.debug.checkShaderErrors=false
  }
}catch{}
const artPromise=loadAssets(opening,savedHero,textures=>{
  if(earlyRenderer)earlyUpload=startTextureUploads(earlyRenderer,textures)
}).catch(error=>({error}))
await breathe()
const pack=await opening.datapack
delete opening.datapack
window.galliPack=pack
initTerrain(pack.terrain)
globalThis.__initHousesMap?.(pack.housesMap)
await breathe()
initShopData(pack.shopMap)
const result=await opening.map
delete opening.map
const {valley,tables,fields,links}=result instanceof ArrayBuffer?prepareMap(new Uint8Array(result)):result
await breathe()
const data=openValley(valley),profiles=pack.relief
data.add(extras)
const index=cityIndex(data,places,true,tables)
performance.mark('open:index')
await breathe()
const graph=openNetwork(data,links),session=newSession(data,index,graph,fields)
const arrival=arrivals(session,(...a)=>world?world.obstacles(...a):[])
arrival.ready=p=>!world||world.arrived(p)
// Before the city is built, so that a remembered starting place is what gets built.
const PLACE=globalThis.POKHARA?'galli-run-place-pokhara':'galli-run-place',TOWER_SAVE='galli-dharahara'
let savedPlace,returning=false
try{
  const saved=sessionStorage.getItem(PLACE)??(globalThis.POKHARA||opening.picked?null:localStorage.getItem(TOWER_SAVE))??JSON.stringify(opening.resume)
  if(saved){
    sessionStorage.removeItem(PLACE)
    if(!globalThis.POKHARA)localStorage.removeItem(TOWER_SAVE)
    const at=JSON.parse(saved)
    if([3,5].includes(at?.length)&&at.every(Number.isFinite)){
      savedPlace=at
      returning=at[3]>0&&radial(at[0],at[1])<8
    }
  }
}catch{}
const title=opening.welcome?lobby(session,opening,!!savedPlace,returning):null
opening.progress(.82)
performance.mark('open:session')
await breathe()
const overlay=$('overlay'),stage=$('stage'),canvas=$('world'),guide=$('guide')
// Before the capture handlers for games, story scenes, interiors and free flight.
window.addEventListener('keydown',e=>{
  if(feedback?.open)return feedback.key(e)
  if(e.code!=='KeyI'||!FEEDBACK||travelling||$('lobbyFeedback').hidden||e.ctrlKey||e.metaKey||e.altKey||
    e.isComposing||e.keyCode===229||e.target.isContentEditable||e.target.matches?.('textarea,select,input:not([type=range],[type=radio],[type=checkbox]),[role=textbox]'))return
  e.stopImmediatePropagation();e.preventDefault()
  if(!e.repeat)tellUs()
},true)
const map=atlas(overlay,$('mini'),data,index,session,{invalidate:()=>needsDraw=true,notify,travel,tap:()=>audio.play('tap',{gain:.28})})
let inside,mouse,friends,feedback,fly,welcoming=opening.welcome,travelling=false,tapTimer,tapAt

const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches
function travel(stop,heading,name,roofY){
  if(travelling||inside?.active)return
  const ride=session.state().ride
  if(ride){
    getOff()
    if(session.state().ride)return
  }
  map.way.clear()
  travelling=true;release();stage.classList.add('travelling')
  setTimeout(()=>{
    session.visit(stop,heading,roofY);world?.recenter(heading)
    setMap(false);overlay.focus();notify(name,1800)
    // The curtain stays until one stands on free ground, at most a second.
    const until=performance.now()+1000
    const lift=()=>{
      if(arrival.pending&&performance.now()<until){requestAnimationFrame(lift);return}
      stage.classList.remove('travelling');travelling=false
    }
    requestAnimationFrame(()=>requestAnimationFrame(lift))
  },reduceMotion?0:170)
}
let world,fight,topView=false,needsDraw=true,toastTimer,hint=true
let width,height,ratio=1,maxRatio=1
const phone=device().small
let driver,clockGpu,arrived=false,began=0
let runningMeter=false,times=[],meterTime=0,fps=0,slow=0
let nightNow=0,touch=false,sprinting=false,sliding=false,weatherMode='sun',wet=0
const keys=new Set(), step=1/60
let beside=null
const startTime=performance.now()
// The picture of the way between the cities still hides the street.
let unseen=0
const underway=()=>!!opening.trip&&!!$('trip')&&!$('trip').classList.contains('gone')
const icon=(btn,name)=>$(btn).querySelector('use').setAttribute('href','#'+name)
function notify(text,ms=2900){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,ms)
}
addEventListener('galli-outdated',()=>notify('A new version is ready. Reload the page to get it.',9000))
if(opening.outdated)notify('A new version is ready. Reload the page to get it.',9000)
let tasks
function showHint(){
  if(topView)tasks?.mapped()
  else if(!hint)tasks?.moved()
}
function setMap(on){
  if(world&&(fight?.down||inside?.active))return
  topView=on||!world
  canvas.hidden=topView;stage.classList.toggle('atlas',topView)
  $('atlasUI').hidden=!topView
  overlay.setAttribute('aria-label',topView?/*city*/globalThis.POKHARA?'Pokhara Valley map. Drag to pan, scroll to zoom, tap a place or street.':/*end*/'Kathmandu Valley map. Drag to pan, scroll to zoom, tap a place or street.':'Move with W A S D or the thumb stick. Move the mouse or drag to look around.')
  clearTimeout(tapTimer);tapAt=null;map.close()
  $('mapBtn').setAttribute('aria-pressed',String(topView));$('mapBtn').disabled=!world&&!lost
  // Without a 3D city there is nothing to close the map to; after a lost picture the button brings 3D back.
  icon('mapBtn',!topView?'map':lost?'view':'close');$('mapBtn').hidden=!world&&!lost
  $('mapBtn').querySelector('span').textContent=!topView?'Map':lost?'3D':'Close'
  $('mapBtn').title=topView&&world?'Close the map (M or Esc)':'Toggle map (M)'
  $('mapBtn').setAttribute('aria-label',topView&&world?'Close the map':'Toggle map')
  if(topView)mouse?.free()
  else{release();overlay.focus({preventScroll:true});mouse?.capture()}
  if(topView&&width){release();map.reset();$('toast').hidden=true;$('jobFinish').hidden=true}
  else if(!topView)map.resizeMini()
  times.length=0;showHint();needsDraw=true
}
function fallback(){
  inside?.drop();inside=null
  world=null;session.obstacles=()=>[];setMap(true)
  notify('3D unavailable. You can play on the map.',5000)
}
let lost=false
try {
  if(!earlyRenderer&&!canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'}))throw Error('WebGL 2 unavailable')
  const [art,startTiles]=await Promise.all([artPromise,opening.startTiles])
  delete opening.startTiles
  if(art.error)throw art.error
  art.startTiles=startTiles
  art.renderer=earlyRenderer
  art.preupload=earlyUpload
  await breathe()
  performance.mark('open:scene')
  opening.progress(.84)
  world=await createWorld(canvas,data,index,graph,profiles,art,{state:session.state(),walkingPosition:()=>session.walkingPosition,menu:()=>welcoming&&!opening.requested,heroId:savedHero,notify,detailCarvings:opening.detailCarvings,
    rooms:async kit=>{inside=await loadRooms(kit,{data,index,session,world,audio,notify,speak,fight,jobs,stage,release,travel,surround:surroundings,mouse:()=>mouse,friends:()=>friends,touch:()=>touch,useTouch,
      mouseLook:()=>$('mouseLook').checked,mouseSpeed:()=>+$('mouseSpeed').value/100,pause:openGuide,still:reduceMotion,resume(){release();overlay.focus();lastFrame=lastPaint=0;needsDraw=true;mouse?.capture()}})}})
  performance.mark('open:world')
  opening.progress(.87)
  session.obstacles=world.obstacles
  session.contact=(ride,pos,h,result)=>world?.contact(ride,pos,h,result)
}catch(error){console.warn('Using map mode',error.stack);fallback()}
// The graphics chip can drop the picture, mostly on phones after a long break. Loading the
// page again is the sure way back, so the player's place is kept for it.
let climbing=false
function remember(s,leaving=false){
  const at=JSON.stringify([...s.pos,s.heading,s.interior?s.y:0,+climbing])
  try{sessionStorage.setItem(PLACE,at)}catch{}
  if(leaving&&!globalThis.POKHARA)try{localStorage.setItem(TOWER_SAVE,at)}catch{}
}
addEventListener('pagehide',e=>{
  const s=session.state()
  if(!welcoming&&s.interior&&!e.persisted)remember(s,true)
})
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();photo?.close();lost=true
  remember(session.state())
  // On the map nobody would wake up again: get to one's feet first.
  if(fight?.incapacitated())try{fight.reset()}catch(error){console.warn(error)}
  session.abandon();fallback();$('photoBtn').disabled=true
  notify('The 3D view stopped. Press 3D to bring it back.',6e5)
})
canvas.addEventListener('webglcontextrestored',()=>{if(lost&&!document.hidden)location.reload()})
if(savedPlace){
  session.visit(savedPlace.slice(0,2),savedPlace[2],null,savedPlace[3])
  climbing=!!savedPlace[4]
  world?.recenter(savedPlace[2])
}
function resize(){
  // Never 0: a hidden stage would give the camera a NaN shape.
  width=stage.clientWidth||1;height=stage.clientHeight||1
  maxRatio=Math.max(.65,Math.min(devicePixelRatio,phone?Math.max(1.5,Q.dpr):Q.dpr,Math.sqrt(Q.pixels/(width*height))))
  ratio=maxRatio;times.length=0
  map.resize(width,height);world?.resize(width,height,ratio)
  // Resizing clears both canvases, even when paused between frames.
  if(guide.open&&!topView&&world){
    const s=session.state()
    map.way.guide(s);map.draw(s,world)
  }
  needsDraw=true
}
let prefs
prefs=preferences(world,audio,setMute,opening.picture)
if(opening.changed)prefs.save()
$('options').onchange=null
window.addEventListener('resize',resize)
resize()
if(topView)map.reset()
// The level chosen by hand, or found by measuring (src/quality.js).
let changing=Promise.resolve()
const setLevel=(name,again=false)=>changing=changing.catch(()=>{}).then(async()=>{
  if(!world||name===Q.name&&!again)return
  await world.setLevel(name);resize()
})
if(world){
  const gl=canvas.getContext('webgl2')
  driver=pilot({gpu:gpuName(gl),beat:()=>opening.beat??0,sharp:()=>globalThis.POKHARA?.76:0,set:setLevel,resize:scale=>{world.inner(scale);needsDraw=true}})
  clockGpu=stopwatch(gl,driver.chip)
}
$('quality').onchange=()=>{
  const automatic=$('quality').value==='auto'
  const name=automatic?advice():$('quality').value
  // Forget the ceiling only after restoring the measured recommendation.
  driver?.reset(name)
  if(automatic)driver?.forget()
  world?.inner(recipe(name).start);setLevel(name)
}
graphics.redraw=()=>needsDraw=true
graphics.changed=()=>{
  const name=$('quality').value==='auto'?(driver?.level??Q.name):$('quality').value
  driver?.reset(name);world?.inner(recipe(name).start);setLevel(name,true)
}
// Changed on the title while the city was being built.
if($('quality').value!=='auto')setLevel($('quality').value)
if(graphics.late)graphics.changed()
graphicsPage.show()
$('soundOn').onchange=()=>{if(audio.muted===$('soundOn').checked)setMute()}
for(const key of ['music','cityVolume','voices']){
  const slider=$(key)
  try{slider.value=localStorage.getItem('galli.'+key)??100}catch{}
  audio.volume(key,slider.value/100)
  slider.oninput=()=>{
    audio.volume(key,slider.value/100)
    try{localStorage.setItem('galli.'+key,slider.value)}catch{}
  }
}
document.addEventListener('click',e=>{if(e.target.closest('button,summary'))audio.play('tap',{gain:.28})},true)
opening.blob('field-credits').then(bytes=>{if(bytes)$('soundCredits').textContent=new TextDecoder().decode(bytes)})
$('buildingCount').textContent=data.count.toLocaleString('en')
$('welcome').oncancel=e=>e.preventDefault()
// Some browsers let a second Escape close the dialog whatever the page says.
$('welcome').onclose=()=>{
  if(welcoming)$('play').click()
  // Still building the chosen place: the title stays.
  if(welcoming&&!$('welcome').open)$('welcome').showModal()
}
let preparing=false
$('play').onclick=()=>{
  if(preparing)return
  const wait=prefs.ready()
  if(wait){
    preparing=true;opening.queue()
    wait.then(()=>{preparing=false;$('play').click()},()=>{
      preparing=false;opening.requested=false;opening.ready()
      prefs.unavailable()
    })
    return
  }
  if(title&&!title.go())return
  welcoming=false;$('welcome').close();stage.classList.remove('welcoming');tasks.firstTime()
  world?.inspect(null);world?.happened();overlay.focus();lastFrame=0;needsDraw=true;mouse?.capture()
  if(location.hash==='#fly')fly?.start()
}
$('jumpBtn').onclick=()=>{if(!fight?.incapacitated()&&session.jump()){hint=false;showHint();needsDraw=true}}
let heldView=0
$('camera').addEventListener('pointerdown',e=>{heldView=e.pointerType==='touch'?performance.now():0})
stage.classList.toggle('driverView',world?.mode===3)
$('calmView').checked=!!world?.calm
$('calmView').onchange=()=>{if(world)$('calmView').checked=world.toggleCalm();needsDraw=true}
function view(e){
  if(!world)return
  if(topView){setMap(false);return}
  const hold=e?.detail&&heldView&&performance.now()-heldView>490
  heldView=0
  if(sprinting||hold){
    $('calmView').checked=world.toggleCalm()
    notify(world.calm?'Calm camera on':'Calm camera off',1300);needsDraw=true;return
  }
  const i=(world.mode+1)%4;world.view(i);stage.classList.toggle('driverView',i===3)
  notify(['Follow camera','Street camera','Rooftop camera',touch?'First person · Drag to look':'First person · Shift+C for calm camera'][i],1600);needsDraw=true
}
// Aircraft left in the air go back to their pads.
function goHome({kind,pos}){
  // A job hands out one aircraft more than there are pads.
  const pad=world.home(kind,pos)
  if(!pad)return
  const [x,z,y,turn]=pad
  world.park(kind,x,z,Math.PI-turn,y);map.park(kind,x,z)
}
function rescue(){
  const left=session.abandon()
  if(!left||!world)return
  const [x,z,y,turn]=world.home(left.kind,left.pos)??[...left.pos,0,left.heading]
  session.visit([x,z],turn);session.mount(left.kind,[x,z],turn,y);world.recenter(turn)
  notify('The plane is back at the airport, ready for another go.',3600);needsDraw=true
}
function leaveBehind(){
  const left=session.abandon()
  if(!left||!world)return
  if(left.type==='air')goHome(left)
  else world.park(left.kind,...left.pos,Math.PI-left.heading,left.y,0,left.fleet)
}
function restart(){
  jobs.work?.end(true)
  fight?.reset()
  jobs.quit()
  if(session.leavable())getOff()
  leaveBehind()
  session.reset();world?.reset();map.way.clear();map.reset();release();hint=true;showHint()
  $('toast').hidden=true;needsDraw=true
}
function autoOrBank(){
  const {water,ride}=session.state()
  if(water){
    if(fight?.incapacitated())return
    if(water.under){if(water.dive)session.jump()}
    else if(session.ashore()){release();needsDraw=true}
    return
  }
  if(ride||!jobs.book?.auto())run()
}
function run(){
  if(fight?.incapacitated())return
  hint=false;showHint()
  if(session.state().ride){getOff();return}
  if(session.state().onRoof){notify('Board the aircraft to leave the roof.');return}
  if(map.way.active&&!session.state().auto){
    if(map.way.goal==null){notify('Finding a route…');return}
    if(!session.go(map.way.goal))notify('Walk back to a street first.',1800)
    needsDraw=true;return
  }
  if(session.state().phase===2){restart();return}
  if(!session.run())notify('Walk back to a street first.',1800)
  needsDraw=true
  if(session.state().auto)world?.recenter(session.state().heading)
}
function perf(){
  runningMeter=!runningMeter
  $('meter').setAttribute('aria-pressed',String(runningMeter))
  $('showFps').checked=runningMeter;try{localStorage.setItem('galli-fps',runningMeter?'1':'')}catch{}
  $('perf').hidden=!runningMeter;meterTime=0;needsDraw=true
}
function updateMeter(now,state){
  const count=times.length
  if(now-meterTime<620&&meterTime>0)return
  if(count>=5){
    const sorted=times.slice().sort((a,b)=>a-b)
    fps=Math.round(1000*count/times.reduce((a,b)=>a+b,0))
    slow=sorted[Math.ceil(count*.95)-1]
  }
  times.length=0;meterTime=now
  if(!runningMeter)return
  const stats=world?.stats()
  const text=[state.moving?(fps?fps+' FPS · p95 '+slow.toFixed(1)+' ms':'Measuring…'):'Idle · redraw on demand']
  if(stats&&!topView)text.push(stats.calls+' draws · '+Math.round(stats.tris/1000)+'k tris',stats.visible+' visible · '+stats.active+' cached',Math.round(canvas.width*(driver?.scale??1))+' × '+Math.round(canvas.height*(driver?.scale??1))+' px · '+Q.name)
  else text.push('2D map · '+data.counts.closed.toLocaleString('en')+' outlines')
  $('perf').textContent=text.join('\n')
}
function selectWeather(mode) {
  weatherMode=mode;wet=presets[mode].rain
  world?.setWeather(presets[mode]);needsDraw=true
  for(const e of document.querySelectorAll('[data-weather],[data-preset]'))e.setAttribute('aria-pressed',String((e.dataset.weather??e.dataset.preset)===mode))
}
function updateClock(){
  if(!world)return
  const {hour,night,mode}=world.clock()
  nightNow=night
  const label=timeLabel(hour)
  text('skyHour',label)
  if(!$('skyControls').matches(':popover-open'))return
  if(!$('skyDial').matches(':active')){
    $('skyDial').value=Math.floor(hour*60+1e-7)
    text('skyReadout',label)
  }
  for(const b of document.querySelectorAll('[data-clock]')){
    const pressed=String(b.dataset.clock===mode)
    if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed)
  }
}
const last={}
function text(id,str){if(last[id]!==str){$(id).textContent=str;last[id]=str}}
function hud(s){
  const swim=s.water?.swimming,buttonText=swim?(s.water.dive?'Surface':'Dive'):'Jump'
  if(last.jump!==buttonText){
    last.jump=buttonText
    $('jumpBtn').setAttribute('aria-label',buttonText)
    text('swimButton',swim?buttonText:'')
    stage.classList.toggle('swimming',!!swim)
  }
  const air=Math.ceil(s.breath*100)
  if(last.air!==air){
    last.air=air
    $('breath').hidden=air===100
    $('breath').setAttribute('aria-valuenow',air)
    $('airFill').style.transform='scaleX('+s.breath+')'
    $('breath').classList.toggle('low',air<25)
  }
  const bank=!!s.water&&!s.water.under
  if(last.bank!==bank){last.bank=bank;$('bankBtn').hidden=!bank}
  text('step',s.waypoint?'WAYPOINT':s.phase===2?'COMPLETED':s.detour?'DETOUR':s.phase===0?'PICKUP · 1 / 2':'DELIVERY · 2 / 2')
  text('distance',s.routing?'Routing…':!s.waypoint&&s.phase===2?Math.round(s.time)+' sec · '+(3-s.stamps.size)+'/3 ★':metres(s.distance))
  text('target',s.label)
  const street=map.location(s)
  text('streetName',(!s.ride&&atShop(s.pos))||street)
  const button=s.water?.under?'Surface':s.water?'Bank':s.ride?s.ride.type==='bike'?'Get off':'Exit':s.phase===2&&!s.waypoint?'Again':s.auto?'Stop':'Auto'
  if(button!==last.button){
    $('action').querySelector('span').textContent=button
    icon('action',s.ride?'arrow':s.phase===2&&!s.waypoint?'reset':s.auto?'pause':'go')
    $('action').title=s.water?.under?'Surface (Space)':s.water?'Return to bank (T)':'Auto-run (T)'
    last.button=button
  }
  if(last.stamps!==s.stamps.size){
    session.stamps.forEach((n,i)=>$('stamps').children[i].classList.toggle('yes',!s.stamps.has(n)))
    $('stamps').setAttribute('aria-label',(3-s.stamps.size)+' of 3 stamps')
    last.stamps=s.stamps.size
  }
  const prog=Math.round(100*s.progress)
  if(last.progress!==prog){$('progress').style.width=prog+'%';last.progress=prog}
}
$('where').querySelector('span').id='streetName'
let takeover,games
function getOn(){
  if(!topView&&inside?.enter())return
  const s=session.state()
  if(!world||topView||s.ride||s.water||s.auto||s.airborne||fight?.incapacitated()||takeover?.active)return
  if(s.interior)return index.doings?.act()
/*city*/  if(trips&&trips.interact())return
/*end*/  const item=world.bike(...s.pos,s.onRoof?s.y:undefined)
  if(!item)return index.doings?.act() // INSIDES
  if(item.k)takeover.take(item)
  else board(item)
}
function board(item){
  beside=null
  if(typeOf(item.name)==='air')map.depart(item)
  const taken=world.take(item)
  if(item.k&&!taken)return false
  const body=item.k?{colour:item.colour,plate:item.plate,load:item.load===3?3:0,fabric:item.fabric,...item.mine&&{mine:item.mine}}:null
  session.mount(item.name,[item.x,item.z],Math.PI-item.turn,item.y,body)
  // A close-up bike keeps the paint it was parked in.
  if(item.finish!=null)session.state().ride.fleet={colour:item.finish}
  if(!body)world.recenter(session.state().heading)
  hint=false;showHint();needsDraw=true
  const type=typeOf(item.name)
  if(body&&!item.parked){
    audio.play(type==='bike'?'mount':'doorClose')
    return true
  }
  if(type==='bike'){audio.play('mount');if(item.name!=='electric'&&item.name!=='cycle'&&item.name!=='rickshaw'&&session.state().ride?.family!=='cycle')audio.play('kick')}
  else{
    const boarded=session.state().ride
    audio.play(type==='air'?'heliDoor':'doorOpen')
    setTimeout(()=>{
      if(session.state().ride!==boarded)return
      audio.play('doorClose')
      if(type==='car'&&item.name!=='tempo')audio.play(/bus|private|tipper|micro|van|jeep|pickup/.test(item.name)?'startTruck':'startCar')
    },420)
  }
  if(type==='air'){
    if(item.name==='plane')notify(touch?'Push forward and hold ↑ until you lift off · ↓ to descend':'Hold W and Space until you lift off · A D to turn · Shift to descend',6000)
    else notify(touch?'Steer with the stick · Hold ↑ to climb or ↓ to descend':'W S for speed · A D to turn · Space to climb · Shift to descend',4200)
    return
  }
  notify(touch?'Push up to go, pull down to brake. Push past the ring to boost.':'W to go · A D to steer · Shift to boost · Space to slide · H for the horn',4200)
  return true
}
function getOff(){
  const ride=session.state().ride
  if(!ride)return
  if(ride.type==='air'){
    if(!ride.landed){
      if(!ride.ditched)notify(ride.kind==='heli'&&ride.agl<3?'For rotor clearance, land on a wider, flat area.':'Land on open ground to get out.')
      return
    }
    if(ride.v>6){notify('Slow down before getting out.');return}
  }
  const parked=session.dismount()
  if(!parked){notify(ride.type==='air'?'Land on a wider, flat area to get out.':'Slow down or land first.');return}
  const pilot=session.state()
  if(pilot.onRoof)notify(touch?'On the roof · Tap Fly beside the aircraft to leave.':'On the roof · Press E beside the aircraft to leave.',4200)
  const {kind,pos,heading,y}=parked
  if(typeOf(kind)==='air')map.park(kind,...pos,pilot.onRoof?pilot.pos.slice():null,pilot.onRoof?pilot.y:null)
  world?.park(kind,pos[0],pos[1],Math.PI-heading,y,0,parked.fleet,pilot.pos);audio.play(typeOf(kind)==='bike'?'dismount':typeOf(kind)==='air'?'heliDoor':'doorClose');needsDraw=true
}
function honk(){
  const r=session.state().ride
  // The ambulance (paints.van[1] in traffic.js) answers with two tones and six seconds of its roof lights.
  const medic=r?.kind==='van'&&r.fleet?.colour===0xaeb5b5
  if(medic)r.beacon=performance.now()+6000
  if(r&&r.type!=='air'){audio.play(medic?'siren':(r.family??r.kind)==='cycle'?'bell':'horn',{kind:r.kind});world?.shoo?.(...session.state().pos,session.state().heading);world?.honk()}
}
const insideKit={
  lift:a=>{
    if(!session.takeLift(a))return false
    release();climbing=false;world.recenter(a.trip.heading);return true
  },
  rim:p=>radial(...p)>6.34,
  lens:a=>{release();if(a)session.stop();world?.lookout(a,session.state().pos)},
  record(id,count){
    const result=jobs.tower(id,count)
    if(id!==undefined&&result)notify((id==='climb'?'Dharahara on foot':'Kathmandu explorer')+' · +Rs '+result,4600)
    return result
  },
  notify,play:name=>audio.play(name),gesture:name=>beginGesture(name),flames:b=>world?.flames(b),spin:brushWheel} // INSIDES
function vehicles(s){
  const door=!topView&&inside?.near(s)
  if(!s.interior||s.lift)climbing=false
  else if(s.y<BASE+.15)climbing=true
  else if(climbing&&s.y>DECK-.03&&!s.airborne){climbing=false;insideKit.record('climb')}
  beside=world&&!topView&&!door&&!s.water&&!s.interior&&!s.ride&&!s.airborne&&!s.auto&&!fight?.incapacitated()&&!takeover?.active?world.bike(...s.pos,s.onRoof?s.y:undefined):null
  jobs.taxi=beside?.kind==='taxi'&&!refusal(beside)&&!jobs.state()?()=>takeover.take(beside,true):null
  index.doings?.update(s,!world||topView||!!door||!!s.water||!!beside||!!fight?.incapacitated()||!!takeover?.active,insideKit) // INSIDES
  const name=beside?.name??''
  const prompt=beside?.k?takePrompt(beside):''
  if(last.beside!==name||last.prompt!==prompt||last.fallen!==beside?.fallen){
    last.prompt=prompt
    $('ride').hidden=!name
    if(name)$('ride').querySelector('span').textContent=prompt||(beside.fallen?'Pick up ':({bike:'Ride ',car:'Drive ',air:'Fly '}[typeOf(name)]??'Enter '))+vehicleLabel(name)
    last.beside=name;last.fallen=beside?.fallen
  }
  const riding=!!s.ride
  if(last.riding!==riding){$('speed').hidden=!riding;stage.classList.toggle('riding',riding);last.riding=riding}
  if(last.vehicleType!==s.ride?.type){
    last.vehicleType=s.ride?.type
    $('horn').hidden=!riding||last.vehicleType==='air'
    $('radioBtn').hidden=last.vehicleType!=='car'
    stage.classList.toggle('flying',last.vehicleType==='air')
    $('altimeter').hidden=last.vehicleType!=='air'
  }
  if(riding){
    text2('speed',Math.round(Math.abs(s.speed)*3.6))
    if(s.ride.type==='air'){
      const degrees=(Math.round(s.heading*180/Math.PI)%360+360)%360
      text('heading',['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8]+' '+degrees+'°')
      text('altitude',Math.round(s.ride.agl??s.y)+' m AGL')
    }
  }
}
function text2(id,value){if(last[id]!==value){$(id).firstElementChild.textContent=value;last[id]=value}}
// What repairs need from the game (src/damage).
const mending={audio,notify,serviced:id=>economy?.serviced(id),pay:cost=>jobs.spend(cost),get touch(){return touch},get quiet(){return !!fight?.down},busy:()=>jobs.state()?.auto}
const surroundings=senses(index)
/*city*/const trips=globalThis.POKHARA&&world&&excursions({data,index,session,stage,world,notify,release,audio,way:map.way,
  canPlay:()=>!welcoming&&!travelling&&!topView&&!guide.open&&!fight?.incapacitated()&&!takeover?.active,
  refresh:()=>{hint=false;showHint();needsDraw=true}})
/*end*/const jobs=quests({data,index,graph,places,session,world,audio,notify,way:map.way,release,finish,speak,festival,parkAir:map.park,refresh:()=>map.setJobs(jobs)})
tasks=jobHUD(jobs,text)
map.setJobs(jobs)
let wasOnJob=false,economy
if(world){
  world.jobs=jobs
  fight=streetFights({session,world,index,jobs,audio,notify,places,release,way:map.way,goHome,parkAir:map.park})
  takeover=takeovers({world,session,index,audio,notify,getOff,board,jobs})
  world.combat.takeover=takeover
  // games: football, kites, carrom, badminton and races (src/games)
  /*city*/if(!globalThis.POKHARA)/*end*/games=gameDoor({session,world,index,jobs,audio,notify,release,stage,overlay,rise,leaveBehind,way:map.way,mouse:()=>mouse,touch:()=>touch,online:()=>!!friends?.online,
    focus:()=>overlay.focus({preventScroll:true}),redraw:()=>needsDraw=true,busy:()=>welcoming||topView||travelling||inside?.active||!!fight?.down||!!photo?.active||!!fly?.active||!!friends?.open,
    down:()=>!!fight?.down,covered:()=>topView||guide.open||!!friends?.open||!!photo?.active})
}
let talk
const air=onAir({audio,notify,world,jobs,festival:()=>$('tihar').getAttribute('aria-pressed')==='true',shown:()=>!$('toast').hidden||!!$('speech')?.firstElementChild||!!$('work')?.querySelector('.speech')||!$('jobFinish').hidden})
function listen(s,dt){
  const r=s.ride,smashed=world?.smashes()??0
  if(smashed)audio.play('bump',{gain:.7})
  const near={...world?.around(s.pos),firstPerson:world?.mode===3,
    handbrake:sliding||keys.has('brake'),skid:r?.skid,slope:r?.slope}
  for(const [what,x,z,kind] of world?.happened()??[]){
    if(what==='crash'){
      if(!topView){world.damage?.struck(x,z);fight?.crash(x,z);jobs.crash(x)}
      continue
    }
    const d=Math.hypot(x-s.pos[0],z-s.pos[1],s.interior?s.y:0)
/*city*/    if(what==='chime'&&d<60)audio.play('bell',{gain:kind/(1+d*.12),dx:x-s.pos[0],dz:z-s.pos[1]})
    if(what==='boatman'&&!topView&&!welcoming)speak('Boatman',kind)
/*end*/    if(what==='honk'&&d<70)audio.play(kind==='police'?'stopWhistle':'horn',{gain:.5/(1+d*.09),kind,dx:x-s.pos[0],dz:z-s.pos[1]})
    if((what==='cheer'||what==='damaru')&&d<190)audio.play(what,{gain:.65*(1-d/190),dx:x-s.pos[0],dz:z-s.pos[1]})
    if(what==='wheel'&&d<22)audio.play('wheel',{gain:1/(1+d*.19),dx:x-s.pos[0],dz:z-s.pos[1]})
    if(what==='conductor'&&d<42)audio.play('conductor',{gain:1/(1+d*.11),dx:x-s.pos[0],dz:z-s.pos[1]})
    if(d<45&&(what==='bark'||what==='moo'||what==='screech'||what==='flutter'))audio.play(what,{gain:.8/(1+d*.12),dx:x-s.pos[0],dz:z-s.pos[1]})
  }
  const [x,z]=s.pos,dx=2.5*Math.sin(s.heading),dz=-2.5*Math.cos(s.heading)
  const grade=r&&r.type!=='air'?(rise(x+dx,z+dz)-rise(x-dx,z-dz))/5:0
  audio.update({dt,grade,bathing:s.water,exposed:s.interior==='Dharahara'&&s.y>DECK-.1&&radial(...s.pos)>4.8,stepPhase:world?.stepPhase,airborne:s.airborne,pos:s.pos,y:s.y,yaw:world?.yaw??0,speed:s.speed,ride:r?.kind,throttle:r?.throttle??0,gear:jobs.state()?.auto?null:r?.gear,braking:!!r?.braking,rotor:r?.rotor,airspeed:r?.v,altitude:r?.agl??(s.interior?s.y:0),stall:r?.stall??0,
    wet,rain:wet,night:nightNow,hour:world?.clock().hour,crowd:world?.busy(...s.pos)??0,temples:sites,...near,...surroundings(s.pos),menu:welcoming,radio:!topView,/*city*/gig:!!jobs.state()?.music,/*end*/...air(s,dt)})
/*city*/  // Kali barks now and then, louder the nearer one comes.
  const kali=jobs.state()?.dog
  if(kali&&(barking-=dt)<0&&!welcoming){barking=1.6+Math.random()*4;if(kali.near)audio.play('bark',{gain:.12+.6*kali.near**2,dx:kali.at[0]-s.pos[0],dz:kali.at[1]-s.pos[1]})}
/*end*/}
/*city*/let barking=2
/*end*/
function setMute(){
  audio.mute(!audio.muted);$('mute').setAttribute('aria-pressed',String(audio.muted));icon('mute',audio.muted?'quiet':'noise')
  $('soundOn').checked=!audio.muted;prefs?.save()
}
function events(){
  for(const [kind,value,count] of session.events.splice(0)){
    const at=session.state().pos
    // Leave the camera alone while the player is steering.
    if(kind==='pickup'&&!direction())world?.face(at,[42.1,-.4])
    if(kind==='done')world?.face(at,[318,-151.4])
    if(kind==='stranded')rescue()
    if(kind==='bump'){jobs.crash(value);fight?.crash(value)}
    if(kind==='land')fight?.land(value)
/*city*/    if(globalThis.POKHARA&&kind==='swept'){notify('The water sweeps you away…',3200);fight?.land(60)}
/*end*/    if(kind==='splash')audio.play('splash',{gain:value})
    if(kind==='drown')fight?.drown(value)
    if(kind==='flooded'){
      release();jobs.quit();map.way.clear()
      if(value.type==='air')goHome(value)
      notify(value.type==='air'?'Water landing · Aircraft returned to base':'Flooded · Engine stopped',2400)
    }
    if(kind==='stamp'||kind==='pickup'||kind==='done')audio.play(kind)
    if(kind==='stamp')notify('Gold stamp collected · '+value+' / 3',1600)
    if(kind==='pickup'/*city*/&&!(globalThis.POKHARA&&jobs.state())/*end*/)notify(/*city*/globalThis.POKHARA?'Parcel collected! Take it to Mahendra Pul.':/*end*/'Parcel collected! Take it to Asan. Follow the gold arrows.',4800)
    if(kind==='detour'/*city*/&&!(globalThis.POKHARA&&jobs.state())/*end*/)notify(session.state().phase<2?'Here you are. The arrows lead back to the delivery.':'Here you are.',2200)
    if(kind==='done')notify('Delivered in '+Math.round(value)+' seconds · '+count+'/3 stamps',6000)
  }
}
function openGuide(){map.book();release();mouse?.free();prefs.pause();guide.showModal();needsDraw=true}
$('licences').textContent=LICENSES
// The game's map as plain JSON, written in pieces because it is large.
function mapFile(){
  const {origin,scale,bounds,timestamp,license,nodes,roads,trees,shapes}=data,out=[JSON.stringify({origin,scale,bounds,timestamp,license,nodes,roads,trees,shapes}).slice(0,-1)+',"buildings":[']
  for(let n=0,part='';n<data.count;n++){
    part+=(n?',':'')+JSON.stringify([Array.from(data.xy.subarray(data.start[n]*2,data.start[n+1]*2)),data.tops[n]])
    if(part.length>1e6||n===data.count-1){out.push(part);part=''}
  }
  return [...out,'],"shops":',JSON.stringify(shopFile(data)),'}']
}
$('download').onclick=()=>{
  const url=URL.createObjectURL(new Blob(mapFile(),{type:'application/json'}))
  const a=document.createElement('a');a.download=globalThis.POKHARA?'pokhara-valley-odbl.json':'kathmandu-valley-odbl.json';a.href=url;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
$('info').onclick=openGuide
$('dismiss').onclick=()=>guide.close()
guide.addEventListener('close',()=>{needsDraw=true})
$('action').onclick=$('bankBtn').onclick=autoOrBank;$('resetBtn').onclick=restart
$('ride').onclick=getOn;$('horn').onclick=honk;$('mute').onclick=setMute
function tuneRadio(){
  if(topView||session.state().ride?.type!=='car')return
  const name=audio.nextStation()
  $('radioBtn').setAttribute('aria-label','Radio · '+name+' · Next station (G)')
  notify(label(name),2600)
}
$('radioBtn').onclick=tuneRadio
$('leaveTaskVehicle').onclick=getOff
for(const [id,key] of [['ascend','climb'],['descend','descend'],['brake','brake'],['guardBtn','guard']]){
  const btn=$(id)
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);keys.add(key)}
  btn.onlostpointercapture=()=>keys.delete(key)
}
for(const [id,move] of [['fistBtn','punch'],['kickBtn','kick'],['dodgeBtn','dodge']])$(id).onpointerdown=()=>fight?.input(move)
$('camera').onclick=view;$('meter').onclick=$('showFps').onchange=perf
try{if(localStorage.getItem('galli-fps'))perf()}catch{}
$('mapBtn').onclick=$('minibtn').onclick=()=>lost?location.reload():setMap(!topView)
document.querySelectorAll('[data-weather],[data-preset]').forEach(e=>e.onclick=()=>selectWeather(e.dataset.weather??e.dataset.preset))
document.querySelectorAll('[data-clock]').forEach(e=>e.onclick=()=>{if(world)world.setTime(world.clock().hour,e.dataset.clock);needsDraw=true})
$('skyDial').oninput=e=>{
  const h=+e.target.value/60
  world?.setTime(h,'paused',true);text('skyReadout',timeLabel(h));needsDraw=true
}
$('skyDial').onkeydown=e=>e.stopPropagation()
function festival(on){
  $('tihar').setAttribute('aria-pressed',String(on))
  world?.setTihar(on);needsDraw=true
}
/*city*/if(globalThis.POKHARA){
  $('feast').hidden=$('tihar').parentElement.hidden=document.querySelector('[for=feast]').hidden=true
}else /*end*/try{if(localStorage.getItem('galli-tihar')==='1')festival(true)}catch{}
$('tihar').onclick=()=>{
  const on=$('tihar').getAttribute('aria-pressed')!=='true'
  festival(on)
  try{localStorage.setItem('galli-tihar',on?'1':'0')}catch{}
}
// The other festivals (src/events): the one of today in Kathmandu, or whichever is chosen.
const feasts=/*city*/globalThis.POKHARA?()=>null:/*end*/feastMenu({menu:$('feast'),world:()=>world,pos:()=>session.state().pos,busy:()=>!!jobs.state(),way:map.way,notify})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('skyControls').matches(':popover-open')){
    e.stopImmediatePropagation()
    $('skyControls').hidePopover()
    $('skyMenu').focus()
  }
},true)
const showBat=batting($('bat'))
const dirs={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}
window.addEventListener('keydown',e=>{
  if(welcoming||travelling||friends?.open||feedback?.open||fight?.down||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='KeyO'&&world&&!$('jobBook')?.open){
    if(!e.repeat)photo.active?photo.close():photo.open()
    e.preventDefault();return
  }
  if(guide.open||economy?.open||photo?.active)return
  if(world?.viewing&&['Equal','Minus','Escape'].includes(e.code)){
    e.preventDefault()
    if(e.code==='Escape')index.doings?.act()
    else world.adjustZoom(e.code==='Equal'?.82:1.22)
    return
  }
  if(e.code==='Digit6'&&!topView&&!fly?.active&&!$('bat').hidden){if(!e.repeat)$('bat').click();e.preventDefault();return}
/*city*/  if(trips?.active){
    if(e.code==='Space'){sliding=true;e.preventDefault();return}
    if(['KeyT','KeyF','KeyJ','KeyK','KeyL','KeyQ','KeyY','KeyX'].includes(e.code))return
  }
/*end*/  if(e.code==='KeyY'){if(!e.repeat)gestures.down();e.preventDefault();return}
  if(e.code==='Enter'&&!topView&&friends?.online&&!(e.target instanceof HTMLButtonElement)){
    if(!e.repeat)friends.chat()
    e.preventDefault();return
  }
  if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&e.target.id!=='action')return
  if(topView&&world&&dirs[e.code]){
    const [x,y]=dirs[e.code];map.pan(-x*48,-y*48);e.preventDefault();return
  }
  if(topView&&['Equal','Minus'].includes(e.code)){map.zoom(e.code==='Equal'?1.5:1/1.5);return}
  // Street shortcuts must not abandon a ride or reset a trip behind the map.
  if(topView&&world&&!['KeyM','KeyC','KeyN','Escape'].includes(e.code))return
  if(dirs[e.code]||e.code==='KeyZ'){keys.add(e.code);hint=false;showHint();e.preventDefault();return}
  if(e.key==='Shift'){sprinting=true;return}
  if(e.repeat)return
  if(!topView&&talk?.now?.key(e.code)){e.preventDefault();return}
  if(!topView&&['KeyJ','KeyK','KeyL','KeyQ'].includes(e.code)){
    if(e.code==='KeyL')keys.add(e.code)
    fight?.input(({KeyJ:'punch',KeyK:'kick',KeyL:'guard',KeyQ:'dodge'})[e.code]);e.preventDefault();return
  }
  if(fight?.incapacitated()&&['KeyE','KeyF','KeyT','Space'].includes(e.code))return
  if(e.code==='Space'&&session.state().ride){sliding=true;e.preventDefault();return}
  if(!topView&&!world?.viewing&&$('answers')?.hidden!==false&&jobs.work?.key(e.code)){e.preventDefault();return}
  const action={KeyE:()=>session.state().ride?getOff():getOn(),KeyF:()=>{if(!topView)jobs.begin()},KeyH:honk,KeyG:tuneRadio,KeyN:setMute,KeyP:perf,KeyX:()=>{if(!fight?.incapacitated())fly?.start()},KeyM:()=>setMap(!topView),KeyV:()=>mouse?.toggle(),KeyC:view,KeyR:restart,KeyT:autoOrBank,Digit8:()=>{if(!topView)world?.damage?.mend()},KeyB:()=>{if(!topView)economy?.use()},Space:()=>{if(!topView&&session.jump()){hint=false;showHint();needsDraw=true}},Escape:()=>{if(topView&&world)setMap(false);else if(topView&&map.panel){map.close();overlay.focus()}else openGuide();needsDraw=true}}[e.code]
  if(action){action();e.preventDefault()}
})
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.key==='Shift')sprinting=false;if(e.code==='Space')sliding=false;if(e.key==='Meta'){keys.clear();sliding=false};needsDraw=true})
// Wanted heading in map space and pace, from the keys or the thumb stick.
function direction(){
  let x=0,z=0,pace=sprinting?SPRINT:keys.has('KeyZ')?WALK:PACE
  for(const key of keys)if(dirs[key]){x+=dirs[key][0];z+=dirs[key][1]}
  if(stick){
    const pull=Math.hypot(stick.dx,stick.dy)/RING
    if(pull>.16){x=stick.dx;z=stick.dy;pace=pull<1?WALK+(PACE-WALK)*Math.max(0,(pull-.42)/.58):Math.min(SPRINT,PACE+(pull-1)*6)}
  }
  const norm=Math.hypot(x,z)
  if(norm<.01)return
  const a=topView?0:world.yaw
  return [(x*Math.cos(a)-z*Math.sin(a))/norm,(x*Math.sin(a)+z*Math.cos(a))/norm,pace]
}
// Handlebars: throttle and brake, steering, slide and boost.
function handlebars(state){
  const on=(...list)=>list.some(k=>keys.has(k))
  const out={throttle:on('KeyW','ArrowUp')-on('KeyS','ArrowDown'),steer:on('KeyD','ArrowRight')-on('KeyA','ArrowLeft'),drift:sliding,boost:sprinting}
  if(stick){
    const x=stick.dx/RING,y=-stick.dy/RING,bend=n=>Math.sign(n)*Math.max(0,Math.min(1,(Math.abs(n)-.14)/.86))
    out.steer=bend(x);out.throttle=bend(y)||(Math.abs(x)>.3?.45:0);out.boost=y>1.45
  }
  const feel=+$('steering').value/100
  if(state.ride.type==='air'){out.steer=Math.max(-1,Math.min(1,out.steer*feel*(1-.2*Math.min(1,state.speed/18))));out.climb=(sliding||on('climb'))-(sprinting||on('descend'));out.boost=false;return out}
  Object.assign(out,steeringFeel(feel))
  if(on('brake')){out.drift=true;out.throttle=state.ride.v>.4?-1:0;out.boost=false}
  return out
}
// The thumb stick appears on touch screens and re-centres under the thumb.
const RING=52
let stick=null
function useTouch(){
  if(touch)return
  touch=true;mouse?.chosen();stage.classList.add('touch');$('stick').hidden=false;map.resize(width,height);showHint();needsDraw=true
}
// Back to keys and mouse: the thumb controls go, and the next click takes hold of the view again.
function useMouse(){
  if(!touch)return
  touch=false;release();stage.classList.remove('touch','fighting');$('stick').hidden=$('handBtns').hidden=true
  mouse?.chosen();map.resize(width,height);showHint();needsDraw=true
}
const hand=pointerKind(window,{touch:useTouch,mouse:useMouse})
function drawStick(){
  const el=$('stick')
  if(!stick){el.style.cssText='';el.firstElementChild.style.transform='';el.classList.remove('on','fast');return}
  const pull=Math.hypot(stick.dx,stick.dy),k=Math.min(1,RING/(pull||1))
  el.style.cssText=`left:${stick.x}px;top:${stick.y}px;bottom:auto`
  el.firstElementChild.style.transform=`translate(${stick.dx*k}px,${stick.dy*k}px)`
  el.classList.add('on');el.classList.toggle('fast',pull>RING*1.45)
}
function release(){pointers.clear();keys.clear();sprinting=sliding=false;stick=null;drawStick()}
// Browsers only allow sound after a key press or a tap.
for(const type of ['keydown','pointerup','touchend'])window.addEventListener(type,()=>audio.start(),{capture:true})
const pointers=new Map()
const span=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
overlay.addEventListener('contextmenu',e=>{if(!topView)e.preventDefault()})
overlay.addEventListener('lostpointercapture',e=>{if(e.pointerType==='mouse')keys.delete('mouseGuard')})
overlay.addEventListener('pointerdown',e=>{
  if(mouse?.locked&&e.pointerType!=='touch')return
  overlay.focus({preventScroll:true})
  if(mouse?.press(e))return
  // The first touch arrives while the mouse is still being let go; no pointer can be held then.
  try{overlay.setPointerCapture(e.pointerId)}catch{}
  if(!topView&&e.pointerType==='mouse'&&e.button===2/*city*/&&!trips?.active/*end*/){keys.add('mouseGuard');fight?.input('guard');return}
  if(e.pointerType==='touch'){
    if(!topView&&!stick&&e.clientX<width*.48&&e.clientY>height*.42){
      stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,far:0};drawStick();return
    }
  }
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,total:0})
  if(pointers.size>1)for(const p of pointers.values())p.total=100
})
overlay.addEventListener('pointermove',e=>{
  if(stick?.id===e.pointerId){
    stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y;stick.far=Math.max(stick.far,Math.hypot(stick.dx,stick.dy))
    if(stick.far>9&&hint){hint=false;showHint()}
    drawStick();needsDraw=true;return
  }
  const p=pointers.get(e.pointerId);if(!p)return
  const old=pointers.size===2?span():0
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.total+=Math.hypot(dx,dy);p.x=e.clientX;p.y=e.clientY
  if(old>0&&span()>0){
    if(topView){
      const [a,b]=pointers.values()
      map.pan(dx/2,dy/2);map.zoom(span()/old,(a.x+b.x)/2,(a.y+b.y)/2)
    }else world.adjustZoom(old/span())
  }else if(p.total>4){
    if(topView)map.pan(dx,dy);else world.orbit(dx*-.006,dy*.004)
  }
  needsDraw=true
})
function visit(x,y){
  if(topView){
    clearTimeout(tapTimer)
    if(tapAt&&Math.hypot(tapAt[0]-x,tapAt[1]-y)<26){tapAt=null;map.zoom(2,x,y);return}
    tapAt=[x,y];tapTimer=setTimeout(()=>{tapAt=null;if(topView)map.tap(x,y)},240)
    return
  }
/*city*/  if(trips?.active)return
/*end*/  if(session.state().ride||talk?.now?.tap(x,y))return
  const pos=world.unproject(x,y)
  let id=null
  if(id==null) {
    for(const n of session.state().stamps){
      const q=world.project(data.nodes[n],1.5)
      if(q&&Math.hypot(x-q[0],y-q[1])<18){id=n;break}
    }
  }
  // In the street, walk to the very spot. Further away, take the lanes.
  if(id==null&&pos&&session.walkTo(pos)){hint=false;showHint();needsDraw=true;return}
  if(id==null&&pos)id=session.nearest(pos,29)
  if(id==null||!session.go(id)){notify('No way through there. Try another spot.',1500);return}
  hint=false;showHint();needsDraw=true
}
overlay.addEventListener('pointerup',e=>{
  if(stick?.id===e.pointerId){
    const tapped=stick.far<9
    stick=null;drawStick();needsDraw=true
    if(tapped&&!fight?.incapacitated())visit(e.clientX,e.clientY)
    return
  }
  const p=pointers.get(e.pointerId);pointers.delete(e.pointerId)
  if(!p||p.total>=5||fight?.incapacitated()/*city*/||trips?.active&&!topView/*end*/)return
  if(!topView&&e.pointerType==='mouse'&&e.button===0&&!e.shiftKey&&!session.state().ride)fight?.input('punch')
  else visit(e.clientX,e.clientY)
})
overlay.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);if(stick?.id===e.pointerId){stick=null;drawStick()}})
overlay.addEventListener('wheel',e=>{
  e.preventDefault();const amount=Math.exp(Math.max(-.4,Math.min(.4,e.deltaY*.0016)))
  if(topView)map.zoom(1/amount,e.clientX,e.clientY);else world.adjustZoom(amount)
  needsDraw=true
},{passive:false})
const photo=world&&studio({world,session,index,prefs,weather:()=>weatherMode,place:map.location,
  release(){release();mouse?.free();clearTimeout(tapTimer);tapAt=null;canvas.hidden=false;map.clear()},
  resume(){
    canvas.hidden=topView
    // What honked and barked meanwhile is over.
    world?.happened()
    overlay.focus();times.length=0;lastDraw=performance.now();lastFrame=lastPaint=0
    world?.resize(width,height,ratio);needsDraw=true;mouse?.capture()
  }})
if(world&&fight){
  mouse=mouseLook({overlay,stage,world,fight,keys,notify,pause:openGuide,riding:()=>!!session.state().ride,
    // The title, the map, menus and photos need the cursor.
    busy:()=>welcoming||topView||games?.holds||!!document.querySelector('dialog[open]')||friends?.open||fly?.active||inside?.active||!!photo?.active||!!document.querySelector('#skyControls:popover-open'),
    changed(){needsDraw=true},enabled:()=>!touch&&$('mouseLook').checked,speed:()=>+$('mouseSpeed').value/100})
  guide.addEventListener('close',()=>mouse.capture())
  $('mouseLook').addEventListener('change',mouse.chosen);mouse.chosen()
}
const gestures=wheel({mouse,world,release,notify,canUse:()=>world&&!welcoming&&!travelling&&!topView&&!guide.open&&!photo?.active&&!fly?.active&&!inside?.active&&!friends?.open&&!world.combat.hero&&!session.state().water&&!session.state().ride&&!session.state().airborne})
$('photoBtn').disabled=!world
$('photoBtn').onclick=()=>photo?.open()
if(world&&flying){
  fly=flyMode({stage,world,index,bounds:data.bounds,session,weather:selectWeather,stats:()=>world.stats(),
    opened(){if(guide.open)guide.close();if(topView)setMap(false);release();mouse?.free();map.clear()},
    closed(){
      // The scout camera and the aircraft HUD share the flying class.
      stage.classList.toggle('flying',session.state().ride?.type==='air')
      lastFrame=0;lastPaint=0;needsDraw=true;overlay.focus();mouse?.capture()
    },
    walk(at,heading){leaveBehind();session.visit(at,heading);world.recenter(heading)}})
  $('flyBtn').hidden=false;$('flyBtn').onclick=()=>fly.start()
}
const coarse=matchMedia('(pointer:coarse)').matches
let feedbackTime=0
try{if(localStorage.getItem('galli-feedback-hint'))feedbackTime=-1}catch{}
function feedbackHint(delta,s){
  if(!FEEDBACK||feedbackTime<0||topView||travelling)return
  feedbackTime+=Math.min(delta,1)
  if(feedbackTime<300||jobs.state()||games?.now?.on||world?.viewing||world?.combat.hero||fight?.incapacitated()||
    takeover?.active||s.ride&&Math.abs(s.speed)>4||!$('toast').hidden||$('speech').textContent||stage.matches('.scene,.sagaTalk,.onTask,.fighting')||
    document.querySelector('dialog[open],:popover-open')||!$('playFeedback').getClientRects().length)return
  notify(touch?'Tap the speech bubble beside Pause to send feedback':'Press I to send feedback',4500)
  feedbackTime=-1
  try{localStorage.setItem('galli-feedback-hint','1')}catch{}
}
let lastDraw=0,idle=false,lastFrame=0,lastPaint=0,wasMoving=false
function frame(now,skipDraw=false){
  const delta=lastFrame?Math.max(0,(now-lastFrame)/1000):step
  lastFrame=now
  const quiet=document.hidden||guide.open||!!friends?.open||!!feedback?.open||!!economy?.open
  const covered=topView&&!!world&&!welcoming&&!photo?.active
  if(friends?.active){
    const state=session.state()
    friends.tick(state,quiet||covered||welcoming||!!photo?.active)
    if(!document.hidden&&friends.online){
      if(quiet&&!topView&&!welcoming&&!skipDraw&&now-lastPaint>=32){
        ;(inside?.active?inside:world)?.draw(state,0);map.draw(state,world);lastPaint=now
      }else if(covered&&now-(last.friendMap??0)>80){last.friendMap=now;needsDraw=true}
    }
  }
  const silent=quiet||covered||!!photo?.active||!!fly?.active
  if(silent!==last.quiet){audio.pause(silent);last.quiet=silent}
  if(quiet||covered&&!needsDraw){
    // Paused: the street stands still, but shows what a setting does to it.
    if(guide.open&&needsDraw&&world&&!topView&&!document.hidden&&!friends?.online){needsDraw=false;(inside?.active?inside:world).draw(session.state(),0)}
    if(!friends?.online)lastPaint=0;lastDraw=now;return
  }
  const dt=Math.min(delta,.18)
  if(photo?.active){photo.draw(dt);return}
  if(fly?.active){fly.tick(dt);return}
  if(inside?.active){inside.tick(dt);return}
  if(welcoming&&world){
    audio.update({dt:0,menu:true})
    if(needsDraw){world.draw(session.state(),dt);lastDraw=now;needsDraw=false}
    return
  }
  mouse?.tick(dt)
  let dir=world?.viewing?null:direction()
  const before=session.state(),bars=before.ride?handlebars(before):undefined
  feedbackHint(delta,before)
  jobs.book?.drive(before,bars,dt,dir)
  economy?.bars(bars)
  if(bars&&before.ride.type!=='air'){
    bars.auto=jobs.state()?.auto
    bars.ground=surroundings(before.pos).ground
    bars.wet=world?.wet??wet
  }
  // The simulation covers exactly the time this picture stands for, in steps of at most a
  // sixtieth of a second. A fixed step would drift against the screen and stutter.
  if((!topView||!world)&&dt>1e-4){
/*city*/    if(trips&&(trips.active||jobs.state()?.auto)&&trips.tick(dt,helm(jobs.state(),trips,handlebars({ride:{},speed:0}),session)))needsDraw=true
    else{
/*end*/    if(world)dir=fight.tick(dt,before,dir,keys.has('KeyL')||keys.has('guard')||keys.has('mouseGuard'),touch)
    if(world)dir=takeover.tick(dt,before,dir)
    if(games)dir=games.tick(dt,before,dir,bars)
    const n=Math.max(1,Math.ceil(dt/step-.1))
    for(let i=0;i<n;i++)session.step(dt/n,dir,bars)
/*city*/    }
/*end*/  }
  if(before.ride?.ditched>=.85)session.flooded()
  events()
  if(arrival.pending&&!fight?.incapacitated())arrival.tick()
  const s=session.state();s.map=topView
/*city*/  if(trips)trips.hud(s,touch,dt)
/*end*/  if(dt>1e-4&&!topView)world?.damage?.tick(dt,s,mending)
  advanceGesture(dt,s,world?.combat.hero||world?.combat.shoulder)
  vehicles(s);if((!topView||!world)&&!fight?.down){jobs.update(dt,s);economy?.update(dt,s)}if(!covered)listen(s,dt)
  // What a job unlocks shows on the small map as soon as it ends.
  const onJob=!!jobs.state();if(!onJob&&wasOnJob)map.setJobs(jobs)
  wasOnJob=onJob
  map.way.guide(s)
  talk?.now?.tick(dt,s)
  tasks.update(s,world?.yaw??s.heading)
  // The street stays alive while you stand still. Phones draw it at half rate to save battery.
  idle=!s.moving&&!wasMoving&&!needsDraw
  if(skipDraw)return
  const painting=needsDraw||(!topView||!world)&&(s.moving||wasMoving||world?.pending&&(now-lastDraw>30||!coarse))
  if(painting){
    needsDraw=false
    // Behind the picture of the way every fourth picture is enough to keep the street coming.
    if(!topView&&!(underway()&&++unseen%4)){clockGpu?.begin();try{world.draw(s,Math.min(.18,(now-lastDraw)/1000||step))}finally{clockGpu?.end()}fight.bars();gestures.draw();talk?.now?.draw()}
    lastDraw=now
    map.draw(s,world);hud(s)
    if(world&&!topView)index.doings?.draw(s,world,width,height,dt)
    showBat(world?.cricket,s,topView||welcoming||fight?.incapacitated()||fly?.active||photo?.active)
    if(!topView&&s.ride&&world?.mode===3)world.panel?.(overlay.getContext('2d'),width,height,s.ride)
    if(lastPaint&&now>lastPaint){
      if(!idle)times.push(now-lastPaint)
      // A level chosen by hand stays; from High on the size of its picture still follows the chip.
      const free=$('quality').value==='auto'
      // Even at rest a busy street can need a smaller picture. Keep the level
      // fixed and ignore the deliberate half-rate frames on touch screens.
      const adapt=idle?free&&!coarse:free||Q.start<1
      if(!topView&&adapt)driver?.frame(now-lastPaint,performance.now()-began,free&&arrived&&!idle)
    }
    lastPaint=now;wasMoving=s.moving
  }else lastPaint=0
  updateMeter(now,s)
  if(painting)updateClock()
}
// One bad frame must not stop the game.
let faults=0,manualFrames=false
function tick(now){
  requestAnimationFrame(tick)
  if(manualFrames)return
  began=performance.now()
  try{frame(now)}catch(error){if(faults++<5)console.error(error)}
}
window.addEventListener('blur',()=>{hand.forget();release();needsDraw=true})
document.addEventListener('visibilitychange',()=>{audio.pause(document.hidden||guide.open);last.quiet=document.hidden||guide.open;release();lastFrame=0;lastPaint=0;times.length=0;needsDraw=true})
document.fonts.ready.then(()=>needsDraw=true)
if(matchMedia('(pointer:coarse)').matches)useTouch()
showHint()
if(opening.welcome)for(const key of opening.takeKeys())if(dirs[key])keys.add(key)
title?.open(world,{dirty:()=>needsDraw=true,play:()=>$('play').click(),selectWeather,presets})
if(opening.requested)$('play').click()
/*two*/if(opening.trip){
  if(world)world.setTime(opening.trip.hour,'cycle',true)
}
addEventListener('pagehide',()=>{
  const {pos,heading,ride,excursion,water}=session.state()
  if(!welcoming&&!excursion&&!water&&ride?.type!=='air')keepPlace([...pos,heading])
})
// Back through the browser's own history: money may have changed in the other city.
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
/*one*/await breathe()
performance.mark('open:draw')
frame(performance.now());if(!welcoming)$('loading').hidden=true
performance.mark('open:drawn')
if(!opening.context)setTimeout(()=>opening.requested?audio.start():audio.open(),250)
const fastQa=!opening.welcome&&location.hash==='#qa'
const hydrated=world?.hydrate?.(fastQa,underway)??Promise.resolve()
/*two*/// The picture of the way stays until trees, people and landmarks stand, but not for ever.
if(opening.trip)Promise.race([world?.settled??hydrated,new Promise(r=>setTimeout(r,40000))]).catch(()=>{}).then(()=>opening.arrive())
/*one*/if(!world)globalThis.galliPacks?.open()
if(welcoming)title.ready(world?.settled??hydrated)
if(!NET_SERVER)$('playFriends').hidden=true
if(NET_SERVER){
  const open=async()=>{
    const {friendsMenu}=await import('./net/ui.js')
    friends??=friendsMenu({server:NET_SERVER,world,map,notify,weather:()=>weatherMode,selectWeather,
      pause(){release();mouse?.free();clearTimeout(tapTimer);tapAt=null},
      resume(){needsDraw=true;lastPaint=0;mouse?.capture()}})
    friends.show()
  }
  $('playFriends').disabled=false
  for(const id of ['playFriends','pauseFriends']){$(id).hidden=false;$(id).onclick=open}
  const invited=()=>new URLSearchParams(location.hash.slice(1)).has('room')
  if(invited())open()
  // A link pasted into a page that is already open changes only the part after the #.
  addEventListener('hashchange',()=>{if(invited())friends?friends.invited():open()})
}
// The picture is copied at once, because WebGL keeps it only until the end of this frame.
function copyPicture(){
  if(photo?.active)photo.draw(0)
  else if(!topView)(inside?.active?inside:world).draw(session.state(),0)
  const k=Math.min(1,1600/Math.max(canvas.width,canvas.height)),c=document.createElement('canvas')
  for(const side of ['width','height'])c[side]=Math.max(1,Math.round(canvas[side]*k))
  const to=c.getContext('2d',{alpha:false})
  if(photo?.active){to.filter=canvas.style.filter;to.drawImage(canvas,0,0,c.width,c.height)}
  else for(const layer of topView?[overlay]:[canvas,overlay])to.drawImage(layer,0,0,c.width,c.height)
  return c
}
// Loading ahead lets the first tap focus the editor within the user gesture on phones.
let loadingFeedback
function prepareFeedback(){
  return loadingFeedback??=openFeedback({server:FEEDBACK,
    resume(){needsDraw=true;lastPaint=0;if(!guide.open)mouse?.capture()}})
    .then(box=>feedback=box).finally(()=>loadingFeedback=null)
}
async function tellUs(){
  const button=$('pauseFeedback')
  if(button.ariaBusy||feedback?.open)return
  button.ariaBusy='true'
  try{
    const s=session.state(),[x,z]=s.pos
    const facts=welcoming?{place:'Title screen',level:Q.name}:{place:map.location(s),x,z,level:Q.name}
    const still=!welcoming&&(world||topView)?copyPicture():null
    if(!feedback)await prepareFeedback()
    release();mouse?.free();clearTimeout(tapTimer);tapAt=null
    if(document.pointerLockElement&&!mouse?.locked)document.exitPointerLock()
    feedback.show(still,facts)
  }catch(error){console.error(error);notify('The feedback page could not be loaded. Try again.')}
  finally{button.ariaBusy=null}
}
if(FEEDBACK){
  for(const id of ['lobbyFeedback','pauseFeedback','playFeedback']){$(id).hidden=false;$(id).onclick=tellUs}
  $('feedbackKey').hidden=false
  prepareFeedback().catch(()=>{}) // Retry on demand if the first load failed.
}
// Whatever is missing, the picture is measured from here on.
hydrated.catch(()=>{}).then(()=>{
  arrived=true
  // People to talk to (src/talk).
  if(world&&globalThis.galliPacks?.has('talk')!==false)talk=talks({busy:()=>games?.holds||world.viewing||inside?.active||jobs.work?.state.hire||jobs.work?.state.summary||!!$('speech')?.firstElementChild,world,session,index,graph,jobs,way:map.way,audio,notify,speak,fight,small:phone,
    places:[...pictured,...areas.filter(a=>!pictured.some(p=>p.name===a.name))]})
})
hydrated.then(()=>{if(world)map.warm()})
// Shops, homes and own vehicles (src/economy) once the street stands.
hydrated.catch(()=>{}).then(()=>world&&openEconomy({session,world,index,jobs,notify,way:map.way,audio,release:()=>{release();mouse?.free()},fight,
  online:()=>!!friends?.online,resume(){needsDraw=true;lastPaint=0;overlay.focus({preventScroll:true});mouse?.capture()}})).then(e=>economy=e).catch(e=>console.warn('Without shops',e))
const ready=performance.now()
requestAnimationFrame(tick)
if(fastQa){
/*city*/  if(globalThis.POKHARA&&window.__stepViews)manualFrames=true
/*end*/  await hydrated
  if(world)world.draw(session.state(),step)
}
// For a report from a player: where, when and how the picture was made.
globalThis.galliWhere=()=>{
  const s=session.state(),{hour}=world?.clock()??{}
  return {pos:s.pos.map(v=>+v.toFixed(1)),height:s.y,heading:+s.heading.toFixed(2),yaw:world?.yaw,view:world?.mode,ride:s.ride?.kind??null,hour,weather:weatherMode,level:Q.name,scale:driver?.scale,canvas:[canvas.width,canvas.height],fps,map:topView}
}
if(location.hash==='#qa')window.__probe={
/*city*/  trip:()=>trips?.active,tripStep:(n,input={})=>{
    for(let i=0;i<n&&trips.active;i++)trips.tick(step,{steer:0,throttle:0,...input})
    const s=session.state();trips.hud(s,touch)
    return {trip:trips.active,pos:s.pos,y:s.y}
  },
  lane:p=>index.nearest(...p)?.lane,tripDraw:()=>{world.draw(session.state(),.1);return world.stats()},
/*end*/  inside:()=>inside,
  economy:()=>economy,fly:()=>fly,friends:()=>friends,fighter:()=>world?.combat.hero,
  games:()=>games,gesture:()=>currentGesture,walkers:()=>world.people(),clearAt:(x,z,r)=>!index.inside(x,z,r)&&!index.wet(x,z),
  traffic:()=>world.cars(),entry:()=>world.combat.entry,
  manualFrames:on=>{manualFrames=on;lastFrame=lastDraw=performance.now()},
  combat:fight?.inspect,opponent:(d=1.08)=>!!fight.spawn(session.state().pos,session.state().heading,d),
  velocity:v=>{session.state().ride.v=v},parkCar:(x,z,h,kind='hatch',body)=>world.park(kind,x,z,Math.PI-h,0,0,body),
  combatStep:(ticks=1)=>{
    const until=lastFrame+ticks*1000/60
    while(lastFrame<until-.001)frame(Math.min(until,lastFrame+1000/60),until-lastFrame>16.67)
    return fight.inspect()
  },
  talk:()=>talk,atlas:map.stats,photo:photo?.lens,character:()=>world?.character,jobs,showMission:tasks.showMission,ready,init:ready-startTime,info:()=>({stats:world?.stats(),mountains:world?.mountains(),state:session.state().phase,travel:session.state().travel,stamps:3-session.state().stamps.size,topView,mode:world?.mode,fps,slow,weatherMode,wet}),
  sample:(at)=>{
    let s=session.state(),i=0
    // Accelerate only the simulation for deterministic camera sampling.
    // Frame timing and load tests run separately in real time.
    while(s.auto&&s.travel<at&&i<20000){
      session.step(step);i++
      s=session.state()
    }
    events()
    if(s.auto&&s.dir!=null)world?.recenter(s.dir)
    s.map=topView
    for(let j=0;j<4;j++)if(!topView)world?.draw(s,.17)
    hud(s);map.draw(s,world)
    lastFrame=performance.now()
    return window.__probe.info()
  },
  stampScreen:()=>map.mapPt(data.nodes[session.stamps[1]]),
  visit:(n)=>session.go(n),
  // Uncapped cost of a frame: CPU submit time, and time until the GPU is done.
  bench:n=>{
    const gl=canvas.getContext('webgl2'),px=new Uint8Array(4),s=session.state();let cpu=0,all=0
    for(let i=0;i<n;i++){
      const a=performance.now();world.draw(s,1/60);const b=performance.now()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);cpu+=b-a;all+=performance.now()-a
    }
    return {cpuMs:+(cpu/n).toFixed(2),frameMs:+(all/n).toFixed(2)}
  },
  light:(night,wet,cloud=0)=>{world.setTime(night?23:9,'paused',true);world.setWeather({rain:wet,cloud:Math.max(cloud,wet),fog:0},true);needsDraw=true},
  setTime:(...args)=>world.setTime(...args),setWeather:(...args)=>world.setWeather(...args),clock:()=>world.clock(),
  setHeadlights:list=>world.setHeadlights(list),
  inspectLight:(measure=false)=>world.inspectLight(()=>world.draw(session.state(),1/60),measure),
  pose:()=>{const s=session.state();return {pos:s.pos,y:s.y,water:s.water,wet:s.wet,breath:s.breath,heading:s.heading,yaw:world?.yaw,moving:s.moving,speed:s.speed,auto:s.auto,ride:s.ride&&{...s.ride},beside:beside?.name??null,audio:audio.state,heard:audio.ready,music:audio.music}},
  // For the chauffeur: set a goal, and look some metres ahead along the route.
  way:(pos,name)=>map.way.mark(pos,name),
  damage:()=>world?.damage,mending,ride:()=>session.state().ride, // scripts/damage-views.mjs
  // A festival by name ('indra'), or one small event now ('wedding'); without a name: what is going on.
  feast:id=>feasts(id),event:kind=>kind?world.events?.now(kind):world.events?.inspect(),
  around:(x,z)=>world.obstacles(x,z,true),
  cars:()=>world.cars().map(({id,kind,x,z,fx,fz,l,w,speed,parked})=>({id,kind,x,z,fx,fz,l,w,speed,parked:!!parked})),
  scene:()=>world.scene,water:()=>world.water,
  // Size of the inner picture, for timing one view at several sizes; returns the size before.
  inner:s=>world.inner(s),
  people:()=>world.people().filter(w=>w.live&&w.at&&w.root.visible).map(w=>({id:w.id,kind:w.kind,at:[...w.at],still:!!w.still,job:w.job?.type??null,seat:!!w.job?.seat,shove:w.shove?.map(v=>+v.toFixed(2)),held:+(w.held??0).toFixed(2),from:[...w.pos],wall:index.inside(...w.at,.1),clutter:world.clutter(...w.at),speed:w.speed})),
  ahead(metres){
    const s=session.state();map.way.guide(s);if(!s.field)return null
    let at=s.rail??s.pos,left=metres
    for(let n=s.front;n>=0;n=s.field.next[n]){
      const p=data.nodes[n],d=Math.hypot(p[0]-at[0],p[1]-at[1])
      if(d>=left)return {at:[at[0]+(p[0]-at[0])*left/d,at[1]+(p[1]-at[1])*left/d],distance:s.distance}
      left-=d;at=p
    }
    return {at:s.waypoint,distance:s.distance}
  },
  // Put the player on a given bike here, or at a map position.
  mount:(kind,pos,heading,height,body)=>{session.mount(kind,pos??session.state().pos,heading??session.state().heading,height,body);world.recenter(session.state().heading);needsDraw=true},
  // Put the player anywhere: [x, z] and heading.
  goto:(at,heading)=>{session.visit(at,heading);world.recenter(session.state().heading);needsDraw=true},
  step:(n,dir,input)=>{for(let i=0;i<n;i++)session.step(step,dir,input);const s=session.state();return {pos:s.pos,y:s.y,speed:s.speed}},
  // Fixed camera for screenshots: eye and target as [x, height, z] in metres.
  look:(eye,at,frames=/*city*/globalThis.POKHARA&&window.__stepViews?2:/*end*/8)=>{topView=false;canvas.hidden=false;world.inspect(eye,at);if(!eye){needsDraw=true;return}for(let j=0;j<frames;j++)world.draw(session.state(),.12);return window.__probe.info()}
}
}
const opening=window.galliOpen
boot(opening).catch(opening.fail)
