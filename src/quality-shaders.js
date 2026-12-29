import {BufferGeometry,DepthTexture,Float32BufferAttribute,HalfFloatType,Mesh,Scene,ShaderMaterial,WebGLRenderTarget} from 'three'
const breathe=()=>globalThis.scheduler?.yield?.()??new Promise(r=>setTimeout(r,0))

// Every material that draws with the city's shader and so carries its LEVEL. Those of one
// family share a single `defines` object (floodMaterial, wheelMaterial).
// `wants(level)` gives the defines of a material that names its level otherwise (trees.js).
const family=new Map(),plain=level=>({LEVEL:level})
export const cityMaterial=(mat,wants=plain)=>{if(mat?.defines&&(wants!==plain||'LEVEL' in mat.defines))family.set(mat,wants);return mat}
const differs=(mat,want)=>Object.keys(want).some(k=>mat.defines[k]!==want[k])

// The shaders for another level are made with stand-ins while the city goes on being drawn
// with the old ones. The stand-ins stay, so both sets do, and going back costs nothing.
const ready=new Map()
export async function citySurface(renderer,scene,camera,level,{samples=0,post=false}={}){
  const all=()=>[...family].filter(([m,wants])=>differs(m,wants(level))).map(([m])=>m)
  const block=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(9,3))
  const float=renderer.extensions.has('EXT_color_buffer_float'),gl=renderer.getContext()
  // Of the same kind as the real picture: many drivers finish a shader only when it draws into one.
  const target=new WebGLRenderTarget(8,8,float?{type:HalfFloatType,samples:Math.min(4,samples),depthTexture:post?new DepthTexture(8,8):null}:{}),stage=new Scene()
  stage.matrixAutoUpdate=stage.matrixWorldAutoUpdate=false
  const key=m=>JSON.stringify({...m.defines,...family.get(m)(level)})+m.side+(m.customProgramCacheKey===ShaderMaterial.prototype.customProgramCacheKey?'':m.customProgramCacheKey())+m.fragmentShader.length+m.vertexShader.length
  try{
    // A place that comes into view in the meantime can bring one more.
    for(let missing;(missing=all().find(m=>!ready.has(key(m))));){
      const {vertexShader,fragmentShader,side,defines,uniforms,lights}=missing,name=key(missing)
      const mat=new ShaderMaterial({vertexShader,fragmentShader,side,uniforms,lights,defines:{...defines,...family.get(missing)(level)}})
      mat.onBeforeCompile=missing.onBeforeCompile;mat.customProgramCacheKey=missing.customProgramCacheKey
      const saved=renderer.getRenderTarget(),mesh=new Mesh(block,mat)
      mesh.frustumCulled=false
      let done
      renderer.setRenderTarget(target)
      try{done=renderer.compileAsync(mesh,camera,scene)}finally{renderer.setRenderTarget(saved)}
      // Without KHR_parallel_shader_compile three calls a program ready at once. The first
      // question about it would hold up the page until the driver is through: ask once a
      // fence behind it has passed.
      await Promise.all([done,passed(gl)])
      renderer.properties.get(mat).currentProgram?.getUniforms()
      if(float){
        stage.children=[mesh];renderer.setRenderTarget(target)
        try{renderer.render(stage,camera)}finally{renderer.setRenderTarget(saved);stage.children=[]}
        await passed(gl)
      }
      ready.set(name,mat)
      await breathe()
    }
  }finally{target.dispose();block.dispose()}
  const late=all(),wants=late.map(m=>family.get(m)(level))
  late.forEach((m,i)=>Object.assign(m.defines,wants[i]))
  for(const m of family.keys())m.needsUpdate=true
}
// Resolves when the graphics chip has done everything asked of it so far.
export async function passed(gl,limit=8000,step=12){
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  if(!fence)return
  gl.flush()
  try{
    const end=performance.now()+limit
    while(performance.now()<end){
      await new Promise(r=>setTimeout(r,step))
      const s=gl.clientWaitSync(fence,0,0)
      if(s!==gl.TIMEOUT_EXPIRED)return
    }
  }finally{gl.deleteSync(fence)}
}
// The same for what is made ready while the city is being drawn, within limits: a chip that is
// behind with its pictures answers late every time, and a hundred such waits would keep the
// street empty for half a minute. Three seconds in all, and a tenth of the time that goes by.
let spare=3000,counted=0
export async function settled(gl){
  const start=performance.now()
  spare=Math.min(3000,spare+(start-counted)*.1);counted=start
  if(spare<20)return
  await passed(gl,Math.min(400,spare),2)
  spare-=performance.now()-start
}
