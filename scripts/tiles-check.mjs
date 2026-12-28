// The city built around a ride, without a browser: node scripts/tiles-check.mjs [out.json]
// Prints a hash of every tile's geometry (compare two versions of the code) and how
// long the pieces of work take that must fit between two pictures.
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {Group,PerspectiveCamera} from 'three'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
// The dressing paints its textures on a canvas; only the geometry matters here.
const pen=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:10}):k==='getImageData'||k==='createImageData'?(a,b,w,h)=>({data:new Uint8ClampedArray((w||a)*(h||b)*4)}):/Gradient|Pattern/.test(k)?()=>({addColorStop(){}}):()=>{},set:()=>true})
globalThis.document??={fonts:{load:async()=>{},add(){},ready:Promise.resolve()},createElement:()=>({getContext:()=>pen,width:1,height:1,style:{}})}
const {createCity}=await import('../src/blocks.js')
const data=valley(),index=cityIndex(data,places)
const material={defines:{STREET:1},uniforms:{},vertexShader:'',fragmentShader:'',clone(){return this}},spots=[[-250,240],[312,604],[1570,3645],[11949,3805],[5228,-1715],[-2712,1423],[4238,3400]]
const make=()=>{
  const scene=new Group(),distant=new Group()
  return {scene,distant,city:createCity(scene,distant,material,data,index)}
}
const camera=new PerspectiveCamera(60,1.6,.1,3000)
const look=(p,h)=>{camera.position.set(p[0],3,p[1]);camera.rotation.set(0,-h,0)}
const hash=createHash('sha1'),seen={}
let vertices=0
for(const p of spots){
  const {scene,distant,city}=make()
  for(const h of [0,1.57,3.14,4.71]){look(p,h);city.update(camera,p,true,700)}
  const one=createHash('sha1')
  for(const g of [scene,distant])for(const {geometry:g3} of g.children){
    for(const a of [g3.attributes.position.data.array,g3.index.array,g3.attributes.siteRise?.array])if(a)one.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
    const b=g3.boundingBox;one.update(JSON.stringify([b.min,b.max]));vertices+=g3.attributes.position.count
  }
  hash.update(seen[p]=one.digest('hex'))
}
// Ride through New Road at 60 km/h and 60 pictures a second, budget as in the game.
const {city}=make(),times=[]
look([-250,240],0);city.update(camera,[-250,240],true,700)
for(let i=0;i<1500;i++){
  const p=[-250+i*.28,240+i*.05];look(p,1.4)
  const t=performance.now();city.update(camera,p,false,700);times.push(performance.now()-t)
}
times.sort((a,b)=>a-b)
const at=q=>+times[Math.floor(q*(times.length-1))].toFixed(2)
const result={hash:hash.digest('hex'),spots:seen,vertices,ms:{median:at(.5),p95:at(.95),p99:at(.99),max:at(1),over6:times.filter(t=>t>6).length,over10:times.filter(t=>t>10).length}}
console.log(result)
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,1))
