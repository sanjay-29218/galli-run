import {city as region,lake} from './city.mjs'
// node scripts/fetch-shops.mjs, then node scripts/shops.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,deflateRawSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {decode} from '../src/valley.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {houses,shopfront} from '../src/places/boudhanath.js'
import {extras,sites} from '../src/landmarks/index.js'
import {ringPoints} from '../src/batch.js'
import {plan} from '../src/houses-plan.js'
import {frontage,stupaInfo} from '../src/shop-bays.js'

const data=decode(readFileSync(region.packs+'/valley.bin'))
data.add(extras)
const index=cityIndex(data,places)
const shops=new Map()
function category(t){
  const a=t.amenity,b=t.shop,c=t.tourism
  if(t.access==='private'||/^(no|vacant|closed|abandoned|private|disused|residential)$/.test(b))return
  if(/^(hotel|guest_house|hostel|motel|resort|apartment|lodge)$/.test(c))return 6
  if(a==='pharmacy'||b==='chemist'||t.healthcare==='pharmacy')return 1
  if(/^(clinic|hospital|doctors|health_post|dentist|veterinary)$/.test(a)||t.healthcare&&t.healthcare!=='no')return 2
  if(/^(bank|atm|money_transfer|bureau_de_change)$/.test(a))return 3
  if(/^(restaurant|fast_food|food_court|bar|pub|nightclub)$/.test(a))return 4
  if(/^(cafe|ice_cream)$/.test(a)||/^(bakery|confectionery)$/.test(b))return 5
  if(/^(school|college|kindergarten|university|driving_school|language_school|music_school|library)$/.test(a))return 8
  if(/^(mobile_phone|electronics|computer|telecommunication)$/.test(b))return 9
  if(/^(clothes|tailor|fabric|fashion|boutique|shoes)$/.test(b)||t.craft==='tailor')return 10
  if(/^(supermarket|convenience|dairy|greengrocer|grocery|general)$/.test(b))return 11
  if(a==='fuel')return 12
  if(t.office&&t.office!=='no'||/^(office|police|post_office|townhall|courthouse|embassy)$/.test(a))return 7
  if(b||t.craft&&t.craft!=='no'||/^(cinema|theatre|arts_centre|car_wash|car_rental|internet_cafe|studio|marketplace|events_venue)$/.test(a)||/^(fitness_centre|sports_centre|dance|yoga)$/.test(t.leisure)||/^(museum|gallery)$/.test(c))return 0
}
for(const [prefix,N] of lake?[['',4]]:[['',4],['east-',2]])for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const tile=JSON.parse(gunzipSync(readFileSync(region.osm+'/'+prefix+'shops-'+i+j+'.json.gz')))
  for(const e of tile.elements){
    const t=e.tags,k=category(t)
    if(k===undefined)continue
    const names=[t['name:ne'],t.name,t['name:en']].filter(Boolean).map(s=>s.trim().replace(/[|\s]+/g,' '))
    if(names.some(s=>/\b(home|niwas|nivas|residence|residency|private house|my house|residential|ghar)$/i.test(s)||/निवास|को घर|^घर$|\b(residence of|my home|my house)\b/i.test(s)))continue
    if(names.some(s=>/\b(niwas|nivas|residence|private|residential)\b|['’]s house|\bhome\s*\(/i.test(s)||/\bhouse$/i.test(s)&&!/\b(guest|coffee|tea|momo|burger|pizza|tiffin|steak|sekuwa|liquor|fresh|fashion|book|clothing|mobile|meat|chicken|printing|trading|glass|fish|shoe|light|bag|tent|craft|art) house$/i.test(s)))continue
    if(names.some(s=>/\b(resident|residance|resedence|app?artment|room|kotha|quarters?|bungalow|villa|niwash|nibash)$|\bhome (jana|to|ktm)\b/i.test(s)))continue
    const first=names.find(s=>/[\u0900-\u097f]/.test(s))||names.at(-1)
    const second=/[\u0900-\u097f]/.test(first)?names.findLast(s=>!/[\u0900-\u097f]/.test(s)):null
    if(!first||!/[\p{L}]/u.test(first)||first.length>114)continue
    const {lat,lon}=e.center??e
    shops.set(e.type+e.id,{x:(lon-region.origin[0])*region.scale[0],z:(region.origin[1]-lat)*region.scale[1],k,name:[first,second].filter(Boolean).join('|')})
  }
}
// Index by the entire footprint, including large parcels spanning several tiles.
const grid=new Map(),cell=x=>Math.floor(x/32)
function add(n,l,t,r,b){
  for(let i=cell(l-12);i<=cell(r+12);i++)for(let j=cell(t-12);j<=cell(b+12);j++){
    const key=i*4096+j
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(n)
  }
}
for(let n=0;n<data.count;n++){
  if(data.hidden(n))continue
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(let i=data.start[n]*2;i<data.start[n+1]*2;i+=2){
    const x=data.xy[i]*.1,z=data.xy[i+1]*.1
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)
  }
  add(n,l,t,r,b)
}
if(!lake)houses.forEach(({ground},i)=>{
  const x=ground.map(p=>p[0]),z=ground.map(p=>p[1])
  add(data.count+i,Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z))
})
const fronts=new Map()
function candidates(n){
  if(fronts.has(n))return fronts.get(n)
  const special=houses[n-data.count],b=!special&&data.building(n)
  const poly=special?special.ground:ringPoints(b[0]),info=special?stupaInfo(special):plan(b,poly)
  const bays=[]
  fronts.set(n,{poly,bays})
  if(special?special.id===520755992:b[3]||index.opening(b)||sites.some(([x,z])=>Math.hypot(x-info.x,z-info.z)<3))return {poly,bays}
  for(let i=0;i<poly.length;i++){
    if(special&&![912276519,911869018,912276520].includes(special.id)&&special.ground===special.poly&&i!==shopfront(poly).index)continue
    const f=frontage(poly,i,info,!!special)
    if(f.L<2.3)continue
    for(let j=0;j<f.count;j++){
      const board=f.bay(j,false),{x,z,nx,nz,width}=board
      const hit=index.nearest(x,z)
      if(!hit||hit.d>18)continue
      const {lane:a,t,d}=hit,dx=a.a[0]+a.dx*t-x,dz=a.a[1]+a.dz*t-z
      if(dx*nx+dz*nz<.46*d)continue
      let clear=true
      for(let s=0;s<=Math.ceil(width/.18);s++){
        const u=width*(s/Math.ceil(width/.18)-.5)
        if(index.inside(x+nz*u,z-nx*u,special?.09:.12)){clear=false;break}
      }
      for(let m=.35;clear&&m<d;m+=.45)if(index.inside(x+dx*m/d,z+dz*m/d,.1))clear=false
      if(clear)bays.push({n,i,j,board,d,upper:!special&&info.floors&&f.bay(j,true)})
    }
  }
  return {poly,bays}
}
function contains(poly,x,z){
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[u,v]=poly[j]
    if(b>z!==v>z&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
  }
  return inside
}
const groups=new Map()
for(const shop of shops.values()){
  const {x,z}=shop
  let best=Infinity,key
  for(const n of grid.get(cell(x)*4096+cell(z))??[]){
    const {poly,bays}=candidates(n)
    if(contains(poly,x,z)){key=n;break}
    for(const {board:p} of bays){
      const dx=x-p.x,dz=z-p.z
      if(dx*p.nx+dz*p.nz<-.35)continue
      const d=Math.hypot(dx,dz)
      if(d<=12&&d<best){key=n;best=d}
    }
  }
  if(key===undefined)continue
  const group=groups.get(key)??[]
  if(!group.some(s=>s.name.toLowerCase()===shop.name.toLowerCase()))group.push(shop)
  groups.set(key,group)
}
const rows=[],occupied=new Map()
function overlaps(p){
  const steps=Math.ceil(p.width/.12)
  for(let i=0;i<=steps;i++){
    const u=p.width*(i/steps-.5),x=p.x+p.nz*u,z=p.z-p.nx*u
    for(const q of occupied.get(Math.floor(x)*32768+Math.floor(z))??[]){
      const dx=x-q.x,dz=z-q.z
      if(Math.abs(p.y-q.y)<(p.height+q.height)/2&&Math.abs(dx*q.nx+dz*q.nz)<.09&&Math.abs(dx*q.nz-dz*q.nx)<q.width/2+.06)return true
    }
  }
  return false
}
function reserve(p){
  const r=p.width*.5+.2
  for(let i=Math.floor(p.x-r);i<=p.x+r;i++)for(let j=Math.floor(p.z-r);j<=p.z+r;j++){
    const key=i*32768+j
    if(!occupied.has(key))occupied.set(key,[])
    occupied.get(key).push(p)
  }
}
for(const n of [...groups.keys()].sort((a,b)=>a-b)){
  const {poly,bays}=candidates(n)
  const upper=s=>s.k===6||s.k===7
  for(const s of groups.get(n).sort((a,b)=>upper(a)-upper(b))){
    let best=Infinity,target
    for(const bay of bays){
      const {board:p,d}=bay,dx=s.x-p.x,dz=s.z-p.z
      const high=bay.used
      if(high&&(!upper(s)||!bay.upper||bay.full))continue
      const distance=Math.hypot(dx,dz)
      if(distance>12&&!contains(poly,s.x,s.z))continue
      const score=distance+d*.38+(high?6:0)
      if(score>=best||overlaps(high?bay.upper:p))continue
      target=bay;best=score
    }
    if(!target)continue
    const {i,j,used}=target,p=used?target.upper:target.board
    assert(!index.inside(p.x,p.z)&&!overlaps(p)&&Number.isFinite(p.y))
    reserve(p)
    rows.push({n,i,j,high:!!used,source:s,...s,...p})
    if(used)target.full=true
    target.used=true
  }
}
// Sort names into street order when two merchants preferred the same bay.
const runs=new Map()
for(const r of rows){
  const key=[r.n,r.i,r.high].join()
  if(!runs.has(key))runs.set(key,[])
  runs.get(key).push(r)
}
for(const run of runs.values()){
  if(run.length<2)continue
  const {nx,nz,n}=run[0],{poly}=candidates(n)
  const along=s=>s.z*nx-s.x*nz
  const sources=run.map(r=>r.source).sort((a,b)=>along(a)-along(b))
  run.sort((a,b)=>along(a)-along(b))
  if(run.every((r,i)=>contains(poly,sources[i].x,sources[i].z)||Math.hypot(r.x-sources[i].x,r.z-sources[i].z)<=12)){
    run.forEach((r,i)=>{r.source=sources[i];r.name=r.source.name;r.k=r.source.k})
  }
}
console.log(shops.size,'eligible,',rows.length,'placed,',new Set(rows.map(r=>r.name)).size,'distinct,',rows.filter(r=>r.high).length,'upstairs')
const bytes=[]
let last=0
function put(n){while(n>127){bytes.push((n&127)|128);n>>>=7}bytes.push(n)}
for(const r of rows){
  put(r.n-last);last=r.n;put(r.i);put(r.j);bytes.push(r.k+16*r.high,...Buffer.from(r.name),0)
}
const packed=deflateRawSync(Buffer.from(bytes),{level:9})
console.log(packed.length,'compressed bytes')
assert(packed.length<400000&&rows.length>(lake?0:10000))
const code=`// © OpenStreetMap contributors, ODbL. Generated by node scripts/shops.mjs
export const base=${data.count}\nexport const packed='${packed.toString('base64')}'
`
const path=region.tables+'/shop-map.js'
if(process.argv.includes('--check'))assert.equal(readFileSync(path,'utf8')===code,true,'Stale shop map')
else writeFileSync(path,code)
const spots={Thamel:[365,-1181],NewRoad:[250,315],Asan:[318,-151],Boudha:[5228,-1715],Lagankhel:[1660,4310],Mangal:[1585,3627],Kalanki:[-2707,1423],Bhaktapur:[11755,3750]}
for(const [area,[x,z]] of Object.entries(spots)){
  const near=rows.filter(p=>Math.hypot(p.x-x,p.z-z)<250)
  console.log(area,near.length)
}
if(process.argv.includes('--inspect'))writeFileSync('checks/shops/rows.json',JSON.stringify({spots,rows}))
