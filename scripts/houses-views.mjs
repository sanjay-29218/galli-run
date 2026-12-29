// Ordinary streets of twenty districts and ten flights over them, as contact sheets.
//   GALLI_OUT=game.html node scripts/houses-views.mjs outDir [street|air|near|all|names,…] [--hour 10] [--sky rain] [--set blocks=.1] [--big]
// The street nearest to each point is taken from the map, so the places stay the same between builds.
process.env.GALLI_GPU??='metal'
process.env.GALLI_LIMIT??='240'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
const {openBrowser,capturePage}=await import('./headless.mjs')
const args=process.argv.slice(2),opt=n=>{const i=args.indexOf('--'+n);return i<0?null:args.splice(i,2)[1]}
const hour=+(opt('hour')??10.5),sky=opt('sky'),dial=opt('set')?.split('='),size=(opt('size')??'1280x800').split('x').map(Number)
const big=args.includes('--big')&&args.splice(args.indexOf('--big'),1)
const [out='checks/houses/views',want='all']=args
mkdirSync(out,{recursive:true})
// [x, z, widest road kind wanted]
export const streets={baneshwor:[2350,1650,1],baneshwor2:[2700,2100,2],chabahil:[3560,-1480,1],chabahil2:[3300,-1750,1],
  kalanki:[-2500,1250,1],kalanki2:[-2300,1700,1],lazimpat:[1050,-1900,1],lazimpat2:[1300,-1500,1],kirtipur:[-3240,2900,1],kirtipur2:[-2900,2700,1],
  thimi:[7600,3000,1],thimi2:[7900,3250,1],patan:[1700,3850,1],patan2:[1300,3500,1],asan:[420,-60,1],asan2:[150,-250,1],
  ring:[-2650,1000,3],ring2:[4000,2100,3],edge:[-3700,2300,1],edge2:[5800,3000,1]}
const air={baneshwor:[2350,1650],chabahil:[3560,-1480],kalanki:[-2500,1250],lazimpat:[1050,-1900],kirtipur:[-2900,2700],
  thimi:[7900,3250],patan:[1700,3850],asan:[420,-60],balaju:[-1300,-1900],edge:[5800,3000]}
const data=valley(),index=cityIndex(data,places)
function eye([x,z,kind]){
  let best=null,score=1e9
  index.nearest(x,z,()=>false)
  for(let i=Math.floor(x/64)-3;i<=Math.floor(x/64)+3;i++)for(let j=Math.floor(z/64)-3;j<=Math.floor(z/64)+3;j++)
    for(const l of index.lanesIn(i,j)){
      const d=Math.sqrt(l.d2);if(d<16||l.w<2.4||(kind===3?l.k<3:l.k>kind||l.k<1))continue
      const s=Math.hypot(l.a[0]-x,l.a[1]-z)-d*.7
      if(s<score){score=s;best=l}
    }
  const l=best,d=Math.sqrt(l.d2),u=l.dx/d,v=l.dz/d,o=l.w*.22
  const p=[l.a[0]+u*2-v*o,l.a[1]+v*2+u*o]
  return [[p[0],1.7,p[1]],[p[0]+u*18+v*o*.5,3.4,p[1]+v*18-u*o*.5]]
}
const list=[]
for(const [n,p] of Object.entries(streets))list.push(['s-'+n,...eye(p)])
Object.entries(air).forEach(([n,[x,z]],i)=>{
  const h=[22,32,45,60,90][i%5],a=i*1.3,r=h*1.25
  list.push(['a-'+n,[x-Math.cos(a)*r,h,z-Math.sin(a)*r],[x+Math.cos(a)*r*.5,2,z+Math.sin(a)*r*.5]])
})
const pick=list.filter(([n])=>want==='all'||want==='street'&&n[0]==='s'||want==='air'&&n[0]==='a'||want.split(',').includes(n))
const b=await openBrowser(),shots=[]
try{
  const p=await capturePage(b,...size)
  p.on('console',m=>{if(/program not valid|ERROR:/.test(m.text())){console.error('The shaders do not compile');process.exit(1)}})
  await p.evaluate(h=>window.__probe.setTime(h,'paused',true),hour)
  // --set blocks=.1 brings the distant houses close, to compare them with the full ones.
  if(dial)await p.evaluate(([k,v])=>{galliQ[k]=+v},dial)
  if(sky==='rain')await p.locator('[data-weather=rain]').dispatchEvent('click')
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  for(const [name,e,at] of pick){
    const info=await p.evaluate(([e,a])=>window.__probe.look(e,a),[e,at])
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const buf=await p.screenshot({type:'jpeg',quality:88})
    if(big)await sharp(buf).toFile(out+'/'+name+'.jpg')
    shots.push([name,buf]);console.log(name,e.map(v=>+v.toFixed(1)).join(),at.map(v=>+v.toFixed(1)).join(),info.stats.calls,Math.round(info.stats.tris/1000)+'k')
  }
}finally{await b.close()}
// Four to a sheet, named in the corner.
for(let i=0;i<shots.length;i+=4){
  const w=960,h=Math.round(w*size[1]/size[0]),group=shots.slice(i,i+4)
  const parts=await Promise.all(group.map(async([n,buf],k)=>({left:k%2*w,top:(k>>1)*h,input:await sharp(buf).resize(w,h)
    .composite([{input:Buffer.from(`<svg width="260" height="34"><rect width="260" height="34" fill="#000a"/><text x="8" y="24" font-size="20" fill="#fff" font-family="Helvetica">${n}</text></svg>`),left:0,top:0}]).toBuffer()})))
  await sharp({create:{width:2*w,height:Math.ceil(group.length/2)*h,channels:3,background:'black'}}).composite(parts).jpeg({quality:86}).toFile(`${out}/sheet-${String(i/4+1).padStart(2,'0')}.jpg`)
}
