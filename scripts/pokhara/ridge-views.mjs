// Quick pictures of a hilltop on its real terrain, from any camera, without a build:
// photographed ground atlas, sun with shadows, stand-in trees and people.
//   node scripts/pokhara/ridge-views.mjs peace out.jpg ex,ey,ez tx,ty,tz [...]
// Cameras are metres from the place's centre; heights count from its own level.
import {openBrowser} from '../headless.mjs'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
const args=process.argv.slice(2),small=args.includes('--small')?args.splice(args.indexOf('--small'),1).length:0
const [name,out,...cams]=args,[W,H]=small?[480,320]:[760,500],cols=small?3:2
const browser=await openBrowser()
try{
  const page=await browser.newPage();page.on('pageerror',console.error);page.on('console',m=>console.log(m.text()))
  const source=await build({stdin:{contents:`
    import * as T from 'three'
    import * as sites from './src/pokhara/places/index.js'
    import {Batch} from './src/batch.js'
    import {rise,initTerrain} from './src/terrain.js'
    window.lib={T,sites,Batch,rise,initTerrain}`,resolveDir:process.cwd()},bundle:true,write:false,define:{'globalThis.POKHARA':'true'}})
  await page.evaluate(()=>{window.galliHasTerrain=true})
  await page.addScriptTag({content:source.outputFiles[0].text})
  const atlas=await sharp(readFileSync('assets/runtime/ground.webp')).resize(256).webp().toBuffer()
  const bin=readFileSync('data/pokhara/terrain.bin').toString('base64')
  const shots=[];for(let i=0;i+1<cams.length;i+=2)shots.push([cams[i],cams[i+1]].map(s=>s.split(',').map(Number)))
  const frames=await page.evaluate(async({url,bin,name,shots,W,H})=>{
    const {T,sites,Batch,rise,initTerrain}=lib
    initTerrain(Uint8Array.from(atob(bin),c=>c.charCodeAt(0)))
    const p=sites[name],[x,z]=p.at,zero=rise(x,z)+(p.floor?.(...p.stops[0])??0)+rise(...p.stops[0])-rise(x,z)
    const texture=await new T.TextureLoader().loadAsync(url);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
    const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.8})
    mat.onBeforeCompile=s=>{
      s.uniforms.tiles={value:texture}
      s.vertexShader='attribute vec3 tile; varying vec3 vTile;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTile=tile;')
      s.fragmentShader='uniform sampler2D tiles; varying vec3 vTile;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        float layer=floor(vTile.x+.5);
        if(layer>=45. && layer<64. && layer!=56.) diffuseColor.rgb*=texture2D(tiles,vec2(fract(vTile.y),1.-(layer-45.+fract(vTile.z))/19.)).rgb*(layer==50.?1.35:1.1);
        if(layer==64.)diffuseColor.rgb*=vec3(.3,.42,.5); if(layer==44.)diffuseColor.rgb*=vec3(.09,.36,.43);
        if(layer==30.||layer==27.)diffuseColor.rgb*=.8; if(layer==56.)diffuseColor.rgb*=1.25;`)
    }
    const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H);r.shadowMap.enabled=true
    const scene=new T.Scene(),cam=new T.PerspectiveCamera(52,W/H,.1,6000);scene.background=new T.Color(0xa9cdec);scene.fog=new T.Fog(0xb8d2e6,300,3500)
    const sun=new T.DirectionalLight(0xffedd8,2.6);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);sun.shadow.bias=-.0003;sun.shadow.normalBias=.06
    Object.assign(sun.shadow.camera,{left:-60,right:60,bottom:-60,top:60,far:400});scene.add(sun,sun.target,new T.HemisphereLight(0xdcebff,0xd8c6a8,2.1))
    const add=(b,cast=true)=>{const g=new T.BufferGeometry(),n=b.data.length,a=b.data.buffer.slice(0,n)
      for(let i=0;i<n;i+=10){a[i+1]+=rise(a[i],a[i+2])-zero;a[i]-=x;a[i+2]-=z;for(let k=3;k<6;k++)a[i+k]=Math.max(0,a[i+k])**2.2}
      const I=new T.InterleavedBuffer(a,10);for(const [k,o] of [['position',0],['color',3],['tile',6]])g.setAttribute(k,new T.InterleavedBufferAttribute(I,3,o))
      const N=new Float32Array(n/10*3);for(let i=0;i<n/10;i++){const w=a[i*10+9];if(w<1){N[i*3+1]=2;continue}const v=w-1,A=Math.floor(v/4096)/4094*2-1,B=(v%4096)/4094*2-1;let nx=A,nz=B,ny=1-Math.abs(A)-Math.abs(B);if(ny<0){nx=(1-Math.abs(B))*Math.sign(A||1);nz=(1-Math.abs(A))*Math.sign(B||1)}const l=Math.hypot(nx,ny,nz);N.set([nx/l,ny/l,nz/l],i*3)}
      g.computeVertexNormals();const M=g.attributes.normal;for(let i=0;i<n/10;i++)if(N[i*3+1]!==2)M.setXYZ(i,N[i*3],N[i*3+1],N[i*3+2])
      const m=new T.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;scene.add(m)}
    for(const s of p.sections??[p]){const b=new Batch();s.draw(b,true);if(b.data.length)add(b);console.log(name,s.part??'',b.data.length/30)}
    // Hillside, trees as soft crowns, people as pegs.
    const S=8,R=60,g=new T.PlaneGeometry(S*2*R,S*2*R,2*R,2*R);g.rotateX(-Math.PI/2);const q=g.attributes.position
    for(let i=0;i<q.count;i++)q.setY(i,rise(q.getX(i)+x,q.getZ(i)+z)-zero-.03);g.computeVertexNormals()
    const hill=new T.Mesh(g,new T.MeshStandardMaterial({color:0x6f8152,side:T.DoubleSide}));hill.receiveShadow=true;scene.add(hill)
    const size={pipal:[7,14],jacaranda:[4.5,11],bottlebrush:[2,6],silkoak:[3,17],pine:[2.6,18],ashoka:[1,9],camphor:[4,10],palm:[2,7],bamboo:[2.4,9],shrub:[.7,1.2],hedge:[.5,1],marigold:[.25,.5],rose:[.25,.5]}
    const green=new T.MeshStandardMaterial({color:0x4d6b35}),pink=new T.MeshStandardMaterial({color:0xd98a3a}),bark=new T.MeshStandardMaterial({color:0x6a5a48}),ball=new T.IcosahedronGeometry(1,1),tube=new T.CylinderGeometry(.12,.2,1,6)
    for(const [u,v,k,s=1,y] of p.trees??[]){const [w,h]=size[k],G=y??p.floor?.(u,v)??0,b=G+rise(u,v)-zero,m=new T.Mesh(ball,h<.6?pink:green);m.scale.set(w*s,h*s*(h<2?.5:.36),w*s);m.position.set(u-x,b+h*s*(h<2?.45:.64),v-z);m.castShadow=true;scene.add(m);if(h>2){const t=new T.Mesh(tube,bark);t.scale.set(1,h*s*.5,1);t.position.set(u-x,b+h*s*.25,v-z);scene.add(t)}}
    const cloth=[0xb23a3a,0x2f5a8e,0xd9b13a,0x3d7a57,0x7a4a8a],body=new T.CapsuleGeometry(.2,1.2,3,8)
    ;(p.visitors??[]).forEach((o,i)=>{const G=p.floor?.(o.x,o.z)??0,m=new T.Mesh(body,new T.MeshStandardMaterial({color:cloth[i%5]}));m.scale.y=o.seat?.75:1;m.position.set(o.x-x,G+rise(o.x,o.z)-zero+(o.seat?.62+(o.seat-.45):.8),o.z-z);m.castShadow=true;scene.add(m)})
    return shots.map(([e,t])=>{sun.target.position.set(...t);sun.position.set(t[0]+110,t[1]+120,t[2]+75);sun.target.updateMatrixWorld();cam.position.set(...e);cam.lookAt(...t);r.render(scene,cam);return r.domElement.toDataURL('image/jpeg',.93).split(',')[1]})
  },{url:'data:image/webp;base64,'+atlas.toString('base64'),bin,name,shots,W,H})
  await sharp({create:{width:cols*W,height:Math.ceil(frames.length/cols)*H,channels:3,background:'#111'}}).composite(frames.map((s,i)=>({input:Buffer.from(s,'base64'),left:i%cols*W,top:Math.floor(i/cols)*H}))).jpeg({quality:92}).toFile(out)
}finally{await browser.close()}
