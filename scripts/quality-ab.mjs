// Chip and script time per picture for several levels side by side in one page, under steady load.
//   GALLI_GPU=linux GALLI_OUT=... node scripts/quality-ab.mjs 1366x768 low,low-,medium,high [Square,Asan] [picture dir]
// A trailing "-" leaves out the depth-first pass; "low@.7" shrinks the inner picture. Prints how long each switch took.
import {loadavg} from 'node:os'
import {openBrowser,gameURL} from './headless.mjs'
import {readFileSync,mkdirSync} from 'node:fs'
const [size='1366x768',variants='low,medium,high',where='Square,Asan,Kalanki,Patan',out]=process.argv.slice(2),[width,height]=size.split('x').map(Number)
const all={Square:[-330,262,.176],Asan:[318,-151,1.056],Kalanki:[-2707,1423,-.051],Patan:[1570,3645,-2.869]}
if(out)mkdirSync(out,{recursive:true})
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height}})
  p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,400))})
  const list=variants.split(','),first=list[0].replace(/[-@].*/,'')
  await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),first)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:90000});await p.waitForTimeout(1500)
  for(const v of list){
    const name=v.replace(/[-@].*/,'')
    const change=await p.evaluate(async([name,depth,scale])=>{
      const q=document.querySelector('#quality'),f=()=>new Promise(requestAnimationFrame),t=performance.now();let worst=0,last=await f()
      if(galliQ.name!==name){q.value=name;q.onchange()}
      while(galliQ.name!==name||performance.now()-t<800){const n=await f();worst=Math.max(worst,n-last);last=n;if(n-t>30000)break}
      galliQ.depth=depth;return [Math.round(performance.now()-t),Math.round(worst)]
    },[name,!v.includes('-')])
    console.log(v,'switched in',change[0],'ms, longest picture',change[1])
    for(const place of where.split(',')){
      console.log(' ',place.padEnd(8),await p.evaluate(async([x,z,h])=>{
        const g=__probe;g.goto([x,z],h);await new Promise(r=>setTimeout(r,1300));g.manualFrames(true)
        const t=performance.now();while(performance.now()-t<500)g.bench(3)
        const rows=[];for(let i=0;i<7;i++){g.bench(2);rows.push((await g.inspectLight(true)).timings)}
        const cpu=g.bench(10),s=g.info().stats;g.manualFrames(false)
        const mid=k=>rows.map(r=>r[k]??0).sort((a,b)=>a-b)[3].toFixed(1)
        return `scene ${mid('scene')} shadows ${mid('shadows')} half ${mid('half')} finish ${mid('finish')} | cpu ${cpu.cpuMs} whole ${cpu.frameMs} | draws ${s.calls} ktris ${Math.round(s.tris/1000)}`
      },all[place]))
      if(out)await p.screenshot({path:`${out}/${place}-${v}.png`})
    }
  }
  console.log('load',loadavg()[0].toFixed(2))
}finally{await b.close()}
