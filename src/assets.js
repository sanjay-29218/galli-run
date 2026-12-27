import {unzipSync} from 'fflate'
import {Texture,RepeatWrapping,LinearMipmapLinearFilter} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

function base64(s){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s)
  const raw=atob(s),u=new Uint8Array(raw.length)
  for(let i=0;i<u.length;i++)u[i]=raw.charCodeAt(i)
  return u
}
export async function loadAssets(){
  const payload=unzipSync(base64(GAME_ART))
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const models={},textures={}
  await Promise.all(Object.entries(payload).map(async([filename,bytes])=>{
    const [name,ext]=filename.split('.')
    if(ext==='glb'){
      models[name]=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
    }else{
      // Raw sRGB samples, addressed from the top left by the city shader.
      const img=await createImageBitmap(new Blob([bytes],{type:'image/webp'}),{colorSpaceConversion:'none'})
      const tex=new Texture(img)
      tex.flipY=false
      tex.minFilter=LinearMipmapLinearFilter
      tex.anisotropy=name==='materials'?8:4
      if(name==='sky')tex.wrapS=RepeatWrapping
      tex.needsUpdate=true
      textures[name]=tex
    }
  }))
  return {textures,models}
}
