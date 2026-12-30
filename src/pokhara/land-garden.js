// Trees of Pokhara by district. The shared planter finds the places; which kind stands there, how
// big, and the extra bamboo, forest and chautari pipals are decided here. A lazy pack like the
// shared one, so it must not import the engine's stateful modules: see `terrain` below.
import {greenery as base,verge} from '../land-garden.js'
import {strip} from './strip.js'
import {atHallan} from './places/hallan-plan.js'
export {verge}
const hash=(a,b)=>{let n=Math.imul(a*10|0,374761393)^Math.imul(b*10|0,668265263);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
const KINDS={
  lake:['camphor','bottlebrush','camphor','palm','shrub','bamboo','rose','silkoak','palm','rose','camphor','shrub'],
  market:['shrub','bottlebrush','ashoka','rose','camphor','shrub'],
  town:['camphor','shrub','jacaranda','palm','bottlebrush','bamboo','rose','silkoak','shrub','camphor'],
  village:['bamboo','camphor','shrub','silkoak','camphor','bamboo','pine','shrub'],
  field:['bamboo','camphor','shrub','palm','camphor','bamboo','silkoak'],
  old:['shrub','camphor','rose','bottlebrush']}
const WOOD=['camphor','camphor','silkoak','camphor','pine','camphor','bamboo']
const TRUNK={willow:.185,pipal:.62,jacaranda:.3,bottlebrush:.2,silkoak:.34,pine:.32,ashoka:.2,camphor:.36,palm:.2,bamboo:.55}
export function greenery(data,index,shared){
  const inner=base(data,index,shared),{TILE,places,inYard,clear,district,forest,chautari}=shared
  const tile=v=>Math.floor(v/TILE),tiles=new Map()
  // Hand-planted trees are fixed. Index them once, instead of walking
  // the gardens of every landmark for each new square of hillside.
  const planted=new Set()
  for(const p of places)for(const [x,z] of p.trees??[])planted.add(x+','+z)
  function source(i,j){
    const id=(i+4096)*8192+j+4096;let out=tiles.get(id)
    if(out)return out
    if(tiles.size>1500)tiles.clear()
    const x0=i*TILE,z0=j*TILE,zone=district(x0+32,z0+32)
    // Trees that famous places or the map ask for keep their kind; the rest follow the district.
    out=inner.source(i,j).filter(([x,z])=>{
      // Between Khahare and the Holy Mount houses and scooters leave the street hardly a tree.
      if(zone!=='lake'||planted.has(x+','+z))return true
      const p=strip(x,z)
      return p.d>15&&!atHallan(x,z,3)||p.s<200||p.s>1060||p.s>450&&hash(z,x)<(p.s<640?.12:.45)
    }).map(t=>{
      const [x,z,kind,s,a,y]=t
      if(planted.has(x+','+z)||y>.02||kind==='marigold'||kind==='hedge')return t
      const h=hash(x,z),l=index.nearest(x,z),street=l&&l.lane.k>=2&&l.d<l.lane.w/2+4
      if(kind==='shrub'&&h<.7)return t
      if(street)return [x,z,zone==='lake'?h<.7?'camphor':'silkoak':h<.4?'bottlebrush':h<.75?'camphor':'jacaranda',s*(zone==='lake'?1.12:1),a,y]
      const list=kind==='pine'&&zone!=='lake'?WOOD:KINDS[zone]
      let next=list[Math.floor(h*list.length)]
      // Broad crowns need room between the houses.
      if(next!=='rose'&&next!=='shrub'&&index.inside(x,z,1.6))next='shrub'
      return [x,z,next,next==='bamboo'?s*1.15:next==='rose'?Math.min(1.1,s):s,a,y]
    })
    if([4,18,32,46,60].some(u=>[4,18,32,46,60].some(v=>forest(x0+u,z0+v))))for(let u=0;u<9;u++)for(let v=0;v<9;v++){
      const x=x0+(u+.1+.8*hash(x0+u*3.1,z0+v*7.3))*TILE/9,z=z0+(v+.1+.8*hash(x0+u*5.7,z0+v*2.9))*TILE/9,h=hash(x,z)
      if(h>.86||!forest(x,z)||index.wet(x,z)||inYard(x,z,1)||!clear(index,[x,z],1.4)||[0,1,2,3,4,5].some(k=>index.inside(x+8*Math.cos(k*1.047),z+8*Math.sin(k*1.047),4))||places.some(p=>(p.at[0]-x)**2+(p.at[1]-z)**2<(p.radius+4)**2)||out.some(t=>(t[0]-x)**2+(t[1]-z)**2<12))continue
      out.push([x,z,h<.14?'shrub':WOOD[Math.floor(h*97)%WOOD.length],h<.14?1.5:.85+hash(z,x)*.5,h*6.28,0])
    }
    for(const l of index.lanesIn(i,j)){
      const c=chautari(l,index)
      if(!c)continue
      out=out.filter(t=>(t[0]-c.x)**2+(t[1]-c.z)**2>36)
      if(tile(c.x)===i&&tile(c.z)===j)out.push([c.x,c.z,'pipal',1.12,c.a,1.1])
    }
    tiles.set(id,out)
    return out
  }
  function near(x,z,out=[]){
    for(let i=tile(x-2);i<=tile(x+2);i++)for(let j=tile(z-2);j<=tile(z+2);j++)for(const [u,v,kind,s] of source(i,j)){
      const r=TRUNK[kind];if(r&&Math.abs(u-x)<2.5&&Math.abs(v-z)<2.5)out.push([u,v,r*s])
    }
    return out
  }
  const LOW={shrub:1.14,hedge:1.1,marigold:.36,rose:.44}
  function hit(x,z,pad){
    for(let i=tile(x-3);i<=tile(x+3);i++)for(let j=tile(z-3);j<=tile(z+3);j++)for(const t of source(i,j)){
      const r=TRUNK[t[2]]||LOW[t[2]];if(!r)continue
      const lim=r*t[3]+(LOW[t[2]]?Math.max(pad,.5):pad)
      if((t[0]-x)**2+(t[1]-z)**2<lim*lim)return true
    }
    return false
  }
  return {source,near,hit,set posts(list){inner.posts=list;tiles.clear()}}
}
