import { openBrowser, capturePage } from './headless.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await openBrowser()
try{
  const p=await capturePage(b,900,620)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const measure=()=>p.evaluate(()=>window.__probe.info())
  const capture=async(label)=>{
    await p.screenshot({path:'checks/route-'+String(label).padStart(3,'0')+'.png'})
  }
  await p.getByRole('button',{name:'Run',exact:true}).click()
  const entries=[]
  for(const at of [5,15,25,42,68,89,136,197,252,294,319,363,418,495,569,628,634,652,718,777,826,901,959,961]){
    const result=await p.evaluate(at=>window.__probe.sample(at),at)
    console.log('At',at,Math.round(result.travel),result.state,result.stats.visible,result.stats.active,result.stats.tris)
    entries.push(result)
    await capture(at)
    if(at===634){
      assert.equal(result.state,1)
      assert.equal(await p.locator('#target').innerText(),'Asan')
      await p.getByRole('button',{name:'Run',exact:true}).click()
    }
  }
  const end=await measure()
  assert.equal(end.state,2);assert.equal(end.stamps,2);assert.ok(end.stats.peak<=42)
  assert.equal(await p.locator('#target').innerText(),'Delivered!')
  await p.locator('#action').click()
  assert.equal((await measure()).state,0)
  assert.equal((await measure()).travel,0)
  assert.equal(errors.length,0)
  writeFileSync('checks/route.json',JSON.stringify(entries,null,2))
}finally{await b.close()}
