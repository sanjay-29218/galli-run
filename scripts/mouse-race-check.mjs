// A map close and a queued dialog close can both ask for pointer lock in
// the same turn. A second menu can open before either request resolves.
import assert from 'node:assert/strict'
import {mouseLook} from '../src/mouse-look.js'

const requests=[],releases=[]
let menu=false,pauses=0
const changed=()=>document.dispatchEvent(new Event('pointerlockchange'))
globalThis.document=Object.assign(new EventTarget(),{
  hasFocus:()=>true,
  exitPointerLock(){this.pointerLockElement=null;releases.push(changed)}
})
const overlay=Object.assign(new EventTarget(),{
  requestPointerLock(){requests.push(()=>{document.pointerLockElement=overlay;changed()})}
})
const mouse=mouseLook({overlay,stage:{classList:{toggle(){}}},world:{},keys:new Set(),
  enabled:()=>true,busy:()=>menu,notify(){},pause(){pauses++}})
mouse.capture();mouse.capture()
menu=true
while(requests.length)requests.shift()()
menu=false
mouse.capture()
while(releases.length)releases.shift()()
while(requests.length)requests.shift()()
assert.equal(pauses,0,'closing the menu reopened Pause')
assert.equal(document.pointerLockElement,overlay)
document.exitPointerLock()
releases.shift()()
assert.equal(pauses,1,'real Escape must still pause')
