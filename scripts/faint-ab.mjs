// The same five views at a sharp screen's real dots, for comparing two builds' finish.
//   GALLI_OUT=game.html node scripts/faint-ab.mjs outDir      (env SIZE, DPR, GALLI_QUALITY)
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
import {mkdirSync} from 'node:fs'
const out=process.argv[2];mkdirSync(out,{recursive:true})
const [w,h]=(process.env.SIZE??'1512x860').split('x').map(Number)
const spots={square:[-330,262,.176,9.25],asan:[332.15,-171.69,1.056,11],patan:[1596.55,3580.61,-2.869,15],ring:[-2711,1370.6,-.051,12],night:[332.15,-171.69,1.056,20.5]}
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:+(process.env.DPR??2)})
  p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY??'high')
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe);await p.waitForTimeout(6000)
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}#welcome{display:none!important}'})
  for(const [name,[x,z,a,hour]] of Object.entries(spots)){
    await p.evaluate(([x,z,a,h])=>{__probe.setTime(h,'paused',true);__probe.goto([x,z],a)},[x,z,a,hour])
    await p.waitForTimeout(5000)
    await p.screenshot({path:`${out}/${name}.png`})
    console.log(name,await p.evaluate(()=>{const c=document.querySelector('#world');return JSON.stringify([c.width,c.height,__probe.inspectLight().width,galliQ.name])}))
  }
}finally{await b.close()}
