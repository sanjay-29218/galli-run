// GALLI_OUT=checks/me/game.html node scripts/open-check.mjs [baseline.html]
// Fresh contexts, same browser. Optional RUNS=1, DEVICE=desktop|phone, TRACE=checks/open.
// Times since navigation in ms. Interactive is the first frame accepting Play.
// first3D is CPU submission. Playable requires a visible street and movement.
// Pace includes the game's intentional ~330 ms acceleration to 95% of 4.2 m/s.
import {statSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
process.env.GALLI_GPU??='metal'
process.env.GALLI_LIMIT??='240'
const {gameURL,openBrowser}=await import('./headless.mjs')
const runs=Number(process.env.RUNS||5),versions={game:gameURL}
if(process.argv[2])versions.base=pathToFileURL(resolve(process.argv[2])).href
const browser=await openBrowser()
async function run(url,phone,trace){
  const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},hasTouch:phone,isMobile:phone,deviceScaleFactor:1})
  const c=await p.context().newCDPSession(p),errors=[],events=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  if(phone)await c.send('Emulation.setCPUThrottlingRate',{rate:4})
  if(trace){
    c.on('Tracing.dataCollected',e=>events.push(...e.value))
    await c.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,loading,v8,disabled-by-default-v8.cpu_profiler',transferMode:'ReportEvents'})
    // Keep instrumentation out of ordinary timing runs. Include slow native
    // calls in Chrome's Timings track and preserve totals for fast ones.
    await p.addInitScript(()=>{
      const calls=window.openCalls={}
      for(const [object,names] of [
        [JSON,['parse']],[Uint8Array,['fromBase64']],[window,['atob']],
        [WebGL2RenderingContext.prototype,['linkProgram','compileShader','getProgramInfoLog','getProgramParameter','texSubImage2D','texSubImage3D','generateMipmap','bufferData','readPixels']]
      ])for(const name of names){
        const fn=object[name]
        if(!fn)continue
        object[name]=function(...args){
          const start=performance.now(),r=fn.apply(this,args),ms=performance.now()-start
          const counter=calls[name]??={calls:0,ms:0,longest:0}
          counter.calls++;counter.ms+=ms;counter.longest=Math.max(counter.longest,ms)
          if(ms>2)performance.measure(name,{start})
          return r
        }
      }
      const decode=window.createImageBitmap
      window.createImageBitmap=(...args)=>{
        const start=performance.now()
        return decode(...args).then(img=>{
          performance.measure('bitmap '+img.width+'x'+img.height,{start})
          return img
        })
      }
    })
  }
  await p.addInitScript(()=>{
    const timing=window.openTiming={},now=()=>performance.now()
    const blocked=new PerformanceObserver(list=>{
      for(const e of list.getEntries())if(!timing.playable||e.startTime<timing.playable)timing.blocked=Math.max(timing.blocked,e.duration)
    })
    timing.blocked=0
    blocked.observe({type:'longtask',buffered:true})
    let start,last
    function poll(){
      const dialog=document.getElementById('welcome'),g=window.__probe
      if(!timing.interactive&&dialog?.open){
        timing.interactive=now()
        document.getElementById('play').click()
      }
      if(g&&timing.interactive&&!dialog.open){
        if(!start){
          start=g.pose().pos.slice()
          timing.first3D=g.ready
          timing.programs=g.info().stats?.programs
          if(!timing.programs){timing.done=true;throw Error('No street renderer')}
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}))
        }
        const {speed,pos}=g.pose(),t=now()
        if(!timing.playable&&speed>0&&Math.hypot(pos[0]-start[0],pos[1]-start[1])>.001&&
          document.querySelector('.shutter').getBoundingClientRect().bottom<=1){
          timing.playable=t;timing.worst=0;timing.over33=0;last=t
        }
        if(timing.playable){
          timing.worst=Math.max(timing.worst,t-last)
          if(t-last>33.33)timing.over33++
          last=t
          if(speed>=3.99)timing.pace??=t
          if(t-timing.playable>=1000){timing.done=true;return}
        }
      }
      requestAnimationFrame(poll)
    }
    requestAnimationFrame(poll)
  })
  try{
    await p.goto(url+'?welcome#qa')
    await p.waitForFunction(()=>window.openTiming.done,null,{timeout:45000})
    const row=await p.evaluate(()=>{
      const {done,...timing}=window.openTiming
      const navigation=performance.getEntriesByType('navigation')[0]
      const marks=Object.fromEntries(performance.getEntriesByType('mark').filter(e=>e.name.startsWith('open:')).map(e=>[e.name.slice(5),e.startTime]))
      return {paint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,...timing,responseEnd:navigation.responseEnd,dom:navigation.domInteractive,...marks}
    })
    const heap=await c.send('Runtime.getHeapUsage')
    if(trace){
      const done=new Promise(r=>c.once('Tracing.tracingComplete',r))
      await c.send('Tracing.end');await done
      writeFileSync(trace,JSON.stringify({traceEvents:events,metadata:{calls:await p.evaluate(()=>window.openCalls)}}))
    }
    if(errors.length||!row.paint||!row.pace)throw Error(JSON.stringify({errors,row}))
    return {...row,bytes:statSync(fileURLToPath(url)).size,heapMB:heap.usedSize/1e6,buffersMB:heap.backingStorageSize/1e6}
  }catch(e){console.error(errors,await p.evaluate(()=>window.openTiming));throw e}
  finally{await p.close()}
}
try{
  for(const device of ['desktop','phone']){
    if(process.env.DEVICE&&process.env.DEVICE!==device)continue
    const samples={}
    for(let i=0;i<runs;i++)for(const [name,url] of Object.entries(versions).reverse()){
      const row=await run(url,device==='phone',!i&&process.env.TRACE&&process.env.TRACE+'-'+device+'-'+name+'.json')
      ;(samples[name]??=[]).push(row)
      console.log(device,name,i+1,'paint / interactive / 3D / playable / pace / blocked / worst',...[row.paint,row.interactive,row.first3D,row.playable,row.pace,row.blocked,row.worst].map(Math.round))
    }
    for(const [name,rows] of Object.entries(samples)){
      const median=key=>{const a=rows.map(r=>r[key]).sort((a,b)=>a-b);return Math.round((a[(a.length-1)>>1]+a[a.length>>1])/2)}
      const keys=Object.keys(rows[0]).filter(k=>rows.every(row=>Number.isFinite(row[k])))
      console.log(device,name,'median of',runs,JSON.stringify(Object.fromEntries(keys.map(k=>[k,median(k)]))))
    }
  }
}finally{await browser.close()}
