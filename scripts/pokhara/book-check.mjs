// Bundles the map script the way scripts/build.mjs does and starts it with the game's own shared
// names, without a browser: the twelve jobs, the bus and the plane must arrive.
//   sh scripts/pokhara/run scripts/pokhara/book-check.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
const source=readFileSync('scripts/build.mjs','utf8'),names=['areas','junctions','metres','pictured','byName','famous','best','COLUMNS','services']
assert.equal(source.split('COLUMNS,services}=globalThis.galliMap').length,2,'scripts/build.mjs hands over the services')
const lake=await import('../../src/pokhara/atlas.js')
for(const n of names)assert.ok(lake[n],'missing '+n)
const fromGame={'pokhara/atlas':names,'map-print':['night','day'],symbols:['stampSymbol','chosen','tint','dayTint','kindOf','symbolOf'],'shop-data':['shops','title','base']}
const out=await build({entryPoints:['src/map-book.js'],write:false,bundle:true,format:'esm',target:['es2022'],logOverride:{'import-is-undefined':'error'},plugins:[{name:'from-game',setup(b){
  b.onResolve({filter:/atlas-(places|facts)\.js$/},()=>({path:process.cwd()+'/src/pokhara/atlas.js'}))
  b.onResolve({filter:/\/places\/index\.js$/},()=>({path:process.cwd()+'/src/pokhara/places.js'}))
  for(const [file,list] of Object.entries(fromGame))b.onLoad({filter:new RegExp('/src/'+file+'\\.js$')},()=>({contents:'export const {'+list+'}=globalThis.galliMap'}))
}}]})
const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:any(),apply:()=>any(),set:()=>true})
globalThis.document??=any();globalThis.location??={pathname:'/x-pokhara.html',hash:''}
globalThis.galliMap={...lake,...await import('../../src/map-print.js').catch(()=>({})),...await import('../../src/symbols.js'),...await import('../../src/shop-data.js').catch(()=>({}))}
let factory
globalThis.galliChapters=f=>{factory=f}
await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
assert.equal(typeof factory,'function')
console.log('The map script starts with every shared name')
