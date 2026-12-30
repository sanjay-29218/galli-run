// The long story in the real page: list, scene, planks on the shoulder, a question, the end of a chapter.
// Build Pokhara's page first (scripts/pokhara/preview.mjs, or build.mjs with GALLI_CITY=pokhara):
//   GALLI_OUT=… node scripts/pokhara/saga-page.mjs [folder] [saga-id,…]
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {openBrowser,gameURL} from '../headless.mjs'
const out=process.argv[2]??'checks/saga',more=(process.argv[3]??'').split(',').filter(Boolean),t0=Date.now(),faults=[]
mkdirSync(out,{recursive:true})
const log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0)+' s',...a)
const browser=await openBrowser(),p=await browser.newPage({viewport:{width:960,height:540}})
p.setDefaultTimeout(240000)
p.on('pageerror',e=>{faults.push(String(e));console.error(e.stack?.slice(0,700))})
p.on('console',m=>{if(m.type()==='error')log('console',m.text().slice(0,300))})
await p.addInitScript(q=>{window.__stepViews=true;localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings',JSON.stringify({quality:q}))},process.env.GALLI_QUALITY??'low')
await p.goto(gameURL+'#qa')
await p.waitForFunction(()=>window.__probe)
await p.evaluate(()=>__probe.manualFrames(false))
if(!await p.evaluate(()=>__probe.jobs.list().some(m=>m.saga))){
  await p.keyboard.press('m');await p.waitForFunction(()=>__probe.jobs.list().some(m=>m.saga),null,{polling:300});await p.keyboard.press('m')
}
await p.evaluate(()=>{document.getElementById('loading')?.remove();__probe.manualFrames(true)})
log('ready')
const save=async name=>{await sharp(await p.screenshot({timeout:200000})).jpeg({quality:88}).toFile(out+'/'+name+'.jpg');log(name)}
const run=n=>p.evaluate(n=>{__probe.combatStep(n)},n)
const at=()=>p.evaluate(()=>{const s=__probe.jobs.state();return s&&{step:s.step,instruction:s.instruction,time:s.time,pos:__probe.pose().pos,hour:__probe.clock().hour,scene:!document.getElementById('sagaScene').hidden,note:document.getElementById('sagaNote').textContent,load:s.load}})
// Every button of a scene is under its words, on the picture, and clear of its neighbour.
const tidy=async()=>{const bad=await p.evaluate(()=>{
  const r=e=>e.getBoundingClientRect(),box=document.querySelector('#sagaScene>div'),text=r(box.querySelector('p')),all=[...box.querySelectorAll('button')].map(r),stage=r(document.getElementById('stage'))
  return all.some((b,i)=>b.top<text.top+20||b.left<r(box).left-1||b.right>r(box).right+1||b.bottom>stage.bottom||all.some((c,j)=>j>i&&b.left<c.right&&c.left<b.right&&b.top<c.bottom&&c.top<b.bottom))||getComputedStyle(document.getElementById('minigroup')).visibility!=='hidden'})
  assert.ok(!bad,'the scene is laid out')}
const put=async(pos,h=0,n=30)=>{await p.evaluate(([q,h])=>__probe.goto(q,h),[pos,h]);await run(n)}
// The list, opened the way a player opens it.
await p.evaluate(()=>{document.getElementById('guide').showModal?.();document.getElementById('sagaOpen').click()})
await save('list');assert.equal(await p.locator('#sagaBook li').count(),13)
await p.locator('#sagaBook button.now').click();await run(40)
let s=await at();assert.ok(s?.scene&&s.time<.2,'the scene holds the clock');await save('scene');await tidy()
const still=s.pos
await p.keyboard.down('w');await run(20);await p.keyboard.up('w');s=await at()
assert.ok(Math.hypot(s.pos[0]-still[0],s.pos[1]-still[1])<.3,'nobody walks off during a scene')
for(let i=0;i<4;i++){await p.keyboard.press('Space');await p.waitForTimeout(320)}
await run(4);s=await at();assert.ok(!s.scene,'the scene ends');log(JSON.stringify(s))
await put([-1106.9,61.7],.6,40);s=await at();assert.equal(s.step,2);assert.equal(s.load,'planks');await put([-1150,95],-1.9,24);await save('planks')
await put([-1278,183.2],-1.5,40);s=await at();assert.ok(s.scene,'the name is asked');await save('question');await tidy()
await p.waitForTimeout(320);await p.keyboard.press('2');await run(12);s=await at();assert.ok(!s.scene&&s.step===3);log(JSON.stringify(s))
await p.evaluate(()=>__probe.jobs.quit())
// Any other chapter: its scene and its first goal.
for(const id of more){
  await p.evaluate(id=>{const m=__probe.jobs.list().find(m=>m.id===id);m.unlocked=true;__probe.goto(m.at,m.heading);__probe.jobs.begin(id)},id)
  await run(40);await p.waitForTimeout(900);await save(id+'-scene');await tidy()
  await p.waitForTimeout(320);await p.keyboard.press('x');await run(20);log(id,JSON.stringify(await at()))
  const target=await p.evaluate(()=>__probe.jobs.state().target.slice(0,2));await put([target[0]+4,target[1]+3],-.9,30);await save(id+'-goal')
  await p.evaluate(()=>__probe.jobs.quit());await run(2)
}
await browser.close()
log(faults.length?'FAULTS '+faults.join('\n'):'no faults');process.exit(faults.length?1:0)
