// Runs immediately after the welcome markup, before any game code or assets.
import {gunzipSync} from 'fflate'
import {scenes,tips} from './lobby-views.js'
import {pagePacks,filePacks} from './packs.js'
import {shuffled,unshuffle} from './shuffle.js'
// SITE is a list of names in the single file; online it is {first:[names], list:{name:[file,bytes]}}.
const site=Array.isArray(SITE)?null:SITE
window.galliHasTerrain=true
const $=id=>document.getElementById(id),play=$('play'),welcome=$('welcome')
const opening=window.galliOpen={files:{},welcome:location.hash!=='#qa'||location.search.includes('welcome')}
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
    opening.requested=true
    play.setAttribute('aria-busy','true')
    play.textContent='Starting…'
    welcome.classList.add('wait')
    // Defer opening the hardware audio device until after frame 1 so the Play
    // click never stalls startup; sticky user activation or first key unlocks it.
    if(opening.audio)opening.audio.start()
  }
  welcome.showModal()
  performance.mark('open:welcome')
}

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

// The butter lamps light by what has really arrived and been prepared, and never go out.
const lamps=$('lamps')
let reached=0,arrived=0
for(let i=0;i<27;i++)lamps.append(document.createElement('i'))
opening.progress=share=>{
  if(!(share>reached))return
  reached=Math.min(1,share)
  const lit=Math.floor(reached*lamps.children.length+.001)
  for(let i=0;i<lit;i++)lamps.children[i].className='lit'
  lamps.setAttribute('aria-valuenow',Math.round(reached*100))
}
// The first six tenths are the download; the text of the piece now coming in counts too.
const download=()=>{
  if(site){opening.progress(.6*Math.min(1,packs.bytes.done/firstBytes));return}
  if(!opening.total)return
  let count=arrived
  const tag=document.body?.lastElementChild
  if(tag?.type==='text/plain'&&!tag.id)for(const node of tag.childNodes)count+=node.length
  opening.progress(.6*Math.min(1,count/opening.total))
}
const downloading=setInterval(()=>{download();if(reached>=.6)clearInterval(downloading)},120)

// Full-screen pictures, one fading in over the last.
const behind=$('scenes')
let wanted='first'
opening.scene=async id=>{
  const scene=scenes.find(s=>s.id===id)??scenes[0]
  wanted=scene.id
  const url=scene.id==='first'?$('firstScene').src:await opening.picture('scene-'+scene.id)
  if(!url||wanted!==scene.id)return
  if(behind.lastElementChild.dataset.scene!==scene.id){
    const img=new Image()
    img.alt='';img.dataset.scene=scene.id;img.src=url;img.style.objectPosition=scene.focus
    await img.decode().catch(()=>{})
    if(wanted!==scene.id)return
    behind.append(img)
    while(behind.children.length>2)behind.firstElementChild.remove()
  }
  $('sceneNe').textContent=scene.ne;$('sceneEn').textContent=scene.en
}
// A long wait turns over the pictures that have arrived and a line about playing.
const lines=tips[matchMedia('(pointer:coarse)').matches?'touch':'keys']
let turn=Math.random()*lines.length|0,shot=0
$('sceneTip').textContent=lines[turn]
if(opening.welcome){
  const rotate=setInterval(()=>{
    if(!welcome.open){clearInterval(rotate);return}
    if(!welcome.classList.contains('wait'))return
    $('sceneTip').textContent=site?.first.some(packs.trouble)?'The connection is slow. Still trying…':lines[++turn%lines.length]
    const next=scenes[(shot+1)%scenes.length]
    // Only a picture already here; never one that would arrive out of turn.
    if(next.id==='first'||packs.ready('lobby-scene-'+next.id)){shot++;opening.scene(next.id)}
    else if(site)opening.picture('scene-'+next.id)
  },5500)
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
const packs=globalThis.galliPacks=site?filePacks(site.list,{lanes:matchMedia('(pointer:coarse)').matches?4:6,gone}):pagePacks(name=>{
  const el=$('p-'+name),text=el.textContent
  el.remove()
  return bytes(text)
},SITE)
let carvings
opening.blobSync=name=>name==='carvings'?carvings:null
opening.blob=name=>packs.request(name)
const pictures={}
opening.picture=name=>pictures[name]??=packs.request('lobby-'+name,name.startsWith('scene')?3:1).then(data=>
  data&&URL.createObjectURL(new Blob([data],{type:'image/webp'})))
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
function unpackCarvings(buffer){
  const len=new DataView(buffer).getUint32(0,true),out={}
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
  const tag=document.currentScript.previousElementSibling,text=tag.textContent,data=bytes(text)
  tag.remove()
  arrived+=text.length;download()
  if(name==='city')performance.mark('open:base64')
  packs.arrived(name,data)
  receive(name,Promise.resolve(data))
}
opening.fail=error=>{
  welcome.onclose=null
  if(welcome.open)welcome.close()
  $('loading').classList.remove('opening')
  $('loading').hidden=false
  document.querySelector('#loading [role=status]').textContent='Loading failed — reopen Galli Run.'
  console.error(error)
}
opening.start=async()=>{
  performance.mark('open:payload')
  if(!site)opening.progress(.62)
  // Tiles are built with the carvings at once, so they must be there before the game starts.
  const [app,shapes]=await Promise.all([opening.app,opening.carvings])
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
let firstBytes=0
if(site){
  const names=new Set(site.first)
  try{
    // Another outfit or starting place than the usual one needs other packs.
    const who=JSON.parse(localStorage.getItem('galli-settings'))?.character
    if(site.list[who+'.glb']&&who!=='hero'){names.delete('hero.glb');names.add(who+'.glb')}
    if(who==='heroHood'){names.delete('male.glb');names.add('female.glb')}
  }catch{}
  try{
    const place=JSON.parse(localStorage.getItem('galli-lobby'))?.place
    if(place&&place!=='basantapur')names.delete('start-tiles')
  }catch{}
  for(const name of names){firstBytes+=site.list[name][1];receive(name,packs.request(name,0))}
  opening.start().then(()=>{try{sessionStorage.removeItem('galli-fresh')}catch{}}).catch(opening.fail)
}
