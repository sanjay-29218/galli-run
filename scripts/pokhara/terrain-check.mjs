// scripts/pokhara/run scripts/pokhara/terrain-check.mjs
// Every opening in the ground (falls, caves) takes away exactly its own area, and a tile's
// draw ranges stay whole.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {pokhara} from '../../src/city.js'
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {Batch}=await import('../../src/batch.js'),{carve,holds}=await import('../../src/pokhara/holes.js')
const {places}=await import('../../src/pokhara/places.js')
const ring=a=>Math.abs(a.reduce((s,[u,v],i)=>{const [c,d]=a[(i+1)%a.length];return s+u*d-v*c},0))/2
for(const p of places)for(const d of [p.deep??[]].flat()){
  const holes=d.holes?.()??[]
  if(!holes.length||d.carve)continue
  const b=new Batch(),x0=Math.min(...holes.map(h=>h.x0))-3,x1=Math.max(...holes.map(h=>h.x1))+3,z0=Math.min(...holes.map(h=>h.z0))-3,z1=Math.max(...holes.map(h=>h.z1))+3
  const i=Math.floor((x0+x1)/512),j=Math.floor((z0+z1)/512)
  carve(b,[d],i,j,256)
  for(const shift of [0,400]){b.flat([[x0+shift,z0],[x1+shift,z0],[x1+shift,z1],[x0+shift,z1]],.05,0xffffff,45);b.part(shift?2:1)}
  const {buffer:a,length}=b.data
  assert.equal(b.parts[0].end,b.parts[1].start);assert.equal(b.parts[1].end*10,length)
  let area=0
  for(let k=0;k<length;k+=30){
    const [u,v,w]=[0,10,20].map(o=>[a[k+o],a[k+o+2]])
    const t=Math.abs((v[0]-u[0])*(w[1]-u[1])-(w[0]-u[0])*(v[1]-u[1]))/2
    if(t<1e-4)continue
    assert.ok(!holes.some(h=>holds(h,(u[0]+v[0]+w[0])/3,(u[1]+v[1]+w[1])/3)),p.name)
    area+=t
  }
  const all=2*(x1-x0)*(z1-z0),hole=holes.reduce((s,h)=>s+ring(h.ring),0)
  console.log(p.name,'area removed',(all-area).toFixed(2),'expected',hole.toFixed(2))
  // The segments of a bent opening may overlap a little at their joints.
  assert.ok(all-area<=hole+.1&&all-area>hole*.9)
}
