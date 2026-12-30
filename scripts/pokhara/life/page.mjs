// The life of the lake in the built page, a few pictures in one short run (through ~/galli-away/slot).
//   GALLI_QUALITY=low sh scripts/pokhara/run scripts/pokhara/life/page.mjs <folder> [view ...]
import {mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from '../../headless.mjs'
import {rise} from './world.mjs'
import {spots} from '../../../data/pokhara/life-spots.js'
const [out,...only]=process.argv.slice(2);mkdirSync(out,{recursive:true})
// Where to stand and look, the hour, and the thing to go near: its name, distance, bearing, heights of eye and aim.
const views={
  ferry:[-1380,190,9.5,'pokhara-hull',6,.7,2,.7],mist:[-1268,-120,6.3],fire:[...spots.fires[0].slice(0,2),20,'pokhara-fire',5.6,.5,2.2,.6],wing:[-1700,-3700,12,'pokhara-harness',10,.9,2,3.4],
  corn:[...spots.corn[0].slice(0,2),16.5,'pokhara-corn',3.6,.45,1.7,.8],stall:[...spots.stalls[0].slice(0,2),12,'pokhara-stalls',4.6,.4,1.7,1],bicycles:[...spots.bicycles[0].slice(0,2),12,'pokhara-bicycles',5,.4,1.7,.8],fisher:[-1314,98,7,'pokhara-net',8,1.1,2.2,1]
}
const browser=await openBrowser(),began=Date.now(),said=t=>console.log(Math.round((Date.now()-began)/1000)+' s',t)
try{
  const page=await browser.newPage({viewport:{width:128,height:80}});page.setDefaultTimeout(9e5);let bad=0
  page.on('pageerror',e=>{bad++;console.error('PAGE ERROR',String(e.stack??e).slice(0,900))})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,1800))})
  await page.addInitScript(q=>{localStorage.setItem('galli-settings',JSON.stringify({quality:q}));window.__stepViews=true
    // The game asks no driver whether its shaders compile: a broken one draws nothing and says nothing. Ask here.
    const made=window.__linked=[],G=WebGL2RenderingContext.prototype,link=G.linkProgram;G.linkProgram=function(p){made.push([this,p]);return link.call(this,p)}
    window.__broken=()=>made.filter(([g,p])=>g.isProgram(p)&&!g.getProgramParameter(p,g.LINK_STATUS)).map(([g,p])=>{
      const logs=(g.getAttachedShaders(p)??[]).map(s=>{const log=g.getShaderInfoLog(s)??'',n=+(log.match(/ERROR: \d+:(\d+)/)?.[1]??0),t=(g.getShaderSource(s)??'').split('\n');return log&&log.slice(0,500)+' >> '+t.slice(Math.max(0,n-3),n+1).join(' / ').slice(0,400)});return (g.getProgramInfoLog(p)??'').slice(0,300)+' '+logs.join(' | ')})
  },process.env.GALLI_QUALITY||'low')
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:500});said('city')
  await page.evaluate(()=>{document.getElementById('loading')?.remove();window.__probe.manualFrames(false)})
  await page.waitForFunction(()=>globalThis.pokharaLife,null,{polling:1000});said('life of the lake there')
  const broken=async()=>{for(const t of new Set(await page.evaluate(()=>__broken()))){bad++;console.log('BROKEN SHADER',t)}};await broken()
  await page.evaluate(()=>window.__probe.manualFrames(true))
  await page.setViewportSize({width:480,height:300});await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  // The probe counts heights from the ground.
  const over=([x,y,z])=>[x,y-rise(x,z),z],turn=(eye,at,n=1)=>page.evaluate(async([e,t,n])=>{for(let i=0;i<n;i++){window.__probe.look(e,t);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}},[over(eye),over(at),n])
  for(const [name,[x,z,hour,find,d,a,up,to]] of Object.entries(views)){
    if(only.length&&!only.includes(name))continue
    const y=rise(x,z);let eye=[x+3,y+4,z+3],at=[x-60,y+1,z+10]
    await page.evaluate(h=>{window.__probe.setTime(h,'paused',true);pokharaLife.jump()},hour)
    const lens=p=>{const h=Math.atan2(p[8],-p[10])+a;eye=[p[12]+d*Math.sin(h),p[13]+up,p[14]-d*Math.cos(h)];at=[p[12],p[13]+to,p[14]]}
    const spot=()=>page.evaluate(f=>{const m=pokharaLife.group.children.find(m=>m.visible&&m.count&&m.name.startsWith(f)&&!/Far/.test(m.name));return m&&[...m.instanceMatrix.array.slice(0,16)]},find)
    if(find){
      let p=null
      for(let k=0;k<14&&!p;k++){
        if(k)await page.evaluate(([x,z])=>{for(let i=0;i<24;i++)pokharaLife.update([x,z],.25,{clock:()=>__probe.clock(),setWeather(){}},false)},[x,z])
        const b=k*Math.PI/2;await turn([x,y+3,z],[x+20*Math.sin(b),y+(find.includes('harness')&&k&1?16:2),z-20*Math.cos(b)])
        p=await page.evaluate(f=>{pokharaLife.jump();const m=pokharaLife.group.children.find(m=>m.visible&&m.count&&m.name.startsWith(f)&&!/Far/.test(m.name));return m&&[...m.instanceMatrix.array.slice(0,16)]},find)
      }
      if(!p){said(name+' not found');continue}
      lens(p)
    }
    // What moves is followed.
    for(let k=0;k<+(process.env.SETTLE||5);k++){await turn(eye,at);const p=find&&await spot();if(p)lens(p)}
    await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88})
    said(name+' '+JSON.stringify(await page.evaluate(()=>({...pokharaLife.inside,people:pokharaLife.group.children.filter(m=>m.visible&&/^troupe/.test(m.name)).map(m=>m.name.slice(7)+':'+m.count).join(' ')}))))
  }
  await broken()
  console.log(bad?bad+' errors in the page':'no errors in the page')
}finally{await browser.close()}
