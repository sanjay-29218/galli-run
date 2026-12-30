// The title screen, the city choice and the way between the cities, clicked through like a player:
//   GALLI_OUT=… node scripts/pokhara/lobby-live.mjs outDir [sizes] [cities] [trips]
// sizes: the choice at six window sizes. cities: choose, start, walk, leave, come back.
// trips: bus and plane, both ways, with money, coat, garage, jobs and settings; no money; a job
// on; in a vehicle; a reload on the way.
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='400'
const {openBrowser,gameURL}=await import('../headless.mjs')
const {mkdirSync}=await import('node:fs'),{default:sharp}=await import('sharp'),{default:assert}=await import('node:assert/strict')
const [out='checks/play/lobby',...want]=process.argv.slice(2),on=k=>!want.length||want.includes(k)
mkdirSync(out,{recursive:true})
const url=c=>c==='kathmandu'?gameURL:gameURL.replace(/\.html$/,'-'+c+'.html'),t0=Date.now(),log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(0).padStart(3)+' s',...a)
const browser=await openBrowser();let bad=0
const shot=async(p,name)=>{await sharp(await p.screenshot()).jpeg({quality:80}).toFile(out+'/'+name+'.jpg')}
const check=(ok,text)=>{if(!ok)bad++;log(ok?'ok   ':'FAULT',text)}
async function context({w=1280,h=720,touch=false,store={}}={}){
  const c=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1})
  await c.addInitScript(store=>{for(const k in store)localStorage.getItem(k)??localStorage.setItem(k,store[k])},{'galli-settings':'{"quality":"medium"}',...store})
  // The other city opens without the test handle.
  await c.addInitScript(()=>{if(location.protocol!=='about:'&&!location.hash)history.replaceState(null,'',location.href.split('?')[0]+'?welcome#qa')})
  const p=await c.newPage()
  p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack?.slice(0,500))})
  p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))})
  return p
}
const cityOf=p=>new URL(p.url()).pathname.includes('-pokhara')?'pokhara':'kathmandu'
const title=p=>p.waitForFunction(()=>document.querySelectorAll('#cityPick img[src]').length===2&&[...document.querySelectorAll('#startPick img')].every(i=>i.naturalWidth),null,{timeout:60000})
const playing=p=>p.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').open&&!document.getElementById('trip'),null,{timeout:90000})
const has=(p,id)=>p.waitForFunction(id=>window.__probe?.jobs.list().some(m=>m.id===id),id,{timeout:60000})
const pose=p=>p.evaluate(()=>({pos:__probe.pose().pos.map(Math.round),ride:__probe.pose().ride?.kind,money:__probe.jobs.money,hour:+__probe.clock().hour.toFixed(1),toast:document.getElementById('toast').hidden?'':document.getElementById('toast').innerText,job:__probe.jobs.state()?.id}))
const part=async(name,f)=>{if(on(name))try{log('-- '+name);await f()}catch(e){bad++;console.log(name,e.stack?.slice(0,700))}}

await part('sizes',async()=>{
  const p=await context()
  for(const city of ['kathmandu','pokhara']){
    await p.goto(url(city));await title(p);await p.waitForTimeout(1200)
    for(const [w,h] of [[1280,720],[1366,768],[1440,900],[1024,600],[844,390],[390,844],[360,640]]){
      await p.setViewportSize({width:w,height:h});await p.waitForTimeout(350)
      const r=await p.evaluate(()=>{
        const box=e=>{const b=e.getBoundingClientRect();return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]},sheet=document.getElementById('welcome')
        const cut=[...document.querySelectorAll('#welcome button,#welcome .pick,#welcome h1,#welcome a')].filter(e=>e.offsetParent).filter(e=>{const [l,t,r,b]=box(e);return l<-1||t<-1||r>innerWidth+1||b>innerHeight+1}).map(e=>(e.id||e.className||e.tagName)+' '+e.innerText.slice(0,20).replace(/\s+/g,' ')+' '+box(e))
        return {play:box(document.getElementById('play')),scroll:[sheet.scrollHeight-sheet.clientHeight,document.documentElement.scrollHeight-innerHeight],cut}
      })
      const inside=!(w>1200&&r.scroll[0]>0)&&r.play[1]>=0&&r.play[3]<=h&&r.play[0]>=0&&r.play[2]<=w
      check(inside,city+' '+w+'x'+h+' Play '+r.play+' · scroll '+r.scroll+' · out of view: '+(r.cut.join(' | ')||'nothing'))
      await shot(p,'size-'+city+'-'+w+'x'+h)
    }
  }
  await p.context().close()
})
await part('cities',async()=>{
  const p=await context()
  await p.goto(url('kathmandu')+'?welcome#qa');await title(p)
  await p.locator('#cityPick .pick').nth(1).click()
  await p.waitForURL(u=>u.pathname.includes('-pokhara'));await p.waitForTimeout(500);await shot(p,'to-pokhara');await title(p)
  log('from',await p.locator('#playFrom').innerText())
  await p.locator('#play').click();await playing(p);await p.waitForTimeout(2500)
  const a=await pose(p);log('Pokhara',JSON.stringify(a));await shot(p,'pokhara-start')
  await p.keyboard.down('w');await p.keyboard.down('Shift');await p.waitForTimeout(6000);await p.keyboard.up('w');await p.keyboard.up('Shift');await p.waitForTimeout(400)
  const b=await pose(p);check(Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1])>15,'walked to '+b.pos)
  // Leave: the page again, and the other city from its title.
  if(p.url()===url('pokhara')+'?welcome#qa')await p.reload();else await p.goto(url('pokhara')+'?welcome#qa')
  await title(p);await p.locator('#cityPick .pick').nth(0).click()
  await p.waitForURL(u=>!u.pathname.includes('-pokhara'));await title(p);log('Kathmandu from',await p.locator('#playFrom').innerText());await shot(p,'kathmandu-title')
  await p.locator('#cityPick .pick').nth(1).click();await p.waitForURL(u=>u.pathname.includes('-pokhara'));await title(p)
  const from=await p.locator('#playFrom').innerText();await p.waitForTimeout(1500);await shot(p,'pokhara-again');await p.locator('#play').click();await playing(p);await p.waitForTimeout(1500)
  const c=await pose(p);check(Math.hypot(c.pos[0]-b.pos[0],c.pos[1]-b.pos[1])<4,'back in Pokhara “'+from+'” at '+c.pos+', left at '+b.pos);await shot(p,'pokhara-back')
  await p.context().close()
})
const rich=JSON.stringify({money:1234,wardrobe:{owned:['teal','scooter'],wear:{coat:'teal'}},records:{firstWalk:{best:40,medal:'gold'}},checkpoint:{id:'steam',step:1,time:20}})
async function travel(p,mode,name,before){
  const id='trip-'+mode,from=cityOf(p)
  await has(p,id);const at=await p.evaluate(id=>{const m=__probe.jobs.list().find(m=>m.id===id);__probe.goto(m.at,0);return m.at},id)
  await p.waitForTimeout(700);if(before)await before(p)
  const offer=await p.evaluate(()=>{const e=document.getElementById('jobOffer');return e.hidden?'NO OFFER':e.innerText.replace(/\s+/g,' ')});await shot(p,name+'-1-offer')
  const was=await pose(p),kept=await p.evaluate(()=>JSON.parse(localStorage.getItem('galli-run-1')??'{}'))
  await p.keyboard.press('f');await p.waitForTimeout(1700);await shot(p,name+'-2-way')
  return {offer,was,kept,from,at}
}
async function arrive(p,name,{was,kept,from,offer},fare){
  await p.waitForURL(u=>u.pathname.includes('-pokhara')!==(from==='pokhara'),{timeout:20000});await p.waitForTimeout(900);await shot(p,name+'-3-loading')
  const t=Date.now();await playing(p);log(name,'covered for '+((Date.now()-t)/1000+.9).toFixed(1)+' s more');await p.waitForTimeout(1200);await shot(p,name+'-4-arrived')
  const now=await pose(p),save=await p.evaluate(()=>JSON.parse(localStorage.getItem('galli-run-1')??'{}'))
  log(name,'offer “'+offer+'”',JSON.stringify(was),'→',JSON.stringify(now))
  check(now.money===Math.max(was.money-(was.money>=fare?fare:0),0),name+': money '+was.money+' → '+now.money+' (fare '+fare+')')
  for(const k of ['wardrobe','records','checkpoint'])check(JSON.stringify(save[k])===JSON.stringify(kept[k]),name+': '+k+' kept')
  return now
}
await part('trips',async()=>{
  const p=await context({store:{'galli-run-1':rich}})
  await p.goto(url('kathmandu')+'#qa')
  await arrive(p,'bus-there',await travel(p,'bus','bus-there'),90)
  await arrive(p,'plane-back',await travel(p,'plane','plane-back'),380)
  await p.context().close()
})
await part('back',async()=>{
  const p=await context({store:{'galli-run-1':rich}})
  await p.goto(url('kathmandu')+'#qa')
  await arrive(p,'plane-there',await travel(p,'plane','plane-there'),380)
  await arrive(p,'bus-back',await travel(p,'bus','bus-back'),90)
  await p.context().close()
})
await part('odd',async()=>{
  const p=await context({store:{'galli-run-1':JSON.stringify({money:12})}})
  await p.goto(url('pokhara')+'#qa');await has(p,'trip-bus')
  // On a scooter: no trip. On a job: no offer.
  const t=await travel(p,'bus','taxi',p=>p.evaluate(()=>{__probe.mount('scooter');return new Promise(r=>setTimeout(r,900))}));await p.waitForTimeout(600)
  check(cityOf(p)==='pokhara'&&!await p.evaluate(()=>document.getElementById('trip')),'on a scooter: '+t.offer+' → '+(await pose(p)).toast)
  await p.keyboard.press('e');await p.waitForTimeout(900);log('off the scooter',JSON.stringify(await pose(p)))
  await p.evaluate(()=>{const m=__probe.jobs.list().find(m=>m.id==='letter');__probe.goto(m.at,0)});await p.waitForTimeout(500);await p.keyboard.press('f');await p.waitForTimeout(500)
  const j=await travel(p,'bus','job');await p.waitForTimeout(2500);check(cityOf(p)==='pokhara','on a job: '+j.offer+' · still '+(await pose(p)).job)
  await p.evaluate(()=>__probe.jobs.quit());await p.waitForTimeout(400)
  // Twelve rupees, and a reload on the way: before the other page is there, and while it loads.
  const poor=await travel(p,'bus','poor');{const said=await p.evaluate(()=>document.querySelector('#trip footer span')?.textContent??'');check(/way back/.test(said),'twelve rupees: '+JSON.stringify(poor.was)+' '+said)}
  await p.reload();await p.waitForFunction(()=>window.__probe&&!document.getElementById('trip'),null,{timeout:60000});await p.waitForTimeout(800);log('reloaded before leaving:',cityOf(p),JSON.stringify(await pose(p)));await shot(p,'reload-1')
  const again=await travel(p,'bus','poor2');await p.waitForURL(u=>!u.pathname.includes('-pokhara'));await p.waitForTimeout(700)
  await p.reload();await p.waitForFunction(()=>window.__probe,null,{timeout:60000});await p.waitForTimeout(1500);await shot(p,'reload-2')
  const end=await p.evaluate(()=>({pos:__probe.pose().pos.map(Math.round),hour:__probe.clock().hour,title:document.getElementById('welcome').open,trip:!!document.getElementById('trip'),money:__probe.jobs.money}))
  log('reloaded while arriving:',cityOf(p),JSON.stringify(end));check(Math.hypot(end.pos[0]-40,end.pos[1]+3192)<12,'still arrives at the bus park')
  check(end.hour>12,'and seven hours later')
  await p.context().close()
})
await browser.close();log(bad?bad+' faults':'no faults');process.exit(bad?1:0)
