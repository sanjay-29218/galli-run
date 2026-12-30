// Fetches the life of the lake (the pack `lake-life`, src/pokhara/life/index.js) after Play and lends
// it what the page has already: three.js, the relief, the city's Batch and shader, the crowd's skeletons.
// scripts/pokhara/life/pack.mjs takes these names out of the pack, so both lists must agree.
import {three} from '../../three-kit.js'
import {AnimationMixer,DataTexture,DynamicDrawUsage,FloatType,InstancedBufferGeometry,InterleavedBuffer,InterleavedBufferAttribute,RGBAFormat} from 'three'
import {rise,terrainUniforms,terrainVertex} from '../../terrain.js'
import {Batch} from '../../batch.js'
import {cityMaterial} from '../../quality-shaders.js'
import {bakePrep,skinMesh,riderMaterial} from '../../runner-seats.js'
import {limbs} from '../../life-pose.js'
import {canopy} from '../activity-models.js'
import {tripWorld} from '../trip-world.js'
import {frame,craft,signs,tau,hash,dim,rod,boat,board,stool,buffalo,catchOf,offering,clothes,bamboo,parasol} from '../places/lakeside-kit.js'
export async function loadLife(context){
  const packed=await globalThis.galliBlob('lake-life')
  if(!packed)return null
  globalThis.galliLife={three:{...three,AnimationMixer,DataTexture,DynamicDrawUsage,FloatType,InstancedBufferGeometry,InterleavedBuffer,InterleavedBufferAttribute,RGBAFormat},
    terrain:{rise,terrainUniforms,terrainVertex},batch:{Batch},'quality-shaders':{cityMaterial},'runner-seats':{bakePrep,skinMesh,riderMaterial},'life-pose':{limbs},
    'pokhara/activity-models':{canopy},'pokhara/trip-world':{tripWorld},
    'pokhara/places/lakeside-kit':{frame,craft,signs,tau,hash,dim,rod,boat,board,stool,buffalo,catchOf,offering,clothes,bamboo,parasol}}
  const url=URL.createObjectURL(new Blob([await globalThis.galliInflate(packed)],{type:'text/javascript'}))
  try{return await (await import(url)).pokharaLife(context)}finally{URL.revokeObjectURL(url)}
}
