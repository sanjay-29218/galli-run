// The map's own reverse Dijkstra reads incoming links here. Build them in
// slices, only for a driver, and keep the exact fields used to quote the trip.
export function* dispatch(index,nodes,route,{rows,mask}){
  const bits=Uint8Array.from(atob(mask),c=>c.charCodeAt(0))
  const allowed=l=>bits[l.id>>3]&(1<<(l.id&7))
  // A compact incoming list, using the spatial index's actual lane numbers.
  // Don't materialise a hundred thousand lane objects on a phone.
  const {segRoad,segAt,roads}=index.segments
  const head=new Int32Array(nodes.length).fill(-1),size=2*index.laneCount
  const next=new Int32Array(size),from=new Int32Array(size),length=new Float64Array(size)
  let count=0
  function link(a,b,d){
    next[count]=head[b];from[count]=a;length[count]=d;head[b]=count++
  }
  for(let i=0;i<index.laneCount;i++){
    if(!(i%512))yield
    if(!(bits[i>>3]&(1<<(i&7))))continue
    const road=roads[segRoad[i]],ids=road[3],j=segAt[i],a=ids[j-1],b=ids[j],d=metres(nodes[a],nodes[b])
    if(road[5]>=0)link(a,b,d)
    if(road[5]<=0)link(b,a,d)
  }
  const graph={nodes,incoming(n,v,offer){
    for(let i=head[n];i!==-1;i=next[i]){
      const cost=v+length[i]
      offer(from[i],cost,n,cost)
    }
  }}
  const snap=p=>index.closest(...p,allowed)
  const stops=[]
  for(const [id,f,cm,trade,address,building] of rows){
    if(!(stops.length%128))yield
    const lane=index.lane(id),t=f/1000,d=Math.sqrt(lane.d2)
    const {a,dx,dz}=lane,side=cm/100/d
    const at=[a[0]+t*dx+side*dz,a[1]+t*dz-side*dx]
    const place=({4:'Kitchen',5:'Café',9:'Electronics',10:'Tailor',11:'Grocer'})[trade]
    stops.push({at,trade,address,building,name:place?place+' · '+address:address,hit:{lane,t,directed:true}})
  }
  const counters=stops.filter(p=>p.trade),far=stops.filter(p=>/^(Bhaktapur|Patan|Kirtipur|Lakeside|Old Bazaar)$|airport/i.test(p.address))
  function* directions(p){return {hit:p.hit,field:yield* route(graph,p.hit),snap}}
  return {graph,stops,counters,far,snap,directions,allowed}
}
export const metres=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function distance({lane:l,t},{field,hit}){
  const d=Math.sqrt(l.d2)
  if(hit.lane===l&&(!l.way||l.way*(hit.t-t)>=0))return Math.abs(hit.t-t)*d
  return Math.min(l.way>0?Infinity:field.cost[l.from]+t*d,l.way<0?Infinity:field.cost[l.to]+(1-t)*d)
}
function nearest(list,p,n,min=0){
  const best=[]
  for(const q of list){
    const d=(q.at[0]-p[0])**2+(q.at[1]-p[1])**2
    if(d<=min*min||best.length===n&&best[n-1].d<=d)continue
    let i=best.length
    while(i&&best[i-1].d>d)i--
    best.splice(i,0,{q,d})
    if(best.length>n)best.pop()
  }
  return best.map(e=>e.q)
}
// Prefer short approaches, with occasional longer trips from every district.
export function itinerary(map,at,mode,person,random=Math.random){
  const pick=list=>list[Math.floor(random()*list.length)]
  const near=(...a)=>pick(nearest(...a))
  const first=near(mode==='delivery'?map.counters:map.stops,at,4)
  const long=mode==='taxi'&&random()<.39?map.far.filter(p=>metres(p.at,first.at)>1250):[]
  const last=long.length?pick(long):near(map.stops,first.at,36,450)
  const stops=[first,last]
  if(mode==='delivery'&&random()<.32)stops.push(near(map.stops.filter(q=>q!==first),last.at,15,300))
  else if(mode!=='delivery'&&person.role==='photo'){
    const mid=first.at.map((x,i)=>(x+last.at[i])/2)
    stops.splice(1,0,near(map.stops.filter(q=>!stops.includes(q)),mid,3))
  }
  return stops
}
export function* quote(map,at,stops){
  const legs=[]
  for(const stop of stops){
    const from=legs.at(-1)?.stop.hit??map.snap(at)
    function* leg(to){
      const way=yield* map.directions(to)
      return {way,stop:to,distance:distance(from,way)}
    }
    let best=yield* leg(stop)
    // A nearby counter can sit at the wrong end of a very long one-way.
    // Compare up to two more legal approaches before advertising a detour.
    if(!legs.length&&best.distance>Math.max(1300,metres(at,stop.at)*2.5)){
      const options=(stop.trade?map.counters:map.stops).filter(p=>!stops.includes(p)&&metres(p.at,stops[1].at)>350)
      for(const p of nearest(options,at,2)){
        const other=yield* leg(p)
        if(other.distance<best.distance)best=other
        if(best.distance<800)break
      }
    }
    legs.push(best)
  }
  return legs
}
