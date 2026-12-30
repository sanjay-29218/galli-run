// Caves one can walk through. A cave is a line of stations under the ground; its floor counts
// only for those who are already below (y < -2.2), so the garden above it stays a garden.
// Its rock is lit by its own lamps, worked out per corner while it is built.
import {rise} from '../terrain.js'
import {growing,crag,scoop,noise,random,shade,lerp,clamp,step,DEN,LIT,WHITE} from './rock.js'
export const BELOW=-2.2,PITCH=.7
// path: [[x, z, y, half width, height]…]; y above the ground at `at`. lamps: [x, z, y, power, 0xrrggbb]
export function cavern({at,path,lamps=[],wet=.6,smooth=.4,seed=1,tone=0xd8c8b0,dim=.085,open=()=>null,shut=[],end=Infinity}){
  const st=[]
  for(let i=1;i<path.length;i++){
    const p=path[Math.max(0,i-2)],a=path[i-1],b=path[i],q=path[Math.min(path.length-1,i+1)],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/PITCH))
    for(let k=i===1?0:1;k<=n;k++){
      const t=k/n,u=t*t,v=u*t,e=step(0,1,t)
      const c=d=>.5*(2*a[d]+(b[d]-p[d])*t+(2*p[d]-5*a[d]+4*b[d]-q[d])*u+(3*a[d]-p[d]-3*b[d]+q[d])*v)
      st.push({x:c(0),z:c(1),y:lerp(a[2],b[2],t),hw:lerp(a[3],b[3],e),h:lerp(a[4],b[4],e)})
    }
  }
  const M=st.length-1
  st.forEach((s,i)=>{const a=st[Math.max(0,i-1)],b=st[Math.min(M,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);s.fx=(b.x-a.x)/l;s.fz=(b.z-a.z)/l})
  const box=[Math.min(...st.map(s=>s.x-s.hw)),Math.min(...st.map(s=>s.z-s.hw)),Math.max(...st.map(s=>s.x+s.hw)),Math.max(...st.map(s=>s.z+s.hw))]
  let base=null
  const datum=()=>base??=rise(...at)
  const to=(x,z,y)=>y+datum()-rise(x,z) // height above `at` → above the ground right here
  // Best station whose hall holds the point: [station, how far from the middle, 0 to 1].
  function hall(x,z){
    if(x<box[0]||z<box[1]||x>box[2]||z>box[3])return null
    let best=null,r=1
    for(const s of st){const d=Math.hypot(x-s.x,z-s.z)/(s.hw-.35);if(d<r){r=d;best=s}}
    if(!best)return null
    // Height of the floor runs on between the stations.
    const f=(x-best.x)*best.fx+(z-best.z)*best.fz,i=st.indexOf(best),o=st[clamp(i+(f<0?-1:1),0,M)],l=Math.hypot(o.x-best.x,o.z-best.z)||1
    return {s:best,r,y:lerp(best.y,o.y,clamp(Math.abs(f)/l)*(o===best?0:1))}
  }
  const floor=(x,z)=>{const h=hall(x,z);return h?to(x,z,h.y):null}
  // Light of the lamps on a face, as a colour with 1 = full.
  function light(x,y,z,n){
    let r=dim,g=dim*.96,b=dim*.9
    for(const [u,v,w,power,c] of lamps){
      const dx=u-x,dy=w-y,dz=v-z,d=Math.hypot(dx,dy,dz)||1,face=n?.46+.54*Math.max(0,(n[0]*dx+n[1]*dy+n[2]*dz)/d):.8
      const k=1.15*power*face/(1+(d/2.9)**2)
      r+=k*(c>>16)/255;g+=k*(c>>8&255)/255;b+=k*(c&255)/255
    }
    return [r,g,b]
  }
  const lit=(c,[r,g,b],k=1)=>Math.round(clamp((c>>16)/255*r*k)*255)<<16|Math.round(clamp((c>>8&255)/255*g*k)*255)<<8|Math.round(clamp((c&255)/255*b*k)*255)
  const paint=(c,x,z,y,k=1)=>lit(c,light(x,y,z),k)
  // The rock around a station. `a` runs once round: right wall, vault, left wall, floor.
  function point(i,a){
    const s=st[i],C=Math.cos(a),S=Math.sin(a),px=-s.fz,pz=s.fx,edge=i===M?.0:1
    if(S<-.02){
      const o=C*(s.hw+.25)*edge
      return [s.x+px*o,s.y+.05*noise(s.x*.9+o,1,s.z*.9)+.5*Math.max(0,Math.abs(o)-s.hw+.55),s.z+pz*o]
    }
    let o=C*s.hw,y=s.y+(s.h)*Math.max(0,S)**.75
    const x=s.x+px*o,z=s.z+pz*o,rough=lerp(crag(x+seed*9,y,z,{bed:.8,ledge:.34,bulge:.5,joints:.25}),scoop(x+seed*5,y,z,2.4,.8),smooth)
    // Wide halls bulge and recede by a metre; narrow passages keep room to pass.
    const swell=noise(x*.31+seed*3,y*.42,z*.31)+.5*noise(x*.8,y*.9+seed,z*.8),big=step(1.5,3,s.hw)
    const out=lerp(.35,.75,big)-Math.min(lerp(.5,1.35,big),rough*lerp(.6,1.05,big)+swell*lerp(.15,.75,big))
    o+=C*out;y+=S*out*(.55+.45*S)
    return [s.x+px*o*edge,y*edge+(1-edge)*(s.y+s.h*.4),s.z+pz*o*edge]
  }
  function* rock(b){
    const n=26
    yield* growing(b,n,M,(j,k)=>point(k,j/n*6.283185),(j,k,p,q)=>{
      const s=st[k],a=j/n*6.283185,d=[s.x-p[0],s.y+s.h*.45-p[1],s.z-p[2]],flip=q[0]*d[0]+q[1]*d[1]+q[2]*d[2]<0?-1:1
      const under=Math.sin(a)<0,l=light(p[0],p[1],p[2],q.map(v=>v*flip)),t=.86+.22*noise(p[0]*.5,p[1]*.8,p[2]*.5)
      return [lit(tone,l,t),under?.95:wet*(.65+.6*noise(p[0]*.4,2,p[2]*.4)),-1]
    },{id:DEN,datum:datum(),ring:true})
  }
  // Drip stones: hanging and standing, grown together here and there.
  function dripstone(b,count,r0=.10){
    for(let k=0;k<count;k++){
      const r=n=>random(seed*131+k,n),i=2+Math.floor(r(1)*(M-4)),s=st[i]
      if(s.hw<1.9)continue
      const a=.35+2.44*r(2),p=point(i,a),long=Math.min(s.h*.55,.25+1.3*r(3)**2*(s.h/4)),w=r0*(.6+1.2*r(4)),y=p[1]+.12,c=q=>paint(tone,p[0],p[2],q,.92)
      b.lathe(p[0],p[2],[[w,0],[w*.62,-long*.3],[w*.45,-long*.62],[w*.16,-long*.92],[0,-long]].reverse().map(([q,h])=>[q,to(p[0],p[2],y+h)]),c(y-long*.5),DEN,7,3)
      if(r(5)<.35&&Math.abs(Math.cos(a))*s.hw>1.3){
        const h=long*(.4+.5*r(6)),g=s.y
        b.lathe(p[0],p[2],[[w*1.7,0],[w*1.3,h*.3],[w*.9,h*.7],[w*.5,h*.93],[0,h]].map(([q,v])=>[q,to(p[0],p[2],g+v)]),c(g+h*.5),DEN,7,3)
      }
    }
  }
  function bulbs(b,wire=true){
    for(const [i,[x,z,y,power,c]] of lamps.entries()){
      if(power<.25)continue
      b.blob(x,z,to(x,z,y),.07,.09,.07,shade(c,1.6)|0x303030,LIT,8)
      b.drum(x,z,to(x,z,y+.07),.075,.07,paint(0x2f3436,x,z,y,.6),LIT,.05,8)
      if(wire)b.drum(x,z,to(x,z,y+.13),.008,.9,0x15130f,LIT,.008,4)
    }
  }
  // Things built with the usual tools since `from` take the light of the lamps.
  function relight(b,from){
    const a=b.data.buffer
    for(let i=from;i<b.data.length;i+=10){
      if(a[i+6]===DEN||a[i+6]===WHITE)continue
      const l=light(a[i],a[i+1]+rise(a[i],a[i+2])-datum(),a[i+2])
      for(let k=0;k<3;k++)a[i+3+k]=Math.min(1.1,a[i+3+k]*l[k]*.66)
      a[i+6]=LIT
    }
  }
  // `open(x,z)`: the floor of the shaft or stair that leads down, null beside it.
  const inside=(x,y,z)=>{
    const o=open(x,z)
    if(o!==null&&y>o+.3)return true
    const h=hall(x,z)
    return !!h&&y>to(x,z,h.y)+.25&&y<to(x,z,h.y+h.s.h*Math.max(.12,1-h.r*h.r)**.4)-.25
  }
  // How much of the way from the player's head to the camera is clear, 0 to 1.
  function lens(x,y,z,u,v,w){
    for(let k=1;k<=30;k++){const t=k/30;if(!inside(lerp(x,u,t),lerp(y,v,t),lerp(z,w,t)))return Math.max(.08,(k-1.4)/30)}
    return 1
  }
  const deep={
    box:[box[0]-2,box[1]-2,box[2]+2,box[3]+2],
    floor(x,z,y){return y<BELOW?floor(x,z):null},
    under:(x,z,y)=>y<BELOW&&(open(x,z)!==null||hall(x,z)!==null),
    barred(x,z){if(shut.some(([u,v,r])=>Math.hypot(x-u,z-v)<r))return true;const h=open(x,z)===null&&hall(x,z);return !!h&&st.indexOf(h.s)>end},
    lens
  }
  return {st,floor,hall,light,paint,lit,point,rock,dripstone,bulbs,relight,deep,to,box,
    middle:[(box[0]+box[2])/2,(box[1]+box[3])/2],radius:Math.hypot(box[2]-box[0],box[3]-box[1])/2+2.5}
}
export {DEN,LIT,WHITE}
