// No WebGL or server. Verify the whole code space, then exercise every
// independent cut, colour and interacting fit on both real skeletons.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {wireRig,fields,combinations,encodeStyle,decodeStyle,validStyle,defaults,migrate,toWire,fromWire} from '../src/characters/profile.js'
import {cast} from '../src/atlas-cast.js'
import {hero,heroes} from '../src/people.js'
import {sample} from '../src/emotes.js'
import {BIKES,mountUp} from '../src/ride.js'
import {Q,choose} from '../src/quality.js'
import {pack} from '../src/economy/look.js'
import {MOVE_BYTES} from '../src/net/wire.js'
const {keys,entries}=Object
assert.equal(MOVE_BYTES,22)
assert.equal(combinations,67184640)
assert.equal(heroes.length,2)
for(const [old,expected] of [['hero','hero'],['heroDenim','hero'],['heroHood','heroHood'],['missing','hero']]){
  const copy=migrate({character:old})
  assert.equal(copy.character,expected)
  assert.deepEqual(migrate(copy),copy)
  assert.equal(decodeStyle(copy.avatars[expected]).coat,old==='hero'?0:1)
}
for(const input of [-1,NaN,Infinity,1.5,null,'0',combinations]){
  assert.equal(validStyle(input),false);assert.throws(()=>decodeStyle(input))
}
for(const s of ['zzzzz','0000','00000 ','0000!',0,null])assert.equal(fromWire(s),undefined)
// Each digit contributes an independent interval. Build every valid
// combination from these contributions and verify no holes or collisions.
const zero=decodeStyle(0),digits=[]
for(const [key,n] of entries(fields)){
  assert.throws(()=>encodeStyle({...zero,[key]:n}))
  digits.push(Array.from({length:n},(_,i)=>{
    const style={...zero,[key]:i},code=encodeStyle(style)
    assert.deepEqual(decodeStyle(code),style)
    assert.equal(fromWire(toWire(code)),code)
    return code
  }))
}
let count=0
function visit(at,base){
  if(at===0){
    for(const step of digits[0])if(base+step!==count++)throw Error('Missing code '+count)
  }else for(const step of digits[at])visit(at-1,base+step)
}
visit(digits.length-1,0);assert.equal(count,combinations)
for(let n=0;n<count;n+=1987){
  assert.equal(fromWire(toWire(n)),n);assert.equal(toWire(n).length,5);assert.equal(encodeStyle(decodeStyle(n)),n)
}
assert.equal(fromWire(toWire(count-1)),count-1)
for(const {id} of heroes)for(const n of [0,1,count-1]){
  const token=toWire(n,id)
  assert.equal(Buffer.byteLength(token),5)
  assert.equal(wireRig(token),id)
  assert.equal(fromWire(token),n)
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models={}
for(const id of ['hero','heroHood','heroHD','heroHoodHD','bag','male','female']){
  const file='assets/'+(id.startsWith('hero')?'heroes':'runtime')+'/'+id+'.glb',buf=readFileSync(file)
  if(id.startsWith('hero'))assert.ok(statSync(file).size<(id.endsWith('HD')?2100000:820000))
  const end=20+buf.readUInt32LE(12),json=JSON.parse(buf.subarray(20,end))
  if(json.materials)json.materials=json.materials.map(({name})=>({name}))
  buf.fill(32,20,end);buf.write(JSON.stringify(json),20)
  models[id]=await loader.parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length),'')
}
const v=new T.Vector3(),flat=()=>0,ground=[0,0]
for(const {id,animation} of heroes){
  choose('high')
  const scene=new T.Group(),pose=hero(scene,models,{},animation,id),kit=pose.kit
  let shirt,hair
  scene.traverse(o=>{if(o.isSkinnedMesh&&o.material.name==='coat')shirt=o;if(o.material?.name==='opacity')hair=o})
  const plain=shirt.geometry
  const parts=models[id+'Detail']={}
  models[id+'HD'].scene.traverse(o=>{
    if(!o.isSkinnedMesh)return
    parts[o.material.name]=o
    assert.deepEqual(o.skeleton.bones.map(b=>b.name),shirt.skeleton.bones.map(b=>b.name))
    const low=models[id].scene.getObjectByName(o.name)
    assert.ok(o.geometry.index.count>low.geometry.index.count)
  })
  if(id==='heroHood'){
    // Both levels need moving eyelids and mouth corners on the W1 mesh.
    for(const body of [models[id].scene.getObjectByName('skin'),parts.skin]){
      const {skinWeight:w,skinIndex:j}=body.geometry.attributes,used=new Set()
      for(let i=0;i<w.count;i++){
        const total=w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)
        assert.ok(Math.abs(1-total)<.009,'skin weights sum to one')
        for(let c=0;c<4;c++)if(w.getComponent(i,c)>.15)used.add(body.skeleton.bones[j.getComponent(i,c)].name)
      }
      for(const side of ['L','R'])for(const part of ['EyeBlinkTop','EyeBlinkBottom','MouthCorner','InnerEyebrow']){
        assert.ok(used.has('Bip01_'+side+part),side+part+' has skin to move')
      }
    }
  }else{
    let face
    models.hero.scene.traverse(o=>{if(o.material?.name==='m024_head')face=o})
    assert.equal(face.morphTargetInfluences.length,8,'live expression targets')
  }
  const step=(speed=0,bike,gesture)=>pose(ground,0,Math.PI,speed,.033,bike,Math.PI,flat,false,null,null,gesture)
  function verify(){
    scene.updateMatrixWorld(true)
    scene.traverseVisible(o=>{
      assert.ok(o.matrixWorld.elements.every(Number.isFinite),o.name)
      if(!o.isSkinnedMesh||!o.geometry.index)return
      const idx=o.geometry.index.array
      for(let i=0;i<idx.length;i+=Math.max(1,idx.length>>6)){
        o.getVertexPosition(idx[i],v).applyMatrix4(o.matrixWorld)
        assert.ok(v.length()<3,id+' out of bounds '+o.material.name+' '+v.toArray())
      }
    })
  }
  const set=extra=>kit.customise(encodeStyle({...defaults(id),...extra}))
  const locks=[]
  for(const level of ['low','medium','high','ultra']){
    choose(level)
    pose.show(true,null,1);step()
    set({});step()
    assert.equal(shirt.geometry,Q.hd?parts.coat.geometry:plain)
    locks.push(hair.geometry.index.count)
    const fitted=shirt.geometry
    kit.wear(pack({top:2}));step()
    assert.equal(shirt.geometry.attributes.position,fitted.attributes.position)
    assert.ok(shirt.geometry.index.count<fitted.index.count)
    kit.wear(0);step();assert.equal(shirt.geometry,fitted)
    pose.show(true,null,22);step();assert.equal(shirt.geometry,plain)
    pose.show(true,null,1)
    for(const [key,n] of entries(fields))for(let i=0;i<n;i++){set({[key]:i});step();verify()}
  }
  const objects=()=>{const list=[];scene.traverse(o=>list.push(o));return list}
  assert.ok(locks[0]<locks[1]&&locks[1]<locks[2]&&locks[2]===locks[3])
  set({});step()
  const dry=hair.geometry
  const swim=()=>pose(ground,0,Math.PI,0,.033,null,Math.PI,null,false,null,null,null,{water:{swimming:true}})
  swim()
  if(id==='heroHood'){
    const bun=hair.geometry
    assert.notEqual(bun,dry)
    bun.computeBoundingBox()
    assert.ok(bun.boundingBox.min.y>1.51)
    for(let hairIndex=0;hairIndex<4;hairIndex++){
      set({hair:hairIndex});swim();assert.equal(hair.geometry,bun)
    }
    set({});step();assert.equal(hair.geometry,dry)
  }else{
    // All four of his cuts are short and different, and none needs tying up to swim.
    const cuts=new Set()
    for(let hairIndex=0;hairIndex<4;hairIndex++){
      set({hair:hairIndex});step()
      const cut=hair.geometry
      cuts.add(cut);cut.computeBoundingBox()
      assert.ok(cut.boundingBox.min.y>1.51)
      swim();assert.equal(hair.geometry,cut)
      step();assert.equal(hair.geometry,cut)
    }
    assert.equal(cuts.size,4)
  }
  pose(ground,0,Math.PI,0,.033,null,Math.PI,null,false,{action:'left',t:.16,contact:.16,side:1,step:0,phase:0,clock:.16,weight:1,end:.43})
  verify()
  for(const side of ['L','R'])for(let i=1;i<=4;i++){
    let curl=0
    for(const suffix of ['','1','2'])curl+=scene.getObjectByName('Bip01_'+side+'_Finger'+i+suffix).rotation.z
    assert.ok(curl>4.3&&curl<5.1,side+' finger '+i+' closes')
  }
  const remote=new T.Group(),friend=hero(remote,models,{},animation,id,true)
  friend(ground,0,Math.PI,0,.033)
  remote.traverse(o=>{
    if(o.material?.name==='opacity')assert.equal(o.geometry.index.count,locks[0])
    if(o.material?.name==='coat')assert.equal(o.geometry,plain)
    if(o.userData.levels)assert.equal(o.geometry,o.userData.levels[2])
  })
  step()
  const before=objects(),materials=new Set(before.map(o=>o.material))
  for(let i=0;i<5000;i++)kit.customise((i*559781)%combinations)
  assert.deepEqual(objects().map(o=>o.id),before.map(o=>o.id))
  assert.ok(objects().every(o=>materials.has(o.material)))
  for(let build=0;build<3;build++)for(let height=0;height<3;height++){
    set({height,build,bag:build%2,cap:1,glasses:2,detail:2})
    for(const kind of keys(BIKES)){step(0,{...mountUp(kind,ground,Math.PI),v:6});verify()}
    for(const speed of [0,1.2,3,6]){step(speed);verify()}
    for(const name of ['namaste','wave','thumb','laugh','clap','shrug','point','facepalm','dance','sit','pray','selfie','angry']){
      step(0,null,sample(name,1.15));verify()
    }
    for(let top=0;top<=6;top++)for(let hat=0;hat<=2;hat++)for(let shoes=0;shoes<=2;shoes++){
      kit.wear(pack({top,hat,shoes,dye:(top+hat)%4}),true);step(1.2);verify()
    }
    kit.wear(0,true)
  }
  kit.undress()
  assert.equal(before.length,objects().length)
  console.log(id,keys(BIKES).length,'bikes, gesture poses, 9 builds, tailor fits and stable resources passed')
}
// Replacing the actor should release personal buffers and GPU palettes,
// including when dressed, without releasing any shared template or cut.
const group=new T.Group(),player=cast(group,models,{},null,'hero')
for(let i=0;i<16;i++){
  const kit=player.pose.kit
  kit.customise((i*3425853)%count)
  kit.wear(pack({top:i%7,hat:i%3,shoes:i%3}),true)
  const pending=new Set()
  function owned(item){
    if(!item||pending.has(item))return
    pending.add(item)
    item.addEventListener('dispose',()=>pending.delete(item))
  }
  player.root.traverse(o=>{
    if(!o.isMesh)return
    owned(o.material)
    if(o.skeleton){if(!o.skeleton.boneTexture)o.skeleton.computeBoneTexture();owned(o.skeleton.boneTexture)}
    if(o.userData.personal)owned(o.geometry)
    if(o.userData.levels)for(const g of o.userData.levels)g.addEventListener('dispose',()=>assert.fail('Disposed shared cloth'))
  })
  player.setHero(i%2?'hero':'heroHood')
  assert.equal(group.children.length,1)
  assert.equal(pending.size,0)
}
console.log('Friend detail, swapping dressed rigs and palette disposal passed')
console.log(count,'combinations, migration, limits, four quality levels and five-byte codes passed')
