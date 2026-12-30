import {BufferGeometry,DoubleSide,Float32BufferAttribute,Mesh,Scene,ShaderMaterial} from 'three'
import {vertex} from './surfaces.js'

// The city's shader is the dearest thing in the picture, and in a street most of what it
// paints is painted over by a nearer wall. Drawing the depth of the solid city first, with
// a shader that does nothing else, leaves it one surface per dot. Same picture, less work.
// Phones and Apple chips sort that out by themselves (tile memory), so they skip it.
export const paysOff=gpu=>!/apple|adreno|mali|powervr/i.test(gpu)
export function depthFirst(renderer,groups){
  const layer=STREET=>{
    const scene=new Scene()
    scene.matrixAutoUpdate=scene.matrixWorldAutoUpdate=false
    scene.overrideMaterial=new ShaderMaterial({vertexShader:vertex,fragmentShader:'void main(){}',side:DoubleSide,colorWrite:false,
      defines:STREET?{STREET:1}:{}})
    scene.overrideMaterial.name='depth-first'
    return scene
  }
  const block=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(9,3))
  const street=layer(true),plain=layer(false),own=ShaderMaterial.prototype.onBeforeCompile
  // Prayer wheels turn in the shader and crops are cut out of cards: those wait for the picture.
  const solid=m=>m?.defines&&'LEVEL' in m.defines&&m.isShaderMaterial&&!m.defines.CROPS&&m.fragmentShader.includes('sampleSheet')&&m.onBeforeCompile===own
  const lists=[street.children,plain.children]
  const add=o=>{if(o.visible&&o.isMesh&&solid(o.material))lists[o.material.defines.STREET?0:1].push(o)}
  return {
    // `uniforms` holds the terrain for meshes without a height of their own.
    share(uniforms){for(const s of [street,plain])s.overrideMaterial.uniforms=uniforms},
    // The depth pass draws to the same offscreen target as the city.
    // Compiling against the display creates a different colour-space key.
    warm(compile){return Promise.all([street,plain].map(s=>compile(new Mesh(block,s.overrideMaterial),s)))},
    render(camera){
      for(const list of lists)list.length=0
      for(const group of groups)if(group.visible)for(const o of group.children){
        if(o.isMesh)add(o)
        // Famous places hang in groups of their own.
        else if(o.visible)for(const m of o.children)add(m)
      }
      const clear=renderer.autoClear,target=renderer.getRenderTarget(),samples=target?.samples
      try{
        // three copies a smoothed picture and its depth out after every render(). Nothing is
        // painted yet: only the pass with the colours may do that.
        if(target)target.samples=0
        renderer.render(street,camera)
        renderer.autoClear=false
        if(plain.children.length)renderer.render(plain,camera)
      }finally{renderer.autoClear=clear;if(target)target.samples=samples}
    }
  }
}
