import {openBrowser,gameURL} from './headless.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await openBrowser()
try {
 const errors=[]
 const p=await b.newPage({viewport:{width:1000,height:650},deviceScaleFactor:1})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe)
 await p.evaluate(()=>document.fonts.ready)
 await p.locator('#meter').click()
 const result=await p.evaluate(async()=>{
   const canvas=document.getElementById('world'),gl=canvas.getContext('webgl2')
   const debug=gl.getExtension('WEBGL_debug_renderer_info')
   const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'unknown'
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   const data=[]
   document.querySelector('#action').click()
   let then=await frame(),start=then
   const duration=Number(location.search.substring(1))||12000
   for(;;){
     const now=await frame(),d=window.__probe.info()
     data.push({ms:now-then,travel:d.travel,...d.stats})
     then=now
     if(now-start>=duration)break
   }
   document.querySelector('#action').click()
   const frames=data.map(f=>f.ms).sort((a,b)=>a-b)
   const all=key=>data.map(s=>s[key])
   const quantile=(arr,p)=>arr.slice().sort((a,b)=>a-b)[Math.ceil(p*arr.length)-1]
   return {gpu,ready:window.__probe.ready,frames:data.length,elapsed:then-start,avgFPS:data.length*1000/(then-start),p50:quantile(frames,.5),p95:quantile(frames,.95),worst:Math.max(...frames),drawsP95:quantile(all('calls'),.95),trisP95:quantile(all('tris'),.95),scaleRange:[Math.min(...all('scale')),Math.max(...all('scale'))],end:data.at(-1),data}
 })
 writeFileSync('checks/perf.json',JSON.stringify(result,null,2))
 const {data,...summary}=result
 console.log(summary)
 assert.equal(errors.length,0)
 assert.ok(result.end.travel>20)
}finally{await b.close()}
