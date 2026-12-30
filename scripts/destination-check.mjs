// No listening port. Playwright serves exactly the hashed files from the build
// and can hold back a city pack while a player changes destination.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {openBrowser,gameURL,undrawn} from './headless.mjs'
import {roomFrom,spoken,newRoom} from '../src/net/ui.js'
import {encode,decode,validRoom} from '../src/net/wire.js'
import {linked,page,roomCity} from '../src/cities.js'
import {decodeStyle} from '../src/characters/profile.js'
import {lakeSave} from '../src/pokhara/save.js'
const out=dirname(process.env.GALLI_OUT??'dist/Galli-Run.html'),site=process.env.GALLI_SITE_DIR??join(out,'site')
const shots=join(out,'pictures')
mkdirSync(shots,{recursive:true})
for(const [room,city] of [['abcdefghjk','kathmandu'],['pkrabcdefghjk','pokhara'],['pkrabcdefg','kathmandu']]){
  assert(validRoom(room));assert.equal(roomFrom(spoken(room)),room)
  assert.equal(roomCity(room),city);assert.equal(linked('#room='+room),city)
}
assert.equal(linked('#place=patan'),'kathmandu')
assert.equal(linked('#place=pagoda'),'pokhara')
assert.equal(page('pokhara','/game.html'),'game-pokhara.html')
assert.equal(page('kathmandu','/game-pokhara.html'),'game.html')
// The same pages where the server leaves the ending out of the address.
assert.equal(page('kathmandu','/pokhara'),'index.html')
assert.equal(page('pokhara','/index'),'pokhara.html')
assert.equal(page('pokhara','/'),'pokhara.html')
assert.equal(roomCity(newRoom()),'kathmandu')
globalThis.POKHARA=true
const invitation=newRoom()
assert.equal(roomCity(invitation),'pokhara')
assert.equal(roomFrom('https://game.invalid/#room='+invitation),invitation)
const leg=encode({x:-4500,y:6,z:-5200,heading:1})
assert(leg&&decode(leg));assert.equal(decode(leg,false,false),null)
delete globalThis.POKHARA
// Use a player who collected the prayer flags, so an incidental pickup cannot change the test balance.
const old={money:1234,flags:Array(128).fill(true),wardrobe:{owned:['teal'],wear:{coat:'teal'}},economy:{wear:{top:'kurta'},owned:['kurta'],cars:[{kind:'chari',city:'kathmandu'}]},records:{firstWalk:{best:40,medal:'gold'}}}
let saved=JSON.stringify(old)
globalThis.localStorage={getItem:()=>saved,setItem:(_,v)=>saved=v}
const lake=lakeSave('x')
lake.set({...lake.get(),money:456,saga:{day:4}})
assert.deepEqual(JSON.parse(saved),{...old,money:456,pokhara:{saga:{day:4}}})
delete globalThis.localStorage
const browser=await openBrowser(),errors=[]
const picture=(p,name)=>p.screenshot({path:join(shots,name+'.jpg'),type:'jpeg',quality:90})
const title=async p=>{
  await p.waitForFunction(()=>document.querySelectorAll('#cityPick img').length===2&&[...document.querySelectorAll('#cityPick img')].every(i=>i.naturalWidth))
  await p.evaluate(()=>document.fonts.ready)
}
const sizes=[[1440,900],[1366,768],[390,844],[360,640],[844,390]]
try{
 const context=await browser.newContext({reducedMotion:'reduce',hasTouch:true})
 context.on('page',p=>p.on('pageerror',e=>{console.log('ERROR',String(e));errors.push(String(e))}))
 if(process.env.GALLI_GPU==='software')await context.addInitScript(undrawn)
 await context.addInitScript(()=>{if(location.protocol!=='about:'&&!localStorage.getItem('galli-settings'))localStorage.setItem('galli-settings','{"quality":"low","character":"heroDenim"}')})
 const web='https://game.invalid/',requests=[],aborts=[]
 const names=['index.html','pokhara.html'].map(file=>readFileSync(join(site,file),'utf8').match(/city\.[a-f0-9]{12}\.bin/)[0])
 assert.notEqual(names[0],names[1])
 const p=await context.newPage()
 p.on('requestfailed',r=>aborts.push(r.url()))
 await p.route(web+'**',async r=>{
   const file=new URL(r.request().url()).pathname.slice(1)||'index.html'
   if(file==='favicon.ico')return r.fulfill({status:204})
   if(file.startsWith('packs/city.')){
     requests.push(file.slice(6))
     return
   }
   await r.fulfill({path:join(site,file),contentType:file.endsWith('.html')?'text/html':'application/octet-stream'})
 })
 await p.goto(web);await title(p)
 assert.deepEqual(requests,[names[0]])
 for(const i of [1,0]){
   if(i)await p.locator('#cityPick label').nth(i).tap()
   else await p.locator('#cityPick :checked').press('ArrowLeft')
   await p.waitForURL(u=>u.pathname.endsWith(i?'pokhara.html':'index.html'))
   await title(p)
   assert.equal(requests.at(-1),names[i])
 }
 assert.deepEqual(requests,[names[0],names[1],names[0]])
 assert(aborts.some(a=>a.endsWith(names[0]))&&aborts.some(a=>a.endsWith(names[1])),'superseded city requests were cancelled')
 for(const [hash,i] of [['#city=pokhara',1],['',1],['#place=patan',0],['#room=pkrabcdefghjk',1],['#room=abcdefghjk',0]]){
   const n=requests.length
   await p.goto(web+hash);await title(p)
   assert.deepEqual(requests.slice(n),[names[i]],'requests for '+hash)
   if(hash==='#place=patan')assert.match(await p.locator('#playFrom').textContent(),/Patan/)
 }
 console.log('Online switch, cancellation, previous city, place, invitations and old save passed')
 await p.close()
 const local=await context.newPage()
 await local.setViewportSize({width:480,height:320})
 for(const i of [0,1]){
   const city=i?'pokhara':'kathmandu'
   if(!i)await local.goto(gameURL+'?welcome#qa')
   else await local.locator('#cityPick label').nth(i).click()
   await local.waitForURL(u=>u.pathname.includes('-pokhara.html')===!!i)
   await title(local)
   await local.waitForFunction(()=>window.__probe&&document.querySelector('#portraits img')?.naturalWidth)
   assert.equal(await local.locator('#cityPick :checked').inputValue(),city)
   assert.equal(await local.locator('#startPick img').count(),6)
   assert.equal(await local.locator('a[href*="openstreetmap.org/copyright"]:visible').count(),0)
   await local.locator('#options>summary').click()
   await local.locator('#credits').click()
   assert(await local.locator('#sources a').first().isVisible())
   assert.equal(await local.locator('#sources a').first().getAttribute('href'),'https://www.openstreetmap.org/copyright')
   await local.keyboard.press('Escape');await local.keyboard.press('Escape')
   for(const [width,height] of sizes){
     await local.setViewportSize({width,height})
     const cut=await local.evaluate(()=>[...document.querySelectorAll('#welcomeTitle,.lobby button,.lobby .pick,#playFrom,.lobby summary')].filter(e=>e.checkVisibility()&&e.getClientRects().length).filter(e=>{
       const r=e.getBoundingClientRect();return r.left<-.5||r.top<-.5||r.bottom>innerHeight+.5||r.right>innerWidth+.5
     }).map(e=>e.id||e.outerHTML.slice(0,80)))
     await picture(local,city+'-'+width)
     assert.deepEqual(cut,[],city+' '+width)
   }
   await local.locator('#changeStart').click()
   for(const [width,height] of [[360,640],[844,390]]){
     await local.setViewportSize({width,height})
     const overflow=await local.locator('#startSheet').evaluate(e=>[e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
     assert.deepEqual(overflow,[0,0],city+' sheet '+width)
     await picture(local,city+'-change-'+width)
   }
   await local.locator('#startPick label').nth(3).click()
   await local.locator('#hourPick label').nth(2).click()
   await local.locator('#skyPick label').nth(2).click()
   await picture(local,city+'-change')
   await local.keyboard.press('Escape')
   assert.match(await local.locator('#playFrom').innerText(),i?/Peace Pagoda · Dusk · Rain/:/Pashupati · Dusk · Rain/)
   assert.deepEqual(await local.evaluate(city=>JSON.parse(localStorage.getItem(city==='pokhara'?'galli-lobby-pokhara':'galli-lobby')),city),
     {place:i?'pagoda':'pashupati',hour:'dusk',sky:'rain'})
   console.log(city,'title and sheet passed')
 }
 // A returning player from the single-city version has no lobby preferences
 // for the new visit. Check the previous choices before installing that save.
 // Seed on the next document, after the outgoing game has finished saving.
 // Never touch the destination's save or reapply the fixture on arrival.
 await local.addInitScript(({old,file})=>{
   if(location.href!==file+'?welcome#qa')return
   localStorage.setItem('galli-run-1',JSON.stringify(old))
   localStorage.removeItem('galli-lobby')
 },{old,file:gameURL})
 await local.setViewportSize({width:480,height:320})
 await local.goto(gameURL+'?welcome#qa')
 await local.waitForFunction(()=>window.__probe)
 assert.equal(await local.locator('#playFrom').innerText(),'Basantapur · Day · Clear')
 await local.locator('#play').tap()
 await local.waitForFunction(()=>!document.getElementById('welcome').open)
 assert.equal(await local.locator('a[href*="openstreetmap.org/copyright"]:visible').count(),0)
 await local.locator('#info').tap()
 assert.equal(await local.evaluate(()=>__probe.jobs.money),old.money)
 await local.emulateMedia({reducedMotion:'no-preference'})
 await local.locator('#cityBus').tap()
 await local.waitForSelector('#trip')
 await local.waitForFunction(()=>Number(getComputedStyle(document.querySelector('#trip')).opacity)===1)
 // Navigation can interrupt a screenshot of the departing page. The
 // arrival page must continue the same animation until the street is ready.
 await local.waitForURL(/-pokhara\.html/,{waitUntil:'commit'})
 await local.waitForSelector('#trip')
 assert.equal(await local.locator('#trip').getAttribute('aria-label'),'By bus to Pokhara')
 await local.setViewportSize({width:960,height:540})
 await local.waitForFunction(()=>[...document.querySelectorAll('#trip footer span')].some(e=>getComputedStyle(e).opacity==='1'))
 await picture(local,'bus')
 await local.setViewportSize({width:480,height:320})
 await local.waitForLoadState('load')
 try{await local.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').open)}
 catch(error){
   console.error(await local.evaluate(()=>({probe:!!window.__probe,menu:document.getElementById('welcome').open,phase:document.getElementById('loadPhase').textContent,marks:performance.getEntriesByType('mark').slice(-5).map(m=>m.name)})))
   throw error
 }
 const arrived=await local.evaluate(()=>[__probe.jobs.money,JSON.parse(localStorage.getItem('galli-run-1')),JSON.parse(localStorage.getItem('galli-settings')),__probe.pose().pos])
 assert.equal(arrived[0],old.money)
 assert.deepEqual(arrived[1].records,old.records)
 assert.equal(arrived[1].economy.wear.top,'kurta')
 assert.equal(arrived[2].character,'hero')
 assert.equal(decodeStyle(arrived[2].avatars.hero).coat,1,'old denim man keeps his charcoal jacket')
 assert(Math.hypot(arrived[3][0]-379,arrived[3][1]-1000)<5)
 assert.deepEqual(errors,[])
 console.log('Bus, money, clothes, character, old records and arrival passed')
}finally{await browser.close()}
