// Offline only. Cache the source GLBs under checks (not shipped). See the source
// register in assets/source/animals. The engine loads one atlas and both LODs.
import {Document,NodeIO} from '@gltf-transform/core'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {execFileSync} from 'node:child_process'
import {mkdirSync,existsSync,statSync} from 'node:fs'
import sharp from 'sharp'

const specs=[
  // name, Mint slug, width/height/length, spine origin along length, close/far budgets, atlas
  ['dog','dingo',.232,.742,1.111,.465,3860,556,0,0,1024],
  ['cow','zebu-cattle',.678,1.615,2.334,.385,4120,690,1024,0,1024],
  ['monkey','rhesus-macaque',.30,.537,.552,.658,3390,484,0,1024,1024],
  ['goat','farm-goat',.291,.876,1.056,.43,1840,452,1024,1024,512],
  ['hen','brown-hen',.177,.412,.419,.48,0,520],
  ['crow','black-crow',.126,.286,.418,.55,0,236],
  ['duck','farm-duck',.201,.424,.539,.51,0,358],
  ['egret','grey-heron',.182,.693,.523,.48,0,412],
  ['pigeon','city-pigeon',.102,.237,.326,.6,2460,98,1536,1024,512]
]
const doc=new Document(),buffer=doc.createBuffer(),scene=doc.createScene(),io=new NodeIO()
const atlas=doc.createTexture(),material=doc.createMaterial().setBaseColorTexture(atlas)
const attr=(dim,a)=>doc.createAccessor().setBuffer(buffer).setType(dim?'VEC'+dim:'SCALAR').setArray(a)
const tiles=[]
mkdirSync('checks/animals',{recursive:true})
await simplify.ready
for(const [kind,slug,w,h,l,pivot,high,low,left,top,size] of specs){
  const file='checks/animals/'+slug+'.glb'
  if(!existsSync(file))execFileSync('curl',['-fsSL','-A','Mozilla/5.0','--retry','2',
    'https://mint.gg/free-3d-models/download/'+slug+'.glb?direct=1','-o',file])
  const src=(await io.read(file)).getRoot().listMeshes()[0].listPrimitives()[0]
  const pos=src.getAttribute('POSITION'),v=pos.getArray(),uv=src.getAttribute('TEXCOORD_0').getArray()
  const lo=pos.getMin([]),hi=pos.getMax([]),normal=src.getAttribute('NORMAL').getArray()
  const tex=sharp(src.getMaterial().getBaseColorTexture().getImage())
  if(high)tiles.push({left,top,input:await tex.clone().resize(size).sharpen(.65).png().toBuffer()})
  const raw=await tex.resize(512).removeAlpha().raw().toBuffer()
  const colour=new Float32Array(v.length)
  for(let i=0;i<v.length;i+=3){
    const j=i/3*2,px=3*(Math.min(511,Math.floor(uv[j]*512))+512*Math.min(511,Math.floor(uv[j+1]*512)))
    for(let n=0;n<3;n++)colour[i+n]=Math.pow((raw[px+n]??128)/255,2.2)
    v[i]=w*((v[i]-lo[0])/(hi[0]-lo[0])-.5)
    v[i+1]=h*(v[i+1]-lo[1])/(hi[1]-lo[1])
    v[i+2]=l*((v[i+2]-lo[2])/(hi[2]-lo[2])-pivot)
    // Longer tapering tail and a shallower ribcage on the local street dog.
    if(kind==='dog'){
      const t=Math.max(0,(-v[i+2]-.294)/.224)
      v[i+2]-=t*.106
      v[i+1]-=.14*t*t
      v[i]*=1-.21*t
    }
    if(kind==='egret'&&v[i+1]>.228){
      for(let n=0;n<3;n++)colour[i+n]=.45+.47*colour[i+n]
    }
  }
  for(const detail of [0,1]){
    if(detail&&!high)continue
    const ids=new Uint32Array(src.getIndices().getArray())
    const [tri]=detail?simplify.simplify(ids,v,3,high*3,1):
      simplify.simplifyWithAttributes(ids,v,3,colour,3,[.025,.025,.025],null,low*3,2,['Permissive','Prune'])
    const [order,count]=simplify.compactMesh(tri)
    const p=new Float32Array(count*3),n=new Float32Array(count*3),u=new Float32Array(count*2),c=new Float32Array(count*3)
    for(let i=0;i<order.length;i++){
      const k=order[i]
      if(k>=count)continue
      for(let j=0;j<3;j++){
        p[k*3+j]=v[i*3+j];n[k*3+j]=normal[i*3+j]
        c[k*3+j]=detail?1:Math.max(.002,colour[i*3+j])
      }
      u[k*2]=detail?(left+size*uv[i*2])/2048:.75
      u[k*2+1]=detail?(top+size*uv[i*2+1])/2048:.9
    }
    const primitive=doc.createPrimitive().setMaterial(material).setAttribute('POSITION',attr(3,p))
      .setAttribute('NORMAL',attr(3,n)).setAttribute('TEXCOORD_0',attr(2,u)).setAttribute('COLOR_0',attr(3,c))
      .setIndices(attr(0,new Uint16Array(tri)))
    scene.addChild(doc.createNode(kind+detail).setMesh(doc.createMesh().addPrimitive(primitive)))
    console.log(kind+detail,count,tri.length/3)
  }
}
atlas.setMimeType('image/jpeg').setImage(await sharp({create:{width:2048,height:2048,channels:3,background:'white'}})
  .composite(tiles).jpeg({quality:88,mozjpeg:true}).toBuffer())
const path='assets/runtime/animal-valley.glb'
await io.write(path,doc)
console.log(path,statSync(path).size)
