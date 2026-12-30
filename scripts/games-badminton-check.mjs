// The rally without a page: a shuttle falls like one, shots land where they are meant to and
// clear the net, games end, and a careful player beats the easy one more often than the hard one.
import assert from 'node:assert/strict'
import {newRally,step,fall,aim,hit,quality,better,W,L,NET,FALL} from '../src/games/badminton-rules.js'
{
  const s={u:0,v:0,h:60,du:0,dv:0,dh:0};for(let i=0;i<300;i++)fall(s,1/60);assert(Math.abs(-s.dh-FALL)<.2,'falls at '+-s.dh)
  for(const [kind,h,from,to] of [['high',1.6,-5,5.6],['high',.6,-2,5.5],['drop',1.7,-4,1.9],['smash',2.6,-3.2,4.6],['drive',1.6,-4,5.3]]){
    const r=newRally();Object.assign(r.shuttle,{u:0,v:from,h});hit(r,0,kind,1,to);const s=r.shuttle;let over=null,prev
    while(s.h>0){prev=s.v;fall(s,1/120);if(prev<0&&s.v>=0)over=s.h}
    assert(over>NET-.01,kind+' over the net at '+over);assert(Math.hypot(s.u-1,s.v-to)<.45,kind+' lands '+s.u.toFixed(2)+','+s.v.toFixed(2)+' for 1,'+to)
  }
}
const rate=[]
for(const level of [0,1,2]){
  let won=0,rallies=0,longest=0;const n=16
  for(let g=0;g<n;g++){
    const r=newRally({level,seed:g*13+level}),me={u:.6,v:-4.4};let i=0
    while(r.state!=='over'&&i<60*900){
      const s=r.shuttle,to=r.by===1&&r.since>.3&&r.land&&r.state==='play'?r.land.contact:[0,-4],d=Math.hypot(to[0]-me.u,to[1]-me.v)||1,v=Math.min(4.2,d*6)/60
      me.u+=(to[0]-me.u)/d*v;me.v=Math.min(-.6,me.v+(to[1]-me.v)/d*v)
      const act={side:r.them.u>0?-1:1}
      if(r.state==='serve'&&!r.serve)act.high=r.roll()<.03
      else if(r.by===1&&s.v<0&&s.dh<0&&s.h<2&&quality(s,me)>.5)act[s.h>1.95?'fast':'high']=r.roll()<.2
      step(r,1/60,me,act);i++;assert(Number.isFinite(s.u+s.v+s.h));for(const e of r.events.splice(0))if(e[0]==='point')rallies++
    }
    assert.equal(r.state,'over');won+=r.score[0]>r.score[1];longest=Math.max(longest,r.longest)
  }
  rate.push(won/n);console.log('level',level,'won',won,'of',n,'rallies a game',(rallies/n).toFixed(1),'longest',longest)
}
assert(rate[0]>=.6&&rate[0]>rate[2]+.15,'levels '+rate);assert(better({us:7,them:3,rally:5},{us:7,them:3,rally:9}))
console.log('Badminton holds.')
