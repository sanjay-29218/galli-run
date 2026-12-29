import {planter} from './houses-fittings.js'
// A splayed bay over the shop lintel. The outer three faces and the soffit
// share their corners at all distances. Only the thin courses drop away.
export function bayFront(b,at,L,g,h,floors,n,paint,trim,style,mask,lod){
  const d=Math.min(.92,L*.139),r=Math.min(1.18,L*.19)
  const edge=[at(0),at(r,d),at(L-r,d),at(L)],span=Math.max(1,n-1)
  const lip=lod&&[at(-.04),at(r-.02,d+.04),at(L-r+.02,d+.04),at(L+.04)]
  for(let k=0;k<3;k++){
    const a=edge[k],c=edge[k+1]
    b.wall(a,c,g,h,k===1?paint:trim,(k===1?style:50)+mask,k===1?span:1,floors)
    if(lod)for(let j=0;j<=floors;j++){
      const y=g+j*(h-g)/floors
      b.wall(lip[k],lip[k+1],y-.08,y+.06,trim,50)
    }
  }
  b.flat(edge,g,0xcbb9a8,49)
  b.flat(edge,h,trim,48)
}

// Use the two side edges as party walls around a recessed top storey.
// Clip only a clear strip along the front. Keep the original roof triangles
// when the cut preserves their orientation, including on dog-leg plots.
export function setback(b,pts,i,plan,L,n,lod,mask,triangles){
  const {h,ground,floors,paint,style,trim,cap,s}=plan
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
  const y=h-(h-ground)/floors
  const raw=plan.family===5
  const added=!raw&&plan.seed%3===1
  b.wall(A,B,y,h,raw?0xffd7c0:added?0xffefda:paint,(raw?78:added?69:style)+mask,n,1)
  b.wall(A,B,h,h+cap,trim,50+mask,n,.25)
  b.flat([p,q,B,A],y+.066,0xd4bba5,48+mask)
  b.wall(p,q,y+.065,y+.76,paint,50+mask,n,.25)
  if(lod){
    if(lod===2&&globalThis.galliLevel!==0){
      const d=(B[0]-A[0])/n,e=(B[1]-A[1])/n,j=plan.seed%n
      const door=t=>[A[0]+d*(j+t)+dz*s*.04,A[1]+e*(j+t)-dx*s*.04]
      b.wall(door(.18),door(.82),y+.066,Math.min(h-.08,y+2.37),0xcfa881,17)
    }
    b.wall(p,q,y+.96,y+1.02,0x454946)
    for(let j=0;j<=n*2;j++){
      const t=(L-.06)*j/(n*2),x=p[0]+t*dx,z=p[1]+t*dz
      b.wall([x,z],[x+.06*dx,z+.06*dz],y+.76,y+.98,0x454946)
    }
  }
  return {roof,lower:{...plan,h:y,floors:floors-1,cap:0,deck:true}}
}


// Plant only the strip beside the entrance, leaving the door bay clear.
// The iron gate and wall stay on the existing collision boundary.
export function garden(b,index,plan,p,q,L,n,lod){
  if(!index||globalThis.galliLevel===0||n<2)return
  const dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L,{s,seed}=plan
  const at=(u,d)=>[p[0]+dx*u+s*dz*d,p[1]+dz*u-s*dx*d]
  const mid=seed%n===0?L-1.36:1.36
  const [x,z]=at(mid,1.42),lane=index.nearest(x,z)
  if(index.inside(x,z,1.3)||index.raised(x,z)!=null||index.wet(x,z))return
  if(lane&&lane.d<lane.lane.w*.5+1.93)return
  if(index.onRoad(x,z,1.93,true))return
  const a=mid-1.1,c=mid+1.1
  b.flat([at(a,.18),at(c,.18),at(c,2.54),at(a,2.54)],.021,0xabc48a,45)
  b.flat([at(a,2.46),at(c,2.46),at(c,2.62),at(a,2.62)],.028,0x756d65,55)
  if(lod===2){
    for(const u of [a+.39,c-.39])planter(b,at,u,1.93,.025,seed+u)
    if(seed%3===0){
      b.wall(at(a,2.48),at(c,2.48),2.72,3.16,0x578898,57,1,1,at(a,.08),at(c,.08))
      for(const u of [a,c])b.beam(at(u,.04),at(u,2.47),3.09,2.72,.065,0x46575a)
    }
  }
}
