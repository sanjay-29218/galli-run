// Pictures of the two-city game: the lobby choice, the way between, the map, jobs and street life.
// Build with scripts/pokhara/preview.mjs first, then with the same GALLI_OUT:
//   node scripts/pokhara/story-shots.mjs [lobby views life map jobs trip back]
// `views` also writes the lobby's own pictures of Pokhara to assets/lobby-pokhara (then build again).
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import sharp from 'sharp'
import {openBrowser,gameURL} from '../headless.mjs'
const out='checks/story',want=process.argv.slice(2),on=k=>!want.length||want.includes(k)
mkdirSync(out,{recursive:true});mkdirSync('assets/lobby-pokhara',{recursive:true})
const url=city=>gameURL.replace(/\.html$/,'-'+city+'.html'),t0=Date.now()
const log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0)+' s',...a)
const browser=await openBrowser(),faults=[]
async function open(city,hash='#qa',w=960,h=540,store={}){
  const page=await browser.newPage({viewport:{width:w,height:h}})
  page.setDefaultTimeout(300000)
  page.on('console',m=>{if(m.type()==='error')log('console',m.text().slice(0,300))})
  page.on('pageerror',e=>{faults.push(String(e));console.error(e.stack?.slice(0,700))})
  await page.addInitScript(([q,store])=>{
    window.__stepViews=true
    if(!localStorage.getItem('galli-settings'))localStorage.setItem('galli-settings',JSON.stringify({quality:q}))
    for(const k in store)localStorage.getItem(k)??localStorage.setItem(k,store[k])
  },[process.env.GALLI_QUALITY??'medium',store])
  await page.goto(url(city)+hash)
  return page
}
async function ready(page){
  await page.waitForFunction(()=>window.__probe)
  // The map's script comes after ninety pictures by itself, which is long without a graphics chip.
  // The jobs come with the running game: let frames run until they are there.
  await page.evaluate(()=>{__probe.manualFrames(false)})
  const there=()=>page.evaluate(()=>__probe.jobs.list().some(m=>m.id==='trip-bus'))
  log('page is there')
  if(!await there()){
    await page.keyboard.press('m')
    await page.waitForFunction(()=>__probe.jobs.list().some(m=>m.id==='trip-bus'),null,{polling:300,timeout:60000})
    await page.keyboard.press('m')
  }
  await page.evaluate(()=>{document.getElementById('loading')?.remove();__probe.manualFrames(true)})
  log('ready',await page.evaluate(()=>location.pathname.split('/').pop()))
}
const save=async(page,name,opt={})=>{const b=await page.screenshot({timeout:200000,...opt});await sharp(b).jpeg({quality:88}).toFile(out+'/'+name+'.jpg');log(name);return b}
const part=async(name,f)=>{if(on(name))try{log('--',name);await f()}catch(e){faults.push(name+': '+e.message);console.error(name,e.stack?.slice(0,900))}}
const look=(page,eye,at,hour,sky)=>page.evaluate(([e,a,h,s])=>{
  const g=__probe;if(s)g.setWeather(s,true);else g.setWeather({cloud:.13,rain:0,fog:0},true)
  g.setTime(h,'paused',true);g.look(e,a)
},[eye,at,hour,sky])
// Stand somewhere and let people, animals and traffic arrive.
const stand=(page,at,dir,hour,ticks=20)=>page.evaluate(([p,d,h,n])=>{const g=__probe;g.look(null);g.setTime(h,'paused',true);g.setWeather({cloud:.13,rain:0,fog:0},true);g.goto(p,d);g.combatStep(n)},[at,dir,hour,ticks])

await part('lobby',async()=>{
  for(const city of ['kathmandu','pokhara']){
    const page=await open(city,'',1280,720)
    await page.waitForFunction(()=>document.getElementById('cityPick'),null,{polling:300,timeout:60000})
    // Only the title screen is wanted: no more pictures of the city behind it.
    await page.evaluate(()=>{window.requestAnimationFrame=()=>0;document.getElementById('world').style.display='none'})
    await page.waitForFunction(()=>[...document.querySelectorAll('#cityPick img,#startPick img')].every(i=>i.naturalWidth),null,{polling:500,timeout:120000}).catch(()=>log('some lobby pictures are missing'))
    await save(page,'lobby-'+city)
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(1500)
    await save(page,'lobby-'+city+'-phone')
    await page.close()
  }
})
let page
const lake=async()=>page??=await (async()=>{const p=await open('pokhara');await ready(p);return p})()
await part('views',async()=>{
  const p=await lake()
  const hide=await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  await p.setViewportSize({width:1280,height:720})
  const pictures={
    'scene-first':[[-1957,8,-4014],[-1944,12,-4060],6.75],
    'scene-basantapur':[[-1017,1.9,-566],[-1007,3.4,-596],18.05],
    'scene-ghat':[[-1289.2,2.7,163.6],[-1290.4,1.7,154],7.6],
    'scene-pagoda':[[-2288,2.2,969],[-2332,13,950],8.4],
    // On the temple's court, 4.8 m above the mapped hill.
    'scene-bindhyabasini':[[1562,6.73,-3116.5],[1541,9.13,-3131],8.6],
    'scene-bazaar':[[1604.6,1.9,-2333],[1609.4,3.7,-2377],10]
  }
  const warm=pictures['scene-first'];await look(p,...warm);await p.waitForTimeout(4000)
  for(const [name,[eye,at,hour]] of Object.entries(pictures)){
    // Trees, people and tiles stream in over many frames.
    for(let i=0;i<14;i++){await look(p,eye,at,hour);await p.waitForTimeout(40)}
    const b=await save(p,name)
    if(name.startsWith('alt'))continue
    const id=name.slice(6)
    writeFileSync('assets/lobby-pokhara/'+name+'.webp',await sharp(b).webp({quality:56,effort:6,smartSubsample:true}).toBuffer())
    const card=await sharp(b).resize(360,216,{fit:'cover'}).webp({quality:66,effort:6,smartSubsample:true}).toBuffer()
    writeFileSync('assets/lobby-pokhara/card-'+(id==='first'?'sarangkot':id)+'.webp',card)
    if(id==='ghat')writeFileSync('assets/lobby-pokhara/city-pokhara.webp',await sharp(b).extract({left:240,top:110,width:900,height:540}).resize(360,216).webp({quality:66,effort:6,smartSubsample:true}).toBuffer())
  }
  await hide.evaluate(e=>e.remove())
  await p.setViewportSize({width:960,height:540})
})
await part('life',async()=>{
  const p=await lake()
  const tell=()=>p.evaluate(()=>({people:__probe.people().length,jobs:__probe.people().filter(w=>w.job).map(w=>w.kind+':'+w.job),cars:__probe.cars().map(c=>c.kind).join(' ')}))
  for(const [name,at,dir,hour,eye,to] of [
    ['life-ghat',[-1266,186],-1.5,9.5,[-1254,2.6,196],[-1274,1.2,182]],
    ['life-street',[-1075,-440],3,18.6,[-1062,2.1,-468],[-1056,1.6,-489]],
    ['life-buffalo',[-1962,-1350],.8,8.5,[-1964,2.2,-1349],[-1955,.8,-1341]],
    ['life-egret',[-1264,-80],-1.6,8,[-1266,1.3,-79],[-1273,.4,-75.7]],
    ['life-ducks',[-1255,281],-1.6,8.5,[-1254,1.5,284],[-1260,.2,281]],
    ['life-buspark',[380,1000],.4,7.4,[372,4,1030],[392,1,985]],
    ['life-sarangkot',[-1954,-4030],0,6.6,[-1968,3,-4022],[-1953,2,-4036]],
    ['life-pagoda',[-2300,948],-1.5,10,[-2298,1.6,950],[-2305,.7,946.5]],
    ['life-school',[1690,20],1,9.3,null,null]
  ]){
    await stand(p,at,dir,hour);if(eye)await look(p,eye,to,hour)
    await save(p,name);log(JSON.stringify(await tell()))
  }
})
await part('jobs',async()=>{
  const p=await lake()
  const begin=(id,ticks=12)=>p.evaluate(([id,n])=>{const g=__probe;g.look(null);const s=g.jobs.state();if(s)g.jobs.quit();g.showMission?.(id);const ok=g.jobs.begin(id);g.combatStep(n);return {ok,state:g.jobs.state()&&{...g.jobs.state(),target:g.jobs.state().target?.slice?.(0,3)}}},[id,ticks])
  for(const id of ['race','sunrise','tandem','rain','night']){log(id,JSON.stringify(await begin(id,16)).slice(0,500));await save(p,'job-'+id)}
  await p.evaluate(()=>__probe.jobs.quit())
})
await part('map',async()=>{
  const p=await lake()
  await p.evaluate(()=>{__probe.look(null);__probe.goto([-920,339],0);__probe.combatStep(4)})
  await p.setViewportSize({width:1280,height:720})
  await p.keyboard.press('m');await p.evaluate(()=>{__probe.manualFrames(false)});await p.waitForTimeout(9000)
  await save(p,'map')
  for(const [n,label] of [['map-services','Services'],['map-jobs','Jobs']]){
    const tab=p.getByRole('tab',{name:label}).or(p.getByRole('button',{name:label,exact:true})).first()
    if(await tab.count()){await tab.click({timeout:20000});await p.waitForTimeout(3500);await save(p,n)}else log('no tab',label)
  }
  await p.keyboard.press('Escape');await p.waitForTimeout(500)
})
await page?.close()
// The whole way: money and jacket go along, the place stays behind, and the bus brings one back.
const save0=JSON.stringify({money:1234,done:{momo:1}})
for(const [name,from,mode] of [['trip','kathmandu','bus'],['back','pokhara','plane']])await part(name,async()=>{
  const p=await open(from,'#qa',960,540,name==='trip'?{'galli-run-1':save0}:{})
  await ready(p)
  const before=await p.evaluate(()=>[__probe.jobs.money,localStorage.getItem('galli-run-1')])
  await p.evaluate(()=>{__probe.goto([200,-900],1);__probe.manualFrames(false)})
  await p.waitForFunction(()=>__probe.jobs.list().some(m=>m.id==='trip-bus'))
  await p.evaluate(m=>{window.__left=__probe.jobs.begin('trip-'+m)},mode)
  await p.waitForTimeout(1900);await save(p,name+'-'+mode)
  await p.waitForURL(u=>u.pathname.includes(from==='kathmandu'?'-pokhara':'-kathmandu'))
  await p.waitForTimeout(2500);await save(p,name+'-'+mode+'-loading')
  await p.waitForFunction(()=>window.__probe&&!document.getElementById('trip'))
  await p.waitForTimeout(3000)
  log(name,'before',JSON.stringify(before),'after',JSON.stringify(await p.evaluate(()=>[__probe.jobs.money,__probe.pose().pos,__probe.clock().hour,localStorage.getItem('galli-run-1')])))
  await save(p,name+'-arrived');await p.close()
})
await browser.close()
log(faults.length?'FAULTS '+faults.join('\n'):'no faults')
process.exit(faults.length?1:0)
