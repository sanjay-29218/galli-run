// The level is changed while the fine mountains are still on their way: what is drawn afterwards
// must belong to the last level chosen.   GALLI_GPU=metal GALLI_OUT=... node scripts/quality-race-check.mjs
import assert from 'node:assert/strict'
import {openBrowser,waitForCity,gameURL} from './headless.mjs'
const seen={}
for(const [name,steps] of Object.entries({slow:['low'],late:['medium','low'],quick:['medium','high','medium','low']})){
  // Each race starts in a fresh browser, with exclusive use of the GPU.
  const b=await openBrowser()
  try{
    const p=await b.newPage({viewport:{width:1000,height:600}})
    p.on('pageerror',e=>{seen.fault=e.message})
    await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({quality:'high'})))
    if(process.env.GALLI_GPU==='software')await p.addInitScript(waitForCity)
    await p.goto(gameURL+'#qa')
    await p.waitForFunction(()=>window.__probe?.info().mountains?.fine,null,{timeout:60000})
    // On as soon as each level is there: its mountains take a second or more longer.
    for(const level of steps){
      await p.evaluate(l=>{const q=document.querySelector('#quality');q.value=l;q.onchange()},level)
      await p.waitForFunction(l=>galliQ.name===l,level,{timeout:30000,polling:20})
    }
    await p.waitForTimeout(12000)
    seen[name]=await p.evaluate(()=>[galliQ.name,__probe.info().mountains,__probe.info().stats.geometries])
  }finally{await b.close()}
}
console.log(JSON.stringify(seen))
assert(!seen.fault,seen.fault)
for(const n of ['slow','late','quick']){
  assert.equal(seen[n][0],'low',n);assert.equal(seen[n][1].fine,false,n+' kept the full mountains')
  // Each set of mountains is some seventy meshes: none may be left behind.
  assert(seen[n][2]<seen.slow[2]+50,n+' left mountains in memory')
}
