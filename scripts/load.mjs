import {readFileSync} from 'node:fs'
import {decode} from '../src/valley.js'
import {extras} from '../src/landmarks/index.js'
// The game's map data, for scripts.
export function valley(){
  const data=decode(readFileSync(new URL('../data/valley.bin',import.meta.url)))
  data.add(extras)
  return data
}
