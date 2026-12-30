// The rock of the Pokhara valley: beds of river pebbles in a pale lime matrix between finer,
// harder layers that stand out as ledges. Everything is a displaced sheet, so a cliff, a carved
// bowl, a cave wall and a boulder share one skin and one shader (torrent.js, ids 120 to 123).
// Heights are metres above `datum`; pass the ground height of the place, or 0 for real heights.
import {rise} from '../terrain.js'
export const ROCK=120,DEN=121,WHITE=122,LIT=123

const hash=(x,y,z)=>{
  let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(z|0,2147483647-1271)
  h=Math.imul(h^(h>>>13),1274126177)
  return ((h^(h>>>16))>>>0)/4294967296
}
export const random=(a,b=0)=>hash(a*7919+13,b*104729+7,17)
const ease=t=>t*t*(3-2*t),floor=Math.floor
export const lerp=(a,b,t)=>a+(b-a)*t
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
export const step=(a,b,v)=>ease(clamp((v-a)/(b-a)))
// Smooth noise, -1 to 1.
export function noise(x,y,z){
  const i=floor(x),j=floor(y),k=floor(z),u=ease(x-i),v=ease(y-j),w=ease(z-k)
  const row=(a,b)=>lerp(hash(i,a,b),hash(i+1,a,b),u)
  return lerp(lerp(row(j,k),row(j+1,k),v),lerp(row(j,k+1),row(j+1,k+1),v),w)*2-1
}
// How far a face stands out at a point, in metres: beds of uneven thickness with a hard lip and
// a hollow under it, broad bulges, and upright joints where blocks have come away.
export function crag(x,y,z,{bed=1.5,ledge=.55,bulge=.9,joints=.35}={}){
  const h=(y+.7*noise(x*.05,3.1,z*.05)+.25*noise(x*.3,y*.1,z*.3))/bed,k=floor(h),f=h-k
  const out=hash(k,5,9)*1.3-.45,next=hash(k+1,5,9)*1.3-.45
  // The lip holds through most of the bed; the soft foot below it is washed back.
  const lip=lerp(out,next,step(.80,1,f))-.45*step(.30,0,f)*(out>.2?1:.3)
  const swell=noise(x*.11,y*.09,z*.11)*.7+noise(x*.29,y*.24,z*.29)*.35
  const j=Math.abs(noise(x*.21+k*.13,k*.7,z*.21)),crack=-step(.10,.0,j)
  return lip*ledge+swell*bulge+crack*joints+.10*noise(x*1.7,y*1.9,z*1.7)
}
// Water has polished this rock: hollows meet in sharp ribs, no ledges.
export function scoop(x,y,z,size=2.6,deep=.9){
  const a=1-Math.abs(noise(x/size,y/(size*.8),z/size)),b=1-Math.abs(noise(x/size*2.1+9,y/size*2.4,z/size*2.1))
  return (a*a*.75+b*b*.25-.45)*deep+.12*noise(x*.9,y*3.1,z*.9)
}
// A grid of points `at(i,j)` → [x,y,z] with smooth normals. `skin(i,j,p,n)` → [tint, wet, moss].
// The normal faces the side from which i runs right and j runs down.
export function sheet(...a){for(const _ of growing(...a));}
// The same a few hundred corners at a time, for whoever builds while the game runs.
export function* growing(b,nu,nv,at,skin,{id=ROCK,datum=0,ring=false}={}){
  const w=nu+1,P=new Float32Array(w*(nv+1)*3)
  let work=0
  for(let j=0;j<=nv;j++){
    for(let i=0;i<=nu;i++)P.set(at(i,j),(j*w+i)*3)
    if((work+=w)>420){work=0;yield}
  }
  const N=new Array(w*(nv+1)),S=new Array(N.length)
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    if(!i&&(work+=w)>900){work=0;yield}
    const l=ring&&!i?nu-1:Math.max(0,i-1),r=ring&&i===nu?1:Math.min(nu,i+1),u=Math.max(0,j-1),d=Math.min(nv,j+1)
    const a=(j*w+l)*3,c=(j*w+r)*3,e=(u*w+i)*3,f=(d*w+i)*3
    const ax=P[c]-P[a],ay=P[c+1]-P[a+1],az=P[c+2]-P[a+2],bx=P[f]-P[e],by=P[f+1]-P[e+1],bz=P[f+2]-P[e+2]
    let x=by*az-bz*ay,y=bz*ax-bx*az,z=bx*ay-by*ax
    const len=Math.hypot(x,y,z)||1,k=j*w+i
    N[k]=[x/len,y/len,z/len]
    S[k]=skin(i,j,[P[k*3],P[k*3+1],P[k*3+2]],N[k])
  }
  const put=k=>{const x=P[k*3],z=P[k*3+2],s=S[k];b.vert([x,z],P[k*3+1]+datum-rise(x,z),s[0],id,s[1],s[2],N[k])}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
    if(!i&&(work+=w)>900){work=0;yield}
    const k=j*w+i,m=k+1,q=k+w,p=q+1
    // Split along the shorter diagonal: no saw teeth on ledges.
    const d=(a,c)=>(P[a*3]-P[c*3])**2+(P[a*3+1]-P[c*3+1])**2+(P[a*3+2]-P[c*3+2])**2
    for(const v of d(k,p)<d(m,q)?[k,m,p,k,p,q]:[k,m,q,m,p,q])put(v)
  }
}
export const shade=(c,f)=>{
  const g=v=>Math.max(0,Math.min(255,Math.round(v*f)))
  return g(c>>16)<<16|g(c>>8&255)<<8|g(c&255)
}
export const blend=(a,c,t)=>{
  const g=s=>Math.round(lerp(a>>s&255,c>>s&255,t))<<s
  return g(16)|g(8)|g(0)
}
// Broken faces and flat tops, never a ball. Sits a fifth of its height in the ground.
export function boulder(b,x,z,y,rx,ry,rz,{seed=1,tint=0xb7ada0,wet=0,moss=.15,n=10,id=ROCK,datum=0,round=.25}={}){
  // Six planes shave the ball off; their tilt comes from the seed.
  const cuts=Array.from({length:9},(_,i)=>{
    const a=random(seed,i)*6.283,h=random(seed,i+20)*1.6-.5,c=Math.sqrt(Math.max(.05,1-Math.min(1,h*h)))
    return [Math.cos(a)*c,h,Math.sin(a)*c,.58+.3*random(seed,i+40)]
  })
  cuts.push([0,1,0,.55+.25*random(seed,70)])
  const turn=random(seed,80)*6.283,C=Math.cos(turn),S=Math.sin(turn),m=Math.max(4,Math.round(n*.6))
  sheet(b,n,m,(i,j)=>{
    const u=-6.283185*(i%n)/n,v=Math.PI*(.5-j/m),c=Math.cos(v),d=[Math.cos(u)*c,Math.sin(v),Math.sin(u)*c]
    let r=1
    for(const [p,q,s,l] of cuts){const k=d[0]*p+d[1]*q+d[2]*s;if(k>.05)r=Math.min(r,l/k)}
    r=lerp(r,.85,round)*(1+.07*noise(d[0]*2.3+seed,d[1]*2.3,d[2]*2.3))
    const X=d[0]*r*rx,Z=d[2]*r*rz
    return [x+X*C-Z*S,y+d[1]*r*ry+ry*.55,z+X*S+Z*C]
  },(i,j,p,k)=>[shade(tint,.86+.14*k[1]+.1*random(seed,i+j*31)),wet*step(y+ry*1.4,y,p[1]),moss],{id,datum,ring:true})
}
const GREEN=[0x6f8a3e,0x5c7836,0x82944a,0x506c32]
// Leaves take the light of the open side: `n` leans up and away from the wall they grow on.
const leafy=(b,p,q,r,y,c,light,n)=>{b.vert(p,y[0],shade(c,.72*light),40,0,0,n);b.vert(q,y[1],shade(c,light),40,.5,0,n);b.vert(r,y[2],shade(c,1.05*light),40,.2,.5,n)}
// A tuft of arching fronds growing out of a wall that faces `yaw` (x = sin, z = cos).
export function fern(b,x,y,z,size,yaw,seed=0,{datum=0,light=1,n=7}={}){
  for(let i=0;i<n;i++){
    const a=yaw+(i/(n-1)-.5)*2.7+(random(seed,i)-.5)*.5,s=size*(.62+.6*random(seed,i+9)),up=.25+.75*random(seed,i+19)
    const dx=Math.sin(a),dz=Math.cos(a),c=GREEN[(seed+i)&3]
    let p=[x,z],h=y,w=.02*s
    // Dark at the heart of the tuft, pale at the tips that reach the light.
    for(let k=1;k<=3;k++){
      const t=k/3,q=[x+dx*s*t,z+dz*s*t],g=y+s*(up*t-1.15*t*t),e=s*[.085,.075,.008][k-1]
      const L=(o,v)=>[o[0]-dz*v,o[1]+dx*v],H=o=>datum-rise(o[0],o[1])
      const A=L(p,-w),B=L(p,w),D=L(q,e),E=L(q,-e),f0=shade(c,light*(.34+.22*k)),f1=shade(c,light*(.50+.20*k)),N=[dx*.6,.62,dz*.6]
      for(const [o,v,uu,vv,f] of [[A,h,0,0,f0],[B,h,.3,0,f0],[D,g,.3,.4,f1],[D,g,.3,.4,f1],[E,g,0,.4,f1],[A,h,0,0,f0]])b.vert(o,v+H(o),f,40,uu+seed*.13,vv+k*.3,N)
      p=q;h=g;w=e
    }
  }
}
// Creepers that hang over an edge: strands of small leaves.
export function vine(b,x,y,z,long,yaw,seed=0,{datum=0,light=1,n=4,wide=.9,fine=false}={}){
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  for(let i=0;i<n;i++){
    const o=(i/(n-1||1)-.5)*wide,l=long*(.45+.55*random(seed,i)),X=x+dz*o,Z=z-dx*o,m=Math.max(3,Math.round(l/(fine?.17:.19))),c=GREEN[(seed+i*3)&3]
    for(let k=0;k<m;k++){
      const t=k/m,h=y-l*t,s=(fine?.075+.06*random(seed+i,k):.10+.10*random(seed+i,k))*(1-.4*t),e=((k&1)*2-1)*s*(.7+.6*random(k,i+7)),f=.06+.12*random(seed+k,i),r=datum-rise(X,Z)
      const L=light*(1.15-.2*t)*(.8+.4*random(k,i+11)),N=[dx*.5+dz*e*2,.7,dz*.5-dx*e*2]
      if(!fine){leafy(b,[X,Z],[X+dz*e+dx*f,Z-dx*e+dz*f],[X+dz*e*.3+dx*f,Z-dx*e*.3+dz*f],[h+r,h+(random(k,seed)-.5)*s+r,h-s*(1.1+.8*random(k+5,i))+r],c,L,N);continue}
      // Seen from close by: a heart of two halves, hung from its stalk: broad above, pointed below.
      const O=(a,o)=>[X+dz*a+dx*o,Z-dx*a+dz*o],p=O(e*.35,f*.5),q=O(e*1.55,f),v=O(-e*.45,f*.9),g=O(e*.75,f*.7),drop=s*(1.3+.6*random(k+5,i)),o=(random(k,seed)-.5)*s*.5
      const y0=[h+r,h-s*.35+o+r,h-drop+r],y1=[h+r,h-drop+r,h-s*.45-o+r]
      leafy(b,p,q,g,y0,c,L,N);leafy(b,p,g,v,y1,c,L*.88,N)
    }
  }
}
// Roots of a tree on the edge, feeling their way down a wall. `face(s,h)` gives a point on it.
export function roots(b,face,n,long,seed=0,tint=0x8a7358,datum=0){
  for(let i=0;i<n;i++){
    let s=(i/(n-1||1)-.5)*1.6,h=.25,w=.10+.06*random(seed,i)
    const l=long*(.5+.5*random(seed,i+5)),m=Math.ceil(l/.5)
    let p=face(s,h)
    for(let k=0;k<m;k++){
      s+=(random(seed+i,k)-.5)*.5;h-=l/m
      const q=face(s,h);w*=.88
      b.beam([p[0],p[2]],[q[0],q[2]],p[1]+datum-rise(p[0],p[2]),q[1]+datum-rise(q[0],q[2]),w,tint,30)
      p=q
    }
  }
}
// A sheet of falling or running water. `at(i,j)` like sheet(), j running with the stream;
// `mood(i,j)` → [foam, speed in m/s, light]. u and v are metres on the water.
export function water(b,nu,nv,at,mood,datum=0){
  const w=nu+1,P=[],M=[],U=[],V=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const k=j*w+i,p=P[k]=at(i,j),m=mood(i,j)
    const back=j?P[k-w]:p,left=i?P[k-1]:p
    U[k]=i?U[k-1]+Math.hypot(p[0]-left[0],p[1]-left[1],p[2]-left[2]):0
    V[k]=j?V[k-w]+Math.hypot(p[0]-back[0],p[1]-back[1],p[2]-back[2]):0
    M[k]=Math.round(clamp(m[0])*255)<<16|Math.round(clamp(m[1]/4)*255)<<8|Math.round(clamp(m[2]??1)*255)
  }
  // One length for the whole width, or the foam would tear apart along the seams.
  for(let j=0;j<=nv;j++){let s=0;for(let i=0;i<=nu;i++)s+=V[j*w+i]/w;for(let i=0;i<=nu;i++)V[j*w+i]=s}
  const N=(i,j)=>{
    const g=(a,c)=>P[clamp(c,0,nv)*w+clamp(a,0,nu)],a=g(i-1,j),c=g(i+1,j),e=g(i,j-1),f=g(i,j+1)
    const A=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],B=[f[0]-e[0],f[1]-e[1],f[2]-e[2]]
    let n=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],l=Math.hypot(...n)||1
    if(n[1]<0)l=-l
    return n.map(v=>v/l)
  }
  const n=P.map((_,k)=>N(k%w,floor(k/w)))
  const put=k=>b.vert([P[k][0],P[k][2]],P[k][1]+datum-rise(P[k][0],P[k][2]),M[k],WHITE,U[k],V[k],n[k])
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*w+i;for(const v of [k,k+1,k+w+1,k,k+w+1,k+w])put(v)}
}
