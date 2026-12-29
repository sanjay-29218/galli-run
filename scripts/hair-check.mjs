// Check both the source hair cards and every generated strand against the
// animated head, including detached walkers translated away from the origin.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {dress} from '../src/skin.js'

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function model(file){
  // Keep the actual interleaved and normalized attributes. Textures are
  // irrelevant here and would need a browser image decoder.
  const glb=readFileSync('assets/runtime/'+file),end=20+glb.readUInt32LE(12)
  const json=JSON.parse(glb.subarray(20,end))
  json.materials=json.materials.map(({name})=>({name}))
  glb.fill(32,20,end);glb.write(JSON.stringify(json),20)
  return (await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')).scene
}

const origin=new T.Vector3(),vertex=new T.Vector3()
let max=0,count=0
const files=readdirSync('assets/runtime').filter(f=>/^(hero|heroDenim|heroHood|[FMC]\d\d)\.glb$/.test(f))
for(const file of files){
  const actor=await model(file),hero=file.startsWith('hero'),parts=new Map()
  if(!hero){
    const close=await model(file.replace('.glb','HD.glb'))
    close.traverse(o=>{if(o.isSkinnedMesh)parts.set(o.material.name,o)})
  }
  const meshes=dress(actor,{},hero,new T.Color(),false,parts)
  const rig=actor.getObjectByName('Bip01'),head=actor.getObjectByName('Bip01_Head')
  if(!hero){
    rig.removeFromParent()
    for(const o of meshes){
      actor.add(o)
      o.bindMode=T.DetachedBindMode
      o.matrixAutoUpdate=false
      o.matrix.identity()
    }
  }
  actor.position.set(-297.35,.12,228.77)
  actor.rotation.y=1.37
  actor.scale.set(1.08,1.04,1.03)
  head.rotateX(.43);head.rotateZ(-.18)
  actor.updateMatrixWorld(true)
  if(!hero)rig.updateMatrixWorld(true)
  origin.setFromMatrixPosition(head.matrixWorld)
  if(!hero)origin.applyMatrix4(actor.matrixWorld)
  let checked=0
  actor.traverse(o=>{
    if(!o.isSkinnedMesh||!o.userData.fringe&&!/head|opacity/.test(o.material.name))return
    const levels=o.userData.levels??[o.geometry]
    if(!hero&&/head/.test(o.material.name)&&!o.userData.fringe)assert.equal(levels.length,4,file)
    for(const [level,geometry] of levels.entries()){
      o.geometry=geometry
      const used=new Set(geometry.index.array)
      for(const i of used){
        // F06 shares her opacity atlas with the fabric at her waist.
        // Only the scarf hem is weighted entirely to the lower torso.
        const {skinIndex,skinWeight}=geometry.attributes
        if(o.material.name==='f202_opacity'&&[0,1,2,3].every(k=>
          !skinWeight.getComponent(i,k)||/^Bip01_(Spine1|Pelvis)$/.test(o.skeleton.bones[skinIndex.getComponent(i,k)].name)))continue
        o.getVertexPosition(i,vertex).applyMatrix4(o.matrixWorld)
        const d=vertex.distanceTo(origin)
        assert(d<=.6,`${file} ${o.material.name} LOD ${level} vertex ${i} is ${d} m from head`)
        max=Math.max(max,d);checked++
      }
    }
  })
  assert(checked>0,file)
  count+=checked
}
assert(files.length>=21)
console.log('Hair and scalp bounds passed',files.length,'models,',count,'vertices, max',max.toFixed(3),'m')
