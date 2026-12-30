import {style} from './houses-style.js'
import {faces} from './houses-map.js'
import {shops} from './shop-data.js'

// Where the rooms, stair towers and lift housings of a flat roof stand. The drawn roof
// (houses-tops.js) and the solid one (spatial.js) both ask here, so they cannot differ.
// Only numbers: nothing is drawn, and nothing is worked out before somebody asks.

// The outline of a top storey set back from edge `i`, or nothing when the plot is too small
// or too crooked. `roof` keeps the order of `pts`, so the same triangles fit.
export function recess(pts,i,plan,L,triangles){
  const {s}=plan
  const m=pts.length,j=(i+1)%m
  const p=pts[i],q=pts[j],a=pts[(i+m-1)%m],c=pts[(i+2)%m]
  const dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L
  function inset(u,v){
    const x=v[0]-u[0],z=v[1]-u[1],run=(dx*z-dz*x)*s
    if(run<4.8||Math.abs(dx*x+dz*z)>run*.53)return null
    const t=Math.min(.28,(2.1+plan.seed%5*.27)/run)
    return [u[0]+x*t,u[1]+z*t]
  }
  const A=inset(p,a),B=inset(q,c)
  if(!A||!B)return
  const roof=pts.slice()
  roof[i]=A;roof[j]=B
  const turn=(u,v,w)=>s*((v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]))
  if(turn(A,B,q)>-L||turn(A,B,p)>-L)return
  for(let k=0;k<m;k++)if(k!==i&&k!==j&&turn(A,B,pts[k])<L*.32)return
  for(let k=0;k<triangles.length;k+=3){
    const u=triangles[k],v=triangles[k+1],w=triangles[k+2]
    if(turn(pts[u],pts[v],pts[w])*turn(roof[u],roof[v],roof[w])<=0)return
  }
  return {roof,A,B}
}
// Does the storey over street edge `i` step back? Families 0 to 5 are never glass fronts.
export const stepped=(n,plan,pts,i,L)=>pts.length>=4&&pts.length<=12&&plan.floors>=2&&L>3.6&&
  plan.family>=0&&plan.family<6&&(faces[plan.start+1+i]&33)===32&&!shops.has(n)
// The outline the roof stands on. The last street edge that steps back decides, as in houses.js.
function outline(b,pts,plan){
  let roof=pts
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],L=Math.hypot(q[0]-p[0],q[1]-p[1])
    if(stepped(b[6],plan,pts,i,L))roof=recess(pts,i,plan,L,b[1])?.roof??roof
  }
  return roof
}

// One layout per house, made from its footprint and number alone.
export function layout(pts,plan){
  const {h,area,seed,s}=plan,m=pts.length
  if(area<20||h<5||m>16)return null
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
  const taken=[],solids=[],common={roll,inside,taken,solids,tanks:[],housings:[]}
  if(best<0)return {...common,crooked:true,angle:plan.angle}
  const P=pts[best],at=(a,b)=>[P[0]+ux*a+vx*b,P[1]+uz*a+vz*b]
  const free=(a0,a1,b0,b1,room=.22)=>!taken.some(t=>a0<t[1]&&a1>t[0]&&b0<t[3]&&b1>t[2])&&
    [[a0,b0],[a1,b0],[a1,b1],[a0,b1],[(a0+a1)/2,(b0+b1)/2]].every(([a,b])=>inside(...at(a,b),room))
  // Try a few places for something `w` by `d`; the same ones at every distance.
  const place=(w,d,k,room)=>{
    for(let j=0;j<7;j++){
      const a=.3+(U-w-.6)*(roll(k+j*7)/99),b=.3+(V-d-.6)*(roll(k+3+j*11)/99)
      if(U>w+.6&&V>d+.6&&free(a,a+w,b,b+d,room)){taken.push([a-.12,a+w+.12,b-.12,b+d+.12]);return [a+w/2,b+d/2]}
    }
  }
  // Walls from `h` to `under`, and over them a slab or sheets reaching out to `eave`. The
  // first two corners of a ring are at the back, `top` high; the other two are `low`.
  const ring=(a0,a1,b0,b1)=>[at(a0,b0),at(a1,b0),at(a1,b1),at(a0,b1)]
  const solid=(w,e,under,top,low=top)=>solids.push({wall:ring(...w),eave:ring(...e),under,top,low})
  const out={...common,at,free,place,U,V,angle:Math.atan2(uz,ux)}
  // A room or two across the back of the terrace, under a slab or under sheets.
  const D=Math.min(V*(.34+roll(1)*.0018),4.6)
  if(U>4.4&&V>6&&U<17&&D>2.1&&roll(2)<style.room&&free(.4,U-.4,.4,D,.3)){
    const H=h+2.45+roll(3)*.004,sheets=roll(4)<54
    out.room={D,H,sheets}
    // The sheets reach out over the terrace and lie on a low slope.
    if(sheets)solid([0,U,0,D],[-.2,U+.2,-.18,D+.42],H,H+.62,H+.06)
    else solid([0,U,0,D],[-.16,U+.16,-.16,D+.38],H-.02,H+.12)
    taken.push([-1,U+1,-1,D+.5])
  }
  // The stairs come up in a corner, their walls carrying on from the house's own.
  const w=Math.min(U*.52,2.5+roll(12)*.008),d=Math.min(V*.6,3.1+roll(13)*.016)
  if(!out.room&&roll(14)<style.tower&&free(.35,w,.35,d,.28)){
    const H=h+2.28+roll(15)*.0045
    out.tower={w,d,H}
    solid([0,w,0,d],[-.12,w+.2,-.12,d+.2],H-.02,H+.12)
    taken.push([-1,w+.3,-1,d+.3])
  }
  const size=k=>[.46,.55,.62,.72][roll(k)&3]
  // More tanks on frames of angle iron, straight on the terrace.
  const wide=out.wide=Math.min(3,Math.floor(area/130))
  for(let j=0;j<=wide;j++)if(!j&&!out.tower&&!out.room||roll(22+j*61)<34+j*14){
    const r=size(23+j*3),p=place(r*2.1,r*2.1,24+j*17,.2)
    if(p)out.tanks.push({j,r,p})
  }
  // Big buildings: the housing of a lift or a store, and water in concrete.
  if(wide>1&&U>9&&V>8)for(let j=0;j<wide-1;j++){
    const W=2.4+roll(60+j)*.02,E=2.2+roll(63+j)*.018,p=place(W,E,66+j*9,.5)
    if(!p)continue
    const [a,b]=p,H=h+1.7+roll(70+j)*.012,u=W/2,v=E/2
    out.housings.push({j,W,E,p,H})
    solid([a-u,a+u,b-v,b+v],[a-u-.12,a+u+.12,b-v-.12,b+v+.12],H,H)
  }
  return out
}

const none=[]
// Hand-drawn at close range, without a terrace of the ordinary kind.
const bare=new Set([122850])
// Everything on the roof of building `b` that a person or an aircraft cannot pass. `arch` is
// its covered passage, if it has one: those houses keep a full top storey.
export function roofRooms(b,pts,plan,arch){
  if(b[3]||!(b[6]>=0)||plan.roof!==48||plan.kind===1||arch?.gate||bare.has(b[6]))return none
  const list=layout(arch?pts:outline(b,pts,plan),plan)?.solids
  if(!list?.length)return none
  for(const o of list){
    o.l=Math.min(...o.eave.map(p=>p[0]));o.r=Math.max(...o.eave.map(p=>p[0]))
    o.t=Math.min(...o.eave.map(p=>p[1]));o.u=Math.max(...o.eave.map(p=>p[1]))
  }
  return list
}
// How high the sheets lie over a point, between the back edge and the front one.
export function topAt({eave:[a,b,,d],top,low},x,z){
  if(top===low)return top
  const ux=b[0]-a[0],uz=b[1]-a[1],t=(ux*(z-a[1])-uz*(x-a[0]))/(ux*(d[1]-a[1])-uz*(d[0]-a[0]))
  return top+(low-top)*Math.max(0,Math.min(1,t))
}
// The part of a room that is taller than `y`: all of it, or the back of its sheets.
export function above(o,y){
  if(o.low>y||o.top===o.low)return o.eave
  const [a,b,c,d]=o.eave,t=(o.top-y)/(o.top-o.low),mid=(p,q)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  return [a,b,mid(b,c),mid(a,d)]
}
