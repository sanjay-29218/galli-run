// What the graphics chip needs per picture and pass, at four places (timer queries, standing camera).
//   GALLI_GPU=linux GALLI_OUT=... node scripts/quality-gpu.mjs 1366x768 [shader level|-] [quality]
import {loadavg} from 'node:os'
import {openBrowser,gameURL} from './headless.mjs'
import {readFileSync} from 'node:fs'
const [size='1366x768',shader='-',level='high']=process.argv.slice(2),[width,height]=size.split('x').map(Number)
const all={Square:[-330,262,.176],Asan:[318,-151,1.056],Kalanki:[-2707,1423,-.051],Patan:[1570,3645,-2.869]}
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height}})
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  await p.addInitScript(([s,q])=>{if(s!=='-')window.galliLevel=+s;localStorage.setItem('galli-settings',JSON.stringify({quality:q}))},[shader,level]);if(process.env.DEPTH)await p.addInitScript(d=>{const t=setInterval(()=>{if(window.__probe&&window.galliQ){galliQ.depth=!!+d;clearInterval(t)}},10)},process.env.DEPTH)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:120000});await p.waitForTimeout(2000)
  for(const [name,[x,z,h]] of Object.entries(all))console.log(name.padEnd(8),shader,level,await p.evaluate(async([x,z,h])=>{
    const g=__probe;g.goto([x,z],h);await new Promise(r=>setTimeout(r,2500));g.manualFrames(true)
    // Keep the chip busy: idle between single pictures it clocks itself down and reads slow.
    const t=performance.now();while(performance.now()-t<1200)g.bench(4)
    const rows=[];for(let i=0;i<9;i++){g.bench(3);const r=await g.inspectLight(true);rows.push({...r.timings,w:r.width})}
    const cpu=g.bench(20);g.manualFrames(false)
    const mid=k=>rows.map(r=>r[k]??0).sort((a,b)=>a-b)[4].toFixed(1),s=g.info().stats
    return `scene ${mid('scene')} shadows ${mid('shadows')} half ${mid('half')} finish ${mid('finish')} ms  width ${rows[0].w}  cpu ${cpu.cpuMs}  draws ${s.calls} ktris ${Math.round(s.tris/1000)}`
  },[x,z,h]),'load',loadavg()[0].toFixed(2))
}finally{await b.close()}
