// Measure the wheels of the actual ridden GLBs, including the tilted forks.
// Each revolution should carry the rider one tyre circumference.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import * as T from 'three'
import {BIKES} from '../src/ride.js'
import {wheelRig,rollWheels,steerGrips} from '../src/rider.js'

let tested=0,slips=0,misses=0,grips=0
for(const name of Object.keys(BIKES)){
  if(name==='rickshaw')continue // assembled by the cockpit pack
  const file=['','bikes-','scooters-'].map(p=>'assets/runtime/'+p+name+'.glb').find(existsSync)
  const glb=readFileSync(file),data=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)))
  const scene=new T.Group(),parts={}
  function add(parent,i){
    const n=data.nodes[i],o=new T.Group()
    parent.add(o)
    if(n.translation)o.position.fromArray(n.translation)
    if(n.rotation)o.quaternion.fromArray(n.rotation)
    if(n.scale)o.scale.fromArray(n.scale)
    if(/^(wheel_[FR]|fork|handlebar)$/.test(n.name))parts[n.name]={o,rest:o.quaternion.clone()}
    for(const child of n.children??[])add(o,child)
  }
  for(const i of data.scenes[0].nodes)add(scene,i)
  wheelRig(scene,parts)
  const swing=new T.Quaternion(),expected=new T.Quaternion(),axis=new T.Vector3(1,0,0)
  const fork=parts.fork??parts.handlebar
  for(let i=-60;i<=60;i++)for(const side of [-1,1])for(const fixed of [true,false]){
    const pin=new T.Vector3(.29*side,.045,-.08)
    const held=pin.clone().applyQuaternion(fork.rest)
    const turn=steerGrips(fixed?null:fork,i/100,swing)
    const grip=pin.applyQuaternion(fixed?fork.rest:fork.o.quaternion)
    grips++
    if(held.applyQuaternion(turn).distanceTo(grip)>.03)misses++
  }
  fork.o.quaternion.copy(fork.rest)
  for(const wheel of ['wheel_F','wheel_R']){
    const {o,rest}=parts[wheel]
    const actual=o.getWorldPosition(new T.Vector3()).y
    assert(actual>.18&&actual<.4,name)
    for(let cm=-500;cm<=2000;cm+=10){
      const roll=cm/100,rearSpin=.2
      rollWheels(parts,{roll,rearSpin},swing)
      const angle=(roll+(wheel==='wheel_R'?rearSpin:0))/actual
      expected.setFromAxisAngle(axis,angle).premultiply(rest)
      tested++
      if(o.quaternion.angleTo(expected)*actual>.01)slips++
    }
  }
}
console.log(misses,'grip target errors over 3 cm in',grips,'samples')
assert.equal(misses,0)
console.log(slips,'wheel travel errors over 1 cm in',tested,'samples')
assert.equal(slips,0)

// Switching to Low leaves loaded rider rigs in memory. A taken machine
// must still take the path that delegates drawing to the rider.
const {together}=await import('../src/bikes-pro.js')
const {Q}=await import('../src/quality.js')
const original=Q.rich
const models=together({},{body:c=>c.kind})
let doubles=0
for(const rich of [true,false]){
  Q.rich=rich
  for(const kind of ['gorkha','baagh','sathi','danfe','himal','naag','yak','chari','maiti']){
    const bike={kind,bike:true}
    assert.equal(!!models.body(bike),rich)
    if(!models.body({...bike,fleet:{colour:0}}))doubles++
  }
}
Q.rich=original
console.log(doubles,'duplicate fallback bikes across 18 quality cases')
assert.equal(doubles,0)

// Sweep a shop-lined wall from the normal chase distance to the rear
// bumper, in both chase views. Include user pitch and low gateways.
const {overRoof}=await import('../src/lens.js')
const {CARS}=await import('../src/car.js')
let blocked=0,views=0
for(const k of Object.values(CARS))for(const zoom of [1,.74]){
  const dist=(k.length*.72+3.5)*zoom
  for(let d=k.length/2;d<=dist;d+=.05)for(const up of [.5,1.58,2.05,5]){
    views++
    const y=overRoof(k,d,up,Infinity)
    if(y<=k.height+.15)blocked++
    assert(overRoof(k,d,up,2.1)<=2.1)
  }
}
console.log(blocked,'chase views below roof clearance in',views,'samples')
assert.equal(blocked,0)

// The rear hubs are the widest part of the passenger rickshaw. Changing
// the bench width must leave the pedal assembly and fork at bicycle scale.
const {bakeCockpit}=await import('../src/cockpit.js')
const buf=bakeCockpit(T),length=buf.readUInt32LE(0)
const parts=JSON.parse(buf.subarray(4,4+length))
let at=4+length+length%2
const widths={}
for(const [name,indices,count] of parts){
  at+=2*indices
  let half=0
  for(let i=0;i<count;i++)half=Math.max(half,Math.abs(buf.readInt16LE(at+6*i)))
  widths[name]=half*.0002
  at+=count*13+count%2
}
console.log('Rickshaw width',widths.wheel_R,'m')
assert(widths.wheel_R>=1&&widths.wheel_R<=1.1)
assert(widths.rickshaw<widths.wheel_R&&widths.rickshaw>.95)
assert(widths.handlebar>.7&&widths.handlebar<.8)
