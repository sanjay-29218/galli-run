import { build } from 'esbuild'
import { readFileSync,writeFileSync,statSync,mkdirSync,readdirSync } from 'node:fs'
import { gzipSync,gunzipSync } from 'node:zlib'
import {dirname} from 'node:path'
import {inflateSync} from 'fflate'
import {bakeStart} from './bake-start.mjs'

const read=path=>readFileSync(path,'utf8')
const pack=path=>gzipSync(readFileSync(path),{level:9}).toString('base64')
const font=path=>readFileSync('node_modules/'+path).toString('base64')
const licenses=['three','fflate','rocketbox-threejs','meshoptimizer','@fontsource/barlow-condensed','@fontsource-variable/dm-sans','@fontsource/yatra-one'].map(n=>n+'\n'+read('node_modules/'+n+(n==='meshoptimizer'?'/LICENSE.md':'/LICENSE'))).join('\n\n')
const worker=await build({entryPoints:['src/bank-worker.js'],write:false,format:'iife',bundle:true,minify:true,target:['es2022']})
const bundle=async(entry,define={})=>(await build({entryPoints:[entry],write:false,format:'iife',bundle:true,minify:true,target:['es2022'],define})).outputFiles[0].text
const opening=await bundle('src/open-start.js',{MAP_WORKER:JSON.stringify(await bundle('src/open-worker.js'))})

// Pack all static map/terrain/layout tables into one binary blob so open-start.js
// inflates them once off-thread with native DecompressionStream instead of running
// eight synchronous JS inflateSync/gunzipSync calls during EvaluateScript.
const startTilesBuf=await bakeStart()
const {faces:housesMapBytes}=await import('../src/houses-map.js')
const {packed:shopPacked,base:mapped}=await import('../src/shop-map.js')
const {map:dressingPacked}=await import('../src/dressing-map.js')
const {default:farHeightsPacked}=await import('../src/far-heights.js')
const {grounds:landGroundsPacked}=await import('../src/land-grounds.js')
const {compounds:landMapPacked}=await import('../src/land-map.js')
const {straits:straitsPacked}=await import('../src/straits.js')
const rawInflate=b64=>Buffer.from(inflateSync(Buffer.from(b64,'base64')))
const packItems={
  terrain:readFileSync('data/terrain.bin'),
  ridges:readFileSync('research/skyline.json'),
  housesMap:Buffer.from(housesMapBytes.buffer,housesMapBytes.byteOffset,housesMapBytes.byteLength),
  shopMap:rawInflate(shopPacked),
  dressingMap:rawInflate(dressingPacked),
  farHeights:gunzipSync(Buffer.from(farHeightsPacked,'base64')),
  landGrounds:rawInflate(landGroundsPacked),
  landMap:rawInflate(landMapPacked),
  straits:rawInflate(straitsPacked)
}
const packHead={},packChunks=[]
let packOff=0
for(const [k,buf] of Object.entries(packItems)){
  const pad=(4-(packOff&3))&3
  if(pad){packChunks.push(Buffer.alloc(pad));packOff+=pad}
  packHead[k]=[packOff,buf.length]
  packChunks.push(buf);packOff+=buf.length
}
const packHeadBuf=Buffer.from(JSON.stringify(packHead))
const packHeadPad=(4-((4+packHeadBuf.length)&3))&3
const packSizeBuf=Buffer.alloc(4)
packSizeBuf.writeUInt32LE(packHeadBuf.length,0)
const dataPackBuf=Buffer.concat([packSizeBuf,packHeadBuf,Buffer.alloc(packHeadPad),...packChunks])

// Keep large static data blobs out of main.js so V8 compiles ~half the JS before boot.
const externalBlobs={
  name:'external-blobs',
  setup(b){
    b.onLoad({filter:/assets\/runtime\/carvings\.js$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/assets\/runtime\/foley\.mp3$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/src\/houses-map\.js$/},()=>({contents:`export let faces=null,starts=null;globalThis.__initHousesMap=f=>{faces=f;starts=new Uint32Array(${mapped});for(let i=0,n=0;i<f.length;i++)if(f[i]&128)starts[n++]=i}`,loader:'js'}))
    b.onLoad({filter:/src\/shop-map\.js$/},()=>({contents:`export const base=${mapped},packed=null`,loader:'js'}))
    b.onLoad({filter:/src\/dressing-map\.js$/},()=>({contents:'export const map=null',loader:'js'}))
    b.onLoad({filter:/src\/far-heights\.js$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/src\/land-grounds\.js$/},()=>({contents:'export const grounds=null',loader:'js'}))
    b.onLoad({filter:/src\/land-map\.js$/},()=>({contents:'export const compounds=null',loader:'js'}))
    b.onLoad({filter:/src\/straits\.js$/},()=>({contents:'export const straits=null',loader:'js'}))
  }
}
const js=await build({
  entryPoints:['src/main.js'],loader:{'.mp3':'base64'},write:false,platform:'browser',format:'iife',bundle:true,minify:!process.env.GALLI_PLAIN,
  target:['es2022'],legalComments:'inline',plugins:[externalBlobs],define:{
    SHOP_WORKER:JSON.stringify(await bundle('src/shop-worker.js')),
    SOUND_WORKER:JSON.stringify(worker.outputFiles[0].text),
    LICENSES:JSON.stringify(licenses+'\n\n'+read('assets/LICENSE-ROCKETBOX.md'))
  }
})
const css=read('src/style.css')
  .replace('FONT_DISPLAY', font('@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'))
  .replace('FONT_TEXT',font('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'))
  .replace('FONT_SIGN_LATIN',font('@fontsource/yatra-one/files/yatra-one-latin-400-normal.woff2'))
  .replace('FONT_SIGN_DEVA',font('@fontsource/yatra-one/files/yatra-one-devanagari-400-normal.woff2'))
// Tier 1: only what is needed for the first picture at Kasthamandap.
// Tier 2: everything else sits inert at the end of <body> and is decoded in slices after frame 1.
const payload=(name,base64)=>`<script type="text/plain">${base64}</script><script>galliOpen.read(${JSON.stringify(name)})</script>`
const lazy=(name,base64)=>`<script type="text/plain" id="p-${name}">${base64}</script>`
const files=readdirSync('assets/runtime').filter(n=>/\.(glb|webp)$/.test(n)&&!/^(alder|fig|palm)\./.test(n)).sort()
const tier1Set=new Set(['sky.webp','living.webp','shops.webp','lanes.webp','heritage.webp','materials.webp','ground.webp','facades.webp','relief.webp','hero.glb','male.glb','bag.glb'])
const tier1=[
  payload('city',pack('data/valley.bin')),
  payload('app',gzipSync(js.outputFiles[0].contents,{level:9}).toString('base64')),
  payload('datapack',gzipSync(dataPackBuf,{level:9}).toString('base64')),
  payload('start-tiles',gzipSync(startTilesBuf,{level:9}).toString('base64'))
]
const tier2=[lazy('trees',gzipSync(await bundle('src/open-tree.js'),{level:9}).toString('base64'))]
for(const n of files.sort((a,b)=>a.endsWith('.glb')-b.endsWith('.glb'))){
  const path='assets/runtime/'+n
  const data=n.endsWith('.glb')?pack(path):readFileSync(path).toString('base64')
  if(tier1Set.has(n))tier1.push(payload(n,data))
  else tier2.push(lazy(n,data))
}
const carvingsSrc=read('assets/runtime/carvings.js')
const carvingsJson=carvingsSrc.slice(carvingsSrc.indexOf('{'))
// Tiles are built with these at once, so they must be on the page before the game starts.
tier1.push(lazy('carvings',gzipSync(Buffer.from(carvingsJson),{level:9}).toString('base64')))
tier2.push(lazy('foley',readFileSync('assets/runtime/foley.mp3').toString('base64')))
const sounds=readdirSync('assets/runtime')
if(sounds.includes('voices.mp3')&&sounds.includes('voices.json')){
  for(const file of ['voices.mp3','voices.json'])tier2.push(lazy(file,readFileSync('assets/runtime/'+file).toString('base64')))
}
const html=read('src/index.html')
  .replace('/*STYLE*/',()=>css)
  .replace('/*APP*/',()=>opening.replace(/<\/script/ig,'<\\/script'))
  .replace('</body>',()=>tier1.join('')+'<script>galliOpen.start().catch(galliOpen.fail)</script>'+tier2.join('')+'</body>')
// GALLI_OUT lets several people build at once without sharing one file.
const out=process.env.GALLI_OUT||'dist/Galli-Run.html'
mkdirSync(dirname(out),{recursive:true})
writeFileSync(out,html)
console.log('Standalone',statSync(out).size,'bytes,',gzipSync(html,{level:9}).length,'gzip bytes (js',js.outputFiles[0].contents.length,'bytes, start-tiles',gzipSync(startTilesBuf,{level:9}).length,'gz bytes)')
