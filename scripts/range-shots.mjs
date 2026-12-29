// Pictures of the mountains from fixed places at chosen hours:
//   node scripts/range-shots.mjs build.html outdir set [quality] [WxH]   sets: name of a list below
process.env.GALLI_OUT=process.argv[2];process.env.GALLI_GPU??='linux';process.env.GALLI_LIMIT??='175'
process.env.GALLI_QUALITY=process.argv[5]??'high'
const [w,h]=(process.argv[6]??'1440x900').split('x').map(Number)
const {openBrowser,capturePage}=await import('./headless.mjs')
import {writeFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
const V={ // eye (height over sea-level zero = Kathmandu square), target
 basantapur:[[-300,2.4,262],[-240,14,-300]], roof:[[-300,24,300],[300,85,-1800]], ring:[[-1215,3,-2037],[-900,60,-3500]],
 swayam:[[-1811,82,-1000],[1200,250,-5000]], bhaktapur:[[11600,8,1250],[12300,120,-1800]], koteshwor:[[4300,22,2300],[7000,260,-3000]],
 h100:[[0,100,600],[1500,190,-4000]], h500:[[0,500,1500],[2200,560,-5000]], h1500:[[0,1500,2500],[2200,1240,-5000]],
 south:[[0,140,-600],[600,190,4500]], west:[[600,60,300],[-4000,190,500]], h500w:[[1500,500,1500],[-2500,560,-5000]],
 tele:[[0,300,600],[1800,560,-3800]], h1500e:[[3000,1500,2500],[9000,1240,-3500]] }
const S={
 before:[...['basantapur','roof','ring','swayam','bhaktapur','h100','h500','h1500'].map(v=>[v,9]),...['h500','swayam'].flatMap(v=>[[v,6.3],[v,12.5],[v,17.9],[v,23],[v,10,'rain']]),['south',9],['west',16]],
 look:[['h500',9],['swayam',9],['roof',9],['h500',6.3],['h500',17.9],['h1500',12.5],['h500w',16],['bhaktapur',9],['h500',23],['h1500e',7.5]],
 quick:[['h500',9],['swayam',7],['h1500',17.6]],
}
const list=S[process.argv[4]]??process.argv[4].split(',').map(s=>{const [v,t,k]=s.split('@');return [v,+(t??9),k]})
mkdirSync(process.argv[3],{recursive:true})
const b=await openBrowser()
b.on('context',c=>c.setDefaultTimeout(150000))
const T=Date.now()
try{
 const p=await capturePage(b,w,h);console.log('open',(Date.now()-T)/1000)
 await p.evaluate(()=>window.__probe.manualFrames(true))
 console.log('triangles of land',await p.evaluate(()=>{const g=__probe.scene().getObjectByName('mountains');let n=0;g?.traverse(c=>n+=c.geometry?.index?.count??0);return Math.round(n/3)}))
 for(const [v,t,k='sun'] of list){
  const data=await p.evaluate(async([v,t,k])=>{
   const q=window.__probe;q.setTime(t,'paused',true)
   q.setWeather({sun:{cloud:.13,rain:0,fog:0},clear:{cloud:0,rain:0,fog:0},rain:{cloud:1,rain:1,fog:.25},overcast:{cloud:1,rain:0,fog:.09},haze:{cloud:.24,rain:0,fog:.36},fog:{cloud:.45,rain:0,fog:1}}[k],true)
   q.look(...v);for(let i=0;i<3;i++)q.inspectLight()
   return document.querySelector('#world').toDataURL('image/png').split(',')[1]
  },[V[v],t,k])
  await sharp(Buffer.from(data,'base64')).jpeg({quality:92}).toFile(`${process.argv[3]}/${v}-${t}${k==='sun'?'':'-'+k}.jpg`)
 }
 console.log('done',(Date.now()-T)/1000)
}finally{await b.close()}
