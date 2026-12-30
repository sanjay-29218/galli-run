// The map of Pokhara used like a player uses it, and a route followed to its end:
//   GALLI_OUT=… node scripts/pokhara/map-live.mjs outDir [look] [car] [bike] [foot] [isle]
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='400'
const {openBrowser,gameURL}=await import('../headless.mjs'),{player}=await import('./player.mjs')
const {mkdirSync}=await import('node:fs'),{default:sharp}=await import('sharp')
const [out='checks/play/map',...want]=process.argv.slice(2),on=k=>!want.length||want.includes(k),TICKS=4
mkdirSync(out,{recursive:true})
const browser=await openBrowser(),p=await browser.newPage({viewport:{width:1280,height:720}});let bad=0
p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack?.slice(0,500))})
const shot=async name=>sharp(await p.screenshot()).jpeg({quality:76}).toFile(out+'/'+name+'.jpg'),check=(ok,text)=>{if(!ok)bad++;console.log(ok?'ok   ':'FAULT',text)}
await p.addInitScript(()=>localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings','{"quality":"medium"}'))
await p.goto(gameURL.replace(/\.html$/,'-pokhara.html')+'#qa')
await p.waitForFunction(()=>window.__probe?.jobs.list().some(m=>m.chapter),null,{timeout:90000})
const open=async()=>{await p.keyboard.press('m');await p.waitForTimeout(700)}
// Type into the search, take the first row, and read the card.
async function find(text,name){
  if(!await p.locator('#placeList').isVisible())await p.locator('#placesBtn').click()
  await p.locator('#mapSearch').fill(text);await p.waitForTimeout(400)
  const rows=await p.locator('#placeRows button').allInnerTexts();await shot(name+'-search')
  check(rows.length>0,'search “'+text+'”: '+rows.slice(0,4).map(t=>t.replace(/\s+/g,' ')).join(' | '))
  if(!rows.length)return
  await p.locator('#placeRows button').first().click();await p.waitForTimeout(900);await shot(name+'-card')
  console.log('      card:',(await p.locator('#placeCard').innerText()).replace(/\s+/g,' ').slice(0,230))
}
if(on('look')){
  await p.evaluate(()=>__probe.goto([-920,339],0));await p.waitForTimeout(700);await open();await shot('map')
  console.log('filters',(await p.locator('#mapFilters').innerText()).replace(/\s+/g,' '),'· readout',await p.locator('#mapReadout').innerText())
  for(const t of ['petrol','hospital','bus park','Mahendra Cave','Lakeside','Davis','atm','momo','zzz'].slice(0,8))await find(t,'look-'+t.replace(/\W/g,''))
  await p.keyboard.press('m');await p.waitForTimeout(400)
}
const drives={car:['taxi',[-920,339],'petrol'],bike:['scooter',[1682,12],'Bindhyabasini'],foot:[null,[-1055,-489],'Lakeside'],isle:[null,[-1230,200],'Tal Barahi']}
for(const [name,[ride,from,to]] of Object.entries(drives)){
  if(!on(name))continue
  console.log('\n-- '+name);await p.evaluate(([ride,from])=>{__probe.manualFrames(false);if(__probe.pose().ride)__probe.jobs.quit?.();__probe.goto(from,0);if(ride)__probe.mount(ride,from,0)},[ride,from]);await p.waitForTimeout(600)
  await open();await find(to,name)
  await p.locator('#mark').click();await p.waitForTimeout(1200);await shot(name+'-route')
  if(await p.locator('#placesBtn').isVisible())await open()
  await p.evaluate(player);await p.evaluate(n=>{window.TICKS=n;player.reset()},TICKS)
  const down=new Set(),hold=async keys=>{const w=new Set(keys.filter(Boolean));for(const k of [...down])if(!w.has(k)){down.delete(k);await p.keyboard.up(k)}for(const k of w)if(!down.has(k)){down.add(k);await p.keyboard.down(k)}}
  let far0,left,t=0,next=20,said=[],n=0,arrived=false
  while(t<520){
    const s=await p.evaluate(n=>{const w=__probe.ahead(1e9);window.goal=w?.at??null;const r=player.go(n);return {...r,left:w?.distance,pos:__probe.pose().pos,ride:__probe.pose().ride?.kind}},TICKS)
    t=s.t;said.push(...s.news);far0??=s.left;left=s.left
    if(s.news.some(x=>/Arrived/.test(x))){arrived=true;break}
    if(t>next){next+=40;await shot(name+'-at'+t.toFixed(0))}
    if(name==='isle'&&s.trip&&!/km\/h/.test(s.trip)&&left<16){await hold([]);await p.keyboard.press('e');await p.evaluate(()=>player.go(20));continue}
    if(!s.look.keys)break
    if(s.look.tap){await hold([]);await p.keyboard.press(s.look.tap);await p.evaluate(()=>player.go(20));continue}
    await hold(s.look.keys)
  }
  await hold([]);await shot(name+'-end');await p.evaluate(()=>{window.goal=null})
  check(arrived,name+' to '+to+': '+Math.round(far0)+' m in '+t.toFixed(0)+' s, '+(arrived?'arrived':Math.round(left)+' m left')+' at '+await p.evaluate(()=>__probe.pose().pos.map(Math.round).join()+' stalls '+player.stalls)+' · '+[...new Set(said)].join(' / ').slice(0,300))
}
await browser.close();console.log(bad?bad+' faults':'no faults');process.exit(bad?1:0)
