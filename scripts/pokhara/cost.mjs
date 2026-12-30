// Frame cost at the famous places of whichever city the built page is, heaviest first.
//   GALLI_OUT=game.html [GALLI_QUALITY=low] node scripts/pokhara/cost.mjs <places.json>   {name:[x,z,heading]}
import {openBrowser,gameURL} from '../headless.mjs'
import {readFileSync} from 'node:fs'
const spots=JSON.parse(readFileSync(process.argv[2])),browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(150000)
  await page.addInitScript(q=>{localStorage.setItem('galli-settings',JSON.stringify({quality:q}));window.__stepViews=true},process.env.GALLI_QUALITY||'high')
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:500})
  await page.evaluate(()=>{document.getElementById('loading')?.remove();window.__probe.setTime(11,'paused',true);window.__probe.manualFrames(true)})
  const rows=[]
  for(const [name,[x,z]] of Object.entries(spots)){
    let worst=null
    await page.evaluate(([x,z])=>window.__probe.goto([x,z],0),[x,z])
    for(let k=0;k<6;k++)await page.evaluate(()=>{window.__probe.bench(3);return new Promise(r=>setTimeout(r,60))})
    for(const h of [0,1.57,3.14,4.71]){
      const r=await page.evaluate(([x,z,h])=>{const q=window.__probe;q.goto([x,z],h);q.bench(4);const a=[q.bench(5),q.bench(5),q.bench(5)].sort((a,b)=>a.frameMs-b.frameMs)[0],s=q.info().stats;return {...a,tris:s.tris,calls:s.calls,scale:s.scale}},[x,z,h])
      if(!worst||r.frameMs>worst.frameMs)worst=r
    }
    rows.push([name,worst])
  }
  rows.sort((a,b)=>b[1].frameMs-a[1].frameMs)
  for(const [n,r] of rows)console.log(n.padEnd(20),String(r.frameMs).padStart(6)+' ms','cpu',r.cpuMs,'k tris',Math.round(r.tris/1000),'calls',r.calls,'scale',r.scale)
}finally{await browser.close()}
