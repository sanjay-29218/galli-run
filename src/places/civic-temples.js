// Carved and turned details of the smaller civic places. Bundled with the
// lazy civic art, so none of it weighs on the first picture.
import {statue} from '../statues.js'
import {lettering} from './lettering.js'
const pi=Math.PI,white=0xf8f6f0,ivory=0xf2eadc,shadow=0xb3ab9b,gold=0xe2b23f,bronze=0x906b41,black=0x2e2c2b,red=0xb5302b
const shade=(c,f)=>Math.min(255,(c>>16)*f)<<16|Math.min(255,(c>>8&255)*f)<<8|Math.min(255,(c&255)*f)
const box=(b,f,u,v,w,d,y,h,c,id=42,top=id,k=1)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,top,k)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
const sub=(a,b)=>a.map((v,i)=>v-b[i])

// A round limb along points [u, height, v] in frame f, thick as `radii` say.
export function tube(b,f,pts,radii,c,id=56,n=6){
  const P=pts.map(([u,y,v])=>{const [x,z]=f(u,v);return [x,y,z]})
  let side=null
  const rings=P.map((p,i)=>{
    const t=unit(sub(P[Math.min(P.length-1,i+1)],P[Math.max(0,i-1)]))
    side=unit(cross(t,side?cross(side,t):Math.abs(t[1])>.9?[1,0,0]:[0,1,0]))
    const up=cross(side,t)
    return Array.from({length:n+1},(_,k)=>{
      const a=2*pi*k/n,d=side.map((s,j)=>s*Math.cos(a)+up[j]*Math.sin(a))
      return [[p[0]+d[0]*radii[i],p[2]+d[2]*radii[i]],p[1]+d[1]*radii[i],d]
    })
  })
  for(let i=1;i<rings.length;i++)for(let k=0;k<n;k++)
    for(const [q,u,v] of [[rings[i-1][k],0,0],[rings[i-1][k+1],1,0],[rings[i][k+1],1,1],[rings[i][k+1],1,1],[rings[i][k],0,1],[rings[i-1][k],0,0]])
      b.vert(q[0],q[1],c,id,u,v,q[2])
}
// A dome swelling in petals. profile: [radius, height]; creases are darker.
export function lobed(b,[x,z],profile,lobes,depth,c,id=51,per=4,turn=0){
  const n=lobes*per,at=(k,[r,y])=>{
    const a=2*pi*(k+turn*per)/n,w=Math.abs(Math.sin(pi*(k%per)/per))**.7
    return {a,w,p:[x+r*(1-depth+depth*w)*Math.cos(a),y,z+r*(1-depth+depth*w)*Math.sin(a)]}
  }
  for(let j=1;j<profile.length;j++)for(let k=0;k<n;k++){
    const q=[at(k,profile[j-1]),at(k+1,profile[j-1]),at(k+1,profile[j]),at(k,profile[j])]
    const g=unit(cross(sub(q[3].p,q[0].p),sub(q[2].p,q[0].p))),s=g[0]*Math.cos(q[0].a)+g[2]*Math.sin(q[0].a)<0?-1:1
    for(const i of [0,1,2,2,3,0]){
      const {p,w,a}=q[i]
      b.vert([p[0],p[2]],p[1],shade(c,.62+.38*w),id,a*2,p[1]/2,[g[0]*s+.5*Math.cos(a),g[1]*s,g[2]*s+.5*Math.sin(a)])
    }
  }
}
// The small Kalmochan shrines: an octagon under a lotus-bud dome.
export function* lotusShrine(b,f,k,door,detail){
  const [x,z]=f(0,0),at=(r,a)=>[x+r*k*Math.cos(a),z+r*k*Math.sin(a)]
  const ring=(r,y,h,c,id=42,R=r)=>b.drum(x,z,y*k,r*k,h*k,c,id,R*k,8)
  for(let i=0;i<3;i++)ring(2.05-.23*i,.07+.17*i,.17,0x9b968b,53)
  ring(1.32,.58,2.3,white);ring(1.5,.58,.2,shadow)
  ring(1.36,2.78,.16,shadow,42,1.7);ring(1.7,2.94,.12,white)
  ring(1.45,3.06,.2,ivory,42,1.6);ring(1.62,3.26,.1,white);ring(1.2,3.36,.24,shadow)
  const bud=[[1.18,3.55],[1.42,3.75],[1.46,4.05],[1.3,4.35],[1.02,4.5]],mid=[[1.12,4.3],[1.2,4.55],[1,4.95],[.72,5.2]],top=[[.8,5.05],[.72,5.3],[.42,5.75],[.18,6.02]]
  const up=p=>p.map(([r,y])=>[r*k,y*k])
  if(!detail){b.lathe(x,z,up([bud[0],bud[2],mid[2],top[3]]),0xe6e2d8,51,10);b.drum(x,z,6*k,.16*k,.9*k,gold,56,0,6);return}
  lobed(b,[x,z],up(bud),16,.16,0xf1eee6,51,4)
  lobed(b,[x,z],up(mid),16,.15,0xe9e5dc,51,4,.5)
  lobed(b,[x,z],up(top),12,.14,0xe2ded4,51,4)
  b.lathe(x,z,up([[.2,5.98],[.26,6.06],[.12,6.16],[.22,6.3],[.1,6.42],[.16,6.54],[.06,6.68],[0,7.05]]),gold,56,12)
  yield
  for(let i=0;i<8;i++){
    const a=i*pi/4,c=at(1.34,a)
    b.drum(...c,.6*k,.13*k,2.1*k,white,42,.115*k,8)
    for(const y of [.6,1.6,2.55])b.drum(...c,y*k,.17*k,.12*k,ivory,42,.17*k,8)
    // Faces between the corner shafts: one door, two lattices, blind arches.
    const m=a+pi/8,r=1.32*Math.cos(pi/8),g=Object.assign((u,v)=>[x+(r*k+v)*Math.cos(m)-u*Math.sin(m),z+(r*k+v)*Math.sin(m)+u*Math.cos(m)],{a:m+pi/2})
    const open=i===door,w=.32*k
    const arch=t=>[g(w*Math.cos(pi*t),.05),(1.98+.42*Math.sin(pi*t)**.8+.04*Math.abs(Math.sin(5*pi*t)))*k]
    for(let j=0;j<10;j++){const [p,y]=arch(j/10),[q,h]=arch((j+1)/10);b.beam(p,q,y,h,.07*k,open?white:ivory,42)}
    for(const s of [-1,1])b.beam(g(s*w,.05),g(s*w,.06),.8*k,2*k,.07*k,ivory,42)
    if(open)b.wall(g(-w,.02),g(w,.02),.8*k,2.25*k,black,31)
    else if(i%4===(door+2)%4)b.wall(g(-.2*k,.02),g(.2*k,.02),1.2*k,1.75*k,0x59534b,29)
  }
  yield
}
// Winged guardian rearing at a cornice corner, v pointing outwards.
export function rearing(b,f,y,k,detail){
  const c=0x56483a,g=(u,v)=>f(u*k,v*k),P=l=>l.map(([u,h,v])=>[u,y+h*k,v]),R=l=>l.map(r=>r*k)
  tube(b,g,P([[0,.45,-.45],[0,.75,-.32],[0,1.12,-.08],[0,1.45,.12],[0,1.78,.2]]),R([.2,.34,.29,.33,.22]),c,56,detail?10:5)
  if(!detail)return
  b.blob(...g(0,.33),y+1.98*k,.25*k,.27*k,.29*k,c,56,10,f.a)
  b.blob(...g(0,.6),y+1.9*k,.15*k,.13*k,.2*k,c,56,8,f.a)
  // Flame mane, horns, tail.
  for(let i=0;i<9;i++){const a=(i-4)*.38;tube(b,g,P([[.2*Math.sin(a),2+.2*Math.cos(a),.2],[.42*Math.sin(a),2+.45*Math.cos(a),.02]]),R([.075,.01]),c,56,4)}
  tube(b,g,P([[0,.7,-.55],[0,.8,-.95],[0,1.25,-1.1],[0,1.7,-.9],[0,2,-1.05]]),R([.08,.07,.07,.11,.02]),c,56,6)
  for(const s of [-1,1]){
    tube(b,g,P([[s*.2,.75,-.35],[s*.28,.5,-.02],[s*.26,.22,-.22],[s*.26,.06,-.15],[s*.26,.05,.12]]),R([.24,.17,.1,.1,.07]),c,56,6)
    tube(b,g,P([[s*.24,1.5,.2],[s*.27,1.42,.55],[s*.24,1.6+.12*s,.82],[s*.22,1.5+.12*s,.98]]),R([.15,.1,.085,.1]),c,56,6)
    for(let i=0;i<4;i++)tube(b,g,P([[s*.27,1.38-.08*i,.02],[s*(.62+.05*i),1.85-.2*i,-.32],[s*(.8+.03*i),2.15-.34*i,-.62]]),R([.09,.11,.015]),shade(c,1.15),56,5)
  }
}
// Four gilt serpents curling out of the finial.
export function serpents(b,f,y,k,detail){
  if(!detail)return
  const c=0xe0b04c
  for(let j=0;j<4;j++){
    const a=f.a+j*pi/2+.24,[x,z]=f(0,0),g=Object.assign((u,v)=>[x-v*k*Math.sin(a)+u*k*Math.cos(a),z+v*k*Math.cos(a)+u*k*Math.sin(a)],{a})
    const P=[[0,1.3,.08],[0,1.02,.3],[0,.62,.42],[0,.2,.5],[0,-.08,.78],[0,.02,1.08],[0,.4,1.2],[0,.72,1.06],[0,.92,1.14]]
    tube(b,g,P.map(([u,h,v])=>[u,y+h*k,v]),[.04,.05,.055,.06,.065,.065,.06,.07,.03].map(r=>r*k),c,56,7)
    b.blob(...g(0,1.12),y+.86*k,.17*k,.2*k,.06*k,c,56,10,a)
    b.blob(...g(0,1.2),y+1*k,.06*k,.06*k,.11*k,c,56,8,a)
  }
}
export function dome(b,p,detail){
  // White lotus skirt between the great dome and its gilt pinnacle.
  if(!detail){b.lathe(...p(0,0),[[1.6,20.2],[.95,21.1],[.4,22.3]],ivory,51,10);return}
  lobed(b,p(0,0),[[1.45,20.1],[1.8,20.24],[1.55,20.58],[1.15,20.76]],16,.2,0xf4f0e6,51,4)
  lobed(b,p(0,0),[[1.2,20.64],[1.05,21.06],[.64,21.8],[.44,22.2]],12,.16,0xf0ece2,51,4,.5)
  b.drum(...p(0,0),22.2,.56,.12,gold,56,.5,16)
}
// Long brick lodging house (sattal) with a timber veranda. The first edge of
// `ring` faces the court.
export function gallery(b,ring,d,floors,roof=0xca8862,bays=2.47){
  const stone=0xa19a8b,[a,q]=ring,dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz),angle=Math.atan2(dz,dx)
  const f=(t,v)=>[a[0]+t*dx-v*dz/len,a[1]+t*dz+v*dx/len]
  const h=3.07*floors,r=h+1.49,n=Math.max(2,Math.round(len/bays))
  for(let i=0;i<ring.length;i++){
    const l=ring[i],m=ring[(i+1)%ring.length],w=Math.hypot(m[0]-l[0],m[1]-l[1])
    b.wall(l,m,.01,h,0xdba788,59,w/1.6,h/1.6)
    if(d&&i&&w>7)b.wall([l[0]+(m[1]-l[1])*.04/w,l[1]-(m[0]-l[0])*.04/w],[m[0]+(m[1]-l[1])*.04/w,m[1]-(m[0]-l[0])*.04/w],.55,h-.46,0xdcb296,0,Math.round(w/3),floors)
  }
  const back=ring.at(-1),end=ring.at(-2),ridge=(x,y)=>[(x[0]+y[0])/2,(x[1]+y[1])/2]
  const A=ridge(a,back),B=ridge(q,end)
  b.wall(f(0,1.22),f(1,1.22),h-.3,r,roof,57,len/2,2.5,A,B)
  b.wall(back,end,h,r,shade(roof,.86),57,len/2,2,A,B)
  for(const [l,m,t] of [[a,back,A],[q,end,B]])b.wall(l,m,h,r,0xb88d71,37,3,1,t,t)
  if(ring.length===5)b.flat(ring,h,0xbd8f78,57,[1,2,3,1,3,4,1,4,0],2)
  b.wall(f(0,.06),f(1,.06),.42,2.89,0x9a7360,31,n,1)
  b.beam(f(0,1.22),f(1,1.22),h-.26,h-.26,.2,0xddae89,30)
  if(!d)return
  for(let i=0;i<=n;i++){
    b.box(...f(i/n,.38),.22,.24,.12,2.92,0xb18b70,angle,27,30)
    b.beam(f(i/n,.07),f(i/n,1.17),h-1.41,h-.32,.132,0xa27b63,27)
    if(i===n)continue
    for(let j=1;j<floors;j++){
      b.box(...f((i+.5)/n,.06),1.31,.18,j*3.07+.57,1.55,0xbd906e,angle,29,30)
      b.box(...f((i+.5)/n,.17),1.69,.39,j*3.07+2.08,.14,0xad8969,angle,27,30)
    }
  }
  for(const y of [.44,3.16])b.beam(f(0,.21),f(1,.21),y,y,.46,y<1?stone:0xcba184,y<1?53:30)
}
// White plastered niche shrine on a brick plinth.
export function niche(b,f,k,detail){
  box(b,f,0,0,1,1,.04,.66,0xc4674f,59);box(b,f,0,0,1.1,1.1,.7,.09,0xe3ddd0,42)
  box(b,f,0,0,.8,.72,.79,.95*k,0xefece4)
  b.wall(f(-.22,.375),f(.22,.375),.9,.9+.6*k,0x4a3f3a,31)
  b.lathe(...f(0,0),[[.52,.79+.95*k],[.5,.86+.95*k],[.3,1.12+.95*k],[.1,1.3+.95*k],[0,1.55+.95*k]],0xe9e6dd,42,detail?12:4)
}

// Segmental board over a gate, black with raised white calligraphy.
function board(b,f,x,w,y,h,frame,word,size,lift){
  const n=w>2?18:10,at=(i,k=1)=>{const t=i/n;return [x+(t-.5)*w*k,y+h*k*(1-(2*t-1)**2)]}
  for(let i=0;i<n;i++){
    const [u,a]=at(i),[v,c]=at(i+1)
    for(const z of [.16,-.16])b.quad([[f(u,z),y],[f(v,z),y],[f(v,z),c],[f(u,z),a]],0x262a2b,42)
    const [U,A]=at(i,1.05),[V,C]=at(i+1,1.05)
    b.beam(f(U,.12),f(V,.12),A+.1,C+.1,.17,frame,42)
    b.quad([[f(U,-.2),A+.1],[f(V,-.2),C+.1],[f(V,.2),C+.1],[f(U,.2),A+.1]],frame,42)
  }
  box(b,f,x,0,w+.16,.5,y-.14,.15,frame)
  lettering(b,word,(t,k)=>[f(x+t,.185),y+lift+k],size,0xf5f3ea,42)
}
export function* jameGate(b,p,detail){
  const cream=0xf0dba6,trim=0xfaf4e2,leaf=0xcfc3a2
  const knob=(u,v,y,k=1)=>b.lathe(...p(u,v),[[.2,0],[.12,.1],[.24,.3],[.2,.46],[0,.62]].map(([r,h])=>[r*k,y+h*k]),0xe9d9ac,42,detail?14:6)
  for(const s of [-1,1]){
    box(b,p,s*2.08,0,.59,.8,.02,5.95,cream)
    box(b,p,s*2.08,0,.78,1,5.95,.2,trim);box(b,p,s*2.08,0,.7,.92,.02,.75,0xa8443a,59)
    knob(s*2.08,0,6.15)
  }
  box(b,p,0,0,3.6,.62,4.62,.42,cream)
  box(b,p,0,0,4.3,.86,5.02,.12,trim)
  if(!detail){b.wall(p(-1.8,.2),p(1.8,.2),5.14,6.4,0x262a2b,42);return}
  board(b,p,0,3.55,5.26,1.32,trim,'jame',.4,.36)
  for(const s of [-1,1]){
    board(b,p,s*3.04,1.24,3.86,.62,trim,s<0?'jameNe':'jameEn',s<0?.115:.082,.17)
    box(b,p,s*3.04,0,1.5,.46,3.58,.2,trim)
  }
  yield
  // Folded steel leaves with a pierced brass band and a half medallion.
  for(const s of [-1,1]){
    const g=Object.assign((u,v)=>p(s*(1.99-v),-.42-u),{a:p.a+pi/2})
    for(let i=0;i<12;i++)box(b,g,.06+i*.145,0,.1,.05,.12,4.4,leaf,56)
    for(const y of [.14,1.95,2.5,4.4])box(b,g,.86,0,1.76,.08,y,.09,shade(leaf,.8),56)
    for(let i=0;i<8;i++)b.blob(...g(.15+i*.21,0),2.27,.085,.13,.07,0xc99c3f,56,6,p.a)
    b.drum(...p(s*2.08,.44),4.05,.11,.4,0xffe9bd,89,.09,8)
  }
  yield
}
export function* jameMinaret(b,[x,z],detail){
  const cream=0xf2dfae,trim=0xfbf7ea,brass=0xe5b52f
  const oct=(r,y,h,c,R=r,id=42)=>b.drum(x,z,y,r,h,c,id,R,8)
  const face=(i,r)=>{const m=(i+.5)*pi/4,k=r*Math.cos(pi/8);return Object.assign((u,v)=>[x+(k+v)*Math.cos(m)-u*Math.sin(m),z+(k+v)*Math.sin(m)+u*Math.cos(m)],{a:m+pi/2})}
  const lancet=(f,y,w,h,c,id=42,v=.03)=>{b.wall(f(-w/2,v),f(w/2,v),y,y+h-w*.7,c,id);b.wall(f(-w/2,v),f(w/2,v),y+h-w*.7,y+h,c,id,1,1,f(0,v),f(0,v))}
  oct(1.42,.02,.9,0xa8443a,1.42,59);oct(1.3,.92,3.2,cream)
  // Three shafts, each above a flared white bracket and a parapet.
  for(const [y,r,h,s] of [[4.1,1.22,5.5,1.62],[10.2,1.1,4.2,1.5],[15,.86,2.5,1.3]]){
    oct(r,y,.45,trim,s);oct(s,y+.45,.12,trim);oct(s-.06,y+.57,.72,cream);oct(s+.04,y+1.29,.12,trim)
    oct(r,y+1.3,h-1.3,cream)
    if(!detail)continue
    oct(r+.06,y-.3,.13,trim)
    for(let i=0;i<8;i++){
      const f=face(i,s-.06),g=face(i,r)
      lancet(f,y+.66,.62,.56,trim);lancet(f,y+.7,.42,.44,0xb5402f,42,.05)
      lancet(g,y+1.75,.62,Math.min(2.7,h-2.05),trim)
      lancet(g,y+1.83,.44,Math.min(2.5,h-2.25),h<3?0x4b4a44:i%2?0x54605f:brass,h<3?42:i%2?64:28,.05)
      b.beam(face(i,r+.03)(-r*.383,0),face(i,r+.03)(-r*.383,.01),y+1.42,y+h-.05,.1,trim,42)
    }
    yield
  }
  oct(.92,17.5,.2,trim,1.12);oct(1.12,17.7,.12,trim)
  const cap=[[.98,17.8],[1.06,18.05],[.92,18.5],[.62,18.95],[.34,19.3],[.2,19.55]]
  if(detail)lobed(b,[x,z],cap,8,.12,0xf0c040,56,4);else b.lathe(x,z,cap,0xf0c040,56,8)
  b.lathe(x,z,[[.2,19.5],[.3,19.68],[.12,19.84],[.18,20],[.05,20.14],[.035,20.55]],brass,56,detail?14:6)
}

// Bhadrakali stands without a roof: iron rails hung with lamps and bells
// around a gilded throne, behind a yellow sun-rayed gate. v points out.
export function* openShrine(b,f,detail){
  const W=3.2,back=-6,iron=0x1c1a19,yellow=0xefb62c
  const bar=(u,v,w,d,y,h,c=iron)=>box(b,f,u,v,w,d,y,h,c,c===iron?42:56)
  for(const [u,v] of [[-W,0],[W,0],[-W,-3],[W,-3],[-W,back],[W,back],[0,back],[-2,0],[2,0]])bar(u,v,.15,.15,.23,3.25)
  for(const s of [-1,1])for(const y of [.95,1.55,2.15,3.35])bar(s*W,back/2,.08,-back,y,.08)
  for(const y of [.95,1.55,2.15,3.35])bar(0,back,2*W,.08,y,.08)
  for(const s of [-1,1])for(const y of [.95,2.15,3.35])bar(s*2.6,0,1.2,.08,y,.08)
  // Throne arch, seen from far off as well.
  const arch=(r,y,h,t)=>[f(r*Math.cos(pi*t),back+1),y+h*Math.sin(pi*t)]
  const n=detail?22:8
  for(const [r,h,w,c] of detail?[[1.32,1.5,.34,gold],[1.06,1.22,.2,0xc98a2c],[.84,.96,.12,gold]]:[[1.3,1.5,.4,gold]]){
    for(let i=0;i<n;i++){const [p,y]=arch(r,1.95,h,i/n),[q,k]=arch(r,1.95,h,(i+1)/n);b.beam(p,q,y,k,w,c,56)}
    for(const s of [-1,1])box(b,f,s*r,back+1,w,w,.6,1.3,c,56)
  }
  box(b,f,0,back+1,3.2,1.1,.23,.4,0x8f2f28,42)
  for(let i=0;i<n;i++){
    const at=(t,r)=>[f(r*Math.cos(pi*t),.02),3.55+r*.76*Math.sin(pi*t)]
    const [p,y]=at(i/n,2.02),[q,h]=at((i+1)/n,2.02),[P,Y]=at(i/n,1.4),[Q,H]=at((i+1)/n,1.4)
    b.quad([[P,Y],[Q,H],[q,h],[p,y]],i%2?0xf3ecdc:0xc93a30,42)
    b.beam(p,q,y+.08,h+.08,.15,yellow,56)
    if(!detail)continue
    b.beam(P,Q,Y+.05,H+.05,.1,yellow,56)
    const [l,k]=at((i+.5)/n,2.02),[m,j]=at((i+.5)/n,2.42)
    b.beam(l,m,k+.12,j+.12,.13,yellow,56)
  }
  for(const s of [-1,1]){
    bar(s*2.02,.02,.2,.2,.23,3.45,yellow)
    b.drum(...f(s*2.2,.12),.23,.05,5.7,gold,56,.045,7);b.drum(...f(s*2.2,.12),5.9,.12,.4,gold,56,0,8)
    for(const y of [4.35,5.05])b.quad([[f(s*2.2,.12),y],[f(s*3.15,.12),y+.28],[f(s*3.3,.12),y+.8],[f(s*2.2,.12),y+.55]],gold,32)
  }
  yield
  bar(0,.02,4.2,.16,3.42,.16,yellow)
  if(!detail)return
  yield
  // Checkered marble inside.
  for(let i=0;i<10;i++)for(let j=0;j<9;j++){
    const u=-3.1+i*.62,v=back+.1+j*.64
    b.flat([f(u,v),f(u+.62,v),f(u+.62,v+.64),f(u,v+.64)],.252,(i+j)%2?0x4a4a4c:0xe6e2d8,42)
  }
  // Goddess in red under a silver face, garlands and offerings at her feet.
  const g=(u,v)=>f(u,back+1+v)
  b.lathe(...g(0,-.1),[[.62,.63],[.66,.85],[.6,1.15],[.5,1.5],[.3,1.78],[.12,1.86]],0xb3202a,42,18)
  for(let i=0;i<13;i++){const t=pi*i/12;b.blob(...g(.62*Math.cos(t),-.28),1.05+.95*Math.sin(t),.1,.1,.06,i%2?0xc98a2c:gold,56,7,f.a)}
  b.blob(...g(0,.16),1.86,.17,.2,.14,0xc58f3c,56,14,f.a)
  b.lathe(...g(0,.08),[[.23,2],[.27,2.06],[.21,2.16],[.12,2.32],[.05,2.42],[0,2.55]],gold,56,14)
  for(const [n,r,h] of [[11,.3,.5],[15,.46,.85]])for(let i=0;i<n;i++){const t=(i/(n-1)-.5)*2;b.blob(...g(r*t,.42+.1*(1-t*t)),1.72-h*(1-t*t),.055,.055,.055,(i+n)%3?0xf09a1e:0xf3e6c8,42,6)}
  for(let i=0;i<9;i++)b.blob(...g(-1.2+.3*i,.75),.3,.11,.08,.11,[0xf09a1e,0xd22c26,0xf3e6c8][i%3],42,6)
  for(const s of [-1,1])for(let i=0;i<4;i++)b.blob(...g(s*1.32,.2),.95+.42*i,.13,.15,.1,0xb3302a,42,8,f.a)
  yield
  // Butter lamps in rows on the rails, a few of them lit.
  const lamp=(u,v,y,lit)=>{b.lathe(...f(u,v),[[.03,y],[.075,y+.06],[.06,y+.07]],0x8a6a3c,56,6);if(lit)b.drum(...f(u,v),y+.06,.022,.09,0xffc65e,89,0,4)}
  for(const s of [-1,1])for(const y of [1.03,1.63])for(let i=0;i<16;i++)lamp(s*W,back+.3+i*.36,y,(i*7+y*10|0)%4===0)
  for(let i=0;i<16;i++)lamp(-3+i*.4,back,1.63,i%4===1)
  for(const s of [-1,1])for(let i=0;i<9;i++)bar(s*(2.12+i*.125),0,.03,.03,.23,3.1)
  for(const s of [-1,1])for(let i=0;i<15;i++)bar(s*W,back+.35+i*.38,.03,.03,.23,3.1)
  yield
  // Pleated red valance and brass bells under the top rail.
  const valance=(p,q,m)=>{for(let i=0;i<m;i++){const at=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];b.wall(at(i/m),at((i+1)/m),i%2?2.98:2.92,3.36,i%2?0xc5312c:0x9d231f,42)}}
  for(const s of [-1,1]){valance(f(s*(W+.07),back),f(s*(W+.07),0),24);valance(f(s*2.05,.08),f(s*W,.08),6)}
  valance(f(-W,back-.07),f(W,back-.07),24);valance(f(-1.95,.12),f(1.95,.12),18)
  const bell=(u,v,y,k)=>{b.drum(...f(u,v),y+.3*k,.012,3.4-y-.3*k,iron,56,.012,4);b.lathe(...f(u,v),[[.2,0],[.21,.04],[.14,.12],[.11,.27],[0,.36]].map(([r,h])=>[r*k,y+h*k]),0xc79a4b,56,10)}
  for(let i=0;i<9;i++)bell(-1.7+i*.425,-.3,2.55+.12*Math.sin(i*2.3),.85+.3*(i%2))
  for(const s of [-1,1])for(let i=0;i<4;i++)bell(s*2.7,-1-i*1.3,2.45+.1*(i%2),1.15)
  lettering(b,'bhadrakali',(t,y)=>[f(t,.05),3.78+y],.36,0xe9b93a,56)
  // Yellow folding grille pushed to both sides.
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const u=s*(1.9-i*.1)
    bar(u,.02,.04,.05,.26,3.1,yellow)
    if(i<5)for(let j=0;j<6;j++)b.beam(f(u,.03),f(u-s*.1,.03),.35+j*.5,.85+j*.5,.03,yellow,56)
  }
  yield
}
// The gilt recumbent figure on its lotus slab before the gate.
export function recumbent(b,f,detail){
  box(b,f,0,0,2.5,.95,.23,.12,0x8d6a35,56);box(b,f,0,0,2.4,.86,.35,.16,0xd9a83c,56)
  const c=0xe6b545,y=.62
  b.blob(...f(-.9,0),y+.06,.15,.14,.12,c,56,detail?12:6,f.a)
  b.blob(...f(-.45,0),y,.36,.14,.21,c,56,detail?12:6,f.a);b.blob(...f(-.05,0),y-.01,.24,.12,.17,c,56,detail?10:5,f.a)
  if(!detail)return
  for(const s of [-1,1]){
    tube(b,f,[[.05,y,s*.1],[.5,y,s*.11],[.95,y-.02,s*.09],[1.05,y+.1,s*.1]],[.1,.085,.05,.04],c,56,7)
    tube(b,f,[[-.68,y+.02,s*.2],[-.35,y-.02,s*.29],[.05,y-.04,s*.28]],[.07,.055,.05],c,56,6)
    for(let i=0;i<6;i++)b.blob(...f(-1+.4*i,s*.44),.47,.1,.07,.05,0xc8912e,56,5,f.a)
  }
  for(let i=0;i<7;i++)b.blob(...f(-1+i*.33,.32*Math.sin(i*2.7)),.56,.06,.04,.06,i%2?0xf09a1e:0xd22c26,42,5)
}
// Hawker's mat: baskets of marigold and red powder below an umbrella.
export function flowerSeller(b,f,tint,detail){
  if(!detail)return
  b.flat([f(-.9,-.6),f(.9,-.6),f(.9,.6),f(-.9,.6)],.25,0x6f8f9a,42)
  for(let i=0;i<5;i++){
    const u=-.68+i*.34,v=i%2?.18:-.18
    b.lathe(...f(u,v),[[.15,.25],[.2,.42],[.17,.42]],0xa9793f,30,9)
    b.blob(...f(u,v),.44,.17,.1,.17,[0xf5a01c,0xd62c28,0xf7d23e,0xf5a01c,0xf0e9da][i],42,8)
  }
  b.drum(...f(0,-.75),.23,.03,2.2,0x8a8c8c,56,.03,6)
  for(let i=0;i<8;i++){
    const at=(k,r,y)=>[f(r*Math.cos(k*pi/4),-.75+r*Math.sin(k*pi/4)),y]
    b.quad([at(i,1.25,2.12),at(i+1,1.25,2.12),at(i+1,.02,2.55),at(i,.02,2.55)],i%2?0xf2eee4:tint,42)
  }
}
// Oval turning island: striped kerb, clipped balls, tiered fountain and flags.
export function* island(b,f,A,B,detail){
  const n=detail?40:16,at=(t,k=1)=>f(A*k*Math.cos(2*pi*t),B*k*Math.sin(2*pi*t)),at0=f(0,0)
  for(let i=0;i<n;i++){
    const p=at(i/n),q=at((i+1)/n)
    b.wall(p,q,.05,.3,i%2?0x2f3133:0xf3f1ea,42);b.flat([p,q,at((i+1)/n,.94),at(i/n,.94)],.3,i%2?0x2f3133:0xf3f1ea,42)
    b.flat([at0,at(i/n,.94),at((i+1)/n,.94)],.27,0xa5dc93,45,[0,1,2],2.5)
  }
  const bowl=(r,y)=>b.lathe(...at0,[[r*.2,y-.3],[r*.7,y-.12],[r,y+.05],[r,y+.12],[r*.9,y+.1]],0xe9e4d8,42,detail?22:8)
  b.lathe(...at0,[[1.5,.27],[1.5,.75],[1.35,.75],[1.35,.6]],0xded8ca,42,detail?26:8)
  b.drum(...at0,.6,1.36,.01,0x9ad4ea,44,1.36,detail?22:8)
  b.lathe(...at0,[[.3,.6],[.16,1.1],[.14,2.5],[.05,3]],0xe9e4d8,42,12);bowl(.95,1.45);bowl(.58,2.15);bowl(.3,2.7)
  yield
  if(!detail)return
  for(let i=0;i<12;i++){const a=i*pi/6,c=Math.cos(a),s=Math.sin(a);for(const [r,R,y,h] of [[.9,1.1,1.55,1.2],[1.1,1.18,1.2,.62],[.55,.7,2.25,1.95],[.7,.76,1.95,1.55]])b.beam(f(r*c,r*s),f(R*c,R*s),y,h,.03,0xcfe9f2,52)}
  yield
}
// Bands of pavers, joints and planters for a wide forecourt.
export function* forecourt(b,P,detail){
  if(!detail)return
  const rect=(x,z,w,d)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>P(x+i*w/2,z+j*d/2))
  const brick=0xd98f78
  // Slabs of two tones between brick bands, on a 12 m grid.
  for(let i=-6;i<6;i++)for(let j=0;j<2;j++)b.flat(rect(i*12+6,-20.3+j*13,11.2,12.2),.104,(i+j)%2?0xe9dfd2:0xcfc8bf,48,undefined,3)
  yield
  for(let i=-6;i<=6;i++)b.flat(rect(i*12,-13.8,.8,26),.108,brick,60,undefined,1.6)
  for(const z of [-26.4,-13.8,-1.2])b.flat(rect(0,z,144,.8),.11,brick,60,undefined,1.6)
  // Paved rose around the fountain, and the processional strip to the door.
  for(let i=0;i<48;i++){
    const at=(k,r)=>P(r*Math.cos(k*pi/24),-7+r*Math.sin(k*pi/24))
    b.flat([at(i,7),at(i+1,7),at(i+1,10.4),at(i,10.4)],.116,i%4<2?brick:0xf1ebdf,60,undefined,1.6)
    b.flat([at(i,10.4),at(i+1,10.4),at(i+1,11),at(i,11)],.118,0xf5f1e8,42)
  }
  b.flat(rect(0,-27.6,7,20),.115,0xcf7f69,60,undefined,1.6)
  for(const s of [-1,1])b.flat(rect(s*3.7,-27.6,.4,20),.118,0xf5f1e8,42)
  yield
  // Lane marks, clipped balls in tubs and low lamps along both edges.
  for(let i=-9;i<9;i++)if(Math.abs(i+.5)>1)b.flat(rect(i*7.4+3.7,-34,3,.14),.112,0xf3f1ea,42)
  for(const s of [-1,1])for(let i=0;i<9;i++){
    const u=s*(14+i*6.6)
    b.lathe(...P(u,-1.2),[[.42,.1],[.6,.62],[.52,.62],[.5,.55]],0xded6c6,42,12)
    b.blob(...P(u,-1.2),1.02,.6,.58,.6,0x4f7f3c,42,10)
    if(i%2){b.drum(...P(u+3.3*s,-1.2),.1,.07,3.4,0x3c4346,56,.05,6);b.blob(...P(u+3.3*s,-1.2),3.62,.22,.22,.22,0xfff0cc,89,10)}
    if(i===4)yield
  }
}
// End of the Singha Durbar pool: blue basin wall between curved white
// copings, with a red cascade that spills into the water.
export function* cascade(b,p,a,x,detail){
  const f=Object.assign((u,v)=>p(x-v,u),{a:a+pi/2}),blue=0x3f86c6,deep=0x2b69a8,H=1.45
  box(b,f,0,-.3,9.2,.5,0,H,white);box(b,f,0,-.3,9.5,.7,H,.13,white)
  b.wall(f(-4.2,-.03),f(4.2,-.03),.38,H-.12,deep,42)
  const n=detail?9:3
  for(const s of [-1,1]){
    // Side walls sweep down from the end wall to the kerb.
    const y=t=>.62+(H-.62)*(1-t)**2.2
    for(let i=0;i<n;i++){
      const t=i/n,q=(i+1)/n
      for(const k of [4.2,4.62])b.quad([[f(s*k,3.4*t),.3],[f(s*k,3.4*q),.3],[f(s*k,3.4*q),y(q)],[f(s*k,3.4*t),y(t)]],k<4.5?blue:white,42)
      b.beam(f(s*4.41,3.4*t),f(s*4.41,3.4*q),y(t)+.12,y(q)+.12,.56,white,42)
    }
    if(detail)b.lathe(...f(s*4.41,-.3),[[.3,H+.13],[.2,H+.3],[.46,H+.75],[.5,H+.86],[.4,H+.84]],0xe9e4d8,42,14)
    if(detail)b.blob(...f(s*4.41,-.3),H+.95,.42,.26,.42,0xd2404a,42,9)
  }
  if(!detail)return
  yield
  // Arched blue panels between white pilasters.
  for(let i=-2;i<=2;i++){
    if(!i)continue
    const c=i*1.62
    b.wall(f(c-.58,0),f(c+.58,0),.42,.95,blue,42)
    for(let j=0;j<10;j++){
      const at=(k,r)=>[f(c+r*Math.cos(pi*k/10),.02),.93+.62*r*Math.sin(pi*k/10)]
      const [l,y]=at(j,.58),[m,h]=at(j+1,.58);b.quad([[f(c,0),.93],[f(c,0),.93],[m,h],[l,y]],blue,42)
      b.beam(l,m,y+.05,h+.05,.09,white,42)
    }
    for(const s of [-1,1])box(b,f,c+s*.68,.02,.16,.1,.4,.95,white)
  }
  // Cascade: three red steps under a carved spout.
  for(let i=0;i<3;i++){
    const w=2.5-.5*i,y=.36+.3*i,v=.95-.3*i
    box(b,f,0,v/2,w,v,y,.3,0xb4473d,59);box(b,f,0,v/2,w+.08,v+.05,y+.27,.05,white)
    b.wall(f(-w*.4,v+.03),f(w*.4,v+.03),y-.02,y+.3,0xcfe8f2,52)
  }
  b.blob(...f(0,.12),1.42,.24,.22,.2,0xe9e4d8,42,12,f.a)
  b.lathe(...f(0,-.3),[[.75,H+.13],[.7,H+.3],[.3,H+.5],[.2,H+.8],[0,H+1]],white,42,12)
  for(let i=0;i<4;i++)b.beam(f(0,.3+.12*i),f(0,.42+.12*i),1.4-.05*i*i,1.4-.05*(i+1)**2,.09,0xd8eef5,52)
  yield
}
