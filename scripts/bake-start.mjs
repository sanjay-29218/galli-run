import {city as region,lake} from './city.mjs'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

// Bake the Kasthamandap start-square 64 m blocks and 256 m wide tiles using
// the exact runtime meshing code so frame 1 uploads ready-made GPU buffers.
export async function bakeStart(origin){
  globalThis.TERRAIN=gzipSync(readFileSync(region.packs+'/terrain.bin')).toString('base64')
  globalThis.__galliBake=true
  globalThis.document={
    fonts:{load:()=>Promise.resolve()},
    createElement:()=>({getContext:()=>new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:0}):()=>({addColorStop(){}})}),width:0,height:0})
  }
  const {PerspectiveCamera,Scene,Group}=await import('three')
  const {openValley}=await import('../src/valley.js')
  const {prepareMap}=await import('../src/open-map.js')
  const {cityIndex}=await import('../src/spatial.js')
  const {extras}=await import('../src/landmarks/index.js')
  const {places}=await import('../src/places/index.js')
  const {createCity}=await import('../src/blocks.js')
  const {rise}=await import('../src/terrain.js')

  const {valley,tables}=prepareMap(new Uint8Array(readFileSync(region.packs+'/valley.bin')))
  const data=openValley(valley)
  data.add(extras)
  const index=cityIndex(data,places,true,tables)
  const start=origin??data.nodes[data.stops[0]]
  const [x,z]=start,h=rise(x,z),dx=Math.sin(-1.07),dz=-Math.cos(-1.07)

  const seen=new Map()
  const capture=(small,aspect,fov)=>{
    const scene=new Scene(),distant=new Group()
    const mat={defines:{STREET:1},uniforms:{},vertexShader:'',fragmentShader:''}
    const crops={defines:{STREET:1,CROPS:1},uniforms:{},vertexShader:'',fragmentShader:''}
    const city=createCity(scene,distant,mat,data,index,small,crops)
    const cam=new PerspectiveCamera(fov,aspect,.15,2600)
    cam.position.set(x-4.7*dx,h+2.45,z-4.7*dz)
    cam.lookAt(x+5*dx,h+1.12,z+5*dz)
    cam.updateMatrixWorld()
    city.update(cam,start,true,80,1e9)
    for(const root of [scene,distant])for(const m of root.children){
      const b=m.userData?.bake
      if(b&&!seen.has(b.key))seen.set(b.key,m)
    }
  }
  // Desktop street start view, then phone view (adds any lod=0 phone variants).
  capture(false,1440/900,57)
  capture(true,390/844,66)
  delete globalThis.__galliBake

  const entries=[],chunks=[]
  let offset=0
  const pushBuf=view=>{
    const pad=(4-(offset&3))&3
    if(pad){chunks.push(Buffer.alloc(pad));offset+=pad}
    const off=offset
    const buf=Buffer.from(view.buffer,view.byteOffset,view.byteLength)
    chunks.push(buf);offset+=buf.length
    return off
  }
  for(const [key,m] of seen){
    const b=m.userData.bake,g=m.geometry
    const arr=g.attributes.position.data.array,n=arr.length/10
    const idx=g.index.array,sr=g.attributes.siteRise?.array
    const pos=new Float32Array(n*3),shade=new Uint8Array(n*3),tile=new Uint8Array(n)
    const uv=new Float32Array(n*2),bend=new Float32Array(n)
    let lanterns=false
    for(let i=0;i<n;i++){
      const k=i*10
      pos[i*3]=arr[k];pos[i*3+1]=arr[k+1];pos[i*3+2]=arr[k+2]
      shade[i*3]=Math.round(arr[k+3]*255);shade[i*3+1]=Math.round(arr[k+4]*255);shade[i*3+2]=Math.round(arr[k+5]*255)
      tile[i]=arr[k+6]
      // Spare byte 255 denotes the fractional lantern variant on Lakeside.
      if(lake&&arr[k+6]===Math.fround(89.1)){tile[i]=255;lanterns=true}
      else if(tile[i]!==arr[k+6]||lake&&tile[i]===255)throw Error('Texture id '+arr[k+6]+' does not fit a byte')
      uv[i*2]=arr[k+7];uv[i*2+1]=arr[k+8]
      bend[i]=arr[k+9]
    }
    const posOff=pushBuf(pos),shadeOff=pushBuf(shade),tileOff=pushBuf(tile)
    const uvOff=pushBuf(uv),bendOff=pushBuf(bend)
    const srOff=sr?pushBuf(sr):-1
    const idxOff=pushBuf(idx)
    const walls=b.walls?.length?new Float32Array(b.walls):null
    const wallsOff=walls?pushBuf(walls):-1
    const bb=g.boundingBox
    const entry={
      key,cutout:b.cutout,n,ic:idx.length,u32:idx instanceof Uint32Array,
      box:[bb.min.x,bb.min.y,bb.min.z,bb.max.x,bb.max.y,bb.max.z],
      posOff,shadeOff,tileOff,uvOff,bendOff,srOff,idxOff,
      wallsOff,wallsLen:walls?.length??0
    }
    // Centimetres will do for what is in the way.
    for(const key of ['solids','wires'])if(b[key]?.length)entry[key]=b[key].map(a=>a.map(n=>+n.toFixed(2)))
    if(b.solidCount!=null)entry.solidCount=b.solidCount
    if(b.parts)entry.parts=b.parts.map(p=>({
      bit:p.bit,start:p.start,end:p.end,
      min:[p.bounds.min.x,p.bounds.min.y,p.bounds.min.z],
      max:[p.bounds.max.x,p.bounds.max.y,p.bounds.max.z]
    }))
    if(lanterns)entry.lanterns=true
    entries.push(entry)
  }
  const head=Buffer.from(JSON.stringify(entries))
  const headPad=(4-((4+head.length)&3))&3
  const sizeBuf=Buffer.alloc(4)
  sizeBuf.writeUInt32LE(head.length,0)
  return Buffer.concat([sizeBuf,head,Buffer.alloc(headPad),...chunks])
}
