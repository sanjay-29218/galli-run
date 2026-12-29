import * as T from 'three'
import {terrainVertex,terrainUniforms,rise} from './terrain.js'
import {crowdColorMaterial,weaveData} from './skin.js'

// Skeleton.update flags the palette even if the shadow and colour passes
// see exactly the same pose. Use Three's own matrix calculations and only
// dirty the texture if the float32 results differ. Leave rigs with their
// own revision tracking alone.
export function cachePalette(skeleton){
  const update=T.Skeleton.prototype.update
  if(skeleton.update!==update)return
  const pose=Object.create(skeleton)
  pose.boneTexture=null
  pose.boneMatrices=new Float32Array(skeleton.bones.length*16)
  skeleton.update=function(){
    if(!this.boneTexture||pose.boneMatrices.length!==this.bones.length*16)return update.call(this)
    update.call(pose)
    const next=pose.boneMatrices,old=this.boneMatrices
    for(let i=0;i<next.length;i++)if(next[i]!==old[i]){
      old.set(next)
      this.boneTexture.needsUpdate=true
      break
    }
  }
}

// The depth pass needs neither separate fabric materials nor a texture
// binding per head, coat and pair of shoes. Share the actual indexed LODs
// and poses. Three submits the visible ranges with WEBGL_multi_draw.
const vertexShader=`
#include <batching_pars_vertex>
${terrainVertex}
attribute vec4 skinIndex,skinWeight;
uniform highp sampler2D poses;
mat4 bone(int i){
  ivec2 p=ivec2((i&63)*4,i>>6);
  return mat4(texelFetch(poses,p,0),texelFetch(poses,p+ivec2(1,0),0),
    texelFetch(poses,p+ivec2(2,0),0),texelFetch(poses,p+ivec2(3,0),0));
}
void main(){
  mat4 world=getBatchingMatrix(getIndirectIndex(gl_DrawID));
  // The last row of each affine transform carries two matrix offsets.
  int base=int(world[0].w),bind=int(world[1].w);
  vec4 v=bone(bind)*vec4(position,1.);
  vec4 s=bone(base+int(skinIndex.x))*v*skinWeight.x
        +bone(base+int(skinIndex.y))*v*skinWeight.y
        +bone(base+int(skinIndex.z))*v*skinWeight.z
        +bone(base+int(skinIndex.w))*v*skinWeight.w;
  vec3 p=(world*vec4((bone(bind+1)*s).xyz,1.)).xyz;
  gl_Position=projectionMatrix*(viewMatrix*vec4(drape(p),1.));
}`

export function crowdDepth(renderer,scene,walkers){
  if(!renderer.extensions.has('WEBGL_multi_draw'))return
  const state=prepareCrowdDepth(walkers,null)
  if(!state)return
  for(const g of state.geos.keys())addCrowdGeo(state,g)
  for(const piece of state.pieces)addCrowdInstance(state,piece)
  return finishCrowdDepth(scene,state)
}
export async function crowdDepthAsync(renderer,scene,walkers,breathe,uniforms=null,known=null){
  if(!renderer.extensions.has('WEBGL_multi_draw'))return
  const state=prepareCrowdDepth(walkers,uniforms)
  if(!state)return
  let slice=performance.now()
  for(const g of state.geos.keys()){
    if(performance.now()-slice>3){await breathe();slice=performance.now()}
    addCrowdGeo(state,g)
  }
  for(const piece of state.pieces){
    if(performance.now()-slice>3){await breathe();slice=performance.now()}
    addCrowdInstance(state,piece)
  }
  if(state.color){
    await uploadColorArrays(renderer,state.color,breathe,known)
    for(const bucket of Object.values(state.color)){
      for(const g of bucket.geos.keys()){
        if(performance.now()-slice>3){await breathe();slice=performance.now()}
        addColorGeo(bucket,g)
      }
      for(const piece of bucket.pieces){
        if(performance.now()-slice>3){await breathe();slice=performance.now()}
        addColorInstance(bucket,piece,state.data)
      }
    }
  }
  return finishCrowdDepth(scene,state)
}
const FMT={position:Float32Array,skinWeight:Float32Array,skinIndex:Uint16Array}
const COLOR_FMT={position:Float32Array,normal:Float32Array,uv:Float32Array,skinWeight:Float32Array,skinIndex:Uint16Array}
const WEAVE_ORDER=['linen','dhaka','cane','brocade','check']

function buildColorBuckets(pieces,poses,uniforms){
  const buckets={}
  for(const part of ['BODY','FACE','CARDS','WARDROBE']){
    buckets[part]={part,pieces:[],geos:new Map(),maps:[],mapIndex:new Map(),verts:0,indices:0,mesh:null,texArray:null}
  }
  for(const piece of pieces){
    const info=piece.o.userData.batchInfo
    if(!info)continue
    const b=buckets[info.part]
    if(!b)continue
    piece.colorBucket=b
    piece.batchInfo=info
    if(info.part==='WARDROBE'){
      piece.layer=WEAVE_ORDER.indexOf(info.pattern)
    }else if(info.map){
      let layer=b.mapIndex.get(info.map)
      if(layer===undefined){
        layer=b.maps.length
        b.mapIndex.set(info.map,layer)
        b.maps.push(info.map)
      }
      piece.layer=layer
    }else continue
    const levels=piece.o.userData.levels
    for(const g of levels)if(!b.geos.has(g)){
      b.verts+=g.attributes.position.count;b.indices+=g.index.count;b.geos.set(g,0)
    }
    b.pieces.push(piece)
  }
  for(const [part,b] of Object.entries(buckets)){
    if(!b.pieces.length){delete buckets[part];continue}
    if(part==='WARDROBE'){
      const n=256,sorts=WEAVE_ORDER.length,packed=new Uint8Array(n*n*4*sorts)
      for(let i=0;i<sorts;i++)packed.set(weaveData(WEAVE_ORDER[i]).image.data,i*n*n*4)
      const tex=new T.DataArrayTexture(packed,n,n,sorts)
      tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
      tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
      b.texArray=tex
    }else{
      const n=part==='FACE'&&b.maps[0].image.width>512?1024:512
      const tex=new T.DataArrayTexture(null,n,n,b.maps.length)
      tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
      tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
      tex.generateMipmaps=true;tex.anisotropy=4;tex.source.dataReady=false;tex.needsUpdate=true
      b.texArray=tex
    }
    const mat=crowdColorMaterial(part,b.texArray,poses,uniforms)
    const mesh=new T.BatchedMesh(b.pieces.length,b.verts,b.indices,mat)
    mesh.name='crowd-color-'+part
    mesh.boundingSphere=new T.Sphere()
    mesh.matrixAutoUpdate=mesh.perObjectFrustumCulled=mesh.sortObjects=mesh.frustumCulled=mesh.visible=false
    b.mesh=mesh
  }
  return Object.keys(buckets).length?buckets:null
}
async function uploadColorArrays(renderer,buckets,breathe,known){
  const gl=renderer.getContext()
  for(const b of Object.values(buckets)){
    if(b.part==='WARDROBE'){
      await breathe()
      renderer.initTexture(b.texArray)
      known?.add(b.texArray)
      continue
    }
    await breathe()
    renderer.initTexture(b.texArray)
    const glTex=renderer.properties.get(b.texArray).__webglTexture,n=b.texArray.image.width
    if(!glTex)continue
    let slice=performance.now()
    for(let i=0;i<b.maps.length;i++){
      if(performance.now()-slice>3){await breathe();slice=performance.now()}
      let src=b.maps[i].image
      if(src.width!==n||src.height!==n){
        const c=document.createElement('canvas');c.width=c.height=n
        c.getContext('2d').drawImage(src,0,0,n,n)
        src=c
      }
      renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,glTex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,src)
    }
    await breathe()
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,glTex)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    b.texArray.source.dataReady=true
    known?.add(b.texArray)
  }
}
function addColorGeo(bucket,g){
  const part=new T.BufferGeometry().setIndex(g.index)
  const fmt=bucket.part==='WARDROBE'?{...COLOR_FMT,color:Float32Array}:COLOR_FMT
  for(const [name,Type] of Object.entries(fmt)){
    const a=g.attributes[name]
    if(!a)continue
    if(!a.normalized&&a.array instanceof Type)part.setAttribute(name,a)
    else{
      const out=new T.BufferAttribute(new Type(a.count*a.itemSize),a.itemSize)
      for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)out.setComponent(i,j,a.getComponent(i,j))
      part.setAttribute(name,out)
    }
  }
  bucket.geos.set(g,bucket.mesh.addGeometry(part))
}
function addColorInstance(bucket,piece,data){
  piece.colorId=bucket.mesh.addInstance(bucket.geos.get(piece.o.userData.levels[0]))
  bucket.mesh.setVisibleAt(piece.colorId,false)
  const info=piece.batchInfo,o=piece.meta*16
  // meta0: [layer, style, eyeU, eyeV]
  data[o]=piece.layer;data[o+1]=info.style??0;data[o+2]=info.eyeUv?.[0]??0;data[o+3]=info.eyeUv?.[1]??0
  // meta1: [dyeR/matColorR, G, B, 1 or for a man half of his stubble]
  const col=info.part==='WARDROBE'?info.matColor:info.dye
  data[o+4]=col?col.r:1;data[o+5]=col?col.g:1;data[o+6]=col?col.b:1;data[o+7]=info.man?.1:1
  // meta2: [pigmentR, G, B, stain + 2 (flat) or 4 (steps)]
  const pig=info.pigment
  data[o+8]=pig?pig[0]:1;data[o+9]=pig?pig[1]:1;data[o+10]=pig?pig[2]:1;data[o+11]=0
  piece.o.skeleton.skipTexture=true
}
// Who comes into the scene anew wears something else (`outfit`, set in people.js): the few people
// modelled should not be recognised by their jacket. Uniforms, robes and patterns stay as they are.
const COATS={
  men:[0x363c46,0x5b4a40,0x283b51,0x52575a,0x6b2f33,0x3f4a36,0x74563a,0x23262b,0x4b5f74,0x7d7468],
  women:[0xa13b43,0x467990,0x2c796f,0xb97937,0x885886,0x67734a,0x8d5052,0xcd927e,0x3d4f78,0x7c2f4c],
  wraps:[0xa3243e,0x236e6a,0x445580,0xb86837,0x622f59,0x666c45,0x7a3b2a,0x39465c,0x9c7a3c,0x8c4663]
}
const coat=new T.Color()
function redress(piece,w,data){
  const info=piece.batchInfo,o=piece.meta*16,n=w.outfit,wrap=info.part==='WARDROBE'
  if(w.child)return
  if(wrap?info.style===1:info.dye){
    // The kurta and its sleeves are one cloth.
    const list=wrap?COATS.wraps:w.kind==='F14'?null:w.gender==='male'?COATS.men:COATS.women
    // A wrap never in the colour index of what is under it.
    coat.setHex(list?list[(wrap?n*3+4:n)%10]:COATS.wraps[(n*3+4)%10]);data[o+4]=coat.r;data[o+5]=coat.g;data[o+6]=coat.b
  }
  if(info.man&&info.part==='FACE')data[o+7]=.49*((n*.7548777)%1)**1.6
  if(info.pigment){const tone=.93+.14*((n*.618034)%1);for(let k=0;k<3;k++)data[o+8+k]=info.pigment[k]*tone}
}

function prepareCrowdDepth(walkers,uniforms){
  const groups=[],geos=new Map(),rigs=new Map(),pieces=[]
  let verts=0,indices=0,size=0
  for(const w of walkers){
    const {root}=w
    const wPieces=[]
    root.traverse(o=>{
      if(!o.isSkinnedMesh||o.bindMode!==T.DetachedBindMode||!o.userData.levels||o.children.length)return
      const levels=o.userData.levels
      if(!levels.every(g=>g.index&&g.attributes.skinWeight&&!g.morphAttributes.position))return
      for(const g of levels)if(!geos.has(g)){
        verts+=g.attributes.position.count;indices+=g.index.count;geos.set(g,0)
      }
      const s=o.skeleton
      if(!rigs.has(s)){
        cachePalette(s)
        rigs.set(s,{offset:size,last:0,rev:-1})
        // Skeleton.computeBoneTexture pads its float array to a square.
        size+=Math.max(1,Math.ceil(Math.sqrt(s.bones.length)/2))**2*4
      }
      const piece={root,o,rig:rigs.get(s),bind:size,meta:size+2,id:0,colorId:-1,colorBucket:null,
        world:new T.Matrix4(),wRev:-1,cWRev:-1,vis:false,cVis:false,geometry:null,cGeometry:null}
      pieces.push(piece);wPieces.push(piece)
      size+=uniforms?3:2
    })
    if(wPieces.length)groups.push({w,root,pieces:wPieces})
  }
  if(!pieces.length)return null
  const height=Math.ceil(size/64),data=new Float32Array(height*1024)
  const poses=new T.DataTexture(data,256,height,T.RGBAFormat,T.FloatType)
  const material=new T.ShaderMaterial({vertexShader,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
    colorWrite:false,side:T.DoubleSide,uniforms:{...terrainUniforms,poses:{value:poses}}})
  material.allowOverride=false
  const mesh=new T.BatchedMesh(pieces.length,verts,indices,material)
  mesh.boundingSphere=new T.Sphere() // single sort key, culled piece by piece below
  mesh.matrixAutoUpdate=mesh.perObjectFrustumCulled=mesh.sortObjects=mesh.frustumCulled=mesh.visible=false
  const color=uniforms?buildColorBuckets(pieces,poses,uniforms):null
  return {groups,pieces,geos,data,poses,mesh,color,inv:new T.Matrix4()}
}
function addCrowdGeo({geos,mesh},g){
  const part=new T.BufferGeometry().setIndex(g.index)
  for(const [name,Type] of Object.entries(FMT)){
    const a=g.attributes[name]
    if(!a.normalized&&a.array instanceof Type)part.setAttribute(name,a)
    else{
      const out=new T.BufferAttribute(new Type(a.count*a.itemSize),a.itemSize)
      for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)out.setComponent(i,j,a.getComponent(i,j))
      part.setAttribute(name,out)
    }
  }
  geos.set(g,mesh.addGeometry(part))
}
function addCrowdInstance({geos,mesh,data,inv},piece){
  piece.id=mesh.addInstance(geos.get(piece.o.userData.levels[0]))
  mesh.setVisibleAt(piece.id,false)
  // Pedestrians have detached skeletons. Body movement changes the
  // world matrix, never these two transforms from the original bind.
  piece.o.bindMatrix.toArray(data,piece.bind*16)
  inv.copy(piece.o.bindMatrix).invert().toArray(data,piece.bind*16+16)
}
function finishCrowdDepth(scene,{groups,geos,data,poses,mesh,color}){
  poses.needsUpdate=true
  scene.add(mesh)
  const colorList=color?Object.values(color):[]
  for(const b of colorList)scene.add(b.mesh)
  const frustum=new T.Frustum(),proj=new T.Matrix4(),matrix=new T.Matrix4(),hidden=[],colorHidden=[]
  let frame=0
  function uploadRig(o,rig){
    if(rig.last===frame)return false
    rig.last=frame
    const s=o.skeleton
    s.update()
    const rigRev=s.rig?.userData.rev
    if(rigRev===undefined||rig.rev!==rigRev){
      const bones=s.boneMatrices,start=rig.offset*16
      if(rigRev!==undefined){
        data.set(bones,start);rig.rev=rigRev;return true
      }
      for(let i=0;i<bones.length;i++)if(data[start+i]!==bones[i]){
        data.set(bones,start);return true
      }
    }
    return false
  }
  function begin(projection){
    frustum.setFromProjectionMatrix(projection)
    const planes=frustum.planes
    frame++
    let dirty=false,any=false
    for(let g=0;g<groups.length;g++){
      const {root,pieces}=groups[g]
      if(!root.visible){
        for(let k=0;k<pieces.length;k++){
          const p=pieces[k]
          if(p.vis){p.vis=false;mesh.setVisibleAt(p.id,false)}
        }
        continue
      }
      // All skinned meshes of a walker share one bounding sphere in world space.
      const sx=root.position.x,sz=root.position.z
      const sy=root.position.y+rise(sx,sz)+(groups[g].w.dead?.32:.93)*root.scale.y
      const sr=1.18*Math.max(root.scale.x,root.scale.y,root.scale.z)
      let inView=true
      for(let j=0;j<6;j++){
        const pl=planes[j],n=pl.normal
        if(n.x*sx+n.y*sy+n.z*sz+pl.constant<-sr){inView=false;break}
      }
      const rootRev=root.userData.wRev
      for(let k=0;k<pieces.length;k++){
        const piece=pieces[k],{o,rig,bind,id}=piece
        const use=o.visible&&geos.has(o.geometry)
        const draw=use&&inView
        if(draw!==piece.vis){piece.vis=draw;mesh.setVisibleAt(id,draw)}
        if(use){hidden.push(o);o.visible=false}
        if(!draw)continue
        any=true
        if(uploadRig(o,rig))dirty=true
        if(rootRev!==undefined?piece.wRev!==rootRev:(!piece.geometry||!piece.world.equals(o.matrixWorld))){
          if(rootRev!==undefined)piece.wRev=rootRev
          else piece.world.copy(o.matrixWorld)
          matrix.copy(o.matrixWorld)
          matrix.elements[3]=rig.offset;matrix.elements[7]=bind
          mesh.setMatrixAt(id,matrix)
        }
        if(piece.geometry!==o.geometry){
          mesh.setGeometryIdAt(id,geos.get(o.geometry))
          piece.geometry=o.geometry
        }
      }
    }
    if(dirty)poses.needsUpdate=true
    mesh.visible=any
  }
  function end(){
    for(let i=0;i<hidden.length;i++)hidden[i].visible=true
    hidden.length=0;mesh.visible=false
  }
  function beginColor(camera){
    if(!colorList.length)return
    frustum.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const planes=frustum.planes
    frame++
    let dirty=false
    for(let i=0;i<colorList.length;i++)colorList[i].any=false
    for(let g=0;g<groups.length;g++){
      const {root,pieces}=groups[g]
      if(!root.visible){
        for(let k=0;k<pieces.length;k++){
          const p=pieces[k]
          if(p.cVis){p.cVis=false;p.colorBucket.mesh.setVisibleAt(p.colorId,false)}
        }
        continue
      }
      const sx=root.position.x,sz=root.position.z
      const sy=root.position.y+rise(sx,sz)+(groups[g].w.dead?.32:.93)*root.scale.y
      const sr=1.18*Math.max(root.scale.x,root.scale.y,root.scale.z)
      let inView=true
      for(let j=0;j<6;j++){
        const pl=planes[j],n=pl.normal
        if(n.x*sx+n.y*sy+n.z*sz+pl.constant<-sr){inView=false;break}
      }
      const rootRev=root.userData.wRev
      for(let k=0;k<pieces.length;k++){
        const piece=pieces[k],b=piece.colorBucket
        if(!b)continue
        const {o,rig,bind,meta,colorId}=piece
        const w=groups[g].w,state=(w.dead?.rest?w.dead.steps?4:2:0)+(w.stained?1:0),flag=meta*16+11
        if(data[flag]!==state){data[flag]=state;dirty=true}
        if(piece.outfit!==w.outfit){piece.outfit=w.outfit;redress(piece,w,data);dirty=true}
        const use=o.visible&&b.geos.has(o.geometry)
        const draw=use&&inView
        if(draw!==piece.cVis){piece.cVis=draw;b.mesh.setVisibleAt(colorId,draw)}
        if(use){colorHidden.push(o);o.visible=false}
        if(!draw)continue
        b.any=true
        if(uploadRig(o,rig))dirty=true
        if(rootRev!==undefined?piece.cWRev!==rootRev:(!piece.cGeometry||!piece.world.equals(o.matrixWorld))){
          if(rootRev!==undefined)piece.cWRev=rootRev
          else piece.world.copy(o.matrixWorld)
          matrix.copy(o.matrixWorld)
          matrix.elements[3]=rig.offset;matrix.elements[7]=bind;matrix.elements[11]=meta
          b.mesh.setMatrixAt(colorId,matrix)
        }
        if(piece.cGeometry!==o.geometry){
          b.mesh.setGeometryIdAt(colorId,b.geos.get(o.geometry))
          piece.cGeometry=o.geometry
        }
      }
    }
    if(dirty)poses.needsUpdate=true
    for(let i=0;i<colorList.length;i++)colorList[i].mesh.visible=colorList[i].any
  }
  function endColor(){
    for(let i=0;i<colorHidden.length;i++)colorHidden[i].visible=true
    colorHidden.length=0
    for(let i=0;i<colorList.length;i++)colorList[i].mesh.visible=false
  }
  return {begin,end,beginColor,endColor,colorMeshes:colorList.map(b=>b.mesh)}
}
