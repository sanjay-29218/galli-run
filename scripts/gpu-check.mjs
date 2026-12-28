// GALLI_BASE=/path/to/base.html GALLI_OUT=checks/picture/game.html ~/.local/bin/heavy node scripts/gpu-check.mjs
// VIEWS=Asan,Ride REPEATS=2 FRAMES=12 RIDE_FRAMES=120 for longer focused runs.
import {mkdirSync,writeFileSync} from 'node:fs'
import {builds,page,views,prepare} from './gpu-views.mjs'
process.env.GALLI_GPU??='metal'
const {openBrowser}=await import('./headless.mjs')
async function measure([name,n]){
  const q=window.__probe,g=document.querySelector('#world').getContext('webgl2'),timer=!!g.getExtension('EXT_disjoint_timer_query_webgl2')
  const frames=[],gpu=[],ride=name==='Ride'
  const step=()=>{if(ride)q.step(1,null,{throttle:1,boost:true})}
  for(let i=0;i<n;i++){
    step()
    const bench=q.bench(1),{calls,tris,built}=q.info().stats
    frames.push({...bench,calls,tris,built,...ride&&{speed:q.pose().speed}})
  }
  // ANGLE can report overlapping pass times. Cross-check with a single query
  // enclosing the entire frame, then replay only AO, bloom and grading.
  for(let i=0;i<3;i++){
    step()
    const {timings}=await q.inspectLight(true)
    step()
    const whole=(await q.inspectLight('whole')).timings.finish
    const post=(await q.inspectLight('post')).timings.finish
    gpu.push({...timings,whole,post})
  }
  return {timer,frames,gpu}
}
const browser=await openBrowser(),rows=[],pages=[]
mkdirSync('checks/picture',{recursive:true})
const quant=(arr,f=.5)=>+arr.slice().sort((a,b)=>a-b)[Math.floor((arr.length-1)*f)].toFixed(3)
try{
  for(const [label,file] of builds){
    const p=await page(browser,file)
    console.log(label,await p.evaluate(()=>{
      const g=document.querySelector('#world').getContext('webgl2'),e=g.getExtension('WEBGL_debug_renderer_info')
      return [e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL),g.drawingBufferWidth,g.drawingBufferHeight,g.getExtension('EXT_disjoint_timer_query_webgl2')?'GPU timer':'readback incl. CPU']
    }))
    pages.push([label,p])
  }
  for(const view of views){
    const name=view[0]
    for(const [,p] of pages)await prepare(p,view)
    // Stop before the intersection. Collision response differs between builds.
    const repeats=Number(process.env.REPEATS||2)
    for(let round=0;round<repeats;round++)for(const [label,p] of pages){
      if(round&&name==='Ride')await prepare(p,view)
      const {frames,gpu,timer}=await p.evaluate(measure,[name,name==='Ride'?Number(process.env.RIDE_FRAMES||60):Number(process.env.FRAMES||7)])
      const ms=frames.map(f=>f.frameMs)
      const summary={name,label,round,...Object.fromEntries([frames,gpu].flatMap(list=>Object.keys(list[0]).map(key=>[key,quant(list.map(f=>f[key]))]))),
        worst:quant(ms,1),p95:quant(ms,.95),over25:ms.filter(t=>t>25).length}
      console.log(JSON.stringify(summary))
      rows.push({summary,frames,gpu,timer})
      writeFileSync(process.env.GPU_REPORT||'checks/picture/gpu.json',JSON.stringify(rows,null,2))
    }
  }
}finally{await browser.close()}
