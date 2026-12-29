import {waterColumn} from './water-depth.js'
import {compoundSolids} from './compounds.js'
import {passages as crossings} from './houses-crossings.js'
import {passage} from './houses-passages.js'
import {plan} from './houses-plan.js'
import {TILE} from './valley.js'
import {REACH,tileTables} from './open-tables.js'
// A lane can miss a building by centimetres and still have no room
// between its neighbours. Recess the ground floor under the original
// footprint. The renderer and collision index share these same arcades.
const passages={...crossings,
  177830:[55864,55865],177832:[55864,55865], // Shakti Binayak Marg
  89778:[107180,107181],89772:[107180,107181], // Musu Ganesh Marg
  213006:[49605,49606],213016:[49605,49606],
  // Ground-floor jambs within 54 cm of the mapped centre at the
  // scooter stalls from solid-check --roads and the five field routes.
  6027:[146108],20876:[123471],20889:[123471],45585:[110278],45587:[110278],
  45591:[110278],49667:[88693],59786:[136269],69713:[135973],76922:[109407],
  76930:[109407],79960:[95821],83637:[96613],83638:[96613],83639:[96613],
  97230:[105101],106218:[3038],106327:[1695],108689:[101733,101734],108697:[101733,101734],
  109774:[1882],109781:[1882],113017:[2347,2348,2349],113025:[2347,2348,2349],113052:[2339],
  113069:[2339],113083:[2410],113103:[2410],113128:[2556],113137:[2556],
  113158:[2716],113178:[2501],114919:[2438],114944:[2416],114945:[2416,2417],
  117052:[2698],117067:[2698],117107:[2695],117951:[103399],119006:[2623,2624],
  119008:[2623,2624],119018:[2623],119029:[2637],119033:[2637],119042:[2630],
  119043:[2630],120947:[1352],121000:[2668,2669],121001:[2668,2669],125048:[2681],
  125049:[2681],126681:[92346],131340:[93180],134317:[131119],140127:[102171],
  140128:[102171],141059:[20395],141100:[20395],143357:[43312],143364:[43312],
  143378:[43312],145206:[43312],146777:[21267,21268],146781:[21267,21268],146784:[21267],
  177632:[53371],186636:[52087],186649:[52087],186798:[67990],187781:[51560],
  189524:[16834,16835],189525:[16834,16835],190634:[15056],196052:[11576],196070:[11576],
  196071:[11576],196072:[11576],196078:[11576],196643:[48441],196649:[48441],
  197711:[14563],198400:[51768,51769],198401:[51768,51769],198653:[52383,52384,52385],198656:[52383,52384],
  201122:[46946],201434:[50776,50777],201438:[50777],201459:[50776,50777],216639:[26279],
  219242:[63730],223049:[34258,34259],223050:[34258,34259],223056:[34259],230431:[26871],
  230438:[26871],231153:[62537],233821:[33423],234891:[63977],254088:[153840],
  254091:[153840],256053:[170532],
  // Include the opposite jamb and the approach at the end of the bend.
  125051:[2681],125047:[2681],230434:[26871],230442:[26871],83636:[96613],
  140126:[102171],140139:[102171],20885:[123471],20887:[123471],
  224485:[34257],224488:[34257],4309:[144614],121240:[94415],
  // The delivery scooter needs both faces of the dogleg below Kopan.
  49172:[140339,140340],49173:[140337,140338],49178:[140337],
}
// Shared metre-space index for placement, walking and camera collision. The valley has a
// quarter of a million buildings, so everything here is worked out for one small cell at a
// time, the first time somebody asks about it.
// `places` are the hand-built sites: solid footprints and raised ground.
export function cityIndex(data,places=[],compounds=true,prepared){
  const size=16,cells=new Map(),key=(i,j)=>(i+4096)*8192+j+4096
  const floor=a=>Math.floor(a/size),tile=a=>Math.floor(a/TILE)
  const {nodes,roads,xy,start,count}=data
  // Hidden buildings make room for the hand-built ones.
  for(const p of places){
    const seeds=new Set((p.ids??[]).map(id=>id%65521)),r=p.radius
    if(seeds.size)for(let i=tile(p.at[0]-r)-1;i<=tile(p.at[0]+r)+1;i++)for(let j=tile(p.at[1]-r)-1;j<=tile(p.at[1]+r)+1;j++){
      for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++)if(seeds.has(data.seed[n]))data.hide(n)
    }
  }
  const {ti0,tj0,ta,tb,total,segRoad,segAt,...tables}=prepared??tileTables(data)
  const lookup=({first,list})=>(i,j)=>i<ti0||j<tj0||i>=ti0+ta||j>=tj0+tb?list.subarray(0,0):list.subarray(first[(j-tj0)*ta+i-ti0],first[(j-tj0)*ta+i-ti0+1])
  const houses=lookup(tables.houses),ways=lookup(tables.ways),homes=lookup(tables.homes)
  // Closed drives and paths, only for drawing.
  const closed=new Map()
  for(const [w,name,k,ids,open] of roads)if(!open)for(let j=1;j<ids.length;j++){
    const a=nodes[ids[j-1]],b=nodes[ids[j]],id=key(Math.floor((a[0]+b[0])/512),Math.floor((a[1]+b[1])/512))
    if(!closed.has(id))closed.set(id,[])
    closed.get(id).push({a,b,w,k,name})
  }
  const made=new Array(total)
  function lane(n){
    if(made[n])return made[n]
    const [w,name,k,ids,,way]=roads[segRoad[n]],from=ids[segAt[n]-1],to=ids[segAt[n]],a=nodes[from],b=nodes[to],dx=b[0]-a[0],dz=b[1]-a[1]
    return made[n]={a,b,dx,dz,d2:dx*dx+dz*dz,w,k,name,from,to,id:n,way,road:segRoad[n]}
  }
  // Water and the solid parts of the hand-built places, by tile.
  const solid=new Map()
  function block(poly,wall){
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]),box=[Math.min(...xx)-1.7,Math.min(...zz)-1.7,Math.max(...xx)+1.7,Math.max(...zz)+1.7]
    for(let i=tile(box[0]);i<=tile(box[2]);i++)for(let j=tile(box[1]);j<=tile(box[3]);j++){
      const k=key(i,j);if(!solid.has(k))solid.set(k,[]);solid.get(k).push({poly,box,l:box[0],t:box[1],r:box[2],u:box[3],...wall})
    }
  }
  const outline=ring=>Array.from({length:ring.length/2},(_,i)=>[ring[i*2]*.1,ring[i*2+1]*.1])
  // The sparse table avoids intersecting 248k houses with all nearby roads
  // at startup. Only crossed buildings ever need a second outline.
  const openings=new Map(),coveredTiles=new Set()
  for(const id in passages){
    const n=+id
    if(n>=count||data.hidden(n))continue
    let l=Infinity,t=Infinity,r=-Infinity,u=-Infinity
    for(let k=start[n]*2;k<start[n+1]*2;k+=2){
      const x=xy[k]*.1,z=xy[k+1]*.1
      l=Math.min(l,x);t=Math.min(t,z);r=Math.max(r,x);u=Math.max(u,z)
    }
    for(let i=tile(l-16);i<=tile(r+16);i++)for(let j=tile(t-16);j<=tile(u+16);j++)coveredTiles.add(key(i,j))
  }
  function opening(b){
    const n=b[6],ids=passages[n]
    if(!ids)return
    if(!openings.has(n)){
      // At these bends the jamb continues past the node. Leave room
      // for a scooter to straighten before its rear wheel enters.
      const lanes=ids.filter(id=>id<total).map(id=>
        id===2681||id===102171?{...lane(id),approach:2.6}:lane(id))
      const arch=passage(b,b.poly??=outline(b[0]),lanes)
      // The boundary can have multiple disjoint loops. Iterate independent
      // pairs instead of joining them with invisible solid edges.
      if(arch)arch.edges=arch.walls.flatMap(([a,b])=>[a,b])
      openings.set(n,arch)
    }
    return openings.get(n)
  }
  // The dry route planner, crowds and traffic still treat water as solid.
  data.shapes.forEach(([kind,ring],shape)=>{if(kind===1)block(outline(ring),{water:true,shape})})
  function addSurface(ring,body){
    const poly=Array.from({length:ring.length/2},(_,i)=>[ring[i*2],ring[i*2+1]])
    block(poly,{water:true,body});cells.clear()
    return ()=>{
      for(const [k,list] of solid)if(list.some(w=>w.poly===poly))solid.set(k,list.filter(w=>w.poly!==poly))
      cells.clear()
    }
  }
  const bankWall=(x,z,c=here(x,z))=>c.coping?.find(w=>within(w.poly,x,z))?.poly.bankHeight
  function column(x,z){
    const c=here(x,z)
    return bankWall(x,z,c)?null:waterColumn(c,x,z,bridge,raised)
  }
  for(const p of places)for(const poly of p.solids??[])block(poly,{b:p})
  for(const b of data.extras())block(outline(b[0]),{b})
  if(compounds)compoundSolids(block)
  function cell(i,j){
    const id=key(i,j)
    let c=cells.get(id)
    if(c)return c
    if(cells.size>9000)cells.clear()
    c={walls:[],lanes:[]};cells.set(id,c)
    const ax=i*size,az=j*size,bx=ax+size,bz=az+size,ti=Math.floor(ax/TILE),tj=Math.floor(az/TILE)
    for(const n of houses(ti,tj)){
      if(data.hidden(n))continue
      let l=1e9,t=1e9,r=-1e9,u=-1e9
      for(let k=start[n]*2;k<start[n+1]*2;k+=2){const x=xy[k]*.1,z=xy[k+1]*.1;if(x<l)l=x;if(x>r)r=x;if(z<t)t=z;if(z>u)u=z}
      if(l-1.7<bx&&r+1.7>ax&&t-1.7<bz&&u+1.7>az){
        const b=data.building(n)
        const arch=opening(b),wall={poly:arch?.outline??(b.poly??=outline(b[0])),b,arch,l,t,r,u}
        if(arch)(c.covered??=[]).push(wall)
        c.walls.push(wall)
      }
    }
    for(const w of solid.get(key(ti,tj))??[])if(w.box[0]<bx&&w.box[2]>ax&&w.box[1]<bz&&w.box[3]>az){
      c.walls.push(w)
      if(w.poly.bankHeight)(c.coping??=[]).push(w)
    }
    for(const n of ways(ti,tj)){
      const s=lane(n),r=REACH+s.w/2
      if(Math.min(s.a[0],s.b[0])-r<bx&&Math.max(s.a[0],s.b[0])+r>ax&&Math.min(s.a[1],s.b[1])-r<bz&&Math.max(s.a[1],s.b[1])+r>az)c.lanes.push(s)
    }
    return c
  }
  const here=(x,z)=>cell(floor(x),floor(z))
  // A road across a river is a bridge.
  const bridge=(x,z)=>{const hit=nearest(x,z);return !!hit&&hit.d<hit.lane.w/2-.1}
  // House bounds come from the cell scan. Solids already include a
  // 1.7 m margin. Cut-throughs have independent edges, so test in full.
  const outside=(w,x,z,r)=>!w.arch&&(x+r<w.l||x-r>w.r||z+r<w.t||z-r>w.u||w.poly.enabled&&!w.poly.enabled())
  function inside(x,z,r=0,exclude=null,player=false){
    const walls=here(x,z).walls
    for(let k=0;k<walls.length;k++){
      const wall=walls[k]
      if(outside(wall,x,z,r))continue
      const {poly:ring,b,water,arch}=wall
      if(water||player&&ring.channelOnly||b===exclude||exclude&&b[6]===exclude[6]&&b[6]!==undefined)continue
      const poly=arch?arch.edges:ring
      let inPoly=false
      for(let i=0,j=poly.length-1;i<poly.length;j=i,i+=arch?2:1){
        if(arch)j=i+1
        const ax=poly[i][0],az=poly[i][1],bx=poly[j][0],bz=poly[j][1]
        if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)inPoly=!inPoly
        if(r){
          const dx=bx-ax,dz=bz-az
          const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
          if((ax+dx*t-x)**2+(az+dz*t-z)**2<r*r)return true
        }
      }
      if(inPoly)return true
    }
    return false
  }
  const nearest=(x,z,allowed)=>search(here(x,z).lanes,x,z,allowed)
  function onRoad(x,z,margin,all=false,except=null){
    const list=here(x,z).lanes
    for(let i=0;i<list.length;i++){
      const l=list[i]
      if(l===except)continue
      if(all){if(l.k<2&&l.w<6&&!l.k)continue}
      else if(l.k<2&&l.w<6)continue
      const u=x-l.a[0],v=z-l.a[1]
      const t=Math.min(1,Math.max(0,(u*l.dx+v*l.dz)/l.d2))
      const dx=u-t*l.dx,dz=v-t*l.dz,lim=l.w*.5+margin
      if(dx*dx+dz*dz<lim*lim)return true
    }
    return false
  }
  // Closest lane at any distance, for the middle of big open grounds.
  function closest(x,z,allowed){
    let best=nearest(x,z,allowed)
    if(best&&best.d<REACH)return best
    const i=tile(x),j=tile(z)
    for(let r=0;r<Math.max(ta,tb)&&!(best&&best.d<=(r-1)*TILE);r++)for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v+=Math.abs(u)===r?1:Math.max(1,2*r)){
      const hit=search(Array.from(ways(i+u,j+v),lane),x,z,allowed)
      if(hit&&(!best||hit.d<best.d))best=hit
    }
    return best
  }
  function search(list,x,z,allowed){
    let best=null,dist=Infinity,t
    for(const lane of list){
      if(allowed&&!allowed(lane))continue
      const {a,dx,dz,d2}=lane
      const projection=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/d2))
      const d=(x-a[0]-dx*projection)**2+(z-a[1]-dz*projection)**2
      if(d<dist){best=lane;dist=d;t=projection}
    }
    return best?{lane:best,d:Math.sqrt(dist),t}:null
  }
  const nearOpening=(x,z)=>coveredTiles.has(key(tile(x),tile(z)))
  function ceiling(x,z){
    if(!nearOpening(x,z))return null
    const list=here(x,z).covered
    let low=null
    if(list)for(const {poly,arch} of list)if(within(poly,x,z)){
      const h=arch.clearance?arch.clearance(x,z):arch.low
      if(low===null||h<low)low=h
    }
    return low
  }
  // Raised ground of the hand-built places: stairs, terraces, hills. Null on the flat.
  const floors=places.filter(p=>p.floor)
  function raised(x,z){
    let top=null
    for(const p of floors){
      if(Math.abs(x-p.at[0])>p.radius||Math.abs(z-p.at[1])>p.radius)continue
      const h=p.floor(x,z)
      if(h!==null&&h!==undefined&&(top===null||h>top))top=h
    }
    // Reserve covered street space from prop placement at street grade.
    return top===null&&ceiling(x,z)!==null?0:top
  }
  function level(x,z){
    const v=nearest(x,z),h=v&&v.d<v.lane.w/2+.03?.035+v.lane.k*.022:.002,up=raised(x,z)
    return up===null?h:Math.max(h,up)
  }
  // Move a circle out of every wall it overlaps. Null when there is no room.
  // Only the player can wade or drive into open water. On foot, treat
  // retaining walls as steps and allow jumping over marked parapets.
  function push(x,z,r,player=null){
    for(let pass=0;pass<5;pass++){
      let worst=1e-6,mx=0,mz=0,dry
      for(const wall of here(x,z).walls){
        if(outside(wall,x,z,r))continue
        if(player&&(wall.water||wall.poly.channelOnly))continue
        if(player==='vault'&&(wall.poly.rail||wall.poly.bankHeight)||player==='climb'&&wall.poly.bankHeight)continue
        const {poly:ring,water,arch}=wall
        const poly=arch?arch.edges:ring
        let inPoly=false,best=Infinity,px=0,pz=0
        for(let i=0,j=poly.length-1;i<poly.length;j=i,i+=arch?2:1){
          if(arch)j=i+1
          const ax=poly[i][0],az=poly[i][1],bx=poly[j][0],bz=poly[j][1],dx=bx-ax,dz=bz-az
          if(az>z!==bz>z&&x<dx*(z-az)/dz+ax)inPoly=!inPoly
          const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
          const u=ax+dx*t,v=az+dz*t,d=(u-x)**2+(v-z)**2
          if(d<best){best=d;px=u;pz=v}
        }
        const d=Math.sqrt(best),need=inPoly?r+d:r-d
        if(need<=worst)continue
        if(water&&(dry??=bridge(x,z)||raised(x,z)>.3))continue
        // Exactly on an edge there is no unique outward direction.
        // Refuse this move instead of reporting the full circle clear.
        if(d<1e-9)return null
        const k=(inPoly?1:-1)*need/d
        worst=need;mx=(px-x)*k;mz=(pz-z)*k
      }
      if(worst<=1e-6)return [x,z]
      x+=mx;z+=mz
    }
    return null
  }
  // Heights for flying. The hand-built places hand in what they drew, as the top of
  // every 2 m square, so spires and roofs are where they look to be.
  const CELL=2,peaks=new Map(),skip=id=>places.includes(id)
  let summit=30
  for(let n=0;n<count;n++)if(!data.hidden(n)&&data.tops[n]*.1>summit)summit=data.tops[n]*.1
  function peak(i,j,y){const k=(i+20000)*65536+j+20000;if(y>(peaks.get(k)??1))peaks.set(k,y);if(y>summit)summit=y}
  // `xyz` holds triangles, `step` numbers per corner.
  function shapeOf(data,step){
    // An unfinished Batch still holds its growing stream.
    const xyz=data.buffer instanceof Float32Array?data.buffer:data
    for(let n=0;n+step*3<=data.length;n+=step*3){
      const ax=xyz[n],ay=xyz[n+1],az=xyz[n+2],bx=xyz[n+step],by=xyz[n+step+1],bz=xyz[n+step+2],cx=xyz[n+step*2],cy=xyz[n+step*2+1],cz=xyz[n+step*2+2]
      const high=Math.max(ay,by,cy);if(high<1)continue
      const i0=Math.floor(Math.min(ax,bx,cx)/CELL),i1=Math.floor(Math.max(ax,bx,cx)/CELL),j0=Math.floor(Math.min(az,bz,cz)/CELL),j1=Math.floor(Math.max(az,bz,cz)/CELL)
      if(i1-i0<2&&j1-j0<2){for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)peak(i,j,high);continue}
      const area=(bx-ax)*(cz-az)-(cx-ax)*(bz-az)
      if(Math.abs(area)<.01){
        // An upright wall: follow its foot.
        const far=[[ax,az],[bx,bz],[cx,cz]],[p,q]=Math.hypot(ax-bx,az-bz)>Math.hypot(ax-cx,az-cz)?[far[0],far[1]]:[far[0],far[2]],m=Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/CELL)
        for(let k=0;k<=m;k++)peak(Math.floor((p[0]+(q[0]-p[0])*k/(m||1))/CELL),Math.floor((p[1]+(q[1]-p[1])*k/(m||1))/CELL),high)
        continue
      }
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
        const x=(i+.5)*CELL,z=(j+.5)*CELL,u=((x-ax)*(cz-az)-(cx-ax)*(z-az))/area,v=((bx-ax)*(z-az)-(x-ax)*(bz-az))/area
        if(u>-.05&&v>-.05&&u+v<1.05)peak(i,j,ay+(by-ay)*u+(cy-ay)*v)
      }
    }
  }
  const peakAt=(x,z)=>peaks.get((Math.floor(x/CELL)+20000)*65536+Math.floor(z/CELL)+20000)??null
  const within=(poly,x,z)=>{
    let odd=false
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j]
      if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd
    }
    return odd
  }
  // Estimate an untagged roof with the same plan as its visible walls.
  // Compute only for flight queries, never for pedestrians or water.
  function wallHeight(b,arch){
    if(arch)return arch.top
    if(!b.poly||b[3]||b[4]||b[6]<0)return b[2]*.1
    return b.visualHeight??=plan(b,b.poly).h
  }
  // Highest roof over a point, null over open ground.
  function roof(x,z){
    let top=peakAt(x,z)
    for(const {poly,b,water,arch} of here(x,z).walls){
      if(water||skip(b))continue
      const h=wallHeight(b,arch)
      if(h>(top??0)&&within(poly,x,z))top=h
    }
    return top
  }
  // Moves a circle at height `y` out of whatever is taller. Null when nothing is in the
  // way, false when there is no room.
  function hit(x,z,y,r){
    if(y>=summit)return null
    let hurt=false
    for(let pass=0;pass<6;pass++){
      let worst=1e-6,mx=0,mz=0
      for(let i=floor(x-r);i<=floor(x+r);i++)for(let j=floor(z-r);j<=floor(z+r);j++)for(const {poly:ring,b,water,arch} of cell(i,j).walls){
        if(water||skip(b)||(wallHeight(b,arch))<=y)continue
        // Too wide for any archway: an aircraft meets the building as a whole.
        const below=arch&&r<1.5&&y<(arch.clearance?arch.clearance(x,z):arch.low),poly=below?arch.edges:ring
        let best=Infinity,px=0,pz=0
        let into=false
        for(let m=0,n=poly.length-1;m<poly.length;n=m,m+=below?2:1){
          if(below)n=m+1
          const ax=poly[m][0],az=poly[m][1],dx=poly[n][0]-ax,dz=poly[n][1]-az
          if(az>z!==poly[n][1]>z&&x<dx*(z-az)/dz+ax)into=!into
          const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),u=ax+dx*t,v=az+dz*t,d=(u-x)**2+(v-z)**2
          if(d<best){best=d;px=u;pz=v}
        }
        const d=Math.sqrt(best),need=into?r+d:r-d
        if(need<=worst||d<1e-9)continue
        const k=(into?1:-1)*need/d
        worst=need;mx=(px-x)*k;mz=(pz-z)*k
      }
      if(peaks.size)for(let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++)for(let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++){
        const top=peaks.get((i+20000)*65536+j+20000)
        if(top===undefined||top<=y+.05)continue
        const u=x-Math.max(i*CELL,Math.min(i*CELL+CELL,x)),v=z-Math.max(j*CELL,Math.min(j*CELL+CELL,z)),d=Math.hypot(u,v)
        if(d>=r)continue
        const cx=x-(i+.5)*CELL,cz=z-(j+.5)*CELL,l=Math.hypot(cx,cz)||1,need=d?r-d:r+CELL*.5
        if(need<=worst)continue
        worst=need;mx=(d?u/d:cx/l)*need;mz=(d?v/d:cz/l)*need
      }
      if(worst<=1e-6)return hurt?[x,z]:null
      hurt=true;x+=mx*1.0005;z+=mz*1.0005
    }
    return false
  }
  const wet=(x,z)=>here(x,z).walls.some(w=>w.water&&within(w.poly,x,z))
  return {column,bankWall,addSurface,nearest,closest,onRoad,inside,push,level,raised,opening,nearOpening,ceiling,places,roof,hit,shapeOf,wet,
    // Roads whose middle lies in a 64 m tile.
    lanesIn:(i,j)=>Array.from(homes(i,j),lane),laneCount:total,lane,
    closedIn:(i,j)=>closed.get(key(i,j))??[]}
}
