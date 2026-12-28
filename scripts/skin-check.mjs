// A detached pose may be drawn multiple times. Only the first draw after
// a pose commit should dirty the palette. Attached rigs keep following parents.
import assert from 'node:assert/strict'
import * as T from 'three'
import {dress} from '../src/skin.js'

const body=new T.Group(),rig=new T.Bone(),hand=new T.Bone()
rig.name='Bip01';body.add(rig);rig.add(hand)
for(let i=0;i<3;i++){
  const mesh=new T.SkinnedMesh(new T.BufferGeometry(),new T.MeshLambertMaterial())
  mesh.bind(new T.Skeleton([rig,hand]))
  if(i===2)mesh.skeleton.boneInverses[1].makeTranslation(-1,0,0)
  body.add(mesh)
}
const [a,b,c]=dress(body,{},false)
assert.equal(a.skeleton,b.skeleton)
assert.notEqual(a.skeleton,c.skeleton)
const s=a.skeleton
s.computeBoneTexture()
body.position.x=2;body.updateMatrixWorld(true);s.update()
assert.equal(s.boneMatrices[28],2)
rig.removeFromParent()
hand.position.x=3;rig.updateMatrixWorld(true);s.update()
assert.equal(s.boneMatrices[28],3)
const version=s.boneTexture.version
s.update();b.skeleton.update()
assert.equal(s.boneTexture.version,version)
hand.position.x=5;rig.updateMatrixWorld(true);s.update();c.skeleton.update()
assert.equal(s.boneMatrices[28],5)
assert.equal(c.skeleton.boneMatrices[28],4)
assert.equal(s.boneTexture.version,version+1)
console.log('Shared palettes, bind transforms, repeated draws and pose refresh passed')
