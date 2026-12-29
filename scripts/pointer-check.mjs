// Finger and mouse on one computer: the controls follow the hand that moves, both ways, and do not flicker.
//   node scripts/pointer-check.mjs          the rule alone
//   node scripts/pointer-check.mjs --page   and the page: one touch must not end mouse look
import assert from 'node:assert/strict'
import {pointerKind} from '../src/pointer-kind.js'
let time=0,kind='mouse',changes=0
const heard={},set=k=>()=>{if(kind!==k){kind=k;changes++}}
pointerKind({addEventListener:(t,f)=>heard[t]=f},{touch:set('touch'),mouse:set('mouse'),now:()=>time})
let x=0
const say=(type,pointerType,more={})=>heard[type]({pointerType,pointerId:pointerType==='mouse'?1:2,clientX:x,clientY:0,...more})
const drag=(steps,by)=>{for(let i=0;i<steps;i++){x+=by;time+=16;say('pointermove','mouse')}}
const tap=()=>{say('pointerdown','touch');time+=60;say('pointerup','touch')}
drag(20,5);assert.equal(changes,0)
tap();assert.equal(kind,'touch')
// The move a browser makes up after a touch, and a trembling table.
x+=300;time+=5;say('pointermove','mouse');time+=900;say('pointermove','mouse')
for(let i=0;i<40;i++){time+=500;x+=2;say('pointermove','mouse')}
assert.equal(kind,'touch','small moves bring the mouse back')
// A finger stays on the stick while the mouse is pushed about.
say('pointerdown','touch');time+=2000;drag(50,6);assert.equal(kind,'touch');say('pointerup','touch')
assert.equal(changes,1)
time+=1000;drag(10,6);assert.equal(kind,'mouse','a moving mouse takes over')
tap();time+=800;say('pointerdown','mouse');assert.equal(kind,'mouse','so does a click')
// Both in quick turns: never more changes than touches begun, plus the way back.
changes=0;for(let i=0;i<30;i++){tap();drag(6,8)}
assert.equal(changes,1,'flicker');console.log('the rule: touch at once, mouse on purpose, no flicker')
if(process.argv.includes('--page')){
  const {openBrowser,capturePage,standIn,undrawn}=await import('./headless.mjs')
  // Without a graphics chip: a small plain picture, and more time for each step.
  const slow=process.env.GALLI_GPU==='software',W=slow?480:900,H=slow?300:560
  if(slow)process.env.GALLI_QUALITY??='low'
  const b=await openBrowser(),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  try{
    const c=await b.newContext({viewport:{width:W,height:H},hasTouch:true});await c.addInitScript(standIn);if(slow)await c.addInitScript(undrawn)
    const p=await capturePage(c,W,H),errors=[];p.on('pageerror',e=>errors.push(e.message))
    await p.setViewportSize({width:W,height:H})
    const wait=ms=>p.waitForTimeout(ms*(slow?3:1)),to=(u,v,steps)=>p.mouse.move(W*u,H*v,{steps})
    const state=()=>p.evaluate(()=>({touch:document.getElementById('stage').classList.contains('touch'),stick:!document.getElementById('stick').hidden,locked:!!document.pointerLockElement,yaw:__probe.pose().yaw,paused:document.getElementById('guide').open}))
    const look=async()=>{const a=(await state()).yaw;await to(.8,.45,6);await wait(700);return Math.abs(wrap((await state()).yaw-a))}
    await to(.55,.45);await p.mouse.click(W*.55,H*.45);await p.waitForFunction(()=>!!document.pointerLockElement)
    assert(await look()>.05,'the mouse turns the view');console.log('mouse')
    await p.touchscreen.tap(W*.66,H*.36);await wait(500)
    let s=await state();assert(s.touch&&s.stick&&!s.locked&&!s.paused,'touch controls '+JSON.stringify(s));console.log('finger')
    await wait(900);await to(.44,.54,12);await wait(400)
    s=await state();assert(!s.touch&&!s.stick,'the mouse brings the desktop controls back')
    await p.mouse.click(W*.44,H*.54);await p.waitForFunction(()=>!!document.pointerLockElement)
    await to(.5,.45);assert(await look()>.05,'the mouse turns the view again after a touch')
    assert.deepEqual(errors,[]);console.log('the page: mouse, finger, mouse again')
  }finally{await b.close()}
}
