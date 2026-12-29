// World metres. Fixed simulation steps and a seeded crowd keep the two builds comparable.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
export const views=[
  ['Asan',[322,2.5,-163.5],[318,4,-151]],
  ['NewRoad',[112,2.6,304],[107,3,319]],
  ['RingRoad',[-2707,3,1423],[-2707,4,1370]],
  ['Patan',[1587,2.6,3620],[1595,6,3598]],
  ['Boudha',[5247,6,-1671],[5224,16,-1715]],
  ['Bhaktapur',[11853,3,3859],[11873,12,3831]],
  ['Roof',[-321,18,277],[-298,8,204]],
  ['Heli',[0,140,600],[0,20,0]],
  ['Fields',[7945,1.7,2300],[7960,.5,2290]],
  ['FieldsAir',[9600,90,2300],[10300,0,2600]],
  ['Bank',[-2390.3,1.7,7423.8],[-2383.4,.1,7428.9]],
  ['Lawn',[4960,1.8,1250],[5060,2,1500]],
  ['High500',[320,500,1900],[600,0,-1500]],
  ['High1500',[1500,1500,4200],[1700,0,-1500]],
  ['Night',[112,2.6,304],[107,3,319],true],
  ['Rain',[322,2.5,-163.5],[318,4,-151],true,1],
  ['Ride']
].filter(([name])=>!process.env.VIEWS||process.env.VIEWS.split(',').includes(name))
export const builds=Object.entries({base:process.env.GALLI_BASE,new:process.env.GALLI_OUT||'dist/Galli-Run.html'}).filter(([,f])=>f)
export async function page(browser,file,fallback=false){
  const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const fail=err=>{console.error(err);process.exitCode=1}
  p.on('pageerror',fail)
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))fail(m.text().slice(0,1200))})
  await p.addInitScript(disableMulti=>{
    if(disableMulti){
      const proto=WebGL2RenderingContext.prototype,get=proto.getExtension
      proto.getExtension=function(name){return name==='WEBGL_multi_draw'?null:get.call(this,name)}
    }
    let seed=439
    window.resetSeed=()=>{seed=439}
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=f=>window.__probe?0:raf(f)
  },fallback)
  await p.goto(pathToFileURL(resolve(file)).href+'#qa')
  await p.waitForFunction(()=>window.__probe,null,{polling:50,timeout:60000})
  return p
}
export function setup([name,eye,at,night=false,rain=0]){
  const q=window.__probe
  window.resetSeed()
  q.light(night,rain)
  if(name==='Ride'){
    q.look(null);q.mount('moto',[112,304],-2.822)
    q.step(110,null,{throttle:1,boost:true})
    q.bench(6)
  }else q.look(eye,at)
  q.bench(3)
}

export async function prepare(p,view){
  await p.evaluate(setup,view)
  // A teleport replaces the entire shop atlas. Yield between identical
  // simulation ticks for the sign worker to return its two boards/tick.
  await p.evaluate(async n=>{
    for(let i=0;i<n;i++){
      await new Promise(resolve=>setTimeout(resolve,0))
      window.__probe.bench(1)
    }
  },+(process.env.SETTLE||38))
}
