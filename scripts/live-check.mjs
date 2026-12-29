// Plays the game from its public address, on a computer and a phone-sized screen.
// node scripts/live-check.mjs [url] [outDir]
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??='metal'
const {openBrowser}=await import('./headless.mjs')
const url=process.argv[2]??'https://sanjay-29218.github.io/galli-run/',out=process.argv[3]??'checks/live';mkdirSync(out,{recursive:true})
const b=await openBrowser();let bad=0
try{
  await Promise.all([['desktop',false],['phone',true]].map(async([name,phone])=>{
    const errors=[],c=await b.newContext({viewport:phone?{width:390,height:844}:{width:1200,height:750},hasTouch:phone,isMobile:phone}),p=await c.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(/map mode/.test(m.text()))errors.push(m.text().slice(0,300))})
    p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url())})
    const t0=Date.now()
    const r=await p.goto(url+'?welcome#qa',{waitUntil:'commit'})
    if(!r.ok()){bad++;console.log('BAD',name,'page answers',r.status());return}
    await p.waitForFunction(()=>document.getElementById('welcome')?.open,null,{timeout:90000});const ready=Date.now()-t0
    await p.screenshot({path:`${out}/${name}-title.png`})
    await p.evaluate(()=>document.getElementById('play').click())
    await p.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').open,null,{polling:50,timeout:60000})
    // On a slow line the crowd is still on its way: say how long it took.
    const pressed=Date.now()
    await p.waitForFunction(()=>window.__probe.people().length&&window.__probe.cars().length,null,{polling:250,timeout:100000}).catch(()=>{})
    const crowd=Date.now()-pressed;await p.waitForTimeout(1000)
    const at=()=>p.evaluate(()=>({flat:document.getElementById('mapBtn').disabled,people:window.__probe.people().length,vehicles:window.__probe.cars().length}))
    if(!phone){await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up('w')}
    const s=await at();await p.screenshot({path:`${out}/${name}-street.png`})
    if(errors.length||(s.flat||!s.people))bad++
    console.log(errors.length||(s.flat||!s.people)?'BAD':'ok ',name,'title after',ready,'ms, crowd',crowd,'ms after the street',JSON.stringify(s),[...new Set(errors)].slice(0,4).join(' | '))
    await c.close()
  }))
}finally{await b.close()}
process.exitCode=bad?1:0
