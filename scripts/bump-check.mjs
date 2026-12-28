import assert from 'node:assert/strict'
import {impact,pitchFor,voiceFor,lineFor,progress} from '../src/bump.js'
import {elbow} from '../src/elbow.js'
import {vulnerable} from '../src/fight.js'
import {WALK,PACE,SPRINT} from '../src/session.js'
const adult={id:2,kind:'M02',gender:'male',yaw:Math.PI,still:true,live:true}
const strike=(w,speed=PACE,time=0,nx=0,nz=-1)=>impact(w,{speed,heading:0},nx,nz,time)
for(const speed of [WALK,PACE,SPRINT]){
  const b=strike(adult,speed)
  assert.equal(b.damage,speed===SPRINT?2:0)
  assert.equal(b.down,speed===SPRINT)
  assert.equal(b.steps,speed===WALK?2:speed===PACE?4:0)
  assert.equal(b.mood,speed===WALK?'bump':'hard')
  assert.equal(progress(b,b.duration),1)
  assert.equal(progress(b,0),0)
  const w={...adult,reaction:b,at:[0,0]}
  for(let i=0;i<60;i++){
    b.t+=1/60;w.at=[0,0]
    elbow(w,[w],[0,.6],[0,-speed],1/60,()=>true,true)
  }
  assert(Math.abs(Math.hypot(...w.at)-b.distance)<1e-6)
  console.log(b.pace,b.distance,'m, retained',speed*b.keep,'m/s')
}
for(const fields of [{auto:true},{ride:{}},{airborne:true},{speed:0},{heading:Math.PI}]){
  assert(!impact(adult,{speed:7,heading:0,...fields},0,-1,0))
}
assert(!strike({...adult,contact:true}))
assert(!strike({...adult,still:false,yaw:0,speed:2},WALK))
assert(!strike(adult,SPRINT,0,.8,-.6).down)
assert(strike(adult).front<-.99)
assert(strike({...adult,yaw:0}).front>.99)
assert(strike({...adult,yaw:Math.PI/2}).left>.99)
assert(strike({...adult,yaw:-Math.PI/2}).left<-.99)
for(const yaw of [Math.PI/2,-Math.PI/2]){
  const fall=strike({...adult,yaw},SPRINT)
  assert(Math.abs(Math.abs(fall.spin)-Math.PI/2)<1e-6)
  assert(Math.cos(yaw-fall.spin)<-.99,'feet should lie along the lane')
}
const repeat={...adult,lastBump:1,bumps:1}
assert.equal(strike(repeat,WALK,29).mood,'hard')
assert.equal(strike(repeat,WALK,32).mood,'bump')
repeat.bumps++
assert(strike(repeat).challenge)
assert.equal(strike(repeat).mood,'angry')
for(const props of [{id:1},{kind:'F03'},{kind:'M15'}]){
  const b=strike({...repeat,...props})
  assert(!b.challenge&&b.flee)
}
for(const props of [{kind:'C01',child:true},{kind:'M14'},{kind:'M05'},{job:{seat:.43}},{job:{type:'call'}},{task:'pray'},{worshipper:true}]){
  const w={...repeat,...props},b=strike(w,SPRINT)
  assert(!vulnerable(w)&&!b.challenge&&!b.flee&&!b.down)
  if(w.job?.seat)assert.equal(b.distance,0)
}
for(const gender of ['male','female'])for(const mood of ['bump','hard','angry','scared','crowd']){
  const w={...adult,gender}
  for(let i=0;i<25;i++){
    const line=lineFor(w,mood,w.lastLine)
    assert.equal(line.mood,mood)
    assert(line.who.includes(gender[0]))
    if(mood!=='crowd')assert.notEqual(line.id,w.lastLine)
    w.lastLine=line.id
  }
}
for(const w of [{...adult,child:true},{...adult,kind:'M14'}]){
  const id=lineFor(w,'hard').id
  assert.equal(voiceFor(w,id),w.child?'aama-f':'calm-m')
}
assert.equal(pitchFor({child:true}),1.35)
for(let id=0;id<60;id++){
  const m=pitchFor({id,gender:'male'}),f=pitchFor({id,gender:'female'})
  assert(.9<=m&&m<f&&f<=1.1)
}
for(const manual of [true,false]){
  const w={...adult,at:[0,0]}
  elbow(w,[w],[0,.69],[0,-4],1/60,()=>true,manual)
  assert.equal(Math.hypot(...w.at)===0,manual)
}
// No recovery trajectory may tunnel through a thin barrier in a slow frame.
for(const dt of [1/60,.18]){
  const w={...adult,at:[0,0],reaction:strike(adult,PACE)}
  const other={...adult,id:1,at:[.46,-.37]}
  const open=(x,z)=>Math.abs(x)<.54&&z>-.42
  for(let i=0;i<1/dt;i++){
    w.reaction.t+=dt;w.at=[0,0]
    elbow(w,[w,other],[0,.6],[0,-7],dt,open,true)
    assert(open(...w.at))
    assert(Math.hypot(w.at[0]-.46,w.at[1]+.37)>.33)
  }
}
// The centre would fit farther down this lane than a whole fallen body.
{
  const w={...adult,at:[0,0],reaction:strike(adult,SPRINT)}
  const open=(x,z)=>Math.abs(x)<.74&&z> -1.5
  for(let i=0;i<31;i++){
    w.reaction.t+=1/60;w.at=[0,0]
    elbow(w,[w],[0,.6],[0,-7],1/60,open,true)
    assert(open(w.at[0],w.at[1]-.84))
  }
  assert(w.at[1]<-.4)
}
console.log('Contact, direction, memory, protected roles, speech and swept steps passed')
