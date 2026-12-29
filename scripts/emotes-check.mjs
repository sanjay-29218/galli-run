import assert from 'node:assert/strict'
import {ACTIONS,encode,decode} from '../src/net/wire.js'
import {begin,advance,local,respondToGesture as reply,sample} from '../src/emotes.js'

assert.deepEqual(ACTIONS.slice(0,15),'idle walk run jump fall wave punch kick block down right dodge hit stagger tumble'.split(' '))
const names=['namaste','wave','thumb','laugh','clap','shrug','point','facepalm','dance','sit','pray','selfie','angry']
for(const action of names){
  const packet=encode({x:0,z:0,y:0,heading:0,action})
  assert.equal(packet.byteLength,22)
  assert.equal(decode(packet).action,action)
  assert.equal(sample(action,1.15).weight,1)
  begin(action);advance(1.15,{speed:0});advance(.1,{speed:1})
  assert.ok(local.weight>0&&local.weight<1)
  advance(.45,{speed:1});assert.equal(local,null)
}
for(const s of [{ride:{}},{airborne:true},{busy:true}]){
  begin('sit');advance(.1,s,s.busy);assert.equal(local,null)
}
const person=(id,more)=>({id,at:[0,0],yaw:0,lastBump:-Infinity,...more})
const crowd=[person(1),person(2,{child:true}),person(3,{kind:'M14'}),person(4,{lastBump:9}),person(5,{yaw:Math.PI})]
begin('namaste')
const answer=(w,t)=>reply(w,[0,-2],2,t,null)
for(const w of crowd)assert.equal(answer(w,10),undefined)
assert.equal(new Set(crowd.slice(0,3).map(w=>w.social.start)).size,3)
assert.equal(answer(crowd[0],11.6).name,'namaste')
assert.equal(answer(crowd[1],11.6).name,'wave')
assert.ok(answer(crowd[2],11.6).rate<1)
assert.ok(!crowd[3].social&&!crowd[4].social)
assert.ok(!answer(crowd[0],14)&&!answer(crowd[0],15)&&!crowd[0].social)
advance(3,{})
const shop=person(6,{job:{type:'call'}})
answer(shop,20);assert.equal(answer(shop,21.2).name,'namaste')
answer(shop,24);answer(shop,25);assert.ok(!shop.social)
console.log('13 actions, wire compatibility, recovery, greeting timing and exclusions passed')

if(process.env.GALLI_OUT){
  process.env.GALLI_GPU??='metal'
  const {openBrowser,capturePage}=await import('./headless.mjs')
  const b=await openBrowser()
  try{
    const p=await capturePage(b,920,640)
    const errors=[];p.on('pageerror',e=>errors.push(e.message))
    await p.keyboard.press('y')
    await p.waitForFunction(()=>__probe.gesture()?.name==='namaste')
    await p.keyboard.down('y');await p.waitForSelector('#gestures[open]');await p.keyboard.up('y')
    assert.equal(await p.locator('#gestures button').count(),14)
    await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter')
    await p.waitForFunction(()=>__probe.gesture()?.name==='wave')
    await p.keyboard.down('w');await p.waitForFunction(()=>!__probe.gesture());await p.keyboard.up('w')
    assert.deepEqual(errors,[])
    console.log('Tap, hold, keyboard selection and movement cancellation passed')
  }finally{await b.close()}
}
