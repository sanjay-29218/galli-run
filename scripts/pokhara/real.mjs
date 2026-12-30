import {readFileSync} from 'node:fs'
import './register.mjs'
if(!globalThis.POKHARA)throw Error('Use sh scripts/pokhara/run')
globalThis.galliHasTerrain=true
const {initTerrain,rise}=await import('../../src/terrain.js')
initTerrain(readFileSync('data/pokhara/terrain.bin'))
const {valley}=await import('../load.mjs')
const {places}=await import('../../src/pokhara/places.js')
const {cityIndex}=await import('../../src/spatial.js')
export const data=valley(),index=cityIndex(data,places)
export {rise,places}
