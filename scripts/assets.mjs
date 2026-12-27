import fs from 'node:fs'
import {createRequire} from 'node:module'
import {NodeIO, Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {prune,dedup,weld,simplify} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import sharp from 'sharp'

const src='assets/source/', out='assets/runtime/'
fs.mkdirSync(out,{recursive:true})
// The WebGL runtime only needs WebP, even when the original prop shipped in Basis.
const basisDir='node_modules/three/examples/jsm/libs/basis/'
const loader=new Function('require','__dirname',fs.readFileSync(basisDir+'basis_transcoder.js','utf8')+';return BASIS;')
const basis=await loader(createRequire(import.meta.url),basisDir)({wasmBinary:fs.readFileSync(basisDir+'basis_transcoder.wasm')})
basis.initializeBasis()
function decode(texture) {
  const image=texture.getImage()
  if(texture.getMimeType()!=='image/ktx2')return sharp(image)
  const file=new basis.KTX2File(image)
  try{
    if(!file.isValid()||!file.startTranscoding())throw Error('Invalid KTX2')
    const width=file.getWidth(),height=file.getHeight()
    const buf=new Uint8Array(file.getImageTranscodedSizeInBytes(0,0,0,13))
    if(!file.transcodeImage(buf,0,0,0,13,0,-1,-1))throw Error('Could not transcode material')
    return sharp(buf,{raw:{width,height,channels:4}})
  }finally{file.close();file.delete()}
}
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready])
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
const quiet=new Logger(Logger.Verbosity.ERROR)
io.setLogger(quiet)
async function processModel(from,name,width,hero=false,limit=Infinity){
  const gltf=await io.read(src+from+'.glb'),root=gltf.getRoot()
  gltf.setLogger(quiet)
  for(const mesh of root.listMeshes()){
    mesh.setWeights([]);mesh.setExtras({})
    for(const prim of mesh.listPrimitives())for(const target of prim.listTargets())prim.removeTarget(target)
  }
  for(const node of root.listNodes())node.setWeights([])
  for(const anim of root.listAnimations()){
    if(!['idle','walk','talk','idle_look_around'].includes(anim.getName())){
      anim.dispose();continue
    }
    for(const c of anim.listChannels()){
      if(c.getTargetNode().getName().includes('Finger')||c.getTargetPath()==='translation'&& !['Bip01','Bip01 Pelvis'].includes(c.getTargetNode().getName())) c.dispose()
    }
  }
  if(root.listAnimations().length){
    const used=new Set()
    for(const anim of root.listAnimations()){
      const live=new Set(anim.listChannels().map(c=>c.getSampler()))
      for(const sam of anim.listSamplers()){
        if(!live.has(sam)){sam.dispose();continue}
        used.add(sam.getInput());used.add(sam.getOutput())
      }
    }
    for (const acc of root.listAccessors())if(!used.has(acc))acc.dispose()
  }
  for(const mat of root.listMaterials()){
    mat.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null)
    if(!hero)mat.setNormalTexture(null)
    if(hero)mat.setNormalScale(.58)
    mat.setRoughnessFactor(.81).setMetallicFactor(0)
    for (const ext of mat.listExtensions())ext.dispose()
  }
  await gltf.transform(prune({keepLeaves:true,keepAttributes:true}),dedup())
  // Dozens of props stand along a street, so heavy source models are thinned out.
  const triangles=root.listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0)
  if(triangles>limit)await gltf.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:limit/triangles,error:.02}))
  for(const tex of root.listTextures()){
    const max=hero&&root.listMaterials().some(m=>m.getNormalTexture()===tex)?512:width
    const data=await decode(tex).resize({width:max,height:max,fit:'inside',withoutEnlargement:true}).webp({quality:hero?88:80,effort:5}).toBuffer()
    tex.setImage(data).setMimeType('image/webp')
  }
  for (const ext of root.listExtensionsUsed())if(['KHR_texture_basisu','KHR_materials_specular','KHR_materials_emissive_strength'].includes(ext.extensionName))ext.dispose()
  if(root.listTextures().length)gltf.createExtension(EXTTextureWebP).setRequired(true)
  gltf.createExtension(EXTMeshoptCompression).setRequired(true)
  const bytes=await io.writeBinary(gltf)
  fs.writeFileSync(out+name+'.glb',bytes)
  console.log(name,Math.round(bytes.length/1024)+' KiB',root.listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0),'triangles',root.listTextures().length+' maps')
}
async function sky(){
  const buf=fs.readFileSync(src+'sky.hdr')
  const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))
  const scaled=new Uint8Array(width*height*3)
  const channel=v=>Math.min(255,Math.round((v*(2.51*v+.03)/(v*(2.43*v+.59)+.14))**(1/2.2)*255))
  for(let i=0;i<width*height;i++)for(let c=0;c<3;c++)scaled[i*3+c]=channel(data[i*4+c]*1.45)
  await sharp(scaled,{raw:{width,height,channels:3}}).webp({quality:93}).toFile(out+'sky.webp')
}
const args=process.argv.slice(2)
const wants=task=>!args.length||args.includes(task)
if(wants('textures')){
 await sky()
 for(const name of ['materials','living','shops','heritage','lanes']){
   if(!fs.existsSync(src+name+'.png'))continue
   const {width,height,size}=await sharp(src+name+'.png').webp({quality:name==='materials'?87:89,effort:6}).toFile(out+name+'.webp')
   console.log(name,width,height,size)
 }
}
if(wants('people')){
 for(const kind of ['male','female'])await processModel('clips/rocketbox-anims-'+kind,kind)
 await processModel('Male_Adult_10.high','hero',1024,true)
 for(const who of ['M07','M02','M08','M17','F03','F05','F08']){
   await processModel((who[0]==='F'?'Female':'Male')+'_Adult_'+who.slice(1)+'.low',who,256)
 }
}
if(wants('props')){
 const props={'motor-scooter':'scooter','sport-motorcycle':'moto','city-bicycle':'cycle','delivery-scooter':'cargo','potted-alley-plants':'pots','potted-red-geranium':'flowers','hiking-backpack':'bag','pottery-stall':'pottery','street-food-stall-cart':'cart','cloth-merchants-stall':'cloth','crate-of-apples':'fruit','tied-burlap-sack':'sack','strangler-fig':'fig','grey-alder':'alder','banana-plant':'palm'}
 for(const [id,name] of Object.entries(props)){
   await processModel('props/'+id,name,['bag','fig','scooter','moto','pots','cart','cycle'].includes(name)?512:256,false,{fig:5500,alder:2000,palm:2200}[name]??3600)
 }
 fs.writeFileSync('assets/props.json',JSON.stringify(props,null,2))
}
