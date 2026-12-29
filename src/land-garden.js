import {verge} from './land-verge.js'
// Where every tree stands: the ones on the map, the ones the famous places ask for, woods
// and parks filled to their edges, street trees, and gardens between the houses.
const hash=(a,b,c)=>{let n=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,2147483647-c*7);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
const TOWN=['silkoak','jacaranda','camphor','bottlebrush','ashoka','camphor','silkoak','pipal'],GARDEN=['shrub','bamboo','camphor','bottlebrush','shrub','palm','ashoka','jacaranda','shrub','silkoak'],
  WOOD=['camphor','pine','silkoak','camphor','camphor','jacaranda','pine'],PARK=['jacaranda','silkoak','camphor','bottlebrush','ashoka','shrub','pipal']
const TRUNK={pipal:.62,jacaranda:.3,bottlebrush:.2,silkoak:.34,pine:.32,ashoka:.2,camphor:.36,palm:.2,bamboo:.55}
const LOW={shrub:1.14,hedge:1.1,marigold:.36,rose:.44}
const within=(ring,x,z)=>{
  let odd=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const az=ring[i+1]*.1,bz=ring[j+1]*.1
    if(az>z!==bz>z&&x<(ring[j]-ring[i])*.1*(z-az)/(bz-az)+ring[i]*.1)odd=!odd
  }
  return odd
}
export function greenery(data,index,{inYard,TILE,oldTown,roadsideTrees,clear,places}){
  const key=(i,j)=>(i+4096)*8192+j+4096,put=(m,k,v)=>{const l=m.get(k);if(l)l.push(v);else m.set(k,[v])}
  const points=new Map(),planted=new Map(),land=new Map(),tiles=new Map(),tile=v=>Math.floor(v/TILE)
  for(const p of data.trees)put(points,key(tile(p[0]),tile(p[1])),p)
  for(const p of places)for(const t of p.trees??[])put(planted,key(tile(t[0]),tile(t[1])),t)
  for(const [kind,ring] of data.shapes){
    let a=1e9,b=1e9,c=-1e9,d=-1e9
    for(let i=0;i<ring.length;i+=2){a=Math.min(a,ring[i]);c=Math.max(c,ring[i]);b=Math.min(b,ring[i+1]);d=Math.max(d,ring[i+1])}
    for(let i=tile(a*.1);i<=tile(c*.1);i++)for(let j=tile(b*.1);j<=tile(d*.1);j++)put(land,key(i,j),[kind,ring])
  }
  // Hand-built sites plant their own trees.
  const own=(x,z)=>places.some(p=>{const d=Math.hypot(x-p.at[0],z-p.at[1]);return d<p.radius&&(p.noTrees?.(x,z)||(p.radius<1000?d<Math.min(p.radius,130):p.bare?.(x,z)))})
  const open=(x,z,room)=>{
    if(index.inside(x,z,room)||inYard(x,z,room))return false
    const l=index.nearest(x,z);return !l||l.d>l.lane.w/2+.9+room*.25
  }
  let posts=[]
  function source(i,j){
    const id=key(i,j);let out=tiles.get(id)
    if(out)return out
    if(tiles.size>1500)tiles.clear()
    out=[];tiles.set(id,out)
    const x0=i*TILE,z0=j*TILE,town=oldTown(x0+32,z0+32)
    const add=(x,z,list,n,big=1)=>{const kind=list[Math.floor(hash(i*31+n,j,3)*list.length)];out.push([x,z,kind,(.72+hash(i,j*17+n,5)*.5)*big,hash(i,n,j)*6.283,index.raised(x,z)??0])}
    for(const [x,z,kind,s=1,y,a] of planted.get(id)??[])out.push([x,z,kind,s,a??hash(x*10|0,z*10|0,1)*6.283,y??index.raised(x,z)??0])
    const authored=out.length
    ;(points.get(id)??[]).forEach(([x,z],n)=>{if(open(x,z,.5)&&!own(x,z))add(x,z,TOWN,n+900)})
    out.push(...roadsideTrees(i,j,index,data))
    const near=(x,z,r)=>out.some(t=>(t[0]-x)**2+(t[1]-z)**2<r*r)
    const shapes=land.get(id)??[]
    // A grid with every point pushed about, so neither rows nor gaps show.
    const spread=(step,fn)=>{const m=Math.ceil(TILE/step);for(let u=0;u<m;u++)for(let v=0;v<m;v++){const n=u*64+v;fn(x0+(u+.08+.84*hash(i*m+u,j*m+v,11))*step,z0+(v+.08+.84*hash(i*m+u,j*m+v,12))*step,n,hash(i*m+u,j*m+v,13))}}
    const kindAt=(x,z)=>{let k=-1;for(const [kind,ring] of shapes)if(within(ring,x,z)){if(kind===1||kind===4)return kind;k=Math.max(k,kind)}return k}
    if(shapes.some(s=>s[0]===2))spread(6.4,(x,z,n,h)=>{if(kindAt(x,z)===2&&!own(x,z)&&open(x,z,.8)){if(h<.8)add(x,z,WOOD,n,1.08);else add(x,z,['shrub'],n,1.5)}})
    if(shapes.some(s=>s[0]===0))spread(11,(x,z,n,h)=>{if(h<.46&&kindAt(x,z)===0&&!own(x,z)&&open(x,z,1)&&!near(x,z,4.5))add(x,z,PARK,n+300)})
    // Gardens and corners between the houses.
    spread(town?21:13,(x,z,n,h)=>{
      if(h>(town?.25:.4)||own(x,z)||near(x,z,4)||!open(x,z,town?2.4:1.7))return
      const k=kindAt(x,z);if(k===1||k===4||k===2||k===3&&h>.05)return
      add(x,z,!town&&h<.037?['bamboo']:GARDEN,n+600,.82)
    })
    // Preserve the authored planting beds. Check each generated crown against every lane at junctions. A planted
    // masonry box already occupies its own footprint above the paving.
    for(let k=out.length-1;k>=authored;k--){
      const [x,z,kind,s,,y]=out[k],r=LOW[kind]
      // A jittered last row can fall into the next tile, outside hit's lookup.
      if(r&&(x>=x0+TILE||z>=z0+TILE||!(kind==='marigold'&&y>=.5)&&!clear(index,[x,z],2.3+s*r)))out.splice(k,1)
    }
    // Keep the canopy and sight lines of the traffic posts clear.
    for(const {post:[x,z]} of posts)if(Math.abs(x-x0-32)<36&&Math.abs(z-z0-32)<36)
      for(let k=out.length-1;k>=0;k--)if((out[k][0]-x)**2+(out[k][1]-z)**2<3.6**2)out.splice(k,1)
    return out
  }
  // Trunks near a point, as [x, z, radius].
  function near(x,z,out=[]){
    for(let i=tile(x-2);i<=tile(x+2);i++)for(let j=tile(z-2);j<=tile(z+2);j++)for(const [u,v,kind,s] of source(i,j)){
      const r=TRUNK[kind];if(r&&Math.abs(u-x)<2.5&&Math.abs(v-z)<2.5)out.push([u,v,r*s])
    }
    return out
  }
  function hit(x,z,pad){
    // Walkers and vendors need room to stand. Keep soft plants out of
    // near(), which supplies the player's solid collision circles.
    const i0=tile(x-3),i1=tile(x+3),j0=tile(z-3),j1=tile(z+3)
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
      const list=source(i,j)
      for(let k=0;k<list.length;k++){
        const t=list[k],r=TRUNK[t[2]]||LOW[t[2]]
        if(!r)continue
        const dx=t[0]-x,dz=t[1]-z
        const lim=r*t[3]+(LOW[t[2]]?Math.max(pad,.5):pad)
        if(dx*dx+dz*dz<lim*lim)return true
      }
    }
    return false
  }
  return {source,near,hit,set posts(list){posts=list}}
}

export {verge}
