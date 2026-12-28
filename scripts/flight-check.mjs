import assert from 'node:assert/strict'
import {boardUp,flyStep,CRAFT} from '../src/flight.js'

const plain={bounds:[-4000,-4000,4000,4000],ground:()=>0,roof:()=>null,hit:()=>null}
const run=(r,seconds,input,hz=60,w=plain)=>{
  for(let i=0;i<seconds*hz;i++)flyStep(r,1/hz,input,w)
}
for(const hz of [15,30,60,120]){
  const r=boardUp('heli',[0,0],0,0)
  run(r,4,{climb:1,throttle:1,steer:1},hz)
  assert(r.y>40&&r.roll>.1&&r.pitch<-.1)
  run(r,10,{},hz)
  const [x,z]=r.pos,y=r.y
  run(r,20,{},hz)
  assert(Math.hypot(r.pos[0]-x,r.pos[1]-z,r.y-y,r.roll,r.pitch)<.002)
  run(r,10,{climb:-1},hz)
  assert(r.landed&&r.y===0&&r.vy===0)
  run(r,55,{climb:1},hz)
  assert(r.y<=700&&r.y>699)
}

function district(blocks){
  return {...plain,
    roof(x,z){return blocks.reduce((h,[a,b,c,d,y])=>x>=a&&x<=c&&z>=b&&z<=d?Math.max(y,h):h,0)},
    hit(x,z,y,r){
      for(const [a,b,c,d,top] of blocks){
        if(y>=top)continue
        const u=x-Math.max(a,Math.min(c,x)),v=z-Math.max(b,Math.min(d,z)),l=Math.hypot(u,v)
        if(!l)return false
        if(l<r)return [x+u*(r/l-1),z+v*(r/l-1)]
      }
      return null
    }
  }
}
const town=district([[-20,-20,20,20,30],[90,-200,90.03,200,100]])
const roof=boardUp('heli',[1,1],65,0)
run(roof,8,{climb:-1},30,town)
assert(roof.landed&&roof.y===30)
run(roof,3,{climb:1},30,town)
assert(roof.y>55)
for(const kind of Object.keys(CRAFT)){
  for(const blocked of [false,true]){
    const r=boardUp(kind,[64,0],55,Math.PI/2)
    r.vx=CRAFT[kind].boost
    const w=blocked?{...town,hit:(...args)=>town.hit(...args)?false:null}:town
    let impact=0
    for(let i=0;i<10;i++){
      impact=Math.max(impact,flyStep(r,.15,{throttle:1,boost:true},w).crash)
      assert(r.pos[0]<=90-CRAFT[kind].clearance)
    }
    assert(impact>50)
  }
}
const legacy=boardUp('heli',[-180,256],0,0)
run(legacy,2,{climb:1},30,{...plain,bounds:[-3619,6775,-4846,6176]})
assert.deepEqual(legacy.pos,[-180,256])
const p=boardUp('plane',[0,0],0,0)
for(let i=0;i<600&&p.landed;i++)flyStep(p,1/60,{throttle:1,climb:1},plain)
assert(!p.landed&&p.v>=28&&p.v<29&&-p.pos[1]>70&&-p.pos[1]<150)
run(p,6,{throttle:1,climb:1})
assert(p.y>40)
run(p,8,{climb:-1})
assert(p.landed&&p.y===0&&p.v>20)
run(p,6,{throttle:-1})
assert(p.landed&&p.v===0)
run(p,2,{throttle:1,steer:1})
assert(p.landed&&p.heading>.5&&p.pos[0]>1)
const stall=boardUp('plane',[0,0],100,0)
run(stall,4,{climb:1})
assert(stall.stall===1&&stall.vy>=-7&&stall.y<85)

let seed=8297
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const city=district(Array.from({length:70},()=>{
  const x=rnd()*1100-550,z=rnd()*1100-550
  return [x,z,x+20,z+23,10+rnd()*120]
}))
city.bounds=[-600,-600,600,600]
city.ground=(x,z)=>5*Math.sin(x*.08)*Math.sin(z*.03)
for(const kind of Object.keys(CRAFT)){
  const r=boardUp(kind,[0,0],150,0)
  let input
  for(let i=0;i<60*600;i++){
    if(!(i%90))input={throttle:rnd()<.75?1:-1,steer:2*rnd()-1,climb:rnd()<.5?1:-1,boost:rnd()<.4}
    flyStep(r,1/60,input,city)
    const [x,z]=r.pos
    assert(Math.max(Math.abs(x),Math.abs(z))<=600&&r.y>=city.ground(x,z)&&r.y<=700)
    assert.equal(city.hit(x,z,r.y,CRAFT[kind].clearance),null)
    assert(r.y>=city.roof(x,z))
  }
}
console.log('Flight checks passed. Hover, ceiling, touchdown, wall sweep, rotation, taxi, stall and 600 seconds of random controls per aircraft.')
