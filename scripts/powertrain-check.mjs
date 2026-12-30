// No device or browser. The controller is run at the frame rates used in play.
import assert from 'node:assert/strict'
import {engines,gearbox,exhaust,anchor} from '../src/powertrain.js'
import {roadMix} from '../src/vehicle-sound.js'

// The workshop gearbox can hold a lower gear on a hill. Do not add
// a second, speed-based shift to the one the player hears.
{
  const step=gearbox()
  step('taxi','taxi',0,20,1,0,1/60,0)
  assert.equal(step('taxi','taxi',10,20,1,0,1/60,0).change,false)
  assert.equal(step('taxi','taxi',10,20,1,0,1/60,1).change,true)
  assert.equal(step('taxi','taxi',10,20,1,0,1/60,1).change,false)
}

for(const key of Object.keys(engines))for(const fps of [20,30,60,120]){
  const step=gearbox(),dt=1/fps,trace=[],up=[]
  for(let frame=0;frame<20*fps;frame++){
    const t=frame*dt,v=20*Math.max(0,Math.min(1,(t-2)/6,1-(t-13)*.08,(18-t)*.28))
    const s=step(key,key,v,20,+(t>=2&&t<13),0,dt)
    trace.push(s)
    if(s.change&&t<8)up.push(frame)
    let total=0
    exhaust(s,key,(name,clip,level,pitch)=>{
      assert(pitch>=.8&&pitch<=1.2)
      if(clip){
        const band=Number(clip.slice(('pipe'+key).length,-1))
        assert(Math.abs(anchor(s.m,band)*pitch-s.crank)<.01,'Out of tune '+clip)
      }
      total+=level**2
    },1,1500)
    assert(Math.abs(total-1)<1e-6)
  }
  assert.equal(up.length,engines[key].belt?0:4)
  // Track the firing rate of the actual pitched layers, which can change
  // dominant harmonic during a rev. Every rise and shift must span 5 Hz.
  let last=trace[2*fps].crank
  for(const frame of up){
    const before=trace[frame-1],after=trace[frame+Math.floor(.12*fps)]
    if(key==='moto'){
      assert((before.crank-last)/120>=5,'Missing rev rise at '+frame/fps)
      assert((before.crank-after.crank)/120>=5,'Missing pitch dip at '+frame/fps)
      last=after.crank
    }
    assert(after.crank<before.crank*.94&&trace[frame].power<.4,key+' shift at '+frame/fps)
    assert(trace[frame+Math.ceil(.5*fps)].crank>after.crank)
  }
  assert(trace[11*fps].torque<.2&&trace[14*fps].overrun>.4)
  assert(trace[19*fps].crank<engines[key].idle*1.06)
}
for(const phone of [false,true]){
  const live=new Map(),events=[]
  const drive=roadMix((name,clip)=>clip?live.set(name,clip):live.delete(name),key=>events.push(key),phone)
  const state={dt:1/30,kind:'bus',key:'truck',clips:['diesel','busRev'],top:16,load:1,up:0,down:0,v:12,age:4,grade:0,wet:0,skid:.53}
  for(const ground of ['asphalt','dirt','stone']){
    drive({...state,ground})
    assert.equal(live.get('tyre'),{asphalt:'road',stone:'pave',dirt:'rough'}[ground])
  }
  assert(!events.includes('skid'))
  for(let i=0;i<45;i++)drive({...state,handbrake:true,wet:1,grade:.08})
  assert.equal(live.has('spray'),!phone)
  for(const key of ['ratchet','skid','spring'])assert.equal(events.filter(e=>e===key).length,1,key)
  drive({...state,v:0})
  assert(events.includes('airBrake'))
  drive({...state,v:0,key:null,kind:null})
  assert.equal(live.size,0)
}
console.log('Powertrains OK at 20, 30, 60 and 120 Hz, surfaces and controls OK')
