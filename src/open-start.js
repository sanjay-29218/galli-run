import {saved as savedCharacter} from './characters/profile.js'
// Runs immediately after the welcome markup, before any game code or assets.
import {route} from './cities.js'
import {tripArt} from './travel-art.js'
import {destinations} from './destinations.js'
import {gunzipSync} from 'fflate'
import {scenes,tips} from './lobby-views.js'
import {pagePacks,filePacks} from './packs.js'
import {shuffled,unshuffle} from './shuffle.js'
// SITE is a list of names in the single file; online it is {first:[names], list:{name:[file,bytes]}}.
const site=Array.isArray(SITE)?null:SITE
window.galliHasTerrain=true
const $=id=>document.getElementById(id),play=$('play'),welcome=$('welcome')
const redirect=route()
$('credits').onclick=()=>$('sources').showModal()
addEventListener('hashchange',route)
const opening=window.galliOpen={files:{},tripArt,welcome:location.hash!=='#qa'||location.search.includes('welcome')}
try{
  const {quality,sound,steering,talkBack,blood,mouse,mouseSpeed,turnMap,signs}=JSON.parse(localStorage.getItem('galli-settings'))??{}
  if(['auto','low','medium','high','ultra'].includes(quality))$('quality').value=quality
  if(Number.isFinite(steering))$('steering').value=steering
  $('soundOn').checked=sound!==false
  $('talkBack').checked=talkBack!==false
  $('blood').checked=blood!==false
  $('turnMap').checked=turnMap!==false
  $('placeSigns').checked=signs!==false
  $('mouseLook').checked=mouse!==false
  if(Number.isFinite(mouseSpeed))$('mouseSpeed').value=mouseSpeed
}catch{}
if(opening.welcome){
  $('options').onchange=()=>opening.changed=true
  $('stage').classList.add('welcoming')
  $('loading').classList.add('opening')
  welcome.classList.add('wait')
  welcome.oncancel=e=>e.preventDefault()
  welcome.onclose=()=>play.click()
  const held=new Set(),controller=new AbortController(),opts={signal:controller.signal}
  // A held direction should take effect on the first street frame, even
  // before key repeat. Never replay taps released while the shutter was up.
  window.addEventListener('keydown',e=>{
    if(opening.requested&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&e.target===play)held.add(e.code)
  },opts)
  window.addEventListener('keyup',e=>held.delete(e.code),opts)
  window.addEventListener('blur',()=>held.clear(),opts)
  opening.takeKeys=()=>{controller.abort();return held}
  play.onclick=()=>{
    if(opening.requested)return
    opening.queue()
    // Defer opening the hardware audio device until after frame 1 so the Play
    // click never stalls startup; sticky user activation or first key unlocks it.
    if(opening.audio)opening.audio.start()
  }
  welcome.showModal()
  performance.mark('open:welcome')
/*two*/  // Coming from the other city: its picture of the way goes on until the streets stand (src/travel.js).
  try{
    const trip=JSON.parse(sessionStorage.getItem('galli-trip'))
    // Kept until one has arrived: loading the page again on the way must not lose the ride.
    const arrived=()=>sessionStorage.removeItem('galli-trip')
    if(trip&&(trip.to==='pokhara')!==!!globalThis.POKHARA)arrived()
    else if(trip){
      sessionStorage.setItem(globalThis.POKHARA?'galli-run-place-pokhara':'galli-run-place',JSON.stringify(trip.at))
      document.body.insertAdjacentHTML('beforeend',tripArt(trip.mode==='plane'?'plane':'bus',globalThis.POKHARA?'pokhara':'kathmandu',Number(trip.elapsed)||0,!!trip.free))
      const cover=$('trip');cover.showPopover?.();opening.trip=trip
      opening.arrive=()=>{arrived();cover.classList.add('gone');setTimeout(()=>cover.remove(),1000)}
      queueMicrotask(()=>play.click())
    }
  }catch{}
/*one*/}

// How fast this screen can go at all: a battery saver may hold it to 30 pictures a second
// (src/quality.js). Two short gaps in a row could be chance, three are not.
{
  const gaps=[];let last=0
  requestAnimationFrame(function beat(now){
    if(last)gaps.push(now-last)
    last=now
    if(gaps.length>=40)opening.beat=gaps.sort((a,b)=>a-b)[2]
    if(gaps.length<90)requestAnimationFrame(beat)
  })
}

// Downloads and preparation overlap online. Count them separately so that an
// early city index never freezes the meter while textures are still arriving.
const lamps=$('lamps'),needed=new Set(site?.first),began=performance.now()
let arrived=0,firstBytes=0,fraction=0,stage=.6,percent=0
for(let i=0;i<27;i++)lamps.append(document.createElement('i'))
opening.queue=()=>{
  opening.requested=true
  play.setAttribute('aria-busy','true')
  $('queuePlay').textContent='Starting automatically'
  if(percent===100){
    // Play was already available. A newly selected place has its own wait.
    $('loadButton').textContent='Starting…'
    $('loadPhase').textContent='Building the streets'
  }
  welcome.classList.add('wait')
}
opening.ready=()=>{
  if(!chosen&&!opening.requested)opening.scene('first')
  opening.progress(1)
  play.removeAttribute('aria-busy')
  welcome.classList.remove('wait')
  if(!$('playReady').textContent)$('playReady').textContent=/*city*/globalThis.POKHARA?opening.requested?'Pokhara is ready. Starting.':'Pokhara is ready. Press Play.':/*end*/opening.requested?'Kathmandu is ready. Starting.':'Kathmandu is ready. Press Play.'
}
opening.progress=share=>{
  stage=Math.max(stage,share)
  // Three quarters for the actual bytes, the rest for completed work.
  const now=stage===1?100:Math.floor(75*fraction+25*(stage-.6)/.4)
  if(now<=percent)return
  percent=now
  const lit=Math.floor(percent*lamps.children.length/100)
  for(let i=0;i<lit;i++)lamps.children[i].className='lit'
  lamps.setAttribute('aria-valuenow',percent)
  $('loadPercent').textContent=percent+'%'
  $('loadButton').textContent='Loading… '+percent+'%'
  $('loadPhase').textContent=fraction<1?'Downloading the city':stage<.87?'Building the streets':'Lighting the lamps'
}
const download=()=>{
  if(site){
    let count=0
    for(const name of needed)count+=packs.received(name)
    fraction=Math.min(1,count/firstBytes)
    const elapsed=performance.now()-began
    if(elapsed>1500&&fraction<1&&count/elapsed<1500)compact=true
  }else{
    if(!opening.total)return
    let count=arrived
    const tag=document.body?.lastElementChild
    if(tag?.type==='text/plain'&&!tag.id)for(const node of tag.childNodes)count+=node.length
    fraction=Math.min(1,count/opening.total)
  }
  opening.progress(stage)
}
const downloading=setInterval(()=>{download();if(fraction===1||stage===1)clearInterval(downloading)},100)

// Keep the embedded URL even after its original element leaves the cross-fade.
const behind=$('scenes'),first=$('firstScene').src
let compact=!site||innerWidth<=700||Math.max(innerWidth,innerHeight*16/9)*devicePixelRatio<=1440||
  navigator.connection?.saveData||/2g|3g/.test(navigator.connection?.effectiveType)
const photo=id=>'scene-'+id+(compact?'-small':'')
async function prepare(scene,name=photo(scene.id)){
  const url=scene.id==='first'?first:await opening.picture(name)
  if(!url)return
  const img=new Image()
  img.alt='';img.dataset.scene=scene.id;img.src=url;img.style.objectPosition=scene.focus
  try{await img.decode()}catch{return}
  return img
}
function show(scene,img){
  if(!img)return
  if(behind.lastElementChild.dataset.scene!==scene.id){
    behind.append(img)
    while(behind.children.length>2)behind.firstElementChild.remove()
  }
  $('sceneNe').textContent=scene.ne;$('sceneEn').textContent=scene.en
}
// Choosing a place takes ownership from the slideshow, including any pending decode.
let chosen=0
opening.scene=async id=>{
  const token=++chosen,scene=scenes.find(s=>s.id===id)??scenes[0]
  const img=await prepare(scene)
  if(token===chosen)show(scene,img)
}
function slideshow(){
  const lines=tips[matchMedia('(pointer:coarse)').matches?'touch':'keys']
  let turn=Math.random()*lines.length|0
  $('sceneTip').textContent=lines[turn]
  const waiting=()=>welcome.open&&welcome.classList.contains('wait')
  const key='galli-next-scene'
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  const current=()=>behind.lastElementChild.dataset.scene
  const deck=scenes.slice(1)
  // Start a fresh circuit at a different point. On a return visit use the
  // picture fetched last time, usually already in the browser's store.
  const offset=Math.floor(Math.random()*deck.length)
  deck.push(...deck.splice(0,offset),scenes[0])
  const start=deck.find(s=>s.id!=='first'&&(saved===photo(s.id)||site&&saved==='scene-'+s.id+'-small'))
  if(start){deck.splice(deck.indexOf(start),1);deck.unshift(start)}
  let pending=false,next
  async function ahead(){
    if(!waiting()||pending||next)return
    // A streamed single file has only a few pictures available at first.
    const index=deck.findIndex(s=>s.id!==current()&&(site||s.id==='first'||packs.ready('lobby-'+photo(s.id))))
    if(index<0){if(document.readyState==='loading')setTimeout(ahead,300);return}
    const [scene]=deck.splice(index,1);deck.push(scene)
    pending=true
    const name=scene===start?saved:photo(scene.id)
    const img=await prepare(scene,name)
    pending=false
    if(!img){setTimeout(ahead,1000);return}
    try{localStorage.setItem(key,scene===start?'first':name)}catch{}
    if(!waiting())return
    if(!chosen&&scene===start&&performance.now()-began<1200){
      show(scene,img)
      setTimeout(ahead,1200)
    }else next={scene,img}
  }
  if(site)ahead()
  else{
    // File opened locally, or the first extra picture in a slow stream.
    document.addEventListener('DOMContentLoaded',ahead,{once:true})
    setTimeout(ahead,700)
  }
  const rotate=setInterval(()=>{
    if(!welcome.open){clearInterval(rotate);return}
    if(!waiting())return
    $('sceneTip').textContent=site?.first.some(packs.trouble)?'The connection is slow. Still trying…':lines[++turn%lines.length]
    if(chosen){clearInterval(rotate);return}
    if(next){show(next.scene,next.img);next=null}
    ahead()
  },5000)
}
function bytes(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
  const raw=atob(text),out=new Uint8Array(raw.length)
  for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(i)
  return out
}
async function gunzip(data){
  if(!window.DecompressionStream)return gunzipSync(data).buffer
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}
// Large tables are put back in order away from the page's own thread.
async function inflate(data){
  const packed=await gunzip(data),b=new Uint8Array(packed)
  if(!shuffled(b))return packed
  if(b.length<3e5)return unshuffle(b).buffer
  try{return await runWorker(SHUFFLE_WORKER,packed)}
  catch{return unshuffle(packed.byteLength?b:new Uint8Array(await gunzip(data))).buffer}
}
globalThis.galliInflate=inflate
async function runWorker(source,buffer){
  let url,worker
  try{
    url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    worker=new Worker(url)
    return await new Promise((resolve,reject)=>{
      worker.onmessage=e=>{globalThis.galliWorkers=true;resolve(e.data)}
      worker.onerror=e=>{e.preventDefault();reject(e)}
      if(buffer)worker.postMessage(buffer,[buffer])
    })
  }finally{
    worker?.terminate()
    if(url)URL.revokeObjectURL(url)
  }
}
async function city(data){
  const buffer=await gunzip(data)
  performance.mark('open:gunzip')
  try{
    const result=await runWorker(MAP_WORKER,buffer)
    for(const [name,time] of Object.entries(result.times))performance.mark('open:'+name,{startTime:time-performance.timeOrigin})
    return result
  }catch{
    // Sandboxed viewers can disallow blob workers. Recreate the transferred buffer.
    return unshuffle(new Uint8Array(buffer.byteLength?buffer:await gunzip(data))).buffer
  }
}
const packs=globalThis.galliPacks=site?filePacks(site.list,{lanes:matchMedia('(pointer:coarse)').matches?4:6,gone/*city*/,...(globalThis.POKHARA?{cacheName:'galli-run-packs-pokhara'}:{})/*end*/}):pagePacks(name=>{
  const el=$('p-'+name),text=el.textContent
  el.remove()
  return bytes(text)
},SITE)
let carvings
opening.blobSync=name=>name==='carvings'?carvings:null
opening.blob=name=>packs.request(name)
const pictures={}
opening.picture=name=>pictures[name]??=packs.request('lobby-'+name).then(data=>
  data&&URL.createObjectURL(new Blob([data],{type:/*city*/!globalThis.POKHARA&&/*end*/name.startsWith('scene-')?'image/avif':'image/webp'})))
const image=(name,data)=>createImageBitmap(new Blob([data],{type:'image/webp'}),
  {colorSpaceConversion:'none',premultiplyAlpha:name.startsWith('tree-')?'premultiply':'default'})
// A model, picture or the tree shapes, decoded. Until the city is drawn everything asked for is urgent.
opening.lazy=name=>opening.files[name]??=(async()=>{
  const data=await packs.request(name,packs.opened===false?0:undefined)
  if(data==null)return null
  packs.forget(name)
  if(name==='trees')return gunzip(data).then(code=>runWorker(code)).then(result=>{
    performance.mark('open:trees')
    return result
  }).catch(()=>null)
  return name.endsWith('.glb')?inflate(data):image(name,data)
})()
async function unpackPack(data){
  const buf=await inflate(data)
  const len=new DataView(buf).getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)))
  const base=(4+len+3)&~3,out={}
  for(const [k,[off,size]] of Object.entries(head))out[k]=new Uint8Array(buf,base+off,size)
  return out
}
// Three levels of each carving: [name, level, points, bytes], then the bytes.
opening.detailCarvings=async()=>unpackCarvings(await inflate(await opening.blob('place-carvings')),carvings)
function unpackCarvings(buffer,out={}){
  const len=new DataView(buffer).getUint32(0,true)
  let at=4+len
  for(const [name,lod,n,size] of JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,len)))){
    (out[name]??=[])[lod]=[n,new Uint8Array(buffer,at,size)];at+=size
  }
  return out
}
function receive(name,data){
  if(name==='city')opening.map=data.then(city)
  else if(name==='app')opening.app=data.then(inflate)
  else if(name==='datapack')opening.datapack=data.then(unpackPack)
  else if(name==='start-tiles')opening.startTiles=data.then(inflate)
  else if(name==='carvings')opening.carvings=data.then(inflate).then(unpackCarvings)
  else opening.files[name]=data.then(d=>name.endsWith('.glb')?inflate(d):image(name,d))
}
// Each inert Tier 1 data tag is consumed and discarded as the file parser reaches it.
opening.read=name=>{
  if(redirect)return
  const tag=document.currentScript.previousElementSibling,text=tag.textContent,data=bytes(text)
  tag.remove()
  arrived+=text.length;download()
  if(name==='city')performance.mark('open:base64')
  packs.arrived(name,data)
  receive(name,Promise.resolve(data))
}
opening.fail=error=>{
/*two*/  opening.arrive?.()
/*one*/  welcome.onclose=null
  if(welcome.open)welcome.close()
  $('loading').classList.remove('opening')
  $('loading').hidden=false
  document.querySelector('#loading [role=status]').textContent='Loading failed — reopen Galli Run.'
  console.error(error)
}
opening.start=async()=>{
  if(redirect)return
  performance.mark('open:payload')
  if(!site)opening.progress(.62)
  // Tiles are built with the carvings at once, so they must be there before the game starts.
  const [app,shapes]=await Promise.all([opening.app,opening.carvings])
  opening.progress(.68)
  carvings=shapes
  const url=URL.createObjectURL(new Blob([app],{type:'text/javascript'}))
  delete opening.app;delete opening.carvings
  const script=document.createElement('script')
  script.src=url
  script.onload=()=>{URL.revokeObjectURL(url);script.remove()}
  script.onerror=()=>opening.fail(Error('Failed to load game script'))
  document.body.append(script)
}
// Online, a page from the browser's cache can ask for packs a newer version has replaced.
// Fetch the page afresh, once; if that does not help either, say so.
let refreshed=false
async function gone(name,needed,tries){
  if(!needed)return replaced(name,tries)
  if(tries>5)return opening.fail(Error('Missing '+name))
  try{
    if(refreshed||sessionStorage.getItem('galli-fresh'))return
    refreshed=true
    const page=await fetch(location.href,{cache:'reload'})
    if(!page.ok)return
    sessionStorage.setItem('galli-fresh','1')
    location.reload()
  }catch{}
}
// The street can do without a pack for a while. If it stays away, ask whether a newer page has
// taken this one's place: on the title start that one, in play only say so.
let asked=0
async function replaced(name,tries){
  if(tries<2||asked>2)return
  asked++
  try{
    const page=await fetch(location.href,{cache:'reload'})
    if(!page.ok||(await page.text()).includes(site.list[name][0]))return
    asked=9
    if(opening.welcome&&!opening.requested)location.reload()
    else opening.outdated=true,dispatchEvent(new Event('galli-outdated'))
  }catch{}
}
if(!redirect&&opening.welcome)destinations(opening,packs,site)
if(site&&!redirect){
  const names=needed
  try{
    // Another outfit or starting place than the usual one needs other packs.
    const who=savedCharacter().character
    if(who==='heroHood'){names.delete('male.glb');names.add('female.glb')}
  }catch{}
  try{
    const place=opening.choice?.place.id
    if(place&&place!=='basantapur')names.delete('start-tiles')
  }catch{}
  for(const name of names){firstBytes+=site.list[name][1];receive(name,packs.request(name,0))}
  opening.start().then(()=>{try{sessionStorage.removeItem('galli-fresh')}catch{}}).catch(opening.fail)
}
if(!redirect&&opening.welcome&&!opening.picked)slideshow()
