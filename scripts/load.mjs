import {city as region} from './city.mjs'
import {readFileSync} from 'node:fs'
import {decode} from '../src/valley.js'
import {extras} from '../src/landmarks/index.js'
// The game's map data, for scripts.
export function valley(){
  const data=decode(readFileSync(region.packs+'/valley.bin'))
  data.add(extras)
  return data
}
