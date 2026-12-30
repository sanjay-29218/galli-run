// Measure both heads and her clothed shoulders, so hair grows from the real scalp.
// node scripts/heroes/heads.mjs writes src/characters/heads.js
import {readFileSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function load(file){
  const glb=readFileSync(file),end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end))
  json.materials=json.materials.map(({name})=>({name}))
  glb.fill(32,20,end);glb.write(JSON.stringify(json),20)
  const s=(await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')).scene
  s.updateMatrixWorld(true);return s
}
const {smoothstep}=T.MathUtils
function triangles(scene,names,focus,deform){
  const out=[]
  scene.traverse(o=>{
    if(!o.isSkinnedMesh||!names.includes(o.material.name))return
    const p=o.geometry.attributes.position,v=[]
    for(let i=0;i<p.count;i++){
      const a=new T.Vector3().fromBufferAttribute(p,i)
      deform?.(a);o.applyBoneTransform(i,a);a.applyMatrix4(o.matrixWorld)
      v.push(a.sub(focus).multiplyScalar(1000))
    }
    const x=o.geometry.index.array
    for(let i=0;i<x.length;i+=3)out.push([v[x[i]],v[x[i+1]],v[x[i+2]]])
  })
  return out
}
const ray=new T.Ray(),hit=new T.Vector3()
function far(tris,from,dir){
  ray.set(from,dir);let best=0
  for(const t of tris)if(ray.intersectTriangle(...t,false,hit))best=Math.max(best,hit.distanceTo(from))
  return best
}
const AZ=32,EL=13,ROWS=22
function skull(tris){
  const top=tris.filter(t=>t[0].y>-70),centre=new T.Vector3(0,30,-75),out=[]
  for(let j=0;j<=EL;j++)for(let i=0;i<AZ;i++){
    const e=T.MathUtils.degToRad(-40+130*j/EL),a=2*Math.PI*i/AZ
    out.push(far(top,centre,new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))))
  }
  // An ear should not lift the hair that passes it by more than a few millimetres.
  for(let j=0;j<=EL;j++)for(const i of [6,7,8,9,10]){
    const lim=(out[j*AZ+5]+out[j*AZ+11])/2*.98+3
    for(const k of [i,(AZ-i)%AZ])out[j*AZ+k]=Math.min(out[j*AZ+k],lim)
  }
  return out.map(Math.round)
}
function torso(tris){
  const out=[]
  for(let j=0;j<ROWS;j++)for(let i=0;i<AZ;i++){
    const a=2*Math.PI*i/AZ
    out.push(Math.round(Math.min(230,far(tris,new T.Vector3(0,-40-18*j,-75),new T.Vector3(Math.sin(a),0,Math.cos(a))))))
  }
  return out
}
const her=await load('assets/heroes/heroHood.glb'),him=await load('assets/heroes/hero.glb')
const W=triangles(her,['skin'],new T.Vector3(0,1.612077,.033371))
const crown=p=>{
  const q=[.93371*p.x-.00189,.93371*p.y+.88847],c=smoothstep(q[1],1.714,1.818)
  const sides=smoothstep(Math.abs(q[0]),.071,.098)*smoothstep(q[1],1.663,1.718)
  p.x*=1-.18*c-.084*sides;p.y-=c*.034;p.z+=.31*Math.max(0,-(.93371*p.z+.01119))*smoothstep(q[1],1.612,1.685)
}
const M=triangles(him,['m024_head'],new T.Vector3(0,1.686,.098),crown)
// One character per measurement. The shoulders vary more and need less detail.
const pack=(list,step)=>JSON.stringify(String.fromCharCode(...list.map(v=>{
  const c=35+Math.round((v-(step>1?0:60))/step)
  if(c<35||c>126)throw Error('Out of range '+v)
  return c
})))
writeFileSync('src/characters/heads.js',`// Measured by scripts/heroes/heads.mjs, in millimetres. Regenerate after a bake.
const list=(s,step,base)=>Array.from(s,c=>(c.charCodeAt()-35)*step+base)
export const heads={
  her:list(${pack(skull(W),1)},1,60),
  him:list(${pack(skull(M),1)},1,60),
  shoulders:list(${pack(torso(triangles(her,['skin','coat'],new T.Vector3(0,1.612077,.033371))),2.6)},2.6,0)
}
`)
const box=t=>new T.Box3().setFromPoints(t.flat());console.log(box(W.filter(t=>t[0].y>-50)),box(M.filter(t=>t[0].y>-50)))
