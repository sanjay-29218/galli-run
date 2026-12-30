// The real map with its relief, for the scripts of this folder.
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {pokhara} from '../../../src/city.js'
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
export const {rise}=await import('../../../src/terrain.js')
const {valley}=await import('../../load.mjs'),{cityIndex}=await import('../../../src/spatial.js')
export const {places}=await import('../../../src/places/index.js')
const {tripWorld}=await import('../../../src/pokhara/trip-world.js')
export const data=valley(),index=cityIndex(data,places),trip=tripWorld(data,index)
export const {water}=trip
