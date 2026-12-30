import {city as region,lake} from './city.mjs'
// Turns the downloaded OpenStreetMap area into data/valley.bin.
//   node scripts/prepare.mjs
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {field,network,pathTo} from '../src/navigation.js'
import {encode,TILE} from '../src/valley.js'
const load=name=>JSON.parse(readFileSync('research/'+name+'.json'))
const area=name=>JSON.parse(gunzipSync(readFileSync(region.osm+'/'+name))).elements
const core=lake?JSON.parse(gunzipSync(readFileSync(region.osm+'/roads.json.gz'))):load('core'),green=lake?null:load('green'),ghsl=lake?region:load('heights-valley')
const {origin,scale}=region
const project=p=>[Math.round((p.lon-origin[0])*scale[0]*100)/100,Math.round((origin[1]-p.lat)*scale[1]*100)/100]
const num=x=>parseFloat(String(x).replace(',','.'))||0
const [W,S,E,N]=ghsl.bounds
const LIMIT=region.bounds
const bounds=[(LIMIT[0]-origin[0])*scale[0],(origin[1]-LIMIT[3])*scale[1],(LIMIT[2]-origin[0])*scale[0],(origin[1]-LIMIT[1])*scale[1]].map(Math.round)
const wing=region.wing // former eastern edge and the north/south limits of east-*.json.gz
const within=([x,z])=>x>bounds[0]&&x<bounds[2]&&z>bounds[1]&&z<bounds[3]&&(!wing||x<wing[0]||z>wing[1]&&z<wing[2])
function grid(x,z){
  if(lake)return 6.2
  const lon=x/scale[0]+origin[0],lat=origin[1]-z/scale[1]
  return ghsl.rows[Math.floor((N-lat)/(N-S)*ghsl.rows.length)]?.[Math.floor((lon-W)/(E-W)*ghsl.rows[0].length)]||7
}
const widths={trunk:14,trunk_link:8,primary:14,primary_link:8,secondary:10,secondary_link:7,tertiary:6,tertiary_link:6,residential:4.5,unclassified:4,service:3.6,living_street:3,pedestrian:4,track:3,footway:2,path:1.65,steps:1.5,cycleway:2}
const main=/^(primary|secondary|tertiary)(_link)?$/,drive=/^(trunk|primary|secondary|tertiary)(_link)?$/
// Data for the old centre was downloaded first and is kept as it is, so the delivery
// route and the hand-built temples stay in place.
const seen=new Set(),groups=lake?[]:[[core.elements,true],[green.elements,true]]
for(const f of readdirSync(region.osm).filter(f=>/^(roads|ground|buildings-)/.test(f)).sort((a,b)=>/^roads/.test(b)-/^roads/.test(a)))groups.push([area(f),false])
if(!lake)for(const name of ['roads','buildings-00','buildings-01','buildings-10','buildings-11','ground'])groups.push([area('east-'+name+'.json.gz'),false])
const ids=new Map(),nodes=[],roads=[],buildings=[],shapes=[],trees=[]
const counts={closed:0,height:0,levels:0,either:0,highway:0,width:0}
const ring=(geometry,old)=>{
  const pts=[]
  for(const pt of geometry.slice(0,-1)){
    const [x,z]=project(pt).map(v=>Math.round(v*10)),l=pts.at(-1)
    if(!l||l[0]!==x||l[1]!==z)pts.push([x,z])
  }
  if(pts.length>1&&pts[0][0]===pts.at(-1)[0]&&pts[0][1]===pts.at(-1)[1])pts.pop()
  // Corners that move a wall by less than 12 cm only cost space.
  if(!old)for(let i=0;i<pts.length&&pts.length>4;){
    const a=pts.at(i-1),b=pts[i],c=pts[(i+1)%pts.length],d=Math.hypot(c[0]-a[0],c[1]-a[1])
    if(d&&Math.abs((c[0]-a[0])*(b[1]-a[1])-(b[0]-a[0])*(c[1]-a[1]))/d<1.2)pts.splice(i,1);else i++
  }
  return pts
}
const centre=pts=>[pts.reduce((s,p)=>s+p[0],0)/pts.length/10,pts.reduce((s,p)=>s+p[1],0)/pts.length/10]
const size=pts=>Math.abs(pts.reduce((s,p,i)=>{const q=pts[(i+1)%pts.length];return s+p[0]*q[1]-q[0]*p[1]},0))/200
const special=new Map([[183558418,3],[183562980,3],[1414600808,3],[1414593331,3],[169429518,2],[136526480,2],[185882281,2],[169429525,2]])
const blocked=['no','private','customers','permit','delivery','military']
function build(id,t,geometry,old){
  counts.closed++
  if(t.height)counts.height++
  if(t['building:levels'])counts.levels++
  if(t.height||t['building:levels'])counts.either++
  const pts=ring(geometry,old),c=centre(pts)
  if(pts.length<3||!old&&(size(pts)<3||!within(c)))return
  const floors=num(t['building:levels']),h=num(t.height)
  const source=h>=2.4&&h<90?2:floors>0&&floors<30?1:0
  const type=(lake?null:special.get(id))??(t.building==='temple'&&t.religion==='hindu'?1:0)
  // Sheds, garages and small huts are one storey whatever the area average says.
  const low=/^(shed|garage|garages|hut|roof|carport|toilets|kiosk|greenhouse|farm_auxiliary|cabin|guardhouse)$/.test(t.building)
  const tall=source===2?h:source===1?floors*3.1:low?2.8:!old&&size(pts)<34?Math.min(5.6,grid(...c)):grid(...c)
  // Explicit hero assets. A number of local temple tags describe only a plinth.
  const height=type?(id===1414600808?30:id===183558418?19:id===183562980?21:type===3?16:type===2?11:7):tall
  buildings.push({pts,c,height:Math.round(height*10),info:type|source<<2,seed:id%65521})
}
let clipped=0
// Join the pieces of an outline that is mapped as several ways.
const same=(a,b)=>a.lat===b.lat&&a.lon===b.lon
function outlines(members=[]){
  const left=members.filter(m=>m.role==='outer'&&m.geometry).map(m=>({ref:m.ref,geometry:m.geometry.filter(Boolean)})).filter(m=>m.geometry.length>1),out=[]
  while(left.length){
    const m=left.pop()
    for(let i=0;!same(m.geometry[0],m.geometry.at(-1))&&i<left.length;i++){
      const g=left[i].geometry,end=m.geometry.at(-1)
      if(!same(end,g[0])&&!same(end,g.at(-1)))continue
      m.geometry=[...m.geometry,...(same(end,g[0])?g:g.slice().reverse()).slice(1)];left.splice(i,1);i=-1
    }
    out.push(m)
  }
  return out
}
function ground(t){
  if(t.natural==='water'||t.waterway==='riverbank')return 1
  if(t.natural==='wood'||t.landuse==='forest')return 2
  if(['farmland','meadow','orchard','allotments','plant_nursery','farmyard'].includes(t.landuse)||t.natural==='scrub')return 3
  if(['pitch','playground'].includes(t.leisure))return 4
  if(t.leisure==='park'||t.leisure==='garden'||t.leisure==='common'||['grass','recreation_ground','cemetery','village_green'].includes(t.landuse))return 0
  return -1
}
for(const [list,old] of groups)for(const w of list){
  const t=w.tags??{},key=w.type+w.id
  if(seen.has(key))continue
  seen.add(key)
  if(w.type==='node'){if(t.natural==='tree')trees.push(project(w));continue}
  if(w.type==='relation'){
    // Only the outlines; courtyards stay closed.
    for(const m of outlines(w.members)){
      const g=m.geometry
      if(g.length<4||!same(g[0],g.at(-1))){clipped++;continue}
      if(t.building&&t.building!=='no'){if(!seen.has('way'+m.ref)){seen.add('way'+m.ref);build(m.ref,t,g,false)}}
      else if(ground(t)>=0&&(lake||!seen.has('way'+m.ref)))shapes.push([ground(t),ring(g,false).flat()])
    }
    continue
  }
  if(t.highway&&w.nodes){
    counts.highway++
    if(t.width)counts.width++
    if(['construction','proposed','rest_area','razed','platform','corridor'].includes(t.highway))continue
    const line=w.nodes.map((nodeId,i)=>{
      if(!ids.has(nodeId)){ids.set(nodeId,nodes.length);nodes.push(project(w.geometry[i]))}
      return ids.get(nodeId)
    })
    // Riders use the big roads even where walking is not allowed.
    const open=!blocked.includes(drive.test(t.highway)?t.access:t.foot||t.access)&&t.area!=='yes'
    const kind=['path','steps','footway','cycleway','bridleway'].includes(t.highway)?0:t.highway.startsWith('trunk')?3:main.test(t.highway)?2:1
    const single=t.oneway==='yes'||t.oneway==='1',back=t.oneway==='-1'
    // Each side of a divided road is mapped on its own, but often tagged with the full width.
    let width=Math.min(24,num(t.width)||(widths[t.highway]||3)*(!old&&(single||back)&&kind>1?.55:1))
    if(kind===3)width=single?Math.min(10.5,Math.max(7.5,width)):Math.min(16,Math.max(10,width))
    if(lake&&!t.width&&kind===1&&t.highway==='residential')width=5.2
    roads.push([width,(/ring ?road|चक्रपथ/i.test(t.name)&&kind===3?'Ring Road':(t['name:en']||t.name||'').trim()),kind,line,+open,single?1:back?-1:0])
  }
  if(!w.geometry||w.nodes&&(w.nodes.length<4||w.nodes[0]!==w.nodes.at(-1)))continue
  if(t.building&&t.building!=='no')build(w.id,t,w.geometry,old)
  // This intermittent outline marks the Seti flood bed, well above
  // the gorge's perennial stream. Retain its footprint as a grassy bench.
  else if(w.nodes&&ground(t)>=0)shapes.push([lake&&w.id===185481843?0:ground(t),ring(w.geometry,old).flat()])
}
// Rivers that are only mapped as a line get a plain channel of their usual width.
const rivers={Bagmati:28,Bishnumati:16,'Dhobi Khola':10}
const banks=shapes.filter(s=>s[0]===1)
const wet=(x,z)=>banks.some(([,r])=>{let on=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){if(r[i+1]>z*10!==r[j+1]>z*10&&x*10<(r[j]-r[i])*(z*10-r[i+1])/(r[j+1]-r[i+1])+r[i])on=!on}return on})
let channels=0
const waterways=new Set()
for(const file of lake?['ground.json.gz']:['ground.json.gz','east-ground.json.gz'])for(const w of area(file)){
  if(waterways.has(w.id))continue
  waterways.add(w.id)
  const t=w.tags??{}
  if(w.type!=='way'||!['river','stream','canal'].includes(t.waterway)||t.tunnel)continue
  const pts=w.geometry.map(project),half=(num(t.width)||(t.waterway==='river'?rivers[Object.keys(rivers).find(k=>(t['name:en']||t.name||'').includes(k))]??12:3))/2
  for(let i=1;i<pts.length;i++){
    const [a,b]=[pts[i-1],pts[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(d<.5||wet((a[0]+b[0])/2,(a[1]+b[1])/2)||!within(a)&&!within(b))continue
    const e=Math.min(half*.5,d*.5),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d,at=(p,s,f)=>[Math.round((p[0]-uz*s*half+ux*f)*10),Math.round((p[1]+ux*s*half+uz*f)*10)]
    shapes.push([1,[at(a,1,-e),at(b,1,e),at(b,-1,e),at(a,-1,-e)].flat()]);channels++
  }
}
// Buildings in tile order, so each tile is one run of the columns.
const [ti0,tj0]=[Math.floor(bounds[0]/TILE)-2,Math.floor(bounds[1]/TILE)-2],across=Math.ceil((bounds[2]-bounds[0])/TILE)+5
const tileOf=([x,z])=>(Math.floor(z/TILE)-tj0)*across+Math.floor(x/TILE)-ti0
for(const b of buildings)b.t=tileOf(b.c)
// Append the new survey. Even the tiles straddling the seam keep their
// original run and building numbers, followed by a second run at the end.
buildings.sort((a,b)=>wing&&((a.c[0]>=wing[0])-(b.c[0]>=wing[0]))||a.t-b.t)
const columns={nodes:[],trees:[],road:[],path:[],shape:[],edge:[],tiles:[],corners:[],ring:[],height:[],info:[],seed:[]}
const chain=(list,out)=>{let x=0,z=0;for(const p of list){const a=Math.round(p[0]*100),b=Math.round(p[1]*100);out.push(a-x,b-z);x=a;z=b}}
chain(nodes,columns.nodes);chain(trees,columns.trees)
const names=['',...new Set(roads.map(r=>r[1]).filter(Boolean))],nameId=new Map(names.map((n,i)=>[n,i]));let last=0
for(const [w,name,kind,line,open,way] of roads){
  columns.road.push(Math.round(w*100),nameId.get(name),kind|open<<3|(way+1)<<4,line.length,0)
  for(const id of line){columns.path.push(id-last);last=id}
}
const real=shapes.filter(s=>s[1].length>=6)
for(const [kind,r] of real){columns.shape.push(kind,r.length/2);let x=0,z=0;for(let i=0;i<r.length;i+=2){columns.edge.push(r[i]-x,r[i+1]-z);x=r[i];z=r[i+1]}}
let lastTile=0
for(let i=0;i<buildings.length;){
  const t=buildings[i].t;let j=i
  while(j<buildings.length&&buildings[j].t===t)j++
  columns.tiles.push(t-lastTile,j-i);lastTile=t
  for(;i<j;i++){
    const b=buildings[i];let x=(t%across+ti0)*TILE*10,z=(Math.floor(t/across)+tj0)*TILE*10
    columns.corners.push(b.pts.length);columns.height.push(b.height);columns.info.push(b.info);columns.seed.push(b.seed)
    for(const p of b.pts){columns.ring.push(p[0]-x,p[1]-z);x=p[0];z=p[1]}
  }
}
const stops=region.stops.map(id=>ids.get(id))
const graph=network(nodes,roads)
const lengths=stops.slice(1).map((s,i)=>field(graph,s).cost[stops[i]])
const route=stops.slice(1).flatMap((s,i)=>pathTo(field(graph,s),stops[i]).slice(i?1:0))
if(!lengths.every(Number.isFinite))throw new Error('No continuous delivery path')
const linked=field(graph,stops[1]).cost,ringRoad=roads.filter(r=>r[4]&&/ring ?road/i.test(r[1])&&r[2]===3)
const out=encode({origin,scale,bounds,wing,grid:[ti0,tj0,across],counts,names,stops,route,lengths,timestamp:core.osm3s.timestamp_osm_base,
  license:'© OpenStreetMap contributors, ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ .'+(lake?'':' Derived height estimates from EC JRC GHS-BUILT-H R2023A (2018), CC BY 4.0. Landmarks stylized.')},columns)
mkdirSync(region.packs,{recursive:true});writeFileSync(region.packs+'/valley.bin',out)
console.log({counts,lengths,routeNodes:route.length,buildings:buildings.length,roads:roads.length,nodes:nodes.length,linked:linked.reduce((n,c)=>n+Number.isFinite(c),0),
  ringRoad:ringRoad.length,ringLinked:ringRoad.filter(r=>Number.isFinite(linked[r[3][0]])).length,shapes:real.length,channels,clipped,trees:trees.length,corners:columns.ring.length/2,MB:out.length/1e6,gzipMB:gzipSync(out,{level:9}).length/1e6})
