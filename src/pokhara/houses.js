// The ordinary buildings of Pokhara: painted concrete villas with balconies and roof terraces,
// lakeside hotels, shop blocks of Chipledhunga, sheet roofs on the edge of town and the stone
// and mud houses of the hill villages. Old brick houses, schools and hospitals keep src/houses.js.
import * as base from '../houses.js'
import {plan,mix} from './houses-plan.js'
import {landmark} from '../landmarks/index.js'
import {faces} from '../houses-map.js'
import {shops} from '../shop-data.js'
import {front} from '../houses-front.js'
import {protectedFront} from '../streets-sight.js'
import {tops,deck} from '../houses-tops.js'
import {planter,dish} from '../houses-fittings.js'
import {glazing} from '../houses-glass.js'
import {ringPoints,tint,offsets} from '../batch.js'
import {fascia,poster} from './signs.js'
import {bays} from './shops.js'
import {strip} from './strip.js'
import {later,bougain,bed} from './plants.js'
import {inYard} from '../compounds.js'
import {solid} from '../streets-edge.js'
import {level,seatOf,plinth} from './level.js'
export const {oldTown}=base
const FLAG=[0x2f58a8,0xf3eddc,0xc23b35,0x3c945c,0xecb738]
const LINEN=[0xdcbf93,0xb8434a,0xe8e2d4,0x3f5b86,0xc77a8d,0x4f8a88,0xe0a04a]
const RAIL=0xd3d8da,WOOD=0xd2a67c

function roadside(index,p,q,L,s){
  const x=(p[0]+q[0])/2,z=(p[1]+q[1])/2,nx=s*(q[1]-p[1])/L,nz=s*(p[0]-q[0])/L
  const hit=index.nearest(x+nx*6,z+nz*6,l=>l.k>=1&&l.w>=4)
  if(!hit)return false
  const {lane:l,t}=hit,a=l.a[0]+l.dx*t-x,b=l.a[1]+l.dz*t-z,d=a*nx+b*nz
  if(d<l.w/2+.4||d>l.w/2+13||d*d<.49*(a*a+b*b))return false
  for(const u of [.15,.5,.85])if(index.inside(p[0]+(q[0]-p[0])*u+nx*.9,p[1]+(q[1]-p[1])*u+nz*.9,.6))return false
  return !protectedFront(index,x,z,L*.5)
}
// Room in front of a wall for a step, a veranda or a flower bed: no road, no neighbour.
function free(index,at,L,depth){
  for(const u of [.12,.5,.88]){
    const [x,z]=at(L*u,depth*.6)
    if(index.inside(x,z,depth*.42)||index.onRoad(x,z,depth*.5+.25,true)||index.raised(x,z)!=null||index.wet(x,z))return false
  }
  return true
}
// Gable or hip over the longest side, with eaves. Returns false where the footprint is no plain box.
function pitched(b,pts,p,lod,mask,over){
  let area=0
  const a=p.angle,c=Math.cos(a),s=Math.sin(a)
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9
  for(const [x,z] of pts){const u=x*c+z*s,v=z*c-x*s;x0=Math.min(x0,u);x1=Math.max(x1,u);z0=Math.min(z0,v);z1=Math.max(z1,v)}
  area=(x1-x0)*(z1-z0)
  if(p.area<area*.78)return false
  let W=x1-x0,D=z1-z0,turn=W<D
  const at=(u,v)=>{const U=(x0+x1)/2+(turn?v:u),V=(z0+z1)/2+(turn?u:v);return [U*c-V*s,U*s+V*c]}
  if(turn)[W,D]=[D,W]
  const l=W/2,d=D/2,k=p.roof===35?.52:.36,e=p.h,y=e+d*k,drop=e-over*k,tex=p.roof===35?1.7:2
  const id=p.roof,col=p.roofColor,run=Math.hypot(d+over,(d+over)*k)/tex
  for(const sgn of [-1,1]){
    b.wall(at(-l-over*.8,sgn*(d+over)),at(l+over*.8,sgn*(d+over)),drop,y,col,id+mask,(W+over*1.6)/tex,run,at(-l-over*.8,0),at(l+over*.8,0))
    if(lod){
      b.wall(at(-l-over*.8,sgn*(d+over)),at(l+over*.8,sgn*(d+over)),drop-.09,drop,id===35?0x7d6a58:tint(col,.75),40)
      // Under the eaves: rafters read as a dark soffit.
      b.quad([[at(-l-over*.8,sgn*(d+over)),drop-.05],[at(l+over*.8,sgn*(d+over)),drop-.05],[at(l+over*.8,sgn*d),e-.02],[at(-l-over*.8,sgn*d),e-.02]],0xb08e6e,30,W/2,.5)
    }
    // The triangle of the end wall.
    const wall=p.gable??p.paint,A=at(sgn*l,-d),B=at(sgn*l,d),T=at(sgn*l,0)
    b.vert(A,e,wall,(p.gableId??50)+mask,0,d*k/2.5);b.vert(B,e,wall,(p.gableId??50)+mask,D/2.5,d*k/2.5);b.vert(T,y,wall,(p.gableId??50)+mask,D/5,0)
    if(lod===2)for(const v of [-1,1])b.beam(at(sgn*(l+over*.78),v*(d+over)),at(sgn*(l+over*.78),0),drop,y,.1,id===35?0xc09a74:tint(col,.8),id===35?30:40)
  }
  if(lod)b.beam(at(-l-over*.8,0),at(l+over*.8,0),y+.07,y+.07,id===35?.26:.16,id===35?0x8d8f8e:tint(col,1.05),id===35?33:40)
  return at
}

// ---- hill villages -------------------------------------------------------------------------
function cottage(b,pts,p,lod,mask,index){
  const {h,s,seed}=p,k=seed%10,stone=k<4,mud=k<8
  // Dry stone below; red mud and a white or ochre wash above it.
  const low=stone?0xd9cfc0:[0xc78a6a,0xbd7d5e,0xd3a27c][seed%3],high=stone&&k<2?0xd9cfc0:[0xf6ead2,0xf4e3c0,0xffffff,0xe9c07c,0xf1d9b4][(seed>>>4)%5]
  const lowId=stone?53:50,highId=stone&&k<2?53:50
  p.gable=high;p.gableId=highId
  const split=p.floors?p.ground:Math.min(1.05,h*.4)
  for(let i=0;i<pts.length;i++){
    const P=pts[i],Q=pts[(i+1)%pts.length],L=Math.hypot(Q[0]-P[0],Q[1]-P[1])
    if(L<.05)continue
    const flags=faces[p.start+1+i],dx=(Q[0]-P[0])/L,dz=(Q[1]-P[1])/L
    const at=(u,d=0)=>[P[0]+dx*u+s*dz*d,P[1]+dz*u-s*dx*d]
    b.wall(P,Q,0,split,low,lowId+mask,L/2,split/2);b.wall(P,Q,split,h,high,highId+mask,L/2.6,(h-split)/2.6)
    if(!lod||flags&1||L<2.4)continue
    if(lod===2){
      b.wall(at(0,.03),at(L,.03),0,.34,stone?0xa9a197:0x7a4632,stone?53:50,L/2,.17)
      if(p.floors)b.wall(at(0,.045),at(L,.045),split-.09,split+.07,WOOD,30,L/2,.1)
    }
    const main=!!(flags&32),n=Math.max(1,Math.round(L/2.5)),bay=L/n
    const hole=(u,w,y,t,door)=>{
      b.wall(at(u-w/2-.09,.035),at(u+w/2+.09,.035),y-.09,t+.11,[0xc79a72,0x79aeb8,0x8dbb8c,0xc97f68][seed%4],30,1,1)
      b.wall(at(u-w/2,.05),at(u+w/2,.05),y,t,door?0xe0b088:0xb99c80,door?30:29,door?2:1,door?1:1)
      if(lod===2)b.box(...at(u,.07),w+.42,.2,t+.1,.08,0xcfae90,Math.atan2(dz,dx),30,30)
    }
    for(let j=0;j<n;j++){
      const u=(j+.5)*bay
      if(main&&j===seed%n)hole(u,.92,.12,1.95,true)
      else if(main||j%2===0)hole(u,.62,1.0,1.72)
      if(p.floors)hole(u,.68,split+.72,split+1.52)
    }
    // The veranda where the family sits: mud plinth, posts and a lower roof.
    if(main&&L>4.2&&index&&free(index,at,L,1.75)){
      const e=Math.min(split-.12,2.3),D=1.6,wide=L-.2
      b.box(...at(L/2,D/2-.05),wide,D-.1,-.35,.6,low,Math.atan2(dz,dx),stone?53:46,46)
      b.wall(at(-.15,D+.25),at(L+.15,D+.25),e-.42,e+.12,p.roofColor,p.roof,L/1.8,1,at(-.15,.02),at(L+.15,.02))
      if(lod===2){
        const m=Math.max(2,Math.round(L/2.2))
        for(let j=0;j<=m;j++)b.box(...at(.2+(L-.4)*j/m,D-.12),.13,.13,.25,e-.42,0xc9a07a,0,30,30)
        b.beam(at(0,D-.12),at(L,D-.12),e-.3,e-.3,.12,0xc9a07a,30)
        // Maize hung to dry, a basket, a bench: what stands on every hill porch in winter.
        if(seed%3===0)for(let j=0;j<7;j++)b.drum(...at(.7+j*.21,D-.22),e-.86-.05*(j%2),.075,.46,[0xe5a63a,0xd9932c,0xefbf5b][j%3],42,.05,5)
        if(seed%3===1)b.box(...at(L*.7,.42),1.5,.34,.25,.42,0x9a7350,Math.atan2(dz,dx),30,30)
        b.drum(...at(L*.18,.5),.25,.24,.42,0xc9a062,29,.3,7)
      }
    }
    if(lod===2&&main&&index&&free(index,at,L,3.2))b.flat([at(-.2,.1),at(L+.2,.1),at(L+.2,3.1),at(-.2,3.1)],.02,0xd8b596,46)
  }
  if(!pitched(b,pts,p,lod,mask,.55)){
    b.flat(pts,h,p.roofColor,57+mask,p.tris,2)
    if(lod)for(let i=0;i<pts.length;i++)b.wall(pts[i],pts[(i+1)%pts.length],h-.14,h+.02,tint(p.roofColor,.8),40)
  }
}

// ---- painted concrete ----------------------------------------------------------------------
// A face with its windows. `n` bays by `m` storeys, one texture cell each.
function plain(b,P,Q,L,p,lod,mask,r,blank){
  const {h,ground,floors,cap,s}=p,top=lod?h:h+cap,n=Math.max(1,Math.round(L/3.1)),raw=r%9===0&&p.style2==='block'
  if(p.strip&&(blank||L<1.9)){ // whatever does not face the street is left as the mason left it
    b.wall(P,Q,0,top,p.wall===49?p.paint:[0xc4c6c6,0xb4b7b9,0xcdc8bd,0xbcbfc0][p.seed%4],49+mask,L/2.7,top/2.7)
    if(lod&&L>5)for(let j=1;j<=floors;j++)if((r>>>j)%3){const u=L*(.2+.6*((r>>>j+3)%7)/6),y=ground+(j-1)*(h-ground)/floors+1,A=t=>[P[0]+(Q[0]-P[0])*t/L+s*(Q[1]-P[1])/L*.02,P[1]+(Q[1]-P[1])*t/L-s*(Q[0]-P[0])/L*.02];b.wall(A(u-.62),A(u+.62),y-.07,y+1.17,0xe6e4dc,50);b.wall(A(u-.55).map((q,i)=>q+[s*(Q[1]-P[1]),-s*(Q[0]-P[0])][i]/L*.015),A(u+.55).map((q,i)=>q+[s*(Q[1]-P[1]),-s*(Q[0]-P[0])][i]/L*.015),y,y+1.1,0x2c363c,64)}
    return
  }
  const col=raw?0xc7c3bb:p.paint
  if(blank||L<1.9){
    // Only the street side gets paint: party walls and backs stay bare grey cement on two of three.
    const bare=raw||p.style2!=='hotel'&&p.style2!=='simple'&&p.seed%3>0||p.zone==='lake'&&p.seed%2
    b.wall(P,Q,0,top,bare?[0xc4c3be,0xb7b9b8,0xcdc8bd][p.seed%5%3]:col,(bare?49:50)+mask,L/2.7,top/2.7)
  }
  else if(floors){
    b.quad([[P,0],[Q,0],[Q,ground],[P,ground]],col,p.style+mask,n,1,r%4,floors)
    b.quad([[P,ground],[Q,ground],[Q,top],[P,top]],col,p.style+mask,n,floors+(top-h)/((h-ground)/floors),r%4,-(top-h)/((h-ground)/floors))
  }else b.quad([[P,0],[Q,0],[Q,top],[P,top]],col,p.style+mask,n,top/h,r%4,1-top/h)
  if(!lod)return
  const dx=(Q[0]-P[0])/L,dz=(Q[1]-P[1])/L,at=(u,d)=>[P[0]+dx*u+s*dz*d,P[1]+dz*u-s*dx*d]
  if(L>2.2&&!raw)b.wall(at(0,.022),at(L,.022),0,.55,p.deep,50,L/3,.2)
  if(lod<2||L<2.2)return
  for(let j=0;j<=floors;j++){
    const y=j<floors?ground+j*(h-ground)/floors:h
    b.wall(at(0,.05),at(L,.05),y-.13,y+.05,p.trim,50,L/3,.06)
    b.flat([at(0,0),at(L,0),at(L,.05),at(0,.05)],y+.05,p.trim,48)
  }
  // Rain pipe down one corner.
  if(r%3)b.drum(...at(r&1?L-.2:.2,.09),0,.05,h,r%2?0xdfe0dc:0x7a8386,40,.05,5)
}
function railing(b,at,u,v,d,y,kind,p,lod,ends=true){
  const run=(A,B,L)=>{
    if(kind===0){ // brushed steel tubes
      if(lod<2){b.wall(A,B,y+.12,y+.98,0xb9c2c6,115,1,1);return}
      for(const [t,w] of [[.18,.035],[.42,.03],[.66,.03],[.94,.055]])b.wall(A,B,y+t,y+t+w,RAIL,56,L,.05)
    }else if(kind===1){ // glass
      glazing(b,A,B,y+.1,y+.93,[0xa9d9d6,0xb9d7e6,0xcfe6d8][p.seed%3],Math.max(1,Math.round(L/1.2)),1,p.seed%9)
      b.wall(A,B,y+.94,y+1,RAIL,56,L,.05)
    }else if(kind===2){ // cast balusters
      if(lod<2){b.wall(A,B,y+.02,y+.95,p.trim,50,L/3,.3);return}
      b.wall(A,B,y,y+.16,p.trim,50,L/3,.05);b.wall(A,B,y+.8,y+.96,p.trim,50,L/3,.05)
      const n=Math.min(40,Math.ceil(L/.27))
      for(let i=0;i<n;i++){
        const a=(i+.28)/n,c=(i+.72)/n,m=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]
        b.wall(m(a),m(c),y+.16,y+.8,i%6?p.trim:p.deep,50,.1,.2)
      }
    }else{ // plastered parapet with a coloured band
      b.wall(A,B,y,y+.88,p.paint,50,L/3,.3)
      if(lod===2){b.wall(A,B,y+.3,y+.58,p.deep,50,L/3,.1);b.wall(A,B,y+.84,y+.93,p.trim,50,L/3,.03)}
    }
  }
  run(at(u,d),at(v,d),v-u)
  if(ends){run(at(u,.02),at(u,d),d);run(at(v,.02),at(v,d),d)}
  if(lod===2&&kind<2){
    const n=Math.max(1,Math.round((v-u)/1.5))
    for(let i=0;i<=n;i++){const x=u+.03+(v-u-.06)*i/n;b.wall(at(x-.025,d+.006),at(x+.025,d+.006),y,y+.96,RAIL,56,.05,1)}
  }
}
// Little pent roof of clay tiles over windows and along the parapet, on nearly every villa.
function tiles(b,at,u,v,y,out,p,lod,rise=.42){
  const col=p.strip?[0x8a4a38,0x6d5244,0x7fb2cc,0x8d4236][p.seed%4]:p.seed%3===0?0xb9573f:p.seed%3===1?0xc96c4b:0xa34b3d
  b.wall(at(u-.12,out),at(v+.12,out),y,y+rise,col,p.strip?57:58,(v-u)/2,.35,at(u,.02),at(v,.02))
  if(lod<2)return
  b.quad([[at(u-.12,out),y],[at(v+.12,out),y],[at(v,.02),y],[at(u,.02),y]],0xe8dcc8,50,1,.2)
  b.wall(at(u-.12,out+.01),at(v+.12,out+.01),y-.07,y+.03,p.trim,50,1,.05)
  for(const [a,c] of [[u-.12,u],[v+.12,v]]){b.vert(at(a,out),y,p.paint,50,0,1);b.vert(at(c,.02),y,p.paint,50,1,1);b.vert(at(c,.02),y+rise,p.paint,50,1,0)}
}
// A varnished or painted panel door with a handle, in a painted frame.
function leaf(b,at,u,v,d,y,t,p,lod){
  const c=[0xe0a878,0xc98f66,0xf0e9dc,0x9fc4c0,0xd9b48e][p.seed%5],n=v-u>1?2:1,w=(v-u)/n
  b.wall(at(u,d),at(v,d),y,t,c,30,n,1)
  if(lod<2)return
  b.wall(at(u-.09,d+.014),at(u,d+.014),y,t+.09,p.trim,50,.1,1);b.wall(at(v,d+.014),at(v+.09,d+.014),y,t+.09,p.trim,50,.1,1);b.wall(at(u-.09,d+.014),at(v+.09,d+.014),t,t+.09,p.trim,50,1,.1)
  for(let k=0;k<n;k++){
    const x=u+k*w,m=y+(t-y)*.5
    for(const [a,e] of [[y+.16,m-.1],[m+.12,t-.14]])b.wall(at(x+w*.17,d+.022),at(x+w*.83,d+.022),a,e,tint(c,.72),30,1,.5)
    b.wall(at(x+(k?.06:w-.12),d+.045),at(x+(k?.12:w-.06),d+.045),m-.07,m+.09,0xd9c27a,56,.1,.1)
  }
}
function upper(b,at,P,Q,L,p,lod,mask,r,index){
  const {ground:g,floors,h,seed,style2}=p
  if(!floors)return
  const fh=(h-g)/floors,n=Math.max(1,Math.round(L/(style2==='block'?2.9:3.2))),bay=L/n,angle=Math.atan2(Q[1]-P[1],Q[0]-P[0])
  const wall=(u,v,a,c,d,col,id=50,x=(v-u)/3,y=(c-a)/3)=>b.wall(at(u,d),at(v,d),a,c,col,id+mask,x,y)
  const cells=(u,v,a,c,m,d,col,count)=>b.quad([[at(u,d),a],[at(v,d),a],[at(v,d),c],[at(u,d),c]],col,p.style+mask,count,m,r%4,0)
  if(!lod){cells(0,L,g,h+p.cap,floors*(h+p.cap-g)/(h-g),0,p.paint,n);return}
  const hotel=style2==='hotel',form=hotel?r%3:style2==='block'?[3,0,4,0][r%4]:p.zone==='lake'?[0,1,0,4][r%4]:r%4
  const rail0=hotel?[1,3,0,1][r>>>3&3]:p.zone==='lake'||p.zone==='market'?[3,0,3,2,3][(r>>>3)%5]:[0,2,3,0,1][(r>>>3)%5]
  // Balusters and turned columns by the dozen cost too much on the longest hotels.
  const long=L>15,rail=long&&(rail0===2||rail0===0)?3:rail0
  const depth=hotel?1.25:.95+(seed%4)*.1
  const deck=(u,v,d,y)=>{
    b.quad([[at(u,0),y-.14],[at(v,0),y-.14],[at(v,d),y-.14],[at(u,d),y-.14]],tint(p.trim,.8),50,(v-u)/3,d/3)
    b.flat([at(u,0),at(v,0),at(v,d),at(u,d)],y+.03,0xd8cdbd,48)
    b.wall(at(u,d),at(v,d),y-.14,y+.03,p.trim,50,(v-u)/3,.06)
    for(const x of [u,v])b.wall(at(x,0),at(x,d),y-.14,y+.03,p.trim,50,d/3,.06)
  }
  const doors=(u,v,y)=>{ // a wide glazed door and a window in every bay behind the balcony
    const m=Math.max(1,Math.round((v-u)/bay))
    for(let i=0;i<m;i++){
      const w=(v-u)/m,x=u+i*w
      if(hotel)glazing(b,at(x+w*.16,.03),at(x+w*.72,.03),y+.05,y+2.28,0xc9d8dc,3,1,r%7+i)
      else{
        leaf(b,at,x+w*.13,x+w*.13+Math.min(.86,w*.29),.035,y+.04,y+2.12,p,lod)
      }
    }
  }
  const column=(u,d,a,c)=>lod===2&&seed%2&&!long?b.drum(...at(u,d),a,.14,c-a,p.trim,50,.12,8):b.box(...at(u,d),.24,.24,a,c-a,p.trim,angle,50,50)
  const pots=(u,v,d,y)=>{
    if(lod<2||long&&y>g+fh)return
    for(let i=0,m=Math.min(4,Math.floor((v-u)/1.1));i<m;i++)if((r>>>i+5)&1)planter(b,at,u+.5+i*(v-u-1)/Math.max(1,m-1),d-.2,y+.03,seed+i)
  }
  const washing=(u,v,d,y)=>{
    if(lod<2||hotel)return
    for(let i=0,x=u+.3;x<v-.7&&i<6;i++,x+=.62){
      const l=.5+((r>>>i)&3)*.13,c=LINEN[(seed+i)%7]
      b.quad([[at(x,d+.04),y+1-l],[at(x+.52,d+.07),y+1.03-l],[at(x+.52,d+.03),y+1.01],[at(x,d+.03),y+1.01]],c,115)
    }
  }
  if(form===0||form===1&&n<2){ // balconies the whole width, posts to the roof
    cells(0,L,g,h,floors,0,p.paint,n)
    for(let j=0;j<floors;j++){
      const y=g+j*fh;deck(.02,L-.02,depth,y);railing(b,at,.02,L-.02,depth-.03,y,rail,p,lod);doors(0,L,y);pots(0,L,depth,y)
      if((r>>>8)%floors===j&&r%3===0)washing(.3,L-.3,depth,y)
    }
    if(lod===2||L>7)for(let i=0;i<=n;i++)column(Math.min(L-.16,Math.max(.16,i*bay)),depth-.16,g-(p.open?g:0),h)
    deck(-.05,L+.05,depth+.12,h)
  }else if(form===1){ // a projecting coloured bay beside balconies
    const cut=bay*Math.max(1,Math.round(n*.42)),left=r&4,u=left?0:L-cut,v=left?cut:L,o=.62,c=Math.max(1,Math.round(cut/bay))
    const [a,e]=left?[cut,L]:[0,L-cut]
    cells(a,e,g,h,floors,0,p.paint,Math.max(1,n-c))
    cells(u,v,g,h,floors,o,p.deep,c)
    for(const x of [u,v])b.wall(at(x,0),at(x,o),g,h+p.cap,p.deep,50,.2,2)
    b.wall(at(u,o),at(v,o),h,h+p.cap,p.deep,50,1,.2)
    b.quad([[at(u,0),g],[at(v,0),g],[at(v,o),g],[at(u,o),g]],tint(p.trim,.8),50)
    b.flat([at(u,0),at(v,0),at(v,o),at(u,o)],h+p.cap,p.trim,48)
    for(let j=0;j<floors;j++){
      const y=g+j*fh;deck(a,e,depth,y);railing(b,at,a,e,depth-.03,y,rail,p,lod);doors(a,e,y);pots(a,e,depth,y)
      if(lod===2)for(let k=0;k<c;k++){const x=u+(k+.5)*cut/c,w=cut/c*.33;b.wall(at(x-w,o+.12),at(x+w,o+.12),y+fh*.22,y+fh*.27,p.trim,50);tiles(b,(q,t=0)=>at(q,o+t),x-w,x+w,y+fh*.86,.42,p,lod,.24)}
    }
    if(lod===2)column(left?L-.16:.16,depth-.16,g,h)
    deck(a,e,depth+.12,h)
  }else if(form===2&&hotel){ // curtain wall in the middle, balconies on both sides
    const u=L*.36,v=L*.64
    cells(0,L,g,h,floors,0,p.paint,n)
    glazing(b,at(u,.32),at(v,.32),g,h+.5,0xa8cfd8,Math.max(2,Math.round((v-u)/1.2)),floors,r%5,mask)
    for(const x of [u,v])b.wall(at(x,0),at(x,.32),g,h+.5,p.deep,50,.1,2)
    b.flat([at(u,0),at(v,0),at(v,.34),at(u,.34)],h+.5,p.trim,48)
    for(let j=0;j<floors;j++){
      const y=g+j*fh
      for(const [a,e] of [[.05,u-.05],[v+.05,L-.05]]){deck(a,e,depth,y);railing(b,at,a,e,depth-.03,y,rail,p,lod);if(lod===2)doors(a,e,y);pots(a,e,depth,y)}
    }
  }else if(form===3){ // ribbon windows between coloured bands, with sunshades
    cells(0,L,g,h,floors,0,p.paint,n)
    for(let j=0;j<floors;j++){
      const y=g+j*fh
      wall(0,L,y-.16,y+.42,.1,j%2?p.deep:p.trim)
      if(lod===2){b.flat([at(0,0),at(L,0),at(L,.1),at(0,.1)],y+.42,p.trim,48);b.box(...at(L/2,.3),L*.96,.56,y+fh*.88,.08,p.trim,angle,50,48)}
    }
    if(lod===2)for(let i=0;i<=n;i++)wall(Math.max(0,i*bay-.13),Math.min(L,i*bay+.13),g,h,.12,p.trim)
  }else{ // tiled canopy over each storey, small balcony in one bay
    cells(0,L,g,h,floors,0,p.paint,n)
    const j0=n>1?r%n:0
    for(let j=0;j<floors;j++){
      const y=g+j*fh
      deck(j0*bay+.12,(j0+1)*bay-.12,depth,y);railing(b,at,j0*bay+.12,(j0+1)*bay-.12,depth-.03,y,rail,p,lod);doors(j0*bay,(j0+1)*bay,y);pots(j0*bay,(j0+1)*bay,depth,y)
      if(lod===2)for(let k=0;k<n;k++)if(k!==j0){
        const x=(k+.5)*bay,w=bay*.34
        tiles(b,at,x-w,x+w,y+fh*.85,.5,p,lod,.26)
        b.wall(at(x-w,.12),at(x+w,.12),y+fh*.2,y+fh*.26,p.trim,50)
      }
    }
  }
  if(style2==='villa'&&r%5<2)tiles(b,at,-.05,L+.05,h+.02,form===0||form===1?depth+.45:.75,p,lod,.62)
}
function porch(b,at,L,p,lod,mask,r,index,P,Q){
  // The ground floor of a house without a shop: door, windows, steps, flower bed, plants.
  const {ground:g,seed}=p,n=Math.max(1,Math.round(L/3.2)),bay=L/n,j0=seed%n
  b.quad([[P,0],[Q,0],[Q,g],[P,g]],p.paint,p.style+mask,n,1,r%4,p.floors)
  if(!lod)return
  const x=(j0+.5)*bay,w=Math.min(.62,bay*.28)
  b.wall(at(x-bay*.5,.018),at(x+bay*.5,.018),0,g,p.paint,50,1,1)
  b.wall(at(0,.024),at(x-w-.12,.024),0,.6,p.deep,50,L/3,.2);b.wall(at(x+w+.12,.024),at(L,.024),0,.6,p.deep,50,L/3,.2)
  b.wall(at(x-w-.13,.045),at(x+w+.13,.045),.02,2.42,p.trim,50,.4,1)
  b.wall(at(x-w,.065),at(x+w,.065),.16,2.25,0x40332b,30);leaf(b,at,x-w,x+w,.075,.16,2.25,p,lod)
  if(lod<2)return
  const a=Math.atan2(Q[1]-P[1],Q[0]-P[0])
  tiles(b,at,x-w-.3,x+w+.3,2.55,.8,p,lod,.3)
  for(let k=0;k<n;k++)if(k!==j0){
    const u=(k+.5)*bay,m=bay*.33
    tiles(b,at,u-m,u+m,g*.86,.45,p,lod,.22)
    for(let i=0;i<=6;i++)b.wall(at(u-m+i*m/3-.012,.05),at(u-m+i*m/3+.012,.05),g*.28,g*.82,0x3b4448)
  }
  if(!index||!free(index,at,L,1.5))return
  b.box(...at(x,.3),w*2+.7,.62,0,.16,0xcfc6b8,a,49,48)
  if(r%4&&L>4&&!inYard(...at(L/2,1.6),.4)&&free(index,at,L,2.9))garden(b,at,L,x,w,p,r,a)
  // Beds along the wall: green, magenta, yellow. Everybody in Pokhara gardens.
  for(const [u,v] of [[.15,x-w-.4],[x+w+.4,L-.15]])if(v-u>1.1)later(b,()=>bed(b,at,u,v,.1,.85,seed+Math.round(u)))
  if(r%5<3)if(Math.abs((r&1?.5:L-.5)-x)>w+1)later(b,()=>bougain(b,at,r&1?.5:L-.5,.1,Math.min(p.h*.72,3.4+r%3),1.5+r%4*.35,seed))
}
// A low painted wall round the strip of garden before the door.
function garden(b,at,L,x,w,p,r,a){
  const d=2.45,H=.95+r%3*.12,c=r%5===0?0xd8d0c2:p.paint,id=r%5===0?53:50,g=w+.18
  const run=(u,v,e,f)=>{ // from at(u,e) to at(v,f)
    const P=at(u,e),Q=at(v,f),l=Math.hypot(Q[0]-P[0],Q[1]-P[1]);if(l<.3)return
    const A=Math.atan2(Q[1]-P[1],Q[0]-P[0]),X=(P[0]+Q[0])/2,Z=(P[1]+Q[1])/2
    b.box(X,Z,l,.14,-.1,H+.1,c,A,id,48);b.box(X,Z,l+.04,.22,H,.07,p.trim,A,50,48)
    if(r%2)for(const y of [.22,.42])b.beam(P,Q,H+y,H+y,.035,0x3b4a50)
    for(let q=.25;q<l;q+=.55){const t=q/l;solid([P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t],.22)}
  }
  run(.05,x-g,d,d);run(x+g,L-.05,d,d);run(.05,.05,.12,d);run(L-.05,L-.05,.12,d)
  for(const u of [x-g,x+g])b.box(...at(u,d),.26,.26,-.1,H+.42,p.deep,a,50,48)
  // The gate stands open against the wall.
  for(let k=0;k<6;k++)b.box(...at(x-g+.05,d-.14-k*.17),.03,.03,.1,H+.05,0x3b4a50)
  b.flat([at(x-g,.6),at(x+g,.6),at(x+g,d+.1),at(x-g,d+.1)],.05,0xcfc6b8,54,undefined,1.6)
  for(const [u,v] of [[.2,x-g-.15],[x+g+.15,L-.2]])if(v-u>.9){
    b.flat([at(u-.1,.1),at(v+.1,.1),at(v+.1,d-.1),at(u-.1,d-.1)],.028,0xf0ffe0,45,undefined,2.5)
    later(b,()=>bed(b,(q,e)=>at(q,d-.1-e),u,v,0,.55,p.seed+Math.round(u*7)))
    if(r%3)later(b,()=>bougain(b,(q,e)=>at(q,d+e),(u+v)/2,H-.45,H+.75,Math.min(1.7,(v-u)*.5),p.seed+Math.round(v),true))
  }
}
function shopfront(b,at,P,Q,L,p,lod,mask,r,mapped,flags){
  const n=Math.max(1,Math.round(L/3.03)),g=p.ground,modern=p.strip&&lod?bays(b,at,Math.atan2(Q[1]-P[1],Q[0]-P[0])):null
  const low={...p,h:g,floors:0,cap:0,kind:0,family:0,avenue:false,deck:true,old:false,rana:false,bay:modern}
  front(b,low,P,Q,L,n,p.style,flags|4,r,lod,false,mapped?.length?mapped.filter(t=>!t.high):mapped,mask,lod?1:0)
  if(!lod)return
  if(p.strip){ // paved from the step to the pavement, or as far as the asphalt is away
    const q=strip(...at(L/2)),d=Math.min(3.4,q.d-(q.s<430?5.3:7.3));if(d>.5)b.flat([at(-.2,.02),at(L+.2,.02),at(L+.2,d),at(-.2,d)],.05,0xb9b4a8,60)
  }
  const count=Math.max(1,Math.round(L/2.9)),w=L/count,s=p.s
  const own=j=>mapped?.some(t=>!t.high&&t.j===j)
  // Tourist boards at the lake, everyday trades in the market.
  for(let j=0;j<count;j++){
    if(mapped?.length&&own(j))continue
    const u=j*w+.08,v=u+w-.16,y=g-Math.min(g*.275,w*.245)-.12,k=p.zone==='lake'?(r+j*7)%24:p.zone==='market'?24+(r+j*3)%8:(r+j)%3?24+(r+j*5)%8:12
    if(!mapped?.length)fascia(b,at(s>0?v:u,.285),at(s>0?u:v,.285),y-.12,Math.min(.92,w*.25+.12),k)
    if(lod===2){
      if((r+j)%3!==0&&y>2.2){
        // Awning cloth, striped or plain, above head height.
        const c=[0xb5493c,0x2f7d6d,0x3e6ea5,0xd9a03a,0x7c4a7c,0x5e8f4d][(r+j)%6],d=1.05
        b.wall(at(u,d),at(v,d),y-.42,y-.05,c,57,w/2,.5,at(u,.05),at(v,.05))
        b.wall(at(u,d+.005),at(v,d+.005),y-.56,y-.42,tint(c,.85),115,w,1)
      }
      if(p.zone==='lake'&&!p.strip&&(r+j)%4===1)for(let i=0;i<5;i++){ // jackets and packs on the shutter posts
        const x=u+.18+i*.24,c=[0xc4452f,0x2f6fa8,0xe0a22c,0x3f8a5a,0x7b3f86][(i+r)%5]
        b.box(...at(x,.42),.21,.17,y-.98-.08*(i%2),.46,c,Math.atan2(Q[1]-P[1],Q[0]-P[0]),115,40)
      }
    }
  }
}
// Rooftop of a lakeside hotel or restaurant: a shade on posts, tables, lamps, the name in big letters.
function rooftop(b,pts,p,lod,mask,edge,r){
  const {h,seed,cap}=p
  if(edge&&(p.strip?r%6===0:r%3===0||p.style2==='hotel')&&edge.L>5){
    const {at,L}=edge,w=Math.min(7.6,L*.72),u=(L-w)/2,y=h+cap+.2,s=p.s
    if(r%4!==1){
      fascia(b,at(s>0?u+w:u,-.2),at(s>0?u:u+w,-.2),y,w*.25,p.style2==='hotel'?[9,10,16,19,1,22][r%6]:r%24)
      b.wall(at(u,-.24),at(u+w,-.24),y-.03,y+w*.25+.03,0x7e8486,56,w,1)
      for(const x of [u+.5,u+w-.5])b.box(...at(x,-.3),.09,.09,h,y-h+w*.2,0x5b6165,0)
    }
  }
  if(p.strip)return terrace(b,pts,p,lod,mask,r)
  if(lod){ // black water tanks on a brick stand, often two or three
    const [X,Z]=pts[(r>>>3)%pts.length],n=1+(r>>>5)%3,k=1.6/Math.max(1.6,Math.hypot(p.x-X,p.z-Z)),tx=X+(p.x-X)*k,tz=Z+(p.z-Z)*k,cc=Math.cos(p.angle),ss=Math.sin(p.angle)
    for(let i=0;i<n;i++){
      const u=tx+cc*1.35*i*Math.sign((p.x-tx)*cc+(p.z-tz)*ss||1),v=tz+ss*1.35*i*Math.sign((p.x-tx)*cc+(p.z-tz)*ss||1)
      b.box(u,v,1.1,1.1,h,.55,0xc9876c,p.angle,59,48);b.drum(u,v,h+.55,.55,1.15,i===2?0x2f6f9c:0x2b3034,42,.55,lod===2?12:7);if(lod===2){b.drum(u,v,h+1.7,.5,.16,0x2b3034,42,.2,12);b.drum(u,v,h+1.05,.575,.07,0x3a4145,42,.575,12)}
    }
  }
  if(p.area<90||(r>>>4)%5>2)return
  const c=Math.cos(p.angle),q=Math.sin(p.angle),R=Math.min(3.2,Math.sqrt(p.area)*.24)
  const pt=(u,v)=>[p.x+u*c-v*q,p.z+u*q+v*c]
  if(pts.length>6)return
  const thatch=p.zone==='lake'&&(r>>>7)%3===0,y=h+2.35,col=thatch?0xcaa566:[0xa34b3d,0x3f8f68,0x3f7fae,0xa34b3d][r%4],id=thatch?63:57
  for(const v of [-1,1])b.wall(pt(-R-.5,v*(R+.4)),pt(R+.5,v*(R+.4)),y-.35,y+R*.42,col,id+mask,R,R/2,pt(-R*.5,0),pt(R*.5,0))
  for(const u of [-1,1]){const A=pt(u*(R+.5),-R-.4),B=pt(u*(R+.5),R+.4),T=pt(u*R*.5,0);b.vert(A,y-.35,col,id+mask,0,R/2);b.vert(B,y-.35,col,id+mask,R,R/2);b.vert(T,y+R*.42,col,id+mask,R/2,0)}
  if(!lod)return
  for(const u of [-1,1])for(const v of [-1,1])b.box(...pt(u*R,v*R),.12,.12,h,2.1,0xb98f6a,0,30,30)
  if(lod===2)for(const u of [-.5,.5]){
    b.box(...pt(u*R,0),.8,.8,h+.7,.05,0x9a6b47,p.angle,30,30);b.box(...pt(u*R,0),.1,.1,h,.7,0x4a4038)
    for(const v of [-.9,.9])b.box(...pt(u*R,v),.4,.38,h,.45,0x3f6f74,p.angle,30,30)
    b.box(...pt(u*R,0),.16,.16,y-.4,.16,0xffe2a8,0,89,89)
  }
}
// Roofs of the street: a steel frame with a sheet roof, tanks in groups on a stand, sun heaters, pots, a stair head.
function terrace(b,pts,p,lod,mask,r){
  const {h,area}=p,c=Math.cos(p.angle),q=Math.sin(p.angle),R=Math.sqrt(area)*.5,pt=(u,v)=>[p.x+u*c-v*q,p.z+u*q+v*c]
  const fits=(u,v)=>{const [x,z]=pt(u,v);let hit=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [A,B]=pts[i],[C,D]=pts[j];if((B>z)!==(D>z)&&x<(C-A)*(z-B)/(D-B)+A)hit=!hit}return hit}
  const free=(u,v,w,d)=>[[-w,-d],[w,-d],[w,d],[-w,d]].every(([a,e])=>fits(u+a,v+e))
  const spots=[[0,-R*.45],[0,R*.45],[-R*.6,0],[R*.6,0],[0,0]],k=(r>>>4)%5
  // The stair head with the tanks on its roof, or the tanks on steel legs.
  const [su,sv]=spots.find(([u,v])=>free(u,v,1.6,1.5))??[0,0],n=p.tanks?4+(r>>>7)%3:1+(r>>>7)%2,col=p.tanks?0x35a068:0x26292d
  if(area>70){b.box(...pt(su,sv),p.tanks?3.4:3,2.8,h,2.4,p.seed%3?0xc4c3be:p.paint,p.angle,49+mask,48+mask)}
  if(lod)for(let i=0;i<n;i++){const g=p.tanks?1.12:.95,R=p.tanks?.54:.45,H=p.tanks?1.45:1.15,u=su-g+(i%3)*g,v=sv-.55+Math.floor(i/3)*1.1,y=h+(area>70?2.4:.9);b.drum(...pt(u,v),y,R,H,col,42,R,lod===2?10:6);if(lod===2)b.drum(...pt(u,v),y+H,R*.93,.18,col,42,.16,10)}
  else if(p.tanks)b.box(...pt(su,sv),3.2,2.1,h+2.4,1.5,col,p.angle,42+mask,42+mask)
  // Blue, green or rusty sheets over half the roof.
  if(k<3&&area>55){
    const sheet=[0x2f66b4,0x7fb2cc,0x8a5640,0x3f8f68][(r>>>9)%4],o=su||sv?[-su*.9,-sv*.9]:[R*.35,0],w=Math.min(4.2,R*.55),d=Math.min(3.6,R*.5)
    if(free(...o,w*.85,d*.85)){
      const y=h+2.5;b.quad([[pt(o[0]-w,o[1]-d),y],[pt(o[0]+w,o[1]-d),y],[pt(o[0]+w,o[1]+d),y+.7],[pt(o[0]-w,o[1]+d),y+.7]],sheet,57+mask,w*1.3,d*1.3)
      if(lod){for(const s of [-1,1])for(const t of [-1,1])b.box(...pt(o[0]+s*w*.92,o[1]+t*d*.92),.08,.08,h,2.45+(t>0?.65:0),0x3a3d40,p.angle)}
      if(lod===2)for(const s of [-.5,.5]){b.box(...pt(o[0]+s*w,o[1]),.8,.8,h+.7,.05,0x9a6b47,p.angle,30,30);b.box(...pt(o[0]+s*w,o[1]),.08,.08,h,.7,0x4a4038);for(const t of [-.8,.8])b.box(...pt(o[0]+s*w,o[1]+t),.36,.36,h,.45,0x7a4a35,p.angle,30,30)}
    }
  }
  if(lod&&k>1)for(let i=0;i<2+k%3;i++){const u=-R*.5+i*1.5,v=su||sv?0:-R*.5;if(!free(u,v,.7,.8))continue;const put=(s,t,y)=>[pt(u+s,v+t),h+y];b.quad([put(-.6,.7,.2),put(.6,.7,.2),put(.6,-.6,1.1),put(-.6,-.6,1.1)],0x2a343f,64);if(lod===2)b.beam(pt(u-.65,v-.7),pt(u+.65,v-.7),h+1.35,h+1.35,.32,0xcfd3d3,56)}
}
function parapet(b,pts,p,lod,mask){
  const {h,cap,s,seed}=p
  for(let i=0;i<pts.length;i++){
    const P=pts[i],Q=pts[(i+1)%pts.length],dx=Q[0]-P[0],dz=Q[1]-P[1],L=Math.hypot(dx,dz)
    if(L<.05)continue
    b.wall(P,Q,h,h+cap,p.paint,50+mask,L/3,.2)
    if(!lod)continue
    const ox=-.13*s*dz/L,oz=.13*s*dx/L,A=[P[0]+ox,P[1]+oz],B=[Q[0]+ox,Q[1]+oz]
    b.wall(A,B,h,h+cap,0xcfc8bc,50,L/3,.2)
    b.flat([[P[0]-ox*.3,P[1]-oz*.3],[Q[0]-ox*.3,Q[1]-oz*.3],B,A],h+cap+.02,p.trim,48)
    if(lod===2&&seed%3!==1&&L>1.2){
      b.wall(P,Q,h+cap+.42,h+cap+.47,RAIL,56,L,.05)
      for(let j=0,n=Math.max(1,Math.round(L/2));j<=n;j++){const t=.02+.96*j/n,x=P[0]+dx*t,z=P[1]+dz*t;b.wall([x,z],[x+.05*dx/L,z+.05*dz/L],h+cap,h+cap+.45,RAIL,56,.05,.4)}
    }
    // Pots and creepers on the terrace wall.
    if(lod===2&&L>3&&(seed>>i&3)===1){
      const at=(u,d)=>[P[0]+dx/L*u+s*dz/L*d,P[1]+dz/L*u-s*dx/L*d]
      for(let j=0;j<3;j++)planter(b,at,.6+j*.8,-.4,h+.02,seed+j)
      later(b,()=>bougain(b,at,L-.9,h+cap-.7,h+cap+.5,1.4,seed+i,true))
    }
  }
}
function flags(b,pts,p){
  // A line of prayer flags from the stair head to the parapet corner.
  const [x,z]=pts[p.seed%pts.length],y=p.h+p.cap+.3,Y=p.h+2.6,n=13
  const at=t=>[x+(p.x-x)*t*.86,z+(p.z-z)*t*.86],hh=t=>y+(Y-y)*t-1.1*t*(1-t)
  for(let i=0;i<n;i++){const a=(i+.08)/n,c=(i+.86)/n;b.quad([[at(a),hh(a)-.34],[at(c),hh(c)-.34],[at(c),hh(c)],[at(a),hh(a)]],FLAG[i%5],115)}
}
function shell(b,h0,pts,p,lod,mask,index){
  const near=b.retail&&index,tenants=shops.get(h0[6])
  p.tris=h0[1]
  if(p.style2==='cottage')return cottage(b,pts,p,lod,mask,index)
  let main=null
  for(let i=0;i<pts.length;i++){
    const P=pts[i],Q=pts[(i+1)%pts.length],L=Math.hypot(Q[0]-P[0],Q[1]-P[1])
    if(L<.02)continue
    const f=faces[p.start+1+i],r=mix(p.seed+i*497),blank=!!(f&1)||L<1.9||p.strip&&p.wall===49&&!(f&32)
    const dx=(Q[0]-P[0])/L,dz=(Q[1]-P[1])/L,s=p.s,at=(u,d=0)=>[P[0]+dx*u+s*dz*d,P[1]+dz*u-s*dx*d]
    const mapped=tenants?.filter(t=>t.i===i)
    const primary=!blank&&!!(f&32),trade=!blank&&L>2.58&&(!!(f&12)||(p.zone==='lake'||p.zone==='market')&&primary&&L>3)
    const shop=mapped?.length||trade&&p.style2!=='simple'||near&&L>=3&&(p.zone==='market'||p.zone==='lake')&&!blank&&L<44&&roadside(index,P,Q,L,s)
    if(primary&&(!main||L>main.L))main={at,L}
    if(shop){
      shopfront(b,at,P,Q,L,p,lod,mask,r,mapped,f)
      upper(b,at,P,Q,L,p,lod,mask,r,index)
    }else if(primary&&L>3){
      porch(b,at,L,p,lod,mask,r,index,P,Q)
      upper(b,at,P,Q,L,p,lod,mask,r,index)
    }else plain(b,P,Q,L,p,lod,mask,r,blank)
  }
  if(p.style2==='simple'){
    p.gable=p.paint
    if(pitched(b,pts,p,lod,mask,.5))return
    b.flat(pts,p.h,p.roofColor,57+mask,h0[1],2);return
  }
  parapet(b,pts,p,lod,mask)
  if(lod)deck(b,pts,h0[1],p.h,p.roofColor,48+mask,.5)
  else b.flat(pts,p.h+p.cap*.5,p.roofColor,48+mask,h0[1],3.6)
  const r=mix(p.seed+9),roofed=p.floors>1&&(p.zone==='lake'||p.zone==='market'&&r%2===0||r%5===0)
  if(roofed)rooftop(b,pts,p,lod,mask,main,r)
  if(!(roofed&&p.area>=90&&(r>>>4)%5<=2&&pts.length<=6))tops(b,pts,p,lod,mask)
  if(lod===2&&r%9===0&&p.floors)flags(b,pts,p)
}
function mine(b){
  if(b[3])return null
  const pts=ringPoints(b[0]),p=plan(b,pts)
  return p.style2&&p.style2!=='shed'?{pts,p}:null
}
// Every house on a slope stands level, on a plinth of stone.
function stand(batch,m,mask,lod,draw){
  const {pts,p}=m
  let main=null,best=0
  if(p.start!==undefined)for(let i=0;i<pts.length;i++)if(faces[p.start+1+i]&32){
    const P=pts[i],Q=pts[(i+1)%pts.length],L=Math.hypot(Q[0]-P[0],Q[1]-P[1]);if(L>best){best=L;main=[P,Q]}
  }
  const seat=seatOf(pts,main)
  if(seat===null)return draw()
  plinth(batch,pts,seat,mask,lod)
  // Beds, creepers and pots of the house wait for the tile's planting: they keep the level too.
  const from=batch.plants?.length??0
  level(batch,seat,draw)
  for(let k=from;k<(batch.plants?.length??0);k++){const plant=batch.plants[k];batch.plants[k]=()=>level(batch,seat,plant)}
}
export function farHouse(batch,b,sub,index){
  if(b[5]<0)return
  const m=!index?.opening(b)&&mine(b)
  m?stand(batch,m,sub*128,0,()=>shell(batch,b,m.pts,m.p,0,sub*128,null)):base.farHouse(batch,b,sub,index)
}
export function building(batch,b,detail,index){
  if(landmark(batch,b,detail))return
  const m=!index?.opening(b)&&mine(b)
  m?stand(batch,m,0,detail?2:1,()=>shell(batch,b,m.pts,m.p,detail?2:1,0,index)):base.building(batch,b,detail,index)
}
