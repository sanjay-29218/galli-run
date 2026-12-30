// A rally over a net in a courtyard, without a picture. The court's own metres: u across, v along,
// you stand at v<0. A shuttle is nearly all drag: it leaves fast and falls almost straight.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot
export const W=5.18,L=13.4,NET=1.55,WIN=7,FALL=6.8
const K=9.8/(FALL*FALL)
export const levels=[
  {id:'easy',name:'Kanchhi',ne:'सजिलो',pace:2.9,react:.42,miss:.3,smash:.1,reach:1.35,wide:.45},
  {id:'fair',name:'Binod dai',ne:'ठिक्क',pace:3.8,react:.28,miss:.17,smash:.32,reach:1.5,wide:.7},
  {id:'hard',name:'Asmita, district team',ne:'गाह्रो',pace:4.7,react:.16,miss:.1,smash:.62,reach:1.65,wide:.9}
]
export function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function fall(s,dt){
  const v=hyp(s.du,s.dv,s.dh),k=1-Math.min(.6,K*v*dt)
  s.du*=k;s.dv*=k;s.dh=s.dh*k-9.8*dt
  s.u+=s.du*dt;s.v+=s.dv*dt;s.h+=s.dh*dt
}
// The speed at which a shuttle hit at `angle` from height `h` comes down after `d` metres.
// Also how high it is when it passes `net` metres.
export function aim(h,d,angle,net){
  const c=Math.cos(angle),si=Math.sin(angle)
  let lo=1,hi=95,over=0,time=0
  for(let n=0;n<17;n++){
    const speed=(lo+hi)/2;let x=0,y=h,vx=c*speed,vy=si*speed,t=0;over=null
    while(y>0&&t<5){const v=hyp(vx,vy),k=1-Math.min(.6,K*v*.012);vx*=k;vy=vy*k-9.8*.012;x+=vx*.012;y+=vy*.012;t+=.012;if(over==null&&x>=net)over=y}
    time=t;if(x<d)lo=speed;else hi=speed
  }
  return {speed:hi,over:over??0,time}
}
// high: far and over the head. drop: just over the net. smash: steep and fast. drive: flat.
const angles={high:[.95,.8,1.1],drop:[.35,.55,.8,1],smash:[-.24,-.16,-.08,0,.1],drive:[.12,.22,.35,.5]}
export function hit(r,side,kind,tu,tv){
  const s=r.shuttle,d=hyp(tu-s.u,tv-s.v)||1,net=Math.abs(s.v)/Math.abs(tv-s.v)*d
  let best=null
  for(const a of angles[kind]){const q=aim(s.h,d,a,net);best={...q,a};if(q.over>NET+(kind==='smash'?.05:.14))break}
  const c=Math.cos(best.a)*best.speed
  s.du=(tu-s.u)/d*c;s.dv=(tv-s.v)/d*c;s.dh=Math.sin(best.a)*best.speed
  r.by=side;r.shots++;r.since=0;r.land=landing(s);r.events.push([kind,side,best.speed]);return best
}
export function landing(s){
  const q={...s};let t=0,contact=null
  while(q.h>0&&t<6){fall(q,.016);t+=.016;if(q.dh<0&&!contact&&q.h<1.75)contact=[q.u,q.v,t]}
  return {u:q.u,v:q.v,t,contact:contact??[q.u,q.v,t]}
}
export function newRally({level=1,seed=1}={}){
  const r={level:levels[level],roll:random(seed),score:[0,0],serve:0,shots:0,longest:0,state:'serve',hold:1,by:0,since:0,point:null,
    you:{u:.6,v:-4.4,swing:9,wait:0},them:{u:-.6,v:4.4,du:0,dv:0,swing:9,think:0,goal:[0,4.2]},shuttle:{u:0,v:0,h:1,du:0,dv:0,dh:0},land:null,events:[]}
  ready(r);return r
}
function ready(r){
  const s=r.shuttle,p=r.serve?r.them:r.you
  r.state='serve';r.hold=r.serve?1.15:1e9;r.shots=0;Object.assign(s,{du:0,dv:0,dh:0});r.land=null
  if(r.serve){r.them.u=-.6;r.them.v=2.7}
  s.u=p.u+.3;s.v=p.v+(r.serve?-.35:.35);s.h=1.02
}
const inside=(u,v)=>Math.abs(u)<=W/2+.04&&Math.abs(v)<=L/2+.04
function score(r,side,why){
  r.score[side]++;r.longest=Math.max(r.longest,r.shots);r.state='point';r.hold=1.35;r.point=side;r.serve=side
  r.events.push(['point',side,why])
  if(r.score[side]>=WIN){r.state='over';r.events.push(['over',...r.score])}
}
// Good, early or late: how far the swing was from the best moment decides how true the shot is.
export function quality(s,p){
  const d=hyp(s.u-p.u,s.v-p.v),reach=1.95
  if(d>reach||s.h>2.85||s.h<.12)return 0
  return clamp(1.25-d/reach*.55-Math.abs(s.h-1.75)*.22,.3,1)
}
export function step(r,dt,you,act={}){
  const {you:p,them:q,shuttle:s,level}=r
  if(you){p.u=you.u;p.v=you.v}
  p.swing+=dt;q.swing+=dt;p.wait=Math.max(0,p.wait-dt);r.since+=dt
  if(r.state==='over')return
  if(r.state==='point'){
    if(s.h>.03){fall(s,dt);if(s.h<.03)Object.assign(s,{h:.03,du:0,dv:0,dh:0})}
    if((r.hold-=dt)<0){ready(r);r.events.push(['ready',r.serve])}
    walk(q,0,3.9,2.4,dt);return
  }
  if(r.state==='serve'){
    r.hold-=dt
    if(r.serve){walk(q,-.6,2.7,3,dt);s.u=q.u+.3;s.v=q.v-.35;s.h=1.02;if(r.hold<0){r.state='play';q.swing=0;hit(r,1,'high',(r.roll()-.5)*2.6,-4.6-r.roll()*1.2)}}
    else{
      walk(q,0,4,3,dt);s.u=p.u+.3;s.v=p.v+.35;s.h=1.02
      if(act.high||act.fast){r.state='play';p.swing=0;p.wait=.3;const w=act.side??0;hit(r,0,act.fast?'drop':'high',w*1.9,act.fast?2.6:5.2);q.think=level.react}
    }
    return
  }
  const before=s.v;fall(s,dt)
  // Through the net or into it.
  if(Math.sign(before)!==Math.sign(s.v)&&before){
    if(s.h<NET-.02&&s.h>0){s.v=before;s.dv*=-.05;s.du*=.2;r.events.push(['net',r.by]);score(r,1-r.by,'net');return}
  }
  if(s.h<=.03){s.h=.03;const ok=inside(s.u,s.v)&&(s.v>0)!==(r.by===1);score(r,ok?r.by:1-r.by,ok?'in':'out');return}
  // You. A swing at nothing costs a moment.
  if((act.high||act.fast)&&!p.wait){
    p.swing=0;p.wait=.34
    const w=r.by===1&&s.v<.25?quality(s,p):0
    if(w){
      const wild=(1-w)*1.5,side=act.side??0,e=()=>(r.roll()-.5)*2*wild
      const smash=act.fast&&s.h>1.95,kind=act.fast?smash?'smash':s.v>-3.4||act.deep<0?'drop':'drive':act.deep<0?'drop':'high'
      // Stretched for, it comes up short, and short is what the other one is waiting for.
      const v=kind==='drop'?1.9:kind==='smash'?4.6:kind==='drive'?5.3:5.6-(1-w)*3.4
      hit(r,0,kind,side*2.05+e()*.7,Math.max(.7,v+e()*.75));q.think=level.react*(smash?1.15:1);r.true=w;r.events.push(['clean',w])
    }else r.events.push(['air'])
  }
  // The other one: reads the shot after a moment, runs there, and swings when it is in reach.
  if(r.by===0&&r.since<=dt)r.plan=r.roll()<level.smash+(r.land.v<4?.25:0)
  if((q.think-=dt)<0)q.goal=r.by===0&&r.land?r.land.contact:[r.shuttle.u*.12,4]
  walk(q,q.goal[0],Math.max(.7,q.goal[1]+(r.by===0?.25:0)),level.pace,dt)
  if(r.by===0&&s.v>.12&&q.think<0){
    const d=hyp(s.u-q.u,s.v-q.v),out=r.land&&!inside(r.land.u,r.land.v)&&(Math.abs(r.land.u)>W/2+.3||r.land.v>L/2+.3)
    // Lets go what flies out, if they see it.
    if(out&&r.roll()<.93)return
    if(d<level.reach&&s.h<2.55&&(s.dh<0||s.h>1.2)&&s.h>.15&&(r.plan||s.h<1.7)){
      q.swing=0
      const hard=clamp(d/level.reach*.6+(r.since<.75?.5:0)+r.shots*.03,0,2)
      if(r.roll()<level.miss*(.35+hard)){
        // A mishit: into the net or too long.
        if(r.roll()<.5){s.dv=-3;s.du*=.2;s.dh=1.2;r.by=1;r.land=landing(s);r.events.push(['drop',1,4])}
        else hit(r,1,'high',(r.roll()-.5)*W*1.25,-L/2-.5-r.roll())
        r.missed=true;return
      }
      const away=p.u>0?-1:1,tu=(r.roll()<level.wide?away:-away)*(.6+r.roll()*1.45)
      if(s.h>1.95&&r.plan)hit(r,1,'smash',tu*.95,-3.4-r.roll()*2)
      else if(r.roll()<.28*level.wide+.1)hit(r,1,'drop',tu*.8,-1.7-r.roll()*.8)
      else hit(r,1,'high',tu,-4.4-r.roll()*1.7)
    }
  }
}
function walk(q,u,v,pace,dt){
  const du=clamp(u,-W/2-.8,W/2+.8)-q.u,dv=clamp(v,.6,L/2+1)-q.v,d=hyp(du,dv),want=Math.min(pace,d*5),k=1-Math.exp(-dt*9)
  q.du+=((d>.04?du/d*want:0)-q.du)*k;q.dv+=((d>.04?dv/d*want:0)-q.dv)*k;q.u+=q.du*dt;q.v+=q.dv*dt
}
export const result=r=>({us:r.score[0],them:r.score[1],won:r.score[0]>r.score[1],rally:r.longest})
export const better=(old,now)=>!old||now.us-now.them>old.us-old.them||now.us-now.them===old.us-old.them&&now.rally>old.rally
