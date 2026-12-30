// Drives with the traffic along the ways of Pokhara's jobs: no vehicle may stand for good in
// front of the player where its own route happened to end.
//   sh scripts/pokhara/run scripts/pokhara/ends-check.mjs [route …]
import {data as d,index as ix} from './real.mjs'
import {network} from '../../src/navigation.js';import {within} from '../../src/survey.js';import {createTraffic,intersects} from '../../src/traffic.js'
const g=network(d.nodes,d.roads,within(d)),fps=20,want=process.argv.slice(2).map(Number)
let T=0,Q=0
const routes=[[[-1054,-494],[362,1026],9],[[362,1026],[-920,339],9],[[-1212,-1291],[-1061,267],9],[[-483,598],[-1110,-380],8],[[2260,-1507],[1559,-3053],9],[[967,1094],[-683,470],9]]
for(const [a,b,v] of routes.filter((_,i)=>!want.length||want.includes(i))){
  let pts=path(a,b),seg=0,u=0,x=pts[0][0],z=pts[0][1],h=0
  const t=createTraffic(null,{data:d},null,ix,g,d.nodes,false),seen=new Set(),ids=new Set(),waits=new Map(),tight=new Map();let where, stood=0,longest=0,ov=0,wall=0,ms=0,worst=0,queued=new Map()
  for(let i=0;i<fps*150&&seg<pts.length-1;i++){
    // 90 s of driving, then a minute standing at the kerb, as a player does who reads the map.
    const stay=i>fps*90;if(!stay)u+=v/fps
    let L=Math.hypot(pts[seg+1][0]-pts[seg][0],pts[seg+1][1]-pts[seg][1])
    while(u>L&&seg<pts.length-2){u-=L;seg++;L=Math.hypot(pts[seg+1][0]-pts[seg][0],pts[seg+1][1]-pts[seg][1])}
    if(u>L)break
    const A=pts[seg],B=pts[seg+1];x=A[0]+(B[0]-A[0])*u/L;z=A[1]+(B[1]-A[1])*u/L;h=Math.atan2(B[0]-A[0],-(B[1]-A[1]))
    const q=performance.now();t.update([x,z],h,1/fps);t.events();const e=performance.now()-q;ms+=e;if(i>5)worst=Math.max(worst,e)
    const cs=t.inspect().filter(c=>!c.parked)
    for(const c of cs){ids.add(c.id)
      const dx=c.x-x,dz=c.z-z,dd=Math.hypot(dx,dz)
      if(c.i>=c.path.length-2&&dd<140&&dx*Math.sin(h)-dz*Math.cos(h)>0){stood+=1/fps;seen.add(c.id);const n=(waits.get(c.id)??0)+1/fps;waits.set(c.id,n);if(n>longest){longest=n;where=[c.kind,Math.round(c.x),Math.round(c.z)]}}
      if(ix.inside(c.x,c.z,c.w))wall++
      if((waits.get(c.id)??0)>2&&c.speed<.1){
        // Whoever stands for good leaves room to pass.
        const l=ix.nearest(c.x,c.z,l=>l.k>=1&&l.w>=4)?.lane
        if(l&&!l.way&&l.w>=5){const n=1/Math.sqrt(l.d2),same=Math.sign(l.dx*c.fx+l.dz*c.fz),off=((c.x-l.a[0])*l.dz-(c.z-l.a[1])*l.dx)*n*same,room=l.w/2+off-c.w;if(room<2.9)tight.set(c.id,c.kind+' '+Math.round(c.x)+','+Math.round(c.z)+' room '+room.toFixed(1)+' of '+l.w)}
      }
      if(c.i<c.path.length-2&&c.speed<.1&&dd<140)queued.set(c.id,(queued.get(c.id)??0)+1/fps)
      for(const o of cs)if(o.id<c.id&&intersects(c,o))ov++}
  }
  const stuck=[...queued.values()].filter(n=>n>25).length;Q+=stuck
  T+=tight.size;if(ov||wall||stuck||tight.size>2)process.exitCode=1
  console.log(a+'→'+b,'vehicles',ids.size,'ended in sight',seen.size,'car-seconds',stood|0,'longest',longest.toFixed(0)+' s',where,'in the way',tight.size,[...tight.values()].slice(0,4).join(' | '),'others stood over 25 s',stuck,'overlap',ov,'walls',wall,'ms avg',(ms/fps/150).toFixed(2),'worst',worst.toFixed(1))
}
console.log('standing in the way:',T,'held up:',Q);
function path(a,b){
  const near=p=>{let best=1e9,k=0;for(const n of g.edges.keys?.()??Object.keys(g.edges)){const q=d.nodes[n];if(!q)continue;const e=Math.hypot(q[0]-p[0],q[1]-p[1]);if(e<best&&[...(g.edges[n]??[])].some(([,l])=>l.metres)){best=e;k=+n}}return k}
  const s=near(a),t=near(b),D=new Map([[s,0]]),P=new Map(),Q=[[0,s]],H=n=>Math.hypot(d.nodes[n][0]-d.nodes[t][0],d.nodes[n][1]-d.nodes[t][1])
  const done=new Set()
  while(Q.length){let bi=0;for(let i=1;i<Q.length;i++)if(Q[i][0]<Q[bi][0])bi=i;const [,n]=Q.splice(bi,1)[0];if(n===t)break;if(done.has(n))continue;done.add(n)
    for(const [m,e] of g.edges[n]){if(!e.metres)continue;const c=D.get(n)+e.metres*(e.k>=2||e.lane?.k>=2?1:2.5);if(c<(D.get(m)??1e9)){D.set(m,c);P.set(m,n);Q.push([c+H(m),m])}}}
  const out=[];for(let n=t;n!=null;n=P.get(n))out.unshift(d.nodes[n]);return out}
