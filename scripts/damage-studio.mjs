// Hurt vehicles in a studio: the real models, materials, wounds and loose parts on a bare floor,
// without the city. Pictures in seconds where the whole page takes many minutes.
//   node scripts/damage-studio.mjs outDir [taxi,bus,hatch,…]
import {build} from 'esbuild'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {openBrowser} from './headless.mjs'
const out=process.argv[2]??'checks/damage',kinds=(process.argv[3]??'taxi,bus').split(',')
mkdirSync(out,{recursive:true})
const entry=`
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {three} from './src/three-kit.js'
import {receiveCityShadows,sunlight} from './src/sunlight.js'
import {terrainUniforms,terrainVertex} from './src/terrain.js'
import {LENS} from './src/lens.js'
import {fleetView} from './src/fleet-view.js'
import {CARS} from './src/car.js'
import {BOUNDS} from './src/vehicle-bounds.js'
import {damage} from './src/damage/index.js'
const v=(...a)=>({value:a.length>1?new T.Color(...a):a[0]})
let renderer,scene,camera,lit,view,hurt,ride,cars=[],textures={}
const link={audio:{play(){}},notify(){},touch:false}
const flat={level:()=>0,push:()=>null}
window.setup=async(w,h,packs,sheets)=>{
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(w,h);document.body.style.margin=0;document.body.append(renderer.domElement)
  window.faults=[]
  renderer.debug.onShaderError=(gl,p,a,b)=>faults.push(gl.getShaderInfoLog(a)+gl.getShaderInfoLog(b)+gl.getProgramInfoLog(p))
  scene=new T.Scene();scene.background=new T.Color(.42,.52,.63);camera=new T.PerspectiveCamera(38,w/h,.05,300)
  const sun=sunlight(renderer,false).uniforms;sun.sunDir.value.set(-.52,.62,-.6).normalize()
  const zero=new T.DataTexture(new Uint8Array(4),1,1);zero.needsUpdate=true
  lit={...sun,time:v(10),wet:v(0),night:v(0),damp:v(0),mist:v(0),rainfall:v(0),airAmount:v(0),afterDark:v(0),dusk:v(0),sunPower:v(0),
    direct:v(2.35,2.05,1.65),bounce:v(.62,.66,.74),skyTop:v(.4,.58,.9),cityFog:v(.6,.66,.72),sight:v(900),solarDir:sun.sunDir,
    beamCount:v(0),playerCar:v(false),evening:{value:{x:0,y:0,z:0,w:0,toArray:()=>[0,0,0,0]}},lightField:v(zero),fieldAt:{value:new T.Vector2()}}
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const art={textures,async loadModel(n){return loader.parseAsync(await (await fetch('/'+n+'.glb')).arrayBuffer(),'')},
    async loadTexture(n){
      const tex=new T.Texture(await createImageBitmap(await (await fetch('/'+n+'.webp')).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}))
      tex.flipY=false;tex.needsUpdate=true;if(n==='sky')tex.wrapS=T.RepeatWrapping
      return textures[n]=tex
    }}
  for(const s of sheets)await art.loadTexture(s)
  const fleet=[],pro=await fleetView.loadBodies(art,n=>packs.includes(n),async()=>{},async()=>{})
  for(const n of packs)if(/^fleet/.test(n))fleet.push(...(await art.loadModel(n.replace('.glb',''))).scene.children)
  const shape=(kind,x,z,h,colour)=>{const k=CARS[kind];return {kind,name:kind,x,z,heading:h,turn:Math.PI-h,fx:Math.sin(h),fz:-Math.cos(h),colour,l:k.length/2,w:k.width/2,hull:BOUNDS[kind],k,bike:false,speed:0,steer:0,spin:0,wait:0}}
  window.shape=shape
  const paints=new Proxy({},{get:()=>[]})
  const near=new T.Group();scene.add(near)
  view=fleetView(three,{terrainUniforms,terrainVertex,receiveCityShadows,LENS,clip:(x,a,b)=>Math.max(a,Math.min(b,x)),step:.4,shape,CARS,paints})(near,{fleet,pro,textures},lit,false,flat)
  const floor=new T.Mesh(new T.PlaneGeometry(120,120).rotateX(-Math.PI/2),receiveCityShadows(new T.MeshLambertMaterial({color:0x6d6a66}),lit));scene.add(floor)
  scene.add(new T.HemisphereLight(0xffffff,0x888888,1))
  hurt=damage(three,{lit,receive:receiveCityShadows,terrainVertex,terrainUniforms,index:flat,fx:{puff(){},burst(){}},cars:()=>cars,small:false,workshops:null,people:()=>1})
  scene.add(hurt.group)
  return {bodies:pro.map(p=>p.name),fleet:fleet.length}
}
const step=(dt,n=1)=>{for(let i=0;i<n;i++){lit.time.value+=dt;hurt.tick(dt,{pos:ride.pos,ride,speed:Math.abs(ride.v),y:0,airborne:false},link)}}
window.mount=(kind,colour)=>{
  ride={type:'car',kind,pos:[0,14],heading:0,course:0,v:0,steer:0,roll:0,pitch:0,throttle:0,fleet:{colour}};step(1/60)
  // A slide up to the camera leaves its marks.
  ride.v=9;ride.skid=.9
  for(let i=0;i<94;i++){ride.pos=[Math.sin(i*.05)*.35,14-i*.15];step(1/60)}
  ride.v=0;ride.skid=0;ride.pos=[0,0]
}
window.blows=(list,extra)=>{for(const b of list)hurt.hurt(...b);if(extra){const w=hurt.mine.w;for(const k in extra)w[k]=extra[k];w.version++}step(1/60,extra?.settle??20);return hurt.mine&&JSON.parse(JSON.stringify(hurt.mine.w))}
window.shoot=(eye,at,night=0)=>{
  lit.night.value=night;lit.afterDark.value=night
  camera.position.set(...eye);camera.lookAt(...at)
  view.player({...ride,steer:0,braking:false});view.update(cars,ride.pos)
  renderer.render(scene,camera)
  return {faults,gl:renderer.getContext().getError(),calls:renderer.info.render.calls}
}`
const js=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',target:['es2022'],loader:{'.mp3':'empty'},plugins:[{name:'bare',setup(b){
  b.onLoad({filter:/[\\/]src[\\/].*\.js$/},({path})=>path.includes('node_modules')?null:({contents:readFileSync(path,'utf8').replace(/^[ \t]*\/\/(?!!).*$/gm,''),loader:'js'}))
}}]})
const body={taxi:'cars-maya',hatch:'cars-chital',sedan:'cars-mayur',suv:'cars-sagar',jeep:'cars-pahad',pickup:'cars-gurans',micro:'cars-yatri',bus:'big-pipal',private:'big-neel'}
const paint={taxi:0xfafaf3,hatch:0xa4242a,sedan:0x22355c,suv:0xb4b9bc,bus:0x1661a8,tipper:0xb44528}
const packs=['fleet-city.glb','fleet-bus.glb','fleet-truck.glb','big-art.webp','cars-marks.webp']
for(const k of kinds)if(body[k])packs.push(body[k]+'.glb',body[k]+'-detail.webp')
const b=await openBrowser()
let bad=0
try{
  const p=await b.newPage({viewport:{width:900,height:560}})
  p.setDefaultTimeout(12e4)
  p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,600))})
  p.on('pageerror',e=>{bad++;console.error(e.stack)})
  // Answered from the disk inside the browser; nothing listens on a port.
  await p.route('http://studio/**',r=>{
    const n=new URL(r.request().url()).pathname.slice(1),file='assets/runtime/'+n
    return n&&existsSync(file)?r.fulfill({body:readFileSync(file)}):r.fulfill(n?{status:404}:{contentType:'text/html',body:'<!doctype html><div id="ride"></div>'})
  })
  await p.goto('http://studio/')
  await p.addScriptTag({content:js.outputFiles[0].text})
  console.log(JSON.stringify(await p.evaluate(a=>window.setup(900,560,...a),[packs.filter(n=>existsSync('assets/runtime/'+n)),['sky','car-signs-hd']])))
  for(const kind of kinds){
    const far=/bus|private|tipper/.test(kind)?2.1:1,shots=[['front',[-3.3,1.7,-4.3]],['left',[-4.9,1.45,.4]],['rear',[3.2,1.8,4.6]]]
    await p.evaluate(a=>window.mount(...a),[kind,paint[kind]])
    const snap=async(name,eye,at=[0,.7*far,0],night=0)=>{
      const r=await p.evaluate(a=>window.shoot(...a),[eye.map((n,i)=>i===1?n*(far>1?1.35:1):n*far),at,night])
      if(r.faults.length||r.gl){bad++;console.log(kind,name,JSON.stringify(r).slice(0,900))}
      await p.screenshot({path:`${out}/${kind}-${name}.jpg`,type:'jpeg',quality:88})
    }
    await snap('new',shots[0][1])
    // One light knock on a front corner, then a real one, a door and the tail.
    await p.evaluate(()=>window.blows([[.7,1,6]]));await snap('light',shots[0][1])
    const wound=await p.evaluate(()=>window.blows([[.75,1,15],[1,.1,9],[-.6,-1,11]],{scratch:[.7,.4,.9,.5],mud:.5,panes:[1,1,2,0],tyres:[1,0,0,0],bumper:[1,0],settle:90}))
    for(const [name,eye] of shots)await snap(name,eye)
    await snap('close',[-1.9,1.25,-2.9],[-.4,.65,-1.2])
    console.log(kind,JSON.stringify(wound))
  }
}finally{await b.close()}
process.exit(bad?1:0)
