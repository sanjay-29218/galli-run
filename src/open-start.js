// Runs immediately after the welcome markup, before any game code or assets.
import {gunzipSync} from 'fflate'
window.galliHasTerrain=true
const $=id=>document.getElementById(id),play=$('play'),welcome=$('welcome')
const opening=window.galliOpen={files:{},welcome:location.hash!=='#qa'||location.search.includes('welcome')}
try{
  const {quality,sound,ease,talkBack,blood,mouse,mouseSpeed}=JSON.parse(localStorage.getItem('galli-settings'))??{}
  if(['high','low','auto'].includes(quality))$('quality').value=quality
  if(Number.isFinite(ease))$('ease').value=ease
  $('soundOn').checked=sound!==false
  $('talkBack').checked=talkBack!==false
  $('blood').checked=blood!==false
  $('mouseLook').checked=mouse!==false
  if(Number.isFinite(mouseSpeed))$('mouseSpeed').value=mouseSpeed
}catch{}
if(opening.welcome){
  $('options').onchange=()=>opening.changed=true
  $('stage').classList.add('welcoming')
  $('loading').classList.add('opening')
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
    // Defer opening the hardware audio device until after frame 1 so the Play
    // click never stalls startup; sticky user activation or first key unlocks it.
    if(opening.audio)opening.audio.start()
  }
  welcome.showModal()
  performance.mark('open:welcome')
}
function bytes(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
  const raw=atob(text),out=new Uint8Array(raw.length)
  for(let i=0;i<out.length;i++)out[i]=raw.charCodeAt(i)
  return out
}
async function inflate(data){
  if(!window.DecompressionStream)return gunzipSync(data).buffer
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).arrayBuffer()
}
async function runWorker(source,buffer){
  let url,worker
  try{
    url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    worker=new Worker(url)
    return await new Promise((resolve,reject)=>{
      worker.onmessage=e=>resolve(e.data)
      worker.onerror=e=>{e.preventDefault();reject(e)}
      if(buffer)worker.postMessage(buffer,[buffer])
    })
  }finally{
    worker?.terminate()
    if(url)URL.revokeObjectURL(url)
  }
}
async function city(data){
  const buffer=await inflate(data)
  performance.mark('open:gunzip')
  try{
    const result=await runWorker(MAP_WORKER,buffer)
    for(const [name,time] of Object.entries(result.times))performance.mark('open:'+name,{startTime:time-performance.timeOrigin})
    return result
  }catch{
    // Sandboxed viewers can disallow blob workers. Recreate the transferred buffer.
    return buffer.byteLength?buffer:await inflate(data)
  }
}
const domReady=document.readyState==='loading'?new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true})):Promise.resolve()
const blobCache={}
function takeTag(name){
  const el=document.getElementById('p-'+name)
  // Over the internet a tag can be there with only part of its text; the next one shows it is whole.
  if(!el||!el.nextSibling&&document.readyState==='loading')return null
  const text=el.textContent
  el.remove()
  return text
}
opening.blobSync=name=>{
  if(name in blobCache)return blobCache[name]
  const text=takeTag(name)
  if(text==null)return null
  const data=bytes(text)
  return blobCache[name]=name==='carvings'?JSON.parse(new TextDecoder().decode(gunzipSync(data))):data
}
opening.blob=async name=>{
  if(name in blobCache)return blobCache[name]
  let text=takeTag(name)
  if(text==null){await domReady;text=takeTag(name)}
  if(text==null)return null
  const data=bytes(text)
  return blobCache[name]=name==='carvings'?JSON.parse(new TextDecoder().decode(await inflate(data))):data
}
// Read a Tier 2 asset on demand, waiting for the HTML parser only if that tag hasn't arrived yet.
opening.lazy=name=>{
  if(name in opening.files)return opening.files[name]
  return opening.files[name]=(async()=>{
    let text=takeTag(name)
    if(text==null){await domReady;text=takeTag(name)}
    if(text==null)return null
    const data=bytes(text)
    if(name==='trees')return inflate(data).then(code=>runWorker(code)).then(result=>{
      performance.mark('open:trees')
      return result
    }).catch(()=>null)
    if(name.endsWith('.glb'))return inflate(data)
    return createImageBitmap(new Blob([data],{type:'image/webp'}),
      {colorSpaceConversion:'none',premultiplyAlpha:name.startsWith('tree-')?'premultiply':'default'})
  })()
}
async function unpackPack(data){
  const buf=await inflate(data)
  const len=new DataView(buf).getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)))
  const base=(4+len+3)&~3,out={}
  for(const [k,[off,size]] of Object.entries(head))out[k]=new Uint8Array(buf,base+off,size)
  return out
}
// Each inert Tier 1 data tag is consumed and discarded as the file parser reaches it.
opening.read=name=>{
  const tag=document.currentScript.previousElementSibling,data=bytes(tag.textContent)
  tag.remove()
  if(name==='city'){performance.mark('open:base64');opening.map=city(data);return}
  if(name==='app'){opening.app=inflate(data);return}
  if(name==='datapack'){opening.datapack=unpackPack(data);return}
  if(name==='start-tiles'){opening.startTiles=inflate(data);return}
  if(name.endsWith('.glb'))opening.files[name]=inflate(data)
  else opening.files[name]=createImageBitmap(new Blob([data],{type:'image/webp'}),
    {colorSpaceConversion:'none',premultiplyAlpha:name.startsWith('tree-')?'premultiply':'default'})
}
opening.fail=error=>{
  welcome.onclose=null
  if(welcome.open)welcome.close()
  $('loading').classList.remove('opening')
  $('loading').hidden=false
  document.querySelector('#loading span').textContent='Loading failed — reopen Galli Run.'
  console.error(error)
}
opening.start=async()=>{
  performance.mark('open:payload')
  const url=URL.createObjectURL(new Blob([await opening.app],{type:'text/javascript'}))
  delete opening.app
  const script=document.createElement('script')
  script.src=url
  script.onload=()=>{URL.revokeObjectURL(url);script.remove()}
  script.onerror=()=>opening.fail(Error('Failed to load game script'))
  document.body.append(script)
}
