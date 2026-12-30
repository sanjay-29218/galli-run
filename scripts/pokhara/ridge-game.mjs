// Pictures of the hilltops from the built Pokhara game, many in one browser.
//   GALLI_OUT=game.html node scripts/pokhara/ridge-game.mjs outdir "peace@17:0,34,1.7>0,0,14" [...]
// place@hour:u,v,height>u,v,height in the place's own frame, heights above its level.
process.env.GALLI_LIMIT='1450'
globalThis.POKHARA=true;globalThis.galliHasTerrain=true
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const terrain=await import('../../src/terrain.js');terrain.initTerrain(new Uint8Array(readFileSync('data/pokhara/terrain.bin')))
const sites=await import('../../src/pokhara/places/index.js'),{openBrowser,gameURL}=await import('../headless.mjs')
// The slot allows 25 minutes; opening alone can take ten on a busy day.
const turns={peace:-1.2009,shiva:.57,tower:.58,meadow:-1.12},[dir,...list]=process.argv.slice(2);mkdirSync(dir,{recursive:true})
const browser=await openBrowser()
try{
  // A shared server without a graphics chip may need several minutes to open the city.
  const page=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:1}),opened=Date.now();page.setDefaultTimeout(900000)
  page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))})
  await page.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY||'medium')
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:1000})
  await page.evaluate(()=>{document.getElementById('loading')?.remove();window.__probe.manualFrames(true)});console.log('opened',Date.now()-opened)
  let last=null
  for(const [i,item] of list.entries()){
    const [,name,hour,eye,to]=item.match(/^(\w+)@([\d.]+):(.+)>(.+)$/),p=sites[name],a=turns[name],[sx,sz]=p.stops[0],zero=terrain.rise(sx,sz)+(p.floor?.(sx,sz)??0)
    const at=s=>{const [u,v,h]=s.split(',').map(Number),x=p.at[0]+u*Math.cos(a)-v*Math.sin(a),z=p.at[1]+u*Math.sin(a)+v*Math.cos(a);return [x,name==='meadow'?terrain.rise(x,z)+h:zero+h,z]}
    if(hour!==last){await page.evaluate(h=>window.__probe.setTime(h,'paused',true),+hour);last=hour}
    const e=at(eye),t=at(to),started=Date.now()
    await page.evaluate(([x,z,h])=>window.__probe.goto([x,z],h),[e[0],e[2],0])
    // Read the canvas in the task that drew it: animation frames starve under a software renderer.
    const [stats,url]=await page.evaluate(([e,t])=>{const info=window.__probe.look(e,t);return [info?.stats??null,document.getElementById('world').toDataURL('image/jpeg',.9)]},[e,t])
    writeFileSync(`${dir}/${String(i).padStart(2,'0')}-${name}-${hour}.jpg`,Buffer.from(url.split(',')[1],'base64'))
    console.log(i,item,JSON.stringify(stats),Date.now()-started)
  }
}finally{await browser.close()}
