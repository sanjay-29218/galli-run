// The longest pictures while a helicopter flies up to each large place and it is built in full.
//   GALLI_OUT=game.html scripts/pokhara/run scripts/pokhara/near-hitch.mjs [place ...]
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {openBrowser,gameURL} from '../headless.mjs'
globalThis.TERRAIN=gzipSync(readFileSync('data/pokhara/terrain.bin')).toString('base64')
const all=await import('../../src/pokhara/places/index.js')
const keys=process.argv.length>2?process.argv.slice(2):['airport','international','basundhara','bhadrakali','bus','campus','chowk','fishtail','gumba','hospital','mountain','stadium','hemja','zip']
// The airports are as long as their runways: fly to the terminals.
const spot={airport:[[975,1125],90],international:[[4475,2330],150]}
const browser=await openBrowser(),rows=[]
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});page.setDefaultTimeout(150000)
  await page.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY||'high')
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:300})
  await page.evaluate(()=>{document.getElementById('loading')?.remove();__probe.setTime(11,'paused',true)});await page.waitForTimeout(3000)
  for(const k of keys){
    const [at,radius]=spot[k]??[all[k].at,all[k].radius],far=radius+150
    const r=await page.evaluate(async([at,far])=>{
      const q=__probe,go=on=>window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'KeyW',key:'w',bubbles:true})),nap=t=>new Promise(r=>setTimeout(r,t))
      q.goto([at[0]+far,at[1]],-Math.PI/2);q.mount('heli',[at[0]+far,at[1]],-Math.PI/2,60);await nap(1300)
      q.velocity(50);const s=q.pose().ride;go(true)
      const f=[];let last=performance.now(),on=true,tris=[];const tick=now=>{f.push(now-last);last=now;if(on)requestAnimationFrame(tick)};requestAnimationFrame(tick)
      await nap(5600);on=false;go(false);const e=q.pose();f.splice(0,2);f.sort((a,b)=>b-a)
      return {worst:f.slice(0,3).map(Math.round),over25:f.filter(v=>v>25).length,frames:f.length,left:Math.round(Math.hypot(e.pos[0]-at[0],e.pos[1]-at[1]))}
    },[at,far])
    rows.push([k,r]);console.log(k.padEnd(12),'longest pictures',r.worst.join(', '),r.left<radius+70?'':'(NOT NEAR)','ms ·',r.over25,'of',r.frames,'over 25 ms · ended',r.left,'m from the middle, radius',Math.round(radius))
  }
}finally{await browser.close()}
