// Resolve the same city modules in the Node bakes, the opening worker and the browser.
import {registerHooks} from 'node:module'
import {resolve,relative} from 'node:path'
import {existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {pokhara} from '../../src/city.js'
const modules=new Map([
  ['places/index','places'],['landmarks/index','places'],['places/ktm','places'],
  ['atlas-places','atlas'],['atlas-facts','atlas'],['towns','towns'],
  // Houses, streets and plants of Pokhara. Each of these files wraps the shared one of its name.
  ...['houses','houses-plan','houses-shader','houses-style','streets-mesh','streets-market','streets-shader','streets-sight','land','land-yard','land-garden','land-shader','greenery'].map(n=>[n,n]),['streets-signs','signs']
])
const tables=['houses-map','houses-crossings','shop-map','dressing-map','straits','far-heights','land-grounds','land-map','health-places','junctions-map']
function local(path,browser,from=''){
  const key=relative('src',path).replace(/\.js$/,'')
  if(modules.has(key)){
    const own=resolve('src/pokhara',modules.get(key)+'.js')
    return own===from?undefined:own
  }
  if(!tables.includes(key)||browser&&!['houses-crossings','health-places','junctions-map'].includes(key))return
  const table=resolve(pokhara.tables,key+'.js')
  if(existsSync(table))return table
  // Bootstrap a fresh bake before footprint and lane numbers exist.
  if(!browser)return resolve('src/pokhara/empty.js')
  throw Error('Missing '+table)
}
if(process.env.GALLI_CITY==='pokhara'){
  globalThis.POKHARA=true
  registerHooks({resolve(specifier,context,next){
    const result=next(specifier,context)
    if(!result.url.startsWith('file:'))return result
    if(context.parentURL?.endsWith('/data/pokhara/junctions-map.js'))return result
    const path=local(fileURLToPath(result.url),false,context.parentURL?.startsWith('file:')?fileURLToPath(context.parentURL):'')
    return path?{url:pathToFileURL(path).href,shortCircuit:true}:result
  }})
}
export const cityModules={name:'city',setup(b){
  b.onResolve({filter:/\.js$/},args=>{
    if(args.importer.endsWith('/data/pokhara/junctions-map.js'))return
    const path=local(resolve(args.resolveDir,args.path),true,args.importer)
    if(path)return {path}
  })
}}
