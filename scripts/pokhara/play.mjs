// Real controls and game renderer. Advance the same controller in fixed steps
// between photographs instead of drawing thousands of software-rendered frames.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from '../headless.mjs'
const out='checks/places/live'
mkdirSync(out,{recursive:true})
const browser=await openBrowser()
try{
  const page=await browser.newPage({hasTouch:true,viewport:{width:640,height:384}})
  page.setDefaultTimeout(480000)
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))})
  page.on('pageerror',e=>{errors.push(String(e));console.error(e.stack?.slice(0,640))})
  await page.addInitScript(q=>{
    window.__stepViews=true
    localStorage.setItem('galli-settings',JSON.stringify({quality:q}))
  },process.env.GALLI_QUALITY??'low')
  await page.goto(gameURL+'#qa',{timeout:240000})
  await page.waitForFunction(()=>window.__probe,null,{timeout:480000})
  await page.evaluate(()=>__probe.manualFrames(true))
  console.log('Ready',await page.evaluate(()=>__probe.info()))
  const at=async(p,h=0)=>page.evaluate(([p,h])=>{
    __probe.look(null);__probe.goto(p,h);__probe.tripDraw()
  },[p,h])
  const step=async(n=1,input={})=>page.evaluate(([n,c])=>__probe.tripStep(n,c),[n,input])
  const enter=async(p,kind)=>{
    await at(p)
    await page.keyboard.press('e')
    const s=await step()
    console.log('Start',kind,s.pos,s.trip?.kind)
    assert.equal(s.trip?.kind,kind)
  }
  const shot=async(name,eye,target,hour=9)=>{
    await page.evaluate(([eye,target,hour])=>{
      __probe.setTime(hour,'paused',true)
      if(eye)__probe.look(eye,target)
      else{__probe.look(null);__probe.tripDraw();__probe.tripDraw()}
    },[eye,target,hour])
    const clean=!['launch','boat-launch','touch'].includes(name)
    const hide=clean&&await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
    await page.screenshot({path:out+'/'+name+'.jpg',quality:90,timeout:120000})
    if(hide)await hide.evaluate(el=>el.remove())
    console.log(name)
  }
  const wants=key=>process.argv.length<3||process.argv.includes(key)
  const touchInput=async()=>{
    const cdp=await page.context().newCDPSession(page)
    return (type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
  }
  if(wants('swing'))try{
    const {seats}=await import('../../src/pokhara/swings.js')
    const finger=await touchInput(),buttons=page.locator('#excursions button')
    for(const {at:point,id} of seats){
      const touch=id===1
      await at(point)
      const press=async()=>touch?buttons.first().tap({timeout:15000}):page.keyboard.press('e')
      const advance=n=>page.evaluate(n=>{__probe.combatStep(n);return __probe.trip()},n)
      if(touch){
        // A stationary tap tells the player to walk away from the seat.
        await finger('touchStart',120,300)
        await finger('touchMove',120,279)
        await finger('touchEnd')
      }
      await advance(2)
      await press()
      const r=await advance(2)
      assert.equal(r?.kind,'swing')
      assert.equal(r.seat.id,id)
      if(touch){
        await finger('touchStart',120,300)
        await finger('touchMove',120,222)
      }else await page.keyboard.down('w')
      const moving=await advance(240)
      assert.ok(Math.hypot(moving.a,moving.w/2.14)>.4,'forward should pump the swing')
      if(touch){
        await finger('touchEnd')
        const {x,y,width,height}=await buttons.nth(1).boundingBox()
        await finger('touchStart',x+width/2,y+height/2)
      }else await page.keyboard.down('Space')
      const slow=await advance(180)
      assert.ok(Math.abs(slow.a)<.05&&Math.abs(slow.w)<.1,'brake should slow the plank')
      if(touch)await finger('touchEnd')
      else await page.keyboard.up('Space')
      await press()
      const exit=await step(150)
      assert.ok(!exit.trip&&Math.hypot(exit.pos[0]-point[0],exit.pos[1]-point[1])>1)
      console.log('Swing',id,touch?'touch':'keys','stepped off at',exit.pos)
    }
  }catch(e){console.error(e);process.exitCode=1}
  if(wants('air'))try{
    await enter([-1668,-3776],'tandem')
    await step(540)
    await shot('launch')
    let s=await step(60*141)
    console.log('air',s.trip)
    assert.equal(s.trip?.phase,'flying')
    await shot('ridge')
    s=await step(60*125)
    for(let i=0;i<26&&s.trip&&s.pos[1]< -830;i++)s=await step(300)
    if(s.trip){
      await shot('lake-flight')
      const [x,z]=s.pos,y=s.trip.y
      await shot('annapurna-flight',[x-1,y+5,z+21],[x,y+6,z],8.2)
      await page.evaluate(()=>__probe.look(null))
    }
    s=await step(60*330)
    console.log('land',s.pos)
    assert.ok(!s.trip&&Math.hypot(s.pos[0]+1749,s.pos[1]+1283)<60)
  }
  catch(e){console.error(e);process.exitCode=1}
  if(wants('boat'))try{
    await enter([-1274,182],'doonga')
    await page.keyboard.down('w')
    await page.evaluate(()=>__probe.combatStep(6))
    await page.keyboard.up('w')
    await shot('boat-launch',[-1317,3,187],[-1307,1,184])
    await page.evaluate(()=>__probe.look(null))
    let s=await step(60*29,{throttle:1})
    console.log('rowing',s.pos)
    for(let i=0;i<45&&Math.hypot(s.pos[0]+1426,s.pos[1]-235)>3;i++)s=await step(30,{throttle:1})
    s=await step(120,{drift:true})
    console.log('dock',s.pos)
    await shot('tal-boat',[-1419,3.5,242],[-1429,1.5,233],15.8)
    await shot('tal-landing',[-1431,2.3,228],[-1425,1,236],16.1)
    await page.evaluate(()=>__probe.look(null))
    await page.keyboard.press('e')
    const landed=await step()
    assert.equal(landed.trip,null)
    assert.ok(Math.hypot(landed.pos[0]+1432,landed.pos[1]-235)<1.5,'wrong pier')
  }
  catch(e){console.error(e);process.exitCode=1}
  if(wants('zip'))try{
    await enter([-2553.7,-4615.8],'zip')
    await step(60*21)
    await shot('zip')
    const s=await step(60*72)
    console.log('finish',s.pos)
    assert.ok(!s.trip&&Math.hypot(s.pos[0]+1087,s.pos[1]+5380)<8)
  }
  catch(e){console.error(e);process.exitCode=1}
  if(wants('touch'))try{
    await at([-1274,182])
    const finger=await touchInput()
    await finger('touchStart',125,266)
    await finger('touchMove',125,248)
    await finger('touchEnd')
    await page.evaluate(()=>__probe.combatStep(2))
    const button=page.locator('#excursions button').first()
    await button.tap({timeout:15000})
    await finger('touchStart',120,300)
    await finger('touchMove',120,229)
    await page.evaluate(()=>__probe.combatStep(90))
    await finger('touchEnd')
    const r=await page.evaluate(()=>__probe.trip())
    console.log('Touch row',r?.pos,r?.v)
    assert.ok(r?.kind==='doonga'&&r.v>.4)
    await shot('touch',null,null,10)
    await at([-1668,-3776])
    await page.evaluate(()=>__probe.combatStep(2))
    await button.tap({timeout:15000})
    assert.equal((await step(360)).trip?.phase,'flying')
    await button.tap({timeout:15000})
    await step()
    assert.ok((await button.textContent()).includes('Guide me'))
    // Force an off-course descent over open water, keeping the live controller.
    await page.evaluate(()=>Object.assign(__probe.trip(),{pos:[-1370,210],y:2,agl:2,vy:-1.3,heading:0}))
    const rescue=await step(300)
    console.log('Phewa rescue',rescue.pos)
    assert.ok(!rescue.trip&&Math.hypot(rescue.pos[0]+1749.3,rescue.pos[1]+1282.7)<2)
    await at([-2553.7,-4615.8])
    await page.evaluate(()=>__probe.combatStep(2))
    await button.tap({timeout:15000})
    assert.equal((await step(60)).trip?.phase,'moving')
    await at([-1274,182])
  }catch(e){console.error(e);process.exitCode=1}
  if(wants('places')){
    await page.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
    for(const args of [
      ['peace-sunset',[-2292,12,925],[-2332,15,949],17.55],
      ['peace-steps',[-2307,1.8,949],[-2332,12,949],15],
      ['island',[-1443,12,260],[-1482,4,233]],
      ['shrine',[-1478,2,234],[-1489,3,232]],
      ['ghat',[-1309,6,195],[-1288,1,183]],
      ['bind',[1540,2,-3116],[1540,4,-3130]],
      ['museum',[1081,10,2200],[1098,6,2264]],
      ['shiva',[-3831,12,1120],[-3809,13,1090]],
      ['viewpoint',[-1957,14,-4032],[-1943,9,-4052]],
      ['falls',[-881,5,2133],[-890,-2,2132]],
      ['spiral',[-1051,7,2260],[-1058,-1,2256]],
      ['bazaar',[1601,2,-2333],[1589,4,-2346]],
      ['bridge',[2264,4,-1506],[2315,3,-1508]]
    ])await shot(...args)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
