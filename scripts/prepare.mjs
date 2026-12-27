import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {ShapeUtils,Vector2} from 'three'
import {field,network,pathTo} from '../src/navigation.js'
const load=name=>JSON.parse(readFileSync('research/'+name+'.json'))
const core=load('core'), green=load('green'), ghsl=load('height')
const origin=[85.309,27.706], scale=[98627.5,110814.7]
const project=p=>[Math.round((p.lon-origin[0])*scale[0]*100)/100,Math.round((origin[1]-p.lat)*scale[1]*100)/100]
const num=x=>parseFloat(String(x).replace(',','.'))||0
function grid(x,z){
  const [west,south,east,north]=ghsl.bounds, lon=x/scale[0]+origin[0],lat=origin[1]-z/scale[1]
  return ghsl.rows[Math.floor((north-lat)/(north-south)*ghsl.rows.length)]?.[Math.floor((lon-west)/(east-west)*ghsl.rows[0].length)] || 10
}
const widths={primary:14,primary_link:8,secondary:10,tertiary:6,residential:4.5,unclassified:4,service:3.6,living_street:3,pedestrian:4,footway:2,path:1.65,steps:1.5}
const graphIds=new Map(), nodes=[], roads=[], buildings=[], shapes=[], trees=[]
const counts={closed:0,height:0,levels:0,either:0,highway:0,width:0}
const cleanRing=w=>{
 const out=[]
 for(const pt of w.geometry.slice(0,-1)) {
   const [x,y]=project(pt).map(x=>Math.round(x*10))
   if(!out.length || out.at(-2)!==x || out.at(-1)!==y) out.push(x,y)
 }
 if(out[0]===out.at(-2)&&out[1]===out.at(-1))out.splice(-2)
 return out
}
const special=new Map([[183558418,3],[183562980,3],[1414600808,3],[1414593331,3],[169429518,2],[136526480,2],[185882281,2],[169429525,2]])
for (const w of [...core.elements,...green.elements]){
  const t=w.tags
  if(w.type==='node') {
    if(t.natural==='tree') trees.push(project(w))
    continue
  }
  if(t.highway) {
    counts.highway++
    if(t.width)counts.width++
    const ids=w.nodes.map((nodeId,i)=>{
      if(!graphIds.has(nodeId)){graphIds.set(nodeId,nodes.length);nodes.push(project(w.geometry[i]))}
      return graphIds.get(nodeId)
    })
    const open=!['no','private','customers','permit','delivery'].includes(t.foot||t.access) && t.area!=='yes' && t.highway!=='construction'
    const kind=['path','steps','footway'].includes(t.highway)?0:['primary','primary_link','tertiary','secondary'].includes(t.highway)?2:1
    roads.push([Math.min(24,num(t.width)||widths[t.highway]||3),t['name:en']||t.name||'',kind,ids,+open])
  }
  if(w.nodes.length<4||w.nodes[0]!==w.nodes.at(-1))continue
  if(t.building&&t.building!=='no') {
    counts.closed++
    if(t.height)counts.height++
    if(t['building:levels'])counts.levels++
    if(t.height||t['building:levels'])counts.either++
    const ring=cleanRing(w)
    if(ring.length<6) continue
    const pts=Array.from({length:ring.length/2},(_,i)=>new Vector2(ring[i*2],ring[i*2+1]))
    const c=pts.reduce((a,p)=>a.add(p),new Vector2()).multiplyScalar(.1/pts.length)
    const faces=ShapeUtils.triangulateShape(pts,[]).flat()
    const floors=num(t['building:levels']), h=num(t.height)
    const source=h>=2.4?2:floors>0?1:0
    const type=special.get(w.id)??(t.building==='temple'&&t.religion==='hindu'?1:0)
    const tall=source===2?h:source===1?floors*3.1:grid(c.x,c.y)
    // Explicit hero assets. A number of local temple tags describe only a plinth.
    const height=type?(w.id===1414600808?30:w.id===183558418?19:w.id===183562980?21:type===3?16:type===2?11:7):tall
    buildings.push([ring,faces,Math.round(height*10),type,source,w.id%65521])
  } else if(t.natural==='water'||t.leisure==='park'||t.landuse==='grass'||t.natural==='wood'||t.leisure==='garden'){
    shapes.push([t.natural==='water'?1:0,cleanRing(w)])
  }
}
const stops=[13005769259,1803523644,31019262].map(id=>graphIds.get(id))
const graph=network(nodes,roads)
const lengths=stops.slice(1).map((s,i)=>field(graph,s).cost[stops[i]])
const route=stops.slice(1).flatMap((s,i)=>pathTo(field(graph,s),stops[i]).slice(i?1:0))
if(!lengths.every(Number.isFinite)) throw new Error('No continuous delivery path')
const data={origin,scale,counts,buildings,roads,nodes,trees,shapes,stops,route,lengths,timestamp:core.osm3s.timestamp_osm_base,license:'© OpenStreetMap contributors, ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/ . Derived height estimates from EC JRC GHS-BUILT-H R2023A (2018), CC BY 4.0. Landmarks stylized.'}
mkdirSync('data',{recursive:true})
writeFileSync('data/kathmandu.json',JSON.stringify(data))
console.log({counts,stops,lengths,routeNodes:route.length,renderable:buildings.length,taggedUsable:buildings.filter(b=>b[4]&&!b[3]).length,trees:trees.length})
