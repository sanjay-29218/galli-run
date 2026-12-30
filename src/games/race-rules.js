// The rules of a street race, without a picture: the way along real streets, how fast one can
// take each bend of it, and riders who pick a lane, brake, get past traffic and now and then
// get a bend wrong. Everything in metres and seconds; `lane` is metres right of the middle.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const STEP=3,G=9.8

// `line` is [x, z, width, …] in decimetres (routes-map.js). Corners of the map are rounded the
// way one rides them, then cut into even steps.
export function track(line){
  let pts=[]
  for(let i=0;i<line.length;i+=3)pts.push([line[i]/10,line[i+1]/10,line[i+2]/10])
  for(let pass=0;pass<2;pass++){
    const soft=[pts[0]]
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.min(.25,3.2/(d||1))
      const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
      if(d<.3)continue
      soft.push(at(k),at(1-k))
    }
    soft.push(pts.at(-1));pts=soft
  }
  const x=[],z=[],w=[]
  let left=0
  for(let i=0;i<pts.length-1;i++){
    const a=pts[i],b=pts[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1])
    while(left<d){const t=left/d;x.push(a[0]+(b[0]-a[0])*t);z.push(a[1]+(b[1]-a[1])*t);w.push(a[2]+(b[2]-a[2])*t);left+=STEP}
    left-=d
  }
  const n=x.length
  // A wide road is ridden smoother than its middle was mapped, by no more than its width allows.
  const X=x.slice(),Z=z.slice()
  for(let i=1;i<n-1;i++){
    const m=Math.min(i,n-1-i,Math.max(1,Math.round(w[i]*.55)));let a=0,b=0,sum=0
    for(let k=-m;k<=m;k++){const g=m+1-Math.abs(k);a+=X[i+k]*g;b+=Z[i+k]*g;sum+=g}
    a=a/sum-X[i];b=b/sum-Z[i]
    const far=Math.hypot(a,b),most=Math.min(1.6,w[i]*.13),k=far>most?most/far:1
    x[i]=X[i]+a*k;z[i]=Z[i]+b*k
  }
  const bend=new Float32Array(n),pace=new Float32Array(n)
  // Curvature over nine metres either way, more on a wide road: positive turns right.
  for(let i=0;i<n;i++){
    const m=Math.max(3,Math.min(7,Math.round(w[i]*.5))),a=Math.max(0,i-m),b=Math.min(n-1,i+m)
    if(b-a<m*2)continue
    const h=Math.atan2(x[i]-x[a],z[a]-z[i]),g=Math.atan2(x[b]-x[i],z[i]-z[b])
    bend[i]=Math.atan2(Math.sin(g-h),Math.cos(g-h))/((b-a)*STEP/2)
  }
  // The square of the speed each bend allows for one m/s² of grip, and early enough before it
  // for one that brakes just as hard. Both grow alike with grip, so one table serves everybody.
  for(let i=n-1;i>=0;i--){
    const here=1/Math.max(.0016,Math.abs(bend[i]))
    pace[i]=Math.min(here,i<n-1?pace[i+1]+2*STEP*.72:here)
  }
  return {n,x,z,w,bend,pace,length:(n-1)*STEP,room:new Map()}
}
// Point, heading and bend at a distance along the way.
export function place(t,s,lane=0,out={}){
  const f=clamp(s/STEP,0,t.n-1.001),i=Math.floor(f),k=f-i
  const dx=(t.x[i+1]-t.x[i]),dz=(t.z[i+1]-t.z[i]),d=Math.hypot(dx,dz)||1
  // The heading turns through the step, so nobody snaps round a joint.
  const j=Math.min(t.n-2,i+1),h=Math.max(0,i-1)
  const ax=k<.5?mix(t.x[i]-t.x[h],dx,.5+k):mix(dx,t.x[j+1]-t.x[j],k-.5),az=k<.5?mix(t.z[i]-t.z[h],dz,.5+k):mix(dz,t.z[j+1]-t.z[j],k-.5)
  const m=Math.hypot(ax,az)||d,ux=ax/m||dx/d,uz=az/m||dz/d
  out.x=t.x[i]+dx*k-uz*lane;out.z=t.z[i]+dz*k+ux*lane
  out.ux=ux;out.uz=uz;out.heading=Math.atan2(ux,-uz);out.bend=mix(t.bend[i],t.bend[i+1],k);out.w=t.w[i];out.i=i
  return out
}
const mix=(a,b,t)=>a+(b-a)*t
// How far along the way a point is: only near where it was before, so that a street which is
// passed twice counts once at a time.
export function along(t,x,z,from,back=30,ahead=90){
  const a=Math.max(0,Math.floor((from-back)/STEP)),b=Math.min(t.n-2,Math.ceil((from+ahead)/STEP))
  let best=Infinity,s=from,side=0
  for(let i=a;i<=b;i++){
    const dx=t.x[i+1]-t.x[i],dz=t.z[i+1]-t.z[i],k=clamp(((x-t.x[i])*dx+(z-t.z[i])*dz)/(dx*dx+dz*dz||1),0,1)
    const u=x-t.x[i]-dx*k,v=z-t.z[i]-dz*k,d=u*u+v*v
    if(d<best-1e-6){best=d;s=(i+k)*STEP;side=Math.sign(v*dx-u*dz)}
  }
  return {s,off:Math.sqrt(best),lane:Math.sqrt(best)*side}
}
// Checkpoints about 300 m apart; the last one is the finish.
export function gates(t){
  const n=Math.max(3,Math.round(t.length/300)),list=[]
  for(let i=1;i<=n;i++){const s=t.length*i/n-(i===n?6:0),p=place(t,s);list.push({s,at:[p.x,p.z],heading:p.heading,r:Math.max(9,p.w/2+6),w:p.w})}
  return list
}
// Three strengths. `grip` is the share of what the tyres give, `top` of the engine; `slip` how
// often a bend goes wrong each minute; `help` how far they wait for you or hurry after you.
export const levels=[
  {id:'easy',name:'Sunday riders',ne:'सजिलो',grip:.34,top:.8,slip:1.6,help:.1,react:.5},
  {id:'fair',name:'Couriers',ne:'ठिक्क',grip:.46,top:.9,slip:.9,help:.05,react:.32},
  {id:'hard',name:'Night racers',ne:'गाह्रो',grip:.6,top:1,slip:.4,help:0,react:.2}
]
const names=['Bikash','Rojina','Sujan','Pasang','Prakriti','Nabin','Sabina','Dorje']
const shirts=[0xb3392f,0x2f6fa8,0xe0a32c,0x3c8a5a,0x7a4a96,0xd9d4c6],helmets=[0xf0c23a,0x1f2a38,0xe8e4da,0xa32a22,0x2c5f8a,0x23262b]
export function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// Places on the start grid: two and two, the player at the back on the left, as latecomers are.
export const grid=i=>({s:4+(2-(i>>1))*4.2+(i%2?1.1:0),side:i%2?1:-1})

export function newRace(t,{level=1,spec,seed=1,room}){
  const roll=random(seed),L=levels[level],start=roll()*names.length|0
  const riders=Array.from({length:5},(_,i)=>{
    const g=grid(i),p=place(t,g.s),lane=clamp(g.side*1.15,-p.w/2+.6,p.w/2-.6)
    // Each has a temper of their own: quick on the straight, late on the brakes, or careful.
    return {no:i,name:names[(start+i)%names.length],s:g.s,lane,home:0,want:lane,v:0,spin:0,lean:0,slide:0,
      grip:L.grip*(.93+.14*roll()),top:L.top*(.95+.07*roll()),nerve:roll(),look:roll()*.2,slip:4+roll()*30,wrong:0,start:L.react*(.5+roll()),
      shirt:shirts[(i+start)%shirts.length],helmet:helmets[(i*2+start)%helmets.length],colour:Math.floor(roll()*0xffffff),finish:null,stuck:0}
  })
  return {t,level:L,spec,riders,roll,gates:gates(t),state:'count',count:3.6,clock:0,room,
    me:{gate:0,s:grid(5).s,finish:null,off:0,wrong:0},order:[],events:[]}
}
// Free metres to each side of the middle, asked of the map once for every step of the way.
function room(race,i){
  const {t}=race
  let r=t.room.get(i)
  if(!r){
    const half=Math.max(.35,t.w[i]/2-.65)
    r=race.room?race.room(t.x[i],t.z[i],t.x[Math.min(t.n-1,i+1)]-t.x[Math.max(0,i-1)],t.z[Math.min(t.n-1,i+1)]-t.z[Math.max(0,i-1)],half):[half,half]
    t.room.set(i,r)
  }
  return r
}
const P={},Q={}
// Everything in the way is {x,z,fx,fz,speed,l,w}: half length, half width.
function ride(race,r,hazards,dt){
  const {t,spec,clock}=race
  if(clock<r.start)return
  place(t,r.s,r.lane,P)
  const [left,right]=room(race,P.i),lo=-left,hi=right
  // Traffic keeps left here, and so does a rider with nothing to gain. A bend is cut.
  const near=place(t,r.s+Math.max(8,r.v*1.1),0,Q)
  r.home=clamp(-t.w[P.i]*.2+clamp(near.bend*26,-1.3,1.3)*Math.min(1,t.w[P.i]/7)+Math.sin(clock*.31+r.no*2.1)*.35,lo,hi)
  // The nearest thing ahead in the lane wanted caps the speed.
  let block=Infinity,gap=Infinity,elbow=0
  if((r.look-=dt)<=0){
    r.look=.09+.06*r.nerve
    let best=Infinity
    for(let k=0;k<=6;k++){
      const lane=lo+(hi-lo)*k/6
      let cost=Math.abs(lane-r.home)*.55+Math.abs(lane-r.lane)*.35
      for(const h of hazards){
        if(h===r)continue
        const dx=h.x-P.x,dz=h.z-P.z,ds=dx*P.ux+dz*P.uz-(h.l??.8)
        if(ds<-1.8-(h.l??.8)*2||ds>46)continue
        const at=r.lane-dx*P.uz+dz*P.ux,need=(h.w??.35)+.62,by=Math.abs(at-lane)
        if(by>need+.25)continue
        // Stuck behind somebody slower one still means to go faster.
        const closing=Math.max(r.v,r.wish??0)-(h.speed??0)*((h.fx??0)*P.ux+(h.fz??0)*P.uz)
        const soon=ds<1?0:closing<.3?9:Math.max(.2,ds-2)/closing
        cost+=(soon<9?9/(.35+soon):.3)*clamp((need+.25-by)/.5,0,1)
      }
      if(cost<best){best=cost;r.want=lane}
    }
  }
  for(const h of hazards){
    if(h===r)continue
    const dx=h.x-P.x,dz=h.z-P.z,ds=dx*P.ux+dz*P.uz
    if(ds<-1.9-(h.l??.8)||ds>42)continue
    const at=r.lane-dx*P.uz+dz*P.ux,room=(h.w??.35)+.6-Math.abs(at-r.lane)
    // Side by side each gives the other their elbow room.
    if(Math.abs(ds)<(h.l??.8)+1&&room>0)elbow-=(Math.sign(at-r.lane)||(r.no%2?1:-1))*room*7
    if(ds<0)continue
    if(Math.abs(at-r.lane)>(h.w??.35)+.46)continue
    const free=ds-(h.l??.8)-1.25
    if(free<gap){gap=free;block=(h.speed??0)*((h.fx??0)*P.ux+(h.fz??0)*P.uz)}
  }
  // Now and then somebody brakes too late and runs wide.
  if((r.slip-=dt)<0){r.slip=60/race.level.slip*(.5+race.roll());r.wrong=1.5+race.roll()}
  r.wrong=Math.max(0,r.wrong-dt)
  const grip=spec.grip*r.grip*(r.wrong?1.22:1)
  const i=Math.min(t.n-1,Math.floor((r.s+r.v*.18)/STEP))
  // Good and bad minutes, so the order changes on the straights too.
  let want=Math.min(spec.top*r.top*(1+.045*Math.sin(clock*(.05+.05*r.nerve)+r.no*2.4)),Math.sqrt(t.pace[i]*grip))
  // A fair hand for whoever is behind: never more than the level says.
  if(race.me.finish==null)want*=1+clamp((race.me.s-r.s)/260,-1,.6)*race.level.help
  r.wish=want
  if(gap<Infinity)want=Math.min(want,Math.max(0,block)+Math.max(0,gap)*.95)
  if(gap<.1)want=Math.min(want,Math.max(0,block*.8))
  if(r.finish!=null)want=Math.min(want,Math.max(0,(t.length-1-r.s)*.9))
  const force=want>r.v?spec.accel*Math.min(1,2.4*(1-r.v/spec.boost)+.12)*(.8+.2*r.top):-spec.brake*(gap<4?.95:.72)
  const v=r.v+clamp(want-r.v,force<0?force*dt:0,force>0?force*dt:0)
  r.braking=v<r.v-.01;r.v=Math.max(0,v)
  // Sideways a bike moves as fast as it leans, and hardly at all when it crawls.
  const aim=clamp(r.want+elbow+(r.wrong?Math.sign(-near.bend||1)*.9:0),lo,hi),side=clamp((aim-r.lane)*2.1,-1,1)*Math.min(2.6,.15+r.v*.32)
  r.slide+=(side-r.slide)*(1-Math.exp(-dt*5))
  r.lane=clamp(r.lane+r.slide*dt,lo,hi)
  // The outside of a bend is the longer way round.
  r.s=Math.min(t.length,r.s+r.v*dt/clamp(1-P.bend*r.lane,.6,1.6))
  r.lean+=(clamp(Math.atan(r.v*r.v*P.bend/G)+r.slide*.05,-.72,.72)-r.lean)*(1-Math.exp(-dt*6))
  r.spin+=r.v*dt/(spec.wheel??.31)
  if(r.finish==null&&r.s>=race.gates.at(-1).s){r.finish=clock;race.order.push(r);race.events.push(['finished',r])}
}
// Where a rider is, for the picture and for whoever may run into them.
export function pose(race,r){
  place(race.t,r.s,r.lane,r)
  r.heading+=Math.atan2(r.slide,Math.max(3,r.v))
  r.fx=Math.sin(r.heading);r.fz=-Math.cos(r.heading);r.speed=r.v
  return r
}
export function standing(race){
  const m=race.me
  if(m.finish!=null)return m.place
  return 1+race.riders.filter(r=>r.finish!=null||r.s>m.s).length
}
// `player` is {x,z,fx,fz,speed}; `cars` what drives and stands about in the street.
export function step(race,dt,player,cars=[]){
  const {me,riders,t}=race
  if(race.state==='count'){
    const was=Math.ceil(race.count);race.count-=dt
    if(race.count<=0){race.state='go';race.events.push(['go'])}
    else if(Math.ceil(race.count)<was&&race.count<3)race.events.push(['count',Math.ceil(race.count)])
    for(const r of riders)pose(race,r)
    return
  }
  if(race.state==='done'&&riders.every(r=>r.finish!=null&&r.v<.1))return
  race.clock+=dt
  const mine={...player,l:.8,w:.35}
  // Only what stands near a rider matters to them.
  for(const r of riders){
    const near=[mine]
    for(const c of cars)if(Math.abs(c.x-r.x)<48&&Math.abs(c.z-r.z)<48)near.push(c)
    for(const o of riders)if(o!==r)near.push(o)
    const from=r.s;ride(race,r,near,dt)
    // Boxed in behind a jam for good: squeeze by, as everybody does in the end.
    r.stuck=r.s-from<.2*dt&&r.finish==null&&race.clock>3?r.stuck+dt:0
    if(r.stuck>5){r.s+=1.6*dt}
    pose(race,r)
    const dx=r.x-player.x,dz=r.z-player.z
    if(dx*dx+dz*dz<.64&&player.speed>1){r.slide+=Math.sign(dx*-r.uz+dz*r.ux||1)*1.6;r.v*=.985;race.events.push(['touch',r])}
  }
  if(me.finish!=null)return
  const gate=race.gates[me.gate],here=along(t,player.x,player.z,me.s,40,70),floor=me.gate?race.gates[me.gate-1].s:0
  me.off=here.off
  if(here.off<26)me.s=clamp(here.s,Math.max(0,floor-60),gate.s)
  // Driving away from the next arch for a while.
  place(t,me.s,0,Q)
  me.wrong=here.off<20&&player.speed>3&&player.fx*Q.ux+player.fz*Q.uz<-.35?me.wrong+dt:0
  if(Math.hypot(player.x-gate.at[0],player.z-gate.at[1])<gate.r){
    me.gate++;me.s=Math.max(me.s,gate.s-1)
    if(me.gate===race.gates.length){
      me.finish=race.clock;race.order.push(me);me.place=race.order.length;race.state='done'
      race.events.push(['done',me.place,me.finish])
    }else race.events.push(['gate',me.gate,race.gates.length-me.gate])
  }
}
// Where to put somebody back who has lost the way: just past the last arch, facing on, at the
// first spot with room on both sides.
export function rescue(race){
  const {t,me}=race,from=me.gate?race.gates[me.gate-1].s+2:grid(5).s,p={}
  for(let k=0;k<12;k++){
    place(t,from+k*STEP,0,p);const [left,right]=room(race,p.i)
    if(left+right<2.2&&k<11)continue
    place(t,from+k*STEP,clamp(-1,-left+.6,Math.max(-left+.6,right-.6)),p);break
  }
  return {at:[p.x,p.z],heading:p.heading}
}
// Bikes that touch: the one behind is held to the pace of the one ahead, who gets a push; side by
// side the other gives way. Returns your speed after it, from yours before.
export function jostle(race,x,z,fx,fz,v){
  for(const r of race.riders){
    const dx=r.x-x,dz=r.z-z,ahead=dx*fx+dz*fz,side=dz*fx-dx*fz
    if(Math.abs(ahead)>1.85||Math.abs(side)>.68)continue
    if(ahead>.45){
      const most=Math.max(0,r.v)+Math.max(0,ahead-1.45)*4
      if(v>most){r.v+=Math.min(2,(v-most)*.3);v=most+(v-most)*.35;race.events.push(['touch',r])}
    }
    r.slide+=(Math.sign(dz*r.ux-dx*r.uz)||1)*(.68-Math.abs(side))*3
  }
  return v
}
// Better than before? The time counts, whatever the place.
export const better=(old,now)=>!old||now.time<old.time
