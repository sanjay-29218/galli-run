// Walk and drive the hilltops, the falls, the caves and the gorge with the game's own movement,
// without a browser: a straight-minded player who only knows the next point.
//   node --import ./scripts/pokhara/register.mjs scripts/pokhara/wild-walk.mjs
import {data,index,rise} from './real.mjs'
import * as places from '../../src/pokhara/places/index.js'
import {crossings,shape} from '../../src/pokhara/seti.js'
const {newSession}=await import('../../src/session.js')
const s=newSession(data,index)
let bad=0
const say=(ok,...a)=>{if(!ok)bad++;console.log(ok?'ok  ':'BAD ',...a)}
// Walks through the points; reports where it gets stuck, how far it climbed and the biggest jolt.
function walk(name,points,{climb=0,below=null}={}){
  s.visit(points[0],0)
  let {pos,y}=s.state(),low=1e9,high=-1e9,jolt=0,lastH=y+rise(...pos),swept=false
  if(Math.hypot(pos[0]-points[0][0],pos[1]-points[0][1])>1)return say(false,name,'cannot stand at the start, pushed to',pos.map(v=>v.toFixed(1)).join(' '))
  for(const [i,q] of points.slice(1).entries()){
    let t=0
    for(;t<1200;t++){
      const p=s.state().pos,d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<.35)break
      s.step(1/60,[(q[0]-p[0])/d,(q[1]-p[1])/d,3])
      const v=s.state(),h=v.y+rise(...v.pos);jolt=Math.max(jolt,Math.abs(h-lastH));lastH=h;low=Math.min(low,h);high=Math.max(high,h)
      if(s.events.some(e=>e[0]==='swept'))swept=true
      s.events.length=0
    }
    if(t===1200){const p=s.state();return say(false,name,'stuck before point',i+1,q.map(v=>v.toFixed(1)).join(' '),'at',p.pos.map(v=>v.toFixed(2)).join(' '),'y',p.y.toFixed(2))}
  }
  say(!swept&&high-low>=climb&&jolt<.3,name,'climb',(high-low).toFixed(1),'m, biggest jolt',jolt.toFixed(2),'m',swept?'SWEPT AWAY':'')
}
const on=(p,a)=>(u,v)=>[p.at[0]+u*Math.cos(a)-v*Math.sin(a),p.at[1]+u*Math.sin(a)+v*Math.cos(a)]
const loop=(P,r,a,b)=>Array.from({length:24},(_,i)=>{const t=a+(b-a)*i/23;return P(r*Math.sin(t),r*Math.cos(t))})
const P=on(places.peace,-1.2009),Q=on(places.shiva,.57),T=on(places.tower,.58)
walk('pagoda, stair and lower terrace',[P(0,32),P(0,18.2),P(4.1,17.4),P(4.1,14.6),...loop(P,14.2,.29,5.99)],{climb:3})
walk('pagoda, upper terrace',[P(0,32),P(0,9.9),...loop(P,9.9,.05,6.2)],{climb:4})
walk('Shiva, gate to gallery and round it',[Q(-1,43.2),Q(4.6,36),Q(5.2,27),Q(9,24.5),Q(4.7,15.6),Q(0,14.6),...loop(Q,12.15,.5,5.78)],{climb:4})
walk('tower, up to the deck',[T(0,24.4),T(0,3),T(3,2.5),T(3,-3.4)],{climb:8})
walk('tower, seat rows',[T(0,24.4),T(6.4,21.6),T(6,-7.6),T(0,-7.6),T(0,-14.6),T(9,-14.6)],{climb:1.2})
walk('take-off, jeeps to the field',[places.meadow.stops[1].slice(0,2),...[2,5,9].map(k=>[places.meadow.stops[1][0]+.889*k,places.meadow.stops[1][1]+.459*k]),places.meadow.stops[0].slice(0,2)])
walk('falls, along the rail to the pond',[places.falls.stops[0].slice(0,2),[-902.5,2170.5],[-907,2178.5],[-911.5,2182.3],[-918,2178],[-916.5,2166],[-917,2156],[-914,2150.5]])
const g=places.gupt,ring=(r,a)=>[g.at[0]+r*Math.cos(a*Math.PI/180),g.at[1]+r*Math.sin(a*Math.PI/180)],down=[[-1067.8,2252.2],g.stops[0].slice(0,2),ring(8,210),ring(5.3,210)]
for(let a=205;a>-36;a-=10)down.push(ring(5.3,a))
const hall=(p,k)=>p.cave.st.filter((_,i)=>i%5===3&&i<p.cave.st.length*k).map(q=>[q.x,q.z])
walk('Gupteshwor, lane to the shrine',[...down,...hall(g,.3)],{climb:6})
for(const k of ['mahendra','bat']){const p=places[k];const way=[p.F(-2.4,.5),p.F(1,.6),p.F(p.D,.5),...hall(p,.85)];walk(p.name+', in',way,{climb:3.5});walk(p.name+', in and out',[...way,...way.slice(0,-1).reverse()],{climb:3.5})}
// Along both rims beside the parks, three metres back from the edge.
const st=shape().st
for(const [name,x,z] of [['K.I. Singh park',2338,-1003],['Ramghat',2040,-3984]])for(const side of [-1,1]){
  const near=st.map((q,i)=>[Math.hypot((q.l[0]+q.r[0])/2-x,(q.l[1]+q.r[1])/2-z),i]).sort((a,b)=>a[0]-b[0])[0][1],line=[]
  for(let i=near-4;i<=near+4;i++){const q=st[i],k=side<0?q.l:q.r;line.push([k[0]+q.nx*side*3,k[1]+q.nz*side*3])}
  const free=line.filter(p=>!index.inside(...p,.5));if(free.length>1)walk(name+' rim '+(side<0?'one side':'other side'),free)
}
// Every bridge both ways in a car and on a motorbike.
for(const kind of ['hatch','dirt'])for(const [i,c] of crossings.entries()){
  if(c.w<3.2&&kind==='hatch'||c.k===0)continue
  for(const way of [1,-1]){
    const L=c.l+24,from=way>0?-12:c.l+12,p=[c.x+c.u*from,c.z+c.v*from],h=Math.atan2(c.u*way,-c.v*way)
    s.visit(p,h)
    s.mount(kind,p,h)
    if(!s.state().ride){say(false,'bridge',i,kind,'cannot start');continue}
    let far=0,off=0,hit=0,rough=0,last=rise(...s.state().pos)
    for(let t=0;t<60*14&&far<L-1;t++){
      const q=s.state(),side=(q.pos[0]-c.x)*-c.v+(q.pos[1]-c.z)*c.u,a=Math.atan2(c.u*way,-c.v*way),e=Math.atan2(Math.sin(a-q.heading),Math.cos(a-q.heading))
      s.step(1/60,null,{throttle:q.ride&&q.ride.v<9?1:0,steer:Math.max(-1,Math.min(1,e*3-side*way*.25))})
      const r=s.state();far=way*((r.pos[0]-c.x)*c.u+(r.pos[1]-c.z)*c.v-from);off=Math.max(off,Math.abs(side));const y=rise(...r.pos)+r.y;rough=Math.max(rough,Math.abs(y-last));last=y
      hit+=s.events.filter(e=>e[0]==='bump').length;s.events.length=0
    }
    say(far>=L-1&&rough<.35,'bridge',i,kind,way>0?'there':'back',`w ${c.w} l ${c.l.toFixed(0)}`,'reached',far.toFixed(0),'of',L.toFixed(0),'bumps',hit,'jolt',rough.toFixed(2))
    s.abandon()
  }
}
for(const [i,c] of crossings.entries())if(c.w<3.2||c.k===0)walk('foot bridge '+i,[-6,c.l/2,c.l+6].map(t=>[c.x+c.u*t,c.z+c.v*t]))
console.log(bad?bad+' failed':'all fine');process.exitCode=bad?1:0
