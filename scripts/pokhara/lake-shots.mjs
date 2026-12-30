// Several fixed views of the lake front in the built Pokhara page, one browser for all.
//   node scripts/pokhara/lake-shots.mjs outDir "name hour eyeX,eyeY,eyeZ atX,atY,atZ" ...
import sharp from 'sharp'
import {openBrowser,gameURL} from '../headless.mjs'
const [out,...views]=process.argv.slice(2),[w,h]=(process.env.SIZE??'960x600').split('x').map(Number)
const b=await openBrowser(),t0=Date.now()
try{
  // Like capturePage, with more patience: a busy machine needs minutes for the first picture.
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});p.setDefaultTimeout(1e6)
  p.on('pageerror',e=>console.error(String(e).slice(0,600)));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,900))})
  await p.addInitScript(q=>{try{localStorage.setItem('galli-settings',JSON.stringify({quality:q}))}catch{}},process.env.GALLI_QUALITY||'medium')
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{polling:2000});await p.evaluate(()=>document.getElementById('loading').remove())
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  console.log('ready',((Date.now()-t0)/1000).toFixed(0)+' s')
  let last=null
  for(const v of views){
    const [name,hour,eye,at]=v.split(' ')
    if(hour!==last){await p.evaluate(h=>window.__probe.setTime(h,'paused',true),+hour);last=hour}
    const e=eye.split(',').map(Number),a=at.split(',').map(Number)
    const info=await p.evaluate(([e,a])=>window.__probe.look(e,a),[e,a])
    // Late parts (crowd, props, signs) arrive over a few pictures.
    for(let i=0;i<(+process.env.WAIT||3);i++)await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const png=await p.screenshot()
    await sharp(png).jpeg({quality:90}).toFile(out+'/'+name+'.jpg')
    console.log(name,((Date.now()-t0)/1000).toFixed(0)+' s',info?.stats?.triangles??'')
  }
}finally{await b.close()}
