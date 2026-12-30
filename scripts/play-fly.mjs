// Flies the test flight: every place in the list, the keys, walking from the air and back.
// GALLI_OUT=build.html node scripts/play-fly.mjs outDir
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {checkedBrowser} from './webgl-check.mjs'
process.env.GALLI_GPU??='metal'
const {openBrowser,playPage}=await import('./headless.mjs')
const out=process.argv[2]??'checks/fly';mkdirSync(out,{recursive:true})
const b=checkedBrowser(await openBrowser())
try{
  const errors=[],p=await playPage(b,1440,900);p.on('pageerror',e=>errors.push(e.message))
  await p.waitForTimeout(1500)
  const from=await p.evaluate(()=>window.__probe.pose().pos)
  await p.keyboard.press('x');await p.waitForTimeout(500)
  const eye=()=>p.evaluate(()=>window.__probe.fly().eye),on=()=>p.evaluate(()=>window.__probe.fly().active)
  assert.ok(await on())
  // Flight limits each frame to 100 ms, so a single slow software frame
  // cannot cover the full key hold. Step the same duration at 60 Hz.
  const software=process.env.GALLI_GPU==='software'
  const hold=async(key,ms)=>{
    await p.keyboard.down(key)
    if(software)await p.evaluate(n=>__probe.combatStep(n),ms*60/1000)
    else await p.waitForTimeout(ms)
    await p.keyboard.up(key)
  }
  if(software)await p.evaluate(()=>__probe.manualFrames(true))
  const a=await eye();await hold('w',700);const c=await eye()
  assert.ok(Math.hypot(c[0]-a[0],c[2]-a[2])>8,'flies ahead')
  await hold(' ',500);assert.ok((await eye())[1]>c[1]+4,'climbs')
  if(software)await p.evaluate(()=>__probe.manualFrames(false))
  assert.deepEqual(await p.evaluate(()=>window.__probe.pose().pos),from,'the player waits')
  await p.screenshot({path:out+'/start.png'})
  const names=await p.evaluate(()=>window.__probe.fly().list),built=await p.evaluate(()=>window.__probe.fly().built)
  await p.fill('#flyFind','boudh');await p.keyboard.press('Enter');await p.waitForTimeout(1600);await p.screenshot({path:out+'/find.png'})
  await p.fill('#flyFind','');await p.evaluate(()=>document.activeElement.blur())
  const only=process.env.PLACES?.split(',').map(Number),slow=[]
  for(let i=0;i<built;i++){
    if(only&&!only.includes(i))continue
    const t=await p.evaluate(i=>{window.__probe.fly().go(i);return performance.now()},i)
    await p.waitForTimeout(650)
    if(process.env.PICTURES)await p.screenshot({path:`${out}/${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:80})
  }
  await p.keyboard.press('u');await p.waitForTimeout(1500);await p.screenshot({path:out+'/above.png'})
  await p.evaluate(()=>window.__probe.fly().go(0));await p.waitForTimeout(400)
  await p.keyboard.press('f');await p.waitForTimeout(600)
  assert.ok(!await on(),'lands');const pos=await p.evaluate(()=>window.__probe.pose().pos)
  assert.ok(Math.hypot(pos[0]-from[0],pos[1]-from[1])>500,'walks on from the spot')
  await p.screenshot({path:out+'/landed.png'})
  await p.keyboard.press('Escape');await p.waitForTimeout(200);await p.click('#flyBtn');await p.waitForTimeout(200);assert.ok(await on(),'starts from the pause menu')
  await p.keyboard.press('Escape');assert.ok(!await on(),'Escape ends it')
  b.assertClean()
  assert.deepEqual(errors,[])
  console.log('Test flight OK:',names.length,'names,',built,'built places')
}finally{await b.close()}
