// What a person sees on a sharp screen: automatic level, the finishing passes on, real dots.
//   node scripts/retina-shot.mjs outDir [seconds] ; env GALLI_LEVEL=auto|high|ultra, SIZE=1512x860, DPR=2
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='200'
process.env.GALLI_QUALITY=process.env.GALLI_LEVEL??'auto'
const {openBrowser,gameURL}=await import('./headless.mjs')
import {mkdirSync} from 'node:fs'
const out=process.argv[2],wait=+(process.argv[3]??25);mkdirSync(out,{recursive:true})
const [w,h]=(process.env.SIZE??'1512x860').split('x').map(Number)
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:+(process.env.DPR??2)})
  p.on('pageerror',e=>console.error(e))
  await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe)
  await p.waitForTimeout(3000)
  const state=()=>p.evaluate(()=>{const c=document.getElementById('world');return {canvas:[c.width,c.height],css:[c.clientWidth,c.clientHeight],level:globalThis.galliQ.name,keys:Object.keys(window.__probe).join(' ')}})
  console.log(JSON.stringify(await state()))
  await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/play/i.test(b.id+b.className+b.textContent))?.click())
  await p.waitForTimeout(1500);await p.screenshot({path:out+'/first.png'})
  await p.waitForTimeout(wait*1000);await p.screenshot({path:out+'/later.png'})
  console.log(JSON.stringify(await state()))
}finally{await b.close()}
