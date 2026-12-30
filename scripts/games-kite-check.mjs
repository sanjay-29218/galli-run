// The kites without a page: pulling flies them where the nose points, letting go turns them, all
// stay in the sky, a running line beats a resting one, and masters are harder than children.
import assert from 'node:assert/strict'
import {newSky,step,apart,SPOOL,TIME,NEAR,FAR} from '../src/games/kite-rules.js'
{
  const s=newSky({level:0,seed:2});const y=s.flyers[0],h=y.el;for(let i=0;i<60;i++)step(s,1/60,{pull:1});assert(y.el>h+.08,'a pull does not climb')
  const n=y.nose;for(let i=0;i<40;i++)step(s,1/60,{turn:1});assert(y.nose>n+.8,'the nose does not turn');const a=y.az;for(let i=0;i<50;i++)step(s,1/60,{pull:1});assert(y.az>a+.03,'it does not go to the right')
  const d=apart({home:[0,0,0],x:10,y:0,z:0},{home:[5,3,-5],x:5,y:3,z:5});assert(Math.abs(d.d-3)<1e-9&&Math.abs(d.p-.5)<1e-9)
}
const table=[]
for(const style of ['lazy','good'])for(const level of [0,2]){
  let cuts=0,lost=0,touch=0;const n=8
  for(let g=0;g<n;g++){
    const s=newSky({level,seed:g*5+3});let i=0
    while(s.state!=='over'&&i++<60*400){
      const y=s.flyers[0];let act={}
      if(style==='good'){
        const f=s.flyers.filter(f=>f.i&&!f.cut).sort((a,b)=>apart(y,a).d-apart(y,b).d)[0]
        if(s.touching)act=Math.sin(s.clock*2)>0?{pull:1}:{give:true}
        else if(f){const px=f.home[0]+(f.x-f.home[0])*.75,py=f.home[1]+(f.y-f.home[1])*.75,pz=f.home[2]+(f.z-f.home[2])*.75,da=Math.atan2(Math.sin(Math.atan2(px,-pz)-y.az),Math.cos(Math.atan2(px,-pz)-y.az)),de=Math.atan2(py-1.2,Math.hypot(px,pz))-y.el,e=Math.atan2(Math.sin(Math.atan2(da,de)-y.nose),Math.cos(Math.atan2(da,de)-y.nose));act=Math.abs(e)<.4?{pull:.8,turn:0,}:{turn:Math.sign(e)};if(y.len<70&&!act.pull)act.give=true}
      }
      step(s,1/60,act);if(s.touching)touch++
      for(const f of s.flyers){assert(Number.isFinite(f.x+f.y+f.z));if(!f.cut)assert(f.y>f.home[1]&&f.len>=NEAR&&f.len<=FAR)}
      s.events.length=0
    }
    assert(s.state==='over'&&s.lost<=SPOOL&&s.clock<=TIME+.1);cuts+=s.cuts;lost+=s.lost
  }
  table.push([cuts/n,lost/n]);console.log(style,'level',level,'cuts',(cuts/n).toFixed(1),'lost',(lost/n).toFixed(1),'seconds in touch',(touch/n/60).toFixed(0))
}
assert(table[2][0]>table[0][0]+1,'flying well is not worth it');assert(table[2][1]<table[3][1]+.01,'masters cut no more');assert(table[2][0]>=2)
console.log('Kites hold.')
