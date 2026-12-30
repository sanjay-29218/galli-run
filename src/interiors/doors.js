// Which doors can be opened. A pure rule over the map: the same building always has the same
// room behind it, in every visit and in any city that comes in the game's map format.
export const KINDS={
  chiya:{share:12,name:'Chiya pasal',ne:'चिया पसल',open:[5.5,20.5],fits:/\b(tea|chiya|chai|chia)\b|चिया/i},
  momo:{share:13,name:'Momo and thakali',ne:'मःमः र थकाली',open:[9,21.5],fits:/momo|mo:mo|thakali|bhojanalaya|bhojnalaya|khaja|bhancha|मःमः|थकाली|भोजनालय|खाजा/i},
  kirana:{share:11,name:'Kirana pasal',ne:'किराना पसल',open:[6,21],fits:/kirana|general store|grocer|cold store|provision|किराना/i},
  craft:{share:7,name:'Thangka and singing bowls',ne:'थाङ्का र कचौरा',open:[9.5,19.5],fits:/thanka|thangka|singing bowl|handicraft|\bcrafts?\b|curio|statue|थाङ्का/i},
  mobile:{share:6,name:'Mobile repair',ne:'मोबाइल मर्मत',open:[9.5,20],fits:/mobile|cell ?phone|phone repair|मोबाइल/i},
  lodge:{share:5,name:'Lodge',ne:'लज',open:[0,24],fits:/lodge|guest ?house|hostel|लज/i},
  home:{share:7,name:'A family kitchen',ne:'भान्छा',open:[6.5,20.5]}
}
export const isOpen=(kind,hour)=>hour>=KINDS[kind].open[0]&&hour<KINDS[kind].open[1]
// Trades of the shop table that a room may stand for: food, groceries, everything unnamed.
// Neither other trades that share a word, nor the shops of a brand.
const never=/veterinar|hospital|clinic|school|college|bank|samsung|iphone|apple|oppo|vivo|xiaomi|redmi|huawei|nokia|realme/i
export function kindOf(name){
  if(never.test(name))return null
  for(const k of ['lodge','momo','chiya','kirana','craft','mobile'])if(KINDS[k].fits.test(name))return k
  return null
}
export function mix(x){
  x=Math.imul(x^x>>>16,0x7feb352d);x=Math.imul(x^x>>>15,0x846ca68b)
  return (x^x>>>16)>>>0
}
const APART=38,SAME=130
// `shops` (building number → tenants), `front(n,row)` gives the middle of the bay as {x,z,nx,nz,width,ground},
// `houses()` gives homes as {number,x,z} and `wall(number)` their street front. Yields now and then, so it can be spread
// over pictures; returns the list.
export function* chooseDoors({hubs,shops,title,seedOf,front,houses,wall,stand}){
  const lists={},near=(x,z)=>hubs.reduce((d,[a,b])=>Math.min(d,Math.hypot(a-x,b-z)),1e9)
  for(const k in KINDS)lists[k]=[]
  let n=0
  for(const [number,tenants] of shops){
    if(++n%400===0)yield
    for(const r of tenants){
      if(r.high)continue
      const name=title(r),kind=kindOf(name)
      if(!kind||lists[kind].some(d=>d.number===number))continue
      lists[kind].push({kind,number,row:r,name:name.replace('|',' · '),seed:mix(seedOf(number)+r.j*7+r.i)})
    }
  }
  yield
  for(const h of houses?.()??[])if(!h)yield;else lists.home.push({kind:'home',number:h.number,name:'',seed:mix(seedOf(h.number)+5),...h})
  const out=[]
  // The rarest first, so that a street full of shops leaves them their place.
  for(const kind of ['lodge','home','mobile','craft','chiya','kirana','momo']){
    const list=lists[kind]
    for(const d of list){
      if(++n%150===0)yield
      if(d.row)Object.assign(d,front(d.number,d.row))
      // Close to where people start and arrive, with some luck.
      d.rank=d.x===undefined?1e9:near(d.x,d.z)+d.seed%997/997*420
    }
    list.sort((a,b)=>a.rank-b.rank||a.number-b.number)
    let left=KINDS[kind].share
    for(const d of list){
      if(!left||d.rank>=1e9)break
      if(out.some(o=>Math.hypot(o.x-d.x,o.z-d.z)<(o.kind===kind?SAME:APART)))continue
      if(++n%6===0)yield
      if(kind==='home'){
        const w=wall(d.number)
        if(!w)continue
        Object.assign(d,w)
      }
      const at=stand(d)
      if(!at)continue
      out.push({kind,number:d.number,name:d.name,seed:d.seed,x:d.x,z:d.z,nx:d.nx,nz:d.nz,width:Math.min(d.width??2,4),ground:d.ground??2.8,at,id:out.length})
      left--
    }
  }
  return out
}
// One can only stand in front of a door that opens on dry, free ground beside a lane.
export const standing=index=>({x,z,nx,nz})=>{
  for(const d of [.85,1.05,1.3]){
    const u=x+nx*d,v=z+nz*d
    if(index.inside(u,v,.42)||index.wet(u,v)||(index.raised(u,v)??0)>.45)continue
    const lane=index.nearest(u,v)
    if(lane&&lane.d<lane.lane.w/2+7)return [u,v]
  }
  return null
}
