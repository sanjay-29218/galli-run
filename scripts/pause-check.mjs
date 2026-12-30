// Compare the first Pause after immediate Play with an already warm Pause.
// Print timings separately from functional assertions (GPU speed varies).
import {openBrowser,gameURL,deferStreet} from './headless.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const b=await openBrowser(),errors=[]
b.on('context',c=>c.setDefaultTimeout(120000))
try{
  for(const [name,url] of [['previous',process.argv[2]&&pathToFileURL(resolve(process.argv[2])).href],['current',gameURL]]){
    if(!url)continue
    const p=await b.newPage({viewport:{width:1280,height:720}})
    p.on('pageerror',e=>errors.push(e.message))
    // Only the street behind the menu is expendable on CPU. Keep all
    // portrait draws, readbacks, signatures and selection checks.
    if(process.env.GALLI_GPU==='software')await p.addInitScript(deferStreet)
    await p.addInitScript(()=>{
      window.gaps=[];window.reads=[]
      let last=0
      requestAnimationFrame(function tick(t){
        if(last&&t-last>80)gaps.push([Math.round(t),Math.round(t-last)])
        last=t;requestAnimationFrame(tick)
      })
      const gl=WebGL2RenderingContext.prototype,read=gl.readPixels
      gl.readPixels=function(...a){
        const t=performance.now(),r=read.apply(this,a)
        if(a[2]===192&&a[3]===192)reads.push([typeof a[6],Math.round(performance.now()-t)])
        return r
      }
    })
    await p.goto(url+'?welcome#qa',{waitUntil:'commit'})
    await p.locator('#play').click()
    await p.waitForFunction(()=>window.__probe&&__probe.jobs.book&&!document.querySelector('#welcome').open)
    await p.waitForTimeout(1800)
    await p.evaluate(()=>{gaps.length=0;reads.length=0})
    await p.keyboard.press('Escape')
    const ids=name==='previous'?['hero','heroHood','heroDenim']:['hero','heroHood']
    const pics=await p.waitForFunction(ids=>{
      const buttons=document.querySelectorAll('#guide #portraits canvas')
      if(buttons.length!==ids.length||ids.some((id,i)=>buttons[i].parentNode.dataset.hero!==id))return
      const signatures=Array.from(buttons,c=>{
        const img=c.parentNode.querySelector('img')
        const tile=document.createElement('canvas')
        tile.width=tile.height=64
        const ctx=tile.getContext('2d')
        ctx.drawImage(img?.naturalWidth?img:c,0,0,64,64)
        const data=ctx.getImageData(0,0,64,64).data
        let sum=0
        for(let i=0;i<data.length;i+=64)sum+=data[i]+data[i+1]+data[i+2]
        return sum
      })
      if(signatures.every(Boolean))return signatures
    },ids,{timeout:35000})
    await p.waitForTimeout(500)
    const trace=await p.evaluate(()=>({gaps,reads}))
    console.log(name,JSON.stringify(trace))
    assert.equal(new Set(await pics.jsonValue()).size,ids.length,'identical portraits')
    if(name==='current')assert.deepEqual(trace.reads,[],'rendered an extra portrait behind a lobby photo')
    for(const btn of await p.locator('#guide #portraits button').all()){
      const id=await btn.getAttribute('data-hero')
      await btn.click()
      await p.waitForFunction(id=>__probe.character()===id&&JSON.parse(localStorage.getItem('galli-settings')).character===id,id,{timeout:4000})
    }
    await p.locator('#dismiss').click()
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
