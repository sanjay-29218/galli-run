// The open land from fixed cameras, for comparing two builds.
//   GALLI_OUT=game.html node scripts/land-views.mjs folder [name,name] [--hour 17.3] [--sky rain] [--size 1280x800]
process.env.GALLI_GPU??='metal'
import {mkdirSync} from 'node:fs'
const {openBrowser,capturePage}=await import('./headless.mjs')
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf('--'+n);return i<0?null:args.splice(i,2)[1]}
const [w,h]=(opt('size')??'1280x800').split('x').map(Number),sky=opt('sky'),hour=opt('hour'),tail=opt('tail')??''
export const views={
  river:[[5497.54,3,-619.48],[5700,3,-560]],
  riverN:[[5497.54,4,-619.48],[5450,3,-900]],
  air50:[[5497,50,-619],[6100,0,-900]],
  air90:[[9600,90,2300],[10300,0,2600]],
  air150:[[5497,150,-619],[6500,0,-1400]],
  airport:[[5002,25,1047],[5150,0,1500]],
  airportEye:[[4960,1.8,1250],[5060,2,1500]],
  plain:[[9600,2,2300],[9750,1,2420]],
  bhaktapur:[[11200,120,3000],[10200,0,2300]],
  south:[[3000,110,4800],[3600,0,6400]],
  tree:[[900,1.8,905],[912,5,880]],
  high500:[[320,500,1900],[600,0,-1500]],
  high1500:[[1500,1500,4200],[1700,0,-1500]],
  airfield:[[6900,600,2400],[4500,0,700]],
  ringroad:[[-3300,350,2600],[-1500,0,900]],
}
const [out,names]=args
mkdirSync(out,{recursive:true})
const b=await openBrowser()
try{
  const p=await capturePage(b,w,h)
  if(hour)await p.evaluate(h=>window.__probe.setTime(h,'paused',true),+hour)
  if(sky==='rain')await p.locator('[data-weather=rain]').dispatchEvent('click')
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  const list=(names??Object.keys(views).join()).split(',')
  for(const name of list){
    const [e,a]=views[name]??name.split('/').map(s=>s.split('_').map(Number))
    const info=await p.evaluate(async([e,a,wait])=>{
      let i
      for(let k=0;k<wait;k++){i=window.__probe.look(e,a);await new Promise(r=>setTimeout(r,20))}
      return i
    },[e,a,e[1]>12?55:12])
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const file=out+'/'+name.replaceAll('/','-')+tail+'.jpg'
    await p.screenshot({path:file,type:'jpeg',quality:86})
    console.log(file,info.stats.calls,Math.round(info.stats.tris/1000)+'k')
  }
}finally{await b.close()}
