// Exercise the real controls, frame loop, pedestrian pool and vehicle solver in
// the offline game. Advance simulation clocks explicitly for repeatable stills.
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {capturePage,openBrowser} from './headless.mjs'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
process.env.GALLI_GPU??='metal'
const out='checks/fight',data=valley(),index=cityIndex(data,places),session=newSession(data,index)
mkdirSync(out,{recursive:true})
// Pick a long mapped facade with six metres of clear run-up, verifying it
// with both vehicle footprints before driving into it in the actual game.
function wall(){
  for(let x=-323;x<-185;x++)for(let z=163;z<280;z++){
    if(index.inside(x,z,2)||index.inside(x,z-3,1.8)||!index.inside(x,z-6,.1))continue
    if(![-1,0,1].every(a=>index.inside(x+a,z-6.3,.1)))continue
    if(['moto','taxi'].every(kind=>{
      session.mount(kind,[x,z],0);session.state().ride.v=16;session.events.length=0
      for(let i=0;i<26;i++)session.step(1/60)
      return session.events.some(([k,v])=>k==='bump'&&v>12)
    }))return [x,z]
  }
  throw Error('No test wall')
}
const facade=wall()
console.log('Mapped wall run-up',facade)
const browser=await openBrowser()
try{
  const page=await capturePage(browser,960,620),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const run=(fn,arg)=>page.evaluate(fn,arg)
  const key=k=>page.keyboard.press(k)
  const step=n=>run(n=>__probe.combatStep(n),n)
  const pose=()=>run(()=>__probe.pose())
  async function shot(name){
    await page.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
    console.log(name,JSON.stringify(await run(()=>__probe.combat())))
  }
  // Plain clicks and drags here; mouse-check covers the mouse that turns the view.
  await run(()=>document.getElementById('mouseLook').click())
  await run(()=>{__probe.manualFrames(true);__probe.setTime(13,'paused',true)})
  async function square(x,z){
    await run(([x,z])=>{
      __probe.look(null);__probe.goto([x,z],0)
      __probe.look([x+2.68,1.22,z-.38],[x,.96,z-.5])
    },[x,z])
    await step(2)
  }
  await square(-254,205)
  await shot('idle');console.log('Idle geometry',await run(()=>__probe.info().stats))
  assert(await run(()=>__probe.opponent()))
  await page.keyboard.down('l')
  await step(12);await shot('guard')
  await page.keyboard.up('l')
  await page.mouse.click(482,285);await key('j');await key('j')
  let f=await step(10)
  await shot('left');assert.equal(f.hero.action,'left')
  f=await step(31);await shot('right');assert.equal(f.hero.action,'right')
  f=await step(40);await shot('kick');assert.equal(f.hero.action,'kick')
  assert.equal(f.foes.length,0);assert.equal(f.bodies.length,1)
  await step(35);await shot('fallen')
  f=await step(100);await shot('at-rest');assert(f.bodies[0].rest)
  await key('r');await square(-254,205)
  assert(await run(()=>__probe.opponent()))
  await step(61);await shot('windup')
  f=await step(19);await shot('hurt');assert(f.hp<100)
  for(let i=0;i<14&&f.hp;i++)f=await step(75)
  assert(f.down>0&&f.blood.pools);await step(29);await shot('knockout')
  await step(76);await shot('blackout')
  await run(()=>__probe.look(null))
  f=await step(160);assert.equal(f.hp,100);assert(!f.down);assert.equal(f.blood.marks,0);assert(!f.bodies.length)
  assert(Math.hypot(...(await pose()).pos.map((v,i)=>v-[-254,205][i]))>10)
  await step(6);await shot('awake')
  for(const target of ['wall','car'])for(const kind of ['moto','taxi']){
    await key('r')
    if(kind==='taxi')await run(()=>__probe.goto([-254,205],0))
    const [x,z]=target==='wall'?facade:[kind==='moto'?-253:-245,207]
    await run(([x,z,kind,car])=>{
      __probe.goto([x,z],0)
      __probe.look([x+4.35,1.91,z-1.9],[x,.91,z-3])
      if(car)__probe.parkCar(x,z-6,Math.PI)
      __probe.mount(kind,[x,z],0)
      __probe.velocity(16)
    },[x,z,kind,target==='car'])
    f=await step(1)
    for(let i=0;i<14&&f.hp===100;i++)f=await step(2)
    await shot(kind+'-'+target)
    assert(f.hp<100,kind+' missed '+target)
    if(target==='car')assert(f.rocks)
    if(kind==='moto'){
      assert.equal((await pose()).ride,null);assert.equal(f.hero.action,'tumble')
      for(let j=0;j<5;j++)await step(3)
      await shot('tumble-'+target)
      for(let j=0;j<5;j++)await step(7)
      await shot('slide-'+target)
      await step(89)
      assert.equal((await pose()).beside,'moto')
      await key('e')
      for(let j=0;j<7;j++)await step(7)
      assert.equal((await pose()).ride.kind,'moto')
      await shot('remount-'+target)
      // Keep the recovered bike out of the next car's run-up.
      await run(()=>__probe.goto([-270,215],0))
    }else{
      assert.equal((await pose()).ride.kind,'taxi')
      assert((await pose()).ride.v<0)
      await step(12);await shot('rebound-'+target)
    }
  }
  await key('r')
  await run(()=>{__probe.look(null);__probe.goto([224,-953],0)})
  await step(20);await key('f')
  f=await step(47);await shot('thamel')
  assert.equal(await run(()=>__probe.jobs.state()?.id),'thieves')
  assert.equal(f.foes.length,2)
  const cash=await run(()=>__probe.jobs.money)
  for(let i=0;i<24&&await run(()=>__probe.jobs.state()!=null);i++){
    await key('j');f=await step(21)
  }
  await shot('satchel')
  assert(await run(()=>__probe.jobs.money)>cash,'Beat both opponents for the reward')
  await key('Escape');await key('r')
  await square(-254,205)
  await page.mouse.move(425,280)
  await page.mouse.down({button:'right'});f=await step(5);assert(f.hero.guard)
  await page.mouse.up({button:'right'});f=await step(5);assert(!f.hero.guard)
  await key('q');f=await step(10);assert.equal(f.hero.action,'dodge')
  await step(30);await key('k');f=await step(18);assert.equal(f.hero.action,'kick')
  await step(35)
  // Resizing clears the WebGL canvas. Wait for the resize event to run
  // before advancing the otherwise paused clock to paint the next frame.
  async function viewport(width,height){
    await page.setViewportSize({width,height})
    await run(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  }
  await key('r');await square(-254,205)
  await viewport(390,844)
  const device=await page.context().newCDPSession(page)
  await device.send('Emulation.setTouchEmulationEnabled',{enabled:true})
  const down=(x,y)=>device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  const up=()=>device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await down(215,315)
  await device.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
  await run(()=>__probe.look(null))
  assert(await run(()=>__probe.opponent()))
  await step(22);await shot('touch')
  assert(await page.locator('#fistBtn').isVisible())
  assert(await page.locator('#guardBtn').isVisible())
  for(const id of ['guardBtn','fistBtn']){
    const {x,y,width,height}=await page.locator('#'+id).boundingBox()
    await down(x+width/2,y+height/2);f=await step(3);await up()
    if(id==='guardBtn')assert(f.hero.guard)
    else assert.equal(f.hero.action,'left')
  }
  await viewport(844,390)
  await step(3);await shot('landscape')
  for(const id of ['guardBtn','fistBtn'])assert(await run(id=>{
    const button=document.getElementById(id),box=button.getBoundingClientRect()
    return button.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2))
  },id))
  assert.deepEqual(errors,[])
}finally{await browser.close()}
