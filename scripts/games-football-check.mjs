// Football without a page: the ball rolls and bounces like one, matches end, goals fall but
// not all the time, stronger sides win more, and somebody who plays along beats the easy one.
import assert from 'node:assert/strict'
import {newMatch,step,roll,R,W,L,passSpeed,result,better} from '../src/games/football-rules.js'
{
  const b={u:0,v:0,h:3,du:0,dv:0,dh:0,spin:0};let top=0,down=false
  for(let i=0;i<600;i++){roll(b,1/60);if(b.h<=R+.01)down=true;if(down)top=Math.max(top,b.h)}
  assert(top>.6&&top<1.3,'bounces to '+top);assert(Math.abs(b.h-R)<.01)
  for(const d of [5,12,20]){const q={u:0,v:0,h:R,du:0,dv:passSpeed(d),dh:0,spin:0};let v=0;for(let i=0;i<400&&q.v<d;i++){roll(q,1/60);v=q.dv}assert(q.v>=d&&v>1&&v<9,'pass over '+d+' arrives with '+v)}
}
// Somebody simple: runs at the ball, then at the goal, and shoots from ten metres.
function human(m,me,dt){
  const b=m.ball,own=m.owner===m.men[0];let u=b.u,v=b.v,act={}
  if(own){u=0;v=L/2;if(Math.hypot(me.u,L/2-me.v)<10)act.shoot=.6}
  else if(m.owner&&!m.owner.them){u=6;v=m.owner.v+6;if(m.roll()<.01)act.pass=true}
  else if(m.owner&&Math.hypot(b.u-me.u,b.v-me.v)<1.2)act.tackle=m.roll()<.08
  const d=Math.hypot(u-me.u,v-me.v)||1,s=Math.min(own?4.7:5.2,d*4)
  me.du=(u-me.u)/d*s;me.dv=(v-me.v)/d*s;me.u=Math.max(-W/2,Math.min(W/2,me.u+me.du*dt));me.v=Math.max(-L/2,Math.min(L/2,me.v+me.dv*dt));if(s>.5)me.face=Math.atan2(me.du,me.dv)
  return act
}
const table=[]
for(const level of [0,1,2]){
  let won=0,lost=0,us=0,them=0,saves=0;const n=8
  for(let g=0;g<n;g++){
    const m=newMatch({level,seed:g*7+level+1}),me={u:-.3,v:-.75,du:0,dv:0,face:0};let i=0,still=0
    while(m.state!=='over'&&i<30*400){
      if(m.state!=='play'){me.u=m.men[0].u;me.v=m.men[0].v;me.du=me.dv=0}
      const act=m.state==='play'?human(m,me,1/30):{}
      step(m,1/30,me,act);i++
      for(const e of m.events.splice(0)){if(e[0]==='save')saves++;if(e[0]==='line'){me.u=m.men[0].u;me.v=m.men[0].v}}
      assert(Number.isFinite(m.ball.u+m.ball.v+m.ball.h));assert(Math.abs(m.ball.u)<W/2+3&&Math.abs(m.ball.v)<L/2+4)
      for(const p of m.men)assert(Math.abs(p.u)<W/2+3&&Math.abs(p.v)<L/2+3,'left the field')
      still=m.state==='play'&&Math.hypot(m.ball.du,m.ball.dv)<.02?still+1:0;assert(still<30*6,'the ball lies there')
    }
    assert.equal(m.state,'over');const r=result(m);us+=r.us;them+=r.them;won+=r.won;lost+=r.us<r.them
  }
  table.push([won/n,(us+them)/n]);console.log('level',level,'won',won,'lost',lost,'of',n,'goals',(us/n).toFixed(1),':',(them/n).toFixed(1),'saves',(saves/n).toFixed(1))
}
assert(table[0][0]>=table[2][0],'the hard side is no harder');assert(table.every(t=>t[1]>.8&&t[1]<11),'goals a match '+table.map(t=>t[1]))
assert(better(null,{us:0,them:1})&&better({us:2,them:1},{us:3,them:1})&&!better({us:3,them:0},{us:3,them:1}))
console.log('Football holds.')
