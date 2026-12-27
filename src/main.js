import { gunzipSync,strFromU8 } from 'fflate'
import { createWorld } from './world.js'
import { newSession } from './session.js'
import { atlas } from './atlas.js'
import { sampleWeather } from './weather.js'
import {loadAssets} from './assets.js'
async function boot(){
const $=id=>document.getElementById(id)
const unpack=text=>JSON.parse(strFromU8(gunzipSync(Uint8Array.from(atob(text),c=>c.charCodeAt(0)))))
const data=unpack(CITY), profiles=unpack(RIDGES)
const session=newSession(data)
const overlay=$('overlay'),stage=$('stage'),canvas=$('world'),guide=$('guide')
const map=atlas(overlay,$('mini'),data)
let world,topView=false,needsDraw=true,toastTimer,hint=true
let width,height,ratio=1,maxRatio=1
let runningMeter=false,times=[],meterTime=0,fps=0,slow=0,slowGroups=0,fastGroups=0
let nowWeather=false,weatherMode='sun',request,wet=0,lastWeather=0
const keys=new Set(), step=1/60
const startTime=performance.now()
const icon=(btn,name)=>$(btn).querySelector('use').setAttribute('href','#'+name)
function notify(text,ms=2900){
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,ms)
}
function showHint(){
  $('hint').hidden=!(hint||topView)
  $('hint').textContent=topView?'Tap a lane or a gold stamp to run there':'Tap a lane to explore · Drag to look around'
}
function setMap(on){
  topView=on||!world
  canvas.hidden=topView;stage.classList.toggle('atlas',topView)
  $('mapLegend').hidden=!topView
  $('mapBtn').setAttribute('aria-pressed',String(topView));$('mapBtn').disabled=!world
  icon('mapBtn',topView?'view':'map')
  $('mapBtn').querySelector('span').textContent=topView?'3D':'Map'
  if(topView)map.reset()
  times.length=0;showHint();needsDraw=true
}
function fallback(){
  world=null;setMap(true)
  notify('3D unavailable. You can play on the map.',5000)
}
try {
  if(!canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'default'}))throw Error('WebGL 2 unavailable')
  const art=await loadAssets()
  world=createWorld(canvas,data,profiles,art)
}catch(error){console.warn('Using map mode',error.stack);fallback()}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback()})
function resize(){
  width=stage.clientWidth;height=stage.clientHeight
  maxRatio=Math.max(.65,Math.min(devicePixelRatio,1.65,Math.sqrt(1850000/(width*height))))
  ratio=maxRatio
  map.resize(width,height);world?.resize(width,height,ratio)
  needsDraw=true
}
window.addEventListener('resize',resize)
resize()
function view(){
  if(!world)return
  if(topView){setMap(false);return}
  const i=(world.mode+1)%3;world.view(i)
  notify(['Follow camera','Street camera','Rooftop camera'][i],1300);needsDraw=true
}
function restart(){
  session.reset();world?.reset();map.reset();keys.clear();hint=true;showHint()
  $('toast').hidden=true;needsDraw=true
}
function run(){
  hint=false;showHint()
  if(session.state().phase===2){restart();return}
  session.run();needsDraw=true
  if(session.state().auto)world?.recenter(session.state().heading)
}
function perf(){
  runningMeter=!runningMeter
  $('meter').setAttribute('aria-pressed',String(runningMeter))
  $('perf').hidden=!runningMeter;meterTime=0;needsDraw=true
}
function updateMeter(now,state){
  const count=times.length
  if(now-meterTime<620&&meterTime>0)return
  if(count>=5){
    const sorted=times.slice().sort((a,b)=>a-b)
    fps=Math.round(1000*count/times.reduce((a,b)=>a+b,0))
    slow=sorted[Math.ceil(count*.95)-1]
    if(world&&!topView&&count>=10){
      slowGroups=slow>33.7?slowGroups+1:0;fastGroups=slow<18.6?fastGroups+1:0
      const old=ratio, floor=Math.min(.68,maxRatio)
      if(slowGroups>1){ratio=Math.max(floor,ratio-.14);slowGroups=0}
      if(fastGroups>6){ratio=Math.min(maxRatio,ratio+.08);fastGroups=0}
      if(old!==ratio){world.resize(width,height,ratio);needsDraw=true}
    }
  }
  times.length=0;meterTime=now
  if(!runningMeter)return
  const stats=world?.stats()
  const text=[state.moving?(fps?fps+' FPS · p95 '+slow.toFixed(1)+' ms':'Measuring…'):'Idle · redraw on demand']
  if(stats&&!topView)text.push(stats.calls+' draws · '+Math.round(stats.tris/1000)+'k tris',stats.visible+' visible · '+stats.active+' cached',canvas.width+' × '+canvas.height+' px')
  else text.push('2D map · '+data.counts.closed.toLocaleString('en')+' outlines')
  $('perf').textContent=text.join('\n')
}
async function selectWeather(mode) {
  request?.abort();weatherMode=mode
  const ctl=request=new AbortController()
  let night=0,cloud=0
  wet=mode==='rain'?1:0;nowWeather=mode==='now'
  for(const e of document.querySelectorAll('[data-weather]'))e.setAttribute('aria-pressed',String(e.dataset.weather===mode))
  $('weatherLabel').hidden=!nowWeather
  if(nowWeather){
    $('weatherLabel').textContent='Checking Kathmandu weather…'
    const timer=setTimeout(()=>ctl.abort(),6500)
    lastWeather=Date.now()
    try{
      const current=await sampleWeather(ctl.signal)
      if(request!==ctl)return
      night=current.night;wet=current.wet;cloud=current.cloud
      $('weatherLabel').textContent=current.label
    }catch{
      if(request!==ctl)return
      const hr=new Date(Date.now()+20700000).getUTCHours()
      night=hr>=18||hr<6?1:0
      $('weatherLabel').textContent='Kathmandu clock only · weather offline'
    }finally{clearTimeout(timer)}
  }
  world?.light(night,wet,cloud);needsDraw=true
}
const last={}
function text(id,str){if(last[id]!==str){$(id).textContent=str;last[id]=str}}
function hud(s){
  text('step',s.phase===2?'COMPLETED':s.detour?'DETOUR':s.phase===0?'PICKUP · 1 / 2':'DELIVERY · 2 / 2')
  text('distance',s.phase===2?Math.round(s.time)+' sec · '+(3-s.stamps.size)+'/3 ★':Math.ceil(s.distance)+' m')
  text('target',s.label)
  text('streetName',s.street)
  const button=s.phase===2?'Again':s.auto?'Pause':'Run'
  if(button!==last.button){
    $('action').querySelector('span').textContent=button
    icon('action',s.phase===2?'reset':s.auto?'pause':'go')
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
function events(){
  for(const [kind,value,count] of session.events.splice(0)){
    const at=session.state().pos
    if(kind==='pickup')world?.face(at,[42.1,-.4])
    if(kind==='done')world?.face(at,[318,-151.4])
    if(kind==='stamp')notify('Gold stamp collected · '+value+' / 3',1600)
    if(kind==='pickup')notify('Parcel collected! Press Run to deliver it to Asan.',4800)
    if(kind==='detour')notify('Press Run to return to the delivery.')
    if(kind==='done')notify('Delivered in '+Math.round(value)+' seconds · '+count+'/3 stamps',6000)
  }
}
function openGuide(){session.stop();keys.clear();guide.showModal();needsDraw=true}
$('licences').textContent=LICENSES
$('download').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  const a=document.createElement('a');a.download='kathmandu-odbl.json';a.href=url;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
$('info').onclick=$('credits').onclick=openGuide
$('dismiss').onclick=()=>guide.close()
guide.addEventListener('close',()=>{needsDraw=true})
$('action').onclick=run;$('resetBtn').onclick=restart
$('camera').onclick=view;$('meter').onclick=perf
$('mapBtn').onclick=$('minibtn').onclick=()=>setMap(!topView)
document.querySelectorAll('[data-weather]').forEach(e=>e.onclick=()=>selectWeather(e.dataset.weather))
const dirs={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]}
window.addEventListener('keydown',e=>{
  if(guide.open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&e.target.id!=='action')return
  if(dirs[e.code]){keys.add(e.code);hint=false;showHint();e.preventDefault();return}
  if(e.repeat)return
  const action={KeyP:perf,KeyM:()=>setMap(!topView),KeyC:view,KeyR:restart,Space:run,Escape:()=>{if(topView&&world)setMap(false);else session.stop();needsDraw=true}}[e.code]
  if(action){action();e.preventDefault()}
})
window.addEventListener('keyup',e=>{keys.delete(e.code);needsDraw=true})
function direction(){
  if(!keys.size)return
  let x=0,z=0
  for(const key of keys){x+=dirs[key][0];z+=dirs[key][1]}
  const norm=Math.hypot(x,z)
  if(norm<.01)return
  const a=topView?0:world.yaw
  return [(x*Math.cos(a)-z*Math.sin(a))/norm,(x*Math.sin(a)+z*Math.cos(a))/norm]
}
const pointers=new Map()
const span=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
overlay.addEventListener('pointerdown',e=>{
  overlay.setPointerCapture(e.pointerId);overlay.focus({preventScroll:true})
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,total:0})
  if(pointers.size>1)for(const p of pointers.values())p.total=100
})
overlay.addEventListener('pointermove',e=>{
  const p=pointers.get(e.pointerId);if(!p)return
  const old=pointers.size===2?span():0
  const dx=e.clientX-p.x,dy=e.clientY-p.y
  p.total+=Math.hypot(dx,dy);p.x=e.clientX;p.y=e.clientY
  if(old>0&&span()>0){
    if(topView)map.zoom(span()/old);else world.adjustZoom(old/span())
  }else if(p.total>4){
    if(topView)map.pan(dx,dy);else world.orbit(dx*-.006,dy*.004)
  }
  needsDraw=true
})
function visit(x,y){
  const pos=topView?map.point(x,y):world.unproject(x,y)
  let id=topView?map.hit(x,y):null
  if(id==null) {
    for(const n of session.state().stamps){
      const q=topView?map.mapPt(data.nodes[n]):world.project(data.nodes[n],1.5)
      if(q&&Math.hypot(x-q[0],y-q[1])<18){id=n;break}
    }
  }
  if(id==null&&pos)id=session.nearest(pos,topView?65:29)
  if(id==null||!session.go(id)){notify('Choose another street on the map.',1500);return}
  hint=false;showHint();needsDraw=true
}
overlay.addEventListener('pointerup',e=>{
  const p=pointers.get(e.pointerId);pointers.delete(e.pointerId)
  if(p&&p.total<6)visit(e.clientX,e.clientY)
})
overlay.addEventListener('pointercancel',e=>pointers.delete(e.pointerId))
overlay.addEventListener('wheel',e=>{
  e.preventDefault();const amount=Math.exp(Math.max(-.4,Math.min(.4,e.deltaY*.0016)))
  if(topView)map.zoom(1/amount,e.clientX,e.clientY);else world.adjustZoom(amount)
  needsDraw=true
},{passive:false})
let lastDraw=0,idle=false,lastFrame=0,acc=0,lastPaint=0,wasMoving=false
function frame(now){
  const delta=lastFrame?Math.max(0,(now-lastFrame)/1000):step
  lastFrame=now
  if(document.hidden||guide.open){lastPaint=0;return}
  const dt=Math.min(delta,.18)
  const dir=direction()
  acc+=dt
  while(acc>=step){session.step(step,dir);acc-=step}
  const s=session.state();s.map=topView
  events()
  // The street stays alive while you stand still, at half rate to save battery.
  idle=!s.moving&&!wasMoving&&!needsDraw
  const painting=needsDraw||s.moving||wasMoving||(!topView&&world.pending&&now-lastDraw>30)
  if(painting){
    needsDraw=false
    if(!topView)world.draw(s,Math.min(.18,(now-lastDraw)/1000||step))
    lastDraw=now
    map.draw(s,world);hud(s)
    if(lastPaint&&now>lastPaint&&!idle)times.push(now-lastPaint)
    lastPaint=now;wasMoving=s.moving
  }else lastPaint=0
  updateMeter(now,s)
  if(nowWeather&&Date.now()-lastWeather>15*60*1000)selectWeather('now')
}
function tick(now){frame(now);requestAnimationFrame(tick)}
window.addEventListener('blur',()=>{keys.clear();needsDraw=true})
document.addEventListener('visibilitychange',()=>{keys.clear();lastFrame=0;lastPaint=0;times.length=0;needsDraw=true})
document.fonts.ready.then(()=>needsDraw=true)
frame(performance.now());$('loading').hidden=true
const ready=performance.now()
if(location.hash==='#qa')window.__probe={
  ready,init:ready-startTime,info:()=>({stats:world?.stats(),state:session.state().phase,travel:session.state().travel,stamps:3-session.state().stamps.size,topView,mode:world?.mode,fps,slow,weatherMode,wet}),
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
  light:(night,wet,cloud=0)=>{world.light(night,wet,cloud);needsDraw=true},
  pose:()=>{const s=session.state();return {pos:s.pos,heading:s.heading,yaw:world?.yaw,moving:s.moving}},
  // Fixed camera for screenshots: eye and target as [x, height, z] in metres.
  look:(eye,at)=>{topView=false;canvas.hidden=false;world.inspect(eye,at);for(let j=0;j<8;j++)world.draw(session.state(),.12);return window.__probe.info()}
}
requestAnimationFrame(tick)
}
boot().catch(e=>{document.querySelector('#loading span').textContent='Loading failed — reopen Galli Run.';console.error(e)})
