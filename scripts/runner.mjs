// GPU contact sheets. Run from the repo root with e.g.
// ~/.local/bin/heavy node scripts/runner.mjs checks/people/final [game]
import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
import {mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {zipSync} from 'fflate'
import sharp from 'sharp'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const dir=process.argv[2]||'checks/people',mode=process.argv[3]||'all'
mkdirSync(dir,{recursive:true})
const b=await openBrowser()
try{
 if(mode==='game'){
   const p=await capturePage(b,1440,900)
   await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
   await p.screenshot({path:dir+'/street.png'})
   const inspect=async(a,d,up,file)=>{
     await p.evaluate(([a,d,up])=>{
       const q=window.__probe.pose(),[x,z]=q.pos,y=q.y??0,t=q.heading+a
       window.__probe.look([x+d*Math.sin(t),y+up,z-d*Math.cos(t)],[x,y+1.15,z])
     },[a,d,up])
     await p.screenshot({path:dir+'/'+file+'.png'})
     await p.evaluate(()=>window.__probe.look(null))
   }
   await inspect(.48,2.1,1.56,'courier')
   await inspect(2.74,4.25,1.62,'crowd')
   await p.evaluate(()=>window.__probe.mount('moto'))
   await p.waitForFunction(()=>window.__probe.pose().ride?.kind==='moto',null,{timeout:4500})
   await inspect(1.12,2.96,1.22,'motorcycle')
   await p.screenshot({path:dir+'/ride.png'})
   console.log(await p.evaluate(()=>window.__probe.info()))
 }else{
   const files=readdirSync('assets/runtime').filter(n=>/^([FM]\d+|hero\w*|male|female|bag|cycle|cargo|scooter|moto)\.glb$/.test(n))
   const assets=Object.fromEntries(files.map(n=>[n,readFileSync('assets/runtime/'+n)]))
   const art=zipSync(assets,{level:0})
   const js=await build({entryPoints:['research/people/studio.js'],format:'esm',write:false,bundle:true,define:{CITY:JSON.stringify(['all','bench'].includes(mode)?gzipSync(readFileSync('data/valley.bin')).toString('base64'):''),GAME_ART:JSON.stringify(Buffer.from(art).toString('base64'))}})
   const file=resolve(dir,'studio.html')
   writeFileSync(file,'<script type=module>'+js.outputFiles[0].text.replace(/<\/script/ig,'<\\/script')+'</script>')
   const p=await b.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   p.on('pageerror',e=>console.error(e));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,1600))})
   await p.goto(pathToFileURL(file).href)
   await p.waitForFunction(()=>window.shot,null,{timeout:12000})
   const shot=async(...args)=>Buffer.from(await p.evaluate(a=>window.shot(...a),args),'base64')
   async function sheet(name,frames,cols){
     const pictures=[]
     for(const args of frames)pictures.push(await shot(...args))
     const {width,height}=await sharp(pictures[0]).metadata()
     const layers=pictures.map((input,i)=>({input,left:i%cols*width,top:Math.floor(i/cols)*height}))
     await sharp({create:{width:width*cols,height:height*Math.ceil(layers.length/cols),channels:3,background:'#aaa'}}).composite(layers).png().toFile(dir+'/'+name+'.png')
   }
   const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
   if(['all','hair'].includes(mode)){
     for(const shot of ['portrait','nape','follow'])await sheet(shot,seq(3,i=>[shot,i]),3)
   }
   if(['all','hero'].includes(mode)){
     await sheet('faces',seq(3,i=>['face',i]),3)
     await sheet('turn',seq(12,i=>['turn',i/4|0,[0,.78,1.57,3.14][i%4]]),4)
   }
   if(['all','crowd'].includes(mode)){
     await sheet('fit',[2,7,9].flatMap(i=>[0,1.57,2.76].map(a=>['profile',i,a])),3)
     await sheet('nearby',seq(14,i=>['nearby',i]),7)
     await sheet('people',[['crowd',0],['crowd',1]],1)
     await sheet('clothes',[2,1,9,8,12,13].flatMap(i=>[.5,2.55].map(a=>['kit',i,a])),4)
   }
   if(['all','run'].includes(mode)){
     await sheet('bike',[['bike',0,1.57,0,.1],['bike',0,-.73,0,.1]],2)
     await shot('run',0,0,4.2,1)
     const k=(4.2-3.1)/2.8,t=(2.3573+(3.504-2.3573)*k*k*(3-2*k))/4.2/12
     for(const [name,a] of [['side',Math.PI/2],['back',Math.PI]])await sheet(name,seq(12,()=>['run',0,a,4.2,t]),6)
   }
   if(['all','bench'].includes(mode)){
     const report=await p.evaluate(()=>[window.stats(),window.bench(60),window.bench(24),window.contacts(),window.fitting()])
     // Include the backpack and animation libraries, exclude the vehicles.
     const people=Object.fromEntries(Object.entries(assets).filter(([n])=>!/^(cycle|cargo|scooter|moto)\./.test(n)))
     const raw=Object.values(people).reduce((n,b)=>n+b.byteLength,0)
     const encoded=Math.ceil(zipSync(people,{level:9}).byteLength/3)*4
     report.push({raw,encoded})
     console.log(JSON.stringify(report));writeFileSync(dir+'/bench.json',JSON.stringify(report))
     if(encoded>9e6)throw Error('People exceed 9 MB')
     if(report[3].some(m=>!m.contacts||m.mmPerFrame>3))throw Error('Foot plant drift')
   }
   if(['all','roads'].includes(mode)){
     const r=await p.evaluate(()=>window.pavements())
     writeFileSync(dir+'/roads.json',JSON.stringify(r));console.log(r)
   }
   if(errors.length)throw Error(errors[0])
 }
}finally{await b.close()}
