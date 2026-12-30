// Pictures of the rooms, and one walk through the things to do there, in one go.
//   GALLI_OUT=build.html node scripts/interiors-look.mjs outDir [chiya,momo,…]      LEVEL=low (default)
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='900'
import {mkdirSync} from 'node:fs'
const {openBrowser,gameURL}=await import('./headless.mjs')
const [out='checks/interiors-look',which='chiya,momo,kirana,craft,mobile,home,lodge']=process.argv.slice(2)
mkdirSync(out,{recursive:true})
const b=await openBrowser(),faults=[]
const t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0)+'s',...a)
try{
  const ctx=await b.newContext()
  // Opened as a player does, with Play: #qa waits until the whole street is there, which takes a machine
  // without a graphics chip a quarter of an hour. Trees, traffic, bikes, animals and the famous places
  // are left out (FULL=1 keeps them), so 'Left out: lights' is to be expected.
  const p=await ctx.newPage();p.setDefaultTimeout(240000)
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')faults.push(m.text().slice(0,400))});p.on('pageerror',e=>faults.push(String(e.stack??e).slice(0,500)))
  await p.setViewportSize({width:800,height:500})
  await p.addInitScript(([q,full])=>{
    localStorage.setItem('galli-settings',JSON.stringify({quality:q}))
    if(!full)globalThis.galliWants=n=>n.endsWith('.glb')?/^(male|female|hero|bag|[FMC]\d\d)\.glb$/.test(n):!/^(trees|tree-|garden|civic|courtyards|bazaar|cabin|mountains-fine|materials-hd)/.test(n)
  },[process.env.LEVEL??'low',!!process.env.FULL])
  await p.goto(gameURL)
  let played=false
  for(let n=0;;n++){
    const s=await p.evaluate(()=>{
      const marks=performance.getEntriesByType('mark').map(m=>m.name)
      if(marks.includes('open:scene')&&location.hash!=='#qa')history.replaceState(null,'','#qa')
      return {probe:!!window.__probe,rooms:!!window.__probe?.inside?.(),people:window.__probe?.walkers?.()?.length,last:marks.at(-1),text:document.querySelector('#loading [role=status]')?.textContent}
    })
    // Loading goes on in slices, one a picture: without drawing the street they follow at once.
    if(s.probe&&!played){played=true;say('play');await p.evaluate(()=>{document.getElementById('play').click();__probe.manualFrames(true)})}
    if(s.rooms)break
    if(n%6===0)say(JSON.stringify(s))
    if(/failed/i.test(s.text??'')||Date.now()-t0>420000)throw Error('The page did not get there: '+JSON.stringify(s)+' '+faults.join(' | '))
    await new Promise(r=>setTimeout(r,5000))
  }
  say('rooms ready')
  await p.evaluate(()=>{__probe.manualFrames(false);__probe.setTime(10.5,'paused',true)})
  const snap=async n=>{await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:84})}
  const beats=n=>p.evaluate(n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()}),n)
  const state=()=>p.evaluate(()=>__probe.inside().inspect()),act=k=>p.evaluate(k=>__probe.inside().act(k),k)
  const into=async kind=>{
    await p.evaluate(k=>__probe.inside().visit(k),kind)
    await p.waitForFunction(()=>['in',''].includes(__probe.inside().inspect().phase),null,{timeout:230000});await beats(6)
  }
  const leave=async()=>{await p.evaluate(()=>__probe.inside().leave());await p.waitForFunction(()=>!__probe.inside().active,null,{timeout:120000})}
  for(const kind of which.split(','))try{
    await into(kind);const s=await state();say(kind,JSON.stringify(s));await snap(kind+'-door')
    // From the far end back to the street.
    await p.evaluate(()=>{const r=__probe.inside(),s=r.inspect();r.set({at:[s.at[0],s.at[1]-1.7],yaw:Math.PI-.25,pitch:-.12})});await beats(4);await snap(kind+'-back')
    if(kind==='chiya'){
      await p.evaluate(()=>__probe.inside().set({seat:0}));await beats(5);const before=(await state()).options;say('seated',before.join(' / '))
      await act('1');await beats(8);await snap('chiya-tea');say('after order',JSON.stringify(await state()))
    }
    if(kind==='lodge'){
      await p.evaluate(()=>__probe.inside().set({at:[1.35,3.6],yaw:Math.PI}));await beats(3);say('window',(await state()).options.join(' / '))
      await act('Look out of the window');await beats(4);await snap('lodge-window');await act('E')
      await p.evaluate(()=>__probe.setTime(20,'paused',true))
    }
    await leave()
    if(kind==='chiya'){await beats(4);await snap('street');say('street',await p.evaluate(()=>document.getElementById('doorBtn').textContent))}
  }catch(error){faults.push(kind+': '+String(error).slice(0,300));say(kind,'FAILED',String(error).slice(0,200));await snap(kind+'-failed').catch(()=>{})}
  // At night only the tube is on.
  try{await p.evaluate(()=>__probe.setTime(19.5,'paused',true));await into('momo');await snap('momo-night');await leave()}catch(error){faults.push('night: '+String(error).slice(0,300))}
}finally{await b.close()}
console.log(faults.length?'FAULTS\n'+[...new Set(faults)].join('\n'):'no errors in the console');say('done')
