// (Measure a build against itself first: that is the noise.)
// What the horizon costs the graphics chip: two builds, measured in turn at the same places.
//   GALLI_QUALITY=high node scripts/range-ab.mjs old.html new.html [WxH]
process.env.GALLI_GPU??='linux';process.env.GALLI_LIMIT??='178'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {loadavg} from 'node:os'
const {openBrowser}=await import('./headless.mjs')
const [a,b_,size='1440x900']=process.argv.slice(2),[width,height]=size.split('x').map(Number),quality=process.env.GALLI_QUALITY??'high'
const views={roof:[[-300,24,300],[300,85,-1800]],ring:[[-1215,3,-2037],[-900,60,-3500]],h500:[[0,500,1500],[2200,560,-5000]],h1500:[[0,1500,2500],[2200,1240,-5000]]}
const b=await openBrowser(),t0=Date.now(),// Others use this chip too and can only make a picture slower: the fastest ones are the build's own.
  mid=l=>{const s=l.sort((x,y)=>x-y).slice(0,3);return s.reduce((a,b)=>a+b)/s.length}
b.on('context',c=>c.setDefaultTimeout(150000))
try{
  const pages=await Promise.all([a,b_].map(async f=>{
    const p=await b.newPage({viewport:{width,height},deviceScaleFactor:1})
    p.on('pageerror',e=>console.error(e.message))
    await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),quality)
    await p.goto(pathToFileURL(resolve(f)).href+'#qa');await p.waitForFunction(()=>window.__probe);await p.evaluate(()=>window.__probe.manualFrames(true))
    return p
  }))
  // The finer relief arrives after Play: measure with it, and say how much land there is.
  const land=()=>{const g=__probe.scene().getObjectByName('mountains');let n=0;g?.traverse(c=>n+=c.geometry?.index?.count??0);return Math.round(n/3)}
  if(quality!=='low')for(let i=0;i<12&&await pages[1].evaluate(land)<2e5;i++)await pages[1].waitForTimeout(1000)
  console.log('triangles of the new land',await pages[1].evaluate(land))
  console.log(quality,size,'open',((Date.now()-t0)/1000).toFixed(0),'s')
  for(const [name,v] of Object.entries(views)){
    if(process.env.VIEWS&&!process.env.VIEWS.split(',').includes(name))continue
    const got=[[],[]]
    for(const p of pages)await p.evaluate(v=>{__probe.setTime(9,'paused',true);__probe.look(...v)},v)
    for(let r=0;r<+(process.env.ROUNDS??5);r++)for(const i of r%2?[1,0]:[0,1]){
      got[i].push(await pages[i].evaluate(async()=>{const l=[];for(let k=0;k<4;k++)l.push((await __probe.inspectLight(true)).timings.scene);return Math.min(...l)}))
      if(Date.now()-t0>172e3)break
    }
    // The two only compare while they draw the same city: say what each one drew.
    const drawn=[];for(const p of pages)drawn.push(await p.evaluate(()=>{const r=__probe.info().stats;return JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k,v])=>/tri|call|draw/i.test(k)&&typeof v==='number')))}))
    console.log('  drew: old',drawn[0],'new',drawn[1])
    console.log(name.padEnd(8),'scene pass ms: old',mid(got[0]).toFixed(2),'new',mid(got[1]).toFixed(2),'difference',(mid(got[1])-mid(got[0])).toFixed(2),'rounds',got[1].length,'load',loadavg()[0].toFixed(1))
  }
}finally{await b.close()}
