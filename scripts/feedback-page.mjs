// "Send feedback" in the real page, on a computer and on a phone, against the local Worker.
//   GALLI_OUT=checks/feedback/game.html node scripts/feedback-page.mjs [folder for the pictures]
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??=process.platform==='darwin'?'metal':'software'
const software=process.env.GALLI_GPU==='software'
process.env.GALLI_LIMIT??=software?'1500':'110'
const {feedbackServer,password}=await import('./feedback-server.mjs')
const {openBrowser,gameURL,undrawn,waitForCity}=await import('./headless.mjs')
const out=process.argv[2]??'checks/feedback'
mkdirSync(out,{recursive:true})
const [server,browser]=await Promise.all([feedbackServer(),openBrowser()])
const errors=[],start=performance.now(),done=words=>console.log(words,((performance.now()-start)/1000).toFixed(0)+' s')
async function open(options,welcome=''){
  const p=await browser.newPage(options)
  // Skip intermediate loading frames on CPU renderers. Draw the actual city for the screenshots.
  p.setDefaultTimeout(software?240000:25000)
  if(software){await p.addInitScript(undrawn);await p.addInitScript(waitForCity)}
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({quality:'low',mouse:false,sound:false})))
  await p.goto(gameURL+'?feedback='+server.url+welcome+'#qa')
  await p.waitForFunction(()=>!!window.__probe)
  if(software){
    // Hold only the real frames we photograph. Resume the normal loop for the movement test.
    if(!welcome)await p.evaluate(()=>{
      __probe.manualFrames(true);window.renderScene=true;__probe.combatStep(2)
    })
    done('Ready '+options.viewport.width+'×'+options.viewport.height)
  }
  return p
}
const shot=(p,name)=>p.screenshot({path:`${out}/${name}.png`})
const media=p=>p.waitForFunction(()=>document.querySelector('#feedbackMedia img')?.naturalWidth)
async function picturesOnly(p){
  assert.equal(await p.getAttribute('#feedbackFile','accept'),'image/*')
  assert.equal(await p.locator('#feedbackFilm,#filming,#feedback video').count(),0)
  assert.doesNotMatch(await p.innerText('#feedback'),/\b(clip|record|video)\b/i)
}
// Count shades to distinguish the game from an empty black frame.
const shades=(p,what)=>p.evaluate(what=>{
  const from=document.querySelector(what),c=document.createElement('canvas');c.width=c.height=32
  const g=c.getContext('2d');g.drawImage(from,0,0,32,32)
  return new Set(Array.from({length:1024},(_,i)=>g.getImageData(i%32,i>>5,1,1).data.join())).size
},what)
// A big PNG, as a screenshot of a large screen is.
const ownPicture=async p=>{
  const png=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=3200;c.height=2000;const g=c.getContext('2d');for(let i=0;i<400;i++){g.fillStyle=`hsl(${i*9} 80% 50%)`;g.fillRect(i*8,0,8,2000)}return c.toDataURL('image/png').split(',')[1]})
  await p.setInputFiles('#feedbackFile',{name:'my screen.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
  await p.waitForFunction(()=>document.querySelector('#feedbackMedia img')?.naturalWidth===1600)
}
async function sent(p){
  await p.waitForSelector('#feedbackNotice:visible')
  assert.equal(await p.innerText('#feedbackNotice'),'Sent, thank you')
  assert.equal(await p.locator('#feedback[open],#feedbackThanks').count(),0)
}

async function computer(){
  const p=await open({viewport:{width:1440,height:900}})
  await p.evaluate(()=>{document.getElementById('loading')?.remove();document.activeElement?.blur()})
  await shot(p,'computer-hud')
  await p.keyboard.press('Escape');await p.waitForSelector('#guide[open]')
  await shot(p,'computer-pause');await p.keyboard.press('Escape')
  await p.waitForSelector('#guide:not([open])',{state:'attached'})
  // The key, held a little too long, writes nothing.
  await p.keyboard.down('i');await p.waitForSelector('#feedback[open]');await p.keyboard.down('i');await p.keyboard.up('i')
  await media(p)
  assert.equal(await p.inputValue('#feedbackText'),'')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'feedbackText')
  // A picture of the street, not an empty black one.
  assert.ok(await shades(p,'#feedbackMedia img')>200,'the street is in the picture')
  await shot(p,'computer-quick')
  if(software)await p.evaluate(()=>__probe.manualFrames(false))
  const before=await p.evaluate(()=>JSON.stringify(__probe.pose().pos))
  await p.keyboard.type('Wide wheels would be nice here')
  await p.waitForTimeout(300)
  assert.equal(await p.evaluate(()=>JSON.stringify(__probe.pose().pos)),before,'typing does not move the player')
  if(software)await p.evaluate(()=>__probe.manualFrames(true))
  // A screenshot of one's own instead, and back to the game's.
  await p.click('#feedbackMore')
  await ownPicture(p)
  await p.click('text=Picture of the game');await media(p)
  // What was picked last counts, however long the one before takes to read.
  await p.evaluate(()=>{const real=createImageBitmap;window.createImageBitmap=async f=>{if(f.name==='slow.png')await new Promise(r=>setTimeout(r,1500));return real(f)}})
  const dot=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')
  await p.setInputFiles('#feedbackFile',{name:'slow.png',mimeType:'image/png',buffer:dot})
  await ownPicture(p);await p.waitForTimeout(1800)
  assert.equal(await p.evaluate(()=>document.querySelector('#feedbackMedia img').naturalWidth),1600,'a slow file does not replace a later one')
  await picturesOnly(p)
  // Bad choices must leave the previous image intact, even via paste and drop.
  const selected=await p.getAttribute('#feedbackMedia img','src')
  for(const how of ['file','paste','drop']){
    await p.evaluate(()=>document.getElementById('feedbackSaid').textContent='')
    if(how==='file')await p.setInputFiles('#feedbackFile',{name:'run.mp4',mimeType:'video/mp4',buffer:Buffer.from('a movie')})
    else await p.evaluate(how=>{
      const files=new DataTransfer()
      files.items.add(new File(['a movie'],'ride.webm',{type:'video/webm'}))
      const e=how==='paste'?new ClipboardEvent('paste',{clipboardData:files}):new DragEvent('drop',{dataTransfer:files})
      document.getElementById('feedback').dispatchEvent(e)
    },how)
    await p.waitForFunction(()=>document.getElementById('feedbackSaid').textContent.includes('Only pictures'))
    assert.equal(await p.getAttribute('#feedbackMedia img','src'),selected)
  }
  await p.click('text=Picture of the game');await media(p)
  await p.click('#feedback label:has([value=idea])')
  await p.fill('#feedbackWho','Tester')
  await shot(p,'computer-dialog')
  // No connection: the words stay, and the same message goes out on the next try.
  await p.route('**/send*',r=>r.abort())
  await p.click('#feedbackSend');await p.waitForFunction(()=>document.getElementById('feedbackSaid').textContent.includes('No connection'))
  assert.equal(await p.inputValue('#feedbackText'),'Wide wheels would be nice here')
  await shot(p,'computer-failed')
  await p.unroute('**/send*')
  await p.click('#feedbackSend');await sent(p)
  await shot(p,'computer-thanks')
  await p.waitForSelector('#feedback:not([open])',{state:'attached'})
  // Opening again provides a fresh, optional picture. Text alone must still work.
  await p.keyboard.press('i');await media(p);await picturesOnly(p)
  assert.equal(await p.inputValue('#feedbackText'),'')
  await p.getByRole('button',{name:'Remove picture'}).click()
  assert.equal(await p.locator('#feedbackMedia img').count(),0)
  await p.fill('#feedbackText','Running looks <b>good</b>')
  await shot(p,'computer-text-only')
  await p.click('#feedbackSend');await sent(p)
  await p.close();done('Computer')
}
async function phone(){
  const p=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await p.evaluate(()=>document.getElementById('loading')?.remove())
  await shot(p,'phone-hud')
  await p.tap('#info');await p.waitForSelector('#guide[open]')
  await shot(p,'phone-pause')
  await p.tap('#pauseFeedback');await p.waitForSelector('#feedback[open]');await media(p)
  await picturesOnly(p);await shot(p,'phone-dialog')
  const wide=await p.evaluate(()=>({over:document.getElementById('feedback').scrollWidth-document.getElementById('feedback').clientWidth,
    small:[...document.querySelectorAll('#feedback button,#feedback fieldset label')].filter(b=>b.offsetParent&&(b.offsetHeight<44||b.offsetWidth<44)).map(b=>b.textContent)}))
  assert.deepEqual(wide,{over:0,small:[]})
  await p.getByRole('button',{name:'Remove picture'}).tap()
  await p.fill('#feedbackText','मलाई यो खेल मन पर्‍यो');await p.locator('#feedback label:has([value=praise])').tap()
  await p.locator('#feedbackSend').scrollIntoViewIfNeeded();await shot(p,'phone-end')
  await p.tap('#feedbackSend');await sent(p)
  await shot(p,'phone-thanks')
  assert.ok(await p.locator('#guide[open]').count())
  await p.tap('#dismiss')
  for(const [width,height] of [[320,568],[568,320],[844,390]]){
    await p.setViewportSize({width,height})
    const overlap=await p.evaluate(()=>{
      const icon=document.getElementById('playFeedback'),r=icon.getBoundingClientRect()
      if(r.width<44||r.height<44||r.right>innerWidth||r.left<0)return ['target size']
      return [...document.querySelectorAll('#stage button')].filter(b=>{
        if(b===icon||!b.checkVisibility({visibilityProperty:true,opacityProperty:true}))return false
        const q=b.getBoundingClientRect()
        return q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top
      }).map(b=>b.id)
    })
    assert.deepEqual(overlap,[],width+' px touch HUD')
  }
  if(software)await p.evaluate(()=>__probe.combatStep(2))
  await shot(p,'sideways-hud')
  await p.tap('#playFeedback');await media(p)
  await shot(p,'sideways-dialog')
  // Short visual viewport with a keyboard, and a narrow one at 200% zoom.
  for(const [width,height] of [[568,154],[320,284],[195,422]]){
    await p.setViewportSize({width,height})
    await p.waitForFunction(()=>{
      const box=document.querySelector('#feedback'),r=box.getBoundingClientRect(),t=document.querySelector('#feedbackText').getBoundingClientRect()
      return box.scrollWidth===box.clientWidth&&r.top>=0&&r.bottom<=innerHeight&&t.top>=r.top&&t.bottom<=r.bottom
    },null,{timeout:5000})
  }
  await p.close();done('Phone')
}
async function lobby(size,name,touch){
  const p=await open({viewport:size,hasTouch:touch,isMobile:touch},'&welcome')
  await p.waitForSelector('#lobbyFeedback:visible');await p.waitForTimeout(1500)
  await shot(p,name+'-lobby')
  if(!touch){
    await p.click('#lobbyFeedback');await p.waitForSelector('#feedback[open]')
    await picturesOnly(p);await p.fill('#feedbackText','From the title screen');await ownPicture(p);await shot(p,name+'-lobby-dialog')
    await p.click('#feedbackSend');await sent(p)
  }
  await p.close();done(name+' lobby')
}
async function inbox(){
  // The password comes by a real form, so the policy and the cookie are tried as a browser does.
  const p=await browser.newPage({viewport:{width:900,height:1000}}),said=[]
  p.on('console',m=>{if(m.type()==='error')said.push(m.text())})
  await p.goto(server.url+'/inbox');await shot(p,'inbox-login')
  await p.fill('#password',password);await p.click('button')
  await p.waitForSelector('article')
  assert.equal(await p.locator('article').count(),4)
  assert.equal(await p.locator('article video').count(),0)
  assert.equal(await p.locator('article img').count(),2)
  await p.locator('img').first().scrollIntoViewIfNeeded()
  for(const img of await p.locator('article img').all()){
    await img.scrollIntoViewIfNeeded()
    assert.ok(await img.evaluate(async i=>{await i.decode();return i.naturalWidth}),'every picture is shown')
  }
  await p.screenshot({path:out+'/inbox.png',fullPage:true})
  const list=await (await p.request.get(server.url+'/inbox/export.json')).json()
  assert.equal(list.filter(m=>m.bytes).length,2,'two pictures and two messages without pictures')
  assert.ok(list.every(m=>!m.bytes||m.type.startsWith('image/')&&m.bytes<=2e6))
  assert.equal(list.find(m=>m.text==='Running looks <b>good</b>').bytes,0)
  console.log(list.map(m=>[m.kind,m.place,m.x,m.z,m.level,m.type,m.bytes].join(' ')).join('\n'))
  await p.locator('article button',{hasText:'Done'}).first().click();await p.waitForFunction(()=>document.querySelectorAll('article').length===3)
  assert.deepEqual(said,[]);done('Inbox')
}
try{
  // One page at a time: each draws the whole city.
  await computer();await phone()
  await lobby({width:1440,height:900},'computer',false)
  await lobby({width:390,height:844},'phone',true)
  await lobby({width:844,height:390},'sideways',true)
  await inbox()
  assert.deepEqual(errors.filter(e=>!e.includes('ERR_FAILED')),[])
  console.log('Feedback page run passed')
}catch(error){
  console.error('Page errors',errors)
  throw error
}finally{await browser.close();server.stop()}
process.exit(0)
