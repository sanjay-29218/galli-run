// Pass the pre-extension valley.bin as the first argument for the prefix check.
import {readFileSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {decode} from '../src/valley.js'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network,field,nearest,pathTo,length} from '../src/navigation.js'
import {straits} from '../src/straits.js'
import {margin,within} from '../src/survey.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
const data=valley()
if(process.argv[2]){
  const before=decode(readFileSync(process.argv[2]))
  for(const k of ['nodes','roads','trees','start','xy','tops','seed','kind']){
    const a=before[k],b=data[k]
    assert.deepEqual(b.slice(0,a.length),a,k)
    console.log(k,a.length,'identical;',b.length-a.length,'added')
  }
}
const index=cityIndex(data,places),{nodes,roads}=data
const found=new Uint8Array(data.count)
for(let i=-60;i<=207;i++)for(let j=-80;j<=98;j++)for(const [a,b] of data.ranges(i,j)){
  for(let n=a;n<b;n++)found[n]++
}
assert(found.every(v=>v===1))
for(const p of [[10971,3769],[11010,3926],[11294,3672]])assert(index.wet(...p),'pond '+p)
assert(!index.wet(11033,3926),"Bhajya island and causeway")
// Auto-run between the two arms of the map passes the inner corner without stopping.
{
  const session=newSession(data,index)
  for(const [a,b] of [[[5224,-1640],[11830,3845]],[[11830,3845],[3912,-430]]]){
    session.visit(a)
    const hit=index.closest(...b,l=>Number.isFinite(session.state().field.cost[l.from])&&session.graph.edges[l.from].has(l.to))
    const goal=hit.t<.5?hit.lane.from:hit.lane.to,f=field(session.graph,goal)
    const p=nearest(session.graph,a,f)
    assert(pathTo(f,p).at(-1)===goal&&pathTo(f,p).every((n,i,l)=>!i||within(data)(nodes[l[i-1]],nodes[n])))
    console.log('corner route',Math.round(f.cost[p]),'m')
  }
}
const tight=inflateRawSync(Buffer.from(straits,'base64'))
for(const drive of [false,true]){
  const graph=network(nodes,drive?[]:roads,within(data))
  if(drive)for(let i=0;i<index.laneCount;i++){
    const l=index.lane(i)
    if(!l.k||l.w<2.8||(tight[i>>3]>>(i&7)&1))continue
    const e={metres:Math.sqrt(l.d2),name:l.name}
    // field runs from the destination back to the start.
    if(l.way>=0)graph.edges[l.to].set(l.from,e)
    if(l.way<=0)graph.edges[l.from].set(l.to,e)
  }
  const A=[-317,229],B=[11766,3757]
  const target=nearest(graph,B,{cost:graph.edges.map(m=>m.size?1:Infinity)})
  const f=field(graph,target),end=nearest(graph,A,f)
  const path=pathTo(f,end).reverse()
  const highway=path.slice(1).reduce((d,n,i)=>{const e=graph.edges[path[i]].get(n);return d+(/Ar[an]+iko/i.test(e.name)?e.metres:0)},0)
  console.log(drive?'car':'foot',nodes[target],nodes[end],f.cost[end],'m',highway,'m highway',path.length,'nodes')
  assert(length(B,nodes[target])<100&&length(A,nodes[end])<100&&f.cost[end]<18000)
  assert(path.every(id=>margin(data,...nodes[id])>30))
}
