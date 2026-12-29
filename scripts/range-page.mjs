// The mountains alone, for looking and measuring without the city: opens in two seconds.
//   node scripts/range-page.mjs OUTDIR city:view@hour[@weather] ... [--size WxH] [--level low|high] [--fov 57] [--time]
// Views are eye;target in metres (x,height over zero,z). GALLI_RELIEF: folder of the packs.
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
process.env.GALLI_GPU??='linux';process.env.GALLI_LIMIT??='170'
const args=process.argv.slice(2),opt=(n,d)=>{const i=args.indexOf('--'+n);return i<0?d:args.splice(i,2)[1]},flag=n=>{const i=args.indexOf('--'+n);if(i>=0)args.splice(i,1);return i>=0}
const [w,h]=opt('size','1440x900').split('x').map(Number),level=opt('level','high'),fov=+opt('fov',57),timing=flag('time'),out=args.shift()
const VIEWS={
  kathmandu:{roof:'-300,24,300;300,85,-1800',swayam:'-1811,82,-1000;1200,250,-5000',bhaktapur:'11600,18,1250;12300,150,-1800',h100:'0,100,600;1500,190,-4000',
    h500:'0,500,1500;2200,560,-5000',h1500:'0,1500,2500;2200,1240,-5000',h500w:'1500,500,1500;-2500,560,-5000',h1500e:'3000,1500,2500;9000,1240,-3500',south:'0,140,-600;600,190,4500',west:'600,60,300;-4000,190,500',
    lang:'0,500,1500;1700,860,-5000',east:'2000,500,0;8000,760,-2200',h1500s:'0,1500,-2500;1200,1240,5000',fields:'14500,60,-500;14000,130,-4000'},
  pokhara:{lake:'0,12,0;-60,900,-4000',shore:'-1500,6,2200;-900,820,-4000',air:'0,900,3000;-200,1200,-4000',peak:'0,12,0;-240,840,-4000'}}
const relief=process.env.GALLI_RELIEF??'assets/range'
const worker=(await build({entryPoints:['src/range/worker.js'],write:false,format:'iife',bundle:true,minify:true,target:['es2022']})).outputFiles[0].text
const js=(await build({entryPoints:['scripts/range-demo.js'],write:false,format:'iife',bundle:true,define:{RANGE_WORKER:JSON.stringify(worker)},target:['es2022']})).outputFiles[0].text
mkdirSync(out,{recursive:true})
const file=n=>readFileSync(n).toString('base64'),pages={}
const cities=[...new Set(args.map(a=>a.split(':')[0]))]
const {openBrowser}=await import('./headless.mjs')
for(const city of cities){
  pages[city]=resolve(out,`demo-${city}.html`)
  writeFileSync(pages[city],`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000}</style><canvas id="c"></canvas><script>globalThis.PACKS=${JSON.stringify({early:file(`${relief}/${city}-early.bin.gz`),fine:file(`${relief}/${city}-fine.bin.gz`),far:file('data/terrain.bin')})};globalThis.SETUP=${JSON.stringify({city,w,h,level,fov})}</script><script>${js.replace(/<\/script/g,'<\\/script')}</script>`)
}
const b=await openBrowser()
b.on('context',c=>c.setDefaultTimeout(120000))
try{
  for(const city of cities){
    const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1}),t=Date.now()
    p.on('console',m=>{if(!/GPU stall|no longer repeat/.test(m.text()))console.log(m.text().slice(0,1800))});p.on('pageerror',e=>console.error(e.message))
    await p.goto(pathToFileURL(pages[city]).href)
    await p.waitForFunction(()=>window.demo)
    console.log(city,'ready in',Date.now()-t,'ms',JSON.stringify(await p.evaluate(()=>window.demo)))
    for(const a of args.filter(a=>a.startsWith(city+':'))){
      const [name,hour='9',weather='sun']=a.slice(city.length+1).split('@'),spot=VIEWS[city][name]??name
      const [eye,at]=spot.split(';').map(s=>s.split(',').map(Number))
      const r=await p.evaluate(q=>window.shoot(q),{eye,at,hour:+hour,weather,timing})
      console.log(a,JSON.stringify(r.info))
      await sharp(Buffer.from(r.data,'base64')).jpeg({quality:93}).toFile(`${out}/${city}-${VIEWS[city][name]?name:createHash('md5').update(name).digest('hex').slice(0,5)}-${hour}${weather==='sun'?'':'-'+weather}${level==='high'?'':'-'+level}.jpg`)
    }
    await p.close()
  }
}finally{await b.close()}
