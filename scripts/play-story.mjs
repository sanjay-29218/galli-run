// One look at the long story in the real page: the pause menu, its chapter list, the first scene
// with its choice, the goal after it, and going on after a reload. The driving is story-check.mjs.
//   node scripts/play-story.mjs outDir [touch]
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const out=process.argv[2]??'checks/story',touch=process.argv[3]==='touch';mkdirSync(out,{recursive:true})
const b=await openBrowser(),errors=[]
const context=await b.newContext({viewport:touch?{width:390,height:844}:{width:960,height:600},hasTouch:touch,isMobile:touch}),p=await context.newPage()
p.setDefaultTimeout(90000)
const since=Date.now(),note=(...a)=>console.log(((Date.now()-since)/1000).toFixed(0).padStart(4)+' s',...a)
p.on('pageerror',e=>{note('page error',e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){note('console',m.text().slice(0,400));errors.push(m.text())}})
await p.addInitScript(()=>{try{localStorage.setItem('galli-settings',JSON.stringify({quality:'low'}))}catch{}})
// Steps by hand: a software renderer that draws all the time never gets round to a picture.
const run=seconds=>p.evaluate(s=>{for(let i=0;i<s*4;i++)window.__probe.combatStep(15)},seconds)
const shot=async name=>{await p.screenshot({path:out+'/story-'+(touch?'touch-':'')+name+'.png',timeout:200000});note('picture',name)}
const ok=(value,what)=>{note(value?'ok   ':'WRONG',what);if(!value)errors.push(what)}
async function open(){
  await p.goto(gameURL+'?welcome#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:260000});note('the page has started')
  await p.locator('#play').click()
  // The pack comes with the map's own, after 90 pictures or as soon as the big map opens.
  await p.waitForFunction(()=>!document.getElementById('welcome').open)
  await p.keyboard.press('m')
  await p.waitForFunction(()=>document.getElementById('storyOpen')&&window.__probe.jobs.list().some(m=>m.story))
  await p.keyboard.press('m')
}
const press=()=>touch?p.locator('#story').tap({position:{x:200,y:300}}):p.keyboard.press('Space')
await open()
ok(true,'the pack has arrived')
await p.evaluate(()=>window.__probe.manualFrames(true));await run(1)
await p.evaluate(()=>{const g=document.getElementById('guide');if(!g.open)g.showModal()})
await shot('pause')
await p.locator('#storyOpen').click();await shot('chapters')
await p.locator('#storyBook [data-go=bag]').click()
await p.waitForFunction(()=>document.getElementById('story')?.open)
// People and the camera need some pictures to get there.
await run(2);await shot('scene')
ok(await p.evaluate(()=>window.__probe.walkers().filter(w=>w.role&&w.root.visible).length===2),'both people of the scene stand there')
for(let i=0;i<12&&!await p.evaluate(()=>document.querySelector('#story .pick button'));i++)await press()
await run(1);await shot('choice')
await p.locator('#story .pick button').first().click();await press()
await p.waitForFunction(()=>!document.getElementById('story').open)
const s=await p.evaluate(()=>{const s=window.__probe.jobs.state();return {text:s.instruction,target:s.target,kept:JSON.parse(localStorage.getItem('galli-story-1'))}})
ok(s.kept.picks.sack==='help'&&/rice/.test(s.text),'the choice is kept and leads to the shop')
await run(1);await shot('goal')
await p.evaluate(at=>window.__probe.goto(at,0),s.target);await run(1)
await p.waitForFunction(()=>document.getElementById('story').open)
await run(2);await shot('scooter')
await open()
ok(await p.evaluate(()=>/Go on/.test(document.getElementById('storyOpen').textContent)),'after a reload it goes on')
console.log(errors.length?errors.join('\n'):'Story: the page plays along')
await b.close();process.exit(errors.length?1:0)
