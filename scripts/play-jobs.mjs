// Plays one job of each kind from start to finish in the real page. The player
// is set down at each target, so this checks the wiring, not the driving.
//   node scripts/play-jobs.mjs outDir [kind,kind,…]
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage,playPage,gameURL}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const out=process.argv[2]??'checks/jobs';mkdirSync(out,{recursive:true})
const b=await openBrowser()
// In --wave mode exercise both versions of the welcome sheet, then all
// stories and at least one job of every kind. Advance the session between
// checkpoints. Road lengths, grades and flight controls are tested in Node.
async function wave(b,touch){
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch})
  const screen=touch?await p.context().newCDPSession(p):null
  const finger=(type,y)=>screen.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:68,y}]:[]})
  const errors=[],device=touch?'phone':'keys'
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(gameURL+'?welcome#qa')
  await p.waitForFunction(()=>window.__probe)
  await p.evaluate(()=>document.fonts.ready)
  const press=async(id,key)=>touch?p.locator('#'+id).tap():key?p.keyboard.press(key):p.locator('#'+id).click()
  await press('play')
  const intro=['firstWalk','firstRide','firstDrive']
  const ids=touch?intro:intro.concat('climb','descent','kora','kopan','tihar','night','bus','pickup','dawn','square','chariot','lost','helper','spouts','ridge','north','dash-0','taxi','wonders','flags')
  const kinds=new Set()
  for(const id of ids){
    const m=await p.evaluate(id=>{
      const g=window.__probe,m=g.jobs.list().find(t=>t.id===id)
      if(!m.unlocked)throw Error('Locked '+id)
      if(!m.intro){
        g.goto(m.at,0)
        if(g.pose().ride)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e'}))
        g.goto(m.at,0)
      }
      return {id,kind:m.kind,vehicle:m.vehicle,hour:m.hour,at:m.at,atStart:g.jobs.money}
    },id)
    kinds.add(m.kind)
    if(intro.includes(id)){
      await p.waitForFunction(id=>window.__probe.jobs.offer?.id===id,id,{timeout:5000})
      // The offer shows once the last job's result card has gone.
      await p.locator('#jobOffer').waitFor({state:'visible',timeout:9000})
      await p.screenshot({path:out+'/'+device+'-'+id+'-offer.png'})
      await press('jobOffer','f')
    }else await p.evaluate(id=>{
      const g=window.__probe
      if(!g.jobs.begin(id))throw Error('Could not start '+id)
    },id)
    await p.waitForFunction(id=>window.__probe.jobs.state()?.id===id,id,{timeout:3500})
    if(intro.includes(id)||m.hour!=null){
      await p.waitForFunction(()=>!document.getElementById('taskHUD').hidden&&document.getElementById('jobFinish').hidden)
      await p.waitForTimeout(550)
      await p.screenshot({path:out+'/'+device+'-'+id+'.png'})
    }
    if(intro.includes(id)){
      const start=await p.evaluate(()=>window.__probe.pose().pos)
      if(touch){await finger('touchStart',674);await finger('touchMove',617)}
      else await p.keyboard.down('w')
      await p.waitForFunction(start=>{
        const pos=window.__probe.pose().pos
        return Math.hypot(pos[0]-start[0],pos[1]-start[1])>.05
      },start,{timeout:4500})
      if(touch)await finger('touchEnd')
      else await p.keyboard.up('w')
    }
    const result=await p.evaluate(m=>{
      const g=window.__probe,j=g.jobs,job=j.list().find(t=>t.id===m.id)
      if((g.pose().ride?.kind??null)!==m.vehicle)throw Error('Wrong vehicle '+m.id)
      if(m.hour!=null&&Math.abs(g.clock().hour-m.hour)>.01)throw Error('Wrong time '+m.id)
      if(job.tihar&&document.getElementById('tihar').getAttribute('aria-pressed')!=='true')throw Error('Festival off')
      let n=0
      while(j.state()&&n++<=job.steps.length){
        const {target,heading=0}=j.state()
        if(m.vehicle)g.mount(m.vehicle,target.slice(0,2),heading,target[2])
        else g.goto(target.slice(0,2),heading)
        g.step(1)
        for(let k=0;k<50&&j.state()?.target===target;k++)j.update(.1,g.pose())
        if(j.state()?.target===target)throw Error(m.id+' stuck at '+target+' pose '+g.pose().pos+' step '+j.state()?.step)
      }
      if(j.state()||!job.done||j.money<=m.atStart)throw Error('Incomplete '+m.id)
      if(job.tihar&&document.getElementById('tihar').getAttribute('aria-pressed')==='true')throw Error('Festival left on')
      if(m.hour!=null&&g.clock().mode!=='cycle')throw Error('Time not restored')
      return n+' stops, Rs '+(j.money-m.atStart)
    },m)
    console.log(device,id,m.vehicle??'foot',result)
  }
  if(!touch){
    const all=await p.evaluate(()=>window.__probe.jobs.list().map(m=>m.kind))
    for(const k of all)if(!kinds.has(k))throw Error('Missed '+k)
    await press('mapBtn','m');await press('placesBtn')
    const album=await p.locator('#placeList h3').first().textContent()
    const total=await p.evaluate(()=>__probe.jobs.list().find(m=>m.id==='wonders').steps.length)
    if(!album.includes(total+' / '+total))throw Error(album)
    console.log(album)
    await p.screenshot({path:out+'/album.png'})
  }
  if(errors.length)throw Error(errors.join('\n'))
  await p.close()
}

// Exercise the pause menu, chapter travel and checkpoint handovers in sequence.
// The Linux check drives the roads and flies the entire route under simulation.
async function chapters(){
 const p=await capturePage(b,1152,720),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.waitForFunction(()=>__probe.jobs.list().some(m=>m.chapter),null,{timeout:15000})
 const shot=name=>p.screenshot({path:out+'/'+name+'.jpg',quality:86})
 const ids=await p.evaluate(()=>__probe.jobs.list().filter(m=>m.chapter).map(m=>m.id))
 if(ids.length!==8)throw Error(ids)
 for(const id of ids){
  await p.evaluate(()=>{
    document.getElementById('jobFinish').click()
    document.getElementById('info').click()
    document.getElementById('jobsOpen').click()
  })
  if(id===ids[0])await shot('board')
  if(id==='spark'){
    await p.evaluate(()=>{
      for(const key of ['teal','shell','sun'])document.querySelector('[data-item="'+key+'"]').click()
      const save=JSON.parse(localStorage.getItem('galli-run-1'))
      if(!['teal','shell','sun'].every(k=>save.wardrobe.owned.includes(k)))throw Error('Garage purchase failed')
    })
    await shot('garage')
  }
  await p.evaluate(()=>document.getElementById('nextChapter').click())
  await p.waitForFunction(id=>__probe.jobs.state()?.id===id,id,{timeout:2000})
  if(id==='doctor')await p.keyboard.press('t')
  else {await p.keyboard.down('w');await p.waitForTimeout(200);await p.keyboard.up('w')}
  await shot(id)
  console.log(await p.evaluate(id=>{
    const g=__probe,j=g.jobs,m=j.list().find(m=>m.id===id),balance=j.money
    if(id==='doctor'){
      if(!j.state().auto)throw Error('Auto did not start')
      for(let i=0;j.state()&&i<9000;i++){
        const bars={steer:0,throttle:0,climb:0}
        j.book.drive(g.pose(),bars,1/30)
        g.step(2,undefined,bars)
        j.update(1/30,g.pose())
      }
      if(j.state())throw Error('Doctor Auto stuck at '+j.state().step+' '+g.pose().pos)
    }
    for(let i=0;j.state()&&i<m.steps.length;i++){
      const {target:t,heading:h=0}=j.state()
      if(m.vehicle)g.mount(m.vehicle,t.slice(0,2),h,t[2])
      else g.goto(t,h)
      g.step(1)
      for(let n=0;n<120&&j.state()?.target===t;n++)j.update(.1,g.pose())
      if(j.state()?.target===t)throw Error('Stuck '+id+' '+j.state().instruction)
    }
    if(j.state()||!m.done||j.money<=balance)throw Error('No reward '+id)
    return [id,m.steps.length,j.money-balance]
  },id))
  await p.waitForTimeout(255)
  await shot(id+'-end')
 }
 if(errors.length)throw Error(errors.join('\n'))
}
try{
  if(process.argv.includes('--chapters'))await chapters()
  else if(process.argv.includes('--wave')){
    await wave(b,true)
    await wave(b,false)
  }else await sample()
}finally{await b.close()}
async function sample(){
  const p=await playPage(b,1280,800),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  // On CPU the browser can deliver fewer than one frame per checkpoint.
  // Keep the same job clock and the same limit of 85 attempts.
  const hold=ms=>process.env.GALLI_GPU!=='software'?p.waitForTimeout(ms):p.evaluate(n=>{
    __probe.manualFrames(true)
    try{__probe.combatStep(n)}finally{__probe.manualFrames(false)}
  },ms*60/1000)
  const list=await p.evaluate(()=>window.__probe.jobs.list().map(m=>({id:m.id,kind:m.kind,title:m.title,at:m.at,unlocked:m.unlocked})))
  const kinds=[...new Set(list.map(m=>m.kind))];console.log(list.length,'jobs:',kinds.join(', '))
  const selection=process.argv[3]?.split(',')
  for(const kind of kinds){
    if(selection&&!selection.includes(kind))continue
    const m=list.find(m=>m.kind===kind&&m.unlocked);if(!m){console.log(kind,'- all locked');continue}
    const money=await p.evaluate(()=>window.__probe.jobs.money)
    await p.evaluate(at=>window.__probe.goto(at.slice(0,2),0),m.at);await hold(700)
    const offer=await p.evaluate(()=>window.__probe.jobs.offer?.id??null)
    await p.screenshot({path:`${out}/${kind}-1-offer.png`})
    await p.keyboard.press('f');await hold(500)
    let s=await p.evaluate(()=>window.__probe.jobs.state()&&{...window.__probe.jobs.state()}),steps=0
    if(!s){await p.evaluate(id=>window.__probe.jobs.begin(id),m.id);await hold(400);s=await p.evaluate(()=>window.__probe.jobs.state())}
    if(!s){console.log(kind,m.id,'DID NOT START, offer',offer);process.exitCode=1;continue}
    await p.screenshot({path:`${out}/${kind}-2-start.png`})
    const vehicle=await p.evaluate(()=>window.__probe.pose().ride?.kind??null)
    for(;steps<85&&s;steps++){
      if(s.target)await p.evaluate(([t,v,h])=>{const g=window.__probe;if(v)g.mount(v,t.slice(0,2),h,t[2]);else g.goto(t.slice(0,2),h)},[s.target,vehicle,s.heading??0])
      await hold(kind==='taxi'||kind==='photo'?2600:350)
      if(steps===1)await p.screenshot({path:`${out}/${kind}-3-mid.png`})
      s=await p.evaluate(()=>window.__probe.jobs.state())
    }
    await hold(400);await p.screenshot({path:`${out}/${kind}-4-end.png`})
    const after=await p.evaluate(()=>window.__probe.jobs.money)
    console.log(kind,m.id,'offer',offer===m.id,'vehicle',vehicle,s?'NOT FINISHED '+JSON.stringify(s).slice(0,260):'finished',`${steps} steps, Rs ${money} → ${after}`)
    if(s){process.exitCode=1;await p.evaluate(()=>window.__probe.jobs.quit())}
    await p.evaluate(()=>{if(window.__probe.pose().ride)window.__probe.goto([-250,240],0)})
  }
  if(errors.length)process.exitCode=1
  console.log(errors.length?'ERRORS '+errors.join('\n'):'no page errors')
}
