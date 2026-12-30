// Exercise the real keyboard listeners with a stopped simulation. Advance
// it explicitly so recovery from a knockout cannot race a slow driver.
import assert from 'node:assert/strict'
import {gameURL,openBrowser,standIn,undrawn,waitForCity} from './headless.mjs'
const b=await openBrowser(),errors=[]
b.on('context',c=>c.setDefaultTimeout(120000))
try{
  const p=await b.newPage({viewport:{width:1280,height:720}})
  p.on('pageerror',e=>errors.push(e.message))
  if(process.env.GALLI_GPU==='software'){await p.addInitScript(undrawn);await p.addInitScript(waitForCity)}
  await p.addInitScript(standIn)
  // Load the full adult crowd used by play-fight before freezing frames.
  await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({quality:'high'})))
  await p.goto(gameURL+'#qa',{waitUntil:'commit'})
  await p.waitForFunction(()=>window.__probe&&!document.querySelector('#welcome').open&&__probe.jobs.book&&__probe.cars().length&&__probe.walkers().length)
  const frame=n=>p.evaluate(n=>__probe.combatStep(n),n)
  const press=k=>p.keyboard.press(k)
  const snapshot=()=>p.evaluate(()=>({
    ...galliWhere(),job:__probe.jobs.state()?.id,down:!!__probe.combat().down,
    speech:!!document.querySelector('#speech').textContent,
    dialogs:Array.from(document.querySelectorAll('dialog[open]'),e=>e.id),
    horn:!document.querySelector('#horn').hidden,lock:!!document.pointerLockElement,radio:document.querySelector('#radioBtn').ariaLabel,
    keys:Array.from(document.querySelectorAll('#stage button'),e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})?e.id:'').filter(Boolean)
  }))
  const check=(ok,msg)=>{if(!ok)errors.push(msg)}
  await p.evaluate(()=>__probe.manualFrames(true))
  const motion=['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift','z','Space','j','k','l','q','y']
  const commands=['c','e','f','g','h','m','n','o','p','r','t','v','x','Enter','Escape','=','-']
  for(const state of ['foot','cycle','taxi','first','heli','plane','job','speech','map','fight','down']){
    await press('r')
    await p.evaluate(state=>{
      if(['cycle','taxi','plane','heli'].includes(state))__probe.mount(state,[-254,205],0,['heli','plane'].includes(state)?80:0)
      if(state==='fight'||state==='down')__probe.goto([-254,205],0)
      if(state==='speech')__probe.jobs.begin(__probe.jobs.list().find(m=>m.chapter===1).id)
    },state)
    await frame(2)
    if(state==='fight'||state==='down'){
      const opponent=await p.evaluate(()=>{
        for(const at of [[-254,205],[-248,216],[-297,229],[-260,213]]){
          __probe.goto(at,0)
          if(__probe.opponent())return true
        }
        return false
      })
      check(opponent,'missing opponent')
      if(state==='down')for(let i=0;i<22;i++)if((await frame(60)).down)break
    }
    if(state==='first')for(let i=0;i<4&&(await snapshot()).view!==3;i++)await press('c')
    if(state==='job'){await p.evaluate(()=>__probe.jobs.begin(__probe.jobs.list().find(m=>m.intro===1).id));await frame(2)}
    if(state==='map'){await press('m');await frame(2)}
    const start=await snapshot()
    console.log(state,JSON.stringify(start))
    if(state==='speech')check(start.speech,'no mission dialogue')
    if(state==='down'||state==='map'){
      check(start[state],state+' unavailable')
      for(const key of [...motion,...commands]){
        if(state==='map'&&['c','m','o','Escape'].includes(key))continue
        await press(key)
      }
      const end=await snapshot()
      check(end[state]&&!end.dialogs.length&&end.lock===start.lock&&end.view===start.view&&end.ride===start.ride&&end.pos.join()===start.pos.join(),state+' leaked an input')
      if(state==='down'){
        check(!(await frame(300)).down,'did not wake')
        await press('Escape')
        const awake=await snapshot()
        check(!awake.lock&&awake.dialogs.join()==='guide','mouse trapped on recovery')
      }
      else await press('m')
      continue
    }
    check(!start.down&&!start.map&&!start.dialogs.length,state+' blocked')
    if(start.ride)check(start.horn===!['heli','plane'].includes(state),state+' horn')
    if(state==='job')check(start.job,'no job')
    // Exercise button handlers independently of their keyboard shortcuts.
    await p.evaluate(state=>{
      const button=id=>document.getElementById(id)
      const expect=(condition,id)=>{if(!condition)throw Error(state+' '+id+' inert or doubled')}
      for(const id of ['mute','meter']){
        const b=button(id),old=b.ariaPressed
        b.click();expect(b.ariaPressed!==old,id)
        b.click();expect(b.ariaPressed===old,id)
      }
      const view=galliWhere().view
      for(let i=1;i<=4;i++){
        button('camera').click()
        expect(galliWhere().view===(view+i)%4,'camera')
      }
      const osm=document.querySelector('a[href="https://www.openstreetmap.org/copyright"]')
      expect(osm&&!osm.getClientRects().length&&!button('credits').getClientRects().length,'no playing credit')
      button('info').click();expect(button('guide').open,'info')
      button('settingsBtn').click();expect(button('options').open,'settings')
      button('credits').click();expect(button('sources').open&&osm.getClientRects().length,'credits')
      button('sources').close()
      button('dismiss').click();expect(!button('guide').open,'dismiss')
      button('minibtn').click();expect(galliWhere().map,'minibtn')
      button('mapBtn').click();expect(!galliWhere().map,'mapBtn')
      if(state==='taxi'){
        const b=button('radioBtn'),old=b.ariaLabel
        b.click();expect(old!==b.ariaLabel,'radio')
      }
    },state)
    for(const k of ['h','g','n','n','p','p','v','v','c'])await press(k)
    const changed=await snapshot()
    check(changed.view===(start.view+1)%4,state+' camera')
    check((changed.radio!==start.radio)===(state==='taxi'),state+' radio')
    await press('m');await frame(2)
    const map=await snapshot()
    check(map.map&&!map.lock,state+' trapped cursor')
    await press('m')
    await press('o');check((await snapshot()).dialogs.join()==='photo',state+' photo');await press('o')
    await press('Escape');check((await snapshot()).dialogs.join()==='guide',state+' pause')
    await p.evaluate(()=>{
      document.querySelector('#options').open=true
      document.querySelector('#graphics').open=true
      for(const input of document.querySelectorAll('#guide input')){
        if(input.type==='checkbox'){input.click();input.click()}
        if(input.type==='range'){
          const old=input.value
          input.stepDown();if(input.value===old)input.stepUp()
          if(input.value===old)throw Error(input.id+' inert')
          input.dispatchEvent(new Event('input',{bubbles:true}))
          input.value=old;input.dispatchEvent(new Event('input',{bubbles:true}))
          input.dispatchEvent(new Event('change',{bubbles:true}))
        }
      }
      document.querySelector('#dismiss').click()
    })
    for(const key of [...motion,'Enter','=','-','t','f','e'])await press(key)
    if(['heli','plane'].includes(state))check((await snapshot()).ride===state,state+' air exit')
    await press('x');await press('x')
    if(['heli','plane'].includes(state)){
      check(await p.evaluate(()=>document.querySelector('#stage').classList.contains('flying')),state+' lost climb and descend')
      await press('x');await press('f')
      check(!(await snapshot()).ride,state+' Walk here kept the aircraft')
    }
    check(!(await snapshot()).dialogs.length,state+' modal leaked')
  }
  assert.deepEqual(errors,[])
}finally{await b.close()}
