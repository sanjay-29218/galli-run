// What moves: the jumper and the cord, the raft and its crew, the trike. And where the camera stands.
// `part` makes a mesh in the city's own shader from local metres, +z ahead; heights are not draped.
import {hash,PI,cos,sin,abs,max,min,hypot,atan2,tau} from './shape.js'
import {STATION} from './rules.js'
const SKIN=0xb07a54,INK=0x23282e,ORANGE=0xf08a24,RED=0xc8372e,STEEL=0xb4bcc0
const mine=new Set(['bungee','whitewater','ultralight'])
// A round limb between two points [x,y,z], with smooth sides.
function tube(b,p,q,r,s,c,id=50,n=8){
  const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=hypot(...d)||1,k=d.map(v=>v/l),e=abs(k[1])<.9?[0,1,0]:[1,0,0]
  const cross=(a,c)=>[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]]
  let u=cross(k,e);const m=hypot(...u);u=u.map(v=>v/m);const w=cross(k,u)
  const at=(o,R,i)=>{const C=cos(i*tau/n),S=sin(i*tau/n),N=[u[0]*C+w[0]*S,u[1]*C+w[1]*S,u[2]*C+w[2]*S];return [[o[0]+N[0]*R,o[2]+N[2]*R],o[1]+N[1]*R,N]}
  for(let i=0;i<n;i++)for(const [o,R,j] of [[p,r,i],[p,r,i+1],[q,s,i+1],[q,s,i+1],[q,s,i],[p,r,i]]){const [a,y,N]=at(o,R,j);b.vert(a,y,c,id,j/n,o===p?1:0,N)}
}
const ball=(b,p,r,c,id=50,n=10)=>b.blob(p[0],p[2],p[1],...(Array.isArray(r)?r:[r,r,r]),c,id,n)

// Origin at the ankles, where the cord holds.
function jumper(b,r){
  const fall=['fall','winch'].includes(r.phase),t=performance.now()*.001
  const free=fall?min(1,r.clock*2.2):0,wind=min(1,abs(r.vy)/18),shirt=0x2a6f9f
  const walk=r.phase==='walk'?sin((r.stride??0)*9)*.07:0,knee=fall?.06+.05*sin(t*9)*wind:.02
  const hip=[0,.86,-.02],neck=[0,1.42,0],bend=r.phase==='count'?.1+.06*sin(t*2.2):0
  for(const s of [-1,1]){
    const foot=[s*.085,.05,s*walk],kn=[s*.1,.46,knee+.04+s*walk*.6],h=[s*.09,.86-bend*.3,-.02-bend]
    tube(b,h,kn,.085,.062,0x3a4660);tube(b,kn,foot,.062,.045,0x3a4660)
    ball(b,[foot[0],.03,foot[2]+.07],[.05,.045,.13],0xe8e4da);tube(b,[foot[0],.1,foot[2]],[foot[0],.21,foot[2]+.008],.071,.071,ORANGE)
    // Arms: folded while the crew works, spread like wings when it goes down.
    const shoulder=[s*.185,1.36-bend*.2,-bend*.5],out=fall?free:r.phase==='count'?.75:.12,flap=.1*sin(t*(7+s)+s)*wind
    const elbow=[s*(.24+.25*out),1.12+.24*out+flap*.5,.1*(1-out)+.03],hand=[s*(.2+.56*out),.98+.42*out+flap,.24*(1-out)+.06]
    ball(b,shoulder,[.074,.078,.078],shirt,50,9);ball(b,elbow,.046,shirt,50,8);ball(b,kn,.063,0x3a4660,50,8)
    tube(b,shoulder,elbow,.066,.046,shirt);tube(b,elbow,hand,.043,.033,SKIN);ball(b,hand,[.042,.05,.035],SKIN,50,7)
  }
  const H=[hip[0],hip[1]-bend*.3,hip[2]-bend],N=[0,1.42-bend*.2,-bend*.4]
  tube(b,H,[0,1.16,-bend*.6],.15,.165,shirt);tube(b,[0,1.16,-bend*.6],N,.168,.12,shirt);ball(b,[0,.88-bend*.3,-.02-bend],[.155,.12,.12],0x3a4660)
  ball(b,[0,1.355-bend*.2,-bend*.42],[.19,.105,.125],shirt,50,12);tube(b,N,[0,1.53,0],.056,.052,SKIN);ball(b,[0,1.62,.015],[.092,.122,.105],SKIN,50,12);ball(b,[0,1.665,-.02],[.1,.1,.108],0x1d1712,50,10)
  ball(b,[0,1.605,.118],[.016,.02,.018],SKIN,50,6);for(const s of [-1,1])ball(b,[s*.034,1.635,.103],[.013,.012,.008],INK,50,6)
  // Harness: waist, shoulders and the short line to the cuffs for the way up.
  tube(b,[0,.93-bend*.3,-.02-bend],[0,.985-bend*.3,-.02-bend],.168,.168,ORANGE)
  for(const s of [-1,1])tube(b,[s*.1,.97-bend*.3,.12-bend],[s*.12,1.42-bend*.2,.03-bend*.4],.02,.02,ORANGE,50,5)
  tube(b,[0,.93,.14-bend],[0,.17,.05],.011,.011,INK,50,4)
}
// The man of the crew. `kneel` 0…1 at the ankles, `arm` 0…1 up for the count, `crank` the angle of the winch.
function mate(b,{kneel=0,arm=0,crank=null,stride=0,look=0}){
  const t=performance.now()*.001,SHIRT=0xc8432f,LEG=0x5a5346,hip=.88-.46*kneel,lean=.12*kneel+look*.22+(crank===null?0:.16)
  for(const s of [-1,1]){
    const w=sin(stride*7)*s*.16,front=s>0?1:-1
    const foot=[s*.1,.06,kneel*(front>0?.26:-.34)+w],kn=kneel>.02?[s*.11,.46-.38*kneel*(front>0?0:1),.05+kneel*(front>0?.3:-.02)+w*.5]:[s*.105,.47,.03+w*.6]
    ball(b,kn,.066,LEG,50,8);tube(b,[s*.09,hip,0],kn,.088,.066,LEG);tube(b,kn,foot,.064,.048,LEG);ball(b,[foot[0],.045,foot[2]+.06],[.05,.05,.12],INK)
  }
  const top=hip+.52,N=[0,top,lean]
  tube(b,[0,hip-.04,0],[0,hip+.26,lean*.45],.15,.165,SHIRT);tube(b,[0,hip+.26,lean*.45],N,.168,.115,SHIRT);ball(b,[0,hip,0],[.15,.11,.12],LEG)
  tube(b,[0,hip+.02,0],[0,hip+.08,.01],.165,.165,ORANGE);for(const s of [-1,1])tube(b,[s*.1,hip+.06,.13],[s*.12,top,lean+.05],.018,.018,ORANGE,50,5)
  ball(b,[0,top-.065,lean*.95],[.185,.105,.125],SHIRT,50,12)
  const H=[0,top+.185,lean+.03+look*.05];tube(b,N,[0,top+.12,lean+.01],.05,.047,SKIN);ball(b,H,[.09,.12,.104],SKIN,50,11);ball(b,[0,H[1]+.05,H[2]-.012],[.112,.095,.128],0xf4f1e8,50,11)
  ball(b,[0,H[1]-.012,H[2]+.102],[.015,.02,.017],SKIN,50,6);for(const s of [-1,1])ball(b,[s*.033,H[1]+.016,H[2]+.09],[.012,.011,.008],INK,50,6)
  for(const s of [-1,1]){
    const S=[s*.18,top-.06,lean],up=s>0?arm:0
    // Both hands at the straps, one hand up for the count, or both on the handle.
    let hand=crank===null?[s*(.21-.1*kneel),top-.62+.02*sin(t*1.3)+up*1.14+kneel*(.1+.05*sin(t*6+s)),lean+.08+kneel*.36+up*.05]:[s*.09,top-.34+.17*sin(crank),lean+.42+.17*cos(crank)]
    const e=[(S[0]+hand[0])/2+s*.07*(1-up),(S[1]+hand[1])/2-.05*(1-up),(S[2]+hand[2])/2-.05]
    ball(b,S,[.074,.078,.078],SHIRT,50,9);ball(b,e,.046,SHIRT,50,8)
    tube(b,S,e,.066,.046,SHIRT);tube(b,e,hand,.043,.032,SKIN);ball(b,hand,[.04,.048,.036],SKIN,50,7)
  }
}
// The cord in the world: down from the wheel in a bow while it is slack, straight and thin when it pulls.
// While somebody still stands on the platform it hangs over the lip in a loop beside the jumper and lies on the
// boards up to the ankles; `edge` is where it comes over.
function cord(b,r,top,edge){
  const p=[top[0],top[1],top[2]],feet=[r.pos[0],r.y+.12,r.pos[1]],q=edge??feet,D=hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]),L=max(r.cord.length+1.2,.1),slack=max(0,L-D)
  const n=26,f=[sin(r.heading),-cos(r.heading)],stretch=max(1,D/L),R=.034/Math.sqrt(stretch),out=min(.75,slack*.12),t=performance.now()*.001,hum=slack?0:.03*sin(t*41)*min(1,abs(r.vy)/9)
  let last=null
  for(let i=0;i<=n;i++){
    const u=i/n
    // Two strands and a bend at the bottom, a parabola of the right length.
    const y=p[1]+(q[1]-p[1])*u-slack*.5*sin(PI*min(1,u))**1.4*(1+.12*sin(u*7+t)),s=out*sin(PI*u)*(1+.5*u)+hum*sin(PI*u)
    const w=edge?.4*min(1,u*14)*(1-u):0,at=[p[0]+(q[0]-p[0])*u+f[0]*s+f[1]*w,y,p[2]+(q[2]-p[2])*u+f[1]*s-f[0]*w]
    if(last)tube(b,last,at,R,R,i%4?0xc0392b:0xe6dccb,50,6)
    last=at
  }
  if(!edge)return
  const over=[q[0]-f[0]*.24,r.top+.035,q[2]-f[1]*.24],back=[feet[0]+(over[0]-feet[0])*.35,r.top+.035,feet[2]+(over[2]-feet[2])*.35]
  for(const [a,c] of [[q,over],[over,back],[back,feet]])tube(b,a,c,.034,.034,0xc0392b,50,6)
}
// Speed one can see: spray and dust that shoot past, only when it is fast.
function streaks(b,r){
  const v=abs(r.vy);if(r.phase!=='fall'||v<9)return
  const k=min(1,(v-9)/14),up=r.vy<0?1:-1
  for(let i=0;i<22;i++){
    const a=hash(i)*tau,d=1.1+2.2*hash(i*3.1),o=((hash(i*7.7)*16-r.y*1.1)%16+16)%16-7,x=r.pos[0]+cos(a)*d,z=r.pos[1]+sin(a)*d,y=r.y+o,l=(.4+.9*hash(i*5))*k
    b.quad([[[x-.004,z],y],[[x+.004,z],y],[[x+.004,z],y+l*up],[[x-.004,z],y+l*up]],0xeaf1f3,50)
  }
}

function hull(b){
  const n=22,at=i=>{const t=i*tau/n,c=cos(t),s=sin(t);return [Math.sign(c)*abs(c)**.62*.82,.24+.2*max(0,abs(s)-.72)/.28,Math.sign(s)*abs(s)**.8*1.75]}
  for(let i=0;i<n;i++)tube(b,at(i),at(i+1),.25,.25,i%11>8||i%11<2?0xf2c531:0x2468a8,50,10)
  for(const z of [-.75,.1,.85])tube(b,[-.66,.27,z],[.66,.27,z],.15,.15,0x2468a8,50,9)
  b.box(0,0,1.4,3,.03,.07,0x4a5560,0,50,50);for(const s of [-1,1])tube(b,[s*1.04,.42,-1],[s*1.04,.42,1],.012,.012,0xf4f1e8,50,4)
}
function crew(b,r){
  const swim=r.phase==='swim',t=r.time
  const seats=[[-.78,.95,RED],[.78,.95,0x2f7f5a],[-.8,.05,0xd8a030],[.8,.05,0x7a4a8c],[0,-1.35,0x274a63]]
  seats.forEach(([x,z,c],i)=>{
    const s=x<0?-1:x>0?1:1,f=r.stroke+(i>3?1.2:0),reach=sin(f)*min(1,abs(r.pull)+abs(r.spin)*.6)*(r.pull<-.1?-1:1),dip=max(0,cos(f))*.16*min(1,abs(r.pull)+.2),lean=reach*.2
    const bob=swim?.12*sin(t*4+i):0,y=swim?-.25+bob:.42,X=swim?x*2.1:x,Z=swim?z*1.3+.2*sin(t+i):z
    const hip=[X,y,Z],neck=[X+s*.05,y+.55,Z+lean],hand=[X+s*.3,y+.42,Z+.3+reach*.32],low=[X+s*.2,y+.72,Z+.22+reach*.18]
    tube(b,hip,neck,.17,.15,ORANGE);ball(b,[neck[0],neck[1]+.2,neck[2]+.02],[.1,.125,.11],SKIN,50,9);ball(b,[neck[0],neck[1]+.265,neck[2]],[.125,.1,.14],i===4?0xf4f1e8:c,50,9)
    if(!swim){tube(b,hip,[X*.6,y+.03,Z+.42],.08,.07,0x2b3440);tube(b,[X*.6,y+.03,Z+.42],[X*.55,.1,Z+.5],.065,.05,0x2b3440)}
    tube(b,[neck[0]+s*.16,neck[1]-.07,neck[2]],hand,.05,.036,SKIN,50,7);tube(b,[neck[0]-s*.14,neck[1]-.07,neck[2]],low,.05,.036,SKIN,50,7)
    const blade=[X+s*.62,y-.42-dip+(swim?.5:0),Z+.42+reach*.75];tube(b,low,blade,.018,.018,0xd8d2c0,56,5);b.box(blade[0],blade[2],.17,.035,blade[1]-.32,.42,0xf2c531,0,50,50)
  })
}

function wing(b){
  // A delta over the seats: two bright leading edges, white sail, billow towards the tips.
  const sail=(s,u,v)=>{const x=s*5*u,z=1.55-2.5*u-(1-v)*0-v*(2.1-1.35*u),y=2.75-.18*u+.24*sin(PI*min(1,v*1.2))*(1-u*.5);return [x,y,z]}
  for(const s of [-1,1])for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,c])=>sail(s,a/8,c/4)),c=j===0?0xd8432f:i>5?0xf2c531:0xf4f1e8
    b.quad(q.map(([x,y,z])=>[[x,z],y]),c,50)
  }
  for(const s of [-1,1]){tube(b,sail(s,0,0),sail(s,1,0),.05,.03,STEEL,56);tube(b,[0,2.72,.2],[s*2.6,2.66,.1],.035,.035,STEEL,56)}
  tube(b,[0,2.7,1.5],[0,2.7,-1],.045,.045,STEEL,56);tube(b,[0,2.8,.2],[0,3.45,.15],.025,.02,STEEL,56)
  for(const s of [-1,1]){tube(b,[0,3.43,.15],[s*3,2.68,-.1],.008,.008,INK,56,4);tube(b,[s*.75,1.28,.85],[0,2.68,.3],.02,.02,STEEL,56);tube(b,[s*.75,1.28,.85],[s*2.8,2.64,.05],.008,.008,INK,56,4)}
  tube(b,[-.75,1.28,.85],[.75,1.28,.85],.022,.022,INK,56)
}
function pod(b){
  tube(b,[0,.42,1.15],[0,.38,-.95],.05,.05,STEEL,56);tube(b,[0,.4,-.85],[0,2.68,.05],.05,.045,STEEL,56)
  b.blob(0,1.05,.56,.28,.25,.62,0x2468a8,50,14);b.blob(0,.35,.42,.3,.17,.85,0x2468a8,50,14)
  for(const [x,z] of [[0,1.35],[-.82,-.75],[.82,-.75]]){tube(b,[x-.055,.22,z],[x+.055,.22,z],.22,.22,INK,50,14);tube(b,[x-.06,.22,z],[x+.06,.22,z],.09,.09,STEEL,56,8);if(x)tube(b,[0,.45,-.6],[x*.95,.26,z],.03,.025,STEEL,56)}
  b.box(0,-.98,.44,.42,.72,.5,0x4a4f54,0,56,56);tube(b,[0,1,-1.2],[0,1,-1.42],.05,.05,INK,56)
  for(const [z,y,c,h] of [[.12,.62,0xc8372e,0xf4f1e8],[-.5,.78,0x274a63,0xf2c531]]){
    tube(b,[0,y,z],[0,y+.52,z-.06],.18,.16,c);ball(b,[0,y+.74,z-.03],[.1,.13,.11],SKIN);ball(b,[0,y+.79,z-.05],[.135,.125,.145],h)
    for(const s of [-1,1]){tube(b,[s*.1,y,z],[s*.17,y+.05,z+.42],.085,.07,INK);tube(b,[s*.17,y+.05,z+.42],[s*.16,y-.3,z+.62],.065,.05,INK);tube(b,[s*.18,y+.45,z],z<0?[s*.62,1.28,.82]:[s*.2,y+.2,z+.35],.05,.036,c)}
  }
}
function propeller(b,r){const a=r.time*38;for(let i=0;i<3;i++){const t=a+i*tau/3;b.quad([[[cos(t)*.08,-1.44],1+sin(t)*.08],[[cos(t+.1)*.78,-1.42],1+sin(t+.1)*.78],[[cos(t-.06)*.8,-1.46],1+sin(t-.06)*.8],[[cos(t-.3)*.1,-1.46],1+sin(t-.3)*.1]],INK,50)}}

export function rigs({part,scene,Group,rise,site,water,game}){
  const made={},still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const make={
    bungee(){const g=new Group(),m=part(g,jumper);m.mesh.frustumCulled=false;const c=part(scene,(b,r)=>{cord(b,r,wheel(),r.phase==='fall'||r.phase==='winch'||r.phase==='done'?null:lip(r));streaks(b,r)});c.mesh.frustumCulled=false;return {g,moving:[m],world:[c]}},
    whitewater(){const g=new Group();part(g,hull).update();const m=part(g,crew);m.mesh.frustumCulled=false;return {g,moving:[m],world:[]}},
    ultralight(){const g=new Group();part(g,b=>{wing(b);pod(b)}).update();const m=part(g,propeller);m.mesh.frustumCulled=false;return {g,moving:[m],world:[]}}
  }
  const lip=r=>{const s=site(),f=[sin(s.heading),-cos(s.heading)];return [s.at[0]+f[0]*.22+f[1]*.3,r.top+.02,s.at[1]+f[1]*.22-f[0]*.3]}
  const wheel=()=>{const s=site();return [s.at[0]+sin(s.heading)*.04,s.top+2.78,s.at[1]-cos(s.heading)*.04]}
  // Two chains across the lip. The crew unhooks them when the jumper sets off for the edge.
  let shown=null,chain=null
  // Where he is and what he does in every phase: [along the bridge, from the first edge outward, what he faces].
  const man={u:0,o:0,h:0,arm:0,kneel:0,look:0,stride:0,crank:0,at:0};let helper=null
  function help(r){
    const S=game.stage,[mu,mo]=game.mate,now=performance.now(),dt=min(.1,(now-man.at)/1000),phase=r?.kind==='bungee'?r.phase:'idle',home=[mu,mo]
    if(!helper){const g=new Group();g.name='mate';scene.add(g);helper=part(g,mate);helper.g=g;helper.mesh.frustumCulled=false}
    const away=now-man.at>600;man.at=now
    if(phase==='idle'&&man.phase==='idle')return
    const J=S.lip-.05-S.first-2.7 // where the straps go on
    const [u,o,face]={harness:[.56,J+.02,'jumper'],walk:[mu,J+.9,'jumper'],count:[mu,J+1.5,'out'],fall:[mu,J+2.1,'out'],winch:[-S.half+.52,1.2,'winch']}[phase]??[...home,'jumper']
    const d=hypot(u-man.u,o-man.o),step=phase==='idle'||away&&!man.phase?d:min(d,1.5*dt),to={jumper:-PI/2,out:0,winch:-PI/2}[face],moving=d>.03&&step<d
    if(d>1e-6){man.u+=(u-man.u)/d*step;man.o+=(o-man.o)/d*step}
    const want=moving?atan2(u-man.u,o-man.o):to,k=phase==='idle'?1:1-Math.exp(-8*dt)
    man.h+=atan2(sin(want-man.h),cos(want-man.h))*k;man.stride=moving?man.stride+step:0
    const ease=(name,v,q=6)=>{man[name]+=(v-man[name])*(phase==='idle'?1:1-Math.exp(-q*dt))}
    ease('kneel',phase==='harness'&&!moving&&r.prep<3.4?1:0);ease('arm',phase==='count'&&r.count<3?1:0,14);ease('look',phase==='fall'?1:0)
    man.crank=phase==='winch'?man.crank+dt*7:man.crank;man.phase=phase
    const p=S.at(S.t+man.u,S.first+man.o),s=site()
    helper.update({...man,crank:phase==='winch'&&!moving?man.crank:null})
    // `h` is measured from the way out over the gorge, towards +t.
    helper.g.position.set(p[0],s.top,p[1]);helper.g.rotation.y=PI-(s.heading-man.h)
  }
  function guard(r){
    const s=site(),p=game?.host?.session?.state?.().pos,close=!!p&&hypot(p[0]-s.at[0],p[1]-s.at[1])<70
    if(close&&!chain){
      const f=[sin(s.heading),-cos(s.heading)],at=(u,y)=>[s.at[0]-f[1]*u+f[0]*.03,s.top+y,s.at[1]+f[0]*u+f[1]*.03]
      chain=part(scene,b=>{for(const y of [.52,.98])for(let i=0;i<14;i++){const h=k=>{const u=k/7-1;return at(u*1.3,y-.13*(1-u*u))};tube(b,h(i),h(i+1),i%2?.02:.013,i%2?.02:.013,i%4<2?0xf2c531:0x24262a,50,5)}})
      chain.update()
    }
    if(close)help(r)
    if(helper)helper.g.visible=close
    if(chain)chain.mesh.visible=close&&!(r?.kind==='bungee'&&r.phase!=='harness')
  }
  function update(r,hide){
    guard(r)
    // Through the jumper's own eyes the body goes, the cord stays.
    const kind=r&&mine.has(r.kind)&&(!hide||r.kind==='bungee')?r.kind:null
    if(shown&&shown!==kind){made[shown].g.visible=false;for(const w of made[shown].world)w.mesh.visible=false}
    shown=kind
    if(!kind)return false
    if(!made[kind]){made[kind]=make[kind]();scene.add(made[kind].g)}
    const m=made[kind];m.g.visible=!hide
    for(const p of m.moving)p.update(r)
    for(const w of m.world){w.mesh.visible=true;w.update(r)}
    m.g.position.set(r.pos[0],r.y,r.pos[1])
    // Upside down on the cord the ankles stay where they are and the head goes under them.
    m.g.rotation.set(kind==='bungee'?r.pitch:-(r.pitch??0),PI-r.heading,(kind==='bungee'?1:-1)*(r.roll??0)*(kind==='whitewater'?-1:1),'YXZ')
    m.g.updateMatrixWorld(true)
    if(kind==='whitewater'&&globalThis.galliWater){const f=[sin(r.heading),-cos(r.heading)];globalThis.galliWater.stir(r.pos[0]+f[0]*1.4,r.pos[1]+f[1]*1.4,{radius:1.3,power:.12+.3*r.white,vx:f[0]*2,vz:f[1]*2,spray:r.white>.5})}
    return true
  }
  // The lens of the bungee: round the jumper while the straps go on, over the shoulder at the lip, down after
  // the jumper, then out in the gorge with the bridge above.
  const eye=[0,0,0],aim=[0,0,0];let before=0,phase=''
  function lens(camera,r,yaw,pitch,inside){
    const now=performance.now(),dt=min(.1,(now-before)/1000),first=now-before>600||phase==='';before=now
    const f=[sin(r.heading),-cos(r.heading)],s=[-f[1],f[0]],[x,z]=r.pos,go=(a,c,y)=>[x+f[0]*a+s[0]*c,y,z+f[1]*a+s[1]*c]
    const v=abs(r.vy),bounce=r.phase==='fall'&&r.turns>0||r.phase==='winch'
    let e,a,k=5
    if(inside){
      // Through the jumper's own eyes. Head down the world stands on its head only for a moment.
      const dive=r.phase==='fall'||r.phase==='winch',y=dive?r.y-1.45*sin(min(PI/2,r.pitch*.55)):r.y+1.62
      e=dive?go(.35,0,y):go(.14,0,y);a=dive?[e[0]+f[0]*(.5+abs(sin(yaw-r.heading))),r.turns%2&&r.vy>0?y+4:y-4-pitch*3,e[2]+f[1]*.6]:go(2.2,0,r.phase==='count'?r.y-1.4-pitch*2:r.y+.9-pitch*2);k=14
    }else if(r.phase==='harness'){const t=r.prep*.34-.9;e=go(1.9*cos(t)+.3,2.3*sin(t),r.top+1.9);a=go(0,0,r.y+.75+.12*r.prep);k=3}
    else if(r.phase==='walk'){e=go(-1.9,.55,r.top+2.35);a=go(1.6,0,r.top+.2);k=3}
    else if(r.phase==='count'){e=go(-1.75,.5,r.top+2.55);a=go(1.7,-.05,r.top-.35-pitch*3);k=2.4}
    else if(!bounce){const t=min(1,r.clock/1.1);e=go(-.2-.9*t,.5,r.y+2.4+1.3*t+v*.03);a=go(.35,0,r.y-7);k=9}
    else if(r.phase==='winch'){const t=yaw-r.heading;e=go(5.2*cos(t),4.2*sin(t),r.y+1.2);a=go(0,0,r.y-.2);k=3}
    else{const t=yaw-r.heading;e=go(6.4*cos(t*.6),3.1*sin(t*.6)+.6,r.y+1.1+pitch*3);a=go(0,0,r.y+1.6);k=3.2}
    if(first||phase==='done')k=1e3
    const q=1-Math.exp(-dt*k)
    for(let i=0;i<3;i++){
      eye[i]+=(e[i]-eye[i])*q;aim[i]+=(a[i]-aim[i])*q
    }
    // Falling faster than the lens can follow would leave the jumper behind.
    if(r.phase==='fall')eye[1]=min(r.y+6.5,max(r.y-4,eye[1]))
    const shake=still?0:.012*max(0,v-8)/16,t=now*.001
    camera.position.set(eye[0]+shake*sin(t*71),max(eye[1]+shake*sin(t*83),r.water+1.2),eye[2]+shake*sin(t*67))
    camera.lookAt(...aim)
    if(!still){const wide=camera.fov+(inside?14:20)*min(1,max(0,v-4)/22);if(wide-camera.fov>.05){camera.fov=wide;camera.updateProjectionMatrix()}}
    phase=r.phase
  }
  function chase(camera,r,yaw,pitch,inside){
    if(r.kind==='bungee')return lens(camera,r,yaw,pitch,inside)
    const air=r.kind==='ultralight',[x,z]=r.pos,back=inside?-.1:air?11.5:6.6,up=inside?air?1.55:1.35:air?4.2:3.1
    const cx=x-back*sin(yaw),cz=z+back*cos(yaw)
    camera.position.set(cx,max(r.y+up+back*pitch,rise(cx,cz)+1.1),cz)
    const lead=inside?9:air?6:3
    camera.lookAt(x+lead*sin(yaw),r.y+(inside?1.2-pitch*8:air?1.7:.6),z-lead*cos(yaw))
  }
  return {mine:r=>!!r&&mine.has(r.kind),update,chase}
}
export {STATION,tube,jumper,mate,cord,streaks,hull,crew,wing,pod,propeller}
