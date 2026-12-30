// The street of Lakeside from Khahare over Hallan Chowk to Barahi: how far along it a spot lies, and
// the closed row of parked scooters at its lake-side kerb. facts: photos of April 2026.
const LINE=[[-936,-892],[-943,-852],[-960,-803],[-964,-762],[-970,-705],[-977,-676],[-988,-649],[-997,-625],[-1020,-567],[-1055,-489],
  [-1090,-418],[-1101,-392],[-1112,-340],[-1112,-285],[-1111,-233],[-1111,-150],[-1121,-96],[-1127,-20],[-1105,70],[-1091,126],[-1085,145]]
// Metres from the north end, metres off the line, 1 on the side of the lake or -1 on that of the town,
// and the foot on the line with its direction.
export function strip(x,z){
  let best=1e9,at=0,side=1,S=0,X=0,Z=0,U=0,V=1
  for(let i=1;i<LINE.length;i++){
    const [a,b]=LINE[i-1],u=LINE[i][0]-a,v=LINE[i][1]-b,L=Math.sqrt(u*u+v*v),t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(L*L)))
    const p=x-a-u*t,q=z-b-v*t,d=p*p+q*q
    if(d<best){X=a+u*t;Z=b+v*t;U=u/L;V=v/L;best=d;at=S+t*L;side=u*q-v*p>0?1:-1}
    S+=L
  }
  return {s:at,d:Math.sqrt(best),side,x:X,z:Z,u:U,v:V}
}
const known=new WeakMap()
// The part of the strip a lane is, or null: its place, and on which side of it (1 or -1 across) the lake lies.
export function part(l){
  let p=known.get(l)
  if(p===undefined){
    p=null
    if(l.k===2&&!l.way&&l.w>=9&&l.a[0]<-880&&l.a[0]>-1180){
      const a=strip(...l.a),b=strip(l.a[0]+l.dx,l.a[1]+l.dz)
      if(a.d<9&&b.d<9&&Math.abs(a.s-b.s)>.8*Math.sqrt(l.d2))p={from:Math.min(a.s,b.s),to:Math.max(a.s,b.s),lake:b.s>a.s?1:-1}
    }
    known.set(l,p)
  }
  return p
}
export const ROW=[290,1060],DEEP=1.95 // metres of the carriageway the row takes
// How far from its centre line a lane of this street is clear of walls and house steps, on its
// negative and its positive side. The mapped width runs into a front here and there.
const rooms=new WeakMap()
function room(index,l){
  let r=rooms.get(l)
  if(r)return r
  rooms.set(l,r=[l.w/2,l.w/2])
  const d=Math.sqrt(l.d2),u=l.dx/d,v=l.dz/d
  for(let k=0;k<2;k++)for(let s=0;s<=d;s++)for(let t=0;t<r[k];t+=.25)if(index.inside(l.a[0]+u*s-v*t*(k*2-1),l.a[1]+v*s+u*t*(k*2-1),.05)){r[k]=t;break}
  return r
}
const ours=new WeakMap()
// Also the one-way halves round the two islands with trees.
export function own(l){
  let o=ours.get(l)
  if(o===undefined){
    const p=l.k===2&&l.a[0]<-880&&l.a[0]>-1180&&l.w>=7?strip(l.a[0]+l.dx/2,l.a[1]+l.dz/2):null
    ours.set(l,o=!!p&&p.d<9&&p.s>ROW[0]&&p.s<ROW[1])
  }
  return o
}
// The one-way halves round the two islands with trees leave the street at a sharp angle. Vehicles go
// round in a bow measured from the middle of the street: `out` is a point of the half's centre line.
export function bow(out,fx,fz,bike,width){
  const {x,z,u,v,d}=strip(out.x,out.z),k=fx*u+fz*v<0?1:-1,t=k*Math.max(bike?4.2:3.1,Math.min(d,7.3-width/2))
  out.x=x-v*t;out.z=z+u*t
}
// The part of the street with the islands: no car is left standing there.
export const narrow=(x,z)=>{const p=strip(x,z);return p.d<14&&(p.s>615&&p.s<715||p.s>750&&p.s<850)}
// Where on its side of the street a vehicle drives: clear of the row of scooters, which everybody
// there passes at arm's length, and on the other side of fronts and parked cars. `sign` is 1 along the lane.
export function keep(index,lane,sign,off,width){
  if(!own(lane))return off
  // Driving is on the left: with the line of `lane` that is its negative side.
  const p=part(lane),w=width/2+.3
  if(!p)return off
  const L=room(index,lane)[sign>0?0:1]
  const lake=-sign===p.lake
  return Math.max(.1+width/2,Math.min(off,(lake?lane.w/2-DEEP:Math.min(L-.45,lane.w>12?5.2:3.45))-w))
}
export function lakeKerb(lane,sign){const p=part(lane);return !!p&&-sign===p.lake&&p.to>ROW[0]&&p.from<ROW[1]}
// Where the scooters stand: [x,z,turn,which]. Gaps where another way joins, at gates and at zebras.
let row
export function parked(index,frame){
  if(row)return row
  row=[]
  const seen=new Set()
  for(let i=-19;i<=-14;i++)for(let j=-11;j<=1;j++)for(const l of index.lanesIn(i,j)){
    const p=!seen.has(l)&&part(l);seen.add(l)
    if(!p||p.to<ROW[0]||p.from>ROW[1])continue
    const f=frame(l),k=p.lake,ux=-f.v*k,uz=f.u*k
    // The pitch runs on from lane to lane, so that no seam shows where the map cuts the road.
    for(let n=Math.ceil(p.from/.75);n*.75<p.to;n++){
      const s=n*.75
      if(s<ROW[0]||s>ROW[1])continue
      const h=mix(n),t=k>0?s-p.from:p.to-s,at=t*f.d/(p.to-p.from)
      // Single bikes are out on the road, and here and there a few together.
      if(h<.07||mix(Math.floor(n/9)+4000)<.09)continue
      const [x,z]=f.at(at,k*(f.r-1.06+.1*(mix(n+900)-.5))),[X,Z]=f.at(at,k*(f.r+1.4))
      if(GAPS.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)||index.inside(x,z,.95))continue
      if(index.nearest(X,Z,o=>{
        if(o===l||o.k===l.k&&Math.abs(o.dx*l.dx+o.dz*l.dz)>.93*Math.sqrt(o.d2*l.d2))return false
        const a=Math.max(0,Math.min(1,((X-o.a[0])*o.dx+(Z-o.a[1])*o.dz)/o.d2)),R=o.w/2+1.9
        return (X-o.a[0]-a*o.dx)**2+(Z-o.a[1]-a*o.dz)**2<R*R
      }))continue
      row.push([x,z,Math.atan2(ux,uz)+.34*(mix(n+77)-.35),n])
    }
  }
  return row
}
// The gate of the fun park.
const GAPS=[[-1038.5,-532.5,3.6]]
const mix=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return ((n^n>>>16)>>>0)/4294967296}

// The one switch for the poles and wires along the street: false takes them all down.
export const WIRES=true
// Where the town side has a verge of sand instead of a pavement. `side` is that of the lane's own direction.
export const sandy=(l,side)=>{const p=part(l),m=p&&(p.from+p.to)/2;return !!p&&side!==p.lake&&m>300&&m<450}
