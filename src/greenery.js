import {inYard} from './compounds.js'
import {TILE} from './valley.js'
import {oldTown} from './houses.js'
import {roadsideTrees} from './streets.js'
import {clear} from './streets-edge.js'
import {places as sites} from './places/index.js'
import {armyTrees} from './plots.js'
import {greenery as plant} from './land-garden.js'
import {reserved} from './land-reserve.js'
import {three} from './three-kit.js'
import {InstancedBufferGeometry} from 'three'
import {shadows} from './sunlight.js'
import {terrainVertex} from './terrain.js'
import {Q} from './quality.js'

const places=/*city*/globalThis.POKHARA?sites:/*end*/[...sites,{at:[440,-45],radius:0,trees:armyTrees}] // plots
export const shared={inYard,TILE,oldTown,roadsideTrees,clear,places}
export const greenery=(data,index)=>plant(data,index,shared)

// The source tools above work synchronously. Play takes the same planting
// code from a late pack, sharing the game's spatial index and renderer.
export async function loadGreenery(data,index,scene,lit,small){
  const bytes=await globalThis.galliInflate(await globalThis.galliBlob('garden'))
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  try{
    const garden=await import(url),green=garden.greenery(data,index,shared)
    green.verge=garden.verge({...three,InstancedBufferGeometry},scene,lit,terrainVertex,shadows,Q,index,green,small,reserved,oldTown,inYard)
    return green
  }finally{URL.revokeObjectURL(url)}
}
