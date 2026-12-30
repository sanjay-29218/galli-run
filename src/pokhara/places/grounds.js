// What lies between the large buildings of Pokhara: asphalt and bays, walls and railings, beds,
// guard huts, notice boards, carts and the other things that make a forecourt look used.
// Everything here follows the ground under it. Layers: paving .09, paint .125, beds .16.
import {frame,length,mix,edges,white,steel} from './site.js'
import {boxes,oblong,lay,strip,board,fence,ink,stone,PI,cos,sin,abs,max,min,round,atan2} from './kit.js'
export const TAR=.09,PAINT=.125,BED=.16,quads=[0,1,2,0,2,3]
export const tarmac=(b,pts,c=0xa6a8aa,y=TAR)=>lay(b,pts,y,c,47,3.2)
export const pavers=(b,pts,c=0xd2ccbf,y=TAR,id=60)=>lay(b,pts,y,c,id,2)
export const stripe=(b,P,u,v,w,d,c=0xf1efe6)=>lay(b,oblong(P,u,v,w,d),PAINT,c,50,3,quads)
// Marked bays along u, `depth` deep to the +v side, with concrete wheel stops.
export function bays(b,P,a,u,v,n,near,{pitch=2.7,depth=4.8,c=0xf1efe6,stops=true}={}){
  if(!near)return
  for(let i=0;i<=n;i++)stripe(b,P,u+i*pitch,v+depth/2,.1,depth,c)
  if(stops)for(let i=0;i<n;i++)b.box(...P(u+(i+.5)*pitch,v+depth-.45),1.7,.18,.05,.17,0xc9c5ba,a,49,49)
}
// Arrow on the asphalt, pointing to +v.
export function arrow(b,P,u,v,s=1){
  stripe(b,P,u,v-.7*s,.16,1.7*s)
  lay(b,[P(u-.42*s,v+.1*s),P(u+.42*s,v+.1*s),P(u,v+1.1*s)],PAINT,0xf1efe6,50,3)
}
export const zebra=(b,P,u,v,w,d,n=round(w/1.1))=>{for(let i=0;i<n;i++)stripe(b,P,u-w/2+(i+.5)*w/n,v,w/n*.52,d)}
export function kerb(b,path,near,{c=[0xcfcabd],h=.2,w=.2,each=1.6,closed=false}={}){
  c=[c].flat();const pts=closed?[...path,path[0]]:path
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i],n=c.length>1&&near?max(1,round(length(p,q)/each)):1
    for(let k=0;k<n;k++)b.beam(mix(p,q,k/n),mix(p,q,(k+1)/n),h-.02,h-.02,w,c[k%c.length],c.length>1?50:49)
  }
}
export const taxiKerb=[0x2f3134,0xe8b92f],roadKerb=[0x2f3134,0xe9e6dc]
// A bed with a kerb: lawn, or dark soil for flowers.
export function bed(b,pts,near,{soil=false,c,kerbs}={}){
  lay(b,pts,BED,c??(soil?0x9b7f66:0xc6dba8),soil?46:45,2.4)
  if(near)kerb(b,pts,near,{closed:true,h:.26,w:.18,...(kerbs??{})})
}
// Plants for a rectangular bed: a hedge or flowers along the rim, something taller inside.
export function plants(P,a,u,v,w,d,{rim='flowers',tree=null,every=7,scale=.8,y=BED}={}){
  const out=[],turn=(along,across,long,step)=>{
    for(const s of [-1,1])for(let k=-long/2+.6;k<=long/2-.5;k+=step){
      const [x,z]=along?[u+k,v+s*across]:[u+s*across,v+k],i=round(k*7+s*3+u)
      out.push(rim==='hedge'?[...P(x,z),'hedge',.62,y,along?a:a+PI/2]:[...P(x+.12*sin(i*3),z+.12*cos(i*5)),abs(i)%5===0?'shrub':abs(i)%2?'marigold':'rose',abs(i)%5===0?.55:.95+.2*sin(i*2),y])
    }
  }
  if(rim){const step=rim==='hedge'?.62:1.7;turn(true,d/2-.45,w,step);if(d>3)turn(false,w/2-.45,d-1.4,step)}
  if(tree){const kinds=[tree].flat();for(let k=-w/2+every/2,i=0;k<w/2;k+=every,i++)out.push([...P(u+k,v+.3*sin(i*4)),kinds[i%kinds.length],scale*(.9+.2*abs(sin(i*2.7+u))),y])}
  return out
}
// A yard wall with piers and a coping, a railing on top if asked. One piece per bay follows the slope.
export function boundary(b,path,near,{h=1,c=0xe6dcc6,id=50,cap=0xbdb7a9,rail=0,railC=0x34506a,bay=3.4,pier=.34}={}){
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],l=length(p,q),n=near?max(1,round(l/bay)):max(1,round(l/16)),a=atan2(q[1]-p[1],q[0]-p[0])
    for(let k=0;k<n;k++){
      const s=mix(p,q,k/n),e=mix(p,q,(k+1)/n),m=mix(s,e,.5)
      b.box(...m,l/n,.22,-.4,h+.4,c,a,id,50)
      b.box(...m,l/n,.34,h,.09,cap,a,49,48)
      if(near){b.box(...s,pier,pier,-.4,h+.62+rail*.7,c,a,id,50);b.box(...s,pier+.12,pier+.12,h+.22+rail*.7,.09,cap,a,48,48)}
    }
    if(near){b.box(...q,pier,pier,-.4,h+.62+rail*.7,c,a,id,50);b.box(...q,pier+.12,pier+.12,h+.22+rail*.7,.09,cap,a,48,48)}
    if(rail){
      const m=near?round(l/.24):0
      for(const y of near?[h+.2,h+rail]:[h+rail])b.beam(p,q,y,y,.045,railC,56)
      for(let k=1;k<m;k++){const s=mix(p,q,k/m),d=[(q[0]-p[0])/l*.014,(q[1]-p[1])/l*.014];b.quad([[[s[0]-d[0],s[1]-d[1]],h+.09],[[s[0]+d[0],s[1]+d[1]],h+.09],[[s[0]+d[0],s[1]+d[1]],h+rail+.07],[[s[0]-d[0],s[1]-d[1]],h+rail+.07]],railC,56)}
    }
  }
}
export const boundarySolid=(path,w=.4)=>path.slice(1).map((q,i)=>{const p=path[i],l=length(p,q);return oblong(frame(p,atan2(q[1]-p[1],q[0]-p[0])),l/2,0,l,w)})
// Open iron gate leaves between two piers at u-w/2 and u+w/2.
export function gate(b,P,a,u,v,w,near,{h=2.1,c=0x7fb3cf,leaf=0x3a4a55,words=null}={}){
  for(const s of [-1,1]){
    const x=u+s*w/2
    b.box(...P(x,v),.62,.62,-.4,h+.9,c,a,50,50);b.box(...P(x,v),.8,.8,h+.5,.12,0xe9e5da,a,48,48);b.blob(...P(x,v),h+.78,.2,.2,.2,0xf4efdc,89,near?10:6)
    if(!near)continue
    const L=w/2-.5
    const dir=k=>{const e=a+(s<0?PI/2-.3:PI/2+.3);return [P(x-s*.34,v)[0]+cos(e)*k,P(x-s*.34,v)[1]+sin(e)*k]}
    for(const y of [.18,1,h-.2])b.beam(dir(0),dir(L),y,y,.05,leaf,56)
    for(let k=0;k<=L;k+=.2){const p=dir(k),q=dir(k+.028);b.quad([[p,.15],[q,.15],[q,h],[p,h]],leaf,56)}
  }
  if(near&&words)words.forEach(([text,back],i)=>board(b,frame(P(u+(i?1:-1)*w/2,v+.33),a),a,0,0,1.2,.56,.4,back,[[text,white,.6]],1,true))
}
// Guard hut with a sliding window and a striped barrier that stands open.
export function guard(b,P,a,u,v,near,{c=0xe9e2cf,trim=0x2d5f8f,barrier=0,sign:words='POLICE'}={}){
  const B=boxes(b,P,a);B(u,v,2.1,2.1,-.3,2.75,c,50);B(u,v,2.9,2.9,2.45,.14,trim,57,57);B(u,v,2.14,2.14,.9,.12,trim)
  if(!near)return
  for(const s of [-1,1]){B(u+s*1.06,v,.06,1.3,1.1,1,0x6e8f9c,64);B(u,v+s*1.06,1.2,.06,1.1,1,0x6e8f9c,64)}
  board(b,P,a,u,v+1.2,2.02,1.5,.36,trim,[[words,white,.66]],1)
  B(u+1.6,v+.4,.45,.45,.42,.05,0xb8452f);for(const s of [-1,1])for(const t of [-1,1])B(u+1.6+s*.19,v+.4+t*.19,.04,.04,0,.42,0xb8452f)
  if(barrier){
    B(u+barrier*1.7,v+1,.34,.34,-.1,1.15,0xe2b33a);const p=P(u+barrier*1.7,v+1),q=k=>[p[0]+cos(a)*barrier*k*.34,p[1]+sin(a)*barrier*k*.34]
    for(let i=0;i<8;i++)b.beam(q(i*.62),q(i*.62+.62),1.1+i*.55,1.65+i*.55,.09,i%2?0xf4f1e8:0xc8372e,50)
  }
}
// Creeper in flower: small leaves and bracts scattered through a cushion. `at(r,q)` with r, q in 0..1 gives [[x,z],height].
const roll=n=>{const s=sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s)}
export function creeper(b,at,n,near,{size=.095,bloom=[0xd8397a,0xc22e6a,0xe45f97],leaf=[0x5f8f3f,0x4f7f38,0x73a04a],share=.62,seed=1}={}){
  if(!near){n=round(n/16);size*=3.6}
  for(let i=0;i<n;i++){
    const [p,y]=at(roll(i+seed),roll(i*3+seed+.5)),t=roll(i*7+seed)*6.28,k=(roll(i*5+seed)-.4)*1.5,s=size*(.7+.7*roll(i*11+seed)),d=[cos(t)*s,sin(t)*s],o=[-d[1]*.55,d[0]*.55],e=[cos(k),sin(k)]
    const c=roll(i*13+seed)<share?bloom[i%bloom.length]:leaf[i%leaf.length],q=(u,v)=>[[p[0]+d[0]*u*e[0]+o[0]*v,p[1]+d[1]*u*e[0]+o[1]*v],y+s*u*e[1]]
    b.quad(i%2?[q(-1,0),q(0,-1),q(1,0),q(0,1)]:[q(-1,0),q(0,1),q(1,0),q(0,-1)],c,50)
  }
}
// Two posts, a tin roof and paper notices pinned in rows.
export function notices(b,P,a,u,v,near,{w=2.6,c=0x2f5f8a,text=['सूचना',white]}={}){
  const B=boxes(b,P,a);for(const s of [-1,1])B(u+s*(w/2-.06),v,.09,.09,-.2,2.35,0x59636a,56)
  B(u,v,w,.07,.85,1.25,0x7f6a4e,30);B(u,v+.12,w+.3,.6,2.15,.05,0x59636a,57)
  if(!near)return
  for(let i=0;i<11;i++){const x=u-w/2+.26+(i%6)*(w-.5)/5,y=i>5?1:1.36,h=.24+.09*((i*5)%3)/2;B(x+.03*sin(i*4),v+.045,.2+.05*(i%2),.012,y,h,[0xf6f3ea,0xf1e6a8,0xf4f4f2,0xd9e7ef,0xf3cfc4][(i*3)%5])}
  board(b,P,a,u,v+.02,1.76,w*.62,.3,c,[[...text,.7]],1)
}
// Two-pennon national flag on a pole.
export function nepal(b,p,h,near,s=1){
  b.drum(...p,0,.07,h,0xdfe2e2,56,.04,near?8:5);if(near)b.box(...p,.7,.7,-.2,.45,0xd9d4c6,0,53,54)
  for(const [c,k,o] of [[0x24459a,1,0],[0xc4243a,.86,.012]]){
    const q=(l,y)=>[[p[0]+l*s,p[1]+l*s*.32+.05*sin(l*5)],h-.1-y*s],m=(1-k)*.5
    for(const side of near?[-o,o]:[0]){
      const z=([[x,w],y])=>[[x-side*.3,w+side],y]
      b.quad([z(q(.04,m)),z(q(.04,1.02-m*.4)),z(q(1.45*k+.02,1.02-m*.6)),z(q(.04,m))],c,50);b.quad([z(q(.04,.72+m)),z(q(.04,1.9-m)),z(q(1.55*k+.02,1.9-m)),z(q(.04,.72+m))],c,50)
    }
  }
}
// Garden light on a short post; `h` low for steps and paths, tall for courts.
export function light(b,p,near,h=3.4,c=0x2c3d36){
  b.drum(...p,-.1,.055,h,c,56,.045,near?8:4);b.drum(...p,h-.1,.2,.36,0xfff0cc,89,.15,near?10:5);b.drum(...p,h+.26,.3,.16,c,50,.05,near?10:5);if(near)b.drum(...p,-.1,.14,.3,c,56,.1,8)
}
export const bin=(b,p,near,c=0x2f7a4f)=>{b.drum(...p,.0,.26,.78,c,50,.3,near?12:6);if(near){b.drum(...p,.78,.32,.06,0x24603d,50,.3,12);b.drum(...p,.84,.1,.06,ink,50,.08,8)}}
export const pot=(b,p,near,y=0,s=1,c=0xb0603f)=>b.lathe(...p,[[.2*s,y],[.3*s,y+.34*s],[.34*s,y+.36*s],[.33*s,y+.44*s],[.27*s,y+.42*s],[0,y+.38*s]],c,50,near?12:6)
export function parasol(b,p,near,c=0xc8372e,c2=0xf4f1e8,h=2.35,r=1.35){
  b.drum(...p,0,.035,h+.3,0xc9ced0,56,.03,6);const n=near?10:6,q=k=>[p[0]+r*cos(k*2*PI/n),p[1]+r*sin(k*2*PI/n)]
  for(let i=0;i<n;i++){b.quad([[q(i),h-.32],[q(i+1),h-.32],[p,h+.22],[p,h+.22]],i%2?c:c2,50);if(near)b.quad([[q(i),h-.32],[q(i+1),h-.32],[q(i+1),h-.5],[q(i),h-.5]],i%2?c2:c,50)}
}
// Push cart with a glass box, a gas ring and jars: water nuts, corn, ice cream.
export function cart(b,P,a,u,v,near,k=0){
  const Q=frame(P(u,v),a),B=boxes(b,Q,a),c=[0x2f7a8a,0xc8452f,0x3f8a55,0xe0a52c][k%4]
  B(0,0,1.7,.85,.55,.42,c);B(0,0,1.8,.95,.97,.05,0xc9ced0,56);B(-.35,.05,.8,.6,1.02,.45,0xb9ced6,64,50)
  if(near){
    for(const s of [-1,1])for(let i=0;i<14;i++){const w=j=>[Q(.45+.34*cos(j*PI/7),s*.5),.36+.34*sin(j*PI/7)];b.beam(w(i)[0],w(i+1)[0],w(i)[1],w(i+1)[1],.045,ink,50)}
    for(const s of [-1,1])B(-.68,s*.34,.06,.06,0,.55,ink,56);b.beam(Q(-.85,-.36),Q(-1.35,-.36),.9,1.02,.04,ink,56);b.beam(Q(-.85,.36),Q(-1.35,.36),.9,1.02,.04,ink,56);b.beam(Q(-1.35,-.36),Q(-1.35,.36),1.02,1.02,.04,ink,56)
    for(let i=0;i<5;i++)b.drum(...Q(.28+.15*i,-.25+.1*(i%2)),1.02,.065,.2,[0xd98a2e,0xc23a2c,0xe8d9a0,0x7a9a3a,0xf0e6cc][i],50,.06,8)
    b.lathe(...Q(.55,.18),[[.1,1.02],[.24,1.12],[.26,1.16],[.2,1.13],[0,1.08]],0x4a4d50,56,12)
    for(let i=0;i<9;i++)b.blob(...Q(-.62+.13*(i%5),-.05+.2*(i>4)),1.1,.055,.055,.055,[0xe8c24a,0xd9773a][i%2],50,6)
  }
  parasol(b,Q(.1,-.3),near,[0x2f6fae,0xc8372e,0x2f8a55,0xe8b92f][k%4],0xf4f1e8,2.5,1.25)
}
// Bags and trunks left standing together.
export function luggage(b,P,a,u,v,n,seed=0){
  for(let i=0;i<n;i++){const k=i+seed,t=a+.5*sin(k*3),w=.34+.16*((k*3)%4)/3,h=.42+.3*((k*5)%4)/3,x=u+(i%3)*.52+.1*sin(k*5),z=v+(i/3|0)*.46;b.box(...P(x,z),w,.26,0,h,[0x35506d,0x8a3130,0x3a3d42,0x6b6243,0x2f5d49,0x9a6a34,0x6a4a7a][k%7],t,50,50,.94);if(k%2)b.box(...P(x,z),w*.5,.05,h,.14,ink,t,50,50,.6)}
}
// Aircraft steps, a tanker, a tug with a tow bar.
export function steps(b,P,a,u,v,near,h=1.6,c=0xe8b92f){
  const Q=frame(P(u,v),a),B=boxes(b,Q,a),n=near?8:3
  for(let i=1;i<=n;i++)B(0,-.3*8/n*(i-.5),1.15,.3*8/n,.35,h*i/n-.3,0xb9bfc3,56)
  B(0,-3,1.25,1.4,h-.12,.14,0xb9bfc3,56);if(!near)return
  for(const s of [-1,1]){b.beam(Q(s*.62,0),Q(s*.62,-2.4),1,h+1,.06,c,56);b.beam(Q(s*.62,-2.4),Q(s*.62,-3.7),h+1,h+1,.06,c,56);for(let i=0;i<5;i++)B(s*.62,-.1-i*.86,.05,.05,.3,.75+min(1,i*.36)*h,c,56);b.beam(Q(s*.5,-.2),Q(s*.5,-3.6),.32,.32,.12,c,56);for(const t of [-.5,-3.2])b.drum(...Q(s*.62,t),0,.17,.3,ink,50,.17,8)}
}
export function tanker(b,p,a,near){
  const P=frame(p,a),B=boxes(b,P,a);B(0,0,2.1,6.6,.55,.3,0x3a3e42);B(0,-2.6,2.2,1.6,.7,1.5,0xf2f0e8);B(0,-3.38,1.9,.08,1.4,.7,0x41545e,64)
  const n=near?14:7;for(let i=0;i<n;i++){const t=k=>[1.05*cos(k*2*PI/n),1.72+.78*sin(k*2*PI/n)],[x,y]=t(i),[u,v]=t(i+1);b.quad([[P(x,-1.6),y],[P(u,-1.6),v],[P(u,3.2),v],[P(x,3.2),y]],0xf4f1ea,50,1,3);for(const z of [-1.6,3.2])b.quad([[P(x,z),y],[P(u,z),v],[P(0,z),1.72],[P(0,z),1.72]],0xd9d6cc,50)}
  if(near){for(const s of [-1,1]){for(const v of [-2.5,1.4,2.5])b.blob(...P(s*.95,v),.44,.14,.44,.44,ink,50,10,a);B(s*1.07,.8,.03,4.2,1.55,.3,0xc8372e);B(s*.8,-3.42,.3,.05,.85,.2,0xf5f0d8,89)}B(0,3.3,1.7,.4,.6,.9,0xb9bfc3,56)}
}
export function tug(b,p,a,near,c=0xe8b92f){
  const P=frame(p,a),B=boxes(b,P,a);B(0,0,1.5,3,.3,.62,c);B(0,.7,1.4,.9,.92,.12,ink);B(0,-1.1,1.4,.7,.92,.22,c)
  if(near){for(const s of [-1,1]){for(const v of [-1,1])b.blob(...P(s*.72,v),.34,.13,.34,.34,ink,50,10,a);b.beam(P(s*.62,.2),P(s*.62,.25),.9,2,.05,ink,56);B(s*.62,1.35,.05,.05,.9,1.05,ink,56)}B(0,.75,1.45,1.5,1.96,.07,c);B(0,-.15,.5,.06,1,.4,ink);b.beam(P(0,-1.5),P(0,-4),.4,.3,.08,0xc8372e,56)}
}
export const tugSolid=(p,a,l=3)=>oblong(frame(p,a),0,0,2,l)
// Lattice mast with two rows of floodlights that look to `yaw`.
export function flood(b,p,h,yaw,near){
  const P=frame(p,yaw),r=y=>.55-.35*y/h,n=near?round(h/2):3
  for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.beam(P(s*r(0),t*r(0)),P(s*r(h),t*r(h)),-.3,h,.1,0xb9bfc3,56)
  b.box(...p,1.7,1.7,-.4,.75,0xc9c5ba,yaw,49,48)
  if(near)for(let i=0;i<n;i++){const y=i*h/n,e=(i+1)*h/n,s=i%2?1:-1;for(const [A,B] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])b.beam(P(A[0]*r(y)*(s>0?1:1),A[1]*r(y)),P(B[0]*r(e),B[1]*r(e)),y,e,.05,0xb9bfc3,56)}
  for(const j of [0,1]){b.box(...P(0,.25),4,.12,h+j*.95,.1,0x6c7478,yaw,56,56);for(let i=0;i<(near?5:2);i++){const x=near?-1.6+i*.8:-.9+i*1.8,w=near?.55:1.5;b.box(...P(x,.38),w,.22,h+.12+j*.95,.55,0x6c7478,yaw,50,50);b.box(...P(x,.51),w*.86,.03,h+.17+j*.95,.45,0xfff6dc,yaw,89,89)}}
}
export const cones=(b,P,list)=>{for(const [u,v] of list){b.box(...P(u,v),.34,.34,.05,.05,ink,0,50,50);b.drum(...P(u,v),.09,.15,.5,0xe2622b,50,.03,8);b.drum(...P(u,v),.28,.1,.11,0xf4f1e8,50,.08,8)}}
export {fence,strip,edges,steel,stone,white}
