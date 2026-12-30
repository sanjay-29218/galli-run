// GALLI_OUT=... GALLI_GPU=software node scripts/preview-views.mjs [directory]
// Draw the requested views in full. On CPU only, avoid painting intermediate street frames.
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openBrowser,gameURL,deferStreet} from './headless.mjs'
const out=process.argv[2]??'checks/preview/views',browser=await openBrowser()
mkdirSync(out,{recursive:true})
const faults=[],start=Date.now(),say=(...s)=>console.log(Math.round((Date.now()-start)/1000)+'s',...s)
try{
  const wide={width:896,height:560},p=await browser.newPage({viewport:wide,deviceScaleFactor:1,hasTouch:true})
  p.on('pageerror',e=>{faults.push(e.message);say(e.stack)})
  p.on('console',m=>{if(['error','warning'].includes(m.type())){say(m.text().slice(0,800));if(m.type()==='error')faults.push(m.text().slice(0,300))}})
  p.setDefaultTimeout(240000)
  if(process.env.GALLI_GPU==='software')await p.addInitScript(deferStreet)
  await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({quality:'low',mouse:false,sound:false})))
  const shot=async name=>{
    await p.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:91})
    say(name)
  }
  await p.goto(gameURL+'?welcome#qa',{waitUntil:'domcontentloaded'})
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForFunction(()=>!!window.__probe||document.querySelector('#loading [role=status]')?.textContent.includes('failed'))
  assert(await p.evaluate(()=>!!window.__probe))
  // Wait out the loading picture's fade and the last location thumbnail.
  await p.waitForFunction(()=>getComputedStyle(document.getElementById('loading')).visibility==='hidden'&&
    [...document.querySelectorAll('#welcome .pick img,#portraits img')].every(img=>img.complete&&img.naturalWidth))
  await p.evaluate(()=>{__probe.manualFrames(true);window.paintView=true;__probe.combatStep(4)})
  await shot('lobby')
  await p.evaluate(()=>{window.paintView=false;__probe.manualFrames(false)})
  await p.evaluate(()=>{document.getElementById('play').click();__probe.setTime(15.2,'paused',true)})
  await p.waitForFunction(()=>performance.getEntriesByName('part:places').length&&performance.getEntriesByName('part:crowd').length&&__probe.economy())
  await p.setViewportSize({width:1024,height:840})
  await p.evaluate(()=>{__probe.manualFrames(true);window.paintView=true;__probe.combatStep(2)})
  await p.keyboard.press('Escape')
  await p.waitForSelector('#guide[open]')
  await shot('pause')
  await p.evaluate(()=>document.getElementById('dismiss').click())
  await p.setViewportSize({width:390,height:780})
  await p.touchscreen.tap(84,680)
  await p.evaluate(()=>__probe.combatStep(3))
  await shot('phone')
  await p.setViewportSize(wide)
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  for(const [name,eye,aim] of [
    ['dharahara',[371,32,541],[312,37,604]],
    ['tundikhel',[624,19,248],[589,5,194]],
    ['ratna-park',[594,16,39],[611,2,-9]],
    ['cricket',[-1867,16,3176],[-1846,2,3114]]
  ]){
    await p.evaluate(([e,a])=>{
      const x=a[0]-e[0],z=a[2]-e[2],d=Math.hypot(x,z)
      window.paintView=false
      __probe.goto([e[0]-4*x/d,e[2]-4*z/d],Math.atan2(x,-z))
      __probe.look(e,a,24)
      window.paintView=true
      __probe.look(e,a,2)
    },[eye,aim])
    await shot(name)
  }
  say(await p.evaluate(()=>performance.getEntriesByType('mark').filter(m=>m.name.startsWith('part:')).map(m=>m.name)))
  assert.deepEqual(faults,[])
}finally{await browser.close()}
