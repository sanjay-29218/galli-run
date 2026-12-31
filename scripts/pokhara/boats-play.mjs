// Run on a built Pokhara page with #qa. Only the walk to the rack/jetty
// is skipped. Drive with keys and actual touchscreen presses and drags.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from '../headless.mjs'
import {hires} from '../../src/pokhara/boats/rules.js'

const out=process.env.BOAT_SHOTS
if(out)mkdirSync(out,{recursive:true})
const browser=await openBrowser(),errors=[]
try{
  for(const touch of [true,false]){
    const p=await browser.newPage({hasTouch:touch,isMobile:touch,deviceScaleFactor:1,viewport:touch?{width:320,height:568}:{width:1120,height:700}})
    p.setDefaultTimeout(45000)
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    await p.addInitScript(t=>localStorage.setItem('galli-settings',JSON.stringify({quality:'auto',character:t?'heroHood':'hero'})),touch)
    await p.goto(gameURL+'#qa')
    await p.waitForFunction(()=>window.__probe?.economy?.())
    await p.evaluate(async()=>{document.querySelector('#loading')?.remove();await document.fonts.ready;__probe.setTime(10,'paused',true)})
    const cdp=await p.context().newCDPSession(p)
    const finger=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
    const next=n=>p.evaluate(n=>new Promise(resolve=>{
      function frame(){if(--n>0)requestAnimationFrame(frame);else resolve()}
      requestAnimationFrame(frame)
    }),n)
    for(const [width,height] of touch?[[320,568],[390,844],[568,320],[844,390]]:[[1120,700]]){
      await p.setViewportSize({width,height})
      for(const {kind,point,label,heading} of hires){
        const name=kind+'-'+width+'x'+height
        const check=async(state,labels)=>{
          await next(4)
          const info=await p.evaluate(()=>{
            const get=selector=>document.querySelector(selector)
            const rect=e=>e?.getClientRects().length?e.getBoundingClientRect():null
            const stick=rect(get('#stick')),taxi=rect(get('#work button[data-key="KeyU"]'))
            const issues=[],buttons=[]
            for(const {name,rect:[x,y,right,bottom]} of __probe.atlas().signs.drawn){
              if(taxi&&x<taxi.right&&y<taxi.bottom&&right>taxi.x&&bottom>taxi.y)issues.push([name,'sign under taxi'])
              if(stick&&Math.hypot(Math.max(0,x-stick.x,stick.x-right),Math.max(0,y-stick.y,stick.y-bottom))<62)
                issues.push([name,'sign under stick'])
            }
            for(const e of document.querySelectorAll('#excursions button,#excursions div')){
              const b=rect(e)
              if(!b)continue
              const {x,y,width:w,height:h,right,bottom}=b,text=e.innerText.trim()
              if(x<0||y<0||right>innerWidth||bottom>innerHeight)issues.push([text,'outside',x,y,w,h])
              if(stick&&Math.hypot(Math.max(0,x-stick.x,stick.x-right),Math.max(0,y-stick.y,stick.y-bottom))<62)
                issues.push([text,'stick',x,y,w,h,stick.x,stick.y])
              if(taxi&&x<taxi.right&&y<taxi.bottom&&right>taxi.x&&bottom>taxi.y)issues.push([text,'taxi'])
              if(e.tagName!=='BUTTON')continue
              if(h<44||w<44)issues.push([text,'too small'])
              for(const i of [.12,.5,.88])for(const j of [.17,.5,.83]){
                if(document.elementFromPoint(x+i*w,y+j*h)?.closest('button')!==e)issues.push([text,'covered'])
              }
              buttons.push({text,x:x+w/2,y:y+h/2})
            }
            const q=__probe,r=q.trip()
            return {issues,buttons,stick:stick&&{x:stick.x,y:stick.y},taxi:!!taxi,kind:r?.kind,
              clear:q.clearAt(...q.pose().pos,.31),wet:!!q.pose().water,v:r?.v,level:galliWhere().level}
          })
          if(out)await p.screenshot({path:out+'/'+name+'-'+state+'.jpg',quality:90})
          assert.deepEqual(info.issues,[],name+' '+state+' '+JSON.stringify(info.issues))
          assert.equal(!!info.stick,touch)
          assert.deepEqual(info.buttons.map(b=>b.text.replace(/^E\s*/,'')),labels,name+' '+state)
          if(info.kind){assert.equal(info.kind,kind);assert.ok(!info.taxi)}
          else assert.ok(info.clear&&!info.wet,name+' player not on clear dry ground')
          return info
        }
        const use=async ui=>{
          if(!touch)return p.keyboard.press('KeyE')
          // The nearby job offer can disappear as we step onto a jetty.
          // Wait for the plate to settle before taking the tap coordinates.
          return p.locator('#excursions button').filter({hasText:ui.buttons[0].text}).tap({timeout:5000})
        }
        const at=kind==='kayak'?[-1291.7,199.25]:point
        await p.evaluate(([at,h])=>__probe.goto(at,h),[at,heading])
        await p.waitForFunction(label=>document.querySelector('#excursions button')?.innerText.includes(label),label)
        const ready=await check('ready',[label])
        await use(ready)
        await p.waitForFunction(()=>__probe.trip()?.mount,null,{timeout:5000})
        const aboard=await check('aboard',touch?['Step ashore','Brake']:['Step ashore'])
        if(touch){
          const {x,y}=aboard.stick
          await finger('touchStart',{x,y})
          await finger('touchMove',{x:x+32,y:y-56})
        }else{
          await p.keyboard.down('KeyW')
          await p.keyboard.down('KeyD')
        }
        await p.waitForFunction(h=>{const r=__probe.trip();return r.v>.35&&r.heading-h>.035},heading,{timeout:6000})
        if(touch){
          await finger('touchEnd')
          const {x,y}=aboard.buttons[1]
          await finger('touchStart',{x,y})
        }else{
          await p.keyboard.up('KeyD')
          await p.keyboard.up('KeyW')
          await p.keyboard.down('Space')
        }
        await p.waitForFunction(()=>Math.abs(__probe.trip().v)<.15,null,{timeout:6000})
        if(touch)await finger('touchEnd')
        else await p.keyboard.up('Space')
        const stopped=await check('stopped',touch?['Step ashore','Brake']:['Step ashore'])
        await use(stopped)
        await p.waitForFunction(()=>!__probe.trip(),null,{timeout:4000})
        await next(5)
        assert.ok(await p.evaluate(()=>!__probe.pose().water&&__probe.clearAt(...__probe.pose().pos,.31)),name+' landed')
        // Rehire from the landing itself. Beyond the boarding radius the
        // distance readout replaces the dock name and there is no exit.
        const again=await check('returned',[label])
        await use(again)
        await p.waitForFunction(()=>__probe.trip()?.mount,null,{timeout:5000})
        if(touch){
          const {x,y}=again.stick
          await finger('touchStart',{x,y})
          await finger('touchMove',{x,y:y-65})
        }else await p.keyboard.down('KeyW')
        await p.waitForFunction(()=>__probe.trip().departed&&document.querySelector('#excursions button').hidden,null,{timeout:15000})
        if(touch)await finger('touchEnd')
        else await p.keyboard.up('KeyW')
        await check('lake',touch?['Brake']:[])
        console.log(name,ready.level,'board, steer, brake, step ashore, rehire, launch')
      }
    }
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
