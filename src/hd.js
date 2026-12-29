import {DataTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'

// The city shader has no spare samplers. Assemble the eight pairs off-screen
// in the existing materials slot. Only publish a completely mipmapped atlas.
export async function upgradeSurfaces(renderer,art,uniforms,nextFrame){
  const size=1088,side=size*4
  if(renderer.capabilities.maxTextureSize<side)return
  const atlas=new DataTexture(null,side,side)
  atlas.source.dataReady=false
  atlas.generateMipmaps=true
  atlas.mipmapsAutoUpdate=false
  atlas.magFilter=LinearFilter
  atlas.minFilter=LinearMipmapLinearFilter
  atlas.anisotropy=8
  atlas.needsUpdate=true
  const gl=renderer.getContext(),target=gl.TEXTURE_2D
  let decode=0,upload=0
  // The driver can otherwise charge a preceding shader compile to a
  // sub-image upload. Poll a fence across frames, always with zero timeout.
  let waitForGpu=true
  async function ready(){
    if(!waitForGpu)return nextFrame()
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(!fence)throw Error('No GPU fence')
    try{
      gl.flush()
      await nextFrame()
      // scheduler.yield() can jump ahead of the browser's GPU tasks in
      // fast QA. Give it a timer turn even in a background tab.
      const limit=performance.now()+2000
      for(let i=0;i<500&&performance.now()<limit;i++){
        const status=gl.clientWaitSync(fence,0,0)
        if(status===gl.WAIT_FAILED)throw Error('GPU not available')
        if(status!==gl.TIMEOUT_EXPIRED)return
        await new Promise(resolve=>setTimeout(resolve,4))
      }
      waitForGpu=false
    }finally{gl.deleteSync(fence)}
  }
  try{
    await nextFrame()
    let start=performance.now()
    renderer.initTexture(atlas)
    const handle=renderer.properties.get(atlas).__webglTexture
    if(!handle)throw Error('No HD texture storage')
    const init=performance.now()-start
    for(let i=0;i<8;i++){
      await nextFrame()
      const name='materials-hd'+i
      const begin=performance.now(),texture=art.loadTexture(name)
      decode=Math.max(decode,performance.now()-begin)
      const {image}=await texture
      delete art.textures[name]
      try{
        if(image?.width!==size||image.height!==size*2)throw Error('Missing '+name)
        // An ImageBitmap with UNPACK_SKIP_ROWS can still copy the whole
        // 9 MiB backing image per slice on ANGLE. Crop first, off-thread.
        const rows=size/4
        for(let y=0;y<image.height;y+=rows){
          const strip=await createImageBitmap(image,0,y,size,rows,{colorSpaceConversion:'none'})
          try{
            await ready()
            start=performance.now()
            renderer.state.bindTexture(target,handle)
            gl.texSubImage2D(target,0,(i%4)*size,(i>>2)*size*2+y,gl.RGBA,gl.UNSIGNED_BYTE,strip)
            upload=Math.max(upload,performance.now()-start)
          }finally{strip.close()}
        }
      }finally{image?.close()}
    }
    await ready()
    start=performance.now()
    renderer.state.bindTexture(target,handle)
    gl.generateMipmap(target)
    const mip=performance.now()-start
    const peak=Math.max(init,decode,mip,upload)
    await ready()
    const first=uniforms.materials.value
    uniforms.materials.value=art.textures.materials=atlas
    first.dispose()
    performance.mark('hd:surfaces',{detail:{peak,decode,init,upload,mip}})
  }catch(error){
    atlas.dispose()
    console.warn('Keeping opening materials',error)
  }
}
