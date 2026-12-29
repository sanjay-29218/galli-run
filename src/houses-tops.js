import {dish,planter} from './houses-fittings.js'
import {tint} from './batch.js'
import {style} from './houses-style.js'
import {faces} from './houses-map.js'

// What stands on a flat roof. One layout per house, made from its footprint and number alone:
// the detailed house, the plain one and the one in the distance draw the same things in the
// same places and colours, with fewer small parts the further away.
const flagColours=[0x3559a4,0xeee9d9,0xc84739,0x3e9663,0xf0bb36]
const cloth=[0xad3e41,0xebbb88,0x395680,0xe7dfcf,0x408d87,0x743751,0xe49a3b,0xd9d4c6]
const dark=(c,f)=>tint(c,f)

// The deck, darker along the foot of the parapet where water stands and moss grows.
export function deck(batch,pts,faces,h,color,id,wide){
  const m=pts.length,inner=[]
  let ok=m<=10
  for(let i=0;ok&&i<m;i++){
    const a=pts[(i+m-1)%m],p=pts[i],b=pts[(i+1)%m]
    const ux=p[0]-a[0],uz=p[1]-a[1],vx=b[0]-p[0],vz=b[1]-p[1],U=Math.hypot(ux,uz),V=Math.hypot(vx,vz)
    const sin=(ux*vz-uz*vx)/(U*V)
    if(V<wide*2.4||V>21||Math.abs(sin)<.45){ok=false;break}
    // Both edges move inwards by `wide`.
    inner.push([p[0]+wide*(vx/V-ux/U)/sin,p[1]+wide*(vz/V-uz/U)/sin])
  }
  const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s}
  if(ok){
    const A=area(pts)
    // Offsetting along the corner is inwards for one winding only.
    if(Math.abs(area(inner))>Math.abs(A))for(let i=0;i<m;i++)inner[i]=[2*pts[i][0]-inner[i][0],2*pts[i][1]-inner[i][1]]
    const turn=(p,a,b,c)=>(p[b][0]-p[a][0])*(p[c][1]-p[a][1])-(p[b][1]-p[a][1])*(p[c][0]-p[a][0])
    for(let k=0;ok&&k<faces.length;k+=3)ok=turn(pts,faces[k],faces[k+1],faces[k+2])*turn(inner,faces[k],faces[k+1],faces[k+2])>0
  }
  if(!ok)return batch.flat(pts,h,color,id,faces)
  const edge=dark(color,.56),at=(p,c)=>batch.vert(p,h,c,id,p[0]/3.6,p[1]/3.6)
  for(let i=0;i<m;i++){
    const j=(i+1)%m,p=pts[i],q=pts[j],a=inner[i],b=inner[j]
    at(p,edge);at(q,edge);at(b,color);at(p,edge);at(b,color);at(a,color)
  }
  batch.flat(inner,h,color,id,faces)
}

export function tops(batch,pts,plan,lod,mask){
  const {h,cap,area,seed,paint,trim,s,family,flank}=plan,m=pts.length
  if(area<20||h<5||m>16)return
  // The blocks packed for the first picture stay small: from the start square only roof lines show.
  const level=globalThis.galliLevel??2,packed=globalThis.__galliBake,fine=lod===2&&!packed,near=lod>(packed?1:0),rich=level>0
  const roll=k=>{const v=Math.imul(seed^Math.imul(k+1,0x5bd1e995),0x2c1b3c6d);return ((v^v>>>15)>>>0)%100}
  const inside=(x,z,room)=>{
    let hit=false,d=1e9
    for(let i=0,j=m-1;i<m;j=i++){
      const a=pts[j][0]-x,b=pts[j][1]-z,u=pts[i][0]-x,v=pts[i][1]-z,dx=u-a,dz=v-b
      if(b>0!==v>0&&a-b*dx/dz>0)hit=!hit
      const t=Math.max(0,Math.min(1,-(a*dx+b*dz)/(dx*dx+dz*dz||1)))
      d=Math.min(d,(a+dx*t)**2+(b+dz*t)**2)
    }
    return hit&&d>=room*room
  }
  // The squarest corner away from the street carries the stairs; it gives the axes of the roof.
  let best=-1,score=0,U=0,V=0,ux,uz,vx,vz
  for(let i=0;i<m;i++){
    const p=pts[i],q=pts[(i+1)%m],o=pts[(i+m-1)%m]
    const ax=q[0]-p[0],az=q[1]-p[1],bx=o[0]-p[0],bz=o[1]-p[1],A=Math.hypot(ax,az),B=Math.hypot(bx,bz)
    if(A<3.4||B<3.4)continue
    const sin=(ax*bz-az*bx)*s/(A*B)
    if(sin<.86)continue
    // A room stands along the first edge, so that must not be the one on the street.
    const front=faces?.[plan.start+1+i]&32?2:0
    const k=sin*3-front+Math.min(A,9)*.12+Math.min(B,9)*.12+(roll(40+i)%10)*.12
    if(k>score){score=k;best=i;U=A;V=B;ux=ax/A;uz=az/A;vx=bx/B;vz=bz/B}
  }
  const taken=[],angle=best<0?plan.angle:Math.atan2(uz,ux)
  if(best<0){
    // A crooked plot: just a tank where there is room for one.
    if(inside(plan.x,plan.z,1.3))tank(plan.x,plan.z,h,.62,.9)
    return
  }
  const P=pts[best],at=(a,b)=>[P[0]+ux*a+vx*b,P[1]+uz*a+vz*b]
  const wall=(a,b,c,d,y,top,col,id=40,x=1,v=1)=>batch.wall(at(a,b),at(c,d),y,top,col,id+mask,x,v)
  const slab=(a0,a1,b0,b1,y,col,id=48)=>batch.flat([at(a0,b0),at(a1,b0),at(a1,b1),at(a0,b1)],y,col,id+mask)
  const free=(a0,a1,b0,b1,room=.22)=>!taken.some(t=>a0<t[1]&&a1>t[0]&&b0<t[3]&&b1>t[2])&&
    [[a0,b0],[a1,b0],[a1,b1],[a0,b1],[(a0+a1)/2,(b0+b1)/2]].every(([a,b])=>inside(...at(a,b),room))
  // Try a few places for something `w` by `d`; the same ones at every distance.
  const place=(w,d,k,room)=>{
    for(let j=0;j<7;j++){
      const a=.3+(U-w-.6)*(roll(k+j*7)/99),b=.3+(V-d-.6)*(roll(k+3+j*11)/99)
      if(U>w+.6&&V>d+.6&&free(a,a+w,b,b+d,room)){taken.push([a-.12,a+w+.12,b-.12,b+d+.12]);return [a+w/2,b+d/2]}
    }
  }
  function tank(x,z,y,r,stand,color=style.tank[(seed>>>4)%style.tank.length]){
    const H=r*2.05
    if(stand>.05){
      const g=r*.8
      if(near)for(const [u,v] of [[-g,-g],[g,-g],[g,g],[-g,g]])batch.wall([x+u-.035,z+v-.03],[x+u+.035,z+v+.03],y,y+stand,0x4a4844)
      else batch.wall([x-g,z-g],[x+g,z+g],y,y+stand,0x55524c,40+mask,0,0)
      if(near)batch.box(x,z,r*2.1,r*2.1,y+stand-.05,.06,0x5b5954,angle)
      y+=stand
    }
    if(!near){
      const g=r*.8
      batch.wall([x-g,z-g],[x+g,z+g],y,y+H,color,40+mask,0,0)
      batch.wall([x+g,z-g],[x-g,z+g],y,y+H,color,40+mask,0,0)
      batch.quad([[[x-g,z-g],y+H],[[x+g,z-g],y+H],[[x+g,z+g],y+H],[[x-g,z+g],y+H]],color,40+mask,0,0)
    }else{
      batch.drum(x,z,y,r,H*.86,color,80,r,fine?12:7)
      batch.drum(x,z,y+H*.86,r,H*.12,color,40,r*.5,fine?12:7)
      if(fine)batch.drum(x,z,y+H*.98,r*.34,.07,tint(color,1.2),40,r*.34,7)
    }
  }
  // Walls up here are built and weathered like the sides of the house below.
  const side=(a,b,c,d,y,top,col,bare)=>{
    const L=Math.hypot(c-a,d-b)
    batch.quad([[at(a,b),y],[at(c,d),y],[at(c,d),top],[at(a,b),top]],col,(bare?plan.wall+4:plan.wall)+mask,Math.max(1,Math.round(L/2.9)),1,32+64*plan.layout+seed%4,0)
  }
  const size=k=>[.46,.55,.62,.72][roll(k)&3]
  const mine=flank===0?style.brick[(seed>>>3)%style.brick.length]:flank===1?style.cement[seed%style.cement.length]:paint
  const skin=flank===0?59:flank===1?49:50,sheet=style.sheet[(seed>>>9)%style.sheet.length]
  let stairTop=null
  // A room or two across the back of the terrace, under a slab or under sheets.
  const D=Math.min(V*(.34+roll(1)*.0018),4.6)
  const room=U>4.4&&V>6&&U<17&&D>2.1&&roll(2)<style.room&&free(.4,U-.4,.4,D,.3)
  if(room){
    const H=h+2.45+roll(3)*.004,light=roll(4)<54,e=.04
    const outer=roll(5)<50?paint:mine,skin2=outer===paint?50:skin,naked=skin2===59
    side(U-e,e,e,e,h,H,outer,naked)
    side(U-e,D,U-e,e,h,H,outer,naked)
    side(e,e,e,D,h,H,outer,naked)
    const n=Math.max(1,Math.round(U/2.9)),A=at(U-e,D),B=at(e,D)
    batch.quad([[A,h],[B,h],[B,H],[A,H]],paint,plan.wall+mask,n,1,seed%4+64*plan.layout,0)
    if(fine){
      const u=U*(seed%2?.12:.72)
      wall(u+.9,D+.05,u,D+.05,h+.02,h+2.02,0xd8c6b0,seed%3?17:25)
    }
    if(light){
      // The sheets reach out over the terrace and lie on a low slope.
      const o=.42,y=H+.62,z=H+.06
      batch.wall(at(U+.2,D+o),at(-.2,D+o),z,y,sheet,57+mask,U/2,D/2,at(U+.2,-.18),at(-.2,-.18))
      if(near){
        wall(-.02,-.02,U+.02,-.02,H,y-.02,outer,skin2,U/2.7,.2)
        for(const a of [.02,U-.02]){
          const c=outer
          batch.vert(at(a,0),H,c,skin2+mask,0,.2);batch.vert(at(a,D),H,c,skin2+mask,1,.2);batch.vert(at(a,0),y-.03,c,skin2+mask,0,0)
        }
      }
    }else{
      slab(-.16,U+.16,-.16,D+.38,H+.12,style.roof[(seed>>>6)%style.roof.length])
      if(near){
        const y=H+.12,z=H-.02
        for(const [a,b,c,d] of [[-.16,-.16,U+.16,-.16],[U+.16,-.16,U+.16,D+.38],[U+.16,D+.38,-.16,D+.38],[-.16,D+.38,-.16,-.16]])wall(a,b,c,d,z,y,trim,50,1,.1)
        slab(-.16,U+.16,D,D+.38,z,0x9a958c,49)
      }
      if(roll(6)<78)tank(...at(U*(.2+roll(7)*.006),D*.5),H+.12,size(8),roll(9)<50?.7:.12)
      if(roll(10)<30&&U>6)tank(...at(U*(roll(7)<50?.82:.16),D*.45),H+.12,size(11),.12)
    }
    taken.push([-1,U+1,-1,D+.5])
  }
  // The stairs come up in a corner, their walls carrying on from the house's own.
  const w=Math.min(U*.52,2.5+roll(12)*.008),d=Math.min(V*.6,3.1+roll(13)*.016)
  if(!room&&roll(14)<style.tower&&free(.35,w,.35,d,.28)){
    const H=h+2.28+roll(15)*.0045,e=.035,o=.2
    const c=roll(16)<58?paint:mine,id=c===paint?50:skin
    wall(w,e,w,d,h,H,c,id,d/2.7,.85);wall(w,d,e,d,h,H,c,id,w/2.7,.85)
    side(w,e,e,e,h,H,c,id===59);side(e,e,e,d,h,H,c,id===59)
    slab(-o*.6,w+o,-o*.6,d+o,H+.12,style.roof[(seed>>>7)%style.roof.length])
    if(near){
      for(const [a,b,g,f] of [[-o*.6,-o*.6,w+o,-o*.6],[w+o,-o*.6,w+o,d+o],[w+o,d+o,-o*.6,d+o],[-o*.6,d+o,-o*.6,-o*.6]])wall(a,b,g,f,H-.02,H+.12,trim,50,1,.1)
      wall(w*.5+.45,d+.03,w*.5-.45,d+.03,h+.03,h+2,0xd9c5ae,seed%2?17:25)
      if(fine&&d>2.6)wall(w+.03,d*.5-.42,w+.03,d*.5+.42,h+1.15,h+1.95,0xffffff,plan.wall+8,1,1)
    }
    taken.push([-1,w+.3,-1,d+.3])
    stairTop=[at(w*.5,d*.45),H+.12]
    if(roll(17)<70)tank(...at(w*.5,d*.36),H+.12,Math.min(size(18),w*.36),roll(19)<45?.75:.1)
    if(roll(20)<26&&d>4)tank(...at(w*.5,d*.8),H+.12,Math.min(size(21),w*.34),.1,style.tank[(seed>>>11)%style.tank.length])
  }
  // More tanks on frames of angle iron, straight on the terrace.
  const wide=Math.min(3,Math.floor(area/130))
  for(let j=0;j<=wide;j++)if(!j&&!stairTop&&!room||roll(22+j*61)<34+j*14){
    const r=size(23+j*3),p=place(r*2.1,r*2.1,24+j*17,.2)
    if(p)tank(...at(...p),h,r,.75+roll(25+j)*.011,j===1?undefined:style.tank[(seed>>>(6+j))%style.tank.length])
  }
  // Big buildings: the housing of a lift or a store, and water in concrete.
  if(wide>1&&U>9&&V>8)for(let j=0;j<wide-1;j++){
    const W=2.4+roll(60+j)*.02,E=2.2+roll(63+j)*.018,p=place(W,E,66+j*9,.5)
    if(!p)continue
    const [a,b]=p,H=h+1.7+roll(70+j)*.012,c=j%2?mine:paint,bare=j%2&&flank===0
    side(a+W/2,b-E/2,a-W/2,b-E/2,h,H,c,bare);side(a-W/2,b-E/2,a-W/2,b+E/2,h,H,c,bare)
    side(a-W/2,b+E/2,a+W/2,b+E/2,h,H,c,bare);side(a+W/2,b+E/2,a+W/2,b-E/2,h,H,c,bare)
    slab(a-W/2-.12,a+W/2+.12,b-E/2-.12,b+E/2+.12,H,style.roof[(seed>>>(8+j))%style.roof.length])
  }
  // Another storey is planned: its pillars stand, steel and all.
  const frame=family===5||roll(26)<style.frame
  if(frame&&(near||family===5)&&rich){
    const tall=roll(27)<38&&!room,H=h+(tall?2.5:cap+.45+roll(28)*.006)
    for(let i=0;i<Math.min(m,8);i++){
      const p=pts[i],q=pts[(i+1)%m],o=pts[(i+m-1)%m]
      const A=Math.hypot(q[0]-p[0],q[1]-p[1]),B=Math.hypot(o[0]-p[0],o[1]-p[1])
      if(A<2||B<2)continue
      const x=p[0]+.17*((q[0]-p[0])/A+(o[0]-p[0])/B),z=p[1]+.17*((q[1]-p[1])/A+(o[1]-p[1])/B)
      if(!inside(x,z,.05))continue
      if(near)batch.box(x,z,.25,.25,h,H-h,0xb3aea4,angle,49,48)
      else batch.wall([x-.12,z-.12],[x+.12,z+.12],h,H,0x9f9a91,40+mask,0,0)
      if(near)for(const [u,v] of fine?[[-.08,-.08],[.08,-.08],[.08,.08],[-.08,.08]]:[[-.06,.06],[.06,-.06]])
        batch.wall([x+u,z+v],[x+u*1.35+.022,z+v*1.35-.02],H,H+.62+((i*37+u*90)&3)*.09,0x6b4231)
    }
  }
  if(!rich)return
  // Sun on water and on cells: both look south whatever way the house stands.
  for(let j=0;j<=wide;j++)if(roll(30+j*80)<style.heater){
    const p=place(2.1,1.9,31+j*13,.3)
    if(p)heater(batch,at(...p),h,near,fine,mask)
  }
  if(roll(33)<style.panel){
    const p=place(3.2,2.4,34,.3)
    if(p){
      const [x,z]=at(...p)
      for(const u of [-1.02,0,1.02]){
        batch.quad([[[x+u-.49,z+.85],h+.42],[[x+u+.49,z+.85],h+.42],[[x+u+.49,z-.75],h+1.22],[[x+u-.49,z-.75],h+1.22]],0x263650,56+mask,1,1)
        if(near)batch.wall([x+u-.02,z-.7],[x+u+.02,z-.68],h,h+1.18,0x8d908f)
      }
    }
  }
  // Sheets on posts: a place to sit, dry maize and wash.
  if(!room&&roll(36)<style.shed){
    const W=Math.min(4.2,U*.46),E=Math.min(3.4,V*.42),p=W>2.2&&E>2&&place(W,E,37,.24)
    if(p){
      const [a,b]=p,x0=a-W/2,x1=a+W/2,y0=b-E/2,y1=b+E/2
      batch.wall(at(x1,y1),at(x0,y1),h+2.02,h+2.4,sheet,57+mask,W/2,E/2,at(x1,y0),at(x0,y0))
      if(near)for(const [u,v,t] of [[x0,y0,2.38],[x1,y0,2.38],[x1,y1,2],[x0,y1,2]]){const q=at(u,v);batch.wall(q,[q[0]+.05,q[1]+.05],h,h+t,0x4b4a47)}
      else wall(x0,y0,x1,y0,h+cap,h+2.3,0x5d574f,40,0,0)
    }
  }
  // Marigolds, tulsi and spring onions in rows of pots and old tins along the parapet.
  if(roll(39)<style.plants*(plan.green??1)){
    const along=roll(41)<50,run=along?U:V,len=Math.min(run*.6,2.2+roll(42)*.03),from=run-len-.5
    const o=along?V-.42:U-.42,[a0,a1,b0,b1]=along?[from,from+len,o-.2,o+.2]:[o-.2,o+.2,from,from+len]
    if(from>.4&&free(a0,a1,b0,b1,.17)){
      taken.push([a0,a1,b0,b1])
      const c=[0x5f7340,0x51683a,0x6d7d45,0x49603a][seed&3],n=Math.max(2,Math.round(len/(fine?.46:.8)))
      if(fine)for(let j=0;j<n;j++){
        const t=from+(j+.5)*len/n,q=along?at(t,o):at(o,t)
        if((seed>>>j)%5)planter(batch,()=>q,0,0,h,seed+j)
      }
      if(!fine||level<2){
        // From further off only the ragged row of green over the pots is left.
        for(let j=0;j<n;j++){
          const t=from+(j+.1)*len/n,e=from+(j+.94)*len/n,y=h+.42+((seed>>>j)&3)*.13
          const f=(t,k)=>along?at(t,o+k):at(o+k,t)
          batch.quad([[f(t,-.24),y-.16],[f(e,-.24),y-.1],[f(e,.24),y],[f(t,.24),y-.06]],tint(c,.86+((seed>>>j)&3)*.1),40+mask,0,0)
          if(near)batch.quad([[f(t,-.18),h],[f(e,-.18),h],[f(e,-.22),y-.08],[f(t,-.22),y-.14]],j%2?0x9b5f45:0x586b3b)
        }
      }
    }
  }
  if(roll(44)<style.line&&roll(33)>=style.panel){
    const run=Math.min(U-.8,4.4),p=run>2.2&&place(run,.5,45,.25)
    if(p){
      const [a,b]=p,n=near?6:3,y=h+1.95
      if(near)for(const t of [a-run/2,a+run/2]){const q=at(t,b);batch.wall(q,[q[0]+.04,q[1]+.04],h,y+.05,0x4d4a45)}
      for(let j=0;j<n;j++){
        if((seed>>>j)%4===0&&near)continue
        const t=a-run/2+(j+.08)*run/n,e=t+run/n*(near?.72+((seed>>>j)&1)*.14:.8),sag=.16-.6*((j+.5)/n-.5)**2,l=.5+((seed>>>j+3)&3)*.17
        batch.quad([[at(t,b+.06),y-sag-l],[at(e,b+.03),y-sag-l+.05],[at(e,b),y-sag],[at(t,b),y-sag]],cloth[(seed+j*3)%cloth.length],(near?115:40)+mask,near?1:0,near?1:0)
      }
      if(near)batch.quad([[at(a-run/2,b),y-.1],[at(a+run/2,b),y-.1],[at(a+run/2,b),y-.08],[at(a-run/2,b),y-.08]],0x57544f)
    }
  }
  // Lines of prayer flags from the stair head to the far corners.
  if(stairTop&&roll(48)<style.flags){
    const n=near?16:5,[[x,z],y]=stairTop,top=y+1.5
    if(near)batch.wall([x,z],[x+.05,z+.05],y,top+.05,0x6d5a45)
    for(const e of [at(U-.3,V-.3),at(.3,V-.3)]){
      if(!inside(...e,.1))continue
      for(let j=0;j<n;j++){
        const q=t=>[[x+(e[0]-x)*t,z+(e[1]-z)*t],top+(h+cap+.25-top)*t-2.2*t*(1-t)]
        const [a,ya]=q(j/n),[b,yb]=q((j+.82)/n)
        batch.quad([[a,ya-.3],[b,yb-.3],[b,yb],[a,ya]],flagColours[j%5],42+mask,near?1:0,near?1:0)
      }
    }
  }
  if(near&&roll(50)<style.dish){
    const p=place(.9,.9,51,.2)
    if(p){
      // Every dish looks at the same satellites.
      const [x,z]=at(...p),f=(u,v)=>[x+u*.94-v*.34,z+u*.34+v*.94]
      dish(batch,f,0,h+.3)
    }
  }
  if(!fine)return
  // What is left over: bricks for the next wall, a cistern, a plastic chair, a pipe.
  if(roll(53)<46){
    const p=place(1.2,.7,54,.24)
    if(p){
      const [a,b]=p,k=roll(55)&3
      if(k<2)for(let j=0;j<3;j++)batch.box(...at(a-.3+.3*j,b),.28,.5,h,.2+.17*((j*2+k)%3),0xd2ab95,angle,59,59)
      else if(k===2){
        batch.box(...at(a,b),1.05,.62,h,.5,0xa9a49a,angle,49,48);batch.box(...at(a,b),.9,.48,h+.5,.012,0x53635f,angle)
      }else for(let j=0;j<4;j++)batch.beam(at(a-.6,b-.2+j*.11),at(a+.6,b-.24+j*.13),h+.09,h+.09,.055,0x6b4231)
    }
  }
}

function heater(b,[x,z],h,near,fine,mask){
  const w=.92,low=z+.72,high=z-.62
  const a=[x-w,low],c=[x+w,low],d=[x+w,high],e=[x-w,high]
  b.wall(a,c,h+.2,h+1.05,near?0x2b3f55:0x2a3a4c,(near?57:40)+mask,near?1.6:0,near?1:0,e,d)
  if(!near){
    b.wall(e,d,h+1.02,h+1.42,0xd8d9d3,40+mask,0,0)
    return b.quad([[[x-w,high-.17],h+1.42],[[x+w,high-.17],h+1.42],[[x+w,high+.17],h+1.42],[[x-w,high+.17],h+1.42]],0xd8d9d3,40+mask,0,0)
  }
  b.beam([x-w-.08,high],[x+w+.08,high],h+1.44,h+1.44,.4,0xd5dad8,56)
  for(const u of [-w,w]){
    b.wall([x+u-.02,high],[x+u+.02,high+.03],h,h+1.1,0x5b5a56)
    if(fine){b.beam([x+u,high],[x+u,low],h+1.1,h+.2,.04,0xb5b4aa,56);b.beam([x+u,low],[x+u,high],h+.05,h+.05,.035,0x7b7a74)}
  }
}
