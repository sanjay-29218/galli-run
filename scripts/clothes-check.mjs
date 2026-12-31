// Bought clothes on the real figures, without a browser: every piece finds its bones, stays at
// the body in the pose it was cut for, hides only what lies under it, and comes off again.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
// The weave is painted on a canvas; here a stand-in is enough.
const paint=new Proxy({},{get:(o,k)=>k==='createImageData'||k==='getImageData'?(w,h,a,b)=>({data:new Uint8ClampedArray(4*(a??w)*(b??h)),width:a??w,height:b??h}):o[k]??(()=>paint),set:(o,k,v)=>(o[k]=v,true)})
globalThis.document??={createElement:()=>({width:0,height:0,getContext:()=>paint,style:{}}),createElementNS:()=>({style:{}})}
const {dress}=await import('../src/skin.js')
const {closet}=await import('../src/economy/clothes.js')
const {pack,unpack}=await import('../src/economy/look.js')

// The player is dressed from the save long before the shop pack comes. For any save, broken ones too,
// that must be what the shop's own rules (ledger.js, jobs-story.js, dress() in index.js) put on later.
const {bought}=await import('../src/characters/panel.js'),{read}=await import('../src/economy/ledger.js')
const {clothes}=await import('../src/economy/catalogue.js'),{stock}=await import('../src/jobs-story.js')
function shop(save){
  const m={},w=save.wardrobe
  for(const [key,,,slot] of stock)if(Array.isArray(w?.owned)&&w.owned.includes(key)&&w.wear?.[slot]===key)m[slot]=key
  const s=read(save.economy),{top,hat,shoes}=s.wear
  return pack({top:m.coat?m.coat==='teal'?5:6:top?clothes[top].look:0,dye:top&&!m.coat?s.dye[top]??0:0,hat:m.hat?2:hat?1:0,shoes:shoes?clothes[shoes].look:0})
}
let seed=7;const looks=new Set(),any=list=>list[Math.floor((seed=seed*16807%2147483647)/2147483647*list.length)]
const some=list=>any([list,list,list,list.filter(()=>any([0,1])),undefined,null,'kurta'])
for(let i=0;i<40000;i++){
  const save={money:300}
  if(any([0,1,1]))save.economy={owned:some(Object.keys(clothes)),dye:any([undefined,{},{kurta:any([0,1,2,3,4,-1,'1',null]),down:any([0,1,2,3,.5])}]),
    wear:any([undefined,null,...Array(6).fill({top:any(['kurta','down','hoodie','daura','topi','toString',undefined]),hat:any(['topi','helmet','kurta',null]),shoes:any(['black','brown','topi',undefined])})])}
  if(any([0,1]))save.wardrobe={owned:some(['teal','saffron','shell','sun','scooter']),wear:any([undefined,null,{coat:any(['teal','saffron','shell',null]),hat:any(['shell','teal',null])}])}
  assert.equal(bought(save),shop(save),'dressed as the shop would: '+JSON.stringify(save));looks.add(bought(save))
}
for(const save of [undefined,null,{},[],'x',{economy:null,wardrobe:null}])assert.equal(bought(save),0)
assert.ok(looks.size>90,'many looks');console.log('Dressed from the save as the shop would, 40000 saves,',looks.size,'looks')

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function model(file){
  const glb=readFileSync('assets/runtime/'+file),end=20+glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,end))
  json.materials=json.materials.map(({name})=>({name}))
  glb.fill(32,20,end);glb.write(JSON.stringify(json),20)
  return (await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'')).scene
}
for(let n=0;n<512;n++){const u=unpack(n);assert.equal(pack(u),n,'look number '+n)}
const NAMES=['none','daura suruwal','kurta','hoodie','down jacket','teal','saffron'],v=new T.Vector3()
for(const [file,female] of [['hero.glb',false],['heroDenim.glb',false],['heroHood.glb',true]]){
  const actor=await model(file),dye=new T.Color()
  actor.updateMatrixWorld(true)
  const meshes=dress(actor,{},true,dye,false,new Map()),wardrobe=closet(actor,meshes,dye,{},female)
  const body=meshes.find(o=>/body/.test(o.material.name)),plain=body.geometry,before=actor.children.length
  assert.ok(body,file+' has a body')
  const box=new T.Box3().setFromObject(actor,true)
  for(let top=1;top<=6;top++)for(let hat=0;hat<=2;hat++)for(let shoes=0;shoes<=2;shoes++){
    wardrobe.wear(pack({top,dye:top===2||top===4?hat:0,hat,shoes}),true)
    actor.updateMatrixWorld(true)
    const sewn=actor.children.slice(before)
    for(const o of sewn){
      const p=o.geometry.attributes.position,used=new Set(o.geometry.index.array)
      assert.ok(used.size>20,NAMES[top]+' on '+file+' has cloth')
      for(const i of used){
        o.getVertexPosition(i,v)
        assert.ok(v.toArray().every(Number.isFinite))
        assert.ok(v.y>box.min.y-.03&&v.y<box.max.y+.16&&Math.abs(v.x)<box.max.x+.1&&Math.abs(v.z)<.5,
          NAMES[top]+' on '+file+' leaves the body at '+v.toArray().map(n=>n.toFixed(2)))
      }
      assert.ok(p.count<9000)
    }
    // Bought sleeves have a colour of their own (negative, see skin.js) that is neither black nor glaring.
    const light=-(.3*dye.r+.55*dye.g+.15*dye.b)
    if(top<5)assert.ok(dye.r<0&&dye.g<0&&dye.b<0&&light>.008&&light<.5,NAMES[top]+' sleeves '+dye.toArray())
    else assert.ok(dye.r>0)
    const hidden=1-body.geometry.index.count/plain.index.count
    if(hat+shoes===0)console.log(file.padEnd(14),NAMES[top].padEnd(14),sewn.length,'pieces ·',(100*hidden).toFixed(0)+' % of the body hidden')
    assert.ok(hidden<.95&&(top<5||hidden===0))
  }
  wardrobe.wear(0,true)
  assert.equal(actor.children.length,before,'everything comes off');assert.equal(body.geometry,plain)
}
console.log('Clothes check passed')
