import {Q} from './quality.js'
import * as T from 'three'
import {base,shops,title} from './shop-data.js'
import {frontage,stupaInfo,stupaShops,overPassage} from './shop-bays.js'
import {houses} from './places/boudhanath.js'
import {ringPoints} from './batch.js'
import {plan} from './houses-plan.js'
import {receiveCityShadows} from './sunlight.js'

houses.forEach(({id},i)=>{
  const tenants=shops.get(base+i)
  if(tenants)stupaShops.set(id,tenants.map(r=>({...r,name:title(r)})))
})
import {W,H,paint} from './shop-art.js'
function boards(data,n){
  const h=houses[n-base],b=!h&&data.building(n),poly=h?h.ground:ringPoints(b[0])
  const info=h?stupaInfo(h):plan(b,poly)
  return shops.get(n).map(r=>({...r,name:title(r),...frontage(poly,r.i,info,!!h).bay(r.j,r.high)}))
}
export function shopFile(data){
  const rows=[]
  for(const n of shops.keys())for(const {name,x,z,k,high} of boards(data,n))
    rows.push({name,x:+x.toFixed(2),z:+z.toFixed(2),trade:k,upper:high})
  return rows
}
// Boards of the ground floor whose name answers to `test`, for the workshops (src/damage).
// A generator, because there are 20,000: it stops after every few buildings.
export function* namedShops(data,test,rows){
  let n0=0
  for(const [n,list] of shops){
    if(list.some(r=>!r.high&&test.test(title(r))))
      for(const {name,x,z,high} of boards(data,n))if(!high&&test.test(name))rows.push({name,x,z})
    if(++n0%16===0)yield
  }
}
let nearby=[]
export function atShop([x,z]){
  let best=3,match
  for(const p of nearby){
    const dx=x-p.x,dz=z-p.z,d=dx*p.nx+dz*p.nz
    if(d>-.2&&d<best&&Math.abs(dx*p.nz-dz*p.nx)<p.width*.5){
      match=p.name;best=d+(p.high?.1:0)
    }
  }
  return match?.replace('|',' · ')
}

// One layer per sign. Three uploads only the dirty layers, so a new storefront
// never forces a full atlas transfer. Slot numbers stay fixed until eviction.
export function shopSigns(scene,data,lit,small,index){
  const limit=small?32:64,reach=small?32:48
  const hung=n=>{
    const arch=n<base&&index?.opening(data.building(n)),all=boards(data,n)
    return arch?all.filter(p=>!overPassage(p,arch)):all
  }
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d',{willReadFrequently:true})
  const tex=new T.DataArrayTexture(new Uint8Array(W*H*4*limit),W,H,limit)
  tex.colorSpace=T.SRGBColorSpace;tex.magFilter=tex.minFilter=T.LinearFilter
  const mat=receiveCityShadows(new T.MeshPhongMaterial(),lit),compile=mat.onBeforeCompile
  const hour={value:12}
  mat.customProgramCacheKey=()=>'shop-flex'
  mat.onBeforeCompile=shader=>{
    compile(shader)
    shader.uniforms.flex={value:tex};shader.uniforms.shopHour=hour
    shader.vertexShader='attribute vec4 panel; varying vec4 signUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsignUv=panel;')
    shader.fragmentShader='uniform highp sampler2DArray flex;uniform float shopHour;varying vec4 signUv;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','diffuseColor.rgb=texture(flex,signUv.xyz).rgb;')
      .replace('#include <emissivemap_fragment>',`
        float openNow=signUv.w>=24.||shopHour>=6.&&shopHour<signUv.w?1.:.09;
        totalEmissiveRadiance=evening.x*diffuseColor.rgb*openNow*1.5;
        // Tubes in the lettering of some boards in Thamel.
        float tube=fract(signUv.z*.618);
        if(tube<.34&&openNow>.5&&length(actualWorld.xz-vec2(215.,-860.))<330.){
          float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1));
          vec3 gas=tube<.1?vec3(1.,.12,.42):tube<.19?vec3(.15,.75,1.):tube<.27?vec3(1.,.3,.08):vec3(.35,1.,.45);
          totalEmissiveRadiance=evening.x*gas*(.05+3.4*smoothstep(.55,.85,lum));
        }`)
  }
  const geo=new T.BufferGeometry(),indices=[]
  function attribute(key,n){
    const a=new T.BufferAttribute(new Float32Array(limit*4*n),n)
    geo.setAttribute(key,a);return a
  }
  const xyz=attribute('position',3),normal=attribute('normal',3),panel=attribute('panel',4)
  for(let i=0;i<limit*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3)
  geo.setIndex(indices)
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;scene.add(mesh)
  const slots=new Map(),free=Array.from({length:limit},(_,i)=>i)
  function install(p,pixels){
    const slot=free.pop()
    slots.set(p.start,slot)
    tex.image.data.set(pixels,slot*W*H*4)
    tex.addLayerUpdate(slot);tex.needsUpdate=true
    const close=[21,22,24,18,23.5,21,24,18,17,21,20,21,24][p.k]
    for(let i=0;i<4;i++){
      const v=4*slot+i,right=i===1||i===2,u=p.width*(right?.5:-.5)
      xyz.setXYZ(v,p.x+p.nz*u,p.y+p.height*(i<2?-.5:.5),p.z-p.nx*u)
      normal.setXYZ(v,p.nx,0,p.nz)
      panel.setXYZW(v,+right,+(i<2),slot,close)
    }
    normal.needsUpdate=panel.needsUpdate=xyz.needsUpdate=true
  }
  let lastX=Infinity,lastZ=Infinity,next=0,cache=new Map(),ready=false
  // A bounded queue keeps fast travel from leaving a backlog of old streets.
  let worker
  const pending=new Set(),finished=[]
  function fallback(){
    worker?.terminate();worker=null;pending.clear();finished.length=0;next=0
    Promise.allSettled([document.fonts.load('44px Yatra','चिया'),document.fonts.load('800 44px Barlow')]).then(()=>ready=true)
  }
  try{
    if(!globalThis.OffscreenCanvas)throw Error()
    const fonts=[]
    for(const sheet of document.styleSheets)for(const rule of sheet.cssRules){
      if(rule.type!==CSSRule.FONT_FACE_RULE)continue
      const family=rule.style.fontFamily
      if(family==='Barlow'||family==='Yatra'&&/U\+0?900/i.test(rule.style.getPropertyValue('unicode-range')))
        fonts.push([family,rule.style.getPropertyValue('src')])
    }
    if(fonts.length!==2)throw Error()
    const url=URL.createObjectURL(new Blob([SHOP_WORKER],{type:'text/javascript'}))
    try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
    worker.onerror=fallback
    worker.onmessage=({data})=>{
      if(!data)fallback()
      else if(data===true)ready=true
      else finished.push(data)
    }
    worker.postMessage({fonts})
  }catch{fallback()}
  return ([x,z],time)=>{
    hour.value=time
    if(!ready)return
    if((x-lastX)**2+(z-lastZ)**2>16){
      lastX=x;lastZ=z
      const keep=new Map(),list=[],range=reach*Q.signs
      function add(n){
        if(!shops.has(n))return
        const set=cache.get(n)??hung(n)
        keep.set(n,set)
        for(const p of set){
          p.dist=(p.x-x)**2+(p.z-z)**2
          if(p.dist<range*range)list.push(p)
        }
      }
      for(let i=Math.floor(x/64)-1;i<=Math.floor(x/64)+1;i++)
        for(let j=Math.floor(z/64)-1;j<=Math.floor(z/64)+1;j++)
          for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++)add(n)
      if(Math.abs(x-5225)<160&&Math.abs(z+1715)<160)for(let i=0;i<houses.length;i++)add(base+i)
      cache=keep
      nearby=list.sort((a,b)=>a.dist-b.dist).slice(0,limit);next=0
      const wanted=new Set(nearby.map(p=>p.start))
      for(const [id,slot] of slots)if(!wanted.has(id)){
        slots.delete(id);free.push(slot)
        xyz.array.fill(0,slot*12,slot*12+12);xyz.needsUpdate=true
      }
    }
    const start=performance.now()
    for(let i=0;i<2&&finished.length;i++){
      const {p,pixels}=finished.shift()
      pending.delete(p.start)
      if(nearby.some(q=>q.start===p.start))install(p,pixels)
    }
    for(let count=0;next<nearby.length&&pending.size<6&&count<2&&performance.now()-start<1.05;){
      const p=nearby[next++]
      if(slots.has(p.start)||pending.has(p.start))continue
      if(worker){pending.add(p.start);worker.postMessage({p})}
      else{paint(c,p);install(p,c.getImageData(0,0,W,H).data)}
      count++
    }
    mesh.visible=slots.size>0
  }
}
