// How long the pictures after a jump across the map take (fast travel, waking up after a crash).
//   GALLI_GPU=linux GALLI_OUT=... node scripts/quality-jump.mjs 1366x768 auto [profile]
import {loadavg} from 'node:os'
import {openBrowser,gameURL} from './headless.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const [size='1366x768',level='auto',profile]=process.argv.slice(2),[width,height]=size.split('x').map(Number)
const spots={Patan:[1570,3645,-2.869],Asan:[318,-151,1.056],Kalanki:[-2707,1423,-.051],Pashupati:[3821,-269,-2.911],Boudha:[5309,-1608,1.676],Swayambhu:[-1748,-784,1.607],Square:[-330,262,.176]}
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height}}),c=await p.context().newCDPSession(p)
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),level)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:90000});await p.waitForTimeout(16000)
  if(profile){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start')}
  for(const [name,[x,z,h]] of Object.entries(spots)){
    console.log(name.padEnd(10),await p.evaluate(async([x,z,h])=>{
      const f=()=>new Promise(requestAnimationFrame),ms=[];await f()
      let last=await f(),start=last;__probe.goto([x,z],h)
      while(last-start<3000){const n=await f();ms.push(Math.round(n-last));last=n}
      return 'first '+ms.slice(0,8).join(' ')+' | worst '+Math.max(...ms)+' over60 '+ms.filter(v=>v>60).length+' '+galliQ.name
    },[x,z,h]))
  }
  if(profile)writeFileSync(profile,JSON.stringify((await c.send('Profiler.stop')).profile))
  console.log('load',loadavg()[0].toFixed(2))
}finally{await b.close()}
