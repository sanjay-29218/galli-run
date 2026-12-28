// Looks things up in the downloaded OpenStreetMap area, in game metres.
//   node scripts/osm.mjs near x z radius [building|highway|water|all]   footprints and roads, as [x,z] points
//   node scripts/osm.mjs find "text"                                     named places
//   node scripts/osm.mjs at lat lon                                      convert to game metres
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const X=98627.5,Z=110814.7,project=(lat,lon)=>[+((lon-85.309)*X).toFixed(2),+((27.706-lat)*Z).toFixed(2)]
const [mode,...a]=process.argv.slice(2)
if(mode==='at'){console.log(project(+a[0],+a[1]).join());process.exit()}
const files=readdirSync('research/osm').filter(f=>f.endsWith('.gz'))
const short=t=>Object.entries(t??{}).filter(([k])=>/^(name|name:en|building|building:levels|height|highway|historic|amenity|religion|width|lanes|oneway|bridge|tunnel|natural|waterway|leisure|landuse|aeroway|tourism|roof:shape|surface)$/.test(k)).map(([k,v])=>k+'='+v).join('; ')
const seen=new Set()
for(const f of files)for(const e of JSON.parse(gunzipSync(readFileSync('research/osm/'+f))).elements){
  if(seen.has(e.type+e.id))continue
  const t=e.tags??{},g=e.geometry?.filter(Boolean)??(e.center?[e.center]:e.lat?[e]:e.members?.flatMap(m=>m.geometry??[]).filter(Boolean))
  if(!g?.length)continue
  if(mode==='find'){
    if(!Object.entries(t).some(([k,v])=>k.startsWith('name')&&v.toLowerCase().includes(a[0].toLowerCase())))continue
    seen.add(e.type+e.id);const p=g.map(q=>project(q.lat,q.lon)),c=[0,1].map(i=>(p.reduce((s,q)=>s+q[i],0)/p.length).toFixed(1));console.log(e.type,e.id,'centre',c.join(),short(t));continue
  }
  const [x,z,r]=a.map(Number),want=a[3]??'building'
  if(want!=='all'&&!(want==='water'?t.natural==='water'||t.waterway:t[want]))continue
  const p=g.map(q=>project(q.lat,q.lon));if(!p.some(q=>Math.hypot(q[0]-x,q[1]-z)<r))continue
  seen.add(e.type+e.id);console.log(e.type,e.id,short(t),p.length>1?JSON.stringify(p):p[0].join())
}
