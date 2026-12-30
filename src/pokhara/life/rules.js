// Who and what is out in Pokhara, when, and where it moves. Pure sums without three.js:
// src/pokhara/life/index.js draws from them and scripts/pokhara/life/check.mjs tests them.
// Metres of the city, headings clockwise from north, `sky` = {rain, cloud, fog} each 0 to 1.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),tau=Math.PI*2
export const smooth=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const bearing=(p,q)=>Math.atan2(q[0]-p[0],p[1]-q[1])
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}

// ---- The day. [from, to] in hours, the ramp at both ends, and what the weather leaves of it.
const dry=s=>1-smooth(s.rain,.12,.4),clear=s=>dry(s)*(1-smooth(s.fog,.6,.95)),any=()=>1,umbrella=s=>1-.7*smooth(s.rain,.2,.8)
export const hours={
  tours:[[[6.5,18.3]],.9,clear],            // doongas on a slow round of the lake
  ferries:[[[5.4,18.6]],.4,s=>1-smooth(s.rain,.45,.8)],
  pilgrims:[[[5.4,10.6],[16.2,18.5]],.5,s=>1-smooth(s.rain,.45,.8)],
  fishers:[[[4.9,8.6],[16.4,18.7]],.4,s=>1-smooth(s.rain,.4,.8)],
  wading:[[[10.2,16.6]],.4,any],            // buffaloes lie in the water in the heat of the day
  cormorants:[[[5.6,18.2]],.4,any],
  egrets:[[[5.3,6.6],[17.1,18.7]],.15,dry], // out at first light, home to the roost at dusk
  vultures:[[[9.2,16.4]],.7,clear],         // no warm air, no circling
  gliders:[[[9.2,15.1]],.4,clear],
  walkers:[[[4.8,21.5]],.5,umbrella],
  diners:[[[17.4,21.75]],.65,umbrella],
  joggers:[[[4.8,8.1]],.4,umbrella],
  yoga:[[[5.4,7.8]],.2,dry],
  trekkers:[[[6.2,16.4]],.6,umbrella],
  porters:[[[6,17]],.6,any],
  mules:[[[6.2,17]],.5,any],
  corn:[[[14.2,20.6]],.4,s=>1-smooth(s.rain,.5,.9)],
  bicycles:[[[7,18.8]],.3,any],
  stalls:[[[8.6,20.3]],.3,any],
  beads:[[[7.6,18]],.4,umbrella],
  fires:[[[18,22.9]],.3,dry],
  guitars:[[[18.3,22.7]],.3,dry]
}
// Share of a kind that is out, 0 to 1.
export function share(kind,hour,sky){
  const [spans,ramp,weather]=hours[kind]
  let v=0
  for(const [a,b] of spans)v=Math.max(v,smooth(hour,a-ramp,a+ramp)*(1-smooth(hour,b-ramp,b+ramp)))
  if(kind==='walkers')v*=1-.58*smooth(hour,8,10)*(1-smooth(hour,15,18))
  return v*weather(sky)
}
// Mist lies on the water from before dawn and lifts with the sun: `lie` how thick, `lift` metres it has risen.
export function morning(hour,sky){
  const thick=smooth(hour,3.2,5.2)*(1-smooth(hour,6.7,9.1))*(1-.85*smooth(sky.rain,.15,.6))
  return {lie:thick*(1-.3*sky.cloud),lift:11*smooth(hour,6.4,9.1)}
}
// Fireflies in the woods from the last weeks of spring to the middle of the monsoon.
export function fireflies(hour,day,sky){
  const late=hour<12?hour+24:hour
  return smooth(day,82,128)*(1-smooth(day,176,204))*smooth(late,18.9,19.8)*(1-smooth(late,22.8,24.2))*(1-smooth(sky.rain,.08,.3))
}
// Afternoon thunder, as in the months before the monsoon: some days a cloud builds from the ridge at three,
// wind hits the lake before the first drops, half an hour of rain, and by five the sun is back.
export const stormy=(day,turn)=>hash(day*3.7+turn*1.9)<(day>75&&day<290?.4:.07)
export function storm(hour,today){
  if(!today||hour<14.4||hour>17.2)return {cloud:0,rain:0,gust:0}
  return {cloud:smooth(hour,14.5,15.2)*(1-smooth(hour,16.4,17)),rain:smooth(hour,15.35,15.6)*(1-smooth(hour,16.1,16.5)),
    gust:smooth(hour,15,15.2)*(1-smooth(hour,16,16.6))}
}
// Wind over the lake in metres a second, with squalls that come and go.
export function wind(t,sky,gust=0){
  const squall=.5+.5*Math.sin(t*.61+2*Math.sin(t*.23))
  return 1.1+1.3*sky.cloud+3*sky.rain+gust*(5+6*squall)
}

// ---- Lines. A track is resampled at even steps so a place on it costs one look-up.
export function track(points,{closed=false,step=1,soft=false}={}){
  let p=points.map(q=>q.slice())
  if(soft){ // Catmull-Rom through the given points
    const out=[],n=p.length,at=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))]
    for(let i=0;i<(closed?n:n-1);i++)for(let k=0;k<12;k++){
      const t=k/12,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)]
      out.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3)))
    }
    if(!closed)out.push(p[n-1])
    p=out
  }
  if(closed)p=[...p,p[0]]
  let length=0;for(let i=1;i<p.length;i++)length+=far(p[i-1],p[i])
  const n=Math.max(2,Math.round(length/step)),xy=new Float64Array((n+1)*2)
  let i=1,begun=0
  for(let k=0;k<=n;k++){
    const s=length*k/n
    while(i<p.length-1&&begun+far(p[i-1],p[i])<s)begun+=far(p[i-1],p[i++])
    const l=far(p[i-1],p[i])||1,u=clamp((s-begun)/l)
    xy[2*k]=p[i-1][0]+(p[i][0]-p[i-1][0])*u;xy[2*k+1]=p[i-1][1]+(p[i][1]-p[i-1][1])*u
  }
  const gap=length/n
  // Place `s` metres along, `side` metres to the right of the way: writes x, z and the heading into `out`.
  function at(s,side=0,out=[0,0,0]){
    s=closed?((s%length)+length)%length:clamp(s,0,length)
    const f=s/gap,k=Math.min(n-1,f|0),u=f-k,x=xy[2*k],z=xy[2*k+1],dx=xy[2*k+2]-x,dz=xy[2*k+3]-z
    // Turn over a few metres and not at the corner.
    const m=Math.min(n,k+2),l=Math.max(0,k-1),h=Math.atan2(xy[2*m]-xy[2*l],xy[2*l+1]-xy[2*m+1])
    out[0]=x+dx*u+side*Math.cos(h);out[1]=z+dz*u+side*Math.sin(h);out[2]=h
    return out
  }
  return {length,at}
}
// Leave room between the two files for the player's 40 cm radius and
// each walker's 25 cm radius, including at turns in the path.
export const walkSide=i=>.71+.13*hash(i*3+1)

// There and back on one path, keeping left as in Nepal: `s` runs over twice its length.
export function patrol(line,s,side=.55,out=[0,0,0]){
  const l=line.length,u=((s%(2*l))+2*l)%(2*l)
  if(u<=l)return line.at(u,-side,out)
  line.at(2*l-u,side,out);out[2]+=Math.PI
  return out
}

// ---- Boats. Rounds on Phewa for sightseers, a ferry lane for the pilgrims south of the line the
// player rows (src/pokhara/activities.js), and spots where the Jalari fishermen of the lake throw a net.
export const rounds=[
  [[-1348,140],[-1334,60],[-1338,-60],[-1362,-160],[-1420,-205],[-1520,-150],[-1562,-20],[-1545,85],[-1450,142]],
  [[-1400,-400],[-1310,-590],[-1180,-790],[-1120,-930],[-1200,-1070],[-1400,-1100],[-1600,-950],[-1650,-700],[-1560,-480]],
  [[-1262,335],[-1180,425],[-1050,525],[-900,575],[-790,585],[-780,625],[-900,650],[-1050,618],[-1180,535],[-1272,435],[-1300,372]],
  [[-1900,-1150],[-1800,-900],[-1900,-600],[-2200,-700],[-2400,-1000],[-2200,-1250]]
]
export const lane=[[-1324.8,203.5],[-1329,210],[-1345,222],[-1390,247],[-1412,254.5],[-1422.5,253.5],[-1424,259.5],[-1414,264],[-1385,262],[-1346,240],[-1325,219]]
export const nets=[[-1356,22,.4],[-1322,-138,2.2],[-1314,98,-.8],[-1352,-262,1.3],[-1146,-800,2.8],[-1236,-650,.2],[-1000,515,-1.4],[-2050,-1290,1.9]]
export const FLOAT=.09,BOAT=[3,.65]
// How long a ferry waits, and where: at Barahi Ghat and at the island.
export const berths=[{at:lane[0],name:'Barahi Ghat'},{at:lane[5],name:'Tal Barahi'}]
export const DWELL=26,PACE={ferry:1.25,tour:.85}
// A ferry's place on its lane at time `t`: it stands DWELL seconds at each berth.
export function ferry(line,t){
  const stop=line.stop??=berthsOn(line),run=line.length/PACE.ferry,round=run+2*DWELL
  let u=((t%round)+round)%round
  const go=v=>v*PACE.ferry
  if(u<DWELL)return {s:0,wait:u/DWELL,berth:0}
  u-=DWELL
  if(go(u)<stop)return {s:go(u),wait:0,berth:-1,out:true}
  u-=stop/PACE.ferry
  if(u<DWELL)return {s:stop,wait:u/DWELL,berth:1}
  u-=DWELL
  return {s:Math.min(line.length,stop+go(u)),wait:0,berth:-1,out:false}
}
function berthsOn(line){let best=0,d=1e9;for(let s=0;s<line.length;s+=.5){const p=line.at(s),k=far(p,lane[5]);if(k<d){d=k;best=s}}return best}
export const ferryRound=line=>line.length/PACE.ferry+2*DWELL

// ---- Paragliders. One flight is worked out once: run, thermal over the south face, a spiral
// down over the lake, final into the meadow at Pame road. Everyone flies the same circuit, one
// after the other, so they are kept apart by time.
export const takeoff=[-1655,-3777],meadow=[-1752,-1281],core=[-1850,-3210]
export const GAP=88,SPEED=9.4
export function flight(ground,twin=0){
  const pts=[],dt=.5,start=takeoff,h0=bearing(start,[-1700,-3500])
  let x=start[0],z=start[1],h=h0,roll=0,t=0
  const step=(want,rate,v)=>{ // bank into the turn, roll out of it
    roll+=(want-roll)*(1-Math.exp(-dt*rate));h+=9.81*Math.tan(roll)*dt/Math.max(6,v)
    x+=Math.sin(h)*v*dt;z-=Math.cos(h)*v*dt;t+=dt
    pts.push([x,z,h,roll,t])
  }
  const toward=(q,v=SPEED)=>{const e=bearing([x,z],q)-h;step(clamp(Math.atan2(Math.sin(e),Math.cos(e))*1.7,-.42,.42),1.6,v)}
  const go=(q,near)=>{for(let i=0;i<900&&far([x,z],q)>near;i++)toward(q)}
  // Circle a point to the right: aim a little ahead on the ring.
  const ring=(c,r,turns)=>{
    let done=0,last=bearing(c,[x,z])
    for(let i=0;i<4000&&done<turns*tau;i++){
      const a=bearing(c,[x,z])+.42
      toward([c[0]+r*Math.sin(a),c[1]-r*Math.cos(a)])
      const b=bearing(c,[x,z]);done+=Math.atan2(Math.sin(b-last),Math.cos(b-last));last=b
    }
  }
  pts.push([x,z,h,0,0])
  const c=[core[0]+(twin?-26:12),core[1]+(twin?18:-10)]
  go(c,60);const enter=pts.length-1
  ring(c,twin?52:44,4);const leave=pts.length-1
  const high=[-2020,-1500],pool=[-2060,-760]
  go(high,70)
  const before=pts.length
  // As many turns over the water as the height asks for: a glider sinks about 1.7 m/s.
  const Y0=ground(...start),Y1=ground(...meadow),climb=(pts[leave][4]-pts[enter][4])*1.35
  const top=Y0+climb,need=(top-Y1)/1.75-(pts[before-1][4]-pts[leave][4])-190
  ring(pool,64,clamp(Math.round(need/(tau*64/SPEED)),1,14)+(twin?.25:0))
  go([-1880,-620],36);go([-1772,-880],40);go([-1754,-1150],24)
  for(let i=0;i<80&&far([x,z],meadow)>3.2;i++)toward(meadow,Math.max(4.6,SPEED-1.2*(i>18?Math.min(3.6,(i-18)*.3):0)))
  const end=pts[pts.length-1][4],n=pts.length,y=new Float64Array(n)
  // The height afterwards: up in the thermal, evenly down from its top, a flare over the grass.
  const te=pts[enter][4],tl=pts[leave][4],land=ground(x,z)
  for(let i=0;i<n;i++){
    const s=pts[i][4]
    const a=Y0+Math.min(6,s*.5)-Math.max(0,s-14)*.55
    const low=Y0+6-Math.max(0,te-14)*.55
    y[i]=s<=te?a:s<=tl?low+(s-te)*1.35:0
    if(s>tl){const u=(s-tl)/(end-tl),head=low+(tl-te)*1.35;y[i]=land+(head-land)*(1-u)}
  }
  for(let i=0;i<n;i++){const left=end-pts[i][4];if(left<5)y[i]=land+(y[i]-land)*(.35+.13*left)}
  y[n-1]=land
  return {pts,y,end,enter:te,leave:tl,start,heading:h0,touch:[x,z],turn:pts[n-1][2]}
}
// Seconds before the run and after the landing, on the ground: lay out, clip in; gather the wing, walk off.
export const BEFORE=34,RUN=4,AFTER=46
export function glider(f,t,out={}){
  out.canopy=1;out.phase='air';out.roll=0;out.brake=.2
  if(t<BEFORE+RUN){
    const u=Math.max(0,t-BEFORE),d=.5*3.4*u*u // running up to seven metres a second
    const back=RUN*RUN*.5*3.4
    out.x=f.start[0]-Math.sin(f.heading)*(back-d);out.z=f.start[1]+Math.cos(f.heading)*(back-d);out.y=null
    out.heading=f.heading;out.phase=t<BEFORE?'wait':'run';out.canopy=smooth(t,BEFORE-5,BEFORE+1.6)
    return out
  }
  const s=t-BEFORE-RUN
  if(s>=f.end){
    out.x=f.touch[0];out.z=f.touch[1];out.y=null;out.heading=f.turn;out.phase='down'
    out.canopy=1-smooth(s-f.end,.6,4.2)
    return out
  }
  const k=s/.5,i=Math.min(f.pts.length-2,k|0),u=k-i,a=f.pts[i],b=f.pts[i+1]
  out.x=a[0]+(b[0]-a[0])*u;out.z=a[1]+(b[1]-a[1])*u;out.y=f.y[i]+(f.y[i+1]-f.y[i])*u
  out.heading=a[2]+(b[2]-a[2])*u;out.roll=a[3]+(b[3]-a[3])*u;out.brake=clamp(.2+.12*Math.abs(out.roll)+(f.end-s<5?.16*(5-(f.end-s)):0))
  return out
}
export const circuit=(...flights)=>{
  const longest=Math.max(...flights.map(f=>f.end))+BEFORE+RUN+AFTER
  const count=Math.ceil(longest/GAP)
  return {count,round:count*GAP}
}

// ---- Birds in the same warm air, wider and higher than the wings. Everything in one thermal
// turns the same way: to the right.
export function soaring(i,t,out={}){
  const r=108+10*(i%4),v=8.6+.5*(i%3),a=i*2.399+t*v/r,drift=18*Math.sin(t*.013+i)
  // Some under the height where the wings come in, some over their heads. Metres over the core's own ground.
  const high=(i%2?500+30*i:118+17*i)+10*Math.sin(t*.021+i*1.7)
  out.x=core[0]+drift+r*Math.sin(a);out.z=core[1]-.6*drift-r*Math.cos(a);out.above=high
  out.heading=a+Math.PI/2;out.roll=.34+.05*Math.sin(t*.7+i);out.scale=i%3===2?.72:1
  return out
}
// The V of egrets over the lake, and cormorants low over the water. s = metres along.
export const roost=[[-2600,-1500],[-1900,-700],[-1560,-120],[-1475,232]],low=[[-1360,-420],[-1420,-60],[-1480,120],[-1620,-40],[-1660,-360],[-1500,-560]]

// ---- Holding back. Whoever moves waits for the player instead of walking through him.
export const waits=(x,z,h,p,reach,half)=>{
  const dx=p[0]-x,dz=p[1]-z,ahead=dx*Math.sin(h)-dz*Math.cos(h),side=dx*Math.cos(h)+dz*Math.sin(h)
  return ahead>-.2&&ahead<reach&&Math.abs(side)<half
}
