// Changing the level while walking: how long the pictures take, and that nothing breaks.
//   GALLI_GPU=linux GALLI_OUT=... node scripts/quality-step.mjs 1366x768 high,low,high,medium,low [profile]
// Prints what is drawn after each step; a level reached by a step should cost what it costs from the start.
import {loadavg} from 'node:os'
import {openBrowser,gameURL} from './headless.mjs'
import {watchFrames} from './quality-trace.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const [size='1366x768',steps='high,low,high',profile]=process.argv.slice(2),[width,height]=size.split('x').map(Number),[first,...rest]=steps.split(',')
const b=await openBrowser();let wrong=0
try{
  const p=await b.newPage({viewport:{width,height}}),c=await p.context().newCDPSession(p)
  p.on('pageerror',e=>{wrong++;console.log('PAGE ERROR',e.message)})
  p.on('console',m=>{if(/INVALID|incomplete|not link|WebGL: /.test(m.text())&&++wrong<4)console.log(m.text().slice(0,300))})
  await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),first)
  await p.addInitScript(watchFrames)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:90000});await p.waitForTimeout(14000)
  if(profile){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start')}
  for(const level of [first,...rest]){
    console.log(level.padEnd(7),await p.evaluate(async level=>{
      const f=()=>new Promise(requestAnimationFrame),q=document.querySelector('#quality'),start=performance.now(),ms=[];let last=await f(),there
      window.__long.splice(0)
      if(galliQ.name!==level){q.value=level;q.onchange()}
      while(!there||last-there<5000){const n=await f();ms.push(n-last);last=n;if(galliQ.name===level)there??=n;if(n-start>25000)break}
      const s=__probe.info().stats,a=ms.slice(-60).sort((x,y)=>x-y)
      return `there after ${Math.round(there-start)} ms | worst ${Math.round(Math.max(...ms))} | then ${a[30].toFixed(0)} ms, draws ${s.calls} ktris ${Math.round(s.tris/1000)}\n`+
        window.__long.filter(l=>l.ms>90).slice(0,8).map(l=>'      '+JSON.stringify(l)).join('\n')
    },level))
  }
  if(profile)writeFileSync(profile,JSON.stringify((await c.send('Profiler.stop')).profile))
  console.log(wrong?'BAD '+wrong+' errors':'OK','load',loadavg()[0].toFixed(2))
}finally{await b.close()}
process.exitCode=wrong?1:0
