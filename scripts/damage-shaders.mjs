// Compiles every vehicle material that carries damage, on a blank page without the city,
// and prints what the compiler says about a faulty one. Seconds, any machine.
import {build} from 'esbuild'
import {openBrowser} from './headless.mjs'
const entry=`
import * as T from 'three'
import {three} from './src/three-kit.js'
import {receiveCityShadows} from './src/sunlight.js'
import {terrainUniforms,terrainVertex} from './src/terrain.js'
import {LENS} from './src/lens.js'
import {fleetView} from './src/fleet-view.js'
import {proBikes} from './src/bikes-pro.js'
import {CARS} from './src/car.js'
import {tyreMarks} from './src/damage/marks.js'
import {looseBits} from './src/damage/bits.js'
window.check=level=>{
  globalThis.galliLevel=level
  const tex=new T.Texture(),lit={time:{value:0},wet:{value:0},night:{value:0}}
  const body=(name,tint=4)=>{
    const g=new T.BoxGeometry(1.7,1.4,3.9,2,2,2),n=g.attributes.position.count
    for(const [k,s] of [['color',tint],['_rig',4]])g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*s),s))
    const m=new T.Mesh(g);m.name=name;return m
  }
  const gl=document.createElement('canvas').getContext('webgl2'),renderer=new T.WebGLRenderer({canvas:gl.canvas,context:gl})
  const out=[],camera=new T.PerspectiveCamera()
  const test=(what,fill)=>{
    const scene=new T.Scene();fill(scene)
    scene.traverse(o=>{o.visible=true;if(o.isInstancedMesh)o.count=1})
    const had=new Set(renderer.info.programs);renderer.compile(scene,camera)
    for(const p of renderer.info.programs){
      if(had.has(p))continue
      const ok=gl.getProgramParameter(p.program,gl.LINK_STATUS),notes=[]
      if(!ok)for(const s of [p.vertexShader,p.fragmentShader]){
        const log=gl.getShaderInfoLog(s)
        if(!log)continue
        const lines=gl.getShaderSource(s).split('\\n')
        for(const [,at] of log.matchAll(/ERROR: 0:(\\d+)/g))notes.push(at+': '+lines[at-1].trim())
        notes.unshift(log.trim())
      }
      if(!ok)notes.push(gl.getProgramInfoLog(p.program))
      out.push({what,ok,notes:notes.join('\\n')})
    }
  }
  const view=fleetView(three,{terrainUniforms,terrainVertex,receiveCityShadows,LENS,clip:(x,a,b)=>Math.max(a,Math.min(b,x)),step:.4,shape(){},CARS,paints:{}})
  const textures={sky:tex,'car-signs':tex,'car-signs-hd':tex,'cars-marks':tex,'big-art':tex},meta={door:[.8,.7,.3],screen:[0,1,0]}
  const model=(name,large)=>({name,large,meta,detail:tex,meshes:[0,1,2,3].flatMap(l=>[body(name+'_'+l),body(name+'_'+l+'g')])})
  test('light fleet',s=>view(s,{fleet:[body('taxi_0',3)],textures},lit,false,null))
  test('phone fleet',s=>view(s,{fleet:[body('taxi_0',3)],textures},lit,true,null))
  test('close-up cars',s=>view(s,{fleet:[],pro:[model('maya')],textures},lit,false,null))
  test('close-up coaches',s=>view(s,{fleet:[],pro:[model('pipal',true)],textures},lit,false,null))
  const kit=proBikes(three,{receive:receiveCityShadows,lit,sheet:tex,sky:tex})
  for(const [kind,use] of [['gorkha','ridden'],['chari','ridden'],['gorkha','traffic']])test(kind+' '+use,s=>{
    const m=body(kind);m.geometry.setAttribute('_look',m.geometry.attributes._rig);m.material=kit.material(kind,use,[new T.Vector3(),new T.Vector3(),new T.Vector3()]);s.add(m)
  })
  test('tyre marks',s=>s.add(tyreMarks(three,{terrainVertex,terrainUniforms,time:lit.time,level:()=>0}).mesh))
  test('loose bits',s=>s.add(looseBits(three,{receive:receiveCityShadows,lit,level:()=>0}).group))
  return {out,varyings:gl.getParameter(gl.MAX_VARYING_VECTORS)}
}`
const js=await build({stdin:{contents:entry,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',target:['es2022'],plugins:[{name:'bare',setup(b){
  // As in the game's build: whole comment lines inside shader text go.
  b.onLoad({filter:/[\\/]src[\\/].*\.js$/},async({path})=>path.includes('node_modules')?null:({contents:(await import('node:fs')).readFileSync(path,'utf8').replace(/^[ \t]*\/\/(?!!).*$/gm,''),loader:'js'}))
}}]})
const b=await openBrowser()
let bad=0
try{
  const p=await b.newPage()
  p.on('pageerror',e=>{bad++;console.error(e.stack)})
  await p.addScriptTag({content:js.outputFiles[0].text})
  for(const level of [0,2]){
    const {out,varyings}=await p.evaluate(l=>window.check(l),level)
    for(const r of out){if(!r.ok)bad++;console.log(level,r.what,r.ok?'ok':'FAULT\n'+r.notes)}
    console.log('level',level,out.length,'programs, varyings at most',varyings)
  }
}finally{await b.close()}
process.exit(bad?1:0)
