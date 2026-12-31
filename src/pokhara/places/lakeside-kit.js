// The things that make the lake front: wooden boats, stalls, umbrellas, lamps, reeds,
// buffaloes. Everything is drawn in a facade frame `f` of ktm-craft (x along the front,
// +z towards the viewer), metres, and counted in hundreds of triangles.
import {frame,craft,pi,signs} from '../../places/ktm-craft.js'
import {words} from './lakeside-words.js'
export {frame,craft,pi,signs}
export const tau=pi*2,hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}
export const dim=(c,k)=>(Math.min(244,(c>>16)*k)<<16)|(Math.min(244,(c>>8&255)*k)<<8)|Math.min(244,(c&255)*k)
export const lamplight=0xffd48a,iron=0x4a4d50,bamboo=0xc2a164,plank=0xa98a68,rope=0xb9a27a
export const clothes=[0xb5412f,0x2f6f9a,0xd9a13a,0x3f7f5a,0xe6dcc4,0x7a4a7c,0xd0703a,0x4a5a86]
export const inside=(poly,x,z)=>{
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}

// A round pole between two points, smooth, two triangles a side.
export function rod(b,p,y,q,h,r,c,id=50,s=r,n=6){
  const dx=q[0]-p[0],dz=q[1]-p[1],dy=h-y,l=Math.hypot(dx,dy,dz)||1,d=[dx/l,dy/l,dz/l]
  const a=Math.abs(d[1])>.9?[1,0,0]:[0,1,0]
  let u=[a[1]*d[2]-a[2]*d[1],a[2]*d[0]-a[0]*d[2],a[0]*d[1]-a[1]*d[0]];const m=Math.hypot(...u);u=u.map(v=>v/m)
  const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]
  const at=(i,e)=>{
    const t=i*tau/n,C=Math.cos(t),S=Math.sin(t),k=e?s:r,N=[0,1,2].map(j=>u[j]*C+v[j]*S)
    return [[(e?q:p)[0]+N[0]*k,(e?q:p)[1]+N[2]*k],(e?h:y)+N[1]*k,c,id,i/n,e*l,N]
  }
  for(let i=0;i<n;i++){const A=at(i,0),B=at(i+1,0),C=at(i+1,1),D=at(i,1);for(const k of [A,B,C,C,D,A])b.vert(...k)}
}
// Painted words. `w` wide, the height follows the script, middle of the text at (x,y).
export function text(b,f,str,x,z,y,w,col=0xf2ead6,id=50){
  const [W,H,raw]=words[str],data=atob(raw),k=w/W
  for(let i=0;i<data.length;i+=4){
    const [l,r,t,u]=[0,1,2,3].map(j=>data.charCodeAt(i+j))
    b.wall(f(x+k*(l-W/2),z),f(x+k*(r-W/2),z),y+k*(H/2-u),y+k*(H/2-t),col,id)
  }
}
export function board(b,f,str,x,z,y,w,back=0x274a63,ink=0xf2ead6,{sub,legs=0,lit=false,both=false,rim=0x6a5240}={}){
  const {box}=craft(b,f),[W,H]=words[str],h=(w*.86)*H/W+(sub?(w*.62)*words[sub][1]/words[sub][0]+.07:0)+.2
  if(legs)for(const s of signs)box(x+s*w*.42,z-.04,.06,.06,y-legs,legs+h,rim,30)
  box(x,z,w+.08,.06,y-.04,h+.08,rim,30)
  const th=w*.86*H/W
  for(const s of both?signs:[1]){
    const face=(u,v)=>f(x+s*u,z+s*v)
    b.wall(face(-w/2,.036),face(w/2,.036),y,y+h,back,50,1,1)
    text(b,face,str,0,.045,y+h-.1-th/2,w*.86,ink)
    if(sub)text(b,face,sub,0,.045,y+.1+w*.31*words[sub][1]/words[sub][0],w*.62,ink)
  }
  if(lit){box(x,z+.3,w*.7,.05,y+h+.12,.035,lamplight,89);for(const s of signs)rod(b,f(x+s*w*.3,z),y+h,f(x+s*w*.3,z+.3),y+h+.15,.014,iron,56,.014,4)}
  return h
}

// ---- boats
// The photographs show three or four paints, always a second colour for the rail and
// benches, a third inside, and bare grey wood where the water works.
const paints=[
  // hull, inside, rail and benches, end decks
  [0x2f7cc8,0x3f8ed6,0xb9404a,0xb9404a],[0xe9b93a,0x35569c,0xc04a42,0xe9b93a],[0x3a83cc,0xe6bb3e,0x4a9fd8,0x4aa0d4],
  [0x3f9478,0x4fa58a,0xb9434a,0xb9434a],[0x2c6fb8,0x3c80c4,0xd8893a,0x2c6fb8],[0xc2473c,0x3f86c0,0xe8c04a,0xc2473c],
  [0x3a7fc4,0x3a8ed0,0xe2dccb,0xb9404a],[0xd98a35,0x4a9c88,0x2f6fae,0xd98a35]
]
const strokes={0:'0020240400',1:'1014',2:'002022020424',3:'00202404 0222',4:'000222 2024',5:'200002222404',6:'200004242202',7:'002014',8:'0020240400 0222',9:'2202002024'}
// One hull. Bow and stern sweep up to narrow blunt ends. +z is forward. `y` is the
// height of the water. Stations are shared with the rowing physics (3 m, .65 m).
export function boat(b,p,a=0,index=0,near=true,y=0,o={}){
  const f=frame(p[0],p[1],a),[hull,inside,trim,deck]=o.colours??paints[o.paint??index%8]
  const L=o.length??3,W=o.width??.62,wear=.86+.2*hash(index*3.1)
  const moored=near&&o.moored
  const lining=o.moored?dim(inside,.96+.2*hash(index*3.39)):inside
  const paint=o.moored?dim(trim,.72+.48*hash(index*1.8)):trim
  // Fractional part of paint 50 is shore light reflected at night. The
  // open inner gunwale catches more than the hull, thwarts or wet bilge.
  const spill=o.moored?.72+.28*hash(index+7):0,side=50+.19*spill,rim=50+.42*spill
  const body=t=>1-Math.abs(t)**2.7
  const rail=(t,s,k=0)=>[f(s*(W*body(t)+.07-k),t*L),y+.33+.31*Math.abs(t)**3.4]
  const chine=(t,s,k=0)=>[f(s*(W*.68*body(t)+.045-k),t*L),y-.1+k+.27*Math.abs(t)**3.2]
  // Distant moorings need a hull outline and the two colours seen from above.
  if(o.distant){
    for(let i=0;i<3;i++){
      const u=2*i/3-1,v=u+2/3
      for(const s of signs)b.quad([chine(u,s),chine(v,s),rail(v,s),rail(u,s)],hull,side)
      b.quad([rail(u,-1),rail(u,1),rail(v,1),rail(v,-1)],i===1?inside:trim,side)
    }
    return
  }
  const mix=(A,B,k)=>[[A[0][0]+(B[0][0]-A[0][0])*k,A[0][1]+(B[0][1]-A[0][1])*k],A[1]+(B[1]-A[1])*k]
  const n=near?12:5,bare=dim(0x8a7f70,.8),floor=dim(inside,.74)
  // Lift the painted boards just above the lake. The exterior chine
  // remains submerged, including on the low-detail moorings.
  const boards=(t,s)=>mix(chine(t,s,.06),rail(t,s,.06),.24)
  for(let j=0;j<n;j++){
    const u=2*j/n-1,v=u+2/n
    if(o.moored){
      const a=boards(u,-1),c=boards(u,1),d=boards(v,1),e=boards(v,-1)
      b.quad([a,c,d,e],dim(lining,.78+.13*hash(j+index*3)),side,.9,2*L/n)
      if(near&&Math.abs(u)<.8&&Math.abs(v)<.8){
        const strip=[mix(a,c,.44),mix(a,c,.56),mix(e,d,.56),mix(e,d,.44)]
        b.quad(strip.map(([q,h])=>[q,h+.009]),dim(inside,.66),side)
      }
    }else b.quad([chine(u,-1,.07),chine(u,1,.07),chine(v,1,.07),chine(v,-1,.07)],j>n*.3&&j<n*.62?dim(floor,.62):floor,30,.9,2*L/n)
    for(const s of signs){
      const A=chine(u,s),B=chine(v,s),C=rail(v,s),D=rail(u,s)
      if(near){
        const k=.36,E=mix(A,D,k),F=mix(B,C,k)
        b.quad([A,B,F,E],dim(bare,.8+.25*hash(j+index)),30,2*L/n,.2)
        b.quad([E,F,C,D],dim(hull,wear*(.93+.1*hash(j*7+index))),side,L/n,.2,j*L/n,index*.37)
        b.quad([mix(A,D,k-.035),mix(B,C,k-.035),mix(B,C,k+.045),mix(A,D,k+.045)].map(q=>[[q[0][0]+(q[0][0]-f(0,u*L)[0])*.012,q[0][1]+(q[0][1]-f(0,u*L)[1])*.012],q[1]]),dim(hull,.62),50)
      }else b.quad([A,B,C,D],hull,side)
      const inner=[chine(u,s,.06),chine(v,s,.06),rail(v,s,.06),rail(u,s,.06)]
      b.quad(inner,dim(lining,wear),rim,L/n,.25,j*.4)
      b.quad([rail(u,s,-.015),rail(v,s,-.015),rail(v,s,.075),rail(u,s,.075)].map(([q,h])=>[q,h+.012]),paint,rim)
      if(moored){
        // The two side boards meet in a narrow dark seam. Worn stretches
        // of the outside edge show the timber under the paint.
        const joint=(t,k)=>mix(chine(t,s,.064),rail(t,s,.064),k)
        b.quad([joint(u,.57),joint(v,.57),joint(v,.589),joint(u,.589)],dim(lining,.42),50)
        const r=hash(index*4+j*3+s)
        if(r<.66){
          const edge=(t,w)=>{const [p,h]=rail(t,s,w-.014);return [p,h+.015]}
          b.quad([edge(u,0),edge(v,0),edge(v,.005+.018*r),edge(u,.025-.029*r)],dim(0xba9271,.67+r*.49),30)
        }
      }
    }
    if(near&&j)for(const s of signs){
      const A=chine(u,s,.06),D=rail(u,s,.06),q=(k,d)=>{const m=mix(A,D,k);return [f(...(([U,V])=>[U-s*d,V])(local(m[0]))),m[1]]}
      b.quad([q(0,0),q(0,.055),q(.97,.045),q(.97,0)],dim(inside,1.12),side)
    }
  }
  function local([X,Z]){const c=Math.cos(a),s=Math.sin(a),dx=X-p[0],dz=Z-p[1];return [dx*c+dz*s,dz*c-dx*s]}
  // Blunt ends, end decks with a ring, benches.
  for(const e of signs){
    b.quad([chine(e,-1),chine(e,1),rail(e,1),rail(e,-1)],deck,side)
    const r=[rail(e*.74,-1),rail(e*.74,1),rail(e,1),rail(e,-1)].map(([q,h])=>[q,h+.016])
    b.quad(r,deck,rim,.5,.5)
    if(near)b.wall(r[0][0],r[1][0],r[0][1]-.13,r[0][1],dim(deck,.7),50)
  }
  const seats=o.seats??(moored?[-.56,-.28,0,.28,.56]:near?[-.5,-.18,.16,.48]:[-.45,0,.45])
  for(const [i,t] of seats.entries()){
    const w=W*body(t)-.01
    if(near)b.box(...f(0,t*L),2*w,.24,y+.2,.045,dim(paint,.92+.12*hash(i+index)),a,side,side)
    else b.quad([[f(-w,t*L-.12),y+.24],[f(w,t*L-.12),y+.24],[f(w,t*L+.12),y+.24],[f(-w,t*L+.12),y+.24]],paint,side)
  }
  if(!near)return
  // A cushion or two, the paddle left lying, a plastic bailer.
  if(o.cushions??index%3!==1)for(const t of [seats[1],seats[2]])b.box(...f(0,t*L),.8,.25,y+.245,.05,clothes[(index*3+1)%8],a,50,50,.94)
  if(o.paddle??index%2===0)paddle(b,f,.2,-1.7,y+.27,-.12,1.75)
  if(index%4===1)b.lathe(...f(.16,.85*L*.7),[[.08,y+.02],[.1,y+.2],[.085,y+.2],[.07,y+.05],[0,y+.05]],[0xd9dcd8,0x3a6fa8][index%2],50,8)
  // White number outside at the bow and, on the moored boats, inside
  // at the far end. Reverse the lettering on the inner face.
  if(o.number!==false){
    const str=String(o.number??11+(index*37)%88)
    for(const end of moored?signs:[1])for(const s of signs)for(let i=0;i<str.length;i++)for(const path of strokes[str[i]].split(' ')){
      const at=j=>{
        const u=+path[j]/2,v=+path[j+1]/4,t=end*(.6-s*(i+u*.62-.5*str.length)*.17/L)
        const q=mix(chine(t,s),rail(t,s),.9-v*.42),[U,V]=local(q[0])
        return [f(U+s*(end>0?.018:-.078),V),q[1]]
      }
      for(let j=2;j<path.length;j+=2){
        const [P,h]=at(j-2),[Q,g]=at(j),l=Math.hypot(Q[0]-P[0],Q[1]-P[1],g-h)||1,k=.011
        const e=(g-h)/l*k,c=Math.hypot(Q[0]-P[0],Q[1]-P[1])/l*k,ux=Math.sin(a)*-1,uz=Math.cos(a)
        b.quad([[[P[0]+ux*e,P[1]+uz*e],h-c],[[Q[0]+ux*e,Q[1]+uz*e],g-c],[[Q[0]-ux*e,Q[1]-uz*e],g+c],[[P[0]-ux*e,P[1]-uz*e],h+c]],0xf1ece0,50)
      }
    }
  }
}
export function paddle(b,f,x,z,y,turn=0,l=1.6){
  const q=t=>f(x+Math.sin(turn)*t,z+Math.cos(turn)*t)
  rod(b,q(0),y,q(l*.72),y+.03,.018,0xa9824f,30,.018,5)
  const g=(t,s)=>f(x+Math.sin(turn)*t+s*Math.cos(turn),z+Math.cos(turn)*t-s*Math.sin(turn))
  b.quad([[g(l*.68,-.03),y+.03],[g(l*.8,-.085),y+.04],[g(l,-.075),y+.05],[g(l,0),y+.05]],0xc89a5e,30)
  b.quad([[g(l*.68,.03),y+.03],[g(l*.8,.085),y+.04],[g(l,.075),y+.05],[g(l,0),y+.05]],0xc89a5e,30)
  b.quad([[g(l*.68,-.03),y+.03],[g(l*.68,.03),y+.03],[g(l,0),y+.05],[g(l,0),y+.05]],0xc89a5e,30)
}
// Two hulls under one deck and a cloth roof: the boat most families cross with.
export function ferry(b,p,a,i,near=true,y=0,yellowRails=false,distant=false){
  const f=frame(...p,a),{box}=craft(b,f),steel=yellowRails?0x50735c:[0x3f8a63,0x3a78b4,0xb4463c][i%3],cloth=yellowRails?0xeae6d9:[0xe4e2da,0x86a9c4,0xd9d3c2,0x7f9f94][i%4]
  const colours=yellowRails?[0xe3e0d4,0xbfc7c1,0x6a766c,0xeae4d8]:null
  for(const s of signs)boat(b,f(s*.98,0),a,i*2+(s>0),near,y,{length:3.5,width:.52,colours,paint:[5,0,3][i%3],cushions:false,paddle:false,distant})
  if(distant){
    b.flat([f(-1.39,-2),f(1.39,-2),f(1.39,2),f(-1.39,2)],y+2.29,cloth,50)
    for(const s of signs){
      b.wall(f(s*1.16,-1.72),f(s*1.16,1.72),y+.43,y+1.22,0xe3ba44,50)
      for(const z of [-1.72,1.72])b.wall(f(s*1.16,z-.04),f(s*1.16,z+.04),y+1.21,y+2.29,steel,50)
    }
    return
  }
  box(0,0,2.5,3.7,y+.42,.05,plank,50)
  for(const s of signs)for(const z of [-1.75,0,1.75])rod(b,f(s*1.2,z),y+.45,f(s*1.2,z),y+2.15,.025,steel,56,.025,near?6:4)
  // The roof sags between its bows and has a scalloped hem.
  const at=(u,v)=>[f(u*1.42,v*2.05),y+2.42-.26*u*u-.05*Math.sin((v+1)*pi)**2]
  const m=near?6:2,n=near?4:1
  for(let j=0;j<m;j++)for(let k=0;k<n;k++){const u=2*j/m-1,U=u+2/m,v=2*k/n-1,V=v+2/n;b.quad([at(u,v),at(U,v),at(U,V),at(u,V)],(j+k)%2?cloth:dim(cloth,.95),50,1,1)}
  for(const s of signs){
    const h=near?12:3
    for(let k=0;k<h;k++){const [q,t]=at(s,2*k/h-1),[r,g]=at(s,2*(k+1)/h-1);b.quad([[q,t-.17],[r,g-.17],[r,g],[q,t]],yellowRails||k%2?cloth:steel,50)}
  }
  // The white double floats have yellow plank backs, green framing and
  // open ends. Seen from shore, the gap between their bows is conspicuous.
  if(yellowRails){
    for(const s of signs){
      box(s*.94,0,.4,3.29,y+.79,.055,0xd0a33f,50)
      for(let k=0;k<(near?3:1);k++)box(s*1.16,0,.051,3.43,y+.89+.121*k,near?.1:.36,0xe3ba44,50)
      for(const z of [-1.55,0,1.55])box(s*.94,z,.054,.065,y+.46,.33,steel,56)
    }
    return
  }
  if(!near)return
  for(const s of signs){
    box(s*.93,0,.34,3.1,y+.82,.045,[0xb9434a,0x3a7fc0,0xd9a53c][i%3],50)
    for(const h of [.95,1.2])rod(b,f(s*1.2,-1.75),y+h,f(s*1.2,1.75),y+h,.017,steel,56,.017,4)
    for(const z of [-1.3,0,1.3])box(s*.93,z,.05,.05,y+.46,.36,steel,56)
    // Life jackets over the rail.
    for(let k=0;k<3;k++)vest(b,f,s*1.24,-1.1+k*1.05,y+.86,pi/2*s,(i+k)%3)
  }
}
// A life jacket: orange foam, two buckled straps, a pale collar.
export function vest(b,f,x,z,y,turn=0,i=0,fold=1,c=[0xe8692c,0xe8a22a,0xd9532f][i%3]){
  const C=Math.cos(turn),S=Math.sin(turn),g=(u,v)=>f(x+u*C-v*S,z+u*S+v*C)
  for(const s of signs)b.quad([[g(s*.03,.075*fold),y],[g(s*.23,.05*fold),y+.02],[g(s*.19,.03*fold),y+.52],[g(s*.07,.055*fold),y+.5]],c,50,.3,.5)
  b.quad([[g(-.23,-.03),y],[g(.23,-.03),y],[g(.19,-.02),y+.52],[g(-.19,-.02),y+.52]],dim(c,.85),50,.4,.5)
  for(const s of signs)b.quad([[g(s*.23,.05*fold),y+.02],[g(s*.23,-.03),y],[g(s*.19,-.02),y+.52],[g(s*.19,.03*fold),y+.52]],dim(c,.7),50)
  for(const h of [.13,.3])for(const v of [.088*fold,-.038])
    b.quad([[g(-.215,v),y+h],[g(.215,v),y+h],[g(.21,v),y+h+.035],[g(-.21,v),y+h+.035]],0x2f3136,50)
  b.quad([[g(-.15,.07*fold),y+.4],[g(.15,.07*fold),y+.4],[g(.15,.066*fold),y+.43],[g(-.15,.066*fold),y+.43]],0xd9dcd8,50)
}
export function pedalo(b,p,a,i,near=true,y=0,driven=false){
  const f=frame(...p,a),{box}=craft(b,f),c=[0xe2b83a,0x3f8fc4,0xc9513f,0x4aa07c][i%4],white=0xe4e3dc,n=near?8:4
  for(const s of signs){
    // Moulded float with a raised prow.
    const at=(j,k)=>{const t=2*j/n-1,w=.27*(1-Math.abs(t)**4)+.03,g=k*tau/6;return [f(s*.52+w*Math.cos(g),t*1.45),y+.08+.13*Math.abs(t)**3+.2*Math.sin(g)*(1-.4*Math.abs(t)**3)]}
    for(let j=0;j<n;j++)for(let k=0;k<6;k++)b.quad([at(j,k),at(j+1,k),at(j+1,k+1),at(j,k+1)],k<3?c:white,50,.5,.3)
    if(driven)for(const j of [0,n]){
      b.quad([0,1,2,3].map(k=>at(j,k)),c,50)
      b.quad([3,4,5,6].map(k=>at(j,k)),white,50)
    }
  }
  // Leave a footwell for the moving cranks. The parked boats keep their
  // one-piece deck and fixed controls.
  if(driven)box(0,-.32,1.15,1.46,y+.24,.09,white,50)
  else box(0,0,1.15,2.1,y+.24,.09,white,50)
  for(const z of [-.72,.12]){box(0,z,1.08,.42,y+.33,.17,c,50,.94);b.quad([[f(-.52,z-.2),y+.45],[f(.52,z-.2),y+.45],[f(.5,z-.32),y+.85],[f(-.5,z-.32),y+.85]],dim(c,.9),50)}
  if(!near||driven)return
  box(0,.86,.8,.2,y+.33,.3,white,50,.8);rod(b,f(.2,.86),y+.6,f(.2,.66),y+.76,.02,iron,56);b.drum(...f(.2,.64),y+.75,.11,.02,iron,50,.11,8)
  for(const s of signs)for(const z of [-.98,.8])rod(b,f(s*.54,z),y+.32,f(s*.52,z*.95),y+1.72,.016,0xb9bcbc,56,.016,4)
  const at=(u,v)=>[f(u*.66,-.08+v*1.05),y+1.86-.14*u*u]
  for(let j=0;j<6;j++){const u=j/3-1,U=u+1/3;b.quad([at(u,-1),at(U,-1),at(U,1),at(u,1)],j%2?c:white,50)}
}
// Light sailing dinghy, sail set or rolled along the boom.
export function dinghy(b,p,a,i,near=true,y=0,set=true,driven=false){
  const f=frame(...p,a),c=[0xe5e4dd,0xc9503f,0x3a7ab2][i%3]
  boat(b,p,a,i,near,y,{length:2.1,width:.7,paint:[6,5,0][i%3],number:i+3,cushions:false,paddle:false,
    seats:driven?[-.5,.16,.48]:undefined})
  rod(b,f(0,.55),y+.1,f(0,.5),y+5.1,.045,0xb8bbbb,56,.03,6)
  if(driven)return
  rod(b,f(0,.5),y+.85,f(.15,-1.75),y+.95,.03,0xb8bbbb,56,.025,5)
  if(set){
    // A full sail: three panels with a belly.
    const at=(u,v)=>{const l=2.15*(1-v)*u;return [f(.15*u*(1-v)+.32*Math.sin(u*pi)*Math.sin((v*.86+.1)*pi),.46-l),y+1+4*v]}
    const n=near?5:2,m=near?4:2
    for(let j=0;j<m;j++)for(let k=0;k<n;k++)b.quad([at(j/m,k/n),at((j+1)/m,k/n),at((j+1)/m,(k+1)/n),at(j/m,(k+1)/n)],k===1?c:0xe9e7df,50,.5,.5)
  }else if(near)for(let k=0;k<5;k++)b.blob(...f(.03*k,.3-k*.45),y+.97,.1,.11,.28,k%2?0xe4e1d6:c,50,6,a)
}
export function kayak(b,p,a,y,c){
  const at=(j,k)=>{const t=j/4-1,g=k*tau/6,w=.31*(1-Math.abs(t)**2.4)+.012,q=frame(...p,a);return [q(w*Math.cos(g),t*1.5),y+.15+.12*Math.abs(t)**2.5+(.02+.14*(1-Math.abs(t)**3))*Math.sin(g)]}
  for(let j=0;j<8;j++)for(let k=0;k<6;k++)b.quad([at(j,k),at(j+1,k),at(j+1,k+1),at(j,k+1)],k===4?dim(c,.7):c,50,.5,.2)
  b.blob(...frame(...p,a)(0,-.1),y+.29,.2,.04,.42,0x2c2f33,50,8,a)
}
// Boards laid across from p to q on posts in the water, of every age, ends uneven.
export function deck(b,p,q,w,y,near=true){
  const l=Math.hypot(q[0]-p[0],q[1]-p[1]),a=Math.atan2(q[1]-p[1],q[0]-p[0]),f=(u,v)=>[p[0]+u*Math.cos(a)-v*Math.sin(a),p[1]+u*Math.sin(a)+v*Math.cos(a)]
  const n=near?Math.round(l/.3):2
  if(near)b.flat([f(0,-w+.05),f(l,-w+.05),f(l,w-.05),f(0,w-.05)],y-.04,0x3d342b,50,[0,1,2,0,2,3],2)
  for(let i=0;i<n;i++){
    const e=.07*hash(i*3+l),g=.07*hash(i*5+l),old=hash(i+l)>.72,c=dim([0x9d8a70,0x8b7b67,0xa8957a,0x93877a,0x7f7466][Math.floor(hash(i*2+l)*5)],.88+.24*hash(i*7))
    b.flat([f(l*i/n,-w-e),f(l*(i+(near?.95:1))/n,-w-e),f(l*(i+(near?.95:1))/n,w+g),f(l*i/n,w+g)],y+.012*hash(i*9),near?c:0x94836c,near&&old?30:50,[0,1,2,0,2,3],1.2)
    if(near)for(const s of signs)b.wall(f(l*i/n,s*w+(s>0?g:-e)),f(l*(i+.95)/n,s*w+(s>0?g:-e)),y-.06,y+.005,dim(c,.75),50,.2,.05)
  }
  for(const s of signs){b.wall(f(0,s*(w-.05)),f(l,s*(w-.05)),y-.26,y-.05,0x6d5d4b,50,l/2,.15);if(near)for(let x=Math.min(1.4,l/2);x<l;x+=3.4)rod(b,f(x,s*(w-.1)),-.9,f(x,s*(w-.1)),y-.06,.085,0x7d6f5e,50,.08,7)}
  b.wall(f(l,-w),f(l,w),y-.26,y,0x6d5d4b,50,w,.15)
}
// Mooring post worn by ropes, and a slack rope from it.
export function mooring(b,p,y0,y1){
  rod(b,p,y0,[p[0]+.03,p[1]],y1,.07,0x8a7a66,50,.06,7);b.drum(...p,y1-.005,.06,.012,0xa39480,30,.06,7)
  b.lathe(...p,[[.075,y1-.2],[.1,y1-.17],[.1,y1-.09],[.075,y1-.06]],rope,30,7,.2)
}
export function slack(b,p,y,q,h,sag=.18,n=4,c=rope,w=.022){
  const at=t=>[[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],y+(h-y)*t-sag*4*t*(1-t)]
  for(let i=0;i<n;i++){const A=at(i/n),B=at((i+1)/n);b.beam(A[0],B[0],A[1],B[1],w,c,50)}
}

// ---- shore plants and animals
// Reeds and wild cane standing in the shallows. Blades bend and taper.
export function reeds(b,p,y,r,n,seed=1,tall=1.5){
  for(let i=0;i<n;i++){
    const t=hash(seed+i)*tau,d=r*Math.sqrt(hash(seed+i*1.7)),q=[p[0]+d*Math.cos(t),p[1]+d*Math.sin(t)]
    const h=tall*(.55+.6*hash(i*3+seed)),l=h*(.12+.4*hash(i*5+seed)),e=hash(i*7+seed)*tau,w=.016+.014*hash(i+seed*5)
    const ux=Math.cos(e),uz=Math.sin(e),c=[0x7d8a45,0x66793a,0x93924f,0xa89a5a,0x586d36][Math.floor(hash(i*11+seed)*5)]
    const at=(k,s,m)=>[[q[0]+ux*l*k*k-uz*s*w*m,q[1]+uz*l*k*k+ux*s*w*m],y+h*k*(1-.16*k)]
    b.quad([at(0,-1,1),at(0,1,1),at(.55,1,.85),at(.55,-1,.85)],dim(c,.8),50);b.quad([at(.55,-1,.85),at(.55,1,.85),at(1,0,0),at(1,0,0)],c,50)
    if(i%6===0){const [Q,H]=at(.92,0,0);b.blob(...Q,H+.06,.02,.11,.02,0x8a6a48,50,5)}
  }
}
// Floating water hyacinth: rosettes of round leaves, now and then a lilac flower.
export function hyacinth(b,p,y,r,n,seed=1){
  for(let i=0;i<n;i++){
    const t=hash(seed+i*2.1)*tau,d=r*Math.sqrt(hash(seed+i*1.3)),x=p[0]+d*Math.cos(t)*1.5,z=p[1]+d*Math.sin(t)
    for(let k=0;k<4;k++){
      const a=k*1.57+hash(i+k)*1.1,s=.07+.05*hash(i*3+k),X=x+Math.cos(a)*s*1.2,Z=z+Math.sin(a)*s*1.2,ux=Math.cos(a)*s,uz=Math.sin(a)*s
      b.quad([[[X-ux,Z-uz],y+.01],[[X-uz,Z+ux],y+.07],[[X+ux,Z+uz],y+.1],[[X+uz,Z-ux],y+.06]],[0x5c8a3f,0x6d9a48,0x4c7a3a][k%3],50)
    }
    if(i%9===4)b.blob(x,z,y+.17,.04,.08,.04,0xa98fc4,50,5)
  }
}
// Water buffalo: slate hide, crescent horns swept back. pose 0 standing, 1 lying, 2 wallowing.
export function buffalo(b,x,z,a,y=0,pose=0,seed=0){
  const f=frame(x,z,a),hide=[0x4a4442,0x55504c,0x423c3a][seed%3],k=.94+.12*hash(seed),lift=[.62,.02,-.52][pose]*k
  const ball=(u,h,v,w,t,d,c=hide,n=10)=>b.blob(...f(u*k,v*k),y+lift+h*k,w*k,t*k,d*k,c,50,n,a,.7)
  const limb=(u,h,v,U,H,V,r,s,c=hide)=>rod(b,f(u*k,v*k),y+h*k,f(U*k,V*k),y+H*k,r*k,c,50,s*k,6)
  ball(0,.52,-.42,.42,.44,.62);ball(0,.5,.3,.4,.42,.66);ball(0,.72,.62,.24,.27,.4);ball(0,.8,-.82,.23,.2,.24)
  const down=pose===1?-.1:0
  ball(0,.72+down,1.02,.19,.23,.38);ball(0,.7+down,1.42,.15,.18,.26);ball(0,.56+down,1.68,.115,.115,.17,dim(hide,.8),8)
  for(const s of signs){
    ball(s*.27,.78+down,1.3,.15,.05,.07,dim(hide,.9),6);ball(s*.135,.77+down,1.47,.025,.025,.025,0x1c1614,5)
    // Horn: out, back and up again at the tip.
    const h=[[.1,.86,1.32,.055],[.32,.9,1.18,.05],[.47,.93,.9,.036],[.42,1.03,.66,.012]].map(([u,t,v,r])=>[u*s,t+down,v,r])
    for(let i=1;i<4;i++)rod(b,f(h[i-1][0]*k,h[i-1][2]*k),y+lift+h[i-1][1]*k,f(h[i][0]*k,h[i][2]*k),y+lift+h[i][1]*k,h[i-1][3]*k,0x6b645b,50,h[i][3]*k,6)
    if(pose===0)for(const [v,o] of [[.62,.05],[-.82,-.07]]){limb(s*.24,.85,v,s*.23,.42,v+o,.13,.075);limb(s*.23,.42,v+o,s*.23,.03,v,.07,.06);b.blob(...f(s*.23*k,(v+.02)*k),y+.05,.07,.05,.085,0x2f2a28,50,6)}
    if(pose===1){limb(s*.3,.2,.6,s*.38,.1,1,.11,.06);limb(s*.36,.22,-.6,s*.5,.09,-.2,.16,.07)}
  }
  if(pose<2){rod(b,f(0,-1.02*k),y+lift+.74*k,f(.05,-1.1*k),y+lift+.12*k+(pose?.02:0),.03,hide,50,.018,5);if(!pose)b.blob(...f(.05,-1.1*k),y+.62*k,.035,.1,.035,0x2b2624,50,5)}
}
// Pigeon at rest: body, head, tail. Twenty of them line every ridge of the temple.
export function pigeon(b,x,z,y,a,i=0){
  const f=frame(x,z,a),c=[0x6d737d,0x5b616b,0x83868c,0xcfcdc8,0x4d5058][Math.floor(hash(i)*5)]
  b.blob(x,z,y+.085,.06,.062,.115,c,50,6,a);b.blob(...f(0,.1),y+.165,.032,.042,.036,dim(c,.72),50,5,a)
  b.quad([[f(-.035,-.08),y+.085],[f(.035,-.08),y+.085],[f(.03,-.22),y+.05],[f(-.03,-.22),y+.05]],dim(c,.6),50)
}

// ---- furniture of the promenade
export function lampPost(b,p,a=0,y=0,near=true,h=3.7){
  const green=0x45584f,f=frame(...p,a)
  if(!near){b.beam(p,[p[0]+.01,p[1]],y,y+h,.13,green,56);b.beam(f(-.46,0),f(.46,0),y+h-.08,y+h-.08,.07,green,56);for(const s of signs)b.box(...f(s*.46,0),.2,.2,y+h-.36,.26,0xffe0a8,a,89,89);return}
  b.lathe(...p,[[.2,0],[.2,.16],[.13,.22],[.15,.34],[.075,.5],[.06,1.1],[.085,1.14],[.055,1.2],[.045,h-.3],[.07,h-.26],[.04,h-.1],[.05,h+.16],[0,h+.34]].map(([r,t])=>[r,y+t]),green,56,8,.6)
  for(const s of signs){
    const q=[[.04,h-.42],[.26,h-.2],[.46,h-.24],[.46,h-.38]]
    for(let i=1;i<4;i++)rod(b,f(s*q[i-1][0],0),y+q[i-1][1],f(s*q[i][0],0),y+q[i][1],.02,green,56,.02,5)
    b.lathe(...f(s*.46,0),[[.03,h-.36],[.11,h-.4],[.12,h-.43]].map(([r,t])=>[r,y+t]),green,56,8)
    b.blob(...f(s*.46,0),y+h-.54,.13,.14,.13,0xffe0a8,89,8)
  }
}
export function bench(b,f,x,z,y=0,w=1.7,c=0x9c7654){
  const {box}=craft(b,f)
  for(const s of signs){box(x+s*(w/2-.22),z,.12,.44,y,.4,0xb7b1a5,49);box(x+s*(w/2-.22),z-.2,.09,.08,y+.4,.42,0xb7b1a5,49)}
  for(let i=0;i<3;i++)box(x,z-.13+i*.15,w,.125,y+.4,.045,dim(c,.92+.1*(i%2)),50)
  for(let i=0;i<2;i++)box(x,z-.235,w,.035,y+.56+i*.15,.115,c,50)
}
// Garden umbrella with a scalloped hem. Closed ones are tied to the pole.
export function parasol(b,f,x,z,y,r=1.35,i=0,open=true,h=2.35){
  const c=[0xc4493a,0xe3dccb,0x3f7f8a,0xe0a53a,0x4f7a4c][i%5],d=[0xe9e2d2,0xc4493a,0xe9e2d2,0xb8503a,0xe9e2d2][i%5],P=f(x,z)
  b.box(...P,.44,.44,y,.09,0x8c877d,f.a,49,49);rod(b,P,y,P,y+h+.16,.024,0xa98a5e,30,.022,6)
  if(!open){b.lathe(...P,[[.03,y+.95],[.13,y+1.1],[.09,y+1.5],[.1,y+1.7],[.03,y+h+.1]],c,50,7);return}
  const n=8,at=(k,q=1)=>{const t=(k+.5)*tau/n;return f(x+r*q*Math.cos(t),z+r*q*Math.sin(t))}
  for(let k=0;k<n;k++){
    const t=k%2?c:d
    b.quad([[at(k),y+h-.42],[at(k+1),y+h-.42],[at(k+1,.45),y+h-.06],[at(k,.45),y+h-.06]],t,50,.8,.8)
    b.quad([[at(k,.45),y+h-.06],[at(k+1,.45),y+h-.06],[P,y+h+.1],[P,y+h+.1]],t,50,.5,.5)
    b.quad([[at(k),y+h-.58],[at(k+1),y+h-.58],[at(k+1),y+h-.42],[at(k),y+h-.42]],dim(t,.9),50)
  }
}
export function table(b,f,x,z,y,seats=4,i=0){
  const {box,pot}=craft(b,f),w=[0x9a7450,0xb08a5c,0x7a5a44][i%3]
  box(x,z,.82,.82,y+.7,.04,w,50);box(x,z,.07,.07,y+.03,.68,iron,56);box(x,z,.44,.44,y,.03,iron,56)
  for(let k=0;k<seats;k++){
    const t=k*pi/2+(hash(i*5+k)-.5)*.5,g=(u,v)=>f(x+u*Math.cos(t)-v*Math.sin(t),z+u*Math.sin(t)+v*Math.cos(t)),d=.72+.12*hash(i+k),c=[0x8f6a48,0x3f6f7a,0xa8443a][i%3]
    b.box(...g(0,d),.42,.42,y+.42,.04,c,f.a+t,50,50);b.box(...g(0,d+.2),.42,.035,y+.6,.3,c,f.a+t,50,50)
    for(const s of signs){b.box(...g(s*.18,d+.19),.035,.035,y,.9,dim(c,.8),f.a+t,30,30);b.box(...g(s*.18,d-.18),.035,.035,y,.42,dim(c,.8),f.a+t,30,30)}
  }
  // Glasses, a menu, a candle in a jar after dark.
  for(let k=0;k<3;k++)b.drum(...f(x-.24+.2*k,z+.2*Math.sin(k*2+i)),y+.74,.03,.11,[0xd9a24a,0xe4e2da,0x9c5a3a][(k+i)%3],50,.036,6)
  b.drum(...f(x+.12,z-.08),y+.74,.04,.075,lamplight,89,.045,6)
}
// Bulbs on a sagging wire. Lamps are cheap crossed diamonds, two of them make a ball.
export function bulbs(b,p,y,q,h,n=9,sag=.45,k=1){
  slack(b,p,y,q,h,sag,Math.max(4,n>>1),0x2d2c2b,.014)
  for(let i=1;i<=n;i++){
    const t=i/(n+1),x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t,Y=y+(h-y)*t-sag*4*t*(1-t)-.07,r=.042*k
    // A round bulb from three crossing cards, its neck in the cable.
    for(let c=0;c<3;c++){const u=r*Math.cos(c*1.05),v=r*Math.sin(c*1.05);b.quad([[[x-u,z-v],Y-r*.55],[[x+u,z+v],Y-r*.55],[[x+u*.8,z+v*.8],Y+r*.8],[[x-u*.8,z-v*.8],Y+r*.8]],lamplight,89)}
  }
}
// Stone platform round an old tree, where porters set down their loads. Two seats high.
export const chautariFloor=(x,z,[X,Z,r=2.7])=>{const d=Math.hypot(x-X,z-Z);return d>r?null:d>r*.66?.34:.68}
export function chautari(b,[x,z,r=2.7],near=true,seed=1){
  const n=near?18:10,ring=(k,h,R,c)=>{
    const P=i=>[x+R*(.97+.05*hash(seed+i%n))*Math.cos(i*tau/n),z+R*(.97+.05*hash(seed+i%n))*Math.sin(i*tau/n)]
    for(let i=0;i<n;i++){
      b.wall(P(i),P(i+1),k,h,dim(c,.88+.2*hash(i+seed*3)),53,R*6.28/n/1.4,.3)
      const e=i=>{const [u,v]=P(i);return [[x+(u-x)*1.035,z+(v-z)*1.035],h]},m=i=>[[x+(P(i)[0]-x)*.8,z+(P(i)[1]-z)*.8],h]
      if(near){b.quad([e(i),e(i+1),m(i+1),m(i)],0xd0c8ba,54,.7,.4);b.wall(e(i)[0],e(i+1)[0],h-.07,h,0xc2b9aa,54,.6,.05)}
      b.vert(P(i),h-.004,0xb9b0a0,54,...P(i).map(v=>v/2));b.vert(P(i+1),h-.004,0xb9b0a0,54,...P(i+1).map(v=>v/2));b.vert([x,z],h-.004,0xb9b0a0,54,x/2,z/2)
    }
  }
  ring(0,.34,r,0xbfb6a6);ring(.34,.68,r*.66,0xb4aa9a)
}

// Food carts of the evening: glass case on a painted box, four thin wheels, a gas lamp.
export function cart(b,f,kind=0,i=0){
  const {box,panel,ball,line,pot}=craft(b,f),paint=[0xb93c30,0x2f74a8,0xd99a2f,0x3d8260][i%4],y=.42
  for(const s of signs)for(const z of [-.32,.32]){
    const r=.29,P=k=>[f(s*.52+r*Math.cos(k*tau/10),z*1.12),r+r*Math.sin(k*tau/10)],Q=(k,m)=>{const [q,h]=P(k);const c=f(s*.52,z*1.12);return [[c[0]+(q[0]-c[0])*m,c[1]+(q[1]-c[1])*m],r+(h-r)*m]}
    for(let k=0;k<10;k++){b.quad([Q(k,1),Q(k+1,1),Q(k+1,.84),Q(k,.84)],0x2c2b2b,50);if(k%2)b.quad([Q(k-.1,.85),Q(k+.1,.85),Q(k,.05),Q(k,.05)],0xa9a9a4,56)}
  }
  box(0,0,1.6,.78,y,.42,paint,50);panel(0,.396,1.5,y+.05,.32,dim(paint,1.25),50)
  text(b,f,['पपकर्न','चटपटे','पानीपुरी','मकै','JUICE'][kind],0,.404,y+.21,[.72,.6,.72,.4,.7][kind],0xf7efd8)
  box(0,0,1.7,.88,y+.42,.04,0xc9ccca,56)
  // Glass on three sides: only its frame and a bright edge are drawn.
  const t=y+.46,H=.5
  for(const s of signs)for(const v of signs)box(s*.78,v*.36,.03,.03,t,H,0xc9ccca,56)
  for(const v of signs)box(0,v*.36,1.59,.025,t+H,.03,0xc9ccca,56)
  box(0,-.06,1.64,.8,t+H+.03,.035,paint,50)
  if(kind===0){for(let k=0;k<11;k++)ball(-.5+.2*(k%6),-.12+.22*(k>5),t+.12+.09*hash(k),.17,.13,.15,k%3?0xf3ead0:0xf0d998,50,6);pot(.55,0,t+.1,.16,.2,0xa9adad,56,10)}
  else if(kind===1||kind===2){
    for(let k=0;k<5;k++){ball(-.58+.29*k,-.1,t+.09,.13,.13,.16,[0xe9ddc0,0xd8b46a,0x8d3a2a,0xe6cf8a,0xc98a42][k],50,7);ball(-.58+.29*k,.2,t+.05,.07,.06,.07,[0xb9322a,0x6d9a3a,0xe6d48a,0xb0586a,0xd8c23a][k],50,6)}
    if(kind===2)for(let k=0;k<12;k++)ball(-.6+.11*(k%6)*2,.05+.12*(k>5),t+.24,.045,.045,.045,0xd9a75a,50,5)
  }else if(kind===3){pot(0,0,t,.34,.1,0x3a3838,56,12);for(let k=0;k<8;k++)line(-.25+.07*k,-.15,t+.13,-.22+.07*k,.17,t+.15,.05,k%2?0xe2b440:0xb98a35,50);for(let k=0;k<6;k++)ball(-.1+.06*k,.02*k,t+.1,.05,.03,.05,k%2?0xd8582a:0x3a3230,50,5)}
  else for(let k=0;k<14;k++)ball(-.6+.2*(k%7),-.1+.22*(k>6),t+.09,.09,.09,.09,[0xe08a24,0xc93f35,0xe5c04a,0x7da445][(k*3)%4],50,6)
  // Paper cones, a string of sachets, a lamp under the roof.
  for(let k=0;k<4;k++)b.lathe(...f(.35+.1*k,.26),[[.01,t+.02],[.05,t+.17]],0xe3ddcc,50,5)
  for(let k=0;k<7;k++)b.quad([[f(-.72+.09*k,.4),t+.3],[f(-.65+.09*k,.4),t+.3],[f(-.65+.09*k,.39),t+.44],[f(-.72+.09*k,.39),t+.44]],clothes[(k*3+i)%8],50)
  b.blob(...f(.1,.1),t+H-.1,.05,.065,.05,lamplight,89,6)
  parasol(b,f,-.1,-.3,.9,1.25,i+kind,true,1.72)
}
// Seat for whoever minds the cart, basket beside it.
export function stool(b,f,x,z,y=0,c=0x2f6f9a){b.lathe(...f(x,z),[[.16,y],[.13,y+.36],[.17,y+.38],[.17,y+.42],[0,y+.42]],c,50,8,.5)}
// Round cast net drying over poles, floats along its hem.
export function net(b,f,x,z,y,w=2.6,h=1.7,seed=1){
  for(const s of signs)rod(b,f(x+s*w/2,z),y,f(x+s*w/2,z-.05),y+h,.035,bamboo,30,.03,5)
  rod(b,f(x-w/2-.2,z),y+h,f(x+w/2+.2,z),y+h-.03,.03,bamboo,30,.025,5)
  const n=16,at=(i,k)=>[f(x+w*(i/n-.5),z+.05+.28*k*k+.05*Math.sin(i*1.9+seed)*k),y+h-(h-.2)*k*(.82+.16*Math.sin(i*.7+seed))]
  const c=[0x55756f,0x7a7f86,0x5a6a86][seed%3]
  // Cords instead of cloth, so that the lake shows through.
  for(let i=0;i<=n;i++)for(let k=0;k<3;k++){
    const A=at(i,k/3),B=at(Math.min(n,i+(k%2?1:0)),(k+1)/3),C=at(Math.max(0,i-(k%2?0:1)),(k+1)/3)
    b.beam(A[0],B[0],A[1],B[1],.011,c,50);b.beam(A[0],C[0],A[1],C[1],.011,c,50)
  }
  for(let i=0;i<n;i++){const A=at(i,1),B=at(i+1,1);b.beam(A[0],B[0],A[1],B[1],.022,c,50);if(i%2)b.blob(...A[0],A[1],.035,.035,.035,0xd9d4c4,50,5)}
}
export function netHeap(b,f,x,z,y=0,seed=1){for(let k=0;k<6;k++)b.blob(...f(x+.24*Math.cos(k*1.1),z+.2*Math.sin(k*1.1)),y+.07+.05*(k%3),.24,.1,.2,[0x55756f,0x6a8580,0x48645f][(k+seed)%3],63,7,k);for(let k=0;k<5;k++)b.blob(...f(x+.4*Math.cos(k*1.3),z+.36*Math.sin(k*1.3)),y+.06,.04,.04,.05,0xe0dac8,50,5)}
// Fish in a wide tin plate, the morning's catch.
export function catchOf(b,f,x,z,y=0){b.lathe(...f(x,z),[[.3,y+.02],[.38,y+.1],[.36,y+.1],[.28,y+.04],[0,y+.04]],0xaab0b2,56,12);for(let k=0;k<7;k++)b.blob(...f(x-.16+.055*k,z+.03*(k%2)),y+.08+.02*(k%2),.03,.03,.15,k%3?0x9aa39a:0x7f8c86,56,6,f.a+.2*(k%3-1))}

// ---- worship, small
const marigolds=[0xf0921c,0xe0641a,0xf0b82c]
export function garland(b,f,x,z,y,w,h=.35,n=16){
  const at=(t,k)=>[f(x+w*(t-.5),z+.03*Math.sin(t*40)),y-h*4*t*(1-t)+k]
  for(let i=0;i<n;i++)b.quad([at(i/n,-.05),at((i+1)/n,-.05),at((i+1)/n,.05),at(i/n,.05)],i%6===3?0xb3301f:marigolds[i%3],50)
}
export function offering(b,f,x,z,y,i=0){
  b.drum(...f(x,z),y,.1,.022,0x55713a,50,.13,7);b.blob(...f(x-.03,z),y+.035,.05,.026,.045,0xefe6d2,50,5);b.blob(...f(x+.045,z+.02),y+.035,.03,.022,.03,0xb3301f,50,5);b.blob(...f(x+.01,z-.05),y+.04,.034,.026,.034,marigolds[i%3],50,5)
  if(i%2===0){b.drum(...f(x+.17,z+.03),y,.03,.026,0xb36a49,50,.038,6);b.blob(...f(x+.17,z+.03),y+.05,.011,.026,.011,0xffc650,89,4)}
}
export function lampRow(b,f,x,z,y,w,n){for(let i=0;i<n;i++){const p=f(x+w*((i+.5)/n-.5),z);b.drum(...p,y,.028,.04,0xc99038,56,.05,6);b.blob(...p,y+.062,.012,.028,.012,0xffc650,89,4)}}
export function petals(b,x,z,y,r,n,seed=2){for(let i=0;i<n;i++){const a=hash(seed+i)*tau,d=r*Math.sqrt(hash(seed+i*1.7)),X=x+d*Math.cos(a),Z=z+d*Math.sin(a),s=.022+.02*hash(i+seed*2);b.quad([[[X-s,Z],y],[[X,Z+s],y+.008],[[X+s,Z],y],[[X,Z-s],y+.008]],i%5===0?0xb3301f:i%7===0?0xf1e8d6:marigolds[i%3],50)}}

// ---- a place in pieces: the main mesh and close work that comes with its own distance.
// groups: [[x,z], radius, how near in metres, function*(batch), plain version for afar]
export function layers(place,groups){
  place.sections=[place,...groups.map(([at,radius,near,make,plain])=>{
    const steps=(b,detail)=>detail?make(b):plain?plain(b):[][Symbol.iterator]()
    const draw=(b,detail=true)=>{for(const _ of steps(b,detail)??[]){}}
    draw.steps=steps
    return {name:place.name,at,radius,near,far:plain?420:0,decor:true,flood:place.flood,draw}
  })]
  return place
}
// Someone standing or sitting at f(u,v), looking along +v unless turned.
export const someone=(f,u,v,type,o={})=>{const [x,z]=f(u,v),{turn=0,...rest}=o;return {x,z,type,yaw:f.a+pi+turn,...rest}}
