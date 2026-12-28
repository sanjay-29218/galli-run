// CPU invariants for the renderer. No canvas or packaged game needed.
import assert from 'node:assert/strict'
import {Bone,Box3,Skeleton,Vector3,PerspectiveCamera} from 'three'
import {cachePalette} from '../src/shadow-crowd.js'
import {Batch} from '../src/batch.js'
import {streetVisibility,tiledMesh} from '../src/street-visibility.js'
import {frameBudget} from '../src/frame-budget.js'

const box=(...corners)=>new Box3(new Vector3(...corners),new Vector3(...corners.slice(3)))
const batch=new Batch()
batch.walls=[]
batch.wall([-3,-4],[3,-4],0,6,0xffffff,28)
batch.part(1)
batch.wall([3,-4],[9,-4],0,6,0xffbbcc,31)
batch.part(2)
const mesh=batch.finish({defines:{STREET:1}}),g=mesh.geometry
const all=g.index.array.slice(),data=g.attributes.position.data.array
assert.ok(all instanceof Uint16Array)
assert.equal(g.attributes.position.count,8)
assert.equal(g.attributes.siteRise.count,8)
const before=new Float32Array(batch.data)
for(const [k,id] of all.entries())assert.deepEqual(data.slice(id*10,id*10+10),before.slice(k*10,k*10+10))
assert.equal(batch.parts[0].bounds.max.x,3.1)
assert.equal(batch.parts[1].bounds.min.x,2.9)
const camera=new PerspectiveCamera(55,1,.15,500)
camera.position.y=1.5;camera.updateMatrixWorld()
const visibility=streetVisibility()
const root={position:new Vector3(0,0,-10),visible:true}
visibility.cull(camera,[{mesh,walls:batch.walls}],[{root}])
assert.equal(root.visible,false)
assert.equal(mesh.visible,true)
assert.ok(visibility.behind(box(-2,0,-12,2,4,-10)))
for(const b of [
  box(0,0,-4,1,4,-3), // straddles wall
  box(-8,0,-10,1,4,-8), // peeks around its side
  box(0,0,-12,2,20,-10), // taller than blocker
  box(-1,0,4,1,3,5) // behind camera
])assert.equal(visibility.behind(b),false)
visibility.restore()
assert.equal(root.visible,true)
camera.position.y=60
camera.updateMatrixWorld();visibility.cull(camera,[],[])
assert.equal(visibility.behind(box(-2,0,-12,2,4,-10)),false)
const tile={mask:0},frustum={intersectsBox:()=>true}
tiledMesh(mesh,batch.parts,tile,visibility)
for(const mask of [0,1,3,2,1,0]){
  tile.mask=mask
  assert.equal(mesh.intersectsFrustum(frustum),mask!==3)
  if(mask===3)continue
  const expected=mask===1?all.slice(6):mask===2?all.slice(0,6):all
  assert.deepEqual(g.index.array.slice(0,g.drawRange.count),expected)
}
const bones=Array.from({length:5},()=>new Bone())
const rig=new Skeleton(bones),reference=new Skeleton(bones)
cachePalette(rig)
rig.update();rig.computeBoneTexture()
reference.computeBoneTexture()
for(const x of [0,1,1,-3,0]){
  const old=rig.boneTexture.version,changed=x!==bones[4].position.x
  bones[4].position.x=x;bones[4].updateMatrixWorld()
  rig.update();reference.update()
  assert.equal(rig.boneTexture.version,old+Number(changed))
  assert.deepEqual(rig.boneMatrices,reference.boneMatrices)
}
const budget=frameBudget()
for(const hz of [60,120]){
  budget.reset()
  const normal=Array(60).fill(1000/hz),slow=Array(60).fill(2000/hz)
  assert.equal(budget.sample(normal,1),null)
  assert.equal(budget.sample([...normal,100],1),null)
  for(let level=1;level<=3;level++){
    assert.equal(budget.sample(slow,1),null)
    assert.deepEqual(budget.sample(slow,1),{level,ratio:level===3 ? .91 : 1})
  }
  for(let n=1;n<15;n++)assert.equal(budget.sample(normal,1),null)
  assert.deepEqual(budget.sample(normal,1),{level:2,ratio:1})
}
console.log('OK: indexed attributes, wall edges, camera switch, reversible LOD masks, bone uploads, 60/120 Hz hysteresis')
