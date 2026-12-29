// Every brick kiln stands on open ground: no house, street, yard, water or famous place in reach.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {inYard} from '../src/compounds.js'
import {reserved} from '../src/land-reserve.js'
import {KILNS} from '../src/land-kiln.js'
const index=cityIndex(valley(),places)
for(const [x,z] of KILNS){
  const name='kiln at '+x+','+z
  assert(index.inside(x,z,0),name+' is not solid')
  assert(!reserved(x-40,z-40,x+40,z+40)&&!places.some(p=>Math.hypot(p.at[0]-x,p.at[1]-z)<p.radius+40),name+' is on public ground')
  for(let k=0;k<32;k++)for(const r of [26,30,34]){
    const u=x+Math.cos(k*.19635)*r,v=z+Math.sin(k*.19635)*r
    const hit=index.inside(u,v,3)?'a wall':inYard(u,v,3)?'a yard':index.onRoad(u,v,4,true)?'a road':index.wet(u,v)?'water':''
    assert(!hit,name+' touches '+hit+' at '+u.toFixed(0)+','+v.toFixed(0))
  }
}
console.log(KILNS.length+' kilns stand free')
// The map of the city (src/far-map.js) lies behind the pictures in `scans`, so nobody may count them
// from the end of the texture: the last one is planOf.x - 1.
import {readdirSync,readFileSync} from 'node:fs'
for(const f of readdirSync('src',{recursive:true}))if(f.endsWith('.js'))
  assert.doesNotMatch(readFileSync('src/'+f,'utf8'),/textureSize\(\s*scans/,f+': count the pictures in scans with planOf.x')
