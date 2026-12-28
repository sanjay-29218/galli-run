// The longest pictures around things that happen for the first time: getting on each
// kind of vehicle, night, rain, photo mode.   node scripts/hitch.mjs
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs'),b=await openBrowser()
try{
  const p=await capturePage(b,1280,800);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));await p.waitForTimeout(2500)
  const run=async(name,fn,arg,ms=1100)=>{
    const r=await p.evaluate(async([src,arg,ms])=>{
      const g=window.__probe,f=[];let last=performance.now(),on=true;const tick=now=>{f.push(now-last);last=now;if(on)requestAnimationFrame(tick)};requestAnimationFrame(tick)
      await new Promise(r=>setTimeout(r,200));const p0=g.info().stats.programs,t=performance.now();(0,eval)('('+src+')')(g,arg);const call=performance.now()-t
      await new Promise(r=>setTimeout(r,ms));on=false;const s=g.info().stats
      return {worst:Math.round(Math.max(...f.slice(3))),call:Math.round(call),programs:p0+'→'+s.programs}
    },[fn.toString(),arg,ms]);console.log(name.padEnd(12),JSON.stringify(r))
  }
  for(const k of ['cycle','scooter','moto','taxi','bus','heli','plane'])await run(k,(g,k)=>g.mount(k,[-250,240],0),k)
  await run('on foot',g=>g.goto([-250,240],0))
  await run('night',g=>g.setTime(21,'paused',true));await run('night taxi',g=>g.mount('taxi',[-250,240],0));await run('rain',g=>g.setWeather({rain:1,cloud:1,fog:0},true))
  await run('moto again',g=>g.mount('moto',[-250,240],0))
}finally{await b.close()}
