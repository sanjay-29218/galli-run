// The page behind scripts/range-page.mjs: sky, light, picture finishing and the mountains.
import * as T from 'three'
import {choose,Q} from '../src/quality.js'
import {atmosphere} from '../src/light.js'
import {picture} from '../src/post.js'
import {presets} from '../src/weather.js'
import {skyline} from '../src/sky.js'
import {kathmandu} from '../src/range/kathmandu.js'
import {pokhara} from '../src/range/pokhara.js'
const {city,w,h,level,fov}=SETUP,bytes=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0))
choose(level);Q.start=1
const canvas=document.getElementById('c'),renderer=new T.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true})
renderer.setPixelRatio(1);renderer.setSize(w,h);renderer.info.autoReset=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(fov,w/h,.15,2600),night={value:0},post=picture(renderer,camera,false,night)
post.resize(1)
const u={night,wet:{value:0},time:{value:40},fogColor:{value:new T.Color()},sunDir:{value:new T.Vector3()},sunPower:{value:1}}
const light=atmosphere(u,new T.HemisphereLight(),new T.DirectionalLight())
const site={kathmandu,pokhara}[city]
light.setTime(9,'paused',true);light.setWeather(presets.sun,true);light.tick(.1,40)
const t0=performance.now(),sky=skyline(scene,bytes(PACKS.early),u,site,4)
async function start(){
  await sky.ready
  const t1=performance.now()
  if(level!=='low')await sky.range.refine(bytes(PACKS.fine),{renderer,...level==='medium'?{stop:1,share:.6}:{}}),sky.range.choose(true)
  window.demo={early:Math.round(t1-t0),fine:Math.round(performance.now()-t1)}
}
start().catch(e=>console.error(e.stack))
window.shoot=async({eye,at,hour,weather,timing})=>{
  light.setTime(hour,'paused',true);light.setWeather({...presets,clear:{cloud:0,rain:0,fog:0}}[weather],true)
  camera.position.set(...eye);camera.lookAt(...at);camera.updateMatrixWorld()
  const draw=()=>{light.tick(1/60,40);sky.group.position.copy(camera.position);sky.range.update(camera);renderer.info.reset();post.mark();post.render(scene)}
  draw();await new Promise(r=>setTimeout(r,250));draw()
  const data=canvas.toDataURL('image/png').split(',')[1],info={...sky.range.inspect(),draws:renderer.info.render.calls}
  if(timing){
    const times=[[],[]]
    for(let i=0;i<24;i++)for(const on of [0,1]){
      sky.range.group.visible=!!on
      const r=await post.inspect(draw,true)
      if(i>3)times[on].push(r.timings.scene)
    }
    sky.range.group.visible=true
    const mid=a=>+a.sort((x,y)=>x-y)[a.length>>1].toFixed(2)
    info.sceneMs={without:mid(times[0]),with:mid(times[1])}
  }
  return {data,info}
}
