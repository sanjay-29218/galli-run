// scripts/pokhara/run scripts/pokhara/map-check.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {pokhara} from '../../src/city.js'
import {prepareMap,openNetwork} from '../../src/open-map.js'
import {openValley} from '../../src/valley.js'
import rim from '../../data/pokhara/seti-rim.json' with {type:'json'}
const {valley,links}=prepareMap(readFileSync(pokhara.packs+'/valley.bin'))
const data=openValley(valley),graph=openNetwork(data,links)
let nodes=0,kept=0,isolated=0
for(const [n,connected] of graph.motor.entries()){
  nodes+=connected
  for(let k=links.first[n];k<links.first[n+1];k++){
    const [w,,kind]=data.roads[links.road[k]]
    if(w<4||!kind||n>=links.to[k])continue
    assert.equal(connected,graph.motor[links.to[k]])
    if(connected)kept++
    else isolated++
  }
}
console.log('Motor network',nodes,'nodes',kept,'links retained',isolated,'isolated links excluded')
assert(kept>10000&&isolated>0)
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {gorge}=await import('../../src/pokhara/seti.js')
const {Batch}=await import('../../src/batch.js')
const {rise}=await import('../../src/terrain.js')
let checks=0
for(const [x,z,l,r,depth] of rim.rows){
  assert(l>0&&r>0&&depth>=0&&depth<=600)
  if(!depth||checks++%31)continue
  const b=new Batch(),u=x/10,v=z/10
  gorge.carve(b,[gorge],Math.floor(u/256),Math.floor(v/256),256)
  const before=b.data.length
  b.flat([[u-.25,v-.25],[u+.25,v-.25],[u+.25,v+.25],[u-.25,v+.25]],0,0xffffff,65)
  assert.equal(b.data.length,before,'ground left over the river at '+[u,v])
  assert(Number.isFinite(rise(u,v)))
}
console.log('Seti',rim.rows.length,'stations',rim.spans.length,'crossings')
