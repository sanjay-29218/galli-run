// Build first. GALLI_OUT=build.html GALLI_LIMIT=480 node scripts/lobby-shots.mjs [scene-boudha card-patan ...]
// People and traffic move. Check the edges of street shots on each run before keeping them.
import {mkdirSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {scenes,places,hours} from '../src/lobby-views.js'
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const out='assets/lobby',only=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const sunny={cloud:.1,rain:0,fog:0},rain={cloud:1,rain:.88,fog:.12}
const weathers={sun:sunny,haze:{cloud:.24,rain:0,fog:.36},rain,fog:{cloud:.45,rain:0,fog:.85}}
const cam=(eye,at,hour,fov,quality,trim)=>({eye,at,hour,fov,quality,trim})
// trim: left, top and fraction of the original frame to keep, at the same aspect.
const views={
  first:cam([-1898,103,-957],[-1827,88,-993],15.6,47,33,[.08,0,.831]),
  lamps:cam([594,5,-146],[621,6,-200],18.9,48,51),
  boudha:cam([5213,21,-1653],[5220,18,-1715],15.9,52,53),
  patan:cam([1584,16,3570],[1584,8,3632],9.3,54,50,[.107,0,.816]),
  pashupati:cam([3946,6.5,-459],[3913,5.9,-497],18.18,60,53),
  bhaktapur:cam([11840.5,14,3863.5],[11873,13,3831],8.8,57,49,[.13,0,.735]),
  basantapur:cam([-258,22,286],[-213,9,188],16.8,41,51),
  peaks:{...cam([0,780,900],[3100,1150,-4400],7.8,17,57),sky:{...sunny,cloud:.02}},
  // These use the game's own follow camera.
  gali:{go:[65,-10],dir:-1.32,hour:19.5,sky:rain,quality:53,trim:[.034,0,.96]},
  thamel:{go:[182,-978],dir:.13,hour:15.8,quality:54,trim:[.055,0,.84]},
  ride:{go:[3999,3024],dir:-.7,hour:9.1,ride:'baagh',quality:51,trim:[.115,.095,.823]}
}
const width=3072,height=1728
const jobs=[]
function add(name,view,w,h,quality){
  if(!only.length||only.includes(name))jobs.push({name,view,w,h,quality})
}
for(const {id} of scenes)add('scene-'+id,views[id])
for(const {id} of places)add('card-'+id,views[id==='swayambhu'?'first':id],720,432,75)
for(const {id,hour} of hours)add('hour-'+id,{...views.boudha,hour},384,256,74)
for(const [name,sky] of Object.entries(weathers))add('sky-'+name,{...cam([-1794,99,-955],[-1838,89,-991],10,49),sky},384,256,74)
for(const hero of ['hero','heroHood','heroDenim'])add('face-'+hero,{go:[1595,3598],dir:3.14,hour:8.4,hero},300,400,74)

async function shoot(p,view){
  await p.evaluate(()=>document.getElementById('exitPhoto').click())
  if(view.hero){
    await p.evaluate(id=>document.querySelector(`#portraits [data-hero=${id}]`).click(),view.hero)
    await p.waitForTimeout(1500)
  }
  await p.evaluate(({hour,sky,go,dir,ride,eye,at})=>{
    const g=window.__probe
    g.look(null);g.setTime(hour,'paused',true);g.setWeather(sky,true)
    if(go)g.goto(go,dir)
    if(ride)g.mount(ride,go,dir)
    if(eye)g.look(eye,at)
  },{sky:sunny,...view})
  await p.waitForTimeout(view.go?4000:1700)
  let {eye,at,fov=57,trim}=view
  if(view.hero){
    const {pos:[x,z],heading,y}=await p.evaluate(()=>window.__probe.pose()),a=heading+.3
    eye=[x+Math.sin(a)*2.45,1.5+y,z-Math.cos(a)*2.45];at=[x,1.08+y,z]
  }
  if(eye){
    for(let i=0;i<3;i++){
      await p.evaluate(([e,a])=>window.__probe.look(e,a),[eye,at])
      await p.waitForTimeout(250)
    }
    // Photo mode removes mission markers and uses the game's actual lens.
    await p.evaluate(lens=>{
      document.getElementById('photoBtn').click()
      Object.assign(window.__probe.photo,lens)
    },{eye,at,fov,changed:true,hide:!view.hero})
    await p.waitForTimeout(500)
  }
  let img=sharp(await p.screenshot())
  if(view.hero)img=img.extract({left:1277,top:307,width:518,height:691})
  if(trim){
    const [x,y,f]=trim
    img=img.extract({left:Math.round(x*width),top:Math.round(y*height),width:Math.round(f*width),height:Math.round(f*height)})
  }
  return img
}
function save(file,data){
  writeFileSync(out+'/'+file,data)
  console.log(file,data.length)
}
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width,height}})
  await p.addInitScript(()=>{
    localStorage.setItem('galli-settings',JSON.stringify({quality:'ultra'}))
    localStorage.setItem('galli-graphics',JSON.stringify({parts:{picture:'1'}}))
  })
  await p.goto(gameURL+'#qa')
  await p.waitForFunction(()=>window.__probe?.people().length&&window.__probe.cars().length,null,{timeout:60000})
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  await p.waitForTimeout(5000)
  if(!await p.evaluate(()=>galliQ.name==='ultra'&&galliQ.least===1))throw Error('Expected Ultra at 100%')
  // Use the same frame for both sizes and the corresponding place card.
  for(const view of new Set(jobs.map(j=>j.view))){
    const frame=await shoot(p,view)
    for(const {name,w,h,quality} of jobs.filter(j=>j.view===view)){
      if(w)save(name+'.webp',await frame.clone().resize(w,h).webp({quality,effort:6,smartSubsample:true}).toBuffer())
      else for(const small of [false,true]){
        const img=frame.clone().resize(small?1440:view===views.first?2400:2560).sharpen({sigma:.55})
        save(name+(small?'-small':'')+'.avif',await img.avif({quality:small?44:view.quality,effort:!small&&view===views.first?6:5}).toBuffer())
      }
    }
  }
}finally{await b.close()}
