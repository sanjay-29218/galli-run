// Where the time of a frame goes while moving: node scripts/profile.mjs [walk|moto|taxi|heli ...]
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='100'
const {openBrowser,capturePage}=await import('./headless.mjs')
const b=await openBrowser(),runs=process.argv.slice(2);if(!runs.length)runs.push('walk','moto','taxi','heli')
const START={walk:[[-250,240],.3],moto:[[-2712,1423],0],taxi:[[-2712,1423],0],heli:[[-180,256],.4]}
const p=await capturePage(b,1440,900),cdp=await p.context().newCDPSession(p);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:400})
for(const kind of runs){
  await p.evaluate(([k,[at,h]])=>{const g=window.__probe;g.goto(at,h);if(k!=='walk')g.mount(k,at,h)},[kind,START[kind]])
  await p.waitForTimeout(1500)
  if(kind==='heli'){await p.keyboard.down(' ');await p.waitForTimeout(2500);await p.keyboard.up(' ')}
  await p.keyboard.down('w');await p.waitForTimeout(800)
  await cdp.send('Profiler.start')
  const frames=await p.evaluate(()=>new Promise(done=>{const t=[];let last;const f=n=>{if(last)t.push(n-last);last=n;t.length<300&&performance.now()-start<7000?requestAnimationFrame(f):done(t)};const start=performance.now();requestAnimationFrame(f)}))
  const {profile}=await cdp.send('Profiler.stop');await p.keyboard.up('w')
  const bench=await p.evaluate(()=>window.__probe.bench(12)),info=await p.evaluate(()=>window.__probe.info().stats)
  const s=frames.slice().sort((a,b)=>a-b),mean=frames.reduce((a,b)=>a+b,0)/frames.length
  console.log(`\n${kind}: ${(1000/mean).toFixed(0)} fps, median ${s[s.length>>1].toFixed(1)}, p95 ${s[Math.floor(s.length*.95)].toFixed(1)}, worst ${s.at(-1).toFixed(0)} ms; frame cost ${JSON.stringify(bench)}; ${info.calls} draws ${info.tris} tris, scale ${info.scale.toFixed(2)}`)
  const self={};profile.samples.forEach((id,i)=>self[id]=(self[id]??0)+profile.timeDeltas[i]);const by={}
  for(const n of profile.nodes){const k=n.callFrame.functionName+' '+n.callFrame.lineNumber+':'+n.callFrame.columnNumber;by[k]=(by[k]??0)+(self[n.id]??0)/1000/frames.length}
  console.log(Object.entries(by).sort((a,b)=>b[1]-a[1]).filter(e=>!/^\((idle|root)/.test(e[0])).slice(0,9).map(([k,v])=>v.toFixed(2)+' ms '+k).join(' | '))
}
await b.close()
