// What makes a picture late: GALLI_OUT=build.html node scripts/long-check.mjs [seconds] [limit ms]
// Rides 20 s through the city per route and lists the calls inside every task over the limit.
// Build with GALLI_PLAIN=1 to get function names.
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='240'
const {openBrowser,capturePage}=await import('./headless.mjs')
const only=process.argv.slice(4)
const seconds=+(process.argv[2]||14),limit=+(process.argv[3]||20)
const routes={moto:[[112,304],-2.822,'moto'],taxi:[[-2712,1423],0,'taxi'],bhaktapur:[[11700,3760],1.57,'moto'],heli:[[-180,256],.4,'heli']}
const browser=await openBrowser()
try{
  const page=await capturePage(browser),cdp=await page.context().newCDPSession(page)
  for(const [name,[at,h,kind]] of Object.entries(routes).filter(([n])=>!only.length||only.includes(n))){
    await page.evaluate(([p,h,k])=>{const g=window.__probe;g.goto(p,h);g.mount(k,p,h)},[at,h,kind])
    await page.waitForTimeout(2500)
    const events=[],collect=e=>events.push(...e.value)
    cdp.on('Tracing.dataCollected',collect)
    await cdp.send('Tracing.start',{categories:'devtools.timeline,toplevel,disabled-by-default-devtools.timeline,disabled-by-default-v8.cpu_profiler'})
    await page.keyboard.down('w')
    if(kind==='heli')await page.keyboard.down(' ')
    const gaps=await page.evaluate(ms=>new Promise(r=>{
      const out=[];let last=0,start=0
      const f=t=>{if(last)out.push(t-last);else start=t;last=t;t-start<ms?requestAnimationFrame(f):r(out)}
      requestAnimationFrame(f)
    }),seconds*1000)
    await page.keyboard.up('w');await page.keyboard.up(' ')
    const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r))
    await cdp.send('Tracing.end');await done;cdp.off('Tracing.dataCollected',collect)
    const tasks=events.filter(e=>e.name==='RunTask'&&e.dur>limit*1000)
    const main=events.find(e=>e.name==='FireAnimationFrame')
    const mine=tasks.filter(t=>t.pid===main?.pid&&t.tid===main.tid)
    // CPU samples, from the profile chunks.
    const nodes=new Map(),samples=[];let clock=0
    const profile=events.find(e=>e.name==='Profile'&&e.pid===main.pid)
    clock=profile?.args.data.startTime??0
    for(const e of events.filter(e=>e.name==='ProfileChunk'&&e.pid===main.pid&&e.id===profile?.id).sort((a,b)=>a.ts-b.ts)){
      const d=e.args.data
      for(const n of d.cpuProfile?.nodes??[])nodes.set(n.id,n)
      d.cpuProfile?.samples?.forEach((s,i)=>{clock+=d.timeDeltas[i];samples.push([clock,s,d.timeDeltas[i]])})
    }
    gaps.sort((a,b)=>a-b)
    console.log('\n##',name,'pictures',gaps.length,'p50',gaps[gaps.length>>1].toFixed(1),'p99',gaps[Math.floor(gaps.length*.99)].toFixed(1),'max',gaps.at(-1).toFixed(1),'late(>25)',gaps.filter(g=>g>25).length,'tasks over',limit,'ms:',mine.length)
    for(const t of mine.sort((a,b)=>b.dur-a.dur).slice(0,8)){
      const self=new Map(),whole=new Map()
      for(const [ts,id,dt] of samples)if(ts>=t.ts&&ts<=t.ts+t.dur){
        const seen=new Set();let n=nodes.get(id),first=true
        while(n){const k=n.callFrame.functionName||'?';if(first){self.set(k,(self.get(k)||0)+dt/1000);first=false}
          if(!seen.has(k)){seen.add(k);whole.set(k,(whole.get(k)||0)+dt/1000)}n=nodes.get(n.parent)}
      }
      const top=(m,n)=>[...m].filter(([k])=>!/^\((root|idle)\)$/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+' '+v.toFixed(1)).join(', ')
      const gc=events.filter(e=>/GC$/.test(e.name)&&e.pid===t.pid&&e.tid===t.tid&&e.ts>=t.ts&&e.ts<t.ts+t.dur).reduce((a,e)=>a+(e.dur||0)/1000,0)
      // The heaviest chain of callers, with lines of the built script.
      const chains=new Map()
      for(const [ts,id,dt] of samples)if(ts>=t.ts&&ts<=t.ts+t.dur)chains.set(id,(chains.get(id)||0)+dt)
      let n=nodes.get([...chains].sort((a,b)=>b[1]-a[1])[0]?.[0]),chain=[]
      while(n&&chain.length<8){chain.push((n.callFrame.functionName||'?')+':'+((n.callFrame.lineNumber??-1)+1));n=nodes.get(n.parent)}
      console.log('   chain:',chain.join(' < '))
      console.log((t.dur/1000).toFixed(1)+' ms at '+((t.ts-main.ts)/1e6).toFixed(1)+' s, thread '+((t.tdur||0)/1000).toFixed(1)+', gc '+gc.toFixed(1)+'\n   self:',top(self,7),'\n   in:',top(whole,14))
    }
  }
}finally{await browser.close()}
