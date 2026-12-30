// Run from the city checkout, with --import ./scripts/pokhara/register.mjs and
// GALLI_CITY=pokhara for the lake. WORK_ROOT can point at that city's map files.
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateRawSync} from 'node:zlib'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {length} from '../src/navigation.js'
import {within,margin} from '../src/survey.js'

export async function streets(){
  const lake=process.env.GALLI_CITY==='pokhara',city=lake?'pokhara':'kathmandu'
  if(process.env.WORK_ROOT)process.chdir(process.env.WORK_ROOT)
  const load=file=>import(pathToFileURL(resolve(file+'.js')))
  if(lake)await import(pathToFileURL(resolve('scripts/pokhara/register.mjs')))
  const {decode}=await load('src/valley'),{cityIndex}=await load('src/spatial')
  const data=decode(readFileSync(lake?'data/pokhara/valley.bin':'data/valley.bin'))
  const {places}=await load('src/places/index'),{extras}=await load('src/landmarks/index')
  data.add(extras)
  const {tileTables}=await load('src/open-tables'),tables=tileTables(data)
  const index=cityIndex(data,places,true,tables),{straits}=await load('src/straits')
  index.segments??={segRoad:tables.segRoad,segAt:tables.segAt,roads:data.roads}
  return {load,city,data,index,places,tight:inflateRawSync(Buffer.from(straits,'base64'))}
}

// Keep the mutually reachable component of the principal roads. Use taxi clearance
// for both vehicles, including a turning margin at each junction. No walking links.
function component({index,data,tight},centre){
  const valid=within(data,34),adj=[],reverse=[],mask=Buffer.alloc(Math.ceil(index.laneCount/8))
  let origin,least=Infinity
  for(let i=0;i<index.laneCount;i++){
    const l=index.lane(i),{from:a,to:b}=l
    if(!l.k||l.w<3.5||tight[i>>3]&(1<<(i&7))||!valid(l.a,l.b))continue
    const n=Math.ceil(Math.sqrt(l.d2)/1.3)
    let bad=false
    for(let j=0;j<=n;j++)if(index.inside(l.a[0]+l.dx*j/n,l.a[1]+l.dz*j/n,.96)){bad=true;break}
    if(bad)continue
    if(l.way>=0){(adj[a]??=[]).push(b);(reverse[b]??=[]).push(a)}
    if(l.way<=0){(adj[b]??=[]).push(a);(reverse[a]??=[]).push(b)}
    if(l.k>=2&&length(l.a,centre)<least){least=length(l.a,centre);origin=a}
    mask[i>>3]|=1<<(i&7)
  }
  function flood(links){
    const seen=new Set([origin])
    for(const a of seen)for(const b of links[a]??[])seen.add(b)
    return seen
  }
  const out=flood(adj),back=flood(reverse),both=n=>out.has(n)&&back.has(n)
  let count=0
  for(let i=0;i<index.laneCount;i++)if(mask[i>>3]&(1<<(i&7))){
    const l=index.lane(i)
    if(!both(l.from)||!both(l.to))mask[i>>3]&=~(1<<(i&7))
    else count++
  }
  console.log(count,'connected lanes')
  if(count<2000)throw Error('Check the component seed')
  return mask
}
export function safe(index,p){
  return !index.inside(...p,.46)&&!index.wet(...p)&&!index.onRoad(...p,.44,true)
}
async function bake(){
  const map=await streets(),{load,index,data,city,places}=map,lake=city==='pokhara'
  const {areas}=await load('src/atlas-places'),{shops,title}=await load('src/shop-data')
  const {plan}=await load('src/houses-plan'),{frontage}=await load('src/shop-bays'),{ringPoints}=await load('src/batch')
  const centre=lake?[850,-1250]:[900,900],mask=component(map,centre)
  const ok=l=>mask[l.id>>3]&(1<<(l.id&7))&&l.d2>64&&l.w<=13
  const rows=[],points=[]
  // Coordinates in thousandths along the segment and centimetres out from
  // its centre. A side street or a second carriageway also disqualifies a kerb.
  function kerb(p,trade,reach,name='',building){
    let best
    for(let i=Math.floor((p[0]-reach)/64);i<=Math.floor((p[0]+reach)/64);i++)
    for(let j=Math.floor((p[1]-reach)/64);j<=Math.floor((p[1]+reach)/64);j++)
    for(const l of index.lanesIn(i,j)){
      if(!ok(l))continue
      const d=Math.sqrt(l.d2),t=Math.round(1000*Math.max(3/d,Math.min(1-3/d,((p[0]-l.a[0])*l.dx+(p[1]-l.a[1])*l.dz)/l.d2)))/1000
      const x=l.a[0]+t*l.dx,z=l.a[1]+t*l.dz
      for(const side of [1,-1]){
        if(l.way&&side!==l.way)continue
        const off=Math.round((l.w*.5+.83)*100)*side,q=[x+l.dz/d*off/100,z-l.dx/d*off/100],dist=length(q,p)
        if(dist>=(best?.dist??reach)||!safe(index,q)||margin(data,...q)<38)continue
        if(trade&&length([x,z],p)<dist)continue
        if(points.some(a=>length(a,q)<(trade?85:110)))continue
        let bad=false
        for(const a of [[x,z],...(trade?[p]:[])]){
          const n=Math.ceil(length(a,q)*2)
          for(let k=1;k<n;k++){
            const u=q[0]+k*(a[0]-q[0])/n,v=q[1]+k*(a[1]-q[1])/n
            if(index.inside(u,v,.35)||index.wet(u,v)){bad=true;break}
          }
        }
        if(!bad)best={l,t,off,q,dist}
      }
    }
    if(!best)return
    const {l,t,off,q}=best
    const district=areas.reduce((a,b)=>length(q,a.at)<length(q,b.at)?a:b).name
    points.push(q);rows.push([l.id,Math.round(1000*t),off,trade,name||l.name||district,...(trade?[building]:[])])
    return Math.round(best.dist)
  }
  const targets=lake?[['Lakeside',-971,325],['Old Bazaar',800,-3200]]:[['Bhaktapur',11556,3866],['Patan',1570,3645],['Kirtipur',-3033,3251]]
  for(const p of places)if(/airport/i.test(p.name))targets.push([p.name,...p.stops[0]])
  for(const [name,x,z] of targets)console.log(name,kerb([x,z],0,600,name))
  let matched=0
  for(const [n,list] of shops){
    if(n>=data.count||data.hidden(n))continue
    for(const r of list){
      if(/ghumsaathi|घुमसाथी/i.test(title(r)))throw Error('Name taken')
      if(r.high||![4,5,9,10,11].includes(r.k)||/bar\b|pub\b|nightclub/i.test(title(r)))continue
      const b=data.building(n),poly=ringPoints(b[0]),info=plan(b,poly)
      const front=frontage(poly,r.i,info).bay(r.j,false)
      const p=[front.x+front.nx*.65,front.z+front.nz*.65]
      if(!index.inside(...p,.25)&&kerb(p,r.k,10,'',n)!=null)matched++
    }
  }
  for(const a of areas)kerb(a.at,0,290,a.name)
  // Named roads through neighbourhoods where shop coverage is sparse.
  for(let i=0;i<index.laneCount;i+=3){
    const l=index.lane(i)
    if(ok(l)&&l.name&&l.d2>170&&!points.some(q=>length(q,l.a)<350))kerb(l.a,0,40)
  }
  console.log(city,matched,'counters,',rows.length,'total',rows.slice(0,6))
  const dest=new URL('../src/work/'+city+'.js',import.meta.url)
  writeFileSync(dest,'// OpenStreetMap contributors, ODbL. scripts/work-map.mjs. Lane, thousandths along, cm across, trade, address, building.\nexport const '+city+'={mask:'+JSON.stringify(mask.toString('base64'))+',rows:[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n')
}
if(process.argv[1]===new URL(import.meta.url).pathname)await bake()
