// The festivals on a bare stage in a real browser: the game's own light, shadows, terrain code and
// avatars and the real pack, on flat ground without the city, so that a machine without a graphics
// chip can draw it. Every shader of src/events must link, and there are pictures to look at.
//   GALLI_NAME=events GALLI_CMD='node scripts/events-stage.mjs checks/events/stage' ~/galli-away/slot
import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {openBrowser} from './headless.mjs'
const [out='checks/events/stage',names]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const entry=`
import {WebGLRenderer,Scene,PerspectiveCamera,HemisphereLight,DirectionalLight,Mesh,PlaneGeometry,MeshLambertMaterial,Vector2,Color,Vector4,DataTexture,DataArrayTexture,ACESFilmicToneMapping} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {terrainUniforms,terrainVertex,initTerrain} from './src/terrain.js'
import {sunlight,receiveCityShadows} from './src/sunlight.js'
import {atmosphere,headlights} from './src/light.js'
import {mapUniforms} from './src/far-map.js'
import {pedestrian,crowdClips} from './src/people.js'
import {limbs} from './src/life-pose.js'
import {T} from './src/events/load.js'
import {events} from './src/events/index.js'
export async function stage(files){
  initTerrain(new Uint8Array(2*384+567*384))
  const canvas=document.querySelector('canvas'),renderer=new WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true}),scene=new Scene(),people=new Scene(),city=new Scene(),camera=new PerspectiveCamera(58,canvas.width/canvas.height,.15,2600)
  renderer.setSize(canvas.width,canvas.height,false);renderer.autoClear=false
  people.matrixWorldAutoUpdate=false;scene.add(people)
  const white=new DataTexture(new Uint8Array([255,255,255,255]),1,1);white.needsUpdate=true
  // What the sky, the street lamps and the map of the city give the light in the game, empty here.
  const dab=(...c)=>{const t=new DataTexture(new Uint8Array(c),1,1);t.needsUpdate=true;return t},scans=new DataArrayTexture(new Uint8Array([90,90,90,255]),1,1,1);scans.needsUpdate=true;renderer.toneMapping=ACESFilmicToneMapping
  const shadow=sunlight(renderer,false),uniforms={...mapUniforms(1),scans:{value:scans},vapour:{value:dab(128,128,128,128)},lightField:{value:dab(0,0,0,0)},fieldAt:{value:new Vector2()},rainfall:{value:0},afterDark:{value:0},...terrainUniforms,...shadow.uniforms,...headlights().uniforms,density:{value:white},patchAt:{value:new Vector2()},living:{value:white},sunPower:{value:1},fogColor:{value:new Color()},wet:{value:0},night:{value:0},sight:{value:600},hero:{value:new Vector2()},lens:{value:new Vector4()},time:{value:0}}
  const ambient=new HemisphereLight(0xdfe9f7,0x9a8674,2.1),sun=new DirectionalLight(0xfff0d8,2.6);scene.add(ambient,sun)
  const lighting=atmosphere(uniforms,ambient,sun),lit={...uniforms,cityFog:uniforms.fogColor}
  const ground=receiveCityShadows(new MeshLambertMaterial({color:0x6d675f}),lit),city0=ground.onBeforeCompile
  // Only the game's own ground (surfaces.js) reads the shadows of people: this floor does the same.
  ground.onBeforeCompile=s=>{city0(s);const cut='float block=cityShade(actualWorld,geometricNormal);';if(!s.fragmentShader.includes(cut))throw Error('the floor has no shadows');s.fragmentShader=s.fragmentShader.replace(cut,'float block=max(cityShade(actualWorld,geometricNormal),peopleShade(actualWorld));')}
  ground.customProgramCacheKey=()=>'stage-floor'
  const floor=new Mesh(new PlaneGeometry(400,400,60,60).rotateX(-Math.PI/2),ground);floor.frustumCulled=false;scene.add(floor)
  const models={},loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  for(const [name,data] of Object.entries(files))models[name]=await loader.parseAsync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer,'')
  // One straight lane on open ground.
  const nodes=[[0,60],[0,-200]],lane={a:nodes[0],dx:0,dz:-260,d2:260*260,w:7,k:1,way:0,from:0,to:1,name:'Stage'},index={inside:()=>false,wet:()=>false,raised:()=>null,level:()=>0,lanesIn:(i,j)=>i===0&&j===0?[lane]:[],nearest:()=>null}
  const world=events({T,terrainUniforms,terrainVertex,receiveCityShadows,pedestrian,crowdClips,limbs,scene,people,index,nodes,edges:[new Map([[1,{metres:260}]]),new Map([[0,{metres:260}]])],small:false,uniforms,models,lit,notify(){},warm:async g=>{scene.add(g);renderer.compile(scene,camera);scene.remove(g)},
    traffic:()=>({park:(kind,x,z,heading)=>null,inspect:()=>[]}),animals:()=>null,blocked:()=>false,sky:{now:()=>({}),set(){}}})
  await world.warm(()=>Promise.resolve())
  return {gl:renderer.getContext(),show(what,hour,at,eye,to,seconds){
    lighting.setTime(hour,'paused',true);for(let i=0;i<3;i++)lighting.tick(.1,i)
    const c={pos:at,look:[0,-1],ride:null,hour,month:7,job:{at:null},air:false};let e=null
    world.plan.clear();for(let i=0;i<3;i++)world.update(.05,{...c,air:true})
    if(what[0]==='!'){world.choose(null);c.job=null;e=world.now(what.slice(1));c.job={at:null}}else world.choose(what)
    for(let t=0;t<seconds;t+=.05)world.update(.05,c)
    for(let i=0;i<9000&&world.inspect().casts.some(s=>/…/.test(s));i++)world.update(.001,c);world.update(.001,c)
    if(e){const q=world.plan.active.find(q=>q.kind===e.kind)??{x:e.at[0],z:e.at[1]};eye=[q.x+2.6,2.1,q.z-(what==='!wedding'?13:9)];to=[q.x,1.2,q.z]}
    camera.position.set(...eye);camera.lookAt(...to);camera.updateMatrixWorld();floor.position.set(at[0],0,at[1]);floor.updateMatrixWorld()
    const start=performance.now();shadow.refresh(city,people,[to[0],to[2]],true,true)
    renderer.setRenderTarget(null);renderer.setClearColor(uniforms.fogColor.value,1);renderer.clear();renderer.render(scene,camera)
    const px=new Uint8Array(4);renderer.getContext().readPixels(0,0,1,1,6408,5121,px)
    const m=renderer.info.memory;return {ms:Math.round(performance.now()-start),calls:renderer.info.render.calls,tris:renderer.info.render.triangles,programs:renderer.info.programs.length,geometries:m.geometries,textures:m.textures,...world.inspect()}
  }}
}`
const js=await build({stdin:{contents:entry,resolveDir:process.cwd()},write:false,bundle:true,format:'iife',globalName:'Stage',target:['es2022'],logLevel:'error',loader:{'.mp3':'empty'},plugins:[{name:'comments',setup(b){
  b.onLoad({filter:/[\\/]src[\\/].*\.js$/},({path})=>({contents:readFileSync(path,'utf8').replace(/^[ \t]*\/\/(?!!).*$/gm,''),loader:'js'}))}}]})
const files=Object.fromEntries(['male','female','M07','M14','F03','F05','F08','F14','C01','C02','C03','C04'].map(n=>[n,readFileSync(`assets/runtime/${n}.glb`).toString('base64')]))
writeFileSync(out+'/stage.html',`<!DOCTYPE html><meta charset=utf-8><canvas width=960 height=560></canvas><script>globalThis.galliHasTerrain=true;globalThis.galliLevel=2</script><script>${js.outputFiles[0].text.replaceAll('</script','<\\/script')}</script><script>globalThis.files=${JSON.stringify(files)}</script>`)
if(process.env.BUILD_ONLY){console.log('Stage built');process.exit()}
const shows={wedding:['!wedding',12,[0,-20],null,null,14],indra:['indra',16.5,[-240,226],[-217,2.4,243],[-207,2,250],14],shivaratri:['shivaratri',19.4,[3800,-506],[3800,2.2,-503],[3806.5,.8,-497],6],powercut:['!powercut',20,[0,-20],null,null,5],
  rato:['rato',16,[1206,3527],[1222,2.4,3538],[1197,7,3523],10],bisket:['bisket',16.5,[11862,3856],[11872,3,3858],[11858,3,3847],10],holi:['holi',11.5,[-196,256],[-193,2.6,255],[-203,1.6,246],8],losar:['losar',9,[5213,-1671],[5214,2.4,-1668.5],[5226,1,-1671],6],dashain:['dashain',10.5,[640,425],[650,2.6,424],[640,3,410],8],buddha:['buddha',7,[-1530,-928],[-1526,2.2,-922],[-1545,1.4,-931],8]}
const b=await openBrowser();let bad=0
try{
  const p=await b.newPage({viewport:{width:960,height:560}});p.setDefaultTimeout(500000)
  p.on('console',m=>{if(['warning','error'].includes(m.type())){if(m.type()==='error'||/INVALID/.test(m.text()))bad++;if(bad>12||/GPU stall/.test(m.text()))return;console.log(m.type(),m.text().slice(0,2500))}});p.on('pageerror',e=>{bad++;console.log('PAGE ERROR',e.stack?.slice(0,900))})
  await p.goto(pathToFileURL(resolve(out+'/stage.html')).href);await p.evaluate(async()=>{globalThis.show=await Stage.stage(files)});console.log('Stage stands')
  for(const name of (names??Object.keys(shows).join()).split(',')){
    const info=await p.evaluate(a=>show.show(...a),shows[name]);console.log(name,JSON.stringify(info).slice(0,420));await p.locator('canvas').screenshot({path:`${out}/${name}.jpg`,type:'jpeg',quality:86})
  }
  const error=await p.evaluate(()=>show.gl.getError());if(error){bad++;console.log('GL error',error)}
}finally{await b.close()}
console.log(bad?bad+' WRONG':'Events stage passed.');process.exitCode=bad?1:0
