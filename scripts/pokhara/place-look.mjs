// Pictures of one place from chosen eyes, without a build. Flat ground, no city.
//   node scripts/pokhara/place-look.mjs name out.jpg [far] ex,ey,ez,tx,ty,tz ...
// Several places: repeat with "--" between them.
import {openBrowser} from '../headless.mjs'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import sharp from 'sharp'
const jobs=process.argv.slice(2).join('\n').split('\n--\n').map(s=>s.split('\n'))
const browser=await openBrowser()
try{
  const page=await browser.newPage()
  page.on('pageerror',console.error);page.on('console',m=>m.type()==='error'&&console.log(m.text()))
  const source=await build({stdin:{contents:`import * as T from 'three';import * as places from './src/pokhara/places/index.js';import {Batch} from './src/batch.js';window.lib={T,places,Batch}`,resolveDir:process.cwd()},bundle:true,write:false})
  await page.addScriptTag({content:source.outputFiles[0].text})
  const atlas=await sharp(readFileSync('assets/runtime/ground.webp')).resize(256).webp().toBuffer()
  await page.evaluate(async url=>{
    const {T}=lib,texture=await new T.TextureLoader().loadAsync(url)
    texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
    const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.85})
    mat.onBeforeCompile=s=>{
      s.uniforms.tiles={value:texture}
      s.vertexShader='attribute vec3 tile; varying vec3 vTile;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTile=tile;')
      s.fragmentShader='uniform sampler2D tiles; varying vec3 vTile;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float layer=floor(vTile.x+.5);
        if(layer>=45. && layer<64. && layer!=56.) diffuseColor.rgb*=texture2D(tiles,vec2(fract(vTile.y),1.-(layer-45.+clamp(fract(vTile.z),.01,.99))/19.)).rgb;
        if(layer==64.){vec2 g=abs(fract(vTile.yz)-.5);diffuseColor.rgb*=max(g.x,g.y)>.465?vec3(.75):vec3(.16,.27,.34);}
        if(layer>80.&&layer<89.)diffuseColor.rgb*=vec3(.2,.3,.38);
        if(layer==44.)diffuseColor.rgb*=vec3(.09,.36,.43);`)
    }
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(800,500);renderer.shadowMap.enabled=true
    const sky=new T.Color(0xbcd6ee),leaf={pine:0x2f5236,ashoka:0x3a6b33,palm:0x5d8a3e,bamboo:0x7c9a48,bottlebrush:0x4c6f3a,hedge:0x3f6c33,rose:0xb8455c,marigold:0xe39a2a}
    const size={pipal:[6,14],jacaranda:[4.5,11],bottlebrush:[2.5,6],silkoak:[3,17],pine:[3.2,18],ashoka:[1,9],camphor:[4.5,10],palm:[2.6,7],bamboo:[2.4,9],shrub:[.7,1.2],hedge:[.5,1],marigold:[.3,.5],rose:[.35,.5]}
    window.render=(name,near,shots)=>{
      const p=lib.places[name],[x,z]=p.at,b=new lib.Batch(),start=performance.now()
      p.draw(b,near);const ms=performance.now()-start
      const g=new T.BufferGeometry(),a=new T.InterleavedBuffer(b.data.buffer.slice(0,b.data.length),10)
      for(let i=0;i<a.array.length;i+=10){a.array[i]-=x;a.array[i+2]-=z;for(let k=3;k<6;k++)a.array[i+k]**=2.2}
      for(const [key,off] of [['position',0],['color',3],['tile',6]])g.setAttribute(key,new T.InterleavedBufferAttribute(a,3,off))
      g.computeVertexNormals()
      const scene=new T.Scene();scene.background=sky;scene.fog=new T.Fog(0xbcd6ee,300,2600)
      const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
      const base=new T.Mesh(new T.PlaneGeometry(6000,6000),new T.MeshStandardMaterial({color:p.water?0x4d7c80:0x7f8d62}));base.rotation.x=-Math.PI/2;base.position.y=-.03;base.receiveShadow=true;scene.add(base)
      const cone=new T.ConeGeometry(1,1,7).translate(0,.5,0),round=new T.IcosahedronGeometry(1,1),wood=new T.CylinderGeometry(.12,.18,1,6).translate(0,.5,0)
      for(const [u,v,kind,s=1,y=0,turn=0] of p.trees??[]){
        const [r,h]=size[kind]??[1,1],m=new T.MeshStandardMaterial({color:leaf[kind]??0x4d7a3a,flatShading:true}),o=new T.Mesh(kind==='hedge'?new T.BoxGeometry(1,1,.7).translate(0,.5,0):h<2||!['pine','ashoka'].includes(kind)?round:cone,m)
        if(kind==='hedge'){o.scale.setScalar(s);o.position.set(u-x,y,v-z);o.rotation.y=-turn}
        else if(o.geometry===cone){o.scale.set(r*s,h*s,r*s);o.position.set(u-x,y,v-z)}
        else{o.scale.set(r*s,(h<2?h/2:h*.3)*s,r*s);o.position.set(u-x,y+(h<2?h*.4:h*.68)*s,v-z);if(h>2){const t=new T.Mesh(wood,new T.MeshStandardMaterial({color:0x6b5640}));t.scale.set(s,h*.5*s,s);t.position.set(u-x,y,v-z);scene.add(t)}}
        o.castShadow=true;scene.add(o)
      }
      for(const v of p.visitors??[]){const o=new T.Mesh(new T.CapsuleGeometry(.22,1.2,3,8).translate(0,.85,0),new T.MeshStandardMaterial({color:0xc04a7a}));o.position.set(v.x-x,p.floor?.(v.x,v.z)??0,v.z-z);scene.add(o)}
      for(const [kind,u,v,h] of p.parked??[]){const w={bus:[2.5,3.1,10],scooter:[.6,1.1,1.8],moto:[.6,1.1,1.8]}[kind]??[1.7,1.5,4],o=new T.Mesh(new T.BoxGeometry(...w).translate(0,w[1]/2,0),new T.MeshStandardMaterial({color:0xd8d8d2}));o.position.set(u-x,0,v-z);o.rotation.y=Math.PI-h;scene.add(o)}
      const sun=new T.DirectionalLight(0xfff0dc,2.6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;scene.add(sun,sun.target,new T.HemisphereLight(0xdfeeff,0xd8c7a8,1.9))
      const camera=new T.PerspectiveCamera(50,1.6,.2,6000)
      const frames=shots.map(([ex,ey,ez,tx,ty,tz])=>{
        const R=Math.min(260,Math.max(30,Math.hypot(ex-tx,ez-tz)*1.1))
        sun.target.position.set(tx-x,0,tz-z);sun.position.set(tx-x-R*.8,R*1.5,tz-z+R*.9);Object.assign(sun.shadow.camera,{left:-R,right:R,bottom:-R,top:R,far:R*5});sun.shadow.camera.updateProjectionMatrix();sun.shadow.needsUpdate=true
        camera.position.set(ex-x,ey,ez-z);camera.lookAt(tx-x,ty,tz-z);renderer.render(scene,camera)
        return renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1]
      })
      g.dispose()
      return {frames,tris:b.data.length/30,ms:Math.round(ms)}
    }
  },'data:image/webp;base64,'+atlas.toString('base64'))
  for(const [name,out,...rest] of jobs){
    const far=rest[0]==='far';if(far)rest.shift()
    const {frames,tris,ms}=await page.evaluate(([n,near,s])=>render(n,near,s),[name,!far,rest.map(s=>s.split(',').map(Number))])
    console.log(name,far?'far':'near',tris,'triangles',ms,'ms');mkdirSync(dirname(out),{recursive:true})
    const c=Math.min(2,frames.length)
    await sharp({create:{width:800*c,height:500*Math.ceil(frames.length/c),channels:3,background:'white'}}).composite(frames.map((s,i)=>({input:Buffer.from(s,'base64'),left:800*(i%c),top:500*(i/c|0)}))).jpeg({quality:88}).toFile(out)
  }
}finally{await browser.close()}
