// Goes round the valley again and again, on foot and on wheels, day and night, and watches
// that memory, shapes and textures settle instead of growing. About a minute.
//   node scripts/soak.mjs [rounds]
process.env.GALLI_GPU??='metal'
process.env.GALLI_LIMIT??='240'
const {openBrowser,capturePage}=await import('./headless.mjs')
const {places}=await import('../src/places/index.js')
const rounds=+(process.argv[2]??4),b=await openBrowser(),errors=[],log=[]
const stops=[...places.map(p=>p.stops[0].slice(0,2)),[-2712,1423],[3995,2296],[3684,-1540],[2900,1700],[-1500,-3200]],rides=['taxi','bus','moto','cycle',null]
try{
  const p=await capturePage(b,1280,800);p.on('pageerror',e=>errors.push(e.message))
  const cdp=await p.context().newCDPSession(p);await cdp.send('HeapProfiler.enable')
  for(let r=0;r<rounds;r++){
    await p.evaluate(h=>window.__probe.setTime(h),r%2?20:10)
    for(let i=0;i<stops.length;i++){
      await p.evaluate(([at,kind,h])=>{const g=window.__probe;g.goto(at,h);if(kind)g.mount(kind)},[stops[i],rides[(i+r)%rides.length],i])
      await p.keyboard.down('w');await p.waitForTimeout(420);await p.keyboard.up('w')
      if(i%6===0)await p.keyboard.press('g')
    }
    await p.evaluate(()=>window.__probe.goto([-250,240],0));await p.waitForTimeout(900)
    await cdp.send('HeapProfiler.collectGarbage')
    const {metrics}=await cdp.send('Performance.enable').then(()=>cdp.send('Performance.getMetrics')),m=n=>metrics.find(x=>x.name===n)?.value??0
    const s=await p.evaluate(()=>window.__probe.info().stats)
    log.push({mb:Math.round(m('JSHeapUsedSize')/1e6),nodes:m('Nodes'),geometries:s.geometries,draws:s.calls})
    console.log('round',r+1,JSON.stringify(log.at(-1)))
  }
}finally{await b.close()}
if(errors.length){console.log('ERRORS',errors.join('\n'));process.exit(1)}
const a=log[Math.floor(log.length/2)-1]??log[0],z=log.at(-1)
if(z.mb>a.mb*1.15+15||z.geometries>a.geometries*1.15+20){console.log('STILL GROWING');process.exit(1)}
console.log('memory settles')
