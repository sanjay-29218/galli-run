import {yard} from './land-yard.js'
import {reserved} from './land-reserve.js'
import {mix} from './houses-plan.js'
import {oldTown} from './towns.js'
import {tint} from './batch.js'
import {LAND} from './land-tone.js'
import {kilnsIn} from './land-kiln.js'
import {enclosed,compoundsIn,inYard} from './compounds.js'
import {plotGround} from './plots.js'
import {card,kindOf,planted,rowPiece,cabbage,strawStack} from './crops.js'

const key=(i,j)=>i*8192+j
const seed=(i,j)=>mix(Math.imul(i,139117)+Math.imul(j,285161))
const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
// Shared, displaced corners. Every fourth or fifth strip changes direction
// and width. Neither the plot edges nor their furrows follow the tile grid.
function corner(i,j){
  const s=seed(i,j)
  return [64*i+8*Math.sin(j*1.16+i*.4)+(s&255)*.043-5,64*j+8*Math.sin(i*1.2-j*.47)+(s>>8&255)*.043-5]
}
function within(r,x,z){
  let odd=false
  for(let a=0,b=r.length-2;a<r.length;b=a,a+=2){
    if(r[a+1]>z!==r[b+1]>z&&x<r[a]+(r[b]-r[a])*(z-r[a+1])/(r[b+1]-r[a+1]))odd=!odd
  }
  return odd
}
export function farmland(data,index,small){
  const uses=new Map(),cache=new Map()
  for(const [type,r] of data.shapes){
    let l=Infinity,b=Infinity,h=-Infinity,t=-Infinity
    for(let n=0;n<r.length;n+=2){l=Math.min(l,r[n]);b=Math.min(b,r[n+1]);h=Math.max(h,r[n]);t=Math.max(t,r[n+1])}
    for(let i=Math.floor((l-155)/640);i<=Math.floor((h+155)/640);i++)for(let j=Math.floor((b-155)/640);j<=Math.floor((t+155)/640);j++){
      const id=key(i,j)
      if(!uses.has(id))uses.set(id,[])
      uses.get(id).push({type,r,l,b,h,t})
    }
  }
  function parcels(i,j){
    const id=key(i,j),known=cache.get(id)
    if(known)return known
    if(cache.size>6400)cache.clear()
    const strips=[],s=seed(i,j),x=64*i+32,z=64*j+32
    const info={strips,shapes:uses.get(id)??[],sites:index.places.filter(p=>(p.at[0]-x)**2+(p.at[1]-z)**2<(p.radius+70)**2)}
    cache.set(id,info)
    const corners=[corner(i,j),corner(i+1,j),corner(i+1,j+1),corner(i,j+1)]
    if(/*city*/!globalThis.POKHARA&&/*end*/oldTown(x,z)){info.brick=corners;return info}
    const protectedGround=reserved(x-49,z-49,x+49,z+49)
    let count=0
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      for(const [lo,hi] of data.ranges(i+a,j+b))count+=(hi-lo)*(a||b?1:4)
    }
    const urban=Math.max(0,Math.min(255,Math.round((count/12-3)*17)))
    // A local survey bearing from the nearest lane centreline or house wall.
    let best=Infinity,angle=(s%180)*Math.PI/180
    const test=(u,v,dx,dz)=>{
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
      const d=(x-u-t*dx)**2+(z-v-t*dz)**2
      if(d<best){best=d;angle=Math.atan2(dz,dx)}
    }
    for(const l of index.lanesIn(i,j))test(...l.a,l.dx,l.dz)
    const {xy,start}=data
    for(const [first,end] of data.ranges(i,j))for(let n=first;n<end;n++)for(let a=2*start[n],b=2*start[n+1]-2;a<2*start[n+1];b=a,a+=2)
      test(xy[a]*.1,xy[a+1]*.1,(xy[b]-xy[a])*.1,(xy[b+1]-xy[a+1])*.1)
    if(best===Infinity)for(const [a,b] of [[i-1,j],[i+1,j],[i,j-1],[i,j+1]])
      for(const l of index.lanesIn(a,b))test(...l.a,l.dx,l.dz)
    const horizontal=Math.abs(Math.cos(angle))>.707
    if(horizontal)corners.push(corners.shift())
    const [A,B,C,D]=corners
    const slope=Math.tan(angle-(horizontal?0:Math.PI/2))
    const width=urban===255?1:4+(s%3),shift=Math.max(-.38,Math.min(.38,slope*width*.5))
    let a=A,b=D
    for(let k=1;k<=width;k++){
      const r=mix(s+k),move=shift+((r&255)/255-.5)*.13
      const c=k===width?B:lerp(A,B,(k+move)/width),d=k===width?C:lerp(D,C,(k-move)/width)
      const count=urban===255?1:3+(r%2)
      const cx=(a[0]+b[0]+c[0]+d[0])*2.5,cz=(a[1]+b[1]+c[1]+d[1])*2.5
      let cover=urban
      for(const m of info.shapes)if(m.type===3&&within(m.r,cx,cz))cover=0
/*city*/      if(index.trodden?.(cx*.1,cz*.1))cover=255
/*end*/      const turn=Math.round(((angle/Math.PI+2)%1)*255)
      // A reserve can cut a single plot out of a whole strip. Split only
      // those strips so the vast majority still cost one terrain quad.
      let mown=0
      if(protectedGround)for(let j=0;j<count;j++){
        const p=lerp(a,b,j/count),q=lerp(c,d,j/count),u=lerp(c,d,(j+1)/count),v=lerp(a,b,(j+1)/count)
        if(reserved(Math.min(p[0],q[0],u[0],v[0])-1,Math.min(p[1],q[1],u[1],v[1])-1,
          Math.max(p[0],q[0],u[0],v[0])+1,Math.max(p[1],q[1],u[1],v[1])+1))mown|=1<<j
      }
      strips.push({a,b,c,d,count,r,turn,cover,mown})
      a=c;b=d
    }
    return info
  }
  // The one set of clearance rules for crops, banks and stacks: never on a
  // road, drive, house, yard, water, woods or public ground.
  function clearer(i,j){
    const {sites,shapes}=parcels(i,j)
    // Service drives are drawn too, though nearest() is limited to the
    // public network. Keep all of them clear of crops and raised banks.
    const drives=[]
    for(let a=(i>>2)-1;a<=(i>>2)+1;a++)for(let b=(j>>2)-1;b<=(j>>2)+1;b++)
      for(const l of index.closedIn(a,b)){
        const [x,z]=l.a,[X,Z]=l.b,r=l.w/2+18
        if(Math.min(x,X)>i*64+64+r||Math.min(z,Z)>j*64+64+r||Math.max(x,X)<i*64-r||Math.max(z,Z)<j*64-r)continue
        const dx=X-x,dz=Z-z
        drives.push({x,z,dx,dz,den:dx*dx+dz*dz||1,w:l.w/2})
      }
    return (x,z,margin)=>{
      const l=index.nearest(x,z)
      // A narrow service lane can be nearer than the wide pavement
      // underneath a field edge. Check both carriageways at crossings.
      if(l&&l.d<l.lane.w/2+margin||index.onRoad(x,z,2.4+margin,true)||index.inside(x,z,margin)||inYard(x,z,margin))return false
      for(const d of drives){
        const X=x-d.x,Z=z-d.z,t=Math.max(0,Math.min(1,(X*d.dx+Z*d.dz)/d.den))
        if((X-t*d.dx)**2+(Z-t*d.dz)**2<(d.w+margin)**2)return false
      }
      for(const p of sites)if(p.bare?p.bare(x,z):(x-p.at[0])**2+(z-p.at[1])**2<p.radius**2)return false
      for(const m of shapes){
        // Banks are laid in pieces of 3.2 m and rows in shorter ones: half a piece must not hang over a pond.
        const r=m.type===1?17:0,X=x*10,Z=z*10
        if(m.type===3||X<m.l-r||X>m.h+r||Z<m.b-r||Z>m.t+r)continue
        if(within(m.r,X,Z)||r&&(within(m.r,X-r,Z)||within(m.r,X+r,Z)||within(m.r,X,Z-r)||within(m.r,X,Z+r)))return false
      }
      return true
    }
  }
  // Plants stand on the same global rows as the shader's furrows. Walk each
  // row through its plot in pieces, and leave out those that are not clear.
  // Fields are sown row by row: one can take 40 ms.
  function* sow(b,strip,k,f,crop,dx,dz,clear,far){
    const {a:A,b:B,c:C,d:D,count}=strip,ring=[lerp(A,B,k/count),lerp(C,D,k/count),lerp(C,D,(k+1)/count),lerp(A,B,(k+1)/count)]
    const heads=!kindOf(crop),spacing=.53+.44*((crop/255*3.757)%1)
    const across=ring.map(([x,z])=>x*dx+z*dz),low=Math.min(...across),high=Math.max(...across)
    const every=far?small?4:3:small?2:1,piece=heads?far?1.9:.58:far?4.6:small?2.6:2.3
    for(let n=Math.ceil((low+.3)/spacing);n*spacing<high-.3;n++){
      if(n%every)continue
      if(n%4===0)yield
      const s=n*spacing;let from=Infinity,to=-Infinity
      for(let e=0;e<4;e++){
        const p=ring[e],q=ring[(e+1)%4],a=across[e]-s,b=across[(e+1)%4]-s
        if(a*b>0||a===b)continue
        const t=a/(a-b),l=-(p[0]+(q[0]-p[0])*t)*dz+(p[1]+(q[1]-p[1])*t)*dx
        from=Math.min(from,l);to=Math.max(to,l)
      }
      from+=.42;to-=.42
      const m=Math.floor((to-from)/piece),long=(to-from)/m
      for(let i=0;i<m;i++){
        const r=mix(f+n*793+i*13)
        // Gaps where nothing came up.
        if(r%(heads?9:14)===0)continue
        const l=from+(i+.5)*long,x=dx*s-dz*l,z=dz*s+dx*l
        if(!clear(x,z,far?2.4:1.2))continue
        // A long piece must not reach over a road or into a house.
        const X=dz*long*.52,Z=dx*long*.52
        if(!heads&&!(clear(x+X,z-Z,.35)&&clear(x-X,z+Z,.35)))continue
        if(heads)cabbage(b,x+(r%13-6)*.008,z+((r>>4)%13-6)*.008,r,far)
        else rowPiece(b,x+X,z-Z,x-X,z+Z,crop,r,far)
      }
    }
  }
  function* ground(batch,i,j){
    kilnsIn(batch,i,j)
    const {brick,strips}=parcels(i,j)
    if(!brick)plotGround(batch,i,j) // plots
    if(brick){batch.cut(brick.map(p=>[...p,0,p[0]/1.61,p[1]/1.61]),0xf0e701,36);plotGround(batch,i,j);return} // plots: the shader ends this paving where a plot ends
    // Longitudinal breaks are in the shader, keeping the distant terrain
    // light. The same integer permutation chooses each row of near crops.
    let clear=null
    for(const strip of strips){
      const {a,b,c,d,count,r,turn,cover,mown}=strip
      const shade=((r&255)<<16)|(turn<<8)|cover
      if(!mown||mown===(1<<count)-1){
        batch.cut([[...a,0,0,0],[...c,0,1,0],[...d,0,1,count],[...b,0,0,count]],shade,mown?113:65)
      }else for(let k=0;k<count;k++)batch.cut([[...lerp(a,b,k/count),0,0,k],[...lerp(c,d,k/count),0,1,k],
        [...lerp(c,d,(k+1)/count),0,1,k+1],[...lerp(a,b,(k+1)/count),0,0,k+1]],shade,mown&(1<<k)?113:65)
      // One persistent card per clump lives in the wide ground mesh, so the
      // field keeps its crop silhouette when a near block swaps away.
      for(let k=0;k<count;k++){
        const f=mix(r+k+1),crop=(r*(1+4*k)+157*k)&255
        if(mown&(1<<k)||cover>118||small&&f%3===0||!planted(crop))continue
        if(!clear)clear=clearer(i,j)
        const ang=(turn+(crop%5===0?127.5:0))*Math.PI/255,dx=Math.cos(ang),dz=Math.sin(ang)
        yield* sow(batch,strip,k,f,crop,dx,dz,clear,true)
      }
    }
  }
  function* dress(batch,i,j,lod){
    const plants=compoundsIn(batch,i,j,lod,small?null:yard) // plots
    if(!lod)return
    batch.solidCount=batch.data.length/10
    plants?.();yield
    const {strips}=parcels(i,j),clear=clearer(i,j)
    for(const strip of strips)for(let k=0;k<strip.count;k++){
      const {a:A,b:B,c:C,d:D,count,r,cover}=strip,f=mix(r+k+1)
      if(strip.mown&(1<<k)||cover>118||small&&f%3===0)continue
      const crop=(r*(1+4*k)+157*k)&255,turn=strip.turn+(crop%5===0?127.5:0)
      const p=lerp(A,B,k/count),q=lerp(C,D,k/count),u=lerp(C,D,(k+1)/count),v=lerp(A,B,(k+1)/count)
      const seed=strip.r+k*31
      // Low mud bunds along both plot ends and the strip's long edge.
      bank(batch,p,q,clear,seed)
      yield
      bank(batch,p,v,clear,seed+7)
      if(k===count-1)bank(batch,q,u,clear,seed+13)
      const x=(p[0]+q[0]+u[0]+v[0])*.25,z=(p[1]+q[1]+u[1]+v[1])*.25
      const kind=kindOf(crop)
      if((kind===4||crop>LAND.bands[5]-3)&&f%5===0&&clear(x,z,1.9)){
        const l=index.nearest(x,z)
        if(l&&(l.d<14||f%13===0)){
          if(kind===4)strawStack(batch,x,z,turn*Math.PI/255,f)
          else materials(batch,x,z,turn*Math.PI/255,f)
        }
      }
      if(!planted(crop))continue
      const ang=turn*Math.PI/255,dx=Math.cos(ang),dz=Math.sin(ang)
      yield* sow(batch,strip,k,f,crop,dx,dz,clear,false)
    }
  }
  return {ground,dress,enclosed}
}

// A bund between two plots: a hand-built ridge of clods that wanders, sinks where
// feet cross it and carries grass on its back. Broken wherever a track or a house is.
const wave=(x,z)=>Math.sin(x*1.13+z*.71)*.5+Math.sin(z*1.87-x*.93+2)*.3+Math.sin(x*3.1+z*2.7)*.2
function bank(b,p,end,clear,r){
  const dx=end[0]-p[0],dz=end[1]-p[1],L=Math.hypot(dx,dz),steps=Math.ceil(L/2.4)
  if(L<1)return
  const ux=dx/L,uz=dz/L,ax=-uz,az=ux
  // Height and half width across: soil, shoulder, crown, shoulder, soil.
  const cut=(t,taper)=>{
    const x=p[0]+dx*t,z=p[1]+dz*t,w=wave(x,z),off=.10*wave(x*1.7+9,z*1.7),hh=(.115+.05*w)*taper,half=.27+.07*wave(z,x)
    return [[-1.25-.35*wave(x*2.3,z*3.1),-.03],[-.50,.60*hh],[.06*w,hh],[.52,.56*hh],[1.25+.35*wave(z*2.9,x*2.1),-.03]].map(([u,h])=>[[x+ax*(u*half+off),z+az*(u*half+off)],h,u])
  }
  const slope=[-.34,-.44,0,.44,.34]
  let last=null,lastT=0
  for(let k=0;k<=steps;k++){
    const t=k/steps,here=clear(p[0]+dx*t,p[1]+dz*t,1.55)
    if(!here){last=null;continue}
    const ends=!last||k===steps||!clear(p[0]+dx*(k+1)/steps,p[1]+dz*(k+1)/steps,1.55)
    const now=cut(t,ends?.45:1)
    if(last)for(let q=0;q<4;q++){
      const id=q===1||q===2?45:46,tone=id===45?0xcfd0c2:tint(0xb9bcb8,.9+((r+k)%7)*.018)
      const u=lastT*L/2.4,v=t*L/2.4
      for(const [c,h,j,w] of [[...last[q],q,u],[...last[q+1],q+1,u],[...now[q+1],q+1,v],[...last[q],q,u],[...now[q+1],q+1,v],[...now[q],q,v]].map(([c,h,,j,w])=>[c,h,j,w]))
        b.vert(c,h,tone,id,w,j*.11,[ax*slope[j],1,az*slope[j]])
    }
    if(last&&!ends){
      const f=mix(r+k*37)
      for(let n=0;n<(f%3===0?1:2);n++){
        const g=mix(f+n*71),s=lastT+(t-lastT)*((g&255)/255),o=((g>>8&15)/15-.5)*.42,dry=(g>>12&7)/7
        card(b,p[0]+dx*s+ax*o,p[1]+dz*s+az*o,.03,(g>>4)%628/100,.16+(g>>16&3)*.08,.15+(g>>18&7)*.026,.26+(g>>21&3)*.07,.03,.05,3+g%150,9+g%150,1,[.8,1],dry>.45?0xb9a970:0x7c8f52,dry>.45?112:110,.5)
      }
    }
    last=now;lastT=t
  }
}
function materials(b,x,z,a,f){
  if(f%2)strawStack(b,x,z,a,f)
  else{
    for(let n=0;n<2;n++)b.box(x,z,1.8-n*.3,1.16-n*.23,n*.3,.3,0xffdbbc,a,59,59)
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){
      const s=mix(f+i*91+j)
      if(j>2&&s%5===0)continue
      const u=(i-2.5)*.246,v=(j-3)*.125
      b.box(x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a),.234,.115,.598,.085,
        tint(0xb26d53,.86+s%25*.01),a,42,42)
    }
  }
}
