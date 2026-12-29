// Takes every picture on the loading and title screens from the game itself and saves them
// in assets/lobby. Build first, then: GALLI_OUT=build.html node scripts/lobby-shots.mjs [name...]
// Names pick pictures: scene-boudha, card-patan, hour-dusk, sky-rain, face-hero.
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {places,hours} from '../src/lobby-views.js'
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const out='assets/lobby',only=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const sunny={cloud:.13,rain:0,fog:0},rain={cloud:1,rain:.8,fog:.25}
const weathers={sun:sunny,haze:{cloud:.24,rain:0,fog:.36},rain,fog:{cloud:.45,rain:0,fog:.85}}
const cam=(eye,at,hour=9.2,more={})=>({eye,at,hour,...more})
const bouddha=[[5198,24,-1646],[5226,17,-1715]]
const views={
  swayambhu:cam([-1905,97,-942],[-1795,79,-1006],6.45),
  pashupati:cam([3944,6,-462],[3914,4,-500],18.55,{trim:[6,4,92,92]}),
  boudha:cam(...bouddha,17),
  patan:cam([1602,13,3668],[1580,7,3600],17.1),
  // Street pictures use the game's own follow camera, which keeps out of walls.
  gali:{go:[318,-151],dir:.8,hour:19.6,sky:rain,trim:[0,7,85,85]},
  basantapur:cam([-295,26,262],[-200,9,200],16.9),
  thamel:{go:[181,-967],dir:0,hour:10}
}
// [file, view, width, height, quality]
const jobs=[]
const sized=(id,view,w,h,q)=>jobs.push({id,view,w,h,q})
sized('scene-first',views.swayambhu,1440,810,58)
for(const n of ['pashupati','boudha','patan','gali','basantapur','thamel'])sized('scene-'+n,views[n],1280,720,52)
for(const p of places)sized('card-'+p.id,p.id==='swayambhu'?cam([-1880,100,-930],[-1795,76,-1012],6.6):views[p.id],360,216,66)
for(const {id,hour} of hours)sized('hour-'+id,cam(...bouddha,hour),192,128,62)
for(const n of ['sun','haze','rain','fog'])sized('sky-'+n,cam([-1880,100,-930],[-1795,76,-1012],10,{sky:weathers[n]}),192,128,62)
for(const hero of ['hero','heroHood','heroDenim'])sized('face-'+hero,{go:[1595,3598],dir:3.14,hour:8.4,hero},300,400,74)

const b=await openBrowser()
try{
  const p=await capturePage(b,1600,900)
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  // Trees, people and shop signs stream in after the first picture.
  await p.waitForFunction(()=>window.__probe.people().length&&window.__probe.cars().length,null,{timeout:60000})
  await p.waitForTimeout(6000)
  for(const {id,view,w,h,q} of jobs){
    if(only.length&&!only.includes(id))continue
    if(view.hero){
      await p.evaluate(id=>document.querySelector(`#portraits [data-hero=${id}]`).click(),view.hero)
      await p.waitForTimeout(1500)
    }
    await p.evaluate(({go,dir,hour,sky})=>{
      const g=window.__probe
      g.look(null);g.setTime(hour,'paused',true);g.setWeather(sky,true)
      if(go)g.goto(go,dir)
    },{go:view.go,dir:view.dir,hour:view.hour,sky:view.sky??sunny})
    let eye=view.eye,at=view.at
    if(view.hero){
      await p.waitForTimeout(600)
      const {pos:[x,z],heading,y}=await p.evaluate(()=>window.__probe.pose()),a=heading+.3
      eye=[x+Math.sin(a)*2.45,1.5+y,z-Math.cos(a)*2.45];at=[x,1.08+y,z]
    }
    if(eye)for(let i=0;i<6;i++){
      await p.evaluate(([e,a])=>window.__probe.look(e,a),[eye,at])
      await p.waitForTimeout(i?250:900)
    }else await p.waitForTimeout(4000)
    let img=sharp(await p.screenshot())
    // Head and shoulders to the knees, with the camera square on the walker.
    if(view.hero)img=img.extract({left:665,top:160,width:270,height:360})
    // Trim what would cut a passer-by or an unpainted sign at the edge.
    if(view.trim){const [l,t,w,h]=view.trim;img=img.extract({left:l*16,top:t*9,width:w*16,height:h*9})}
    const data=await img.resize(w,h,{fit:'cover'}).webp({quality:q,effort:6,smartSubsample:true}).toBuffer()
    writeFileSync(`${out}/${id}.webp`,data)
    console.log(id,data.length)
  }
}finally{await b.close()}
