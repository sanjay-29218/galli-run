// Frame time of several builds, in turn, in one browser on a quiet machine.
//   QUALITY=high VIEWS=Asan,Patan ROUNDS=8 node scripts/compare-builds.mjs a.html b.html ...
process.env.GALLI_GPU??='metal'
import {loadavg} from 'node:os'
import {basename} from 'node:path'
const {openBrowser}=await import('./headless.mjs'),{page,views,prepare}=await import('./gpu-views.mjs')
const files=process.argv.slice(2),want=(process.env.VIEWS||'Asan,RingRoad,Patan,Roof,Night').split(','),rounds=+(process.env.ROUNDS||8)
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
const b=await openBrowser(),make=b.newPage.bind(b)
b.newPage=async o=>{const p=await make(o);await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.QUALITY||'high');return p}
try{
  const pages=[];for(const f of files)pages.push(await page(b,f))
  for(const name of want){
    const v=views.find(v=>v[0]===name),got=files.map(()=>({cpu:[],all:[]}));let info=[]
    for(const p of pages)await prepare(p,v)
    for(let r=0;r<rounds;r++)for(let j=0;j<pages.length;j++){
      const i=r%2?pages.length-1-j:j,s=await pages[i].evaluate(()=>{__probe.bench(4);return __probe.bench(12)})
      got[i].cpu.push(s.cpuMs);got[i].all.push(s.frameMs)
    }
    for(const p of pages)info.push(await p.evaluate(()=>{const s=__probe.info().stats;return `${s.calls} draws ${Math.round(s.tris/1000)}k`}))
    console.log(name);files.forEach((f,i)=>console.log('  ',basename(f,'.html').padEnd(12),'frame',med(got[i].all).toFixed(2),'best',Math.min(...got[i].all).toFixed(2),'cpu',med(got[i].cpu).toFixed(2),info[i]))
  }
  console.log('load',loadavg()[0].toFixed(2))
}finally{await b.close()}
