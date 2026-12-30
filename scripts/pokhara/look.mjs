// Pictures of the built Pokhara page from fixed cameras, many in one run.
//   scripts/pokhara/run scripts/pokhara/look.mjs <folder> <views.json> [name ...]
// views: {name: [eyeX, eyeY, eyeZ, atX, atY, atZ, hour?]}, heights above the ground at each point,
// or "=m" text for metres in the city's own datum. {walk: [[x, z] ...], hour}: the courier walks
// there through the game's own steps, and the picture is what the player sees.
import {openBrowser,gameURL} from '../headless.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {pokhara} from '../../src/city.js'
globalThis.TERRAIN=gzipSync(readFileSync(pokhara.packs+'/terrain.bin')).toString('base64')
const {rise}=await import('../../src/terrain.js')
const [out,file,...only]=process.argv.slice(2),views=JSON.parse(readFileSync(file))
mkdirSync(out,{recursive:true})
const [w,h]=(process.env.SIZE||'640x400').split('x').map(Number)
const browser=await openBrowser()
try{
  // A small picture at first, but a computer's screen: the game takes little screens for phones.
  const page=await browser.newPage({viewport:{width:128,height:80},screen:{width:1440,height:900}})
  page.setDefaultTimeout(1000*(process.env.GALLI_LIMIT||480))
  page.on('pageerror',e=>console.error(String(e).slice(0,900)))
  page.on('console',m=>{if(['error','warning'].includes(m.type())||m.text().startsWith('mark'))console.log(m.text().slice(0,2500))})
  const bare=!!process.env.BARE
  await page.addInitScript(([q,bare])=>{
    localStorage.setItem('galli-settings',JSON.stringify({quality:q}));window.__stepViews=true
    // BARE=1, rock and houses only: leaving out walkers, traffic and animals saves a software renderer 15 minutes.
    let kit;const idle=n=>/^(male|female|animal|bikes-|scooters-|instruments|classic|commuter|dirt|cruiser|electric|roadster|vendor|mountain)/.test(n)
    if(bare)Object.defineProperty(globalThis,'galliPacks',{configurable:true,get:()=>kit,set(v){const {has,ready}=v;v.has=n=>!idle(n)&&has.call(v,n);v.ready=n=>!idle(n)&&ready.call(v,n);kit=v}})
    new PerformanceObserver(l=>{for(const e of l.getEntries())console.log('mark',e.name,Math.round(e.startTime/1000))}).observe({type:'mark'})
  },[process.env.GALLI_QUALITY||'high',bare])
  await page.goto(gameURL+'#qa')
  const start=Date.now()
  // A page that breaks while it opens never gets ready: say so at once.
  await Promise.race([page.waitForFunction(()=>window.__probe,null,{polling:500}),new Promise((_,no)=>page.once('pageerror',no))])
  await page.evaluate(()=>document.getElementById('loading')?.remove())
  console.log('city after',Date.now()-start,'ms')
  // What the game fetches after the first picture (fine mountains, trips, jobs) comes only while frames run.
  if(!bare){
    await page.evaluate(()=>window.__probe.manualFrames(false));await page.waitForTimeout(1000*(process.env.LATER||7))
    await page.evaluate(()=>window.__probe.manualFrames(true))
  }
  await page.setViewportSize({width:w,height:h})
  await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  // RAIN=1: a wet day under low clouds.
  if(process.env.RAIN)await page.evaluate(()=>window.__probe.setWeather({rain:1,cloud:1,fog:.2},true))
  for(const [name,v] of Object.entries(views)){
    if(only.length&&!only.some(o=>name.startsWith(o)))continue
    if(v.walk){
      const end=await page.evaluate(([way,h])=>{
        const q=window.__probe
        q.look(null);q.setTime(h,'paused',true)
        const [a,b]=way;q.goto(a,Math.atan2(b[0]-a[0],a[1]-b[1]))
        let s=q.pose()
        for(const [x,z] of way.slice(1))for(let k=0;k<90;k++){const dx=x-s.pos[0],dz=z-s.pos[1];if(Math.hypot(dx,dz)<.35)break;s=q.step(5,[dx,dz,2.4])}
        return s
      },[v.walk,v.hour??11])
      await page.evaluate(()=>new Promise(r=>{let n=0;const f=()=>++n>14?r():requestAnimationFrame(f);f()}))
      await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88})
      console.log(name,JSON.stringify(end));continue
    }
    const y=(q,x,z)=>typeof q==='string'?+q.slice(1)-rise(x,z):q
    const eye=[v[0],y(v[1],v[0],v[2]),v[2]],at=[v[3],y(v[4],v[3],v[5]),v[5]]
    const begin=Date.now()
    const info=await page.evaluate(([e,t,h])=>{window.__probe.setTime(h,'paused',true);return window.__probe.look(e,t)},[eye,at,v[6]??11])
    // Tiles, trees and people stream in over many frames: a picture taken too early shows bare ground.
    for(let k=0;k<+(process.env.SETTLE||12);k++)await page.evaluate(([e,t])=>{window.__probe.look(e,t);return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},[eye,at])
    await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88})
    console.log(name,Date.now()-begin+' ms',JSON.stringify(info?.stats??''))
  }
}finally{await browser.close()}
