// The whole game in Node: src/main.js itself, with its keys, frame loop, map, jobs, fights and
// saves, on the page of page.mjs. Only the renderer and the sound are stand-ins; the world below
// moves everybody in the order of src/world.js. One call of `boot()` is one page load.
import {registerHooks} from 'node:module'
import {page} from './page.mjs'
const here=new URL('./whole-world.mjs',import.meta.url).href,main=new URL('../src/main.js',import.meta.url).href
const stand=new Set(['./world.js','./sound.js','./assets.js','./bench.js','./open-gpu.js','./lobby.js','./net/config.js','./valley.js','./open-map.js','./spatial.js','three'])
const pictures={'./minimap.js':'minimap','./place-signs.js':'placeSigns','./map-print.js':'prints'}
const swap=(text,from,to)=>{if(!text.includes(from))throw Error('whole-game: not found any more: '+from);return text.replace(from,()=>to)}
registerHooks({
  resolve(name,context,next){
    if(context.parentURL===main&&stand.has(name)||pictures[name]&&/\/src\/atlas\.js$/.test(context.parentURL??''))return {url:here,format:'module',shortCircuit:true}
    return next(name,context)
  },
  load(url,context,next){
    const r=next(url,context)
    if(!/\/src\/(main|atlas|streets-edge|life-shops)\.js$/.test(url))return r
    let text=String(r.source)
    if(url===main){
      // What a check needs to look into. The page keeps all of this to itself.
      text=swap(text,"// For a report from a player","globalThis.galliInside={session,index,graph,data,world,fight,jobs,map,travel,takeover,arrival,audio,keys,mouse,photo,getOn,getOff,frame,setMap,get welcoming(){return welcoming},get travelling(){return travelling},get topView(){return topView},get faults(){return faults}}\n// For a report from a player")
      text=swap(text,'const opening=window.galliOpen\nboot(opening).catch(opening.fail)','export {boot}')
      text=swap(text,'if(faults++<5)console.error(error)','faults++;globalThis.galliFault(error)')
    }
    if(/atlas\.js$/.test(url))text=swap(text,"const packed=await window.galliBlob('map-book')","if(globalThis.galliBook)return globalThis.galliBook(shared)\n  const packed=await window.galliBlob('map-book')")
    if(/streets-edge/.test(url))text+='\nglobalThis.galliSolids=solids\n'
    if(/life-shops/.test(url))text+='\n;(globalThis.galliForgetShops=()=>blocks.clear())\n'
    return {...r,source:text}
  }})
// Only now: whatever is loaded before the hooks stand keeps its own ways.
const {seeded}=await import('./street.mjs'),{streetData}=await import('../src/valley.js')
export let root=page()
globalThis.galliHasTerrain=true
globalThis.LICENSES=''
const loud=console.warn
const {boot:open}=await import('../src/main.js')
const {stock,world:lastWorld}=await import('./whole-world.mjs')
// The list of the big map and the job book come with the map; here they are simply there.
let bookModule=null
globalThis.galliBook=async shared=>{
  globalThis.galliMap=shared
  if(!bookModule)bookModule=await import('../src/map-book.js')
  else{
    const [{neighbourhood},{jobBook}]=await Promise.all([import('../src/jobs-story.js'),import('../src/jobs-book.js')])
    globalThis.galliChapters?.(neighbourhood,jobBook)
  }
  return {...bookModule,placeGuide(guide){globalThis.galliGuide=guide;return bookModule.placeGuide(guide)}}
}
export const map={get nodes(){return stock.map.nodes??=streetData(stock.map.valley.head,stock.map.valley.c).nodes},get bounds(){return stock.map.valley.head.bounds},get wing(){return stock.map.valley.head.wing}}
const quiet=ms=>new Promise(r=>setImmediate(r))
// A page load. `keep` leaves the browser's storage as it is.
export async function boot({seed=1,keep=null,start=null,before=null}={}){
  if(document.pointerLockElement)document.exitPointerLock()
  const old=keep&&[root.local.all,root.session.all]
  root=page()
  if(old){for(const [k,v] of old[0])root.local.setItem(k,v);for(const [k,v] of old[1])root.session.setItem(k,v)}
  globalThis.galliGuide=null
  stock.fresh?.();globalThis.galliForgetShops()
  Math.random=seeded(seed)
  before?.(root)
  const errors=[]
  globalThis.galliFault=e=>errors.push(e)
  if(start)root.session.setItem('galli-run-place',JSON.stringify(start))
  const forever=new Promise(()=>{})
  const ready=open({blob:n=>n==='field-credits'?Promise.resolve(null):forever,blobSync:()=>null,datapack:Promise.resolve(stock.pack),map:Promise.resolve(stock.map),startTiles:null,
    welcome:false,progress(){},requested:false,takeKeys:()=>[],context:null})
  let done=false,failed;ready.then(()=>done=true,e=>{failed=e;done=true})
  for(let i=0;!done&&i<400;i++){await quiet();if(i>3)await root.pass(1)}
  if(failed)throw failed
  if(!done)throw Error('whole-game: the page never opened')
  const g=globalThis.galliInside
  g.errors=errors
  return g
}
// The first page load brings in the map's own script, which takes real time. Get that over with,
// so that the first session plays exactly like the hundredth.
await boot();for(let i=0;i<120||!globalThis.galliGuide;i++){await root.pass(16);await quiet()}
export {loud}