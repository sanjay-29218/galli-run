// The shops in the real page: buy, dress, call, fill up, rent, sleep, and pictures of each menu.
// The city is built but not painted: without a graphics chip that takes longer than the whole
// check. Only the player is, for the clothes. GALLI_PAINT=1 paints everything.
//   GALLI_OUT=checks/money/game.html node scripts/economy-page-check.mjs outDir
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='420'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const {openBrowser,gameURL}=await import('./headless.mjs'),out=process.argv[2]??'checks/economy-page'
mkdirSync(out,{recursive:true})
const b=await openBrowser(),wrong=[]
const began=Date.now(),say=(...a)=>console.log(((Date.now()-began)/1000).toFixed(0)+' s',...a)
async function open(options,money,character='hero'){
  const p=await b.newPage(options)
  p.setDefaultTimeout(200000)
  p.on('pageerror',e=>{wrong.push(e.message);console.log('ERROR',e.message)})
  p.on('console',m=>{if(['warning','error'].includes(m.type())&&!/KHR_parallel|GPU stall/.test(m.text()))console.log('page:',m.text().slice(0,300))})
  const watch=setInterval(()=>p.evaluate(()=>performance.getEntriesByType('mark').slice(-2).map(m=>m.name).join(', ')).then(t=>say('…',t),()=>{}),30000)
  if(!process.env.GALLI_PAINT)await p.addInitScript(()=>{
    window.paint=false
    for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){
      const draw=WebGL2RenderingContext.prototype[k]
      WebGL2RenderingContext.prototype[k]=function(...a){if(window.paint)draw.apply(this,a)}
    }
  })
  await p.addInitScript(([money,character])=>{
    localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings',JSON.stringify({quality:'low',character}))
    localStorage.getItem('galli-run-1')??localStorage.setItem('galli-run-1',JSON.stringify({money,done:{}}))
  },[money,character])
  await p.goto(gameURL+'#qa')
  // Without a graphics chip the street takes minutes; say which part is being waited for.
  await p.waitForFunction(()=>window.__probe,null,{timeout:900000});say('the street stands')
  await p.waitForFunction(()=>window.__probe.economy(),null,{timeout:60000});say('the shops are there');clearInterval(watch)
  await p.evaluate(()=>document.getElementById('loading')?.remove())
  return p
}
const go=(p,at)=>p.evaluate(at=>{__probe.goto(at.slice(0,2),at[2]??0)},at)
const near=(p,what)=>p.evaluate(what=>__probe.economy().nearest(what)?.at,what)
const press=(p,key)=>p.evaluate(key=>{const b=document.querySelector(`#bazaar [data-key="${key}"]`);if(!b)throw Error('No button '+key);b.click();return document.querySelector('#bazaar footer')?.textContent},key)
const state=p=>p.evaluate(()=>{const e=__probe.economy();return {money:__probe.jobs.money,...JSON.parse(JSON.stringify(e.ledger.state)),open:e.open,ride:__probe.pose().ride?.kind,mine:__probe.pose().ride?.fleet?.mine??null}})
// The player alone, painted, from in front and from behind.
async function portrait(p,name){
  if(process.env.GALLI_PAINT)return shot(p,name)
  const found=await p.evaluate(()=>{
    const g=__probe,scene=g.scene(),{pos}=g.pose();let me=null,best=3
    for(const o of scene.children)o.traverse(m=>{
      if(!m.isSkinnedMesh)return
      const e=m.skeleton.bones[0].matrixWorld.elements,d=Math.hypot(e[12]-pos[0],e[14]-pos[1])
      if(d<best){best=d;me=o}
    })
    if(!me)return null
    window.hidden=scene.children.filter(o=>o!==me&&!o.isLight&&o.visible);for(const o of hidden)o.visible=false
    return +best.toFixed(2)
  })
  assert.ok(found!=null,'the player is in the scene')
  for(const [side,sign] of [['front',1],['back',-1]]){
    await p.evaluate(sign=>{const g=__probe,s=g.pose(),[x,z]=s.pos,u=Math.sin(s.heading+.35)*sign,v=-Math.cos(s.heading+.35)*sign
      window.paint=true;g.look([x+u*2.5,1.35,z+v*2.5],[x,.95,z])},sign)
    await p.waitForTimeout(700);await shot(p,name+'-'+side)
  }
  await p.evaluate(()=>{window.paint=false;for(const o of hidden)o.visible=true;__probe.look(null)})
}
const shot=(p,name)=>p.screenshot({path:out+'/'+name+'.jpg',quality:82,type:'jpeg'}).then(()=>say('picture',name))
try{
  const p=await open({viewport:{width:800,height:450}},30000)
  say('open')
  const start=(await state(p)).money
  say('money',start)
  assert.ok(start>=20000,'the test purse is full')
  await go(p,await near(p,'workshop'));await p.waitForTimeout(2500)
  assert.equal(await p.evaluate(()=>document.getElementById('spend').hidden),false,'the prompt shows at a workshop')
  await shot(p,'1-street')
  await p.keyboard.press('b');await p.waitForFunction(()=>__probe.economy().open)
  say(await press(p,'buy-gorkha'));say(await press(p,'tune-engine'));say(await press(p,'paint2'))
  let s=await state(p)
  assert.equal(s.cars.length,1);assert.equal(s.cars[0].tune.engine,1);assert.equal(s.cars[0].paint,2)
  await shot(p,'2-workshop')
  await press(p,'call');await p.waitForTimeout(2500);s=await state(p)
  assert.equal(s.ride,s.cars[0].kind);assert.equal(s.mine.id,1);assert.ok(s.mine.tune.power>1);assert.equal(s.open,false)
  await shot(p,'3-own-bike')
  // A nearly empty tank at the pump: B fills it.
  await p.evaluate(()=>{__probe.economy().ledger.state.cars[0].fuel=.1});await go(p,await near(p,'pump'));await p.waitForTimeout(1800)
  const before=(await state(p)).money;await shot(p,'4-pump')
  await p.keyboard.press('b');await p.waitForTimeout(400);s=await state(p)
  assert.equal(s.cars[0].fuel>.98,true,'filled');assert.ok(s.money<before)
  await p.keyboard.press('e');await p.waitForTimeout(1200)
  assert.equal(await p.evaluate(()=>__probe.traffic().some(c=>c.mine?.id===1)),true,'it stands in the street')
  await go(p,await near(p,'tailor'));await p.waitForTimeout(1500)
  await p.evaluate(()=>__probe.economy().show('tailor'))
  for(const key of ['daura','topi'])say(await press(p,'cloth-'+key))
  await shot(p,'5-tailor')
  await p.keyboard.press('Escape');await p.waitForTimeout(1800);await portrait(p,'6-daura')
  for(const key of ['kurta','hoodie','down']){
    await p.evaluate(()=>__probe.economy().show('tailor'));await press(p,'cloth-'+key);await p.keyboard.press('Escape');await p.waitForTimeout(1200);await portrait(p,'7-'+key)
  }
  const door=await near(p,'door-room')
  await go(p,door);await p.waitForTimeout(1500);await p.evaluate(()=>__probe.economy().show('home'))
  say(await press(p,'rent-room'));say(await press(p,'start'));await shot(p,'8-home')
  await press(p,'sleep');await p.waitForTimeout(2500);await shot(p,'9-morning')
  s=await state(p);assert.equal(s.home.kathmandu.id,'room');assert.equal(s.start.id,'room');assert.equal(s.open,false)
  await p.evaluate(()=>__probe.economy().show('trade'));await shot(p,'10-business')
  // Everything is still there after a reload.
  await p.reload();await p.waitForFunction(()=>window.__probe?.economy(),null)
  const again=await state(p)
  assert.equal(again.cars.length,1);assert.equal(again.home.kathmandu.id,'room');assert.ok(again.owned.includes('daura'));assert.equal(again.money,s.money)
  await p.close();say('desktop passed')
  const m=await open({viewport:{width:390,height:780},hasTouch:true,isMobile:true},5000,'heroHood')
  await go(m,await near(m,'workshop'));await m.waitForTimeout(2000);await shot(m,'11-phone-street')
  await m.tap('#spend');await m.waitForFunction(()=>__probe.economy().open);await shot(m,'12-phone-menu')
  await press(m,'buy-chari');await m.evaluate(()=>document.getElementById('bazaar').close())
  // The other hero: her kurta in maroon, then the hoodie.
  await go(m,await near(m,'tailor'));await m.waitForTimeout(1200)
  for(const [key,then] of [['kurta','kurta1'],['hoodie','']]){
    await m.evaluate(()=>__probe.economy().show('tailor'));await press(m,'cloth-'+key);if(then)await press(m,then)
    await m.evaluate(()=>document.getElementById('bazaar').close());await m.waitForTimeout(1200);await portrait(m,'13-her-'+key)
  }
  await m.evaluate(()=>__probe.economy().show('workshop'))
  const wide=await m.evaluate(()=>{const d=document.getElementById('bazaar');return d.scrollWidth-d.clientWidth})
  assert.ok(wide<=1,'the menu fits a phone, '+wide+' px over')
  const small=await m.evaluate(()=>[...document.querySelectorAll('#bazaar button')].filter(b=>b.offsetHeight&&b.offsetHeight<36).map(b=>b.dataset.key??b.textContent))
  if(small.length)console.log('Small for a thumb:',small.join(', '))
  assert.deepEqual(wrong,[])
  say('Economy page check passed')
}catch(e){console.error(e);process.exitCode=1}finally{await b.close()}
