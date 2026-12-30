// Brings the pack `events` (src/events/index.js) after Play. It gets three.js and everything with a
// state of its own from the game, so nothing is there twice.
import {CatmullRomCurve3,ConeGeometry,DataTexture,DynamicDrawUsage,FloatType,LatheGeometry,Points,RGBAFormat,TorusGeometry,TubeGeometry,Vector2} from 'three'
import {three} from '../three-kit.js'
import {terrainUniforms,terrainVertex} from '../terrain.js'
import {receiveCityShadows} from '../sunlight.js'
import {pedestrian,crowdClips} from '../people.js'
import {limbs} from '../life-pose.js'
// The kit of the late packs and what only the festivals need; never the whole of three.js.
export const T={...three,CatmullRomCurve3,ConeGeometry,DataTexture,DynamicDrawUsage,FloatType,LatheGeometry,Points,RGBAFormat,TorusGeometry,TubeGeometry,Vector2}
export async function loadEvents(kit){
  const bytes=await globalThis.galliInflate(await globalThis.galliBlob('events'))
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  try{
    const {events}=await import(url)
    return events({T,terrainUniforms,terrainVertex,receiveCityShadows,pedestrian,crowdClips,limbs,...kit})
  }finally{URL.revokeObjectURL(url)}
}
