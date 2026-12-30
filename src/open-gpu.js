import {BufferGeometry,Float32BufferAttribute,Mesh,WebGLRenderTarget} from 'three'
import {breathe,uploadArrayTexture,upload2DTexture} from './assets.js'
import {rise} from './terrain.js'
import {rehearse} from './rehearse.js'
import {settled} from './quality-shaders.js'

const TEX_KEYS=['map','alphaMap','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap','bumpMap']

function collectTextures(root,known){
  const found=[]
  const add=v=>{
    if(v?.isTexture&&!v.isRenderTargetTexture&&!v.isDepthTexture&&!known.has(v)){
      known.add(v);found.push(v)
    }
  }
  root.traverse(o=>{
    for(const m of [o.material].flat())if(m&&!known.has(m)){
      known.add(m)
      for(const k of TEX_KEYS)add(m[k])
      if(m.uniforms)for(const u of Object.values(m.uniforms))add(u?.value)
    }
  })
  return found
}

async function uploadTextures(renderer,list,sliceMs=4,yieldFn=breathe){
  let turn=performance.now()
  for(const texture of list){
    await yieldFn()
    if(performance.now()-turn>sliceMs)turn=performance.now()
    if(texture.userData?.strips)await uploadArrayTexture(renderer,texture,yieldFn)
    else await upload2DTexture(renderer,texture,yieldFn)
  }
}

async function reflectPrograms(renderer,sliceMs=4,yieldFn=breathe){
  let slice=performance.now()
  for(const program of renderer.info.programs){
    if(program._reflected)continue
    program.getUniforms()
    program._reflected=true
    if(performance.now()-slice>sliceMs){await yieldFn();slice=performance.now()}
  }
}

// Prepare only the near blocks visible in the first picture while the driver
// links programs. Farther 256 m tiles stream in right after frame 1.
export async function prepareBlocks(city,camera,small,initial){
  const view=camera.clone(),{state,menu}=initial
  view.aspect=innerWidth/innerHeight
  view.fov=57+(view.aspect<.85?9:0)
  view.updateProjectionMatrix()
  let title=menu()
  do{
    const [x,z]=title?(/*city*/globalThis.POKHARA?[-1120,493]:/*end*/[-321,277]):state.pos
    const h=rise(x,z)+state.y
    /*city*/if(globalThis.POKHARA&&title){
      view.position.set(x,25+rise(x,z),z)
      view.lookAt(-1130,32+rise(-1130,160),160)
    }else /*end*/if(title){
      view.position.set(x,18+rise(x,z),z)
      view.lookAt(-298,8+rise(-298,204),204)
    }else{
      const dx=Math.sin(-1.07),dz=-Math.cos(-1.07)
      view.position.set(x-4.7*dx,h+2.45,z-4.7*dz)
      view.lookAt(x+5*dx,h+1.12,z+5*dz)
    }
    const reach=80
    const focus=[x,z]
    while(city.update(view,focus,false,reach,6)){
      await breathe()
      if(title&&!menu())break
    }
    if(!title||menu())break
    title=false
  }while(true)
  performance.mark('open:blocks')
}

// Start uploading decoded street textures as soon as images arrive so GPU
// transfers overlap with map indexing, GLB parsing and scene construction.
export function startTextureUploads(renderer,textures,known=new Set()){
  const done=(async()=>{
    for(const texture of Object.values(textures)){
      if(known.has(texture))continue
      known.add(texture)
      await breathe()
      if(texture.userData?.strips)await uploadArrayTexture(renderer,texture)
      else renderer.initTexture(texture)
    }
    performance.mark('open:uploads')
  })()
  return {done,known}
}

// The street is drawn into a linear target. Compiling against the sRGB canvas
// instead would leave us waiting on a second set of programs at the first draw.
export function warmGraphics(renderer,scene,camera,materials,textures,passes,shadows,preupload=null){
  const target=new WebGLRenderTarget(1,1),known=preupload?.known??new Set()
  function compile(group,owner=scene){
    const previous=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    try{return renderer.compileAsync(group,camera,owner)}
    finally{renderer.setRenderTarget(previous)}
  }
  // Start linking the big street programs before any blocks have been meshed.
  // Three keys programs by the attributes too, so the stand-in needs a position.
  const block=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(9,3))
  const street=Promise.all([compile(new Mesh(block,materials)),passes(compile)])
  const uploads=preupload?preupload.done:startTextureUploads(renderer,textures,known).done
  async function initial(){
    performance.mark('open:actors')
    const colour=compile(scene)
    await breathe()
    const sh=shadows()
    await breathe()
    await Promise.all([street,uploads,colour,sh,uploadTextures(renderer,collectTextures(scene,known),4)])
    performance.mark('open:shaders')
  }
  async function finish(extraTextures=[]){
    try{
      const found=[...extraTextures.filter(t=>t&&!known.has(t)),...collectTextures(scene,known)]
      for(const t of extraTextures)if(t)known.add(t)
      const late=Promise.all([compile(scene),shadows()])
      await uploadTextures(renderer,found,4)
      await late
      performance.mark('open:late')
      await reflectPrograms(renderer,4)
      performance.mark('open:uniforms')
    }finally{target.dispose()}
  }
  return {initial,finish,known}
}

// Warm a deferred Tier 2 group off-scene before attaching it so no textures
// upload or shader programs link during live frames.
export async function warmSubtree(renderer,scene,camera,group,shadows,known,yieldFn=breathe){
  await uploadTextures(renderer,collectTextures(group,known),3,yieldFn)
  await yieldFn()
  const target=new WebGLRenderTarget(1,1)
  try{
    const pieces=group.children.length>1?group.children:[group]
    const pending=[],parallel=renderer.extensions.has('KHR_parallel_shader_compile')
    let slice=performance.now(),made=renderer.info.programs.length
    for(const piece of pieces){
      if(performance.now()-slice>3){await yieldFn();slice=performance.now()}
      const previous=renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      try{pending.push(renderer.compileAsync(piece,camera,scene))}
      finally{renderer.setRenderTarget(previous)}
      if(shadows)pending.push(shadows(piece))
      // A driver that cannot compile beside the game gets one piece at a time.
      if(!parallel&&renderer.info.programs.length>made){made=renderer.info.programs.length;await settled(renderer.getContext())}
    }
    await Promise.all(pending)
    await reflectPrograms(renderer,3,yieldFn)
    await rehearse(renderer,scene,camera,group,yieldFn)
  }finally{target.dispose()}
}
