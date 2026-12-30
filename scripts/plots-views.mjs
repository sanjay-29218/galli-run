// The ground between the houses at eye level: plots of every kind, always the same places.
//   GALLI_OUT=game.html node scripts/plots-views.mjs outDir [names,…|all] [--hour 10] [--sky rain] [--big]
process.env.GALLI_GPU??='metal'
process.env.GALLI_LIMIT??='240'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
const {openBrowser,capturePage}=await import('./headless.mjs')
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf('--'+n);return i<0?null:args.splice(i,2)[1]}
const hour=+(opt('hour')??10.5),sky=opt('sky'),big=args.includes('--big')&&args.splice(args.indexOf('--big'),1),[out='checks/ground/plots',want='all']=args
export const views=JSON.parse((await import('node:fs')).readFileSync(new URL('./plots-views.json',import.meta.url),'utf8'))
mkdirSync(out,{recursive:true})
const pick=Object.entries(views).filter(([n])=>want==='all'||want.split(',').some(w=>n===w||w.endsWith('*')&&n.startsWith(w.slice(0,-1))))
const b=await openBrowser(),shots=[]
try{
  const p=await capturePage(b,1280,800)
  p.on('console',m=>{if(/program not valid|ERROR:/.test(m.text())){console.error(m.text().slice(0,900));process.exit(1)}})
  await p.evaluate(h=>window.__probe.setTime(h,'paused',true),hour)
  if(sky==='rain')await p.locator('[data-weather=rain]').dispatchEvent('click')
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  for(const [name,[e,at]] of pick){
    // The player stands behind the lens: vehicles far from the player fade out (src/lens.js).
    await p.evaluate(([e,a])=>{
      const x=a[0]-e[0],z=a[2]-e[2],d=Math.hypot(x,z)||1
      window.__probe.goto([e[0]-4*x/d,e[2]-4*z/d],Math.atan2(x,z))
      for(let k=0;k<3;k++)window.__probe.look(e,a)
    },[e,at])
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const buf=await p.screenshot({type:'jpeg',quality:88});if(big)await sharp(buf).toFile(out+'/'+name+'.jpg');shots.push([name,buf])
  }
}finally{await b.close()}
for(let i=0;i<shots.length;i+=4){
  const w=960,h=600,parts=await Promise.all(shots.slice(i,i+4).map(async([n,buf],k)=>({left:k%2*w,top:(k>>1)*h,input:await sharp(buf).resize(w,h)
    .composite([{input:Buffer.from(`<svg width="260" height="34"><rect width="260" height="34" fill="#000a"/><text x="8" y="24" font-size="20" fill="#fff" font-family="Helvetica">${n}</text></svg>`),left:0,top:0}]).toBuffer()})))
  await sharp({create:{width:2*w,height:Math.ceil(parts.length/2)*h,channels:3,background:'black'}}).composite(parts).jpeg({quality:86}).toFile(`${out}/sheet-${String(i/4+1).padStart(2,'0')}.jpg`)
}
