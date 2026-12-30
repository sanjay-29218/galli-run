// GALLI_OUT=... node scripts/newcomer-check.mjs laptop [picture directory]
// Run laptop, phone and retina separately. Laptop includes the rides on a
// second visit. Use rides alone to test an immediate Play on a fresh visit.
import {openBrowser,gameURL,standIn,deferStreet,holdStills} from './headless.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const device=process.argv[2]??'laptop',phone=device==='phone',retina=device==='retina'
const sizes=phone?[[390,844],[844,390]]:retina?[[2560,1440]]:[[1280,720],[1512,860]]
const out=process.argv[3],errors=new Set()
if(out)mkdirSync(out,{recursive:true})
const b=await openBrowser()
b.on('context',c=>c.setDefaultTimeout(120000))
async function play(){
  const p=await b.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]},hasTouch:phone,isMobile:phone,deviceScaleFactor:retina?2:1})
  p.on('pageerror',e=>errors.add(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.add(m.text().slice(0,200))})
  if(!phone)await p.addInitScript(standIn)
  if(process.env.GALLI_GPU==='software'){
    await p.addInitScript(deferStreet)
    holdStills(p)
  }
  const key=k=>p.keyboard.press(k),el=s=>p.locator(s),visible=s=>el(s).isVisible()
  const check=(ok,msg)=>{if(!ok){errors.add(msg);console.log(msg)}}
  const click=async s=>{const l=el(s);await l[phone?'tap':'click']({timeout:8000})}
  const shot=async name=>{if(out)await p.screenshot({path:out+'/'+device+'-'+p.viewportSize().width+'-'+name+'.jpg',quality:72,scale:'css'})}
  async function inspect(name,scope){
   const issues=await p.evaluate(scope=>{
     const errors=[],boxes=[],id=e=>e.id||e.getAttribute('aria-label')||e.textContent.trim().slice(0,28)
     const root=document.querySelector(scope)
     if(!root)return ['missing '+scope]
     if(root.matches('dialog')&&!root.contains(document.activeElement))errors.push('focus outside '+scope)
     if((root.matches('dialog')||scope==='#atlasUI')&&document.pointerLockElement)errors.push('cursor locked')
     for(const e of root.querySelectorAll('button,summary,input,select')){
       if(!e.checkVisibility({visibilityProperty:true,opacityProperty:true}))continue
       const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
       if(!r.width||!r.height)continue
       // Controls outside a scrolling list can be brought into view.
       let clipped=false
       for(let a=e.parentElement;a;a=a.parentElement){
         const c=getComputedStyle(a),q=a.getBoundingClientRect()
         if(/auto|scroll/.test(c.overflowY)&&(y<q.top||y>q.bottom)||/auto|scroll/.test(c.overflowX)&&(x<q.left||x>q.right))clipped=true
       }
       if(clipped)continue
       if(!e.closest('#placeRows,#placeNear,#startPick,#placeGroups')&&(r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5))errors.push(id(e)+' off screen')
       // Check real text, not decorative pseudo-elements or an enlarged hit area.
       if(e.matches('button,summary')&&e.textContent.trim()&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)){
         const range=document.createRange(),nodes=document.createTreeWalker(e,NodeFilter.SHOW_TEXT)
         while(nodes.nextNode()){
           if(!nodes.currentNode.textContent.trim())continue
           range.selectNodeContents(nodes.currentNode)
           const t=range.getBoundingClientRect()
           if(t.width&&(t.left<r.left-2||t.right>r.right+2||t.bottom>r.bottom+3||t.top<r.top-3)){errors.push(id(e)+' clipped');break}
         }
       }
       for(const [o,q] of boxes)if(Math.min(q.right,r.right)-Math.max(q.left,r.left)>3&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>3)errors.push(id(e)+' covers '+id(o))
       boxes.push([e,r])
     }
     return errors
   },scope)
   for(const issue of issues)check(false,p.viewportSize().width+' '+name+' '+issue)
  }

  async function rides(){
   await p.waitForFunction(()=>document.querySelector('#welcome')?.open)
   await p.evaluate(()=>document.querySelector('#play').click())
   await p.waitForFunction(()=>window.__probe&&!document.querySelector('#welcome').open)
   await p.waitForFunction(()=>__probe.cars().length>0)
   for(const [kind,at] of [['heli',[-183,256]],['plane',[4933,555]]]){
     await p.evaluate(pos=>__probe.goto(pos,.3),at)
     await p.waitForTimeout(1200)
     console.log('boarding',kind,await p.evaluate(()=>[galliWhere(),__probe.pose().beside,document.querySelector('dialog[open]')?.id]))
     await shot(kind+'-board')
     if(await visible('#guide'))await click('#dismiss')
     if(await p.evaluate(()=>!document.getElementById('atlasUI').hidden))await click('#mapBtn')
     if(kind==='plane'&&await p.evaluate(()=>__probe.pose().beside!=='plane'))await p.evaluate(()=>__probe.goto([4936,555],0))
     await p.waitForFunction(k=>__probe.pose().beside===k,kind,{timeout:6000})
     await key('e')
     check(await p.evaluate(k=>__probe.pose().ride?.kind===k,kind),kind+' boarding')
     await p.waitForTimeout(200)
     check(!await visible('#horn'),'aircraft has a dead horn button')
     if(kind==='plane'){
       await p.keyboard.down('w')
       await p.waitForFunction(()=>__probe.pose().speed>7,null,{timeout:12000})
       await key('e')
       assert.equal(await p.evaluate(()=>__probe.pose().ride?.kind),kind,'moving plane exit')
     }
     await p.keyboard.down('Space')
     await p.waitForFunction(()=>__probe.pose().ride?.agl>5,null,{timeout:25000})
     await p.keyboard.up('Space');await p.keyboard.up('w')
     await key('e')
     await p.evaluate(()=>{
       for(const code of ['KeyM','KeyR','Escape'])window.dispatchEvent(new KeyboardEvent('keydown',{code,key:code==='Escape'?code:code.at(-1).toLowerCase()}))
     })
     await p.waitForTimeout(300)
     check(!await visible('#guide'),'quick map close paused flight')
     check(await p.evaluate(k=>__probe.pose().ride?.kind===k,kind),kind+' lost in air or map')
     await shot(kind);console.log(kind,await p.evaluate(()=>galliWhere()))
     await p.keyboard.down('Shift');await p.waitForTimeout(3500);await p.keyboard.up('Shift');await key('r')
   }
   for(const [name,at] of [['road',[2486.58,5782.44]],['tight-roof',[429.09,-2817.52]],['roof',[438,-2827]],['water',[5497.54,-619.48]]]){
     await p.evaluate(pos=>{
       __probe.goto(pos,0);__probe.mount('heli',pos,0,80)
       for(let i=0;i<70;i++){
         __probe.step(10,null,{climb:-1})
         if(__probe.pose().ride.ditched)break
       }
     },at)
     await p.waitForTimeout(name==='water'?300:900);await shot(name)
     const r=await p.evaluate(()=>__probe.pose().ride)
     console.log(name,r?.landed,r?.y)
     // The stair room blocks the original approach. Land and walk out on
     // the clear terrace just to its north-east, above the same street.
     if(name==='tight-roof')check(!r.landed&&r.agl>2,'rotor through the rooftop room')
     if(name==='roof'){
       check(r.landed&&r.y>10,'rooftop landing')
       await key('e')
       await p.waitForFunction(()=>{const s=__probe.pose();return !s.ride&&s.y>10&&s.beside==='heli'},null,{timeout:5000})
       await shot('roof-exit');await key('e')
       check(await p.evaluate(()=>__probe.pose().ride?.kind==='heli'),'roof reboard')
     }
     if(name==='water'){
       check(r?.ditched&&!r.landed,'water did not trigger a splash')
       await p.waitForFunction(()=>!__probe.pose().ride,null,{timeout:7000})
       check(await p.evaluate(([x,z])=>{const s=__probe.pose();return __probe.clearAt(...s.pos,.1)&&Math.hypot(x-s.pos[0],z-s.pos[1])>1},at),'still in water')
       await shot('bank')
     }
     await key('r')
   }
   await p.evaluate(()=>{__probe.goto([-2707,1423],0);__probe.mount('taxi',[-2712,1423],0);__probe.light(true,.7)})
   await p.keyboard.down('w')
   await p.waitForTimeout(400)
   const station=await el('#radioBtn').getAttribute('aria-label')
   await key('g')
   check(station!==await el('#radioBtn').getAttribute('aria-label'),'radio inert')
   for(const k of ['h','g','c','g','c','g','c','g','c'])await key(k)
   await p.waitForTimeout(3000);await shot('taxi')
   console.log('taxi',await p.evaluate(()=>galliWhere()))
   await key('Escape');await p.keyboard.up('w')
   await click('#options>summary')
   await el('#quality').selectOption('medium');await el('#quality').selectOption('auto')
   await click('#dismiss')
   await p.waitForTimeout(1400)
   if(!await p.evaluate(()=>!!document.pointerLockElement))await key('v')
   await p.waitForTimeout(250)
   await p.evaluate(()=>pressEscape());await el('#guide').waitFor({timeout:5000});await click('#dismiss')
   await key('x');await key('n');await key('b');await key('u');await key('x')
   check(!await visible('#fly'),'test flight stuck')
  }

  await p.goto(gameURL+'?welcome#qa',{waitUntil:'commit'})
  if(device==='rides')return rides()
  await p.waitForFunction(()=>window.__probe)
  await p.evaluate(()=>document.fonts.ready)
  console.log(device,await p.evaluate(()=>[galliWhere(),localStorage.getItem('galli-quality'),document.querySelector('#deviceNote').textContent]))
  await inspect('lobby','#welcome');await shot('lobby')
  const initial=await p.evaluate(()=>galliWhere().level)
  await click('#play')
  await el('#welcome').waitFor({state:'hidden',timeout:15000})
  await p.waitForTimeout(1200)
  console.log('street',await p.evaluate(()=>galliWhere()))
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.waitForTimeout(300)
   await shot('street')
   if(!phone){await key('v');await p.waitForTimeout(150);if(await p.evaluate(()=>!!document.pointerLockElement))await key('v')}
   if(phone&&await p.evaluate(()=>!!document.pointerLockElement)){
     check(false,'touch captured mouse');await key('v')
   }
   await inspect('street','#stage')
   await click('#skyMenu');await click('[data-weather=rain]');await click('[data-weather=sun]')
   await click('#tihar');await click('#tihar');await key('Escape')
   check(!await visible('#skyControls'),'weather trapped')
   if(phone)await click('#gestureBtn')
   else{await p.keyboard.down('y');await p.waitForTimeout(450);await p.keyboard.up('y')}
   await el('#gestures').waitFor({timeout:5000});await inspect('gestures','#gestures');await key('ArrowRight');await key('Escape')
   await click('#minibtn')
   await el('#mapFilters button').first().waitFor({timeout:10000})
   await inspect('map','#atlasUI')
   for(const f of await el('#mapFilters button').all()){
     const before=await f.getAttribute('aria-pressed')
     await f.click();check(before!==await f.getAttribute('aria-pressed'),'filter inert');await f.click()
   }
   for(const id of ['jobsBtn','placesBtn','valley','me','zoomIn','zoomOut'])await click('#'+id)
   if(!await visible('#mapSearch'))await click('#placesBtn')
   await click('#mapSearch')
   await p.keyboard.type('Patanx');await key('Backspace')
   check(await el('#mapSearch').inputValue()==='Patan','Backspace blocked')
   await key('ArrowLeft');check(await el('#mapSearch').evaluate(e=>e.selectionStart===4),'caret blocked')
   await key('Escape')
   check(!await visible('#atlasUI')&&!await visible('#guide'),'Escape in search must return to the street')
   check(await el('#mapSearch').inputValue()==='','Escape did not clear the search')
   await click('#minibtn')
   if(!await visible('#mapSearch'))await click('#placesBtn')
   await el('#mapSearch').fill('Patan');await key('Enter')
   await inspect('card','#atlasUI');await shot('card')
   check(!await visible('#placeList'),'results still reachable behind place card')
   await click('#mark')
   await p.waitForTimeout(400)
   await inspect('route','#atlasUI');await shot('route')
   if(await visible('#unmark')){await click('#unmark');await p.waitForTimeout(350);check(!await visible('#unmark'),'clear inert')}
   else check(false,width+' cannot clear pin')
   for(const k of ['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','=','-','Escape'])await key(k)
   check(!await p.evaluate(()=>!document.getElementById('atlasUI').hidden),'Escape did not return to street')
   await key('m');await key('c')
   check(!await p.evaluate(()=>!document.getElementById('atlasUI').hidden),'C did not return to street')
   await key('m');await click('#mapBtn')
   await key('m');await key('m')
   check(!await p.evaluate(()=>!document.getElementById('atlasUI').hidden),'M did not return to street')
   if(phone)await click('#info')
   else await key('Escape')
   await el('#guide').waitFor({timeout:7000})
   await inspect('pause','#guide')
   if(await visible('#jobsOpen')){
     await click('#jobsOpen');await inspect('garage','#jobBook')
     await key('o')
     check(!await visible('#photo')&&await visible('#jobBook'),'photo opened on top of garage')
     await click('#jobBook header button')
   }
   await click('#controlsBtn');check(await visible('#controls'),'controls inert')
   check(await p.evaluate(()=>document.querySelector('#controls tbody tr').getBoundingClientRect().bottom<document.querySelector('#guide').getBoundingClientRect().bottom),width+' controls below fold')
   if(height<510)await inspect('controls','#guide')
   await shot('controls');await click('#controlsBtn')
   if(await visible('#pauseFriends')){await click('#pauseFriends');await el('#friends').waitFor();await inspect('friends','#friends');await click('#friendsBack')}
   if(!await visible('#quality'))await click('#options>summary')
   if(!await visible('#plainGraphics'))await click('#graphics>summary')
   await el('#quality').scrollIntoViewIfNeeded()
   await inspect('graphics','#guide');await shot('settings')
   if(width===sizes[0][0]){
     await click('#turnMap')
     check(await p.evaluate(()=>JSON.parse(localStorage.getItem('galli-settings'))?.turnMap===false),'mini map rotation not saved')
     await click('#turnMap')
     for(const slider of await el('#graphics .looks input').all()){
       await slider.focus();const old=await slider.inputValue();await key('ArrowRight')
       check(old!==await slider.inputValue(),'dial inert')
     }
     await click('#plainGraphics')
     if(device==='laptop'){
       for(const part of await el('#graphics .parts select').all()){
         await part.selectOption({index:1})
         check(await part.inputValue()!=='','graphics part inert')
       }
       await click('#plainGraphics')
       check(await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('galli-graphics')).parts).length===0),'graphics reset failed')
       for(const name of ['low','medium','high','ultra','auto']){
         await el('#quality').selectOption(name)
         const expected=name==='auto'?initial:name
         await p.waitForFunction(n=>galliWhere().level===n,expected,{timeout:name==='auto'?4000:20000}).catch(()=>check(false,'level failed '+name))
         console.log(name,await el('#strainText').textContent())
         if(name==='ultra'){
           await el('#quality').evaluate(e=>e.scrollIntoView({block:'start'}))
           await shot('warning')
         }
         check(await el('#mini').evaluate(c=>c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data[3]!==0),'blank paused minimap')
       }
       check(await p.evaluate(n=>JSON.parse(localStorage.getItem('galli-quality')).level===n,initial),'Auto saved manual choice')
     }
   }
   await click('#dismiss')
   await key('o');if(!await visible('#fov'))await click('#editPhoto');await inspect('photo','#photo');await shot('photo')
   for(const f of await el('[data-look]').all())await f.click()
   await click('#panPhoto');await key('ArrowLeft');await key('=');await click('#resetPhoto');await click('#exitPhoto')
   check(!await visible('#photo'),'photo trapped')
   for(const k of ['c','n','p','p','n','c','w','a','s','d','Shift','Space'])await key(k)
   if(phone){
     for(let j=0;j<4&&await p.evaluate(()=>galliWhere().view!==3);j++)await click('#camera')
     check(await p.evaluate(()=>galliWhere().view===3),'touch camera inert')
     await p.evaluate(()=>__probe.goto([-182,256],0))
     await el('#ride').waitFor({timeout:6000})
     await click('#ride')
     await p.waitForFunction(()=>__probe.pose().ride?.kind==='heli',null,{timeout:5000})
     await p.waitForTimeout(500)
     const clear=await p.evaluate(()=>{
       const hint=document.querySelector('#toast').getBoundingClientRect()
       const instrument=innerWidth>innerHeight?52*Math.min(innerHeight/390,innerWidth/810):Math.min(266,innerHeight*.325)
       return hint.height>0&&hint.bottom<innerHeight-instrument-25
     })
     check(clear,width+' hint covers cockpit')
     await shot('instruments')
     await click('#resetBtn');await click('#camera')
   }
   await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  }
  if(device==='laptop'){
   await key('Escape');await click('#options>summary');await click('#turnMap')
   await p.reload({waitUntil:'commit'});await p.waitForFunction(()=>window.__probe)
   check(!await el('#turnMap').isChecked(),'minimap preference lost on reload')
   check(await el('#quality').inputValue()==='auto','automatic lost on reload')
   check(await p.evaluate(()=>!document.pointerLockElement),'reload trapped mouse')
   await rides()
  }
}

try{await play()}finally{await b.close();console.log([...errors])}
assert.equal(errors.size,0)
