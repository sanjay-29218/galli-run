// Plays with a real mouse: the view must turn without a button held, and the cursor must
// come back wherever something has to be clicked.
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from './headless.mjs'
process.env.GALLI_GPU??='metal'
const out='checks/mouse';mkdirSync(out,{recursive:true})
const real=process.argv.includes('--window')
const browser=await openBrowser(!real),W=1280,H=800
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// No headless browser hands over the mouse, so the page gets a stand-in that keeps the same
// rules: ask with a recent click, wait a second after Escape, movement goes to the element.
// `--window` opens a real window instead and uses the browser's own.
function standIn(){
  let held=null,left=-1e9
  const tell=type=>document.dispatchEvent(new Event(type))
  Object.defineProperty(document,'pointerLockElement',{get:()=>held})
  document.exitPointerLock=()=>{if(held){held=null;setTimeout(()=>tell('pointerlockchange'))}}
  window.pressEscape=()=>{left=performance.now();document.exitPointerLock()}
  Element.prototype.requestPointerLock=function(){
    return new Promise((ok,no)=>setTimeout(()=>{
      if(performance.now()-left<1250||!navigator.userActivation.isActive){tell('pointerlockerror');no(new DOMException('wait','NotAllowedError'));return}
      held=this;tell('pointerlockchange');ok()
    }))
  }
}
async function open(url,before){
  const ctx=await browser.newContext({viewport:{width:W,height:H}}),page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  if(before)await page.addInitScript(before)
  await page.goto(gameURL+url);await page.waitForFunction(()=>window.__probe,null,{timeout:60000})
  return {page,ctx,errors,
    locked:()=>page.evaluate(()=>document.pointerLockElement?.id==='overlay'),
    yaw:()=>page.evaluate(()=>__probe.pose().yaw),
    async turn(dx,dy=0,opts){
      const from=this.at??[W/2,H/2];this.at=[from[0]+dx,from[1]+dy]
      await page.mouse.move(...this.at,{steps:10,...opts});await page.waitForTimeout(500)
    },
    wait:ms=>page.waitForTimeout(ms),shot:name=>page.screenshot({path:`${out}/${name}.png`})}
}
try{
  const g=await open('?welcome#qa',real?undefined:standIn),{page}=g
  // Play takes hold of the mouse; no other click is needed.
  await page.waitForTimeout(1500);assert(!await g.locked(),'the title keeps the cursor')
  await page.mouse.move(W/2,H/2);await page.locator('#play').click();await g.wait(1500)
  assert(await g.locked(),'Play takes the mouse')
  g.at=[W/2,H/2]
  await page.mouse.move(...g.at);await g.wait(400)
  let a=await g.yaw();await g.turn(200);let b=await g.yaw()
  console.log('right 200 px',wrap(b-a).toFixed(2));assert(wrap(b-a)>.2,'mouse right turns right')
  await g.shot('1-right');a=b;await g.turn(-200);b=await g.yaw()
  console.log('left 200 px',wrap(b-a).toFixed(2));assert(wrap(b-a)<-.2,'mouse left turns left')
  await g.turn(0,-300);await g.shot('2-up');await g.turn(0,600);await g.shot('3-down');await g.turn(0,-300)
  // Walking goes where the view points, and the view stays where the hand left it.
  await page.keyboard.down('w');await g.turn(150);a=await g.yaw()
  await g.wait(1800);b=await g.yaw();const s=await page.evaluate(()=>__probe.pose())
  console.log('walking drift',wrap(b-a).toFixed(3),'speed',s.speed.toFixed(1));assert(Math.abs(wrap(b-a))<.03)
  await page.keyboard.up('w')
  // Buttons fight without letting go of the view.
  await page.mouse.down();await page.mouse.up();await g.wait(120)
  console.log('punch',JSON.stringify(await page.evaluate(()=>__probe.combat().hero)))
  await page.mouse.down({button:'right'});await g.wait(300);assert(await page.evaluate(()=>__probe.combat().hero.guard),'right button guards')
  a=await g.yaw();await g.turn(-150);assert(wrap(await g.yaw()-a)<-.1,'turns while guarding')
  await page.mouse.up({button:'right'});await g.wait(300);assert(!await page.evaluate(()=>__probe.combat().hero.guard))
  // An opponent must not pull the view away from the hand.
  await page.evaluate(()=>{const s=__probe.pose();__probe.goto(s.pos,s.heading);__probe.opponent(2.2)});await g.wait(1300)
  a=await g.yaw();await g.wait(2200);b=await g.yaw()
  console.log('opponent drift',wrap(b-a).toFixed(3),'foes',await page.evaluate(()=>__probe.combat().foes.length));assert(Math.abs(wrap(b-a))<.03,'an opponent turns the view')
  // V gives the cursor back and takes it again.
  await page.keyboard.press('v');await g.wait(300);assert(!await g.locked());assert(!await page.evaluate(()=>document.getElementById('guide').open),'V is not a pause')
  await page.keyboard.press('v');await g.wait(1600);assert(await g.locked(),'V takes the mouse again')
  // The map and the pause menu need the cursor.
  await page.keyboard.press('m');await g.wait(400);assert(!await g.locked(),'map frees the cursor')
  await page.keyboard.press('m');await g.wait(1800);assert(await g.locked(),'street takes it back')
  // A browser frees the mouse by itself on Escape; the page only hears that it is gone.
  await page.evaluate(()=>(window.pressEscape??(()=>document.exitPointerLock()))());await g.wait(500)
  assert(await page.evaluate(()=>document.getElementById('guide').open),'losing the mouse pauses');await g.shot('4-pause')
  await page.evaluate(()=>{document.getElementById('options').open=true});await g.wait(200);await g.shot('5-settings')
  await page.locator('#mouseLook').uncheck()
  await page.evaluate(()=>document.getElementById('guide').close());await g.wait(1700)
  assert(!await g.locked(),'switched off in Settings')
  // Without the mouse in hand the camera does turn to an opponent, so end the fight first.
  await page.evaluate(()=>{const s=__probe.pose();__probe.goto(s.pos,s.heading)});await g.wait(1300)
  await page.mouse.move(W/2,H/2);await g.wait(300);a=await g.yaw();await page.mouse.move(W/2+200,H/2,{steps:8});await g.wait(500)
  assert(Math.abs(wrap(await g.yaw()-a))<.02,'off: plain movement does nothing')
  await page.mouse.down();await page.mouse.move(W/2,H/2,{steps:8});await page.mouse.up();await g.wait(500)
  console.log('drag with it off',wrap(await g.yaw()-a).toFixed(2));assert(Math.abs(wrap(await g.yaw()-a))>.2,'off: dragging still turns')
  await page.reload();await page.waitForFunction(()=>window.__probe)
  assert(!await page.evaluate(()=>document.getElementById('mouseLook').checked),'the choice is remembered')
  assert.deepEqual(g.errors,[]);await g.ctx.close()

  // Where the browser refuses, movement itself turns the view and the sides keep turning it.
  const r=await open('#qa',()=>{Element.prototype.requestPointerLock=()=>Promise.reject(new DOMException('no','SecurityError'))})
  await r.wait(800);await r.page.mouse.click(W/2,H/2);await r.wait(300)
  a=await r.yaw();await r.page.mouse.move(W/2+200,H/2,{steps:8});await r.wait(500);b=await r.yaw()
  console.log('refused: right 200 px',wrap(b-a).toFixed(2));assert(wrap(b-a)>.2)
  await r.page.mouse.move(W-4,H/2,{steps:8});await r.wait(300);a=await r.yaw();await r.wait(600);b=await r.yaw()
  console.log('refused: at the edge for .6 s',wrap(b-a).toFixed(2));assert(wrap(b-a)>.2)
  assert.deepEqual(r.errors,[]);await r.ctx.close()
  console.log('Mouse look works')
}finally{await browser.close()}
