// Exercise the real inline build, its shared renderer, both menus and a touch viewport.
import {openBrowser,gameURL,deferStreet} from './headless.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {decodeStyle,defaults,encodeStyle} from '../src/characters/profile.js'
const b=await openBrowser(),out=process.argv[2]??'checks/heroes',errors=[]
mkdirSync(out,{recursive:true})
try{
  const p=await b.newPage({viewport:{width:1120,height:740},hasTouch:true})
  p.setDefaultTimeout(180000)
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){console.log(m.text().slice(0,600));errors.push(m.text())}})
  if(process.env.GALLI_GPU==='software')await p.addInitScript(deferStreet)
  await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({character:'heroHood',quality:'high'})))
  await p.goto(gameURL+'?welcome#qa',{waitUntil:'commit'})
  const click=k=>p.locator('#'+k).click()
  const open=()=>p.waitForFunction(()=>document.getElementById('characterPanel')?.open)
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('galli-settings')))
  const signature=()=>p.evaluate(()=>{
    const c=document.getElementById('turntable'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let n=0
    for(let i=0;i<d.length;i+=124)n+=d[i]
    return n
  })
  const changed=async before=>{
    for(let i=0;i<100;i++){
      const sig=await signature()
      if(sig&&sig!==before)return sig
      await p.waitForTimeout(120)
    }
    throw Error('Preview did not change')
  }
  const shot=async name=>{
    const fits=await p.evaluate(()=>{
      const d=document.getElementById('characterPanel'),f=document.querySelector('.wardrobe')
      return d.clientWidth>=d.scrollWidth-1&&f.clientWidth>=f.scrollWidth-1&&d.clientHeight>=d.scrollHeight-1
    })

    await p.screenshot({path:out+'/'+name+'.jpg',quality:92})
    assert.ok(fits,name+' fits')
  }
  await p.waitForFunction(()=>window.__probe&&document.querySelector('#welcome #customise')?.offsetHeight)
  await p.evaluate(()=>__probe.manualFrames(true))
  console.log('welcome')
  assert.deepEqual(await p.locator('#portraits button').evaluateAll(bs=>bs.map(b=>b.dataset.hero)),['hero','heroHood'])
  assert.equal(await p.evaluate(()=>__probe.character()),'heroHood')
  await click('customise');await open()
  const full=await changed(0)
  assert.equal(await p.locator('#styleFields select').count(),0)
  assert.equal(await p.locator('#styleFields fieldset').count(),16)
  assert.equal(await p.locator('#styleTabs [role=tab]').count(),4)
  assert.equal(await p.locator('#styleFields .swatch').count(),25)
  assert.equal(await p.locator('#styleFields [name=hair] i').count(),4)
  await click('zoomFace')
  await p.waitForSelector('#turntable[data-framing=face]')
  const close=await changed(full)
  await shot('desktop')
  await p.locator('#turntable').press('ArrowRight')
  const turned=await changed(close)
  const box=await p.locator('#turntable').boundingBox()
  await p.mouse.move(box.x+80,box.y+100);await p.mouse.down();await p.mouse.move(box.x+200,box.y+100);await p.mouse.up()
  await changed(turned)
  await click('surprise');await click('styleReset')
  await p.locator('#tabClothes').press('ArrowLeft')
  assert.equal(await p.locator('#tabHair').getAttribute('aria-selected'),'true')
  await p.locator('button[name=hair][value="2"]').press('Enter')
  await p.waitForFunction(()=>getComputedStyle(document.querySelector('#styleFields i')).backgroundImage!=='none')
  await p.waitForFunction(code=>Number(document.getElementById('turntable').dataset.style)===code,
    encodeStyle({...defaults('heroHood'),hair:2}))
  await shot('hair')
  await click('styleSave')
  const s=await saved()
  assert.equal(decodeStyle(s.avatars.heroHood).hair,2)
  console.log('saved')
  await p.locator('[data-hero="hero"]').click()
  await p.waitForFunction(()=>__probe.character()==='hero')
  await p.setViewportSize({width:390,height:780})
  await p.locator('#customise').tap();await open();await changed(0)
  await shot('phone')
  await p.locator('#tabFace').tap()
  await p.locator('button[name=skin][value="3"]').tap()
  await p.locator('#tabExtras').tap()
  await p.locator('button[name=glasses][value="1"]').tap()
  await p.setViewportSize({width:844,height:390})
  await p.locator('#zoomFace').tap();await p.waitForSelector('#turntable[data-framing=face]')
  await shot('sideways')
  await click('surprise');await p.keyboard.press('Escape')
  await p.waitForFunction(()=>!document.getElementById('characterPanel').open)
  assert.deepEqual((await saved()).avatars,s.avatars)
  await p.evaluate(()=>__probe.manualFrames(false))
  await click('play')
  await p.waitForFunction(()=>!document.getElementById('welcome').open)
  await p.keyboard.press('Escape')
  await p.locator('#guide #customise').click();await open();await changed(0)
  await click('styleCancel')
  assert.equal(await p.locator('#guide').evaluate(d=>d.open),true)
  const layoutErrors=[]
  for(const [width,height] of [[1280,720],[390,844],[844,390],[320,568]]){
    await p.setViewportSize({width,height})
    await p.locator('#guide').evaluate(d=>d.scrollTop=0)
    const row=p.locator('#guide #chooser')
    if(width!==1280)await row.scrollIntoViewIfNeeded()
    if(width===1280)await p.screenshot({path:out+'/pause.jpg',quality:90})
    const missed=await row.evaluate(r=>{
      const g=r.closest('dialog').getBoundingClientRect()
      return Array.from(r.querySelectorAll('button')).flatMap(b=>{
        const a=b.getBoundingClientRect()
        return a.width>=44&&a.height>=44&&a.left>=g.left&&a.right<=g.right&&a.top>=g.top&&a.bottom<=g.bottom?[]:
          [{button:b.dataset.hero||b.id,rect:a.toJSON(),guide:g.toJSON()}]
      })
    })
    if(missed.length)layoutErrors.push({width,missed})
    await click('controlsBtn')
    if(!await p.evaluate(()=>document.querySelector('#controls tbody tr').getBoundingClientRect().bottom<
      document.querySelector('#guide').getBoundingClientRect().bottom))layoutErrors.push({width,missed:'first controls row'})
    await click('controlsBtn')
  }
  assert.deepEqual(layoutErrors,[])
  assert.deepEqual(errors,[])
  console.log('Two portraits, migration, turn and zoom, save, cancel, desktop and phone, pause passed')
}finally{await b.close()}
