// Offline page, no server. Same street and camera recipes on both viewports.
// Manual stepping drives the mission checkpoints, not a traffic benchmark.
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {openBrowser,gameURL,undrawn} from './headless.mjs'
const out=process.argv[2]??'checks/work/pictures'
mkdirSync(out,{recursive:true})
const browser=await openBrowser(),fail=[]
const paired=process.env.WORK_PAIR?.split(',')
const sideways=['request','pillion','meter','collected']
async function check(touch){
  let name=touch?'phone':'desktop'
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1080,height:680},hasTouch:touch,isMobile:touch})
  page.setDefaultTimeout(420000)
  page.on('pageerror',e=>{console.log('ERROR',e);fail.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'||/Without shops|Without .*street/.test(m.text()))console.log(m.text().slice(0,550))})
  const run=(fn,...a)=>page.evaluate(fn,...a)
  const press=code=>touch?page.locator('#work button[data-key="'+code+'"]').tap({timeout:30000}):page.keyboard.press(code)
  await page.addInitScript(undrawn)
  await page.addInitScript(()=>{
    localStorage.setItem('galli-settings','{"quality":"low"}')
    localStorage.setItem('galli-run-1','{"money":650}')
  })
  console.log(name,'opening')
  await page.goto(gameURL+'#qa')
  await page.waitForFunction(()=>window.__probe?.jobs?.work)
  await page.evaluate(()=>document.fonts.ready)
  await run(()=>{
    document.getElementById('loading')?.remove()
    const g=window.g=__probe,j=g.jobs,w=window.w=j.work
    g.manualFrames(true);g.light(false,0);g.setTime(17,'paused',true)
    window.refresh=()=>{w.update(.15,g.pose(),0);g.combatStep(2)}
    window.waitOffer=()=>{
      const rnd=Math.random
      try{
        Math.random=()=>.36
        for(let i=0;i<2400&&!w.state.offer;i++){
          w.update(.03,g.pose(),0)
          if(w.state.lost?.includes('through street')){
            const {lane:l,t}=w.road(g.pose().pos)
            g.mount(g.pose().ride.kind,[l.a[0]+t*l.dx,l.a[1]+t*l.dz],Math.atan2(l.dx,-l.dz))
          }
        }
      }finally{Math.random=rnd}
      if(!w.state.offer)throw Error('No offer '+document.getElementById('work').textContent)
      w.update(.16,g.pose(),0)
      return w.state.offer.person.name
    }
    window.arrive=(waiting=false)=>{
      const job=j.state(),leg=job.work.q.legs[job.step-1],{lane:l,t}=leg.stop.hit
      const pos=[l.a[0]+t*l.dx,l.a[1]+t*l.dz],p=g.pose(),start=p.pos
      const heading=Math.atan2(l.dx,-l.dz)+(l.way<0?Math.PI:0)
      const count=Math.ceil(Math.hypot(pos[0]-start[0],pos[1]-start[1])/5)
      for(let i=1;i<=count;i++){
        const sample={...p,speed:10,pos:pos.map((v,k)=>start[k]+(v-start[k])*i/count)}
        j.update(.5,sample);w.update(.5,sample,0)
      }
      g.mount(p.ride.kind,pos,heading)
      if(!waiting)j.update(3.2,g.pose())
      refresh()
    }
    window.start=kind=>{g.look(null);g.mount(kind,[900,900],0);refresh()}
    window.start('chari')
  })
  console.log(name,'ready')
  async function shot(tag,kind='vehicle'){
    await capture(tag,kind)
    if(!touch)return
    const wide=sideways.includes(tag),mouse=paired?.includes(tag)
    if(wide){
      await page.setViewportSize({width:844,height:390})
      await run(()=>{window.dispatchEvent(new Event('resize'));refresh()})
      name='landscape';await capture(tag,kind)
    }
    if(mouse){
      // The same game on a convertible computer after a mouse click.
      await page.setViewportSize({width:1080,height:680})
      await run(()=>{
        window.dispatchEvent(new Event('resize'))
        window.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'mouse'}));refresh()
      })
      name='desktop';await capture(tag,kind)
    }
    if(!wide&&!mouse)return
    name='phone'
    await page.setViewportSize({width:390,height:844})
    await run(()=>{
      window.dispatchEvent(new Event('resize'))
      for(const type of ['pointerdown','pointerup'])window.dispatchEvent(new PointerEvent(type,{pointerType:'touch'}))
      refresh()
    })
  }
  async function capture(tag,kind){
    const recipe=await run(({kind,touch})=>{
      const s=g.pose(),j=g.jobs.state()
      let [x,z]=s.pos
      const h=s.heading,c=Math.cos(h),d=Math.sin(h)
      let eye,at
      if(kind==='kerb'){
        const [a,b]=j.target
        eye=[x+1.7*d,1.35,z-1.7*c];at=[a,touch?1.48:1,b]
      }else if(kind==='notes'){
        const p=w.piles[0]
        if(!p)throw Error('No cash on the ground')
        eye=[p.x+1.03,1.45,p.z+.78];at=[p.x,.05,p.z]
      }else{
        const k=(s.ride?.kind==='taxi'?1.65:1)*(touch?1.6:1)
        eye=[x+2.45*k*c-1.25*k*d,1.32,z+2.45*k*d+1.25*k*c]
        at=[x-.3*d,touch?1.38:1,z+.3*c]
      }
      g.look(eye,at,3)
      window.renderScene=true
      g.look(eye,at,1)
      window.renderScene=false
      const card=document.getElementById('work'),wallet=document.getElementById('money')
      const bounds=card.getBoundingClientRect(),money=wallet.getBoundingClientRect()
      const overlaps=(a,b)=>a.width&&a.height&&b.width&&b.height&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
      const conflicts=['jobOffer','ride','brake','horn','radioBtn','action','autoJob','dropJob','jumpBtn','leaveTaskVehicle'].filter(id=>{
        const b=document.getElementById(id)?.getBoundingClientRect()
        return b&&(overlaps(bounds,b)||overlaps(money,b))
      })
      if(overlaps(bounds,money)||wallet.dataset.gain&&overlaps(bounds,{...money.toJSON(),top:money.bottom,bottom:money.bottom+22}))conflicts.push('cash')
      return {eye,at,viewport:[innerWidth,innerHeight],touch:document.getElementById('stage').classList.contains('touch'),conflicts,card:card.textContent,wallet:wallet.textContent,gain:wallet.dataset.gain,fit:bounds.left>=0&&bounds.right<=innerWidth&&bounds.bottom<=innerHeight&&money.right<=innerWidth}
    },{kind,touch:name==='phone'})
    console.log(name,tag,JSON.stringify(recipe))
    if(!recipe.fit||recipe.conflicts.length||recipe.touch!==(name!=='desktop'))fail.push(name+' '+tag+' layout '+recipe.conflicts)
    if(tag==='collected')assert.match(recipe.gain,/^\+रू [1-9]/)
    await page.screenshot({path:out+'/'+name+'-'+tag+'.jpg',type:'jpeg',quality:87})
  }
  await press('KeyU');await run(()=>waitOffer())
  await shot('request')
  await press('Digit1');await run(()=>arrive(true))
  await shot('waiting','kerb')
  await run(()=>{g.jobs.update(1.5,g.pose());g.velocity(6);g.combatStep(22);refresh()})
  await shot('pillion')
  await run(()=>{for(let i=0;i<2&&g.jobs.state();i++)arrive()})
  assert.equal(await run(()=>w.state.shift.count),1)
  assert(await run(()=>w.state.receipt.total>0&&g.jobs.money===650+w.state.receipt.total))
  await shot('paid')
  await press('KeyU');await shot('summary')
  await press('KeyU');await run(()=>start('chari'));await press('KeyU');await press('Digit3')
  await run(()=>waitOffer());await press('Digit1');await run(()=>arrive())
  await shot('box')
  await press('KeyU');await press('KeyU');await run(()=>start('taxi'));await press('KeyU');await press('Digit1')
  await run(()=>waitOffer());await press('Digit1');await run(()=>{arrive();g.jobs.update(12,g.pose());refresh()})
  await shot('meter')
  await press('KeyU');await press('KeyU')
  await run(()=>{
    g.look(null)
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}))
    g.goto([-254,205],0);g.look([-251.32,1.22,204.62],[-254,.96,204.5],2);g.combatStep(3)
    if(!g.opponent())throw Error('No sparring partner')
    const punch=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyJ'}))
    punch();punch();punch();g.combatStep(113)
    for(let i=0;i<9&&!w.piles.length;i++){
      window.dispatchEvent(new KeyboardEvent('keydown',{code:i%3===2?'KeyK':'KeyJ'}));g.combatStep(i%3===2?43:26)
    }
    g.combatStep(41)
  })
  await shot('cash','notes')
  const money=await run(()=>g.jobs.money)
  await run(()=>{const {x,z}=w.piles[0];g.goto([x,z],0);g.combatStep(24)})
  const pickup=await run(()=>({amount:Number(document.getElementById('money').dataset.gain?.split(' ')[1]),money:g.jobs.money,saved:JSON.parse(localStorage.getItem('galli-run-1')).money}))
  assert(pickup.amount>0);assert.equal(pickup.money,money+pickup.amount);assert.equal(pickup.money,pickup.saved)
  await shot('collected')
  // Hiring from the pavement for a second time today costs nothing.
  await press('KeyU');await press('Digit1')
  assert(await run(()=>g.pose().ride.kind==='taxi'&&w.state.on))
  assert.equal(await run(()=>g.jobs.money),pickup.money)
  await run(()=>waitOffer())
  await press('Digit2')
  assert(await run(()=>!w.state.offer&&w.state.on))
  await run(()=>waitOffer())
  await press('Digit1')
  assert(await run(()=>!!g.jobs.state()?.work))
  assert(await run(()=>g.jobs.begin('taxi')&&!w.state.on&&g.jobs.state().id==='taxi'))
  assert.equal(await run(()=>g.jobs.money),pickup.money)
  console.log(name,'second hire, pass and standard job handover passed')
  await run(()=>{
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}))
    const {wallet}=g.jobs
    wallet.pay(4000)
    if(!wallet.buy('taxi'))throw Error('Board purchase failed')
    const message=wallet.callRide('taxi')
    if(message)throw Error(message)
    refresh()
  })
  assert(await run(()=>!!g.pose().ride.fleet.mine))
  const owned=await run(()=>g.jobs.money)
  await press('KeyU')
  assert(await run(()=>w.state.on&&w.state.mode==='taxi'&&!w.state.shift.hire))
  assert.equal(await run(()=>g.jobs.money),owned)
  console.log(name,'board purchase and owner shift passed')
  await page.close()
}
try{
  for(const phone of paired?[true]:[false,true])try{await check(phone)}catch(e){console.error(e);fail.push(e.message)}
  assert.deepEqual(fail,[])
}finally{await browser.close()}
