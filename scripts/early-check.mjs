// The first seconds, when crowd, traffic and shops are still arriving: presses Play at once and
// tries every key. GALLI_OUT=build.html node scripts/early-check.mjs outDir
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??='metal'
const {gameURL,openBrowser}=await import('./headless.mjs')
const out=process.argv[2]??'checks/early';mkdirSync(out,{recursive:true})
const b=await openBrowser();let bad=0
const url=gameURL+'?welcome#qa'
try{
  await Promise.all([['desktop',1,false],['slow',4,true]].flatMap(([name,rate,phone])=>['look','mash'].map(async mode=>{
    const errors=[],c=await b.newContext({viewport:phone?{width:390,height:844}:{width:1200,height:750},hasTouch:phone,isMobile:phone}),p=await c.newPage()
    p.on('pageerror',e=>errors.push(e.message+' '+(e.stack||'').split('\n')[1]))
    p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/KHR_parallel_shader_compile extension not/.test(m.text()))errors.push(m.text().slice(0,300))})
    if(rate>1)await(await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate})
    await p.goto(url,{waitUntil:'commit'})
    await p.waitForFunction(()=>document.getElementById('welcome')?.open)
    await p.evaluate(()=>document.getElementById('play').click())
    await p.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').open,null,{polling:20})
    const t0=await p.evaluate(()=>performance.now())
    const count=()=>p.evaluate(t=>{const q=window.__probe;return [Math.round(performance.now()-t),q.people().length,q.cars().length,q.info().stats.programs]},t0)
    const rows=[]
    if(mode==='look')for(let i=0;i<7;i++){rows.push(await count());await p.screenshot({path:`${out}/${name}-${i}.png`});await p.waitForTimeout(i<4?150:500)}
    else{
      for(const k of ['w','e','j','k','l','q','f','g','h','n','c','p','t','o','Escape','m','m',' ','r','e','F2'])await p.keyboard.press(k)
      rows.push(await count())
      await p.evaluate(()=>{const g=window.__probe;g.goto([312,604],0);g.mount('taxi',[312,604],0)})
      await p.keyboard.down('w');await p.waitForTimeout(900);await p.keyboard.up('w');rows.push(await count())
      await p.evaluate(()=>window.__probe.goto([5228,-1715],0));await p.waitForTimeout(2500);rows.push(await count())
      await p.screenshot({path:`${out}/${name}-mash.png`})
    }
    if(errors.length)bad++
    console.log((errors.length?'BAD ':'ok  ')+name,mode,'[ms after start, people, vehicles, programs]',JSON.stringify(rows),[...new Set(errors)].slice(0,4).join(' | '))
    await c.close()
  })))
}finally{await b.close()}
process.exitCode=bad?1:0
