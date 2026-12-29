import {DepthTexture,HalfFloatType,Scene,WebGLRenderTarget} from 'three'
import {Q} from './quality.js'
import {settled} from './quality-shaders.js'

// Linking a shader is not all: buffers go to the graphics chip, and many drivers finish a
// shader for good, when something is first drawn. Draw every new thing once ahead of time, a
// few at a time, into a picture of eight by eight dots nobody sees, of the same kind as the real one.
const looks=new WeakSet()
let stage=null,samples=-1
export async function rehearse(renderer,scene,camera,group,yieldFn){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return
  if(samples!==Q.samples){
    stage?.dispose();samples=Q.samples
    stage=new WebGLRenderTarget(8,8,{type:HalfFloatType,samples:Math.min(4,samples),depthTexture:Q.post?new DepthTexture(8,8):null})
  }
  const set=new Scene(),lights=scene.children.filter(o=>o.isLight),list=[]
  set.matrixAutoUpdate=set.matrixWorldAutoUpdate=false
  group.traverse(o=>{if((o.isMesh||o.isSprite||o.isPoints||o.isLine)&&!o.isBatchedMesh&&!o.skeleton?.skipTexture&&o.material)list.push(o)})
  // One of each shape and material is enough.
  const seen=new Set()
  let slice=performance.now()
  for(const o of list){
    const key=o.geometry.id+':'+[o.material].flat().map(m=>m.id).join()+(o.isSkinnedMesh?o.skeleton?.uuid:'')
    if(seen.has(key))continue
    seen.add(key)
    const g=o.geometry,saved=[o.visible,o.frustumCulled,o.count,g.instanceCount,renderer.getRenderTarget(),renderer.autoClear]
    set.children=[...lights,o]
    try{
      o.visible=true;o.frustumCulled=false
      if(o.isInstancedMesh&&!o.count)o.count=1
      if(g.isInstancedBufferGeometry&&!g.instanceCount)g.instanceCount=1
      renderer.setRenderTarget(stage);renderer.render(set,camera)
    }finally{
      ;[o.visible,o.frustumCulled]=saved
      if(o.isInstancedMesh)o.count=saved[2]
      if(g.isInstancedBufferGeometry)g.instanceCount=saved[3]
      renderer.setRenderTarget(saved[4]);renderer.autoClear=saved[5];set.children=[]
    }
    // The first with a shader is where the driver works: let it finish before the next.
    const look=renderer.properties.get([o.material].flat()[0]).currentProgram
    if(look&&!looks.has(look)){looks.add(look);await settled(renderer.getContext());slice=performance.now()}
    else if(performance.now()-slice>3){await yieldFn();slice=performance.now()}
  }
}
