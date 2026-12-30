// First import of the checks that also run for Pokhara (sh scripts/pokhara/run scripts/…-check.mjs).
// Its gorge, caves, terraces and landing piers hang on the relief, so there the ground stands
// before anything reads it. The rules of Kathmandu are flat and stay so.
import {gzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {city,lake} from './city.mjs'
if(lake)globalThis.TERRAIN??=gzipSync(readFileSync(city.packs+'/terrain.bin'),{level:1}).toString('base64')
export {lake}
