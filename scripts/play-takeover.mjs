// Deterministic stopped traffic at a fixed location. Pose time is stepped
// through the regular game loop. Boarding, driving and leaving use real keys.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {openBrowser,capturePage} from './headless.mjs'
process.env.GALLI_GPU??='metal'
const round=process.argv[2]??'day',dir='checks/takeover/'+round
mkdirSync(dir,{recursive:true})
const browser=await openBrowser(),errors=[]
try{
  const page=await capturePage(browser,960,600,false,true)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  await page.waitForFunction(()=>__probe.cars().length&&__probe.people().length)
  await page.evaluate(round=>{
    const q=__probe
    q.manualFrames(true);q.light(round==='night',round==='rain'?1:0)
    if(round==='dusk')q.setTime(17.7,'paused',true)
  },round)
  const ticks=n=>page.evaluate(n=>{__probe.combatStep(n)},n)
  const key=k=>page.keyboard.press(k)
  const shot=name=>page.screenshot({path:dir+'/'+name+'.png'})
  const pose=()=>page.evaluate(()=>__probe.pose())
  for(const [kind,length,colour] of [['moto',93,0x1863ab],['taxi',124,0xffffff],['bus',146,0x1661a8]]){
    const start=await page.evaluate(({kind,colour,round})=>{
      const q=__probe,x=-254,z=205
      const cars=q.traffic()
      // Leave turning room around the fixture and keep the street active.
      for(let i=cars.length-1;i>=0;i--)if(cars[i].plate==='QA'||Math.hypot(cars[i].x-x,cars[i].z-z)<6)cars.splice(i,1)
      const c=q.parkCar(x,z,0,kind,{colour,plate:'QA',load:kind==='moto'?2:0})
      Object.assign(c,{parked:false,stunned:120,path:Object.assign([],{gates:[]}),i:0,held:true})
      const v=kind==='bus'?4.34:kind==='taxi'?-.06:-.23
      q.goto([x+c.w+.68,z-v],-Math.PI*.5)
      const eye=kind==='bus'?4.7:kind==='moto'?3.45:3.85
      const dz=round==='rain'?-1.78:kind==='moto'?2.25:2.5
      window.paintView=false
      q.look([x+eye,round==='dusk'?1:1.7,z-v+dz],[x+c.w*.85,kind==='bus'?1.25:1,z-v])
      window.paintView=true
      const door=q.scene().getObjectByName('driver-door')
      if(door){
        door.userData.paints=0
        door.children[0].onBeforeRender=()=>door.userData.paints++
      }
      // Detailed vehicles swing the panel in the body shader. Count a draw
      // only if it contains hinge vertices and this car's open-door instance.
      window.hingedPaints=0
      q.scene().traverse(mesh=>{
        if(!mesh.name.startsWith('pro-')||!mesh.isInstancedMesh||mesh.material.transparent)return
        const {_rig,outfit}=mesh.geometry.attributes
        if(!_rig||!outfit)return
        for(let j=0;j<_rig.count;j++){
          const tag=_rig.getX(j)
          if(tag<32||tag>=64)continue
          mesh.onBeforeRender=()=>{
            for(let i=0;i<mesh.count;i++){
              const m=mesh.instanceMatrix.array,k=16*i
              if(Math.hypot(m[k+12]-x,m[k+14]-z)<.1&&outfit.getY(i)>.025)window.hingedPaints++
            }
          }
          break
        }
      })
      q.combatStep(2)
      return [q.pose().beside,document.querySelector('#ride').innerText,q.info().stats,q.bench(2)]
    },{kind,colour,round})
    console.log(kind,start)
    assert.equal(start[0],kind)
    assert.match(start[1],/Take /)
    if(kind==='taxi')assert.match(await page.locator('#jobOffer').innerText(),/Taxi duty/)
    await shot(kind+'-1-before')
    if(kind==='moto'){
      await key('e');await ticks(9)
      await page.keyboard.down('s');await ticks(3);await page.keyboard.up('s')
      assert.equal(await page.evaluate(()=>!!__probe.entry()),false)
      assert.equal((await pose()).ride,null)
    }
    await key('e')
    let last=0
    for(const [phase,t] of [['2-reach',.23],['3-pull',.46],['4-step',.76],['5-drive',1.025]]){
      const now=Math.round(length*t)
      await ticks(now-last);last=now
      const state=await pose()
      assert.equal(state.ride?.kind??null,t<1?null:kind)
      await shot(kind+'-'+phase)
      if(phase==='3-pull'){
        console.log('pull',await page.evaluate(()=>[__probe.info().stats,__probe.bench(2)]))
        if(kind!=='moto')assert(await page.evaluate(()=>window.hingedPaints>0||__probe.scene().getObjectByName('driver-door')?.userData.paints>0),'Door panel should render')
      }
    }
    const state=await pose()
    assert.equal(state.ride.fleet.colour,colour)
    assert.equal(await page.evaluate(()=>__probe.traffic().some(c=>c.plate==='QA')),false)
    await page.keyboard.down('w');await ticks(15);await page.keyboard.up('w')
    const driven=await pose()
    assert(driven.speed>.2,JSON.stringify(driven))
    await key('e');await ticks(2)
    assert.equal((await pose()).ride,null)
    assert.equal(await page.evaluate(()=>__probe.traffic().filter(c=>c.parked&&c.plate==='QA').length),1)
    await shot(kind+'-6-park')
    if(kind==='taxi'){
      await key('f');await ticks(3)
      assert.equal(await page.evaluate(()=>__probe.jobs.state()?.id),'taxi')
      assert.equal((await pose()).ride.fleet.plate,'QA')
      await page.evaluate(()=>{__probe.jobs.quit();document.getElementById('toast').hidden=true})
      await key('e');await ticks(2)
    }
  }
  // The remaining clicks check Ride in all four camera modes. Do not
  // queue more street stills in front of the browser's input events.
  await page.evaluate(()=>{window.paintView=false;__probe.look(null)})
  for(let i=0;i<4;i++){
    await key('c');await ticks(3)
    await page.locator('#ride').click({timeout:2500})
    await ticks(3)
    assert.equal((await pose()).ride.kind,'bus')
    await key('e');await ticks(3)
  }
  assert.deepEqual(errors,[])
  console.log('Takeovers passed',dir)
}finally{await browser.close()}
