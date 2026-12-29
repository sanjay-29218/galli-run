// As a player has it: title, Play, ten seconds on foot, the first helicopter flight, then across
// the valley without a jump. SITE=folder RATE=3: the online folder at 3 MB/s, 25 seconds on foot only.
// Every picture over 60 ms is listed with what the driver and the script did.
//   GALLI_GPU=linux GALLI_OUT=... node scripts/quality-journey.mjs 1366x768 auto [profile]
import {loadavg} from 'node:os'
import {openBrowser,gameURL} from './headless.mjs'
import {createServer} from 'node:http'
import {watchFrames} from './quality-trace.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const [size='1366x768',level='auto',profile]=process.argv.slice(2),[width,height]=size.split('x').map(Number)
let url=gameURL
const {SITE,RATE=3}=process.env
if(SITE){
  let free=0
  const kinds={html:'text/html; charset=utf-8',js:'text/javascript'},server=createServer(async(q,r)=>{
    const name=q.url.split(/[?#]/)[0].slice(1)||'index.html';let data
    try{data=readFileSync(SITE+'/'+decodeURIComponent(name))}catch{r.writeHead(404);r.end();return}
    r.writeHead(200,{'content-type':kinds[name.split('.').pop()]??'application/octet-stream','content-length':data.length})
    // All requests share one line.
    for(let i=0;i<data.length;i+=32768){
      free=Math.max(free,performance.now())+32768/RATE/1000
      await new Promise(f=>setTimeout(f,free-performance.now()));r.write(data.subarray(i,i+32768))
    }
    r.end()
  }).listen(0,'127.0.0.1');await new Promise(f=>server.once('listening',f));server.unref()
  url='http://127.0.0.1:'+server.address().port+'/'
}
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height}}),c=await p.context().newCDPSession(p)
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message,e.stack?.slice(0,400)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  await p.addInitScript(level=>localStorage.setItem('galli-settings',JSON.stringify({quality:level})),level)
  await p.addInitScript(watchFrames)
  await p.goto(url+'?welcome#qa',{waitUntil:'commit'})
  await p.waitForFunction(()=>document.getElementById('welcome')?.open);await p.evaluate(()=>document.getElementById('play').click())
  await p.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').open,null,{timeout:90000})
  if(process.env.HOUR)await p.evaluate(h=>__probe.setTime(h,'paused',true),+process.env.HOUR)
  if(profile){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start')}
  const r=await p.evaluate(async online=>{
    const g=__probe,f=()=>new Promise(requestAnimationFrame),key=(on,code='KeyW')=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:'w'})),parts=[]
    let last=await f()
    const part=async(name,seconds,each)=>{
      __long.splice(0);const ms=[],from=last
      while(last-from<seconds*1000){each?.();const n=await f();ms.push(n-last);last=n}
      const a=ms.slice().sort((x,y)=>x-y)
      parts.push({name,median:+a[a.length>>1].toFixed(1),p95:+a[Math.ceil(a.length*.95)-1].toFixed(1),worst:Math.round(a.at(-1)),over60:a.filter(v=>v>60).length,over100:a.filter(v=>v>100).length,level:window.galliQ?.name,at:g.pose().pos.map(Math.round).join(),long:__long.filter(l=>l.ms>60).map(l=>[Math.round(l.at-from),l.ms,l.script,JSON.stringify(l.gl)].join(' '))})
    }
    if(online){key(true);await part('first ten seconds on foot',10);await part('the next fifteen',15);key(false);return parts}
    key(true);await part('first ten seconds on foot',10)
    await part('on foot',3)
    const q=g.pose().pos.slice();g.mount('heli',q,2.6,75);g.velocity(20);const push=v=>{if(!g.pose().ride){parts.push({name:'crashed',long:[]});g.mount('heli',g.pose().pos.slice(),2.6,75)}g.velocity(v)}
    await part('first flight',4,()=>push(30))
    await part('across the valley',11,()=>push(45))
    g.mount('taxi',[1596.55,3580.61],-2.869)
    await part('first drive, after a jump',2,()=>g.pose().ride&&g.velocity(12))
    await part('taxi',5,()=>g.pose().ride&&g.velocity(19))
    key(false);return parts
  },!!SITE)
  if(profile)writeFileSync(profile,JSON.stringify((await c.send('Profiler.stop')).profile))
  for(const {long,...o} of r){console.log(o.name.padEnd(26),`median ${o.median} p95 ${o.p95} worst ${o.worst} over60 ${o.over60} over100 ${o.over100} ${o.level} at ${o.at}`);for(const l of long.slice(0,14))console.log('     ',l)}
  console.log('load',loadavg()[0].toFixed(2))
}finally{await b.close()}
