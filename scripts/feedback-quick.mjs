// Run after scripts/build.mjs. Capture requests locally, even if the QA override breaks.
import assert from 'node:assert/strict'
import {openBrowser,gameURL,undrawn,waitForCity} from './headless.mjs'

const browser=await openBrowser(),errors=[]
async function run(url,lake){
  const p=await browser.newPage({viewport:{width:800,height:500}})
  p.setDefaultTimeout(process.env.GALLI_GPU==='software'?240000:30000)
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  if(process.env.GALLI_GPU==='software'){await p.addInitScript(undrawn);await p.addInitScript(waitForCity)}
  await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({quality:'low',mouse:false,sound:false})))
  // Resume beside the viewing glasses on the Dharahara observation deck.
  if(!lake)await p.addInitScript(()=>sessionStorage.setItem('galli-run-place','[312.53,597.5,0,62.38,0]'))
  const stub='http://127.0.0.1:1',requests=[]
  // Intercept at the fetch boundary, before any network activity.
  await p.addInitScript(()=>{
    const real=window.fetch
    window.fetch=async (url,options)=>{
      if(!String(url).includes('/send?'))return real(url,options)
      const buf=await options.body.arrayBuffer(),n=new DataView(buf).getUint32(0,true)
      const body=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)))
      const ok=await record({url,body,bytes:buf.byteLength-4-n})
      return new Response(ok?'ok':'you',{status:ok?200:429})
    }
  })
  await p.routeWebSocket('**/room/**',ws=>ws.onMessage(data=>{
    if(typeof data==='string'&&JSON.parse(data).t==='hi')ws.send(JSON.stringify({t:'you',players:[]}))
  }))
  const arrived=Promise.withResolvers(),reply=Promise.withResolvers()
  await p.exposeFunction('record',r=>{
    requests.push(r)
    if(requests.length===1){arrived.resolve();return reply.promise}
    return true
  })
  await p.goto(url+'?feedback='+stub+'&net=ws://127.0.0.1:9876#qa')
  await p.waitForFunction(()=>!!window.__probe)
  await p.evaluate(()=>{document.getElementById('loading')?.remove();document.activeElement.blur();__probe.manualFrames(true)})
  const press=k=>p.keyboard.press(k),editor=p.locator('#feedbackText')
  async function open(){
    await press('i')
    await p.waitForSelector('#feedback[open]')
    assert.equal(await p.evaluate(()=>document.activeElement.id),'feedbackText')
    await p.waitForFunction(()=>document.querySelector('#feedbackMedia img')?.naturalWidth)
  }
  async function close(){
    await press('Escape')
    await p.waitForSelector('#feedback',{state:'hidden'})
  }
  async function check(mode){
    await open()
    await editor.fill('')
    await p.keyboard.type('writing i')
    assert.equal(await editor.inputValue(),'writing i',mode)
    await close()
    console.log('OK',mode)
  }
  if(!lake){
    await p.evaluate(()=>__probe.combatStep(2))
    await press('e');await p.evaluate(()=>__probe.combatStep(2))
    assert.ok(await p.isVisible('#towerLens'))
    await check('viewing glasses')
    assert.ok(await p.isVisible('#towerLens'))
    await press('Escape');await press('r')
  }
  await open()
  await editor.fill('')
  assert.equal(await p.locator('#feedback input:checked').inputValue(),'problem')
  assert.equal(await p.locator('#feedbackWho').isVisible(),false)
  await p.keyboard.insertText('नमस्ते')
  await editor.evaluate(el=>{
    el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}))
    el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,isComposing:true}))
    el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true}))
    el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true}))
    el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',bubbles:true,keyCode:229}))
  })
  await press('Shift+Enter');await p.keyboard.type('idea')
  const draft='नमस्ते\nidea'
  assert.equal(await editor.inputValue(),draft)
  await close();await open()
  assert.equal(await editor.inputValue(),draft)
  assert.equal(requests.length,0)
  const shot=await p.getAttribute('#feedbackMedia img','src')
  await press('Enter');await press('Enter')
  await p.waitForFunction(()=>document.getElementById('feedbackSend').ariaDisabled==='true')
  await arrived.promise
  assert.equal(requests.length,1)
  reply.resolve(false)
  await p.waitForFunction(()=>document.getElementById('feedbackSaid').textContent.includes('text and picture'))
  await close();await open()
  assert.equal(await editor.inputValue(),draft)
  assert.equal(await p.getAttribute('#feedbackMedia img','src'),shot)
  await press('Enter')
  await p.waitForSelector('#feedbackNotice:visible')
  assert.equal(await p.innerText('#feedbackNotice'),'Sent, thank you')
  assert.equal(await p.locator('#feedback[open],#feedbackThanks').count(),0)
  assert.equal(requests.length,2)
  assert.deepEqual(requests[0],requests[1])
  const {url:sent,body,bytes}=requests[0]
  assert.ok(sent.startsWith(stub+'/send?ticket=')&&bytes>0&&body.place&&Number.isFinite(body.x))
  assert.equal(body.text,draft)
  assert.equal(body.kind,'problem')
  await open()
  assert.equal(await editor.inputValue(),'')
  await close()
  console.log('OK',lake?'Pokhara':'Kathmandu','quick send, IME, draft, retry and ticket')
  await press('m');await check('map');assert.ok(await p.evaluate(()=>galliWhere().map));await press('m')
  await press('o');await check('photo');assert.ok(await p.isVisible('#photo'));await press('o')
  await press('x');await check('free flight')
  assert.ok(await p.evaluate(()=>__probe.fly().active))
  await p.focus('#flyFind');await press('i')
  assert.equal(await p.inputValue('#flyFind'),'i')
  assert.equal(await p.isVisible('#feedback'),false)
  await press('Escape');await press('Escape')
  await press('Escape');await p.waitForSelector('#guide[open]')
  await check('Pause')
  await p.click('#pauseFriends');await p.focus('#friendName');await press('i')
  assert.equal(await p.inputValue('#friendName'),'i')
  await p.focus('#friendsBack');await check('friends menu')
  await p.click('#connectRoom');await p.click('#enterRoom')
  assert.ok(await p.evaluate(()=>__probe.friends().online))
  await check('multiplayer')
  await press('Enter');await p.waitForSelector('#quickChat')
  await check('quick chat')
  await press('Escape')
  await p.evaluate(()=>{__probe.friends().show();document.getElementById('leaveRoom').click()})
  await press('Escape')
  if(!lake){
    for(const ride of ['taxi','heli']){
      await p.evaluate(kind=>{__probe.mount(kind,[-254,205],0,kind==='heli'?80:0);__probe.combatStep(2)},ride)
      await check(ride)
      assert.equal(await p.evaluate(()=>__probe.pose().ride.kind),ride)
      await press('r')
    }
    const down=await p.evaluate(()=>{
      for(const at of [[-254,205],[-248,216],[-297,229],[-260,213]]){
        __probe.goto(at,0)
        if(!__probe.opponent())continue
        for(let i=0;i<22;i++)if(__probe.combatStep(60).down)return true
      }
      return false
    })
    assert.ok(down,'knockout reached')
    await check('knocked down')
    assert.ok(await p.evaluate(()=>__probe.combat().down))
    await p.evaluate(()=>__probe.combatStep(300))
    await press('r')
    await p.evaluate(()=>{const g=__probe.games(),spot=g.spots.find(s=>s.id==='football');__probe.goto(spot.at,0);return g.open('football')})
    await check('game menu')
    assert.equal(await p.evaluate(()=>__probe.games().now.on),'card')
    await p.waitForFunction(()=>__probe.games().now.views.football.ready())
    await press('f')
    await p.waitForFunction(()=>__probe.games().now.on==='play')
    await check('playing football')
    await p.evaluate(()=>__probe.games().now.leave())
    await p.waitForFunction(()=>__probe.economy()&&__probe.inside())
    await p.evaluate(()=>{__probe.manualFrames(false);__probe.goto(__probe.economy().nearest('workshop').at,0)})
    await p.waitForFunction(()=>!document.getElementById('spend').hidden)
    await press('b');await p.waitForSelector('#bazaar[open]')
    await check('economy');await press('Escape')
    await p.evaluate(()=>{__probe.setTime(10.5,'paused',true);__probe.inside().visit('chiya')})
    await p.waitForFunction(()=>__probe.inside().inspect().phase==='in')
    await check('interior')
    await p.evaluate(()=>__probe.inside().leave())
    await p.waitForFunction(()=>!__probe.inside().active)
    await press('Escape');await p.click('#storyOpen');await p.click('#storyBook [data-go=bag]')
    await p.waitForSelector('#story[open]')
    const scene=await p.innerText('#story')
    await check('story')
    assert.equal(await p.innerText('#story'),scene)
  }
  await p.close()
}
try{
  await run(gameURL,false)
  await run(gameURL.replace(/(-kathmandu)?\.html$/,'-pokhara.html'),true)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
