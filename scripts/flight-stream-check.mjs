// Check actual tile completion order on the fast eastbound approach.
// Like bake-start, build geometry without a WebGL renderer or a browser.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {Group,PerspectiveCamera,Scene} from 'three'

globalThis.TERRAIN=gzipSync(readFileSync('data/terrain.bin')).toString('base64')
globalThis.__galliBake=true
globalThis.document={
  fonts:{load:()=>Promise.resolve()},
  createElement:()=>({getContext:()=>new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:0}):()=>({addColorStop(){}})})})
}
const {openValley}=await import('../src/valley.js')
const {prepareMap}=await import('../src/open-map.js')
const {cityIndex}=await import('../src/spatial.js')
const {extras}=await import('../src/landmarks/index.js')
const {places}=await import('../src/places/index.js')
const {createCity}=await import('../src/blocks.js')
const {rise}=await import('../src/terrain.js')
const {valley,tables}=prepareMap(new Uint8Array(readFileSync('data/valley.bin')))
const data=openValley(valley)
data.add(extras)
const index=cityIndex(data,places,true,tables)
const material={defines:{STREET:1},uniforms:{},vertexShader:'',fragmentShader:''}
const distant=new Group(),city=createCity(new Scene(),distant,material,data,index,true)
const camera=new PerspectiveCamera(57,16/9,.15,2600)
const x=2654,z=-181,y=rise(x,z)
camera.position.set(x-18,y+112,z+3)
camera.lookAt(x+90,y+78,z-14)
city.update(camera,[x,z],true,550)
const keys=distant.children.map(m=>m.userData.bake?.key).filter(Boolean)
const tile=Math.floor(x/256)+','+Math.floor(z/256)
const ground=keys.indexOf('G:'+tile),houses=keys.indexOf('H:'+tile)
const far=keys.findIndex(k=>{
  const [i,j]=k.slice(2).split(',').map(Number)
  return k.startsWith('G:')&&Math.hypot((i+.5)*256-x,(j+.5)*256-z)>520
})
console.log({ground,houses,far,tiles:keys.length})
assert.ok(ground>=0&&houses>ground&&far>houses,'Distant terrain delayed the houses under the aircraft')
