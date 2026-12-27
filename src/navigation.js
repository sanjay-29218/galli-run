// Pure metre-based simulation shared by the renderer, tests and a future room server.
export const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
export const lerp = (a,b,t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
export function network(nodes, roads) {
  const edges = nodes.map(() => new Map())
  for (const [width, name, kind, ids, open] of roads) {
    if (!open) continue
    for (let i=1; i<ids.length; i++) {
      const a=ids[i-1], b=ids[i], metres=length(nodes[a],nodes[b])
      if (metres < 0.03) continue
      edges[a].set(b, {metres,name,width,kind})
      edges[b].set(a, {metres,name,width,kind})
    }
  }
  return {nodes,edges}
}
// Distance field is rebuilt only when the player changes destination.
export function field(graph, goal) {
  const {nodes,edges} = graph, next = new Int32Array(nodes.length).fill(-1)
  const cost = new Float64Array(nodes.length).fill(Infinity)
  const queue = [[0,goal]]
  cost[goal]=0
  while(queue.length) {
    let idx=0
    for (let i=1; i<queue.length; i++) if(queue[i][0]<queue[idx][0]) idx=i
    const [d,n] = queue[idx]
    queue[idx] = queue[queue.length-1]
    queue.pop()
    if (d>cost[n]) continue
    for(const [m,e] of edges[n]){
      const candidate=d+e.metres
      if (candidate < cost[m]) {cost[m]=candidate; next[m]=n; queue.push([candidate,m])}
    }
  }
  return {cost,next,goal}
}
export function nearest(graph, point, allowed, max=Infinity) {
  let id=-1
  graph.nodes.forEach((p,i)=>{
    if(allowed && !Number.isFinite(allowed.cost[i])) return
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
  function advance(ds,f,orientation,onArrive) {
    if(ds<=0) return 0
    const orig=travel
    function reverse() { const swap=a; a=b; b=swap; t=1-t }
    if(a!==b){
      const dx=nodes[b][0]-nodes[a][0], dz=nodes[b][1]-nodes[a][1]
      if (orientation ? dx*orientation[0]+dz*orientation[1] < -0.38*metres : front(f)===a) reverse()
    }
    while(ds>1e-8) {
      if(a===b) {
        let best=f?.next[a]??-1
        if (orientation) {
          let max=0.01; best=-1
          for (const [id,e] of edges[a]) {
            const dot=((nodes[id][0]-nodes[a][0])*orientation[0]+(nodes[id][1]-nodes[a][1])*orientation[1])/e.metres
            if(dot>max) { max=dot; best=id }
          }
        }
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
  return {get a(){return a},get b(){return b},get heading(){return heading},get travel(){return travel},point,front,distance,advance}
}
