// GALLI_BASE=old.html GALLI_OUT=new.html node scripts/cpu-check.mjs [walk moto taxi heli boudha bhaktapur]
// For file attribution use esbuild minify:false (retain // src/... markers).
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
process.env.GALLI_GPU??='metal'
process.env.GALLI_LIMIT??='180'
const scenes={walk:[[-250,240],.3],moto:[[112,304],-2.822,'moto'],taxi:[[-2712,1423],0,'taxi'],heli:[[-180,256],.4,'heli'],boudha:[[5228,-1715],0],bhaktapur:[[11949,3805],0]}
// visit() preserves the current vehicle, so finish all foot scenes first.
const names=(process.argv.length>2?process.argv.slice(2):Object.keys(scenes)).sort((a,b)=>!!scenes[a][2]-!!scenes[b][2])
const {openBrowser}=await import('./headless.mjs')
const browser=await openBrowser()
const builds=[]
async function setup(label,file){
  process.env.GALLI_OUT=file
  const {capturePage}=await import('./headless.mjs?'+label)
  const page=await capturePage(browser),cdp=await page.context().newCDPSession(page)
  const sources=[]
  let source=''
  // Older builds embed JS inline. Newer builds inflate it into a fresh script.
  const html=readFileSync(file,'utf8'),end=html.indexOf('</script><script>galliOpen.read("app")')
  const code=end<0?html:gunzipSync(Buffer.from(html.slice(html.lastIndexOf('>',end)+1,end),'base64')).toString()
  for(const line of code.split('\n')){
    const m=/^  \/\/ (src|node_modules)\/(\S+)/.exec(line)
    if(m)source=m[1]==='src'?m[2].split('/')[0].replace('.js',''):m[2].split('/')[0]
    sources.push(source)
  }
  await cdp.send('Performance.enable',{timeDomain:'threadTicks'})
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval',{interval:300})
  await cdp.send('HeapProfiler.enable')
  if(process.env.SLOW)await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.SLOW})
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
  return {label,page,cdp,sources}
}
function add(map,key,value){map.set(key,(map.get(key)||0)+value)}
function top(map,n,frames){return Object.fromEntries([...map].sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>[k,+(v/frames).toFixed(3)]))}
async function measure({label,page,cdp,sources},scene){
  await cdp.send('Page.setWebLifecycleState',{state:'active'})
  await page.bringToFront()
  const [at,h,kind]=scenes[scene]
  await page.evaluate(([p,h,k])=>{const g=window.__probe;g.goto(p,h);if(k)g.mount(k,p,h)},[at,h,kind])
  if(kind==='heli')await page.keyboard.down(' ')
  await page.waitForTimeout(kind==='heli'?2200:1150)
  if(kind==='heli')await page.keyboard.up(' ')
  await page.keyboard.down('w')
  await page.waitForTimeout(650)
  const events=[],collect=e=>{for(const t of e.value)if(t.name==='RunTask'||/^(MinorGC|MajorGC|TimeStamp)$/.test(t.name))events.push(t)}
  cdp.on('Tracing.dataCollected',collect)
  await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline,toplevel'})
  await cdp.send('HeapProfiler.startSampling',{samplingInterval:16384,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
  const thread=async()=>(await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='TaskDuration').value
  await cdp.send('Profiler.start')
  const before=await thread()
  const {frames,speed,pos}=await page.evaluate(ms=>new Promise(resolve=>{
    let frames=0,start
    function tick(t){
      if(!frames){start=t;console.timeStamp('cpu-start')}
      if(t-start<ms){frames++;requestAnimationFrame(tick);return}
      console.timeStamp('cpu-end')
      const {speed,pos}=window.__probe.pose()
      resolve({frames,speed,pos})
    }
    requestAnimationFrame(tick)
  }),+(process.env.SAMPLE_MS||1400))
  const threadMs=1000*((await thread())-before)/frames
  const {profile}=await cdp.send('Profiler.stop')
  const {profile:heap}=await cdp.send('HeapProfiler.stopSampling')
  const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
  await cdp.send('Tracing.end');await done
  cdp.off('Tracing.dataCollected',collect)
  await page.keyboard.up('w')
  await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
  const mark=name=>events.find(t=>t.args.data?.message===name)
  const a=mark('cpu-start'),b=mark('cpu-end')
  const main=events.filter(t=>t.pid===a.pid&&t.tid===a.tid&&t.ts>=a.ts&&t.ts<b.ts&&t.dur)
  const tasks=main.filter(t=>t.name==='RunTask')
  if(!tasks.length)throw Error('No renderer tasks in trace')
  const longest=name=>Math.max(0,...main.filter(t=>name.test(t.name)).map(t=>t.dur))/1000
  const self=new Map(),groups=new Map(),bytes=new Map(),nodes=new Map(profile.nodes.map(n=>[n.id,n]))
  const key=f=>(f.functionName||'?')+'@'+(sources[f.lineNumber]||'')+':'+(f.lineNumber+1)+':'+f.columnNumber
  let cpu=0,total=0
  const owner=new Map()
  function assign(n,parent){
    const f=n.callFrame,s=sources[f.lineNumber]
    // Minified builds retain Three method names but lose module markers.
    const method=f.functionName
    const family=/^(updateMatrixWorld|updateWorldMatrix|multiplyMatrices|compose|setFromRotationMatrix|decompose)$/.test(method)?'transforms':
      /^(render|renderBufferDirect|WebGLRenderer.renderBufferDirect|texSubImage2D|drawElements|drawArrays|bindVertexArray)$/.test(method)?'render':
      /^(slerpFlat|_updateTime|_updateWeight|_update|accumulate)$/.test(method)?'animation':null
    const group=s&&s!=='three'?s:(!s&&family)||parent||s
    owner.set(n.id,group)
    for(const id of n.children||[])assign(nodes.get(id),group)
  }
  assign(profile.nodes[0])
  profile.samples.forEach((id,i)=>{
    const f=nodes.get(id).callFrame
    if(!i||f.functionName==='(idle)')return
    const ms=profile.timeDeltas[i]/1000
    cpu+=ms;add(self,key(f),ms);add(groups,owner.get(id)||'browser/unmapped',ms)
  })
  function visit(n,caller){
    const f=n.callFrame
    const name=f.lineNumber<0&&caller?key(f)+' in '+key(caller):key(f)
    total+=n.selfSize;add(bytes,name,n.selfSize)
    for(const child of n.children)visit(child,f)
  }
  visit(heap.head)
  // TaskDuration measures renderer thread CPU. Samples include time waiting
  // on browser calls, so the per-module split is an estimate, not a timer.
  console.log(JSON.stringify({label,scene,frames,speed,pos,threadMs:+threadMs.toFixed(3),
    sampledMs:+(cpu/frames).toFixed(3),bytes:Math.round(total/frames),
    taskMs:longest(/^RunTask$/),gcMs:longest(/GC$/),
    estimatedThreadMs:top(groups,20,cpu/threadMs),selfMs:top(self,14,frames),allocBytes:top(bytes,14,frames)}))
}
try{
  const file=process.env.GALLI_OUT||'dist/Galli-Run.html'
  if(process.env.GALLI_BASE)builds.push(await setup('A',process.env.GALLI_BASE))
  builds.push(await setup('B',file))
  for(const scene of names)for(const build of builds)await measure(build,scene)
}finally{await browser.close()}
