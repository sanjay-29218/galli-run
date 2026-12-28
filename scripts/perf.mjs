// Real-time frame timing while running the route on this Mac's GPU, about 45 s.
//   node scripts/perf.mjs            writes checks/perf.json
// The phone case is a phone-sized screen with 4x CPU slowdown, not a real phone.
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const {writeFileSync}=await import('node:fs')
const SECONDS=9,cases=[{name:'desktop',width:1440,height:900,dpr:1,cpu:1},{name:'desktop, motorcycle at full speed',width:1440,height:900,dpr:1,cpu:1,ride:true},{name:'phone-sized, 4x CPU slowdown, motorcycle',width:390,height:844,dpr:2.5,cpu:4,phone:true,ride:true},{name:'phone-sized, 4x CPU slowdown',width:390,height:844,dpr:2.5,cpu:4,phone:true}]
const b=await openBrowser(),out=[]
try{
  // One at a time: parallel runs would share the GPU and spoil the numbers.
  for(const c of cases){
    const p=await b.newPage({viewport:{width:c.width,height:c.height},deviceScaleFactor:c.dpr,hasTouch:!!c.phone,isMobile:!!c.phone})
    if(c.cpu>1)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:c.cpu})
    const begin=Date.now()
    await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:90000})
    const load=Date.now()-begin
    if(c.ride){await p.evaluate(()=>window.__probe.mount('moto',[112,304],-2.822));await p.keyboard.down('w');await p.waitForTimeout(600)}
    const r=await p.evaluate(async([seconds,ride])=>{
      const gl=document.getElementById('world').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
      const frame=()=>new Promise(requestAnimationFrame),data=[]
      if(!ride)document.querySelector('#action').click()
      await frame();let then=await frame();const start=then
      while(then-start<seconds*1000){const now=await frame();data.push({ms:now-then,...window.__probe.info().stats});then=now}
      return {gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',pixels:[gl.drawingBufferWidth,gl.drawingBufferHeight],travel:window.__probe.info().travel,bench:window.__probe.bench(60),data}
    },[SECONDS,!!c.ride])
    const ms=r.data.map(d=>d.ms).sort((a,b)=>a-b),q=f=>+ms[Math.min(ms.length-1,Math.floor(ms.length*f))].toFixed(1)
    const max=k=>Math.max(...r.data.map(d=>d[k]))
    const row={case:c.name,gpu:r.gpu,pixels:r.pixels.join('x'),loadMs:load,fps:+(1000*ms.length/ms.reduce((a,b)=>a+b,0)).toFixed(1),medianMs:q(.5),p95Ms:q(.95),worstMs:q(1),over50ms:ms.filter(m=>m>50).length,maxDraws:max('calls'),maxTris:max('tris'),metres:Math.round(r.travel),uncapped:r.bench}
    out.push(row);console.log(JSON.stringify(row));await p.close()
  }
  writeFileSync('checks/perf.json',JSON.stringify({date:new Date().toISOString(),results:out},null,2))
}finally{await b.close()}
