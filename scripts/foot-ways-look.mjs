// GALLI_OUT=build.html node scripts/foot-ways-look.mjs outDir   Pictures of doorways into
// courts: from the street, from inside the court, and the player standing in one.
// Opened with Play and without the heavy packs, because #qa waits for the whole street,
// which takes a machine without a graphics chip a quarter of an hour.
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='900'
import {mkdirSync} from 'node:fs'
const {openBrowser,gameURL}=await import('./headless.mjs')
const out=process.argv[2]??'checks/foot-ways-look';mkdirSync(out,{recursive:true})
const b=await openBrowser(),faults=[],t0=Date.now(),say=(...a)=>console.log(((Date.now()-t0)/1000|0)+'s',...a)
try{
  const p=await b.newPage({viewport:{width:800,height:500}});p.setDefaultTimeout(240000)
  p.on('console',m=>{if(m.type()==='error')faults.push(m.text().slice(0,300))});p.on('pageerror',e=>faults.push(String(e.stack??e).slice(0,400)))
  await p.addInitScript(q=>{
    localStorage.setItem('galli-settings',JSON.stringify({quality:q}))
    globalThis.galliWants=n=>n.endsWith('.glb')?/^(male|hero|bag)\.glb$/.test(n):!/^(trees|tree-|garden|civic|courtyards|bazaar|cabin|mountains-fine|materials-hd)/.test(n)
  },process.env.LEVEL??'low')
  await p.goto(gameURL)
  for(;;){
    const probe=await p.evaluate(()=>{
      if(performance.getEntriesByName('open:scene').length&&location.hash!=='#qa')history.replaceState(null,'','#qa')
      return !!window.__probe
    })
    if(probe)break
    if(Date.now()-t0>420000)throw Error('The page did not get there: '+faults.join(' | '))
    await new Promise(r=>setTimeout(r,3000))
  }
  say('ready')
  await p.evaluate(()=>{document.getElementById('play').click();__probe.setTime(11,'paused',true)})
  await p.addStyleTag({content:'#stage>:not(#world){visibility:hidden!important}'})
  const beats=n=>p.evaluate(n=>new Promise(r=>{const f=()=>n--?requestAnimationFrame(f):r();f()}),n)
  // Street end, court end.
  for(const [name,street,court] of [['paropakar',[-382.2,297.9],[-378,303]],['bajra',[336,-43],[340,-39]],['ajima',[1070,-2429],[1074,-2433]]]){
    const d=Math.hypot(court[0]-street[0],court[1]-street[1]),u=[(court[0]-street[0])/d,(court[1]-street[1])/d]
    const at=(q,m)=>[q[0]+u[0]*m,q[1]+u[1]*m]
    await p.evaluate(([a,h])=>__probe.goto(a,h),[street,Math.atan2(u[0],-u[1])]);await beats(8)
    await p.screenshot({path:`${out}/${name}-player.jpg`,type:'jpeg',quality:84})
    for(const [n,eye,aim] of [['street',at(street,-1.6),court],['court',at(court,2.6),street]]){
      await p.evaluate(([e,a])=>__probe.look([e[0],1.7,e[1]],[a[0],1.5,a[1]]),[eye,aim]);await beats(3)
      await p.screenshot({path:`${out}/${name}-${n}.jpg`,type:'jpeg',quality:84})
    }
    await p.evaluate(()=>__probe.look(null));say(name)
  }
}finally{await b.close()}
console.log(faults.length?'FAULTS\n'+[...new Set(faults)].join('\n'):'no errors in the console')
