import {gunzipSync} from 'fflate'
import {three} from './three-kit.js'
import {limbs} from './life-pose.js'
import {rise} from './terrain.js'
import {FLOAT} from './swim.js'
export let poseInWater
export async function loadSwimming(scene,lights,night){
  const bytes=await globalThis.galliBlob('swimming')
  const url=URL.createObjectURL(new Blob([gunzipSync(bytes)],{type:'text/javascript'}))
  try{
    const {strokes,immersion}=await import(url)
    poseInWater=(model,bone,meshes)=>strokes(three,limbs,model,bone,meshes,FLOAT)
    return immersion(three,scene,lights,night,rise)
  }finally{URL.revokeObjectURL(url)}
}
