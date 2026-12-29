// Frame times while moving through four places, with what each long picture was spent on.
//   GALLI_GPU=linux GALLI_OUT=checks/x/game.html node scripts/quality-measure.mjs 1366x768 auto walk,taxi,heli [out.jsonl]
// PLACES=Square,Asan   SECONDS=5   SETTLE=3   PLAY=1 (through the title, as a player does)
// HOUR=9.25 (the clock stands still there)   TOUCH=1 (a phone: touch, coarse pointer)
// PROFILE=file.cpuprofile   FIRST=1 (nothing is waited for: the first flight as a player has it)
import {loadavg} from 'node:os'
import {openBrowser,gameURL} from './headless.mjs'
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs'
import {watchFrames} from './quality-trace.mjs'
const [size='1366x768',level='auto',modes='walk,taxi,heli',out]=process.argv.slice(2)
const [width,height]=size.split('x').map(Number),env=process.env
const all={Square:[-330,262,-316.61,300.77,.176],Asan:[318,-151,332.15,-171.69,1.056],Kalanki:[-2707,1423,-2711.11,1370.57,-.051],Patan:[1570,3645,1596.55,3580.61,-2.869],
  Pashupati:[3912,-300,3821.4,-269.3,-2.911,0],Boudha:[5225,-1560,5309.1,-1608.3,1.676,0],Swayambhu:[-1748,-784,-1748.1,-784.1,1.607,-.4]}
const load=()=>loadavg()[0].toFixed(2)
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height},...env.TOUCH&&{hasTouch:true,isMobile:true,screen:{width,height}}}),c=await p.context().newCDPSession(p)
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,300))})
  await p.addInitScript(level=>localStorage.setItem('galli-settings',JSON.stringify({quality:level})),level)
  if(env.LEVEL)await p.addInitScript(v=>{window.galliLevel=+v},env.LEVEL)
  if(env.CHOICE)await p.addInitScript(v=>localStorage.setItem('galli-quality',v),env.CHOICE)
  if(!env.NOTRACE)await p.addInitScript(watchFrames)
  await p.goto(gameURL+(env.PLAY?'?welcome':'')+'#qa')
  if(env.PLAY){await p.waitForFunction(()=>document.querySelector('#welcome')?.open);await p.click('#play',{noWaitAfter:true}).catch(()=>{})}
  await p.waitForFunction(()=>window.__probe,null,{timeout:120000})
  const gpu=await p.evaluate(()=>{const gl=document.querySelector('#world').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
  if(env.GALLI_GPU==='linux'&&!/Intel/.test(gpu))throw Error('not the real chip: '+gpu)
  await p.waitForTimeout(1000*(env.WAIT??(env.PLAY?10:3)))
  if(env.HOUR)await p.evaluate(h=>__probe.setTime(h,'paused',true),+env.HOUR)
  if(env.PROFILE){await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start')}
  for(const mode of modes.split(','))for(const place of (env.PLACES??Object.keys(all).join()).split(',')){
    const [x,z,u,v,road,sky=road]=all[place],h=mode==='heli'?sky:road
    const r=await p.evaluate(async({mode,x,z,u,v,h,SECONDS,SETTLE})=>{
      const g=__probe,f=()=>new Promise(requestAnimationFrame),taxi=mode==='taxi',air=mode==='heli'
      const at=mode==='stand'||air?[x,z]:[u,v],key=on=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'KeyW',key:'w'}))
      g.goto(at,h);if(air||taxi)g.mount(mode,at,h,air?105:undefined)
      const begin=performance.now();while(performance.now()-begin<SETTLE*1000)await f()
      window.__long?.splice(0)
      if(mode!=='stand')key(true);if(air)g.velocity(35)
      const ms=[];let last=await f();const start=last,p0=g.pose().pos.slice();let peak=0,calls=0,tris=0
      while(last-start<SECONDS*1000){
        if(taxi){if(!g.pose().ride)g.mount(mode,at,h);g.velocity(19)}
        const now=await f(),s=g.info().stats;ms.push(now-last);last=now;peak=Math.max(peak,g.pose().speed);calls=Math.max(calls,s.calls);tris=Math.max(tris,s.tris)
      }
      key(false)
      const a=ms.slice().sort((a,b)=>a-b),gl=document.querySelector('#world').getContext('webgl2'),q=g.pose().pos
      return {median:+a[a.length>>1].toFixed(1),p95:+a[Math.ceil(.95*a.length)-1].toFixed(1),worst:+a.at(-1).toFixed(1),n:a.length,over100:a.filter(v=>v>100).length,
        px:gl.drawingBufferWidth+'x'+gl.drawingBufferHeight,calls,people:g.people().filter(w=>w.live!==false).length,cars:g.cars().length,ktris:Math.round(tris/1000),went:Math.round(Math.hypot(q[0]-p0[0],q[1]-p0[1])),quality:window.galliQ?.name??null,long:(window.__long??[]).filter(l=>l.at>start).slice(0,12)}
    },{mode,x,z,u,v,h,SECONDS:+(env.SECONDS??4),SETTLE:+(env.SETTLE??2.5)})
    const {long,...show}=r
    console.log(place.padEnd(9),mode.padEnd(5),JSON.stringify(show),'load',load())
    if(env.LONG)for(const l of long)console.log('   ',JSON.stringify(l))
    if(out)appendFileSync(out,JSON.stringify({size,level,mode,place,load:+load(),build:env.NAME??'',...r})+'\n')
  }
  if(env.PROFILE)writeFileSync(env.PROFILE,JSON.stringify((await c.send('Profiler.stop')).profile))
}finally{await b.close()}
