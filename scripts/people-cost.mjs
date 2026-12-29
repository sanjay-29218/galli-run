// What the people cost: two builds side by side in one browser, measured in turns, so that other work on the
// computer slows both alike. Same places, same random numbers.
//   node scripts/people-cost.mjs before.html after.html [low,high] [rounds]
process.env.GALLI_GPU??='metal'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const {openBrowser}=await import('./headless.mjs')
const [a,b,levels='low,high',rounds=9]=process.argv.slice(2),places={Bazaar:[318,-151,1.056],Pavement:[455,668,0],Empty:[-330,262,.176]}
const browser=await openBrowser(),mid=l=>[...l].sort((x,y)=>x-y)[l.length>>1]
try{
  for(const level of levels.split(',')){
    const pages=[]
    for(const f of [a,b]){
      const c=await browser.newContext({viewport:{width:1366,height:768}}),p=await c.newPage()
      await p.addInitScript(q=>{let s=4891;Math.random=()=>((s=s*16807%2147483647)/2147483647);localStorage.setItem('galli-settings',JSON.stringify({quality:q}))},level)
      await p.goto(pathToFileURL(resolve(f)).href+'#qa');await p.waitForFunction(()=>window.__probe?.walkers()?.length>20,null,{timeout:60000});await p.waitForTimeout(2500)
      await p.evaluate(()=>__probe.manualFrames(true));pages.push(p)
    }
    for(const [name,[x,z,h]] of Object.entries(places)){
      for(const p of pages)await p.evaluate(async([x,z,h])=>{__probe.manualFrames(false);__probe.goto([x,z],h);await new Promise(r=>setTimeout(r,1500));__probe.manualFrames(true);__probe.bench(20)},[x,z,h])
      const rows=[[],[]]
      for(let i=0;i<rounds;i++)for(const k of i%2?[1,0]:[0,1])rows[k].push(await pages[k].evaluate(async()=>{const g=__probe,c=g.bench(6),t=(await g.inspectLight(true)).timings;return [c.cpuMs,t.scene+(t.shadows||0),g.walkers().filter(w=>w.root.visible).length]}))
      const col=(k,c)=>mid(rows[k].map(r=>r[c])),show=c=>`${col(0,c).toFixed(2)} -> ${col(1,c).toFixed(2)}`
      console.log(level.padEnd(5),name.padEnd(9),'script ms',show(0),'| chip scene+shadow ms',show(1),'| people',col(0,2),col(1,2))
    }
    for(const p of pages)await p.context().close()
  }
}finally{await browser.close()}
