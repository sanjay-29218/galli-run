import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {city as region,lake} from './city.mjs'
import {fieldPacks} from './field-pack.mjs'
import { build as bundleJS } from 'esbuild'
import {cityModules} from './pokhara/register.mjs'
const build=options=>bundleJS(lake?{...options,plugins:[...(options.plugins??[]),cityModules],
  define:{...options.define,'globalThis.POKHARA':'true'}}:{...options,plugins:[...(options.plugins??[]),defaultSources]})
// Two outputs from the same packs: one HTML file with everything inside, which opens from disk,
// and the online folder (site/), a small page with each pack in a file of its own.
import { existsSync,readFileSync,writeFileSync,statSync,mkdirSync,readdirSync,rmSync } from 'node:fs'
import { gzipSync,gunzipSync } from 'node:zlib'
import {createHash} from 'node:crypto'
import {dirname} from 'node:path'
import {gz,squeezeMap,squeezeTiles,squeezeCabins,squeezeCarvings} from './squeeze.mjs'
import {inflateSync} from 'fflate'
import {bakeStart} from './bake-start.mjs'
import {scenes} from '../src/lobby-views.js'

const read=path=>readFileSync(path,'utf8')
// Even unreachable branches affect esbuild's symbol frequencies. Strip
// marked city additions before bundling to preserve the original page bytes.
const source=path=>{
  if(lake)return read(path)
  const plain=read(path).replace(/\/\*city\*\/[^]*?\/\*end\*\//g,'')
  return plain
}
const defaultSources={name:'default-city',setup(b){
  b.onLoad({filter:/\/src\/.*\.js$/},({path})=>path.includes('node_modules')?null:{contents:source(path),loader:'js'})
}}
const font=path=>readFileSync('node_modules/'+path).toString('base64')
const licenses=['three','fflate','rocketbox-threejs','meshoptimizer','@fontsource/barlow-condensed','@fontsource-variable/dm-sans','@fontsource/yatra-one'].map(n=>n+'\n'+read('node_modules/'+n+(n==='meshoptimizer'?'/LICENSE.md':'/LICENSE'))).join('\n\n')
const worker=await build({entryPoints:['src/bank-worker.js'],write:false,format:'iife',bundle:true,minify:true,target:['es2022']})
const bundle=async(entry,define={})=>(await build({entryPoints:[entry],write:false,format:'iife',bundle:true,minify:true,target:['es2022'],define})).outputFiles[0].text
const workers={MAP_WORKER:JSON.stringify(await bundle('src/open-worker.js')),SHUFFLE_WORKER:JSON.stringify(await bundle('src/open-shuffle.js'))}
const openingWith=site=>bundle('src/open-start.js',{...workers,SITE:JSON.stringify(site)}).then(code=>code.replace(/<\/script/ig,'<\\/script'))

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
const {plots:plotsPacked}=await import('../src/plots-map.js')
const {straits:straitsPacked}=await import('../src/straits.js')
const rawInflate=b64=>Buffer.from(inflateSync(Buffer.from(b64,'base64')))
const packItems={
  ...(lake?{cover:gunzipSync(readFileSync(region.packs+'/cover.bin.gz'))}:{}),
  terrain:readFileSync(region.packs+'/terrain.bin'),
  relief:gunzipSync(readFileSync('assets/range/'+region.id+'-early.bin.gz')),
  housesMap:Buffer.from(housesMapBytes.buffer,housesMapBytes.byteOffset,housesMapBytes.byteLength),
  shopMap:rawInflate(shopPacked),
  dressingMap:rawInflate(dressingPacked),
  farHeights:gunzipSync(Buffer.from(farHeightsPacked,'base64')),
  landGrounds:rawInflate(landGroundsPacked),
  landMap:rawInflate(landMapPacked),
  ...(lake?{}:{plotsMap:rawInflate(plotsPacked)}),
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
    // Filled by the cabin pack. Until then use the same plain controls as Auto.
    b.onLoad({filter:/src\/handling\.js$/},()=>({contents:'export const handling={}',loader:'js'}))
    b.onLoad({filter:/src\/characters\/cuts\.js$/},()=>({contents:'export let tailorHair;globalThis.galliCuts=f=>{tailorHair=f}',loader:'js'}))
    b.onLoad({filter:/src\/places\/civic-art\.js$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/assets\/runtime\/carvings\.js$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/assets\/runtime\/foley\.mp3$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/src\/houses-map\.js$/},()=>({contents:`export let faces=null,starts=null;globalThis.__initHousesMap=f=>{faces=f;starts=new Uint32Array(${mapped});for(let i=0,n=0;i<f.length;i++)if(f[i]&128)starts[n++]=i}`,loader:'js'}))
    b.onLoad({filter:/src\/shop-map\.js$/},()=>({contents:`export const base=${mapped},packed=null`,loader:'js'}))
    b.onLoad({filter:/src\/dressing-map\.js$/},()=>({contents:'export const map=null',loader:'js'}))
    b.onLoad({filter:/src\/far-heights\.js$/},()=>({contents:'export default null',loader:'js'}))
    b.onLoad({filter:/src\/land-grounds\.js$/},()=>({contents:'export const grounds=null',loader:'js'}))
    b.onLoad({filter:/src\/land-map\.js$/},()=>({contents:'export const compounds=null',loader:'js'}))
    b.onLoad({filter:/src\/plots-map\.js$/},()=>({contents:'export const plots=null',loader:'js'}))
    b.onLoad({filter:/src\/straits\.js$/},()=>({contents:'export const straits=null',loader:'js'}))
    // Comments inside shader text are text to esbuild: leave whole comment lines out.
    b.onLoad({filter:/[\\/]src[\\/].*\.js$/},({path})=>path.includes('node_modules')?null:({contents:source(path).replace(/^[ \t]*\/\/(?!!).*$/gm,''),loader:'js'}))
  }
}
const js=await build({
  entryPoints:['src/main.js'],loader:{'.mp3':'base64'},write:false,platform:'browser',format:'iife',bundle:true,minify:!process.env.GALLI_PLAIN,
  target:['es2022'],legalComments:'inline',plugins:[externalBlobs],define:{
    SHOP_WORKER:JSON.stringify(await bundle('src/shop-worker.js')),
    RANGE_WORKER:JSON.stringify(await bundle('src/range/worker.js')),
    SOUND_WORKER:JSON.stringify(worker.outputFiles[0].text),
    LICENSES:JSON.stringify(licenses+'\n\n'+read('assets/LICENSE-ROCKETBOX.md'))
  }
})
// The symbols the page itself shows, under the names it has always used for them.
const {sheet}=await import('../src/symbols.js')
const symbols=sheet({pin:'marker',map:'map',view:'view',cam:'view',reset:'reset',pause:'pause',stats:'stats',help:'help',gear:'gear',live:'live',
  close:'close',box:'delivery',check:'check','horn-i':'horn',noise:'noise',quiet:'quiet',arrow:'arrow',
  's-temple':'temple','s-palace':'palace','s-market':'market','s-viewpoint':'viewpoint','s-delivery':'delivery','s-heli':'heli','s-football':'football','s-friend':'friend',...(lake?{'s-hospital':'hospital'}:{})})
const css=(read('src/style.css')+read('src/hud.css')+read('src/lobby.css')+read('src/characters/panel.css'))
  .replace('FONT_DISPLAY', font('@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'))
  .replace('FONT_TEXT',font('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'))
  .replace('FONT_SIGN_LATIN',font('@fontsource/yatra-one/files/yatra-one-latin-400-normal.woff2'))
  .replace('FONT_SIGN_DEVA',font('@fontsource/yatra-one/files/yatra-one-devanagari-400-normal.woff2'))
// Tier 1: only what is needed for the first picture at Kasthamandap.
// Tier 2: everything else, taken after the first picture (src/packs.js, src/parts.js).
const digest=b=>createHash('sha256').update(b).digest('hex').slice(0,12)
// A pack's name online follows its packed bytes: the page checks their exact size, caches keep a name for
// a year, and another computer packs the same data a little differently.
const payload=(name,raw,packed=raw)=>({name,hash:digest(packed),data:packed})
// A smaller deflate hash table packs the interleaved start meshes more tightly.
// Keep the single-city release byte-compatible with the live downloader.
const zipped=(name,raw)=>payload(name,Buffer.from(raw),name==='start-tiles'?gzipSync(raw,{level:9,memLevel:6}):gz(Buffer.from(raw)))
const files=readdirSync('assets/runtime').filter(n=>/\.(glb|webp)$/.test(n)&&!/^(alder|fig|palm|heroDenim)\./.test(n)).sort()
const tier1Set=new Set(['sky.webp','living.webp','shops.webp','lanes.webp','heritage.webp','materials.webp','ground.webp','facades.webp','relief.webp','male.glb','bag.glb'])
const tier1=[
  zipped('app',js.outputFiles[0].contents),
  zipped('city',squeezeMap(readFileSync(region.packs+'/valley.bin'))),
  zipped('datapack',dataPackBuf),
  zipped('start-tiles',squeezeTiles(startTilesBuf))
]
const tier2=[zipped('trees',await bundle('src/open-tree.js'))]
const swimming=await build({entryPoints:['src/swim-view.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('swimming',swimming.outputFiles[0].contents))
// The players' hair, wanted with the first of their models (src/assets.js).
const haircuts=await build({entryPoints:['src/characters/cuts.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('haircuts',haircuts.outputFiles[0].contents))
const garden=await build({entryPoints:['src/land-garden.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('garden',garden.outputFiles[0].contents))
if(!lake){
const courtyards=await build({entryPoints:['src/places/ktm-courts.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('courtyards',courtyards.outputFiles[0].contents))
}
const bazaar=await build({entryPoints:['src/lanes-goods.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('bazaar',bazaar.outputFiles[0].contents))
if(!lake){
const insides=await build({entryPoints:['src/insides/pack.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('insides',insides.outputFiles[0].contents))
}
const interiors=await build({entryPoints:['src/interiors/index.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('interiors',interiors.outputFiles[0].contents))
// The games in the city (src/games), fetched when somebody comes near one.
if(!lake){
const games=await build({entryPoints:['src/games/index.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('games',games.outputFiles[0].contents))
// Festivals and the small events of the street (src/events/index.js).
const events=await build({entryPoints:['src/events/index.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('events',events.outputFiles[0].contents))
}
const talk=await build({entryPoints:['src/talk/game.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('talk',talk.outputFiles[0].contents))
const civic=await build({entryPoints:['src/places/civic-art.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('civic',civic.outputFiles[0].contents))
if(!lake){
const story=await build({entryPoints:['src/story/index.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('story',story.outputFiles[0].contents))
console.log('Story',story.outputFiles[0].contents.length,'bytes, after Play')
}
const feedback=await build({entryPoints:['src/feedback.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('feedback',feedback.outputFiles[0].contents))
if(lake){const hills=await build({entryPoints:['src/pokhara/hills/draw.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']});tier2.push(zipped('hills',hills.outputFiles[0].contents))}
/*city*/if(lake)tier2.push(zipped('lake-life',await (await import('./pokhara/life/pack.mjs')).pack(build)))
// The radio's studio, its songs and texts: a worker of its own (src/radio).
tier2.push(zipped('radio',await bundle('src/radio/worker.js')))
const cabin=await build({stdin:{contents:"export {aircraftKit} from './src/aircraft.js';export {cockpits} from './src/cockpit.js';export {handling} from './src/handling.js';export {fleetView,bikeLamps} from './src/fleet-view.js';export {bikeShed} from './src/bikes-pro.js';export {cityLights} from './src/city-lights.js';export {damage} from './src/damage/index.js'",resolveDir:process.cwd()},
  write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
const {bakeCockpit}=await import('../src/cockpit.js')
tier2.push(zipped('cabin',cabin.outputFiles[0].contents),
  zipped('instruments',squeezeCabins(bakeCockpit(await import('three')))),
  // The driver's places (scripts/cabins.mjs).
  zipped('cars-cabins',squeezeCabins(readFileSync('assets/runtime/cars-cabins.bin'))))
// The big map's list, cards and names (src/map-book.js). What it shares with the game it takes
// from the game (`shared` in src/atlas.js), so nothing is packed twice.
const fromGame={'atlas-places':['areas','junctions','metres'],'atlas-facts':['pictured','byName','famous','best','COLUMNS'],'map-print':['night','day'],
  symbols:['stampSymbol','chosen','tint','dayTint','kindOf','symbolOf'],'shop-data':['shops','title','base'],
  ...(lake?{'pokhara/atlas':['areas','junctions','metres','pictured','byName','famous','best','COLUMNS','services']}:{})}
const book=await build({entryPoints:['src/map-book.js'],logOverride:{'import-is-undefined':'error'},write:false,bundle:true,format:'esm',minify:true,target:['es2022'],plugins:[{name:'from-game',setup(b){
/*city*/  if(lake)b.onLoad({filter:/src\/pokhara\/atlas\.js$/},()=>({contents:'export const {areas,junctions,metres,pictured,byName,famous,best,COLUMNS,services}=globalThis.galliMap'}))
/*end*/  for(const [file,names] of Object.entries(fromGame))b.onLoad({filter:new RegExp('/src/'+file+'\\.js$')},()=>({contents:'export const {'+names+'}=globalThis.galliMap'}))
}}]})
// Shops, homes and own vehicles (src/economy).
const economy=await build({entryPoints:['src/economy/index.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022']})
tier2.push(zipped('economy',economy.outputFiles[0].contents))
console.log('Economy',tier2.at(-1).data.length,'bytes, after Play')
console.log('Map book',book.outputFiles[0].contents.length,'bytes, after Play')
files.push('heroHoodHD.glb')
for(const n of files.sort((a,b)=>a.endsWith('.glb')-b.endsWith('.glb'))){
  const path=(n.startsWith('hero')?'assets/heroes/':'assets/runtime/')+n
  ;(tier1Set.has(n)?tier1:tier2).push((n.endsWith('.glb')?zipped:payload)(n,readFileSync(path)))
}
// Both pages use the same small city cards. Keep the full place pictures
// behind the opening data in streamed files.
const capital=await sharp('assets/lobby/card-boudha.webp').resize(320).webp({quality:72,effort:6}).toBuffer()
const picture=name=>{
  if(name==='city-pokhara'||lake&&/^(scene|card)-/.test(name))return readFileSync('assets/lobby-pokhara/'+name.replace(/-small$/,'')+'.webp')
  if(name==='city-kathmandu')return capital
  return readFileSync(`assets/lobby/${name}.${name.startsWith('scene-')?'avif':'webp'}`)
}
const lobbyPack=name=>payload('lobby-'+name,picture(name))
const cards=readdirSync('assets/lobby').filter(n=>n!=='face-heroDenim.webp'&&/^(card|face)-.*\.webp$/.test(n)&&!(lake&&n.startsWith('card-'))).map(n=>n.slice(0,-5))
if(lake)cards.push(...readdirSync('assets/lobby-pokhara').filter(n=>n.startsWith('card-')).map(n=>n.slice(0,-5)))
cards.push('city-kathmandu','city-pokhara','cuts')
tier2.unshift(...cards.map(lobbyPack))
// First of all that follows the opening: the map may be the next thing one asks for.
tier2.unshift(zipped('map-book',book.outputFiles[0].contents))
const carvingsSrc=read('assets/runtime/carvings.js')
const carvingsJson=carvingsSrc.slice(carvingsSrc.indexOf('{'))
// Street blocks need the lions and masks immediately. The bazaar uses the smallest
// king. Keep every skyline mesh as a fallback, and fetch close-ups with the places.
const streetFigures={},placeFigures={}
for(const [name,levels] of Object.entries(JSON.parse(carvingsJson))){
  if(['singha','singhini','mask'].includes(name))streetFigures[name]=levels
  else{
    streetFigures[name]=[,,levels[2]]
    placeFigures[name]=levels.slice(0,2)
  }
}
tier1.push(zipped('carvings',squeezeCarvings(streetFigures)))
tier2.push(zipped('place-carvings',squeezeCarvings(placeFigures)))
// The finer relief of the mountains (scripts/mountains.py, scripts/mountains.mjs).
tier2.push((b=>payload('mountains-fine',b))(readFileSync('assets/range/'+region.id+'-fine.bin.gz')))
tier2.push(payload('foley',readFileSync('assets/runtime/foley.mp3')))
const sounds=readdirSync('assets/runtime')
if(sounds.includes('field')){
  for(const [name,data] of fieldPacks())tier2.push(payload(name,data))
  tier2.push(payload('field-credits',Buffer.from(read('assets/CREDITS.md').split('## Field recordings for the city')[1].split('\n## ')[0])))
}
if(sounds.includes('voices.mp3')&&sounds.includes('voices.json')){
  for(const file of ['voices.mp3','voices.json'])tier2.push(payload(file,readFileSync('assets/runtime/'+file)))
}
// In the streamed single file one small mountain view precedes the game. The
// remaining photographs never sit between the city and its pedestrians.
const [early,...later]=scenes.slice(1).map(s=>lobbyPack('scene-'+s.id+'-small'))
tier2.push(early,...later)
const first=picture('scene-first')
// The icon travels inside the page: no second request, and nothing asks for /favicon.ico.
const icon='<link rel="icon" href="data:image/svg+xml,'+read('src/icon.svg').trim().replaceAll('"',"'").replaceAll('#','%23')+'">'
const page=(code,body)=>(lake?read('src/index.html').replaceAll('Kathmandu','Pokhara').replaceAll('KATHMANDU','POKHARA')
  .replaceAll('Basantapur','Lakeside').replace(/<tr><th>Games<.*?<\/tr>/,'').replaceAll('काठमाडौँ','पोखरा')
  .replaceAll('Indra Chowk','Prithvi Chowk').replaceAll('Asan','Mahendra Pul')
  .replace('स्वयम्भू',scenes[0].ne).replace('Swayambhu in the afternoon',scenes[0].en)
  .replace('object-position:49% 50%','object-position:'+scenes[0].focus):read('src/index.html'))
  .replace('__FIRST__',()=>'data:image/'+(lake?'webp':'avif')+';base64,'+first.toString('base64'))
  .replace('<!--ICON-->',()=>icon)
  .replace('/*STYLE*/',()=>css)
  .replace('<!--SYMBOLS-->',()=>symbols)
  .replace('/*APP*/',()=>code)
  .replace('</body>',()=>body+'</body>')
// Base64 characters of tier 1, so the loading lamps can tell how much of it has arrived.
const inside=p=>p.data.toString('base64'),total=tier1.reduce((n,p)=>n+Math.ceil(p.data.length/3)*4,0)
const tag=p=>`<script type="text/plain" id="p-${p.name}">${inside(p)}</script>`
const front=tier2.filter(p=>/^lobby-city-/.test(p.name))
const html=page(await openingWith([...tier1,...tier2].map(p=>p.name)),tag(early)+front.map(tag).join('')+`<script>galliOpen.total=${total}</script>`+
  tier1.map(p=>`<script type="text/plain">${inside(p)}</script><script>galliOpen.read(${JSON.stringify(p.name)})</script>`).join('')+
  '<script>galliOpen.start().catch(galliOpen.fail)</script>'+
  tier2.filter(p=>p!==early&&!front.includes(p)).map(tag).join(''))
const size=list=>list.reduce((n,p)=>n+p.data.length,0)
console.log('Before Play',size(tier1),'bytes, after it',size(tier2))
console.log('Including embedded photos before Play',size(tier1)+first.length+early.data.length+size(front),'bytes standalone,',size(tier1)+first.length,'online')
if(process.env.GALLI_SIZES)for(const [tier,list] of [[1,tier1],[2,tier2]])
  for(const p of [...list].sort((a,b)=>b.data.length-a.data.length))console.log(tier,p.name,p.data.length)
// GALLI_OUT lets several people build at once without sharing one file.
const out=process.env.GALLI_OUT||'dist/Galli-Run.html'
mkdirSync(dirname(out),{recursive:true})
writeFileSync(out,html)
console.log('Standalone',statSync(out).size,'bytes (js',js.outputFiles[0].contents.length,'bytes)')
// The folder is made with the ordinary build, or on request: GALLI_SITE=1 (beside GALLI_OUT).
if(!process.env.GALLI_OUT||process.env.GALLI_SITE){
  const folder=dirname(out)+'/site'
  // Pokhara's page lies beside Kathmandu's and shares the folder: build it second.
  if(!lake)rmSync(folder+'/packs',{recursive:true,force:true})
  mkdirSync(folder+'/packs',{recursive:true})
  const list={}
  // The single file carries the light photographs only; online, large windows get the sharp ones.
  const online=[...tier2,...scenes.slice(1).map(s=>lobbyPack('scene-'+s.id))]
  for(const p of [...tier1,...online]){
    list[p.name]=[p.name.replace(/\.\w+$/,'')+'.'+p.hash+'.bin',p.data.length]
    writeFileSync(folder+'/packs/'+list[p.name][0],p.data)
  }
  // Empty marks where the single file has its packs, for code that asks whether there is one.
  const marks=online.map(p=>`<template id="p-${p.name}"></template>`).join('')
  const index=page(await openingWith({first:tier1.map(p=>p.name),list}),'').replace('<script>',()=>marks+'<script>')
  writeFileSync(folder+(lake?'/pokhara.html':'/index.html'),index)
  // Without this page Cloudflare answers for a missing pack or city with 200 and the title page,
  // and an open older game never learns that a new version has replaced its packs.
  writeFileSync(folder+'/404.html','<!doctype html><html lang="en"><meta charset="utf-8">'+icon+'<title>Galli Run</title><p>This page is not here. <a href="/">Play Galli Run</a></p></html>\n')
  console.log('Site',Buffer.byteLength(index),'bytes of page,',tier1.length+online.length,'packs,',size([...tier1,...online]),'bytes')
}

// Build each page in a fresh process. The Node loader and the start-tile bake must
// agree with esbuild about the map, and the two manifests share a single packs/.
if(!process.env.GALLI_CITY)execFileSync(process.execPath,['--import','./scripts/pokhara/register.mjs','scripts/build.mjs'],{
  stdio:'inherit',env:{...process.env,GALLI_CITY:'pokhara',GALLI_SITE:process.env.GALLI_OUT?process.env.GALLI_SITE:'1',
    GALLI_OUT:out.replace(/(?:-kathmandu)?\.html$/,'-pokhara.html')}
})
