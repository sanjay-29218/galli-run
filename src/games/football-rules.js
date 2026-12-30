// Five against five on Tundikhel, without a picture. The field's own metres: u across, v along,
// your side plays towards +v. Player 0 is you; 1 to 3 run with you, 4 is your keeper; 5 to 8
// and 9 are theirs. The ball is a real one: it rolls, slows, bounces and can be blocked.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot
export const W=30,L=46,GOAL=2.1,BAR=2.05,R=.11,TIME=180
export const levels=[
  {id:'easy',name:'After school',ne:'सजिलो',pace:3.9,think:.6,miss:.26,steal:1.35,reach:1.05,see:9},
  {id:'fair',name:'Tole team',ne:'ठिक्क',pace:4.75,think:.32,miss:.14,steal:2.3,reach:1.25,see:12},
  {id:'hard',name:'League boys',ne:'गाह्रो',pace:5.2,think:.2,miss:.09,steal:2.7,reach:1.55,see:15}
]
// Where each runs to when nothing calls: across, along (own goal -1, theirs 1), as shares.
const posts=[[0,.12],[-.62,.3],[.62,.3],[0,-.45]]
const mate={pace:4.9,think:.3,miss:.12,steal:1.7,reach:1.2,see:13}
export function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function newMatch({level=1,seed=1}={}){
  const men=[]
  for(let i=0;i<10;i++){
    const them=i>4,n=i%5,keeper=n===4
    men.push({i,them,keeper,you:!i,n,u:0,v:0,du:0,dv:0,face:them?Math.PI:0,run:0,act:null,t:0,wait:0,think:0,goal:[0,0],skill:them?levels[level]:mate})
  }
  const m={men,ball:{u:0,v:0,h:R,du:0,dv:0,dh:0,spin:0},owner:null,last:null,score:[0,0],left:TIME,extra:false,state:'kickoff',hold:1.1,
    first:0,events:[],roll:random(seed),level:levels[level],shots:[0,0],touch:0,immune:null,since:0}
  line(m,0);return m
}
// Everybody to their own half; `side` 0 (you) or 1 has the ball.
function line(m,side){
  for(const p of m.men){
    const [a,b]=p.keeper?[0,-.96]:posts[p.n],s=p.them?-1:1
    p.u=a*W/2*s*.8;p.v=(p.keeper?b:Math.min(-.12,-.55+b*.55))*L/2*s;p.du=p.dv=p.run=0;p.act=null;p.wait=0
    p.face=p.them?Math.PI:0
  }
  const k=m.men[side*5];k.u=side?.3:-.3;k.v=side?.75:-.75
  Object.assign(m.ball,{u:0,v:0,h:R,du:0,dv:0,dh:0});m.owner=null;m.last=k;m.first=side;m.state='kickoff';m.hold=1.1
}
// How the ball flies, bounces and rolls over dry, bumpy ground.
export function roll(b,dt){
  if(b.h>R+.001||b.dh>0){
    b.dh-=9.8*dt;const v=hyp(b.du,b.dv,b.dh),k=1-Math.min(.5,.012*v*dt);b.du*=k;b.dv*=k;b.dh*=k
    b.h+=b.dh*dt
    if(b.h<R){
      b.h=R;const hard=-b.dh
      b.dh=hard>1?hard*.56:0;b.du*=.8;b.dv*=.8
      if(hard>1.4)b.bounced=hard
    }
  }else{
    const v=hyp(b.du,b.dv),slow=(1.35+.035*v*v*.5)*dt
    if(v<=slow)b.du=b.dv=0;else{b.du*=1-slow/v;b.dv*=1-slow/v}
  }
  b.u+=b.du*dt;b.v+=b.dv*dt;b.spin+=hyp(b.du,b.dv)*dt/R
}
// The speed a pass along the ground needs to arrive still rolling.
export const passSpeed=d=>Math.sqrt(3.2*d+9)*(1+d*.006)+1
function strike(m,p,u,v,speed,lift,kind){
  const b=m.ball,d=hyp(u-b.u,v-b.v)||1
  b.du=(u-b.u)/d*speed;b.dv=(v-b.v)/d*speed;b.dh=lift;if(lift>0)b.h=Math.max(b.h,R+.01)
  m.owner=null;m.last=p;m.immune=p;m.since=0;p.act=kind;p.t=0;p.face=Math.atan2(b.du,b.dv);m.events.push([kind,p,speed])
}
const mates=(m,p)=>m.men.filter(q=>q.them===p.them&&q!==p),foes=(m,p)=>m.men.filter(q=>q.them!==p.them)
// How free the way from a to b is of the other side: 0 blocked, 1 open.
function open(m,p,a,b){
  const du=b[0]-a[0],dv=b[1]-a[1],d=hyp(du,dv)||1;let free=1
  for(const q of foes(m,p)){
    const t=clamp(((q.u-a[0])*du+(q.v-a[1])*dv)/(d*d),0,1)
    if(t<.06)continue
    const off=hyp(q.u-a[0]-du*t,q.v-a[1]-dv*t);free=Math.min(free,clamp((off-.35)/(.7+t*d*.11),0,1))
  }
  return free
}
export function pass(m,p,face,miss=0){
  let best=null,score=-9
  for(const q of mates(m,p)){
    const du=q.u-p.u,dv=q.v-p.v,d=hyp(du,dv);if(d<2.5)continue
    // Into the run, not to the heel.
    const t=d/11,at=[clamp(q.u+q.du*t*.8,-W/2+1,W/2-1),clamp(q.v+q.dv*t*.8,-L/2+1,L/2-1)]
    const to=face==null?0:Math.cos(Math.atan2(at[0]-p.u,at[1]-p.v)-face)
    const ahead=(p.them?-1:1)*(at[1]-p.v)/L
    const s=(face==null?ahead*1.5:to*2.6+ahead*.3)+open(m,p,[p.u,p.v],at)*1.5-Math.abs(d-11)*.03-(q.keeper?.9:0)
    if(s>score){score=s;best=[at,d,q]}
  }
  if(!best)return null
  const [at,d,q]=best,e=(m.roll()-.5)*2*miss*d*.55
  const du=at[0]-p.u,dv=at[1]-p.v
  // A crowded way is played over their heads.
  const lift=open(m,p,[p.u,p.v],at)<.3&&d>8?3.6:0
  strike(m,p,at[0]+dv/d*e,at[1]-du/d*e,lift?d/(2*lift/9.8)*1.02:passSpeed(d),lift,'pass')
  m.to=q;return q
}
// `power` 0 to 1 as held. You aim where you look; the goal pulls a little when you nearly face it.
export function shoot(m,p,face,power=.6,miss=.05){
  const s=p.them?-1:1,gv=s*L/2,keeper=m.men[p.them?4:9]
  let u
  if(face==null){u=(keeper.u>0?-1:1)*(GOAL-.45)}
  else{
    const c=Math.cos(face)*s
    u=c>.25?p.u+Math.tan(Math.atan2(Math.sin(face),c))*Math.abs(gv-p.v):p.u+Math.sin(face)*30
    if(c<=.25){strike(m,p,u,p.v+Math.cos(face)*30,9+13*power,power*3.4,'shot');return}
    const side=Math.abs(u)<.35?Math.sign(-keeper.u||1):Math.sign(u),mark=side*(GOAL-.4)
    if(Math.abs(u)<6)u+=(mark-u)*.62
  }
  const d=hyp(u-p.u,gv-p.v),speed=11+13*power,t=d/speed
  u+=(m.roll()-.5)*2*(miss+power*power*.05)*d*.62
  const lift=clamp((.3+power*1.15+m.roll()*.35*(1+power))/t+4.9*t-R/t,0,7)
  strike(m,p,u,gv,speed,power<.25?0:lift,'shot');m.shots[+p.them]++
}
function steer(p,u,v,pace,dt){
  const du=u-p.u,dv=v-p.v,d=hyp(du,dv),want=Math.min(pace,d*3.2),k=1-Math.exp(-dt*6.5)
  p.du+=((d>.05?du/d*want:0)-p.du)*k;p.dv+=((d>.05?dv/d*want:0)-p.dv)*k
}
// The way the ball will have gone when one could be there: run to that, not to where it is.
function meet(m,p,pace){
  const b=m.ball;let u=b.u,v=b.v,du=b.du,dv=b.dv
  for(let t=0;t<2.4;t+=.12){
    const s=hyp(du,dv);if(hyp(u-p.u,v-p.v)<pace*t+.6&&b.h+b.dh*t-4.9*t*t<1.5)break
    const k=1-Math.min(1,.16/(s||1));du*=k;dv*=k;u+=du*.12;v+=dv*.12
  }
  return [clamp(u,-W/2,W/2),clamp(v,-L/2,L/2),hyp(u-p.u,v-p.v)]
}
function brain(m,p,dt,chaser){
  const s=p.them?-1:1,b=m.ball,k=p.skill,o=m.owner,own=o===p
  p.think-=dt
  if(p.keeper){
    const danger=o?o.them!==p.them:b.dv*s<0,near=s*(b.v+s*L/2)
    if(own){p.wait-=dt;if(p.wait<0)pass(m,p,null,k.miss);steer(p,p.u,p.v,0,dt);return}
    // Out to a loose ball in front of the goal, else between it and the goal.
    if(!o&&near<6&&Math.abs(b.u)<6&&hyp(b.du,b.dv)<6&&hyp(b.u-p.u,b.v-p.v)<4.5){const q=meet(m,p,k.pace);steer(p,q[0],q[1],k.pace,dt);return}
    let u=clamp(b.u*.24,-GOAL*.75,GOAL*.75)
    // A shot is read late by the weak and early by the strong.
    if(danger&&!o&&b.dv*s<-5&&m.since>k.think*.75){const t=(-s*L/2-b.v)/b.dv;if(t>0&&t<1.3)u=clamp(b.u+b.du*t,-GOAL-.3,GOAL+.3)}
    steer(p,u,-s*(L/2-.6-clamp((14-near)*.08,0,.9)),k.pace*(danger?.86:.7),dt);return
  }
  if(own){
    const goal=hyp(p.u,s*L/2-p.v),free=open(m,p,[p.u,p.v],[clamp(-p.u*.2,-1,1),s*L/2])
    let near=99;for(const q of foes(m,p))if(!q.keeper)near=Math.min(near,hyp(q.u-p.u,q.v-p.v))
    if(p.think<=0){
      p.think=k.think*(.6+m.roll())
      if(goal<k.see*1.12&&(free>.42||goal<6.5)&&m.roll()<.75){shoot(m,p,null,.42+m.roll()*.4,k.miss);return}
      if(near<2.4&&m.roll()<.72||m.roll()<.035){if(pass(m,p,null,k.miss))return}
      // Round whoever stands in the way.
      let best=-9
      for(let i=-3;i<=3;i++){
        const a=i*.5,at=[p.u+Math.sin(a)*5,p.v+Math.cos(a)*5*s]
        if(Math.abs(at[0])>W/2-1||at[1]*s>L/2-1)continue
        const w=open(m,p,[p.u,p.v],at)*1.7+Math.cos(a)*.9-Math.abs(at[0])/W*(goal<16?1.6:.4)
        if(w>best){best=w;p.goal=at}
      }
    }
    steer(p,p.goal[0],p.goal[1],k.pace*.9,dt);return
  }
  if(chaser===p&&(!o||o.them!==p.them)||m.to===p&&!o){
    if(o){const c=hyp(o.u-p.u,o.v-p.v);steer(p,b.u,b.v-s*Math.min(1,c*.2),k.pace*1.03,dt)}
    else{const q=meet(m,p,k.pace);steer(p,q[0],q[1],k.pace*1.04,dt)}
    return
  }
  // The shape of the side moves with the ball and spreads when it has it.
  const [a,c]=posts[p.n],ours=o?o.them===p.them:m.last?.them===p.them
  let u=a*W/2*s*(ours?1.05:.7)+b.u*.28,v=(c*L*.5+b.v*s*.62+(ours?3.5:-3.5))*s
  if(!ours){
    // Stand on the goal side of the one who is free.
    let q=null,d=9;for(const f of foes(m,p))if(!f.keeper&&f!==o){const e=hyp(f.u-u,f.v-v);if(e<d){d=e;q=f}}
    if(q){u+=(q.u*.92-u)*.6;v+=(q.v-s*1.6-v)*.6}
  }
  if(p.think<=0){p.think=k.think;p.goal=[clamp(u,-W/2+1,W/2-1),clamp(v,-L/2+3,L/2-3)]}
  steer(p,p.goal[0],p.goal[1],k.pace*.84,dt)
}
// `you` is {u,v,du,dv,face,moving}; `act` is {pass, shoot: power or null, tackle}.
export function step(m,dt,you,act={}){
  const b=m.ball,me=m.men[0]
  if(you){me.du=you.du;me.dv=you.dv;me.u=you.u;me.v=you.v;me.face=you.face}
  for(const p of m.men){p.t+=dt;if(p.act&&p.t>(p.act==='dive'?.9:.55))p.act=null;p.run=hyp(p.du,p.dv)}
  if(m.state==='over')return
  if(m.state==='kickoff'||m.state==='goal'){
    m.hold-=dt;if(m.state==='goal'){
      // The net takes the pace out of it and lets it drop.
      roll(b,dt);const s=Math.sign(b.v)
      if(Math.abs(b.v)>L/2+1.4){b.v=s*(L/2+1.4);b.dv*=-.12;b.du*=.3}
      if(Math.abs(b.v)<L/2+.2){b.v=s*(L/2+.2);b.dv=0}
      if(Math.abs(b.u)>GOAL-.15){b.u=Math.sign(b.u)*(GOAL-.15);b.du*=-.12}
    }
    if(m.hold<=0){
      if(m.state==='goal'){line(m,m.first);m.events.push(['line',m.first])}
      else{m.state='play';m.events.push(['whistle'])}
    }
    return
  }
  m.left-=dt;m.since+=dt
  if(m.left<=0){
    if(m.score[0]===m.score[1]&&!m.extra){m.extra=true;m.left=60;m.events.push(['extra'])}
    else{m.left=0;m.state='over';m.events.push(['over',...m.score]);return}
  }
  if(m.owner)m.immune=null
  // One of each side goes for the ball. Yours leave it to you when you are the nearest.
  const chase=side=>{let q=null,d=1e9;for(const p of m.men)if(p.them===side&&!p.keeper){const e=hyp(p.u-b.u,p.v-b.v)+(p.you?.8:0);if(e<d){d=e;q=p}}return q}
  const ours=chase(false),theirs=chase(true)
  for(const p of m.men){
    if(p.you&&you)continue
    if(p.stun>0){p.stun-=dt;p.du*=.86;p.dv*=.86}else brain(m,p,dt,p.them?theirs:ours)
    p.u+=p.du*dt;p.v+=p.dv*dt
    if(hyp(p.du,p.dv)>.5&&!p.act)p.face=Math.atan2(p.du,p.dv)
    else if(!p.act)p.face=Math.atan2(b.u-p.u,b.v-p.v)
  }
  // Nobody stands inside anybody.
  for(let i=0;i<10;i++)for(let j=0;j<i;j++){
    const p=m.men[i],q=m.men[j],du=p.u-q.u,dv=p.v-q.v,d=hyp(du,dv)
    if(d>.62||d<1e-6)continue
    const k=(.62-d)/d*(q.you&&you?1:.5);p.u+=du*k;p.v+=dv*k;if(!(q.you&&you)){q.u-=du*k;q.v-=dv*k}
  }
  const o=m.owner
  if(o){
    // The ball is pushed ahead with every other stride and caught up with.
    const run=hyp(o.du,o.dv),ahead=.42+.075*run+.13*Math.sin(m.touch+=dt*(3+run*1.25))*Math.min(1,run/3)
    const fu=run>.6?o.du/run:Math.sin(o.face),fv=run>.6?o.dv/run:Math.cos(o.face)
    const u=o.u+fu*ahead,v=o.v+fv*ahead,k=1-Math.exp(-dt*13)
    const pu=b.u,pv=b.v
    b.u+=(u-b.u)*k;b.v+=(v-b.v)*k;b.h+=(R-b.h)*k;b.dh=0;b.du=(b.u-pu)/dt;b.dv=(b.v-pv)/dt;b.spin+=hyp(b.du,b.dv)*dt/R
    if(o.you&&you){
      if(act.shoot!=null)shoot(m,o,o.face,act.shoot,.035)
      else if(act.pass)pass(m,o,o.face,.03)
    }
    // Tackles: whoever gets a foot to the ball from in front has a chance each moment.
    if(m.owner===o)for(const q of foes(m,o)){
      if(q.stun>0||q.you&&!act.tackle)continue
      const d=hyp(q.u-b.u,q.v-b.v)
      if(d>(q.you?1.45:.85))continue
      const chance=q.you?.8:q.skill.steal*dt*(o.keeper?0:1)
      if(m.roll()<chance){
        q.act='tackle';q.t=0;o.stun=.45;m.events.push(['tackle',q])
        m.owner=q;m.last=q;q.wait=.5;q.think=.25;break
      }else if(q.you){q.act='tackle';q.t=0;m.events.push(['missed',q])}
    }
  }else{
    b.bounced=0;roll(b,dt)
    if(b.bounced)m.events.push(['bounce',b.bounced])
    // A mate has nothing to do with the ball: your call for it is remembered for a moment.
    for(const p of m.men){
      if(p===m.immune&&m.since<.42||p.stun>0||m.owner)continue
      const d=hyp(p.u-b.u,p.v-b.v),speed=hyp(b.du,b.dv),s=p.them?-1:1
      if(p.keeper){
        const shot=speed>7&&b.dv*s<0,reach=shot?p.skill.reach:1
        if(d<reach&&b.h<(shot?1.95:2.2)){
          // Fast and far from the body is the hardest.
          const hold=1-clamp((speed-9)/17,0,.62)-clamp(d-.7,0,1)*.42
          if(!shot||m.roll()<hold+.12){m.owner=p;m.last=p;p.wait=.8+m.roll()*.6;if(shot){p.act='dive';p.t=0;p.side=Math.sign(b.u-p.u)||1;m.events.push(['save',p])}}
          else if(m.roll()<.5){b.du=(b.u-p.u)*5+(m.roll()-.5)*5;b.dv=s*(2+m.roll()*4);b.dh=2+m.roll()*2;m.last=p;m.immune=p;m.since=0;p.act='dive';p.t=0;p.side=Math.sign(b.u-p.u)||1;m.events.push(['parry',p])}
          else{m.immune=p;m.since=0}
        }
      }else if(d<.72&&b.h<1.15){
        // A hard ball is not killed by everybody.
        if(speed>15&&m.roll()<.55&&!p.you){b.du*=-.2;b.dv*=-.2;b.dh=1.5;m.last=p;m.immune=p;m.since=0;m.events.push(['block',p])}
        else{m.owner=p;m.last=p;p.think=p.skill.think*.7;if(m.to===p)m.to=null;m.events.push(['take',p])}
      }
    }
  }
  // Asking a mate for the ball.
  if(act.pass&&m.owner&&!m.owner.them&&!m.owner.you&&you){
    const q=m.owner,d=hyp(me.u-q.u,me.v-q.v),t=d/11
    strike(m,q,me.u+me.du*t,me.v+me.dv*t,passSpeed(d),0,'pass');m.to=me
  }
  // Posts, bar, goals and the lines.
  if(Math.abs(b.v)>L/2){
    const side=b.v>0?1:-1
    if(Math.abs(b.u)<GOAL&&b.h<BAR){
      const us=side>0;m.score[us?0:1]++;m.first=us?1:0;m.state='goal';m.hold=2.6;m.owner=null
      m.events.push(['goal',us,m.last]);if(m.extra){m.state='over';m.events.push(['over',...m.score])}
      return
    }
    if(Math.abs(Math.abs(b.u)-GOAL)<.12&&b.h<BAR||Math.abs(b.u)<GOAL&&Math.abs(b.h-BAR)<.12){
      b.v=side*(L/2-.02);b.dv*=-.55;b.du+=(m.roll()-.5)*4;m.owner=null;m.events.push(['post']);return
    }
    // The keeper of that end plays it out, or the other side when a defender put it over.
    const own=side<0?4:9,k=m.men[own];b.u=k.u;b.v=side*(L/2-1.4);k.v=side*(L/2-1);settle(m,k)
  }else if(Math.abs(b.u)>W/2){
    // Out at the side: the nearest of the others has it, and the rest give him room.
    const them=!(m.last?.them);let q=null,d=1e9
    for(const p of m.men)if(p.them===them&&!p.keeper&&!(p.you&&you)){const e=hyp(p.u-b.u,p.v-b.v);if(e<d){d=e;q=p}}
    b.u=Math.sign(b.u)*(W/2-.3);q.u=b.u;q.v=b.v;settle(m,q)
    for(const p of foes(m,q))if(!(p.you&&you)&&hyp(p.u-q.u,p.v-q.v)<4)p.stun=.7
  }
}
function settle(m,p){
  Object.assign(m.ball,{h:R,du:0,dv:0,dh:0});m.owner=p;m.last=p;p.wait=.9;p.think=.7;p.du=p.dv=0;m.to=null;m.events.push(['out',p])
}
export const result=m=>({us:m.score[0],them:m.score[1],won:m.score[0]>m.score[1]})
export const better=(old,now)=>!old||now.us-now.them>old.us-old.them||now.us-now.them===old.us-old.them&&now.us>old.us
