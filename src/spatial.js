/*city*/import {pokhara} from './city.js'
import {waterOf} from './pokhara/waters.js'
/*end*/import {waterColumn} from './water-depth.js'
import {compoundSolids} from './compounds.js'
import {passages as crossings} from './houses-crossings.js'
import {passage} from './houses-passages.js'
import {plan} from './houses-plan.js'
import {worn} from './streets-wear.js'
import {roofRooms,topAt,above} from './houses-rooms.js'
import {TILE} from './valley.js'
import {low} from './low-walls-map.js'
import {footWays} from './foot-ways.js'
import {REACH,tileTables} from './open-tables.js'
// A lane can miss a building by centimetres and still have no room
// between its neighbours. Recess the ground floor under the original
// footprint. The renderer and collision index share these same arcades.
// INSIDES: a gateway where no street is mapped, as an archway along its own short line.
const gateway=(a,b,w)=>{const dx=b[0]-a[0],dz=b[1]-a[1];return {a,b,dx,dz,d2:dx*dx+dz*dz,w,k:0,name:'',from:-1,to:-1,id:-1,way:0,road:-1}}
const passages=/*city*/globalThis.POKHARA?crossings:/*end*/{...crossings,
  // From the square through the north range to the forecourt of the Hanuman gate, which
  // the mapped houses close off on every side.
  122899:[gateway([-206.5,160.4],[-208.9,172.2],2.6)],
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
  let self
  const size=16,key=(i,j)=>(i+4096)*8192+j+4096
  const floor=a=>Math.floor(a/size),tile=a=>Math.floor(a/TILE)
  const {nodes,roads,xy,start,count}=data
  // Hidden buildings make room for the hand-built ones.
  for(const p of places){
    const seeds=new Set((p.ids??[]).map(id=>id%65521)),r=/*city*/p.reach??/*end*/p.radius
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
    return made[n]={a,b,dx,dz,d2:dx*dx+dz*dz,w,k/*city*/:globalThis.POKHARA&&w===10&&pokhara.oldLanes.includes(name)?1:k/*end*/,name,from,to,id:n,way,road:segRoad[n]}
  }
  // Low walls and benches a jump gets over: solid to a walker beside them, ground to one
  // whose feet are high enough. `low` is the height of the top.
  const sills=[]
  for(const p of places)if(low[p.name]){
    const list=low[p.name],polys=[]
    for(let i=0;i<list.length;i+=2)if(p.solids[list[i]]){const poly=p.solids[list[i]];poly.low=list[i+1]/100;polys.push(poly)}
    sills.push({at:p.at,radius:p.radius,polys})
  }
  // Water and the solid parts of the hand-built places, by tile.
  const solid=new Map()
  function block(poly,wall){
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]),box=[Math.min(...xx)-1.7,Math.min(...zz)-1.7,Math.max(...xx)+1.7,Math.max(...zz)+1.7]
    for(let i=tile(box[0]);i<=tile(box[2]);i++)for(let j=tile(box[1]);j<=tile(box[3]);j++){
      const k=key(i,j);if(!solid.has(k))solid.set(k,[]);solid.get(k).push({poly,box,l:box[0],t:box[1],r:box[2],u:box[3],low:poly.low,...wall})
    }
  }
  const outline=ring=>Array.from({length:ring.length/2},(_,i)=>[ring[i*2]*.1,ring[i*2+1]*.1])
  // The sparse table avoids intersecting 248k houses with all nearby roads
  // at startup. Only crossed buildings ever need a second outline.
  const openings=new Map(),coveredTiles=new Set(),foot=data.footWays??footWays(data)
  for(const id of [...Object.keys(passages),...foot.keys()]){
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
    const n=b[6],ids=passages[n]??(foot.has(n)?[]:null)
    if(!ids)return
    if(!openings.has(n)){
      // At these bends the jamb continues past the node. Leave room
      // for a scooter to straighten before its rear wheel enters.
      const lanes=ids.filter(id=>id.a||id<total).map(id=>id.a?id:
        /*city*/!globalThis.POKHARA&&(/*end*/id===2681||id===102171/*city*/)/*end*/?{...lane(id),approach:2.6}:lane(id))
      const arch=passage(b,b.poly??=outline(b[0]),foot.has(n)?lanes.concat(foot.get(n)):lanes)
      // The boundary can have multiple disjoint loops. Iterate independent
      // pairs instead of joining them with invisible solid edges.
      if(arch)arch.edges=arch.walls.flatMap(([a,b])=>[a,b])
      openings.set(n,arch)
    }
    return openings.get(n)
  }
  // The dry route planner, crowds and traffic still treat water as solid.
  data.shapes.forEach(([kind,ring],shape)=>{if(kind===1)block(outline(ring),{water:true,shape/*city*/,body:globalThis.POKHARA?waterOf(data,shape):undefined/*end*/})})
  function addSurface(ring,body){
    const poly=Array.from({length:ring.length/2},(_,i)=>[ring[i*2],ring[i*2+1]])
    block(poly,{water:true,body});invalidate()
    return ()=>{
      for(const [k,list] of solid)if(list.some(w=>w.poly===poly))solid.set(k,list.filter(w=>w.poly!==poly))
      invalidate()
    }
  }
  const bankWall=(x,z,c=here(x,z))=>c.coping?.find(w=>within(w.poly,x,z))?.poly.bankHeight
  // Swimmers follow the nearest lane at a junction. A neighbouring bridge
  // can keep dry traffic out of the water without covering that swimmer.
  const onDeck=(x,z)=>{const hit=nearest(x,z);return !!hit&&hit.d<hit.lane.w/2-.1}
  function column(x,z){
    const c=here(x,z)
    return bankWall(x,z,c)/*city*/||globalThis.POKHARA&&c.walls.some(w=>w.water)&&raised(x,z)<0/*end*/?null:waterColumn(c,x,z,onDeck,raised)
  }
  for(const p of places)for(const poly of p.solids??[])block(poly,{b:p})
  // Covered ways through the hand-built places (`vaults`): only the height of the ceiling.
  const vaults=places.flatMap(p=>p.vaults??[]).map(({poly,low})=>{
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]),l=Math.min(...xx),t=Math.min(...zz),r=Math.max(...xx),u=Math.max(...zz)
    for(let i=tile(l-16);i<=tile(r+16);i++)for(let j=tile(t-16);j<=tile(u+16);j++)coveredTiles.add(key(i,j))
    return {poly,arch:{low},l,t,r,u}
  })
  for(const b of data.extras())block(outline(b[0]),{b})
  if(compounds)compoundSolids(block)
  // INSIDES (src/insides): places one walks into. `opens` are points in footprints that
  // stop being solid; the pillars and walls inside take over.
  const entered=new Set(),insides=[]
  function enter(list){
    for(const p of list){
      for(const [x,z] of p.opens)for(const w of here(x,z).walls)if(!w.water&&within(w.arch?.outline??w.poly,x,z)){
        if(w.b?.[6]>=0)entered.add(w.b[6])
        else entered.add(w.poly)
      }
      for(const poly of p.solids)block(poly,{b:p})
      floors.push(p);insides.push(p)
    }
    invalidate()
  }
  const room=(x,z)=>{
    let low=null
    for(const p of insides)if(Math.abs(x-p.at[0])<=p.radius&&Math.abs(z-p.at[1])<=p.radius)
      for(const r of p.rooms)if((low===null||r.y<low)&&r.has(x,z))low=r.y
    return low
  }
  // Two generations: what was used lately survives when the store is full, so no picture
  // has to work out the whole neighbourhood again. The last cell is asked for most often.
  let cells=new Map(),older=new Map(),lastId=-1,lastCell=null
  function invalidate(){cells.clear();older.clear();lastId=-1;lastCell=null}
  function cell(i,j){
    const id=key(i,j)
    if(id===lastId)return lastCell
    let c=cells.get(id)
    if(c){lastId=id;return lastCell=c}
    if(cells.size>4500){older=cells;cells=new Map()}
    c=older.get(id)
    if(c){cells.set(id,c);lastId=id;return lastCell=c}
    c={walls:[],lanes:[]};cells.set(id,c)
    const ax=i*size,az=j*size,bx=ax+size,bz=az+size,ti=Math.floor(ax/TILE),tj=Math.floor(az/TILE)
    for(const n of houses(ti,tj)){
      if(data.hidden(n))continue
      let l=1e9,t=1e9,r=-1e9,u=-1e9
      for(let k=start[n]*2;k<start[n+1]*2;k+=2){const x=xy[k]*.1,z=xy[k+1]*.1;if(x<l)l=x;if(x>r)r=x;if(z<t)t=z;if(z>u)u=z}
      if(l-1.7<bx&&r+1.7>ax&&t-1.7<bz&&u+1.7>az){
        const b=data.building(n)
        const open=entered.has(n) // INSIDES: walked into, still there for aircraft
        const arch=opening(b),wall={open,poly:arch?.outline??(b.poly??=outline(b[0])),b,arch,l,t,r,u}
        if(arch)(c.covered??=[]).push(wall)
        c.walls.push(wall)
      }
    }
    for(const v of vaults)if(v.l<bx&&v.r>ax&&v.t<bz&&v.u>az)(c.covered??=[]).push(v)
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
  // A road across a river is a bridge. Ask every lane: where two meet, the wider one also
  // carries a point that is closer to the middle of the other.
  const bridge=(x,z)=>here(x,z).lanes.some(({a,dx,dz,d2,w})=>{
    const u=x-a[0],v=z-a[1],t=Math.min(1,Math.max(0,(u*dx+v*dz)/d2))
    return (u-dx*t)**2+(v-dz*t)**2<(w/2-.1)**2
  })
  // House bounds come from the cell scan. Solids already include a
  // 1.7 m margin. Cut-throughs have independent edges, so test in full.
  const outside=(w,x,z,r,foot=0)=>w.open||!w.arch&&(x+r<w.l||x-r>w.r||z+r<w.t||z-r>w.u||entered.has(w.poly)||w.poly.enabled&&!w.poly.enabled(foot))
  function inside(x,z,r=0,exclude=null,foot=0,player=false){
    const walls=here(x,z).walls
    for(let k=0;k<walls.length;k++){
      const wall=walls[k]
      if(outside(wall,x,z,r,foot)||wall.low<=foot)continue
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
  const around=[]
  function closest(x,z,allowed){
    let best=nearest(x,z,allowed)
    if(best&&best.d<REACH)return best
    const i=tile(x),j=tile(z)
    for(let r=0;r<Math.max(ta,tb)&&!(best&&best.d<=(r-1)*TILE);r++)for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v+=Math.abs(u)===r?1:Math.max(1,2*r)){
      const ids=ways(i+u,j+v)
      if(!ids.length)continue
      around.length=0
      for(let k=0;k<ids.length;k++)around.push(lane(ids[k]))
      const hit=search(around,x,z,allowed)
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
  const nearOpening=(x,z)=>coveredTiles.has(key(tile(x),tile(z)))||insides.length>0&&room(x,z)!==null
  function ceiling(x,z){
    if(insides.length){const low=room(x,z);if(low!==null)return low}
    if(!nearOpening(x,z))return null
    const list=here(x,z).covered
    let low=null
    if(list)for(const {poly,arch} of list)if(within(poly,x,z)){
      const h=arch.clearance?arch.clearance(x,z):arch.low
      if(low===null||h<low)low=h
    }
    return low
  }
  // On a doorway for people: `side` metres off its middle, and up to `more` past the end
  // at the street. Under the house it is too narrow for anything with wheels.
  function doorway(x,z,side,more){
    const list=nearOpening(x,z)&&here(x,z).covered
    if(list)for(const {arch} of list)if(arch.ways)for(const {a,dx,dz,d2} of arch.ways){
      const u=x-a[0],v=z-a[1],d=Math.sqrt(d2),t=(u*dx+v*dz)/d
      if(t>Math.min(0,-more)&&t<d+more&&Math.abs(u*dz-v*dx)<side*d)return true
    }
    return false
  }
  const onlyFeet=(x,z)=>doorway(x,z,.8,-.6)
  // Raised ground of the hand-built places: stairs, terraces, hills. Null on the flat.
  const floors=places.filter(p=>p.floor)
/*city*/  // Pokhara: a place's `deep` part holds ground below the street (src/pokhara/seti.js, cave.js).
  // With the height `y` of who asks, a cave under a street and the street over it are told apart.
  const deep=[...new Set(places.flatMap(p=>p.deep??[]))]
/*end*/  function raised(x,z,foot,r=0,reach=0){
    let top=null
/*city*/    for(const d of deep){
      const h=d.floor?.(x,z,foot)
      if(h!==null&&h!==undefined&&(top===null||h>top))top=h
    }
/*end*/    for(const p of floors){
      if(Math.abs(x-p.at[0])>p.radius||Math.abs(z-p.at[1])>p.radius)continue
      const h=p.floor(x,z,foot)
      if(h!==null&&h!==undefined&&(top===null||h>top))top=h
    }
    for(const {at,radius,polys} of sills)if(Math.abs(x-at[0])<=radius&&Math.abs(z-at[1])<=radius)
      for(const poly of polys)if(poly.low>(top??0)&&(within(poly,x,z)||r&&poly.low<=foot+reach&&banks(poly,x,z,r)))top=poly.low
    // Reserve covered street space from prop placement at street grade, and the way in and
    // out of a doorway: no stall, bike or pot in front of it.
    return top===null&&(ceiling(x,z)!==null||doorway(x,z,1.1,1.2))?0:top
  }
  // The surface underfoot: the street with its humps, the slabs of the drain beside a lane
  // (streets-wear.js), else the ground.
  function level(x,z,foot){
    const v=nearest(x,z),up=raised(x,z,foot)
    let h=.002
    if(v&&v.d<v.lane.w/2+.52){
      const l=v.lane,road=v.d<l.w/2+.03
      const over=l.k===1||l.k===2?worn(l,self,v.t*Math.sqrt(l.d2),((z-l.a[1])*l.dx-(x-l.a[0])*l.dz)/Math.sqrt(l.d2)):null
      if(road||over!==null)h=.035+l.k*.022+(over??0)
    }
    return /*city*/globalThis.POKHARA&&up<0?up:/*end*/up===null?h:Math.max(h,up)
  }
  // A river's outline has hundreds of corners. For each 16 m row: the edges that cross it, or
  // pass within ROOM of it. That is all it takes to tell dry ground from wet.
  const ROOM=2.5
  function rowOf(ring,z){
    if(!ring.rows){
      const rows=ring.rows=new Map()
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const a=ring[i][1],b=ring[j][1]
        for(let k=floor(Math.min(a,b)-ROOM);k<=floor(Math.max(a,b)+ROOM);k++){
          const list=rows.get(k)
          if(list)list.push(ring[i],ring[j]);else rows.set(k,[ring[i],ring[j]])
        }
      }
    }
    return ring.rows.get(floor(z))
  }
  // True in the water, or with an edge closer than r (r up to ROOM).
  function banks(ring,x,z,r){
    const row=rowOf(ring,z)
    if(!row)return false
    let odd=false
    for(let i=0;i<row.length;i+=2){
      const a=row[i],b=row[i+1],ax=a[0],az=a[1],dx=b[0]-ax,dz=b[1]-az
      if(az>z!==b[1]>z&&x<dx*(z-az)/dz+ax)odd=!odd
      if(r){
        const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),u=ax+dx*t-x,v=az+dz*t-z
        if(u*u+v*v<r*r)return true
      }
    }
    return odd
  }
  // Move a circle out of every wall it overlaps. Null when there is no room.
  // Feet at height `y` (steps already added) that came from u,v pass over a low wall, and
  // are never caught by its edge on the way down.
  // Only the player can wade or drive into open water. On foot, treat
  // retaining walls as steps and allow jumping over marked parapets.
  function push(x,z,r,foot=0,player=null,y=-1,fu,fv){
    for(let pass=0;pass<5;pass++){
      let worst=1e-6,mx=0,mz=0,dry
      for(const wall of here(x,z).walls){
        if(outside(wall,x,z,r,foot)||wall.low<=y)continue
        if(player&&(wall.water||wall.poly.channelOnly))continue
        if(player==='vault'&&(wall.poly.rail||wall.poly.bankHeight)||player==='climb'&&wall.poly.bankHeight)continue
        const {poly:ring,water,arch}=wall
        // Beside a river only the banks of this row can be near enough to matter.
        if(water&&ring.length>48&&r<=ROOM&&(!banks(ring,x,z,r)||(dry??=bridge(x,z)||raised(x,z)>.3)))continue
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
        if(wall.low&&y>=0&&!inPoly&&(fu-px)**2+(fv-pz)**2<Math.min(r*r,best)+1e-9)continue
        if(water&&(dry??=bridge(x,z)||raised(x,z)>.3/*city*/||deep.length&&raised(x,z)!==null/*end*/))continue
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
  const LOFT=3.6,CELL=2,peaks=new Map(),skip=id=>id?.inside===true||places.includes(id)
  let summit=30
  for(let n=0;n<count;n++)if(!data.hidden(n)&&data.tops[n]*.1>summit)summit=data.tops[n]*.1
  // An estimated storey more (houses-plan.js), and a room on top of it.
  summit+=2.6+LOFT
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
  // Rooms, stair towers and lift housings on the terrace, as drawn. Worked out for one
  // building the first time a flight or somebody on a roof comes near it, then kept.
  const flat=[]
  function rooms(b,arch){
    if(!(b?.[6]>=0))return flat
    return b.rooms??=roofRooms(b,b.poly??=outline(b[0]),arch?.info??plan(b,b.poly),arch)
  }
  // Highest roof of a house or a place over a point, null over open ground. What stands on
  // the terrace is left out: enough for a wire, and nothing has to be worked out.
  function deck(x,z,walls=here(x,z).walls){
    let top=peakAt(x,z)
    for(let i=0;i<walls.length;i++){
      const w=walls[i],{poly,b,arch}=w
      if(w.water||!arch&&(x<w.l||x>w.r||z<w.t||z>w.u)||skip(b))continue
      const h=wallHeight(b,arch)
      if(h>(top??0)&&within(poly,x,z))top=h
    }
    return top
  }
  // Highest roof over a point with what stands on it, null over open ground. Somebody whose
  // feet are at height `foot` can stand under the eaves of a roof room, but not in its walls.
  function roof(x,z,foot=Infinity){
    const walls=here(x,z).walls
    let top=deck(x,z,walls)
    for(let i=0;i<walls.length;i++){
      const {b,arch,l,t,r,u}=walls[i]
      if(x<l-.5||x>r+.5||z<t-.5||z>u+.5)continue
      const list=rooms(b,arch)
      for(let j=0;j<list.length;j++){
        const o=list[j]
        if(x<o.l||x>o.r||z<o.t||z>o.u||o.top<=(top??0))continue
        if(within(foot+1.2<o.under?o.wall:o.eave,x,z))top=Math.max(top??0,topAt(o,x,z))
      }
    }
    return top
  }
  // Moves a circle at height `y` out of whatever is taller. Null when nothing is in the
  // way, false when there is no room. An aircraft can name the circles of its `body` as
  // [east, south, radius, height of its underside]: a rotor passes over a low stair tower on
  // the terrace, the cabin and the tail do not.
  function hit(x,z,y,r,body){
    if(y>=summit)return null
    let hurt=false,worst,mx,mz
    function meet(x,z,r,poly,step){
      let best=Infinity,px=0,pz=0
      let into=false
      for(let m=0,n=poly.length-1;m<poly.length;n=m,m+=step){
        if(step===2)n=m+1
        const ax=poly[m][0],az=poly[m][1],dx=poly[n][0]-ax,dz=poly[n][1]-az
        if(az>z!==poly[n][1]>z&&x<dx*(z-az)/dz+ax)into=!into
        const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),u=ax+dx*t,v=az+dz*t,d=(u-x)**2+(v-z)**2
        if(d<best){best=d;px=u;pz=v}
      }
      const d=Math.sqrt(best),need=into?r+d:r-d
      if(need<=worst||d<1e-9)return
      const k=(into?1:-1)*need/d
      worst=need;mx=(px-x)*k;mz=(pz-z)*k
    }
    for(let pass=0;pass<6;pass++){
      worst=1e-6;mx=mz=0
      for(let i=floor(x-r);i<=floor(x+r);i++)for(let j=floor(z-r);j<=floor(z+r);j++)for(const wall of cell(i,j).walls){
        const {poly:ring,b,water,arch}=wall
        if(water||!arch&&(x+r<wall.l-.5||x-r>wall.r+.5||z+r<wall.t-.5||z-r>wall.u+.5)||skip(b))continue
        const height=wallHeight(b,arch)
        // Too wide for any archway: an aircraft meets the building as a whole.
        const below=arch&&height>y&&r<1.5&&y<(arch.clearance?arch.clearance(x,z):arch.low)
        if(height>y)meet(x,z,r,below?arch.edges:ring,below?2:1)
        // Under the arch the rooms on the roof are far above.
        if(!below&&height+LOFT>y)for(const o of rooms(b,arch)){
          if(body){
            for(const [u,v,w,lift] of body)if(o.top>y+lift)meet(x+u,z+v,w,above(o,y+lift),1)
          }else if(o.top>y)meet(x,z,r,above(o,y),1)
        }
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
  function wet(x,z){
    const walls=here(x,z).walls
    for(let i=0;i<walls.length;i++){
      const w=walls[i]
      if(w.water&&x>=w.l&&x<=w.r&&z>=w.t&&z<=w.u&&(w.poly.length>48?banks(w.poly,x,z,0):within(w.poly,x,z)))return /*city*/!(globalThis.POKHARA&&raised(x,z)>.3)&&/*end*/true
    }
    return false
  }
  // Multi-storey sites must be available before saved positions are restored.
  const interiors=places.flatMap(p=>p.interior??[])
  if(interiors.length)enter(interiors)
  const interior=(x,z)=>interiors.find(p=>Math.abs(x-p.at[0])<p.radius&&Math.hypot(x-p.at[0],z-p.at[1])<p.radius)
  return self={/*city*/deep,carve:deep.find(d=>d.carve)&&((b,i,j,span)=>deep.find(d=>d.carve).carve(b,deep,i,j,span)),/*end*/column,bankWall,addSurface,enter,room,interior,interiors,nearest,closest,onRoad,inside,push,level,raised,opening,nearOpening,ceiling,places,roof,deck,hit,shapeOf,wet,
    // Roads whose middle lies in a 64 m tile.
    lanesIn:(i,j)=>Array.from(homes(i,j),lane),laneCount:total,lane,segments:{segRoad,segAt,roads},
    onlyFeet,
    closedIn:(i,j)=>closed.get(key(i,j))??[]}
}
