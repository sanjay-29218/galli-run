// Does the picture stand still when one comes near a wild place? Moves in at 30 m/s from 240 m and
// reports the longest picture and the longest piece of work on the page.
//   GALLI_GPU=metal GALLI_OUT=game.html scripts/pokhara/run scripts/pokhara/approach.mjs
import {openBrowser,gameURL} from '../headless.mjs'
const spots={shiva:[-3834,1124,1,1],pagoda:[-2300,957,1,.2],tower:[-1950,-4033,-.3,1],falls:[-900,2164,1,-.5],gupteshwor:[-1066,2254,-1,-.6],'mahendra pul':[2275,-1517,-1,0],mahendra:[1100,-6918,.4,1]}
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(90000)
  page.on('pageerror',e=>console.error(String(e).slice(0,400)))
  await page.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY||'high')
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:300})
  await page.evaluate(()=>{document.getElementById('loading')?.remove();window.__probe.setTime(11,'paused',true);window.__long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__long.push(e.duration)}).observe({entryTypes:['longtask']})})
  for(const [name,[x,z,u,v]] of Object.entries(spots)){
    const r=await page.evaluate(async([x,z,u,v])=>{
      const q=window.__probe,l=Math.hypot(u,v),h=Math.atan2(-u,v),frame=()=>new Promise(r=>requestAnimationFrame(r)),at=d=>q.goto([x+u/l*d,z+v/l*d],h)
      at(240);let t=performance.now();while(performance.now()-t<2500)await frame()
      window.__long.length=0
      const list=[];let last=await frame(),d=240
      while(d>4){const now=await frame(),dt=now-last;last=now;list.push(dt);d-=30*Math.min(.1,dt/1000);at(d)}
      list.sort((a,b)=>b-a)
      return {pictures:list.length,longest:list.slice(0,3).map(Math.round),middle:Math.round(list[list.length>>1]*10)/10,work:window.__long.sort((a,b)=>b-a).slice(0,3).map(Math.round)}
    },[x,z,u,v])
    console.log(name.padEnd(14),JSON.stringify(r))
  }
}finally{await browser.close()}
