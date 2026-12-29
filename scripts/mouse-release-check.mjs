// Closing the map on the same turn as opening it leaves an unlock event in flight.
import assert from 'node:assert/strict'
import {mouseLook} from '../src/mouse-look.js'

const doc=globalThis.document=new EventTarget(),overlay=new EventTarget()
let pauses=0,locks=0
doc.hasFocus=()=>true
doc.pointerLockElement=overlay
doc.exitPointerLock=()=>{doc.pointerLockElement=null}
overlay.requestPointerLock=()=>{locks++}
const mouse=mouseLook({overlay,world:{},stage:{classList:{toggle(){}}},notify(){},keys:new Set(),
  pause(){pauses++},enabled:()=>true,busy:()=>false})
const change=()=>doc.dispatchEvent(new Event('pointerlockchange'))
for(let i=0;i<1000;i++){
  mouse.free();mouse.capture()
  change()
  doc.pointerLockElement=overlay;change()
}
assert.equal(pauses,0,'unexpected pauses after a quick map close')
assert.equal(locks,1000,'mouse must return to the street')
// A second menu opened in the same turn must still keep the cursor.
mouse.free();mouse.capture();mouse.free();change()
assert.equal(locks,1000)
mouse.capture();doc.pointerLockElement=overlay;change()
doc.pointerLockElement=null;change()
assert.equal(pauses,1,'Escape still pauses')
// Escape closes the map. The key is still down, and a browser takes the mouse back on that same
// press: ask for it only once the key is up, and never answer with Pause.
{
  const key=(type,k='Escape')=>doc.dispatchEvent(Object.assign(new Event(type),{key:k}))
  const before=locks
  pauses=0;doc.pointerLockElement=null
  key('keydown');mouse.capture();key('keydown')
  assert.equal(locks,before,'asked for the mouse with Escape still down')
  key('keyup');assert.equal(locks,before+1,'the mouse must return once Escape is up')
  doc.pointerLockElement=overlay;change();doc.pointerLockElement=null;change()
  assert.equal(pauses,0,'one Escape closed the map and opened Pause')
  // A second, later Escape is the pause key again.
  await new Promise(r=>setTimeout(r,650))
  mouse.capture();doc.pointerLockElement=overlay;change();doc.pointerLockElement=null;change()
  assert.equal(pauses,1,'the next Escape must pause')
  // M closes the map at once, and a menu opened while Escape is held keeps the cursor.
  key('keydown','m');mouse.capture();assert.equal(locks,before+3)
  key('keydown');mouse.capture();mouse.free();key('keyup');assert.equal(locks,before+3)
}
console.log('1,000 quick closes, nested menu, Escape from the map and Escape passed')
