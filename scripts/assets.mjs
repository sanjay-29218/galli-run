import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {NodeIO, Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS,EXTTextureWebP,EXTMeshoptCompression} from '@gltf-transform/extensions'
import {prune,dedup,weld,simplify} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {FloatType} from 'three'
import sharp from 'sharp'
import {running,levels,refineFace} from '../research/people/pack.mjs'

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
// School uniform palette and repainting for the four child avatars. Painted
// regions keep the original fabric folds through luminance modulation; skin,
// shoes and hands are left untouched because they fall outside the garment
// islands.
const WHITE=[224,225,220],SKY=[140,184,220],NAVY=[29,43,72],MAROON=[104,26,40]
function paint(raw,rgb,box,test,target,contrast=.85){
  const {data,width:w,height:h,channels:ch}=raw
  const x0=Math.max(0,Math.floor(box[0]*w)),x1=Math.min(w,Math.ceil(box[2]*w))
  const y0=Math.max(0,Math.floor(box[1]*h)),y1=Math.min(h,Math.ceil(box[3]*h))
  const pixels=[]
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=(y*w+x)*ch,r=data[i],g=data[i+1],b=data[i+2]
    if(test&&!test(r,g,b,x/w,y/h))continue
    pixels.push([i,(0.299*r+0.587*g+0.114*b)/255])
  }
  if(!pixels.length)return
  const mu=pixels.reduce((s,p)=>s+p[1],0)/pixels.length
  for(const [i,lum] of pixels){
    const k=Math.min(1.18,Math.max(.52,1+contrast*(lum-mu)/Math.max(.12,mu)))
    for(let c=0;c<3;c++)data[i+c]=Math.min(255,Math.max(0,Math.round(target[c]*k)))
  }
}
function repaint(raw,name,texture){
  const isBody=/_body_color$/.test(texture),isHead=/_head_color$/.test(texture)
  if(!isBody&&!isHead)return
  if(name==='C01'&&isBody){
    paint(raw,null,[0,0,.325,.455],null,NAVY)
    paint(raw,null,[.675,0,1,.455],null,NAVY)
    const blue=(r,g,b)=>b-r>18&&b-g>4
    paint(raw,null,[0,.43,.31,.81],blue,WHITE)
    paint(raw,null,[.69,.43,1,.81],blue,WHITE)
    paint(raw,null,[.31,0,.69,.805],null,WHITE)
  }else if(name==='C02'&&isBody){
    // Only the cargo shorts are cloth; the rest of the legs are skin and are
    // covered by the tailored uniform trousers added in skin.js.
    paint(raw,null,[0,0,.32,.23],null,NAVY)
    paint(raw,null,[.68,0,1,.23],null,NAVY)
    const orange=(r,g,b)=>r>g*1.25&&r>b*1.45
    paint(raw,null,[.32,0,.68,.86],null,SKY)
    paint(raw,null,[0,.41,.32,.64],orange,SKY)
    paint(raw,null,[.68,.41,1,.64],orange,SKY)
  }else if(name==='C03'&&isBody){
    paint(raw,null,[0,.57,.32,1],null,NAVY,1)
    paint(raw,null,[.68,.57,1,1],null,NAVY,1)
    paint(raw,null,[.31,0,.69,.75],null,WHITE)
    paint(raw,null,[.31,.75,.69,.80],null,[224,224,218])
    paint(raw,null,[.31,.80,.69,.92],null,NAVY)
    paint(raw,null,[0,.28,.32,.51],null,WHITE,.5)
    paint(raw,null,[.68,.28,1,.51],null,WHITE,.5)
  }else if(name==='C03'&&isHead){
    // Blonde pigtails become the dark brown hair common in the valley.
    const hair=(r,g,b,u,v)=>{
      if(r<35||r>228||!(r>g*1.04&&g>b*1.03)||b>g*.72)return false
      const ex=(u-.5)/.235,ey=(v-.4)/.275
      return !(v>.19&&ex*ex+ey*ey<1&&r>150)
    }
    paint(raw,null,[0,0,1,1],hair,[56,39,27],.7)
  }else if(name==='C04'&&isBody){
    const green=(r,g,b)=>g>r*.95&&g>b*1.05
    paint(raw,null,[0,.655,.32,1],null,NAVY)
    paint(raw,null,[.68,.655,1,1],null,NAVY)
    paint(raw,null,[.32,0,.68,1],green,MAROON)
    paint(raw,null,[0,.36,.36,.67],green,MAROON)
    paint(raw,null,[.64,.36,1,.67],green,MAROON)
    // The hoodie hangs below the waist; let that hem merge into the navy
    // skirt and leggings instead of showing as a long maroon tunic.
    paint(raw,null,[.32,.79,.68,1],null,NAVY)
    paint(raw,null,[.32,0,.68,.15],null,NAVY)
  }else if(name==='C04'&&isHead){
    // Recolour the maroon hood to a navy school headscarf.
    paint(raw,null,[0,0,1,1],(r,g,b)=>r>g*1.45&&b>g*1.05,[36,48,74],.75)
  }
}
const children=[['C01','Male_Child_01.low'],['C02','Male_Child_02.low'],['C03','Female_Child_01.low'],['C04','Female_Child_02.low']]
async function processModel(from,name,width,hero=false,limit=Infinity){
  const gltf=await io.read(src+from+'.glb'),root=gltf.getRoot()
  gltf.setLogger(quiet)
  const pedestrian=/^([MF]\d\d|C\d\d)$/.test(name)
  for(const mesh of root.listMeshes()){
    // Bake a relaxed lid on the crowd before dropping all expression tracks.
    if(pedestrian)for(const prim of mesh.listPrimitives()){
      const pos=prim.getAttribute('POSITION')
      for(const [i,name] of (mesh.getExtras().targetNames??[]).entries()){
        if(!name.includes('EyeBlink'))continue
        const blink=prim.listTargets()[i]?.getAttribute('POSITION')
        if(blink)for(let j=0;j<pos.getCount();j++){
          const v=pos.getElement(j,[]),d=blink.getElement(j,[])
          v[1]+=.165*d[1];pos.setElement(j,v)
        }
      }
    }
    const keep=hero?mesh.getExtras().targetNames?.map((s,i)=>/EyeBlink|EyeSquint|MouthSmile|BrowInnerUp|JawOpen/.test(s)?i:-1).filter(i=>i>=0):null
    if(keep?.length){
      mesh.setWeights(keep.map(()=>0)).setExtras({targetNames:keep.map(i=>mesh.getExtras().targetNames[i])})
      for(const prim of mesh.listPrimitives())prim.listTargets().forEach((t,i)=>{if(!keep.includes(i))prim.removeTarget(t)})
      continue
    }
    mesh.setWeights([]);mesh.setExtras({})
    for(const prim of mesh.listPrimitives())for(const target of prim.listTargets())prim.removeTarget(target)
  }
  for(const node of root.listNodes())node.setWeights([])
  for(const anim of root.listAnimations()){
    if(!['idle','walk','talk','idle_look_around'].includes(anim.getName())){
      anim.dispose();continue
    }
    for(const c of anim.listChannels()){
      if(c.getTargetPath()==='translation'&& !['Bip01','Bip01 Pelvis'].includes(c.getTargetNode().getName())) c.dispose()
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
    if(name==='male'||name==='female')running(gltf,name)
  }
  for(const mat of root.listMaterials()){
    mat.setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null)
    if(!hero)mat.setNormalTexture(null)
    if(hero)mat.setNormalScale(.58)
    mat.setRoughnessFactor(.81).setMetallicFactor(0)
    for (const ext of mat.listExtensions())ext.dispose()
  }
  await gltf.transform(prune({keepLeaves:true,keepAttributes:true}),dedup())
  if(pedestrian)levels(gltf)
  if(hero)for(const mesh of root.listMeshes())for(const p of mesh.listPrimitives())if(/head/.test(p.getMaterial().getName()))refineFace(p)
  // Dozens of props stand along a street, so heavy source models are thinned out.
  const triangles=root.listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0)
  if(triangles>limit)await gltf.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:limit/triangles,error:.02}))
  for(const tex of root.listTextures()){
    const normal=hero&&root.listMaterials().some(m=>m.getNormalTexture()===tex)
    const body=hero&&root.listMaterials().some(m=>/body/.test(m.getName())&&m.getBaseColorTexture()===tex)
    const max=name==='hero'&&/opacity/.test(tex.getName())?768:normal?1024:hero&&!body?1024:width
    let img=decode(tex)
    if(/^C\d\d$/.test(name)){
      const raw=await img.removeAlpha().raw().toBuffer({resolveWithObject:true})
      repaint({data:raw.data,width:raw.info.width,height:raw.info.height,channels:raw.info.channels},name,tex.getName())
      img=sharp(raw.data,{raw:{width:raw.info.width,height:raw.info.height,channels:raw.info.channels}})
    }
    const data=await img.resize({width:max,height:max,fit:'inside',withoutEnlargement:true}).webp({quality:hero?(normal?80:89):80,effort:5}).toBuffer()
    tex.setImage(data).setMimeType('image/webp')
  }
  for (const ext of root.listExtensionsUsed())if(['KHR_texture_basisu','KHR_materials_specular','KHR_materials_emissive_strength'].includes(ext.extensionName))ext.dispose()
  if(root.listTextures().length)gltf.createExtension(EXTTextureWebP).setRequired(true)
  gltf.createExtension(EXTMeshoptCompression).setRequired(true)
  const bytes=await io.writeBinary(gltf)
  fs.writeFileSync(out+name+'.glb',bytes)
  console.log(name,Math.round(bytes.length/1024)+' KiB',root.listMeshes().reduce((n,m)=>n+m.listPrimitives().reduce((s,p)=>s+p.getIndices().getCount()/3,0),0),'triangles',root.listTextures().length+' maps')
}
// The close meshes share bind transforms and UV layouts with the light
// avatars. Only the face gets another colour map. Never duplicate clips,
// the hero's expression shapes, or an entire set of body textures.
async function closeModel(from,name){
  const file=from+'.high.glb',hero=name==='hero'
  const bytes=fs.existsSync(src+file)?fs.readFileSync(src+file):
    execFileSync('unzip',['-p',src+'rb-high.zip',file],{maxBuffer:16e6})
  const doc=await io.readBinary(bytes),root=doc.getRoot()
  doc.setLogger(quiet)
  const low=(await io.read(out+name+'.glb')).getRoot()
  for(const node of root.listNodes()){
    node.setWeights([])
    if(!node.getSkin())continue
    const match=low.listNodes().find(n=>n.getName()===node.getName())
    const joints=s=>s.listJoints().map(n=>n.getName()).join()
    if(!match||joints(match.getSkin())!==joints(node.getSkin()))throw Error(name+' skin order')
  }
  for(const mesh of root.listMeshes()){
    mesh.setWeights([]);mesh.setExtras({})
    for(const p of mesh.listPrimitives()){
      const mat=p.getMaterial(),part=mat.getName()
      for(const t of p.listTargets())p.removeTarget(t)
      // Keep the original cutouts, including their hand-fitted edges.
      if(/opacity/.test(part)){mesh.removePrimitive(p);continue}
      if(hero&&/body/.test(part))refineFace(p)
      const clean=doc.createMaterial(part)
      if(/head/.test(part)){
        const tex=mat.getBaseColorTexture()
        let img=decode(tex)
        if(name[0]==='C'){
          const {data,info}=await img.removeAlpha().raw().toBuffer({resolveWithObject:true})
          repaint({...info,data},name,tex.getName())
          img=sharp(data,{raw:info})
        }
        const image=await img.resize(hero?2048:1024).webp({quality:hero?91:80,effort:4}).toBuffer()
        clean.setBaseColorTexture(tex.setImage(image).setMimeType('image/webp'))
      }
      p.setMaterial(clean)
    }
  }
  await doc.transform(prune({keepLeaves:true,keepAttributes:true}),dedup())
  for(const ext of root.listExtensionsUsed())if(['KHR_texture_basisu','KHR_materials_specular','KHR_materials_emissive_strength'].includes(ext.extensionName))ext.dispose()
  doc.createExtension(EXTTextureWebP).setRequired(true)
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  const packed=await io.writeBinary(doc)
  fs.writeFileSync(out+name+'HD.glb',packed)
  console.log(name,packed.length)
}
async function sky(){
  const buf=fs.readFileSync(src+'sky.hdr')
  const {data,width,height}=new HDRLoader().setDataType(FloatType).parse(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength))
  const scaled=new Uint8Array(width*height*3)
  const channel=v=>Math.min(255,Math.round((v*(2.51*v+.03)/(v*(2.43*v+.59)+.14))**(1/2.2)*255))
  for(let i=0;i<width*height;i++)for(let c=0;c<3;c++)scaled[i*3+c]=channel(data[i*4+c]*1.45)
  await sharp(scaled,{raw:{width,height,channels:3}}).webp({quality:93}).toFile(out+'sky.webp')
}
const adults=['M07','M02','M08','M17','F03','F05','F08','M03','M14','M05','M15','F06','F14','F02']
const args=process.argv.slice(2)
const wants=task=>!args.length||args.includes(task)
if(wants('textures')){
 await sky()
 // surfaces.mjs builds materials.webp in register with the HD atlas.
 for(const name of ['living','shops','heritage','lanes']){
   if(!fs.existsSync(src+name+'.png'))continue
   const {width,height,size}=await sharp(src+name+'.png').webp({quality:89,effort:6}).toFile(out+name+'.webp')
   console.log(name,width,height,size)
 }
}
if(wants('people')){
 for(const kind of ['male','female'])await processModel('clips/rocketbox-anims-'+kind,kind)
 await processModel('Male_Adult_10.high','hero',2048,true)
 await processModel('Male_Adult_07.high','heroDenim',1536,true)
 await processModel('Female_Adult_12.high','heroHood',1536,true)
 for(const who of adults){
   await processModel((who[0]==='F'?'Female':'Male')+'_Adult_'+who.slice(1)+'.low',who,512)
 }
}
if(wants('children')||wants('people')){
 for(const [name,file] of children)await processModel(file,name,512)
}
if(wants('hd')||wants('people')){
  if(!wants('people'))await processModel('Male_Adult_10.high','hero',2048,true)
  await closeModel('Male_Adult_10','hero')
  for(const kind of adults)
    await closeModel((kind[0]==='F'?'Female':'Male')+'_Adult_'+kind.slice(1),kind)
  for(const [name,file] of children)await closeModel(file.replace('.low',''),name)
}
if(wants('props')){
 const props={'motor-scooter':'scooter','sport-motorcycle':'moto','city-bicycle':'cycle','delivery-scooter':'cargo','potted-alley-plants':'pots','potted-red-geranium':'flowers','hiking-backpack':'bag','pottery-stall':'pottery','street-food-stall-cart':'cart','cloth-merchants-stall':'cloth','crate-of-apples':'fruit','tied-burlap-sack':'sack','strangler-fig':'fig','grey-alder':'alder','banana-plant':'palm'}
 for(const [id,name] of Object.entries(props)){
   await processModel('props/'+id,name,['bag','fig','scooter','moto','pots','cart','cycle'].includes(name)?512:256,false,{fig:5500,alder:2000,palm:2200}[name]??3600)
 }
 fs.writeFileSync('assets/props.json',JSON.stringify(props,null,2))
}
