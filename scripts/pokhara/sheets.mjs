// Isolated geometry and albedo inspection. No HTTP server, terrain, foliage or runtime shaders.
import {openBrowser} from '../headless.mjs'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
const out='checks/places/sheets'
mkdirSync(out,{recursive:true})
const browser=await openBrowser()
try{
  const page=await browser.newPage()
  page.on('pageerror',console.error)
  const source=await build({stdin:{contents:`
    import * as T from 'three'
    import * as sites from './src/pokhara/places/index.js'
    import * as examples from './scripts/pokhara/activity-scenes.js'
    const places={...sites,...examples}
    import {Batch} from './src/batch.js'
    window.lib={T,places,Batch}
  `,resolveDir:process.cwd()},bundle:true,write:false})
  await page.addScriptTag({content:source.outputFiles[0].text})
  const atlas=await sharp(readFileSync('assets/runtime/ground.webp')).resize(128).webp().toBuffer()
  const names=await page.evaluate(async url=>{
    const {T,places,Batch}=lib
    const texture=await new T.TextureLoader().loadAsync(url)
    texture.colorSpace=T.SRGBColorSpace
    texture.minFilter=T.LinearFilter
    texture.generateMipmaps=false
    const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})
    mat.onBeforeCompile=s=>{
      s.uniforms.tiles={value:texture}
      s.vertexShader='attribute vec3 tile; varying vec3 vTile;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTile=tile;')
      s.fragmentShader='uniform sampler2D tiles; varying vec3 vTile;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float layer=floor(vTile.x+.5);
        if(layer>=45. && layer<64. && layer!=56.) diffuseColor.rgb*=texture2D(tiles,vec2(fract(vTile.y),1.-(layer-45.+fract(vTile.z))/19.)).rgb;
        if(layer==64.)diffuseColor.rgb*=vec3(.14,.34,.46);
        if(layer==44.)diffuseColor.rgb*=vec3(.09,.36,.43);`)
    }
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(440,310)
    renderer.shadowMap.enabled=true
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,440/310,.1,2000)
    scene.background=new T.Color(0xbadcf5)
    const sun=new T.DirectionalLight(0xffeddd,2.4)
    sun.castShadow=true
    sun.shadow.mapSize.set(1024,1024)
    sun.shadow.bias=-.00025;sun.shadow.normalBias=.05
    const base=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshStandardMaterial({color:0x82916a}))
    base.rotation.x=-Math.PI/2
    base.position.y=-.06
    base.receiveShadow=true
    scene.add(base,sun,new T.HemisphereLight(0xe2efff,0xffdfbc,2.4))
    window.render=name=>{
      const p=places[name],r=p.radius,[x,z]=p.at
      const b=new Batch()
      p.draw(b,true)
      const g=new T.BufferGeometry(),a=new T.InterleavedBuffer(b.data.buffer.subarray(0,b.data.length),10)
      for(let i=0;i<a.array.length;i+=10){
        a.array[i]-=x;a.array[i+2]-=z
        for(let k=3;k<6;k++)a.array[i+k]**=2.2
      }
      for(const [key,off] of [['position',0],['color',3],['tile',6]])g.setAttribute(key,new T.InterleavedBufferAttribute(a,3,off))
      g.computeVertexNormals()
      g.computeBoundingBox()
      const mesh=new T.Mesh(g,mat)
      mesh.castShadow=mesh.receiveShadow=true
      scene.add(mesh)
      mesh.castShadow=!['landing','meadow','fountain'].includes(name)
      const h=g.boundingBox.max.y
      sun.position.set(75,130,62)
      Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,far:500})
      sun.shadow.camera.updateProjectionMatrix()
      base.position.y=name==='rowing'?-.01:-.06
      base.visible=!p.deep&&!['singh','pul'].includes(name)
      base.material.color.set(['tal','dock','rowing'].includes(name)?0x467b88:0x82916a)
      const [u,v]=p.stops[0],eye=[u-x,1.7+(p.floor?.(u,v)??0),v-z]
      const d=Math.max(r,h*.98)
      const shots=[[d*1.3,d*.83+h*.4,d*1.32],[-d,d*1.65,-d],eye]
      if(name==='shiva')shots[0]=[-23,15,34]
      if(name==='tal')shots[0]=[-4,9,8]
      if(name==='bind')shots[0]=[10,7,15]
      if(name==='dock')shots[0]=[-15,8,21]
      if(name==='bazaar')shots[0]=[27,9,12]
      if(name==='airport')shots[0]=[31,11,-43]
      const frames=shots.map((pos,i)=>{
        camera.position.set(...pos)
        const target=i!==1&&name==='tal'?[-20,3,-6.6]:i===2&&p.deep?[0,-2,0]:
          i===2&&name==='bus'?[0,2,31]:[0,i===2?Math.min(h*.38,eye[1]+Math.hypot(eye[0],eye[2])*.49):h*.38,0]
        camera.lookAt(...target)
        renderer.render(scene,camera)
        return renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]
      })
      scene.remove(mesh);g.dispose()
      const far=new Batch();p.draw(far,false)
      return {frames,counts:[b.data.length/30,far.data.length/30]}
    }
    return Object.keys(places)
  },'data:image/webp;base64,'+atlas.toString('base64'))
  for(const name of process.argv.length>2?process.argv.slice(2):names){
    const {frames,counts}=await page.evaluate(n=>render(n),name)
    console.log(name,...counts)
    await sharp({create:{width:1320,height:310,channels:3,background:'white'}})
      .composite(frames.map((s,i)=>({input:Buffer.from(s,'base64'),left:440*i,top:0}))).jpeg({quality:91}).toFile(out+'/'+name+'.jpg')
  }
}finally{await browser.close()}
