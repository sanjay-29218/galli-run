/*city*/import {part as onStrip,WIRES} from './pokhara/strip.js'
import {retaining} from "./pokhara/retaining.js"
/*end*/import {inSight,crossesSight} from './streets-sight.js'
import {furniture,wear,footbridges} from './streets-furniture.js'
import {bridge,deck,edge,clear,solid,trees} from './streets-edge.js'
export {streetObstacles} from './streets-edge.js'
import {signTexture} from './streets-signs.js'
import {meshContext,pave,hash} from './streets-mesh.js'
// The old squares keep their cables out of sight of the temples.
const squares=/Durbar Square|Boudhanath|Nyatapola|Bhairavnath|Siddhi Lakshmi|Yaksheshwor|Dattatreya|Pujari|Pottery/
const monument=(index,[x,z])=>index.places.some(p=>squares.test(p.name)&&Math.hypot(x-p.at[0],z-p.at[1])<p.radius*.85||p.noPoles?.(x,z))
// Before the first draw, whether tiles are built or come ready-made: a sampler
// without its texture makes the driver refuse every wall and street.
export function streetSigns(material){
  if(material&&!material.uniforms.streetAtlas){material.defines.STREET=1;material.uniforms.streetAtlas={value:signTexture()}}
}
export function roadway(b,i,j,index,data,oldTown,material){
  streetSigns(material)
  const ctx=meshContext(index,data)
  footbridges(b,i,j,index)
  for(const l of [...index.lanesIn(i,j),...ctx.closedIn(i,j)]){
    const f=ctx.get(l)
    pave(b,f,ctx,oldTown(...l.a))
/*city*/    if(globalThis.POKHARA)retaining(b,f,index)
/*end*/    if(!l.closed&&(l.k>=2||f.d>=7)&&bridge(f,index))deck(b,f,index)
  }
}
export function roadsideTrees(i,j,index,data){return trees(i,j,index,meshContext(index,data),hash)}

// Cables are continuous narrow ribbons with a parabolic sag. Two orientations
// keep each strand visible both from the street and from above.
function wire(b,p,q,h,g,sag,width,c){
  const point=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  sag=Math.min(sag,Math.min(h,g)-5.18)
  const y=t=>h+(g-h)*t-sag*4*t*(1-t)
  const n=Math.max(4,Math.min(10,Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/3)))
  for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n,a=point(u),d=point(v)
    b.quad([[a,y(u)],[d,y(v)],[d,y(v)+width],[a,y(u)+width]],c)
    b.quad([[a,y(u)],[d,y(v)],[[d[0]+width,d[1]+width],y(v)],[[a[0]+width,a[1]+width],y(u)]],c)
  }
}
function flags(b,p,q,h){
  const dx=q[0]-p[0],dz=q[1]-p[1],n=Math.ceil(Math.hypot(dx,dz)/.46)
  const point=u=>[p[0]+dx*u,p[1]+dz*u]
  const curve=u=>h-.84*4*u*(1-u)
  wire(b,p,q,h,h,.84,.017,0x4f443a)
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+.79)/n
    const color=[0x465d95,0xf4e6ce,0xbc4937,0x468571,0xd2a84c][i%5]
    const a=point(u),d=point(v),s=.054*Math.sin(i*361.72)
    b.quad([[[a[0]+s,a[1]+s],curve(u)-.33-s],[[d[0]+s,d[1]+s],curve(v)-.34+s],[d,curve(v)],[a,curve(u)]],color,42)
  }
}
// Poles stand against the mapped walls, never in the lane. Where no wall is near,
// the cable run simply ends.
export function localWires(batch,lanes,index,data,lod,small){
  const ctx=meshContext(index,data)
  for(const l of lanes)if(l.k>=2){
    const f=ctx.get(l)
    if(!bridge(f,index)){edge(batch,f,index,lod&&!small);furniture(batch,f,index,lod&&!small,ctx,wire)}
  }
  if(!lod)return
  for(const lane of lanes){
    const {a,b,dx,dz,w,d2,id}=lane,d=Math.sqrt(d2)
    const f=ctx.get(lane)
    if(bridge(f,index))continue
    wear(batch,f,index)
    if(d<9||w<2||lane.k>=3)continue
    const ux=dx/d,uz=dz/d
    // First wall reached walking sideways from the centre line.
    const wall=(f,side,room)=>{
      for(let o=w*.5-.1;o<6;o+=.2){
        const x=a[0]+dx*f+uz*side*o,z=a[1]+dz*f-ux*side*o
        if(!index.inside(x,z,room))continue
        const x0=x-uz*side*.2,z0=z+ux*side*.2
        return clear(index,[x0,z0],room)?[x0,z0]:null
      }
      return null
    }
    const side=id%2?1:-1
    if(w>=3&&id%3!==0/*city*/&&(WIRES||!onStrip(lane))/*end*/){
      const n=Math.max(1,Math.round(d/26)),posts=[]
      for(let i=0;i<=n;i++){
        const f=(i+.12)/(n+.24),off=side*(w*.5+.42)
        const p=[a[0]+dx*f+uz*off,a[1]+dz*f-ux*off]
        const site=wall(f,side,.2)??(clear(index,p,.23)?p:null)
        posts.push(site&&!inSight(index,ctx,site,1.2)&&!monument(index,site)?site:null)
      }
      const y=6.9+id%4*.4
      for(const site of posts){
        if(!site)continue
        solid(site,.14)
        index.airspace?.wire(site,site,y+.41,y+.41,0)
        batch.drum(...site,.01,.125,y+.4,0xe8e2d9,49,.075,8)
        batch.box(...site,.09,1.15,y,.08,0x55504a,Math.atan2(dz,dx),30)
        const pos=(s,t)=>[site[0]+ux*s-uz*t,site[1]+uz*s+ux*t],angle=Math.atan2(dz,dx)
        for(const t of [-.48,0,.48])batch.drum(...pos(0,t),y+.07,.052,.17,0x583f33,40,.071,5)
        if(id%4===1)batch.box(...pos(.21,0),.27,.24,3.9,.42,0x6f6d67,angle,49,56)
        if(id%7===2&&site===posts[0]&&clear(index,pos(.59,0),.57)){
          batch.box(...pos(.48,0),1.22,.94,4.72,.12,0x57514a,angle,56,56)
          batch.box(...pos(.59,0),.79,.67,4.84,.86,0x738181,angle,56,56)
          for(let j=-3;j<=3;j++)batch.box(...pos(.59+j*.10,0),.043,.83,4.91,.73,0x626f71,angle,56,56)
          for(const k of [-1,0,1]){
            batch.drum(...pos(.59,k*.24),5.7,.066,.28,0x8e613f,42,.043,6)
            wire(batch,pos(.59,k*.24),pos(0,k*.48),5.96,y+.21,.34,.024,0x221f1e)
          }
        }
        if(id%3===1)for(let i=0;i<16;i++){
          const point=j=>[pos(.24+.25*Math.cos(j*.3927),.1),y-1.27+.32*Math.sin(j*.3927)]
          const [a,h]=point(i),[b,g]=point(i+1)
          batch.quad([[a,h],[b,g],[b,g+.063],[a,h+.063]],0x232322)
        }
      }
      for(let i=0;i<n;i++){
        const p=posts[i],q=posts[i+1]
        if(!p||!q||crossesSight(index,ctx,p,q))continue
        const span=Math.hypot(p[0]-q[0],p[1]-q[1])
        index.airspace?.wire(p,q,y+.2,y+.2,span*.02)
        for(let j=0;j<(small?5:10);j++){
          const t=j<3?(j-1)*.48:.08*Math.sin(j+id),offset=p=>[p[0]-uz*t,p[1]+ux*t]
          const h=j<3?y+.2:y-.62-.38*hash(id+j)
          wire(batch,offset(p),offset(q),h,h-.13*(j%2),span*(.02+.038*hash(id*21+j)),j===4?.083:j<3?.018:.029,0x262525)
        }
      }
    }
    // Prayer flags and cables strung from house to house across the lane.
    if(id%4===1&&d>14){
      const p=wall(.38,1,.05),q=wall(.6,-1,.05)
      if(p&&q&&!crossesSight(index,ctx,p,q))flags(batch,p,q,6.45+id%3*.5)
    }
    if(id%3===0&&w<8)for(const f of [.25,.72]){
      const p=wall(f,1,.05),q=wall(f+.06,-1,.05)
      if(p&&q&&!crossesSight(index,ctx,p,q)){
        index.airspace?.wire(p,q,6.4+id%3*.2,6.5,.59)
        for(let j=0;j<3;j++)wire(batch,p,q,5.2+j*.6+id%3*.2,5.6+j*.45,.35+j*.12,.022,0x242323)
      }
    }
  }
}
