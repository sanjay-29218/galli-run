// Drive with the traffic along six long routes: vehicles must not stop dead in
// sight where their own route happened to end. node scripts/ends-check.mjs
import {lake} from './ground.mjs';import {journeys} from './pokhara/sites.mjs';import {valley} from './load.mjs';import {cityIndex} from '../src/spatial.js';import {places} from '../src/places/index.js'
import {network} from '../src/navigation.js';import {within} from '../src/survey.js';import {createTraffic,intersects} from '../src/traffic.js'
const d=valley(),ix=cityIndex(d,places),g=network(d.nodes,d.roads,within(d)),fps=20
let T=0
for(const [a,b,v] of lake?journeys:[[[4238,3400],[9700,3760],13],[[9700,3760],[4238,3400],13],[[-2700,1400],[312,604],9],[[312,604],[1570,3645],8],[[1570,3645],[-2700,1400],9],[[3995,2296],[2300,-1500],11]]){
  let pts=path(a,b),seg=0,u=0,x=pts[0][0],z=pts[0][1],h=0
  const t=createTraffic(null,{data:d},null,ix,g,d.nodes,false),seen=new Set(),ids=new Set();let stood=0,ov=0,wall=0,ms=0,worst=0,grown=0
  const previous=new Set(),arrivals=new Set(),unplanned=new Set()
  let missing=0,appearing=0
  for(let i=0;i<fps*120&&seg<pts.length-1;i++){
    u+=v/fps
    let L=Math.hypot(pts[seg+1][0]-pts[seg][0],pts[seg+1][1]-pts[seg][1])
    while(u>L&&seg<pts.length-2){u-=L;seg++;L=Math.hypot(pts[seg+1][0]-pts[seg][0],pts[seg+1][1]-pts[seg][1])}
    if(u>L)break
    const A=pts[seg],B=pts[seg+1];x=A[0]+(B[0]-A[0])*u/L;z=A[1]+(B[1]-A[1])*u/L;h=Math.atan2(B[0]-A[0],-(B[1]-A[1]))
    const q=performance.now();t.update([x,z],h,1/fps);t.events();const e=performance.now()-q;ms+=e;if(i>5)worst=Math.max(worst,e)
    const all=t.inspect(),cs=all.filter(c=>!c.parked)
    const visible=c=>{
      const dx=c.x-x,dz=c.z-z,ahead=dx*Math.sin(h)-dz*Math.cos(h)+4.7
      return dx*dx+dz*dz<150**2&&Math.abs(dx*Math.cos(h)+dz*Math.sin(h))<ahead+c.w
    }
    for(const c of previous)if(!all.includes(c)&&visible(c))missing++
    for(const c of all){
      if(i&&!previous.has(c)&&visible(c)&&!c.stand)appearing++
      if(c.parked&&c.berth&&visible(c))arrivals.add(c.id)
    }
    previous.clear()
    for(const c of all)previous.add(c)
    for(const c of cs){ids.add(c.id)
      const dx=c.x-x,dz=c.z-z,dd=Math.hypot(dx,dz)
      if(c.i>=c.path.length-2&&dd<140&&dx*Math.sin(h)-dz*Math.cos(h)>0){stood+=1/fps;seen.add(c.id)}
      if(!c.berth&&c.i>=c.path.length-1&&c.speed===0&&visible(c))unplanned.add(c.id)
      if(ix.inside(c.x,c.z,c.w))wall++
      for(const o of cs)if(o.id<c.id&&intersects(c,o))ov++}
  }
  T+=seen.size;if(ov||wall||missing||appearing)process.exitCode=1
  console.log({missing,appearing,parked:arrivals.size,stoppedAtEnd:unplanned.size})
  console.log(a+'→'+b,'vehicles',ids.size,'ended in sight',seen.size,'car-seconds',stood|0,'overlap',ov,'walls',wall,'ms avg',(ms/fps/120).toFixed(2),'worst',worst.toFixed(1))
}
console.log('ended in sight, all routes:',T);if(T>45)process.exitCode=1
function path(a,b){
  const near=p=>{let best=1e9,k=0;for(const n of g.edges.keys?.()??Object.keys(g.edges)){const q=d.nodes[n];if(!q)continue;const e=Math.hypot(q[0]-p[0],q[1]-p[1]);if(e<best&&[...(g.edges[n]??[])].some(([,l])=>l.metres)){best=e;k=+n}}return k}
  const s=near(a),t=near(b),D=new Map([[s,0]]),P=new Map(),Q=[[0,s]],H=n=>Math.hypot(d.nodes[n][0]-d.nodes[t][0],d.nodes[n][1]-d.nodes[t][1])
  const done=new Set()
  while(Q.length){let bi=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[bi][0])bi=i;const [,n]=Q.splice(bi,1)[0];if(n===t)break;if(done.has(n))continue;done.add(n)
    for(const [m,e] of g.edges[n]){if(!e.metres)continue;const c=D.get(n)+e.metres*(e.k>=2||e.lane?.k>=2?1:2.5);if(c<(D.get(m)??1e9)){D.set(m,c);P.set(m,n);Q.push([c+H(m),m])}}}
  const out=[];for(let n=t;n!=null;n=P.get(n))out.unshift(d.nodes[n]);return out}
