// Pictures of the large city places from the built Pokhara game, many in one browser.
//   GALLI_OUT=game.html node scripts/pokhara/city-game.mjs outdir name@hour:ex,ey,ez,tx,ty,tz ...
// East and south in metres; heights above the ground under each point. "!" after the hour: eye height above the target's ground.
globalThis.POKHARA=true;globalThis.galliHasTerrain=true
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const terrain=await import('../../src/terrain.js');terrain.initTerrain(new Uint8Array(readFileSync('data/pokhara/terrain.bin')))
const {openBrowser,gameURL}=await import('../headless.mjs')
const [dir,...list]=process.argv.slice(2);mkdirSync(dir,{recursive:true})
const browser=await openBrowser()
try{
  // A busy server without a graphics chip needs about twelve minutes to open the city and two for
  // each picture: ask for about five at a time, most important first. Every picture is saved at once.
  const opened=Date.now(),page=await browser.newPage({viewport:{width:640,height:400},deviceScaleFactor:1});page.setDefaultTimeout(1300000)
  page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,600))})
  await page.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY||'medium')
  const beat=setInterval(()=>console.log('opening',Math.round((Date.now()-opened)/1000),'s'),120000)
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:1000});clearInterval(beat)
  await page.evaluate(()=>{document.getElementById('loading')?.remove();window.__probe.manualFrames(true)});console.log('opened',Date.now()-opened,'ms')
  let last=null
  for(const item of list){
    const [,name,hour,mark,rest]=item.match(/^([\w-]+)@([\d.]+)(!?):(.+)$/),[ex,ey,ez,tx,ty,tz]=rest.split(',').map(Number),started=Date.now()
    const ground=terrain.rise(tx,tz),e=[ex,(mark?ground:terrain.rise(ex,ez))+ey,ez],t=[tx,ground+ty,tz]
    if(hour!==last){await page.evaluate(h=>window.__probe.setTime(h,'paused',true),+hour);last=hour}
    await page.evaluate(p=>window.__probe.goto(p,0),[ex,ez])
    const [stats,url]=await page.evaluate(([e,t])=>{const info=window.__probe.look(e,t);return [info?.stats??null,document.getElementById('world').toDataURL('image/jpeg',.9)]},[e,t])
    writeFileSync(`${dir}/${name}.jpg`,Buffer.from(url.split(',')[1],'base64'))
    console.log(name,JSON.stringify(stats),Date.now()-started,'ms')
  }
}finally{await browser.close()}
