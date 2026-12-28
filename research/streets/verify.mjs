import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode} from '../../src/valley.js'
import {cityIndex} from '../../src/spatial.js'
const data=decode(readFileSync('data/valley.bin')),index=cityIndex(data)
import {Batch} from '../../src/batch.js'
import {meshContext,pave} from '../../src/streets-mesh.js'
import {streetObstacles,localWires,roadsideTrees,roadway} from '../../src/streets.js'
import {clear} from '../../src/streets-edge.js'
import {oldTown} from '../../src/houses.js'
const nodes=[[-15,0],[0,0],[15,0],[0,15],[-15,-15],[15,15]]
const lanes=[[0,1],[1,2],[1,3],[4,5]].map(([from,to],id)=>{
  const a=nodes[from],b=nodes[to],dx=b[0]-a[0],dz=b[1]-a[1]
  return {id,road:id,from,to,a,b,dx,dz,d2:dx*dx+dz*dz,w:id===3?3:6,k:id===3?1:2,way:0}
})
const small={roads:lanes.map(l=>[l.w,'',l.k,[l.from,l.to],1,0]),nodes}
const ctx=meshContext({nearest(x,z,fn){lanes.forEach(fn)},laneCount:lanes.length},small)
const b=new Batch()
for(const l of lanes)pave(b,ctx.get(l),ctx,false)
for(let x=-13.61;x<13.7;x+=.163)for(let z=-13.63;z<13.7;z+=.173){
 let hits=0
 const v=b.data
 for(let i=0;i<v.length;i+=30){
  const s=(a,b)=>(v[b]-v[a])*(z-v[a+2])-(v[b+2]-v[a+2])*(x-v[a])
  if(s(i,i+10)>0&&s(i+10,i+20)>0&&s(i+20,i)>0)hits++
 }
 assert.equal(hits,+(Math.abs(z)<3||z>=0&&Math.abs(x)<3||Math.abs(z-x)<1.5*Math.SQRT2),[x,z,hits].join())
}
console.log('Crossing union, disjoint internal areas and width samples passed')
const sites=[[1549,5236],[3998,3024],[-2699,1405],[-1127,-2082],[3714,-1235],[457,400],[315,300],[770,1820],[-657,462],[-1760,-1326]]
const bad=[],found=new Set()
let posts=0,trees=0,rails=0,lamps=0,signs=0
for(const [x,z] of sites){
 const b=new Batch()
 for(let i=Math.floor(x/64)-1;i<=Math.floor(x/64)+1;i++)for(let j=Math.floor(z/64)-1;j<=Math.floor(z/64)+1;j++){
   roadway(b,i,j,index,data,oldTown)
   localWires(b,index.lanesIn(i,j),index,data,true,false)
   for(const [x,z] of roadsideTrees(i,j,index,data)){
    assert.equal(i,Math.floor(x/64));assert.equal(j,Math.floor(z/64));assert(clear(index,[x,z],.4));trees++
   }
 }
 assert(b.data.every(Number.isFinite))
 for(let i=0;i<b.data.length;i+=10){if(b.data[i+6]===89)lamps++;if(b.data[i+6]===97)signs++}
 for(let i=x-52;i<=x+52;i+=2)for(let j=z-52;j<=z+52;j+=2)for(const p of streetObstacles(i,j))if(!found.has(p)){
   found.add(p)
   const [x,z,r]=p
   if(r===.27)rails++;else posts++
   if(!clear(index,[x,z],r===.27?.085:r))bad.push(p)
 }
}
let hitCount=0
const before=performance.now()
for(let n=0;n<100000;n++)hitCount+=streetObstacles(732+n%80,1874.2-n%80*1.27+8.9).length
console.log('Microseconds per obstacle call',(performance.now()-before)/100,'hits',hitCount)
console.log({trees,posts,rails,lamps:lamps/30,signs:signs/6,blocked:bad.length,examples:bad.slice(0,10)})
assert.equal(bad.length,0)
