import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {openBrowser,capturePage} from './headless.mjs'
const out=process.argv[2]||'checks/swim'
mkdirSync(out,{recursive:true})
const browser=await openBrowser()
try{
  const p=await capturePage(browser,1280,800),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const key=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
  const step=n=>p.evaluate(n=>{__probe.combatStep(n);return __probe.pose()},n)
  await p.evaluate(()=>{__probe.manualFrames(true);__probe.light(false,0)})
  const shot=async name=>{
    await p.screenshot({path:out+'/'+name+'.png'})
    console.log(name,await p.evaluate(()=>{const {pos,water,y}=__probe.pose();return [pos,y,water?.depth,water?.action]}))
  }
  const places=[['rani',655,-267,0,1],['bagmati',3940,-474,.8,.6],['kamal',1577,-579,0,1]]
  for(const [name,x,z,dx,dz] of places){
    const h=Math.atan2(dx,-dz)
    await p.evaluate(([x,z,h])=>{__probe.look(null);__probe.goto([x,z],h);__probe.sample()},[x,z,h])
    for(let j=0;j<6;j++)await step(6)
    assert(!(await step(2)).water,name+' must begin on shore')
    await down('w')
    let s
    for(let j=0;j<90;j++){
      s=await step(4)
      if(s.water?.swimming&&s.water.depth>1.6)break
    }
    assert(s.water?.swimming,JSON.stringify(s))
    if(name!=='bagmati')s=await step(105)
    else s=await step(8)
    await shot(name+'-behind')
    await down('Shift')
    s=await step(name==='bagmati'?4:40)
    const [u,v]=s.pos,y=s.water.surface
    await p.evaluate(([u,v,y,dx,dz])=>__probe.look([u+dz*2.35,y+.46,v-dx*2.35],[u,y+.09,v]),[u,v,y,dx,dz])
    await shot(name+'-side')
    await up('Shift');await up('w')
    await p.evaluate(()=>__probe.look(null))
    s=await step(28)
    assert.equal(s.water?.action,'tread',JSON.stringify(s))
    await key('Space');s=await step(55)
    assert(s.water?.under&&s.breath<1,JSON.stringify(s))
    assert(await p.locator('#breath').isVisible())
    await shot(name+'-under')
    await key('Space');s=await step(72)
    assert(!s.water?.under)
    await down('s')
    for(let j=0;j<75;j++){s=await step(10);if(!s.water)break}
    await up('s')
    assert(!s.water&&s.wet>0,name+' exit '+JSON.stringify(s))
    await step(30)
  }
  await p.evaluate(()=>{__probe.goto([655,-230],0);__probe.combatStep(12)})
  await key('Space')
  await step(60*24+40)
  const life=await p.evaluate(()=>__probe.combat())
  assert(life.down&&life.hp===0,JSON.stringify(life))
  const wake=await step(60*4)
  assert(!wake.water&&await p.evaluate(()=>__probe.combat().hp===100))
  console.log('Drowned, then woke on land at',wake.pos)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
