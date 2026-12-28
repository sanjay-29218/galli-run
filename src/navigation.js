// Pure metre-based simulation shared by the renderer, tests and a future room server.
export const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const lerp = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
// `fits(a,b)` leaves out segments a player can't use, such as those beyond the map edge.
export function network(nodes, roads, fits, compact=false) {
  const edges = nodes.map(() => new Map())
  for (const [road,[width, name, kind, ids, open]] of roads.entries()) {
    if (!open) continue
    for (let i=1; i<ids.length; i++) {
      const a=ids[i-1], b=ids[i], metres=length(nodes[a],nodes[b])
      if (metres < 0.03 || fits && !fits(nodes[a],nodes[b])) continue
      const edge=compact?{metres,road}:{metres,name,width,kind}
      edges[a].set(b,edge)
      edges[b].set(a,edge)
    }
  }
  return {nodes,edges}
}
// Distance field is rebuilt only when the player changes destination.
export function field(graph, goal) {
  const {nodes,edges} = graph, next = new Int32Array(nodes.length).fill(-1)
  const cost = new Float64Array(nodes.length).fill(Infinity)
  // Binary heap of [distance, node] pairs in flat arrays.
  const far=[0],at=[goal]
  cost[goal]=0
  while(at.length){
    const d=far[0],n=at[0],lastD=far.pop(),lastN=at.pop(),size=at.length
    if(size){
      let i=0
      for(;;){
        let k=i*2+1
        if(k>=size)break
        if(k+1<size&&far[k+1]<far[k])k++
        if(far[k]>=lastD)break
        far[i]=far[k];at[i]=at[k];i=k
      }
      far[i]=lastD;at[i]=lastN
    }
    if(d>cost[n])continue
    for(const [m,e] of edges[n]){
      const c=d+e.metres
      if(c<cost[m]){
        cost[m]=c;next[m]=n
        let i=at.length
        while(i){const up=(i-1)>>1;if(far[up]<=c)break;far[i]=far[up];at[i]=at[up];i=up}
        far[i]=c;at[i]=m
      }
    }
  }
  return {cost,next,goal}
}
export function nearest(graph, point, allowed, max=Infinity) {
  let id=-1
  graph.nodes.forEach((p,i)=>{
    if(Math.abs(p[0]-point[0])>=max||Math.abs(p[1]-point[1])>=max||allowed&&!Number.isFinite(allowed.cost[i]))return
    const d=length(point,p)
    if (d<max) { max=d; id=i }
  })
  return id
}
export function pathTo(f, start) {
  const list=[]
  for(let n=start;n!==-1;n=f.next[n]) {list.push(n); if(n===f.goal) break}
  return list
}
export function walker(graph, start) {
  let a=start,b=start,t=0,travel=0,heading=0,metres=0
  const {nodes,edges}=graph
  function point() {return lerp(nodes[a],nodes[b],t)}
  function front(f) {
    if (a===b) return a
    return f.cost[a]+metres*t < f.cost[b]+metres*(1-t) ? a:b
  }
  function distance(f) {
    const n=front(f)
    return f.cost[n]+(n===a?t:1-t)*metres
  }
  function advance(ds,f,onArrive) {
    if(ds<=0) return 0
    const orig=travel
    function reverse() { const swap=a; a=b; b=swap; t=1-t }
    if(a!==b){
      if (front(f)===a) reverse()
    }
    while(ds>1e-8) {
      if(a===b) {
        const best=f?.next[a]??-1
        if(best===-1 || best===a) break
        b=best; metres=edges[a].get(b).metres; t=0
      }
      const step=Math.min(ds,metres*(1-t))
      t+=step/metres; ds-=step; travel+=step
      heading=Math.atan2(nodes[b][0]-nodes[a][0],nodes[a][1]-nodes[b][1])
      if(t>=1-1e-8) {
        a=b; t=0; metres=0
        if(onArrive?.(a)) break
      }
    }
    return travel-orig
  }
  // Put the walker on a lane, t of the way from one node to the next.
  function place(from,to,at) {a=from;b=to;t=at;metres=edges[a].get(b).metres}
  return {place,get a(){return a},get b(){return b},get heading(){return heading},get travel(){return travel},point,front,distance,advance}
}

// Shortest walk over open ground on a fine grid, for tapped spots and for getting
// back to a lane. Returns corner points, or null when nothing is reachable.
export function footpath(from, free, done, guess=()=>0, limit=24000, G=.4) {
  const W=4096,id=(i,j)=>(i+W/2)*W+j+W/2
  const at=(i,j)=>[from[0]+i*G,from[1]+j*G]
  const cost=new Map([[id(0,0),0]]),back=new Map(),heap=[[guess(from),0,0,0]]
  const swap=(i,j)=>{const v=heap[i];heap[i]=heap[j];heap[j]=v}
  function put(v){heap.push(v);let i=heap.length-1;while(i&&heap[(i-1)>>1][0]>heap[i][0]){swap(i,(i-1)>>1);i=(i-1)>>1}}
  function take(){
    const top=heap[0],last=heap.pop()
    if(heap.length){
      heap[0]=last
      for(let i=0;;){
        let m=i
        for(const k of [i*2+1,i*2+2])if(k<heap.length&&heap[k][0]<heap[m][0])m=k
        if(m===i)break
        swap(i,m);i=m
      }
    }
    return top
  }
  const clear=(a,b)=>{const d=length(a,b),n=Math.ceil(d/G*2);for(let i=1;i<=n;i++)if(!free(...lerp(a,b,i/n)))return false;return true}
  const seen=new Map(),open=(i,j)=>{const k=id(i,j);if(!seen.has(k))seen.set(k,free(...at(i,j)));return seen.get(k)}
  let count=0
  while(heap.length&&count++<limit){
    const [,d,i,j]=take(),k=id(i,j)
    if(d>cost.get(k))continue
    const p=at(i,j)
    if(done(p)){
      const list=[p]
      for(let q=k;back.has(q);){const [bi,bj]=back.get(q);list.push(at(bi,bj));q=id(bi,bj)}
      list.reverse()
      // Pull the path straight wherever nothing is in the way.
      const out=[];let here=0
      while(here<list.length-1){
        let next=here+1
        while(next+1<list.length&&clear(list[here],list[next+1]))next++
        out.push(list[next]);here=next
      }
      return out
    }
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
      if(!u&&!v||!open(i+u,j+v)||u&&v&&!(open(i+u,j)&&open(i,j+v)))continue
      const n=id(i+u,j+v),c=d+G*(u&&v?Math.SQRT2:1)
      if(c<(cost.get(n)??Infinity)-1e-9){cost.set(n,c);back.set(n,[i,j]);put([c+guess(at(i+u,j+v)),c,i+u,j+v])}
    }
  }
  return null
}
