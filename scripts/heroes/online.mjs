// Exercise the real split packs over Playwright interception only. No HTTP listener.
import assert from 'node:assert/strict'
import {join,dirname} from 'node:path'
import {openBrowser,undrawn} from '../headless.mjs'

const site=process.env.GALLI_SITE_DIR??join(dirname(process.env.GALLI_OUT??'dist/game.html'),'site')
const browser=await openBrowser()
try{
  for(const phone of [false,true]){
    const p=await browser.newPage({viewport:phone?{width:390,height:780}:{width:960,height:640},hasTouch:phone,isMobile:phone})
    p.setDefaultTimeout(180000)
    const seen=[],errors=[]
    p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,360))})
    p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
    if(process.env.GALLI_GPU==='software')await p.addInitScript(undrawn)
    const id=phone?'hero':'heroHood'
    await p.addInitScript(id=>localStorage.setItem('galli-settings',JSON.stringify({character:id,quality:'high'})),id)
    await p.route('**/*',r=>{
      const url=new URL(r.request().url())
      if(url.protocol==='blob:'||url.protocol==='data:')return r.continue()
      if(url.hostname!=='game.invalid')return r.abort()
      const file=url.pathname.slice(1)
      if(file==='favicon.ico')return r.fulfill({status:204})
      const hero=file.match(/^packs\/(hero(?:Hood)?(?:HD)?)\./)
      if(hero)seen.push(hero[1])
      return r.fulfill({path:join(site,file),contentType:file.endsWith('.html')?'text/html':'application/octet-stream'})
    })
    const city=phone?'index':'pokhara'
    await p.goto('https://game.invalid/'+city+'.html?welcome#qa')
    await p.waitForFunction(()=>window.__probe&&Array.from(document.querySelectorAll('#portraits img')).filter(i=>i.naturalWidth).length===2)
    console.log(city,'welcome',seen)
    assert.deepEqual(seen,[],'only photographs before Play')
    await p.locator('#play').click()
    await p.waitForFunction(()=>!document.getElementById('welcome').open)
    assert.equal(await p.evaluate(()=>__probe.character()),id)
    const coat=()=>p.evaluate(()=>__probe.scene().getObjectByName('coat')?.geometry?.index.count/3)
    console.log(city,'Play',seen,await coat(),await p.evaluate(()=>galliWhere()))
    const fine=phone?8849:16600
    try{await p.waitForFunction(count=>__probe.scene().getObjectByName('coat')?.geometry?.index.count===count*3,fine)}catch(error){
      console.error('Requested',seen,'visible coat',await coat(),await p.evaluate(()=>galliWhere()))
      throw error
    }
    assert.deepEqual(seen,phone?[id]:[id,id+'HD'])
    await p.evaluate(()=>{
      const g=__probe,{pos:[x,z],y}=g.pose()
      g.manualFrames(true)
      g.look([x,y+2,z+28],[x,y+1,z],2)
    })
    assert.equal(await coat(),phone?8849:6150)
    await p.evaluate(()=>{
      const g=__probe,{pos:[x,z],y}=g.pose()
      g.look([x,y+2,z+3],[x,y+1,z],2)
    })
    assert.equal(await coat(),fine)
    assert.deepEqual(errors,[])
    console.log(city,seen,'lobby, Play, far, near passed')
    await p.close()
  }
}finally{await browser.close()}
