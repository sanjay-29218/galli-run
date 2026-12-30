// Kite fighting from a roof, without a picture. Metres round your own roof: x east, y up, z south.
// A Nepali changa goes where its nose points while you pull, and turns, drifts and sinks while you
// let go. Two lines that touch saw at each other; the one that runs faster cuts. Then: chet!
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hyp=Math.hypot
export const TIME=180,SPOOL=3,NEAR=22,FAR=95
export const levels=[
  {id:'easy',name:'Kids of the tole',ne:'सजिलो',rivals:2,skill:.45,line:.8,bold:.35,touch:3.4},
  {id:'fair',name:'Jhochhen roofs',ne:'ठिक्क',rivals:3,skill:.7,line:1,bold:.6,touch:2.7},
  {id:'hard',name:'Manjha masters',ne:'गाह्रो',rivals:4,skill:.95,line:1.3,bold:.85,touch:2.1}
]
const names=['Bishal','Anju','Roshan','Sita','Kiran','Mina']
export const colours=[0xe2432e,0x2f7fd0,0xf2b51d,0x7b3fa0,0x2f9a5b,0xe06a9f]
export function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// `wind` blows towards `heading`; the roofs of the others lie across and down the wind.
export function newSky({level=1,seed=1,heading=.4}={}){
  const roll=random(seed),L=levels[level],s={level:L,roll,heading,gust:.6,clock:0,left:TIME,state:'fly',cuts:0,lost:0,events:[],flyers:[],touching:null,best:0,streak:0}
  s.flyers.push(flyer(s,0,[0,1.2,0]))
  for(let i=0;i<L.rivals;i++){
    const a=heading+[-.95,.9,-.45,.5][i],d=[34,38,52,56][i]
    s.flyers.push(flyer(s,i+1,[Math.sin(a)*d,1.2+(i%3)*1.5,-Math.cos(a)*d]))
  }
  return s
}
function flyer(s,i,home){
  const f={i,name:i?names[(i+Math.floor(s.roll()*6))%6]:'You',home,colour:colours[(i+4)%6],line:1,cut:0,wait:0,pull:0,turn:0,nerve:s.roll(),plan:0,want:null}
  launch(s,f);return f
}
function launch(s,f){
  const a=s.heading+(f.i?(s.roll()-.5)*.5:0)
  f.len=f.i?38+s.roll()*22:32;f.az=a;f.el=.62;f.nose=0;f.va=f.ve=0;f.line=1;f.cut=0;f.run=0;where(f)
}
// From direction and length to a point in the sky.
function where(f){
  const c=Math.cos(f.el)*f.len
  f.x=f.home[0]+Math.sin(f.az)*c;f.y=f.home[1]+Math.sin(f.el)*f.len;f.z=f.home[2]-Math.cos(f.az)*c
}
export const wind=s=>s.gust
// `pull` 0 to 1 winds in and sends the kite where its nose points; `turn` -1 to 1 tips the nose;
// `give` lets the line run out fast.
function fly(s,f,{pull=0,turn=0,give=false},dt){
  f.pull+=(pull-f.pull)*(1-Math.exp(-dt*9))
  const w=4.2+5.2*s.gust,speed=(1.5+f.pull*12.5)*(.55+.45*s.gust),rate=1/Math.max(16,f.len)
  // Slack, the nose swings round; under pull it holds its course.
  f.nose+=turn*dt*(3.7-2.5*f.pull)+(turn?0:Math.sin(s.clock*1.7+f.i*2)*.12*dt*(1-f.pull))
  const up=Math.cos(f.nose),side=Math.sin(f.nose)
  const off=Math.atan2(Math.sin(s.heading-f.az),Math.cos(s.heading-f.az))
  // Lift holds it up while there is wind; at the edge of the wind's window it loses heart.
  const va=side*speed*rate/Math.max(.3,Math.cos(f.el))+off*(.05+.13*Math.abs(off)),ve=up*speed*rate-(1-f.pull)*(.02+.05*(1-s.gust))+(.72-f.el)*.07
  f.va+=(va-f.va)*(1-Math.exp(-dt*4.5));f.ve+=(ve-f.ve)*(1-Math.exp(-dt*4.5))
  f.az+=f.va*dt;f.el+=f.ve*dt
  if(f.el>1.36){f.el=1.36;f.ve=Math.min(0,f.ve)}
  if(f.el<.16){f.el=.16;f.ve=Math.max(0,f.ve);if(Math.cos(f.nose)<0)f.nose+=(Math.sin(f.nose)>=0?-1:1)*dt*2.6}
  const reach=1.25;if(Math.abs(off)>reach){f.az=s.heading-Math.sign(off)*reach;f.va*=.2}
  const run=give?w*.9:f.pull>.25?-f.pull*4.4:f.len<44?1.6:0,len=clamp(f.len+run*dt,NEAR,FAR)
  // How fast the line passes through the fingers, which is what cuts.
  f.run+=(Math.abs(len-f.len)/dt+speed*.33*f.pull-f.run)*(1-Math.exp(-dt*8));f.len=len;where(f)
}
// Closest distance of two straight lines from hand to kite, and where along them.
export function apart(a,b){
  const ux=a.x-a.home[0],uy=a.y-a.home[1],uz=a.z-a.home[2],vx=b.x-b.home[0],vy=b.y-b.home[1],vz=b.z-b.home[2]
  const wx=a.home[0]-b.home[0],wy=a.home[1]-b.home[1],wz=a.home[2]-b.home[2]
  const A=ux*ux+uy*uy+uz*uz,B=ux*vx+uy*vy+uz*vz,C=vx*vx+vy*vy+vz*vz,D=ux*wx+uy*wy+uz*wz,E=vx*wx+vy*wy+vz*wz,n=A*C-B*B
  let p=n>1e-6?clamp((B*E-C*D)/n,0,1):0,q=clamp((B*p+E)/C,0,1);p=clamp((B*q-D)/A,0,1)
  const x=wx+ux*p-vx*q,y=wy+uy*p-vy*q,z=wz+uz*p-vz*q
  return {d:hyp(x,y,z),p,q,at:[a.home[0]+ux*p,a.home[1]+uy*p,a.home[2]+uz*p]}
}
// How the others fly: to where their line crosses yours, then a long pull or a quick run of line.
function mind(s,f,dt){
  const you=s.flyers[0],k=s.level
  if((f.plan-=dt)<0){
    f.plan=.25+(1-k.skill)*.9*s.roll()
    f.hunt=!you.cut&&s.clock>5+f.i*4&&s.roll()<k.bold
    if(f.hunt){
      // A point on your line, seen from their roof, is where their kite wants to stand behind.
      const t=.72,px=you.home[0]+(you.x-you.home[0])*t-f.home[0],py=you.home[1]+(you.y-you.home[1])*t-f.home[1],pz=you.home[2]+(you.z-you.home[2])*t-f.home[2]
      f.want=[Math.atan2(px,-pz),Math.atan2(py,hyp(px,pz))]
    }else f.want=[s.heading+Math.sin(s.clock*.23+f.i*1.9)*.6,.62+.28*Math.sin(s.clock*.31+f.i)]
  }
  const da=Math.atan2(Math.sin(f.want[0]-f.az),Math.cos(f.want[0]-f.az)),de=f.want[1]-f.el,to=Math.atan2(da*Math.cos(f.el),de)
  const e=Math.atan2(Math.sin(to-f.nose),Math.cos(to-f.nose)),far=hyp(da,de)
  if(f.touch>0){
    // In a duel the good ones keep the line running, the others hold still too often.
    const busy=Math.sin(s.clock*(1.4+f.nerve)+f.i*3)<k.skill*1.5-.55
    return busy?f.nerve>.5?{pull:.9*k.skill+.1,turn:0}:{give:true,turn:clamp(e,-1,1)}:{pull:0,turn:clamp(e,-1,1)*.5}
  }
  return {pull:Math.abs(e)<.45&&far>.05?clamp(far*3,.25,1)*(.55+.45*k.skill):0,turn:clamp(e*1.6,-1,1),give:f.hunt&&f.len<60&&far<.2}
}
export function step(s,dt,act={}){
  if(s.state==='over')return
  s.clock+=dt;s.left-=dt
  s.gust=clamp(.62+.23*Math.sin(s.clock*.37)+.13*Math.sin(s.clock*1.13+1)+.08*Math.sin(s.clock*2.9),.2,1)
  const you=s.flyers[0]
  for(const f of s.flyers){
    f.touch=0
    if(f.cut){
      // A cut kite tumbles away down the wind, and children run after it.
      f.cut+=dt;f.x+=Math.sin(s.heading)*(4+5*s.gust)*dt;f.z-=Math.cos(s.heading)*(4+5*s.gust)*dt;f.y-=(1.1+Math.sin(f.cut*2.3)*.8)*dt;f.nose+=dt*(1.6+Math.sin(f.cut*3))
      if(f.cut>(f.i?6.5:3.2)){
        if(!f.i&&s.lost>=SPOOL){over(s);return}
        f.colour=colours[Math.floor(s.roll()*6)];launch(s,f);s.events.push(['launch',f])
      }
      continue
    }
    fly(s,f,f.i?mind(s,f,dt):act,dt)
  }
  s.touching=null
  if(!you.cut)for(const f of s.flyers){
    if(!f.i||f.cut)continue
    const t=apart(you,f)
    if(t.d>s.level.touch||t.p<.12||t.q<.12)continue
    // Only a running line cuts; the slower one pays. A line at rest is lost.
    f.touch=you.touch=1
    const mine=.03+you.run*.034,theirs=(.03+f.run*.034)*s.level.line
    f.line-=mine*dt*1.25;you.line-=theirs*dt*.95
    if(!s.touching||t.d<s.touching.d)s.touching={f,d:t.d,at:t.at,mine:you.line,theirs:f.line}
    if(f.line<=0){f.cut=.01;s.cuts++;s.streak++;s.best=Math.max(s.best,s.streak);you.line=Math.min(1,you.line+.35);s.events.push(['chet',f])}
    else if(you.line<=0){you.cut=.01;s.lost++;s.streak=0;f.line=1;s.events.push(['lost',f,SPOOL-s.lost]);break}
  }
  // Out of a duel the hand finds fresh line.
  for(const f of s.flyers)if(!f.touch&&!f.cut)f.line=Math.min(1,f.line+dt*.045)
  if(s.left<=0)over(s)
}
function over(s){s.state='over';s.left=Math.max(0,s.left);s.events.push(['over',s.cuts,s.lost])}
export const result=s=>({us:s.cuts,them:s.lost,won:s.cuts>s.lost,streak:s.best})
export const better=(old,now)=>!old||now.us>old.us||now.us===old.us&&now.them<old.them
