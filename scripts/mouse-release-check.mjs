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
console.log('1,000 quick closes, nested menu and Escape passed')
