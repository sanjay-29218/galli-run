import {Texture,DataArrayTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'
import {treeAssets} from './trees.js'
import {mapSheets} from './far-map.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// The haircuts come with the first player (scripts/build.mjs leaves them out of the opening).
let cuts
const haircuts=()=>globalThis.galliCuts&&(cuts??=(async()=>{
  const url=URL.createObjectURL(new Blob([await globalThis.galliInflate(await globalThis.galliBlob('haircuts'))],{type:'text/javascript'}))
  try{globalThis.galliCuts((await import(url)).tailorHair)}finally{URL.revokeObjectURL(url)}
})().catch(error=>{cuts=null;throw error}))
export const breathe=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
// Tall strips of square tiles share one texture array. Keep the decoded
// ImageBitmaps so WebGL2 can upload layers directly via texSubImage3D without
// a 2D canvas readback or a 43 MB Uint8Array copy.
async function layers(files,spare=0){
  const images=await Promise.all(files),n=images[0].width,h=images.reduce((a,b)=>a+b.height,0)
  const tex=new DataArrayTexture(null,n,n,h/n+spare)
  tex.wrapS=tex.wrapT=RepeatWrapping;tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.anisotropy=8;tex.source.dataReady=false;tex.needsUpdate=true
  tex.userData.strips=images;tex.userData.spare=h/n
  return tex
}
// Upload DataArrayTexture strips directly from ImageBitmap in small slices.
export async function uploadArrayTexture(renderer,tex,yieldFn=breathe){
  const strips=tex.userData.strips
  if(!strips)return
  delete tex.userData.strips
  renderer.initTexture(tex)
  const gl=renderer.getContext(),glTex=renderer.properties.get(tex).__webglTexture
  const n=tex.image.width
  renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,glTex)
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH,n)
  let layer=0,slice=performance.now()
  try{
    for(const img of strips){
      const count=img.height/n
      for(let i=0;i<count;i++){
        if(performance.now()-slice>3){
          gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
          gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)
          await yieldFn()
          renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,glTex)
          gl.pixelStorei(gl.UNPACK_ROW_LENGTH,n)
          slice=performance.now()
        }
        gl.pixelStorei(gl.UNPACK_SKIP_ROWS,i*n)
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer++,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,img)
      }
      img.close()
    }
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  }finally{
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)
  }
}
// Upload large 2D ImageBitmap textures in horizontal strips so a 2048x2304
// sheet like tree-leaves never stalls a 4x throttled frame.
export async function upload2DTexture(renderer,tex,yieldFn=breathe){
  const img=tex?.image
  if(!img||tex.isDataTexture||tex.isDataArrayTexture||tex.isData3DTexture||tex.isCompressedTexture||tex.flipY||
     !(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap)||img.width*img.height<524288){
    renderer.initTexture(tex)
    return
  }
  const gl=renderer.getContext()
  tex.source.dataReady=false
  renderer.initTexture(tex)
  const glTex=renderer.properties.get(tex).__webglTexture
  if(!glTex){tex.source.dataReady=true;return}
  const w=img.width,h=img.height,strip=256
  try{
    for(let y=0;y<h;y+=strip){
      if(y>0)await yieldFn()
      const rows=Math.min(strip,h-y)
      renderer.state.bindTexture(gl.TEXTURE_2D,glTex)
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,w)
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y)
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,w,rows,gl.RGBA,gl.UNSIGNED_BYTE,img)
      gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
      gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)
    }
    if(tex.generateMipmaps){
      await yieldFn()
      renderer.state.bindTexture(gl.TEXTURE_2D,glTex)
      gl.generateMipmap(gl.TEXTURE_2D)
    }
  }finally{
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0)
    tex.source.dataReady=true
  }
}
export async function loadAssets(opening,heroId='hero',onImages=null){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const models={},textures={}
  // A pack this device does without gives nothing; the caller goes on with its lighter model.
  const file=name=>(opening.files[name]??opening.lazy(name)).then(data=>{
    if(data==null)throw Error('No '+name)
    return data
  })
  const makeTexture=(name,img)=>{
    const tex=new Texture(img)
    tex.flipY=false;tex.minFilter=LinearMipmapLinearFilter
    tex.anisotropy=name==='materials'?8:4
    if(name==='sky')tex.wrapS=RepeatWrapping
    tex.needsUpdate=true
    return textures[name]=tex
  }
  const modelPromises={}
  const loadModel=name=>{
    if(models[name])return Promise.resolve(models[name])
    return modelPromises[name]??=Promise.all([file(name+'.glb').then(bytes=>loader.parseAsync(bytes,'')),/^hero/.test(name)&&haircuts()]).then(([model])=>{
      delete opening.files[name+'.glb']
      return models[name]=model
    }).catch(error=>{
      // Asked for again later, it may be there.
      delete modelPromises[name];delete opening.files[name+'.glb']
      throw error
    })
  }
  const loadTexture=name=>{
    if(textures[name])return Promise.resolve(textures[name])
    return file(name+'.webp').then(img=>makeTexture(name,img))
  }
  const loadTrees=()=>treeAssets({
    'tree-leaves.webp':file('tree-leaves.webp'),
    'tree-bark.webp':file('tree-bark.webp'),
    trees:opening.files.trees??opening.lazy('trees')
  })
  // Tier 1: only street textures and the active hero's rig/clips/bag.
  const streetTex=['sky','living','shops','lanes','heritage','materials']
  // land: room for the map of the city from above (far-map.js).
  const sheets=/*city*/globalThis.POKHARA?[0,0]:/*end*/mapSheets(matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<560)
  const ground=layers([file('ground.webp'),file('facades.webp')],sheets[0]*sheets[1]),relief=layers([file('relief.webp')])
  const anim=heroId==='heroHood'?'female':'male'
  // The welcome cards are photographs. Wait for Play or the mirror
  // before fetching a skinned model. QA and instant starts need it now.
  const heroModels=[anim,'bag']
  if(!opening.welcome||opening.requested)heroModels.push(heroId)
  const imagesReady=Promise.all([...streetTex.map(loadTexture),ground,relief]).then(async()=>{
    textures.ground=await ground;textures.relief=await relief
    performance.mark('open:images')
    onImages?.(textures)
  })
  await Promise.all([
    Promise.all(heroModels.map(loadModel)).then(()=>performance.mark('open:models')),
    imagesReady
  ])
  // Meshes are unpacked beside the game while it fills up, where workers are allowed.
  const helpers=n=>{try{if(globalThis.galliWorkers)MeshoptDecoder.useWorkers(n)}catch{}}
  return {textures,models,loadModel,loadTexture,loadTrees,helpers}
}
