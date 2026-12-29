import {hash} from './streets-mesh.js'
import {card} from './crops.js'
import {ShapeUtils,Vector2} from 'three'
import {rise,terrainOn} from './terrain.js'
import {body} from './water-body.js'
import {downstream} from './water-shore.js'
// OSM water=river/canal and waterway=riverbank outlines, matched against
// the simplified shapes in valley.bin by scripts/surfaces.mjs --water.
// Include two untyped channels (507 and 1745). After the polygons prepare.mjs
// appends the ribbon quads of the river/stream/canal centre lines.
const outlines=new Set([33,73,129,255,260,262,276,277,430,507,580,655,742,743,801,828,836,1207,1209,1313,1364,1607,1608,1609,1610,1649,1745])
export const channel=i=>i>=1808||outlines.has(i)

// Share the existing near-field mask. Blue carries the river bed. Two
// mip levels let the shader pick out shoals and eroded verges in metres.
export function* riverMask(ctx,data,x,z,span){
  const mode=ctx.globalCompositeOperation
  ctx.globalCompositeOperation='lighter'
  ctx.fillStyle='#00f'
  for(let i=0;i<data.shapes.length;i++){
    if((i&255)===0){ctx.globalCompositeOperation=mode;yield;ctx.globalCompositeOperation='lighter'}
    if(!channel(i))continue
    const [kind,r]=data.shapes[i]
    if(kind!==1)continue
    if(r.length===8&&(r[0]<x*10-3000||r[0]>(x+span)*10+3000||r[1]<z*10-3000||r[1]>(z+span)*10+3000))continue
    ctx.beginPath()
    for(let k=0;k<r.length;k+=2)ctx.lineTo(r[k]*.1,r[k+1]*.1)
    ctx.fill()
  }
  ctx.globalCompositeOperation=mode
}

// Standing water. The ground is cut out under every pond, so no grass can
// show through, and the water lies level: just under the lowest point of
// its bank where the land slopes. Terrain, player and traffic keep their
// heights. Returns the way to draw one piece of a mapped shape.
// The blocks stored for the start stay as they are, to spare bytes before
// Play: two garden ponds. Three ponds are crossed by a mapped path and keep to the ground.
const crossed=new Set([476,494,1698]),walled=new Set([8,1714]),pools=new Map()
function pool(data,s){
  let p=pools.get(s)
  if(p)return p
  const ring=[],r=data.shapes[s][1]
  for(let k=0;k<r.length;k+=2)ring.push([r[k]*.1,r[k+1]*.1])
  let lo=Infinity,hi=-Infinity,area=0
  ring.forEach(([x,z],k)=>{
    const [u,v]=ring[(k+1)%ring.length],n=Math.ceil(Math.hypot(u-x,v-z)/4)||1
    area+=(x*v-u*z)/2
    for(let a=0;a<n;a++){const h=rise(x+(u-x)*a/n,z+(v-z)*a/n);lo=Math.min(lo,h);hi=Math.max(hi,h)}
  })
  const tris=ShapeUtils.triangulateShape(ring.map(q=>new Vector2(...q)),[]).map(f=>{
    const t=f.map(i=>ring[i]),[a,b,c]=t
    if((b[0]-a[0])*(c[1]-a[1])<(b[1]-a[1])*(c[0]-a[0]))t.reverse()
    return {t,box:box(t)}
  })
  pools.set(s,p={ring,area,tris,box:box(ring),level:hi-lo>.02?lo-.12:null})
  return p
}
function box(ps){
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
  for(const [x,z] of ps){a=Math.min(a,x);b=Math.min(b,z);c=Math.max(c,x);d=Math.max(d,z)}
  return [a,b,c,d]
}
const apart=(a,b)=>a[0]>=b[2]||b[0]>=a[2]||a[1]>=b[3]||b[1]>=a[3]
// What is left of a convex piece outside the pond triangles.
function outside(poly,tris,k,emit){
  const own=box(poly)
  for(;k<tris.length;k++)if(!apart(own,tris[k].box)){
    const {t}=tris[k],rest=[]
    let left=poly
    for(let e=0;e<3&&left.length>2;e++){
      const [x,z]=t[e],[u,v]=t[(e+1)%3],l=Math.hypot(u-x,v-z)||1
      const far=q=>((u-x)*(q[1]-z)-(v-z)*(q[0]-x))/l
      const inn=[],out=[]
      let p=left[left.length-1],a=far(p)
      for(const q of left){
        const b=far(q)
        if(a>1e-4&&b<-1e-4||a<-1e-4&&b>1e-4){const m=p.map((w,i)=>w+(q[i]-w)*a/(a-b));inn.push(m);out.push(m)}
        if(b>=-1e-4)inn.push(q)
        if(b<=1e-4)out.push(q)
        p=q;a=b
      }
      if(out.length>2&&out.some(q=>far(q)<-1e-4))rest.push(out)
      left=inn.some(q=>far(q)>1e-4)?inn:[]
    }
    if(left.length<3)continue // only touched: nothing of it is under water
    for(const q of rest)outside(q,tris,k+1,emit)
    return
  }
  emit(poly)
}
// What fills a mapped shape. Tanks have stone walls, and ponds too small for the map of shores
// (src/water-shore.js) are treated like them; the rest shoals towards its banks.
const bodies=new Map(),stream=body('river'),wake=body('wake')
function bodyOf(data,s){
  if(channel(s))return stream
  let b=bodies.get(s)
  if(!b){
    const size=Math.sqrt(Math.abs(pool(data,s).area))
    bodies.set(s,b=body(walled.has(s)||size<9?'tank':'pond',{depth:Math.min(2.6,.5+size*.03)}))
  }
  return b
}
export function* ponds(b,index,data,shapeTiles,t,span){
  const wet=new Set(),near=[]
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const s of shapeTiles.get((t.i+i)+','+(t.j+j))??[])
    if(terrainOn&&data.shapes[s][0]===1&&!channel(s)&&!crossed.has(s)&&!globalThis.__galliBake)wet.add(s)
  for(const s of wet){
    const p=pool(data,s)
    near.push(...p.tris)
    yield* pondBank(b,index,data,s,p,t,span)
  }
  const plain=(poly,h,c,id,scale)=>{for(let k=2;k<poly.length;k++)b.flat(poly,h,c,id,[0,k-1,k],scale)}
  if(globalThis.__galliBake){
    // Pictures on bare town ground and paving to 3 mm: smaller start blocks.
    const vert=b.vert,snap=w=>Math.round(w*256)/256
    b.vert=(p,h,c,id,u,v,n)=>id===36||id>89&&id<97?vert.call(b,p,h,c,id,snap(u),snap(v),n):vert.call(b,p,h,c,id,u,v,n)
  }
  if(near.length){
    const cut=b.cut
    // Only the open ground: field, meadow and brick earth.
    b.cut=(points,c,id)=>{
      const own=box(points),hit=id===65||id===113||id===36?near.filter(n=>!apart(own,n.box)):[]
      if(!hit.length)return cut.call(b,points,c,id)
      for(let k=2;k<points.length;k++)outside([points[0],points[k-1],points[k]],hit,0,q=>cut.call(b,q,c,id))
    }
  }
  return (s,poly,h,c,id,scale)=>{
    if(id===44)b.body=bodyOf(data,s)
    if(wet.has(s)){
      const {level}=pool(data,s)
      if(level===null)return plain(poly,h,c,id,scale)
      for(let k=2;k<poly.length;k++)for(const q of [poly[0],poly[k-1],poly[k]])b.vert(q,level-rise(q[0],q[1]),c,id,q[0]/scale,q[1]/scale)
    }else if(near.length&&id!==44)outside(poly,near,0,q=>plain(q,h,c,id,scale))
    else plain(poly,h,c,id,scale)
  }
}
// All of the bank lies inside the mapped outline: a stone edge in town, a
// grassy slope in the country, and earth down to the water behind both.
function* pondBank(b,index,data,s,{ring,area,level},t,span){
  const side=Math.sign(area),most=.16*Math.sqrt(Math.abs(area))
  let count=0
  for(let k=0;k<ring.length;k++){
    const [x,z]=ring[k],[X,Z]=ring[(k+1)%ring.length],dx=X-x,dz=Z-z,d=Math.hypot(dx,dz)
    if(d<.05)continue
    const n=Math.ceil(d/4),at=(m,h)=>[x+(dx*m-dz*h*side)/d,z+(dz*m+dx*h*side)/d]
    for(let a=0;a<n;a++){
      const u=d*a/n,v=d*(a+1)/n,m=(u+v)*.5,p=at(m,0)
      if(Math.floor(p[0]/span)!==t.i||Math.floor(p[1]/span)!==t.j)continue
      if(++count%16===0)yield
      const A=at(u,0),B=at(v,0),down=q=>level===null?-.03:level-.05-rise(q[0],q[1])
      b.quad([[A,down(A)],[B,down(B)],[B,.05],[A,.05]],0x9a8a70,42,(v-u)/2,.3)
      const road=index.nearest(...p)
      if(walled.has(s)||index.raised(...at(m,.4))!==null||index.raised(...at(m,-.4))!==null||road&&road.d<road.lane.w*.5+.5)continue
      let homes=0
      const i=Math.floor(p[0]/64),j=Math.floor(p[1]/64)
      for(let e=-1;e<=1;e++)for(let f=-1;f<=1;f++)for(const [lo,hi] of data.ranges(i+e,j+f))homes+=hi-lo
      if(homes>30&&down(p)>-1.3){
        const w=Math.min(.42,most),C=at(v,w),D=at(u,w),top=.16
        b.quad([[D,down(D)],[C,down(C)],[C,top],[D,top]],0xe4dbca,53,(v-u)/2,Math.max(.3,(top-down(D))*.6))
        b.quad([[B,-.02],[A,-.02],[A,top],[B,top]],0xdad4cc,53,(v-u)/2,.2)
        b.flat([A,B,C,D],top,0xc6b8a2,48)
      }else{
        for(const o of brink(b,at,u,v,{tall:.10,reach:Math.min(most,.7-1.1*down(p)),foot:down}))
          if(hash(k*97+Math.round(o*9))<.5)sedge(b,...at(o,.25),.05,k*97+Math.round(o*9),0)
      }
    }
  }
}
// Dress the *inside* edge of mapped river polygons, leaving the bank
// walkable and the actual wet/dry boundary exactly where OSM puts it.
// Artificial joins between polygons, bridges and Pashupati ghats stay clear.
// Built-up reaches have a stone revetment, open country a grassy earth lip.
// land: the lip of a bank in open country. A low back of earth and grass that wanders,
// swells and sinks, its foot running out unevenly over the soil and the gravel.
const REED=[.62,.86,1.1]
const sway=(x,z)=>Math.sin(x*.83+z*.57)*.45+Math.sin(z*1.61-x*.79+2)*.33+Math.sin(x*2.9+z*2.3)*.22
function* brink(b,at,u,v,{tall,reach,foot}){
  const n=Math.max(1,Math.round((v-u)/2)),cut=m=>{
    const p=at(m,0),w=sway(...p),o=sway(p[0]*1.9+7,p[1]*1.9),e=sway(p[1]*2.3,p[0]*1.7+3),h=tall*(1+.55*w)
    // Foot on the land, shoulder, crown, broken edge, foot by the water.
    return [[at(m,-.50-.30*o),-.025],[at(m,-.06+.10*e),h*.62],[at(m,.30+.13*o),h],[at(m,.60+.17*e),h*(.70+.2*o)],[at(m,reach+.34*w+.2*o),foot(at(m,reach+.34*w+.2*o))]]
  }
  let last=cut(u)
  for(let k=1;k<=n;k++){
    const m=u+(v-u)*k/n,now=cut(m)
    const tone=q=>[0xcfd061,0xcfd098,0xcfd0c2,0xcfd088,0xcfd0a8][q]
    for(let q=0;q<4;q++)for(const [p,e,w] of [[last,q,0],[now,q,1],[now,q+1,1],[last,q,0],[now,q+1,1],[last,q+1,0]])
      b.vert(p[e][0],p[e][1],tone(e),45,(m-(1-w)*(v-u)/n)/2.4,e*.24)
    last=now
    yield m
  }
}
// Tussocks along a lip, and stands of reed where the ground stays wet.
function sedge(b,x,z,y,seed,k){
  const dry=hash(seed)<.62,n=k?4:2
  const tall=k?.75+hash(seed+1)*.95:.20+hash(seed+1)*.18
  for(let c=0;c<n;c++){
    const turn=hash(seed+2)*6.283+c*2.4,off=k?.16:.07,first=3+(seed+c*13)%150,l=tall*(.72+.4*hash(seed+c+3))
    const leaf=k&&c%3===1?!dry:dry
    card(b,x+Math.sin(turn)*off,z+Math.cos(turn)*off,y,turn,k?.07+.10*hash(seed+c+9):.24,l,k?.46:.34,l*(k?.05:.12),l*(k?.13:.22),first,first+(k?13:11),k?2:1,k?REED:[.8,1.1],leaf?0xc4ae78:0x7f8e54,110,.4)
  }
}
// Broken water behind a stone, laid a finger's width over the stream.
function trailing(b,[x,z],rad,[u,w]){
  const long=1.2+rad*7,half=rad*2.6,at=(a,o)=>[x+u*a-w*o,z+w*a+u*o]
  b.body=wake
  const c=[[at(-rad,-half),0,0],[at(-rad,half),0,1],[at(long,half),1,1],[at(long,-half),1,0]]
  for(const i of [0,1,2,0,2,3])b.vert(c[i][0],.036,0,44,c[i][1],c[i][2])
}
export function* riverBanks(b,index,data,s,t,span){
  if(!outlines.has(s))return
  const [kind,r]=data.shapes[s]
  if(kind!==1)return
  const runs=downstream(data,s)
  let area=0,count=0
  for(let k=0,j=r.length-2;k<r.length;j=k,k+=2)area+=r[j]*r[k+1]-r[k]*r[j+1]
  const side=Math.sign(area),towns=new Map()
  const town=(x,z)=>{
    const i=Math.floor(x/64),j=Math.floor(z/64),key=i*8192+j
    let n=towns.get(key)
    if(n===undefined){
      n=0
      for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)for(const [lo,hi] of data.ranges(i+a,j+c))n+=hi-lo
      towns.set(key,n)
    }
    return n
  }
  for(let k=0,j=r.length-2;k<r.length;j=k,k+=2){
    const x=r[j]*.1,z=r[j+1]*.1,dx=r[k]*.1-x,dz=r[k+1]*.1-z,d=Math.hypot(dx,dz)
    if(d<.5||Math.abs(x-(t.i+.5)*span)>span*.5+Math.abs(dx)||Math.abs(z-(t.j+.5)*span)>span*.5+Math.abs(dz))continue
    const n=Math.ceil(d/4),at=(m,h)=>[x+(dx*m-dz*h*side)/d,z+(dz*m+dx*h*side)/d]
    for(let a=0;a<n;a++){
      const u=d*a/n,v=d*(a+1)/n,m=(u+v)*.5,p=at(m,0)
      if(Math.floor(p[0]/span)!==t.i||Math.floor(p[1]/span)!==t.j)continue
      if(++count%16===0)yield
      if(Math.hypot(p[0]-3912,p[1]+495)<220)continue
      const road=index.nearest(...p)
      if(road&&road.d<road.lane.w*.5+3.2||index.wet(...at(m,-.85))||!index.wet(...at(m,1)))continue
      const way=runs[(k-2+r.length)%r.length>>1],flow=[way*dx/d,way*dz/d]
      const seed=7919*s+k*251+a*37,gorge=Math.hypot(p[0]+1513,p[1]-5212)<150
      if(town(...p)>30){
        const A=at(u,.11),B=at(v,.11),C=at(v,.64),D=at(u,.64)
        b.wall(at(u,1.04),at(v,1.04),.01,.92,0xe4dbca,53,(v-u)/2,.54,D,C)
        b.wall(B,A,.01,.92,0xdad4cc,53,(v-u)/2,.54)
        b.flat([A,B,C,D],.92,0xc6b8a2,48)
        for(const h of [u,v])b.wall(at(h,.11),at(h,1.04),.01,.92,0xe4dbca,53,.5,.54,at(h,.11),at(h,.64))
      }else{
        for(const o of brink(b,at,u,v,{tall:.21,reach:1.75,foot:()=>-.01})){
          const g=seed+Math.round(o*11)
          if(hash(g+3)<.7)sedge(b,...at(o-hash(g+5),.05+.6*hash(g+6)),.13,g,0)
        }
      }
      for(let j=0;j<(gorge?3:2);j++){
        const key=seed+7*j,rad=(gorge?.16:.1)+(gorge?.62:.34)*hash(key+1)**(gorge?3:2)
        const rock=at(u+hash(key+2)*(v-u),1.14+hash(key+3)*(gorge?4.2:2.2))
        if(!index.wet(...rock))continue
        if(rad>.2)trailing(b,rock,rad,flow)
        b.blob(...rock,.02,rad,rad*.62,rad*.8,gorge?[0xd2cdc0,0xb2afa5,0xdad0bc][j%3]:[0x87786a,0x504b43][j],gorge?48:42,gorge?7:5,hash(key)*6.)
      }
      // Now and then a stone further out, where the stream runs.
      if(hash(seed+41)<.16){
        const rock=at(m,5+hash(seed+42)*7),rad=.26+.42*hash(seed+43)**2
        if(index.wet(...rock)&&index.wet(...at(m,16))){
          trailing(b,rock,rad,flow)
          b.blob(...rock,.0,rad,rad*.7,rad*.82,0x6f675c,42,8,hash(seed+44)*6.)
        }
      }
      for(let h=0;h<2;h++)if(hash(seed+h+61)<.7)sedge(b,...at(u+hash(seed+h+64)*(v-u),1.7+hash(seed+h+67)**2*3.4),.02,seed+h*17+5,0)
      const stand=sway(p[0]*.13,p[1]*.13)+.5*(hash(seed+26)-.5)
      if(stand>.02)for(let h=0;h<(stand>.3?4:2);h++)sedge(b,...at(u+hash(seed+h+4)*(v-u),1.25+hash(seed+h+9)*1.5),-.01,seed+h*31,1)
      if(hash(seed+28)<.12){
        const h=1.5+hash(seed+22)
        b.quad([[at(m-.13,h),.04],[at(m+.1,h-.1),.08],[at(m+.14,h+.1),.052],[at(m-.12,h+.15),.11]],
          [0xe3e1d5,0x547ca2,0xce4a2e][seed%3])
      }
    }
  }
}
