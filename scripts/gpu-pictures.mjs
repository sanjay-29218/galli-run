// Same environment as gpu-check.mjs. --shadows compares the current build
// with itself, disabling WEBGL_multi_draw only on the left.
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {builds,page,views,prepare} from './gpu-views.mjs'
process.env.GALLI_GPU??='metal'
const {openBrowser}=await import('./headless.mjs')
const shadows=process.argv.includes('--shadows'),out='checks/picture/'+(shadows?'shadows':'views')
if(!shadows&&builds.length!==2)throw Error('Set GALLI_BASE and GALLI_OUT')
mkdirSync(out,{recursive:true})
const browser=await openBrowser(),results=[]
try{
  const file=builds.at(-1)[1]
  const pages=[await page(browser,shadows?file:builds[0][1],shadows),await page(browser,file)]
  for(const v of views){
    for(const p of pages)await prepare(p,v)
    for(const step of v[0]==='Ride'?[34,8,8,8]:[0]){
      const imgs=[],raw=[],draws=[]
      const name=v[0]+(step?results.filter(r=>r.name.startsWith('Ride')).length:'')
      for(const p of pages){
        const {url,calls}=await p.evaluate(n=>{
          const q=window.__probe
          for(let i=0;i<n;i++){q.step(1,null,{throttle:1,boost:true});q.bench(1)}
          q.bench(1)
          return {url:document.querySelector('#world').toDataURL(),calls:q.info().stats.calls}
        },step)
        const buf=Buffer.from(url.split(',')[1],'base64')
        imgs.push(buf);raw.push(await sharp(buf).removeAlpha().raw().toBuffer());draws.push(calls)
      }
      let sum=0,changed=0
      for(let i=0;i<raw[0].length;i++){
        const d=Math.abs(raw[0][i]-raw[1][i]);sum+=d;changed+=d>16
      }
      const row={name,draws,meanAbs:+(sum/raw[0].length).toFixed(4),pctOver16:+(changed*100/raw[0].length).toFixed(3)}
      results.push(row);console.log(row)
      for(const crop of [false,true]){
        const width=crop?560:1440,height=crop?440:900
        const parts=await Promise.all(imgs.map(async(buf,i)=>({
          input:crop?await sharp(buf).extract({left:440,top:340,width,height}).png().toBuffer():buf,left:i*width,top:0})))
        await sharp({create:{width:2*width,height,channels:3,background:'black'}}).composite(parts).png().toFile(out+'/'+name+(crop?'-crop':'')+'.png')
      }
      writeFileSync(out+'/diff.json',JSON.stringify(results,null,2))
    }
  }
}finally{await browser.close()}
