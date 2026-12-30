// What the hilltops share: level ground on a sloping ridge, and the small things on it.
import {rise,terrainOn,terrainUniforms} from '../../terrain.js'
import {words} from './ridge-words.js'
import {inside,length,mix,tau,white,steel,gold} from './site.js'
import {ShapeUtils,Vector2} from 'three'
export const pi=Math.PI,signs=[-1,1],stone=0xcfcac0,dark=0x30343a,brass=0xd4a354
export const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}
// A frame that knows its turn: u along the front, v towards the viewer.
export const local=([x,z],a=0)=>{
  const c=Math.cos(a),s=Math.sin(a)
  return Object.assign((u,v)=>[x+u*c-v*s,z+u*s+v*c],{a,back:(X,Z)=>[(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]})
}
export const within=(f,u,v,w=0,d=0)=>(x,z)=>{const [p,q]=f.back(x,z);return Math.abs(p-u)<=w/2&&Math.abs(q-v)<=d/2}
export const triangles=poly=>ShapeUtils.triangulateShape(poly.map(p=>new Vector2(...p)),[]).flat()
export function hull(points){
  const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),out=[]
  for(const list of [p,[...p].reverse()]){
    const row=[]
    for(const q of list){
      while(row.length>1&&(row.at(-1)[0]-row.at(-2)[0])*(q[1]-row.at(-2)[1])-(row.at(-1)[1]-row.at(-2)[1])*(q[0]-row.at(-2)[0])<=0)row.pop()
      row.push(q)
    }
    out.push(...row.slice(0,-1))
  }
  return out
}
// Terrain is a 32 m grid of planes, and everything drawn is draped over it. A pad cancels that:
// inside its rim all heights count from one level just above the highest ground there, and
// a grassed bank leads down to the hillside, for the eye and for the feet alike.
export function pad(rim,{slope=.8,reach=26,over=.12,level=null}={}){
  if(rim.reduce((s,p,i)=>{const q=rim[(i+1)%rim.length];return s+p[0]*q[1]-q[0]*p[1]},0)<0)rim=[...rim].reverse()
  const [x0,x1]=[0,1].map(k=>Math[k?'max':'min'](...rim.map(p=>p[0]))),[z0,z1]=[0,1].map(k=>Math[k?'max':'min'](...rim.map(p=>p[1])))
  let known=null
  function base(){
    if(known!==null)return known
    if(level){const v=level();if(!terrainOn||terrainUniforms.terrainMap.value)known=v;return v}
    let top=-Infinity
    const see=(x,z)=>{top=Math.max(top,rise(x,z))}
    rim.forEach((p,i)=>{for(let k=0;k<6;k++)see(...mix(p,rim[(i+1)%rim.length],k/6))})
    for(let x=x0;x<x1;x+=2.5)for(let z=z0;z<z1;z+=2.5)if(inside(rim,x,z))see(x,z)
    top+=over
    if(!terrainOn||terrainUniforms.terrainMap.value)known=top
    return top
  }
  const up=(x,z)=>base()-rise(x,z)
  function outside(x,z){
    const off=Math.max(x0-x,x-x1,z0-z,z-z1);if(off>90)return off
    if(inside(rim,x,z))return 0
    let best=Infinity
    for(let i=0;i<rim.length;i++){
      const [a,b]=rim[i],[c,d]=rim[(i+1)%rim.length],dx=c-a,dz=d-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      best=Math.min(best,(a+dx*t-x)**2+(b+dz*t-z)**2)
    }
    return Math.sqrt(best)
  }
  // Height over the ground of something `h` above the pad.
  const at=(x,z,h=0)=>h+up(x,z)
  // Where the hill falls away faster than the bank, its last nine metres come down to meet it.
  const ease=s=>Math.min(1,(reach-s)/9)
  function floor(x,z){
    if(x<x0-reach||x>x1+reach||z<z0-reach||z>z1+reach)return null
    const s=outside(x,z)
    if(s>=reach)return null
    const h=(up(x,z)-s*slope)*ease(s)
    return s===0||h>0?h:null
  }
  // Everything `fn` draws stands on the pad's level.
  function lay(b,fn){
    const from=b.data.length
    fn()
    const d=b.data.buffer,B=base()
    for(let i=from;i<b.data.length;i+=10)d[i+1]+=B-rise(d[i],d[i+2])
  }
  const bank=(b,near,color=0xe6ecd8,id=45)=>lay(b,()=>slopes(b,near,color,id))
  function slopes(b,near,color,id){
    const rays=[],n=rim.length,normal=i=>{const p=rim[i],q=rim[(i+1)%n],l=length(p,q)||1;return [(q[1]-p[1])/l,(p[0]-q[0])/l]}
    const step=near?5:11
    for(let i=0;i<n;i++){
      const a=normal((i+n-1)%n),c=normal(i),turn=Math.acos(Math.max(-1,Math.min(1,a[0]*c[0]+a[1]*c[1]))),k=Math.max(1,Math.ceil(turn/.4))
      for(let j=0;j<=k;j++){const m=mix(a,c,j/k),l=Math.hypot(...m)||1;if(turn>.02||!j)rays.push([rim[i],[m[0]/l,m[1]/l]])}
      const q=rim[(i+1)%n],parts=Math.ceil(length(rim[i],q)/step)
      for(let j=1;j<parts;j++)rays.push([mix(rim[i],q,j/parts),c])
    }
    const ends=rays.map(([p,m])=>{let s=0;while(s<reach&&up(p[0]+m[0]*s,p[1]+m[1]*s)-s*slope>-.3)s+=.6;return s})
    const strips=near?3:1,len=Math.hypot(1,slope)
    let along=0
    for(let i=0;i<rays.length;i++){
      const j=(i+1)%rays.length,wide=length(rays[i][0],rays[j][0])+length(rays[i][1],rays[j][1])*4
      const put=(r,t,u)=>{const [p,m]=rays[r],s=ends[r]*t,q=[p[0]+m[0]*s,p[1]+m[1]*s],e=ease(s);b.vert(q,e<1?-up(...q)*(1-e)-s*slope*e:-s*slope,t>.6?(color&0xfefefe)-0x202a22:color,t>.6&&near?63:id,u/2.5,s*len/2.5,[m[0]*slope/len,1/len,m[1]*slope/len])}
      for(let k=0;k<strips;k++){
        const s=k/strips,t=(k+1)/strips
        put(i,s,along);put(j,s,along+wide);put(j,t,along+wide);put(j,t,along+wide);put(i,t,along);put(i,s,along)
      }
      along+=wide
    }
  }
  return {rim,base,up,at,floor,lay,bank,gap:outside,inside:(x,z)=>inside(rim,x,z)}
}
// Steps down a pad's bank until they meet the hillside; feet and eye share the numbers.
export function descent(p,f,u,v,w,rise=.24,tread=.3,count=60){
  const h=k=>-(k+1)*rise
  return {
    floor(x,z){
      const [U,V]=f.back(x,z),k=Math.floor((V-v)/tread)
      if(Math.abs(U-u)>w/2||V<v||k>=count)return null
      const y=p.at(x,z,h(k));return y>0?y:null
    },
    draw(b,near){ // inside lay()
      for(let k=0;k<count;k+=near?1:4){
        const q=f(u,v+(k+.5)*tread);if(p.at(...q,h(k))<0)break
        b.box(...q,w,tread*(near?1:4)+.03,h(k)-1.1,1.1,hash(k)>.5?0xc4bfb2:0xb7b1a5,f.a,53,54)
      }
    }
  }
}
// ---- small things. f is a frame, heights count from the level the caller draws on ----
export function letter(b,f,word,x,z,y,h,c=dark,most=Infinity){
  const [w,v,t]=words[word],k=Math.min(h/100,most/w)
  for(const i of t)b.vert(f(x+(v[2*i]-w/2)*k,z),y+v[2*i+1]*k,c,50,v[2*i]*k,v[2*i+1]*k)
}
// A painted board on two posts. lines: [word, height of letters, height above the board's foot, colour]
export function board(b,f,x,z,y,w,h,foot,lines,ground=0x245a3c,edge=white,post=steel){
  for(const s of signs)b.box(...f(x+s*(w/2-.08),z-.05),.07,.07,y,foot+h+.06,post,f.a,56,56)
  b.box(...f(x,z),w,.05,y+foot,h,ground,f.a,50,50)
  for(const s of [0,1])b.box(...f(x,z+.004),w+.05,.06,y+foot-.03+s*h,.045,edge,f.a,50,50)
  for(const [word,size,up,c=white] of lines)letter(b,f,word,x,z+.032,y+foot+up,size,c,w*.88)
}
export function shrineBox(b,f,x,z,y,c=0xe2b23a){ // the locked donation box
  b.box(...f(x,z),.62,.5,y,.12,0x8b8a86,f.a,53,53);b.box(...f(x,z),.54,.42,y+.12,.86,c,f.a,50,50)
  b.box(...f(x,z),.66,.54,y+.98,.24,c,f.a,50,50,.18);b.box(...f(x,z+.215),.2,.012,y+.84,.03,dark,f.a,50,50)
  b.box(...f(x+.19,z+.22),.06,.03,y+.5,.08,steel,f.a,56,56)
  letter(b,f,'donation',x,z+.214,y+.6,.13,0x9c1f1a,.46)
}
const silk=[0x2f5a9e,0xeeeae0,0xc0352c,0x3c8a56,0xe9b52e]
// Prayer flags on a sagging line between two points, blue white red green yellow.
export function flags(b,p,y,q,Y,near=true,sag=.07,size=.36){
  const l=length(p,q),n=Math.max(4,Math.round(l/(near?size*1.12:size*3))),drop=l*sag,at=t=>[mix(p,q,t),y+(Y-y)*t-4*drop*t*(1-t)]
  const dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l
  for(let i=0;i<n;i++){
    const [a,h]=at(i/n),[c,k]=at((i+1)/n),[e,m]=at((i+.88)/n),w=.05+.13*hash(i+l),s=size*(.94+.12*hash(i*3)),lean=([x,z],o)=>[x-dz*o,z+dx*o]
    if(near)b.quad([[a,h-.008],[c,k-.008],[c,k+.008],[a,h+.008]],0xb9b2a2,50)
    b.quad([[lean(a,w),h-s],[lean(e,w*.6),m-s],[e,m],[a,h]],silk[i%5],50)
    if(near)b.quad([[lean(mix(a,e,.2),w*.8+.006),mix([h],[m],.2)[0]-s*.78],[lean(mix(a,e,.8),w*.62+.006),mix([h],[m],.8)[0]-s*.78],[lean(mix(a,e,.8),w*.12+.006),mix([h],[m],.8)[0]-s*.2],[lean(mix(a,e,.2),w*.12+.006),mix([h],[m],.2)[0]-s*.2]],(silk[i%5]&0xfefefe)>>1|0x282828,50,1,1)
  }
}
// Tall single flags on bamboo, the kind that stand round every gompa.
export function lungta(b,p,y,h,c,a=0,near=true){
  const f=local(p,a);b.drum(...p,y,.045,h,0xb59a62,30,.025,6);b.lathe(...p,[[.03,y+h],[.07,y+h+.08],[0,y+h+.22]],gold,56,near?8:5)
  const n=near?6:2;for(let i=0;i<n;i++){
    const at=k=>[k/n,y+h*(.97-.72*k/n)],w=k=>.42+.09*Math.sin(k*2.1+h),o=k=>.11*Math.sin(k*1.7+h),[,t]=at(i),[,s]=at(i+1)
    b.quad([[f(.05,0),s],[f(w(i+1),o(i+1)),s-.06],[f(w(i),o(i)),t-.06],[f(.05,0),t]],i%3===2?(c&0xfefefe)-0x101010:c,50)
  }
}
// Steel or painted rail through a list of [point,height].
export function rail(b,points,near=true,{h=1.02,c=steel,rows=3,gap=1.5,id=56}={}){
  for(let i=1;i<points.length;i++){
    const [p,y]=points[i-1],[q,Y]=points[i],l=length(p,q),n=Math.max(1,Math.round(l/gap))
    for(let j=i>1?1:0;j<=n;j++)b.box(...mix(p,q,j/n),.055,.055,y+(Y-y)*j/n,h,c,0,id,id)
    for(let k=1;k<=(near?rows:1);k++){const t=near?h*k/rows:h;b.beam(p,q,y+t,Y+t,k===rows||!near?.06:.03,c,id)}
  }
}
// Masonry balustrade: plinth, square posts, turned-looking bars and a coping.
export function balustrade(b,points,y,near,{h=.98,c=white,gap=1.7,bars=5,id=50,closed=false,post=.24}={}){
  const n=points.length-(closed?0:1)
  for(let i=0;i<n;i++){
    const p=points[i],q=points[(i+1)%points.length],l=length(p,q),a=Math.atan2(q[1]-p[1],q[0]-p[0]),m=Math.max(1,Math.round(l/gap))
    const mid=mix(p,q,.5)
    if(!near){b.box(...mid,l,.16,y,h,c,a,id,id);continue}
    b.box(...mid,l,.2,y,.17,c,a,id,id);b.box(...mid,l+.04,.25,y+h-.13,.13,c,a,id,52)
    for(let j=0;j<m;j++){
      b.box(...mix(p,q,j/m),post,post,y,h+.1,c,a,id,52)
      for(let k=1;k<=bars;k++){const o=mix(p,q,(j+k/(bars+1))/m),C=Math.cos(a+.785)*.075,S=Math.sin(a+.785)*.075;b.wall([o[0]-C,o[1]-S],[o[0]+C,o[1]+S],y+.17,y+h-.13,c,id,.1,.4);b.wall([o[0]-S,o[1]+C],[o[0]+S,o[1]-C],y+.17,y+h-.13,c,id,.1,.4)}
    }
    if(!closed&&i===n-1)b.box(...q,post,post,y,h+.1,c,a,id,52)
  }
}
export const along=(points,w,closed=false)=>Array.from({length:points.length-(closed?0:1)},(_,i)=>{
  const p=points[i],q=points[(i+1)%points.length],l=length(p,q)||1,x=(p[1]-q[1])*w/(2*l),z=(q[0]-p[0])*w/(2*l)
  return [[p[0]-x,p[1]-z],[q[0]-x,q[1]-z],[q[0]+x,q[1]+z],[p[0]+x,p[1]+z]]
})
export function bench(b,f,x,z,y,c=0xb9b5ab){
  for(const s of signs)b.box(...f(x+s*.62,z),.16,.4,y,.38,c,f.a,53,53)
  b.box(...f(x,z),1.7,.46,y+.38,.07,c,f.a,48,48)
}
export function pot(b,p,y,s=1,c=0xa5583a){b.lathe(...p,[[.17*s,y],[.26*s,y+.3*s],[.3*s,y+.36*s],[.25*s,y+.37*s],[.23*s,y+.31*s],[0,y+.31*s]],c,50,10,.6)}
export function solarLamp(b,p,y,a=0,near=true){
  const f=local(p,a);b.box(...p,.34,.34,y,.3,stone,a,48,48);b.drum(...p,y+.3,.055,4.6,white,56,.04,near?8:4)
  if(near){b.beam(p,f(0,.85),y+4.55,y+4.75,.05,white,56);b.box(...f(0,1.02),.2,.46,y+4.66,.07,0xdfe4e8,a,56,50)}
  b.quad([[f(-.38,.2),y+4.92],[f(.38,.2),y+4.92],[f(.38,-.34),y+5.28],[f(-.38,-.34),y+5.28]],0x24344f,64,2,1)
}
export const nearLine=(lines,x,z,r)=>lines.some(l=>l.some((q,i)=>{
  if(!i)return false
  const p=l[i-1],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz)))
  return Math.hypot(p[0]+dx*t-x,p[1]+dz*t-z)<r
}))
// A smooth body along a path of [u, y, v, half width, half depth], for figures larger than life.
// `up` turns a stack of level slices (a torso) instead of following the path (an arm).
export function form(b,f,path,c,{n=12,id=50,up=false,shade=null,metres=1.4,ends=true}={}){
  const m=path.length,norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const rows=[];let side=null
  path.forEach(([x,y,z,r,q=r],i)=>{
    const A=path[Math.max(0,i-1)],B=path[Math.min(m-1,i+1)],d=up?[0,1,0]:norm([B[0]-A[0],B[1]-A[1],B[2]-A[2]])
    if(!side||up)side=up?[1,0,0]:norm(cross(Math.abs(d[1])>.93?[0,0,1]:[0,1,0],d));else{const k=side[0]*d[0]+side[1]*d[1]+side[2]*d[2];side=norm(side.map((v,j)=>v-k*d[j]))}
    const w=up?[0,0,1]:cross(d,side),ring=[]
    for(let j=0;j<=n;j++){const C=Math.cos(j*tau/n),S=Math.sin(j*tau/n);ring.push({p:[0,1,2].map(k=>[x,y,z][k]+side[k]*C*r+w[k]*S*q),o:norm([0,1,2].map(k=>side[k]*C/(r||1)+w[k]*S/(q||1)))})}
    rows.push(ring)
  })
  // Tilt the normals where the body swells or tapers.
  const slope=(i,j)=>{const A=rows[Math.max(0,i-1)][j].p,B=rows[Math.min(m-1,i+1)][j].p,t=norm(B.map((v,k)=>v-A[k])),o=rows[i][j].o,k=o[0]*t[0]+o[1]*t[1]+o[2]*t[2];return norm(o.map((v,l)=>v-k*t[l]))}
  const put=(i,j)=>{const {p}=rows[i][j],o=slope(i,j),s=f.a?[o[0]*Math.cos(f.a)-o[2]*Math.sin(f.a),o[1],o[0]*Math.sin(f.a)+o[2]*Math.cos(f.a)]:o;b.vert(f(p[0],p[2]),p[1],shade?shade(p,o):c,id,j/n*Math.max(1,Math.round(tau*path[i][3]/metres)),i*.7,s)}
  for(let i=1;i<m;i++)for(let j=0;j<n;j++){put(i-1,j);put(i-1,j+1);put(i,j+1);put(i,j+1);put(i,j);put(i-1,j)}
  if(ends)for(const i of [0,m-1])if(path[i][3]>.01)for(let j=0;j<n;j++){const {p:a}=rows[i][j],{p:q}=rows[i][j+1],[x,y,z]=path[i];b.vert(f(a[0],a[2]),a[1],c,id,0,0);b.vert(f(q[0],q[2]),q[1],c,id,1,0);b.vert(f(x,z),y,c,id,.5,.5)}
}
export const curve=(points,n)=>{ // a soft line through a few points of any length
  const out=[],m=points.length-1
  for(let i=0;i<=n;i++){const t=i/n*m,k=Math.min(m-1,Math.floor(t)),u=t-k,[a,b,c,d]=[points[Math.max(0,k-1)],points[k],points[k+1],points[Math.min(m,k+2)]];out.push(b.map((v,j)=>.5*(2*v+(c[j]-a[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(3*v-a[j]-3*c[j]+d[j])*u**3)))}
  return out
}
// Four-wheel drive with a canvas or tin top, as they wait on every viewpoint road.
export function jeep(b,p,a,y,c,k=0){
  const f=local(p,a),box=(u,v,w,d,h,t,q,id=50,s=1)=>b.box(...f(u,v),w,d,y+h,t,q,a,id,id,s)
  box(0,-.05,1.66,3.9,.46,.52,c);box(0,1.32,1.5,1.2,.98,.16,c,50,.94);box(0,2.0,1.72,.16,.44,.22,0x26282a);box(0,-2.08,1.66,.14,.44,.2,0x26282a)
  // Glass house: pillars and roof in paint, panes between.
  const y0=.98,y1=1.78,roof=k%3===1?0x6d6a55:c,put=(u0,v0,u1,v1,h0,h1,q,id)=>b.wall(f(u0,v0),f(u1,v1),y+h0,y+h1,q,id,1,1)
  b.quad([[f(-.76,.78),y+y0],[f(.76,.78),y+y0],[f(.68,.42),y+y1],[f(-.68,.42),y+y1]],0x8fa7ad,64,1,1)
  for(const s of signs){
    b.quad([[f(s*.8,.76),y+y0],[f(s*.8,-1.96),y+y0],[f(s*.7,-1.9),y+y1],[f(s*.7,.42),y+y1]],k%3===1?roof:0x7d959c,k%3===1?50:64,3,1)
    for(const v of [.72,-.42,-1.3,-1.9])box(s*.79,v,.05,.09,y0,.76,c,50)
    for(const v of [1.24,-1.28]){
      const w=f(s*.78,v),ring=[];for(let i=0;i<10;i++)ring.push([f(s*.8,v+.36*Math.cos(i*tau/10)),y+.36+.36*Math.sin(i*tau/10)])
      for(let i=0;i<10;i++){const [q,h]=ring[i],[r,t]=ring[(i+1)%10],o=m=>{const [u,V]=f.back(...m);return f(u-s*.24,V)};b.quad([[q,h],[r,t],[o(r),t],[o(q),h]],0x202122,50);b.quad([[w,y+.36],[q,h],[r,t],[r,t]],0x232425,50)}
      b.blob(...f(s*.815,v),y+.36,.025,.17,.17,0xb9bcbd,56,7,a)
    }
    b.blob(...f(s*.55,1.95),y+.8,.13,.13,.06,0xf2efe2,56,8,a)
  }
  put(-.72,-2.0,.72,-2.0,y0,y1,k%3===1?roof:0x7d959c,k%3===1?50:64)
  box(0,-.74,1.46,2.42,y1,.07,roof);box(0,1.955,1.0,.05,.62,.3,0x33363a);b.drum(...f(0,-2.16),y+.66,.02,.6,c,50,.02,4)
  b.blob(...f(.1,-2.2),y+.95,.34,.34,.1,0x232425,50,10,a);box(0,2.09,.44,.02,.48,.1,0xb23226);box(-.4,-2.16,.44,.02,.5,.1,0xb23226)
  if(k%2)for(const s of signs)b.beam(f(s*.62,.3),f(s*.62,-1.8),y+1.95,y+1.95,.04,0x3b3d3f,56)
}
// Open-fronted tea house of stone, plaster and painted tin with its things in front.
export function teaHouse(b,f,y,near,{w=6.4,d=4,h=2.7,paint=0x9fb7c4,tin=0x3f7259,sign='tea',signEn='teaEn'}={}){
  const box=(u,v,W,D,t,H,c,id=50,top=id)=>b.box(...f(u,v),W,D,y+t,H,c,f.a,id,top)
  if(!near){
    box(0,-d/2,w,d,-.6,h+.6,paint);box(-w*.17,.02,w*.6,.06,.9,h-1.3,0x2c2723)
    b.quad([[f(-w/2-.35,.75),y+h],[f(w/2+.35,.75),y+h],[f(w/2+.35,-d-.4),y+h+.92],[f(-w/2-.35,-d-.4),y+h+.92]],tin,57,w/2,d/2.4);return
  }
  box(0,-d/2,w+.3,d+.3,-.6,.72,0xb7b1a6,53,48)
  box(0,-d+.1,w,.2,.12,h,paint,50);for(const s of signs)box(s*(w/2-.1),-d/2,.2,d,.12,h,paint,50)
  const mid=w*.16
  box(-w/2+(w/2+mid-1.1)/2,-.1,w/2+mid-1.1,.2,.12,.95,0xa9a296,53);box(mid,-.1,.16,.2,.12,h,0x3b6f8c,30);box(-w/2+.25,-.1,.3,.2,1.07,h-.95,paint)
  box((mid+w/2)/2+.5,-.1,w/2-mid-1.1,.2,.12,h,paint);box(0,-.1,w,.22,h-.35,.47,paint)
  box(-.7,-d*.62,w*.5,.06,.12,h-.4,0x51443a,50)
  // Tin roof falling to the front, with rafters and a deep eave.
  const e=.75,A=f(-w/2-.35,e),B=f(w/2+.35,e),C=f(w/2+.35,-d-.4),D=f(-w/2-.35,-d-.4),lo=y+h+.02,hi=y+h+.92
  b.quad([[A,lo],[B,lo],[C,hi],[D,hi]],tin,57,w/2,d/2.4);b.quad([[A,lo-.05],[B,lo-.05],[C,hi-.05],[D,hi-.05]],0x8d8a80,57,w/2,d/2.4)
  b.beam(A,B,lo+.01,lo+.01,.07,tin,50)
  for(const s of signs)b.quad([[f(s*w/2,0),y+h+.1],[f(s*w/2,-d),y+h+.1],[f(s*w/2,-d),y+h+.82],[f(s*w/2,0),y+h+.2]],paint,50,d/3,.3)
  box(0,.03,w*.72,.05,h-.3,.52,0xa8262a,50)
  letter(b,f,sign,-w*.16,.065,y+h-.17,.27,white,w*.3);if(signEn)letter(b,f,signEn,w*.175,.065,y+h-.12,.15,0xf4d558,w*.33)
  for(const s of signs)box(s*(w/2+.1),e-.12,.08,.08,.02,h-.05,0x6b5a45,30)
  // Shelves: biscuits, noodles, bottles. A kettle on the counter, thermos, glasses.
  const goods=[0xd84a24,0xe7b32c,0x2f6f73,0xb02a5a,0xe9e2d2,0x3c5388]
  for(let r=0;r<3;r++){box(-.7,-d*.62+.16,w*.48,.26,1.0+r*.42,.03,0x8c6a48,30);for(let i=0;i<9;i++)box(-.7-w*.22+i*w*.055,-d*.62+.16,.15,.14,1.03+r*.42,.17+.13*hash(i+r*9),goods[Math.floor(hash(i*3+r)*6)],50)}
  const cx=-w/2+.9;b.lathe(...f(cx,-.1),[[.13,y+1.07],[.16,y+1.13],[.15,y+1.25],[.06,y+1.32],[.02,y+1.37]],0xb8bcc0,56,10,.4)
  b.beam(f(cx+.13,-.1),f(cx+.27,-.1),y+1.17,y+1.3,.035,0xb8bcc0,56)
  for(let i=0;i<7;i++)b.drum(...f(cx+.5+i*.11,-.06-.09*(i%2)),y+1.07,.026,.09,0xc98a4a,50,.034,6)
  b.drum(...f(cx+1.45,-.12),y+1.07,.07,.3,0xb23226,50,.06,8)
  // Chip packets hang in strips from the eave.
  for(let i=0;i<5;i++)for(let j=0;j<4;j++)box(-w/2+.5+i*.21,.12,.17,.05,h-.62-j*.21,.19,goods[(i*2+(j>1))%6],50)
}
export function table(b,f,x,z,y,c=0x3b7fa6){
  b.box(...f(x,z),.86,.86,y+.68,.05,c,f.a,50,50);for(const s of signs)for(const t of signs)b.box(...f(x+s*.36,z+t*.36),.05,.05,y,.68,c,f.a,50,50)
  for(let i=0;i<2;i++)b.drum(...f(x-.15+.3*i,z+.1),y+.73,.026,.09,0xc98a4a,50,.034,6)
}
export function stool(b,p,y,c=0xb5342a){for(let i=0;i<4;i++)b.box(p[0]+.13*(i%2*2-1),p[1]+.13*(i>1?1:-1),.04,.04,y,.4,c,0,50,50);b.box(...p,.34,.34,y+.39,.04,c,0,50,50)}
// Turned columns, urns and the gilded lotus rows all use this ring of petals.
export function petals(b,p,y,r,n,h,c,id=56,tilt=.35){
  for(let i=0;i<n;i++){const a=i*tau/n,q=[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)];b.blob(...q,y+h/2,r*pi/n*.95,h/2,r*tilt*.3,c,id,6,a+pi/2)}
}
// The way up through the forest: long stone treads that keep level while the hill climbs.
export function steps(b,line,near,w=1.7,tread=.92){
  let left=0,k=0
  for(let i=1;i<line.length;i++){
    const p=line[i-1],q=line[i],l=length(p,q),a=Math.atan2(q[1]-p[1],q[0]-p[0])
    for(let s=left;s<l;s+=tread){
      const m=mix(p,q,s/l),g=rise(...m),from=b.data.length,c=[0xc4bfb2,0xb4aea0,0xd0cabd,0xa8a598][Math.floor(hash(++k)*4)]
      b.box(...m,tread+.1,w*(.93+.12*hash(k*3)),-.42,.5+.03*hash(k),c,a+.05*(hash(k*7)-.5),53,54)
      const d=b.data.buffer;for(let j=from;j<b.data.length;j+=10)d[j+1]+=Math.max(-.25,Math.min(.25,g-rise(d[j],d[j+2])))
      if(near&&k%7===0)b.blob(...local(m,a)(.2,w*.62*(k%2?1:-1)),.05,.3+.2*hash(k),.2,.26,0x9a978c,53,7,k)
      left=s+tread-l
    }
    if(left<0)left=0
  }
}
export function bead(b,p,y,r,c,id=50){ // eight faces with round normals pass for a small ball
  const v=(k,h)=>b.vert(k<0?p:[p[0]+r*Math.cos(k*pi/2),p[1]+r*Math.sin(k*pi/2)],y+h*r,c,id,0,0,k<0?[0,h,0]:[Math.cos(k*pi/2),0,Math.sin(k*pi/2)])
  for(let k=0;k<4;k++)for(const h of signs){v(k,0);v(k+1,0);v(-1,h)}
}
export function chime(b,p,y,r){ // a small temple bell with its clapper, light enough to hang in rows
  b.lathe(...p,[[.98,.02],[.72,.3],[.52,1.05],[.2,1.34],[0,1.4]].map(([k,h])=>[k*r,y+h*r]),brass,56,9,.5);b.box(...p,.12*r,.12*r,y-.3*r,.6*r,0x8a6a45,0,56,56)
}
// Parts drawn one by one: all at once when asked, or one per picture while the game runs.
export function staged(parts){
  function* steps(b,near){for(const part of parts){part(b,near);yield}}
  return Object.assign((b,near)=>{for(const part of parts)part(b,near)},{steps})
}
export const person=(f,u,v,type,turn=0,o={})=>{const [x,z]=f(u,v);return {x,z,type,yaw:f.a+pi+turn,...o}}
