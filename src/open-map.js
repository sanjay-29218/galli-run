import {streetData,unpack} from './valley.js'
import {tileTables} from './open-tables.js'
import {network,field} from './navigation.js'
import {within} from './survey.js'

// Time stamps from a worker are relative to its own creation.
export function prepareMap(bytes,ready){
  const times={},mark=name=>times[name]=performance.timeOrigin+performance.now()
  const valley=unpack(bytes,ready),{head,c,start,kind}=valley
  const {nodes,roads}=streetData(head,c)
  mark('valley')
  const tables=tileTables({nodes,roads,start,count:kind.length,xy:c.ring,bounds:head.bounds})
  mark('tables')
  const graph=network(nodes,roads,within(head),true)
  mark('network')
  const fields=head.stops.slice(1,3).map(goal=>field(graph,goal))
  mark('fields')
  // Preserve Map insertion order and duplicate-road resolution exactly.
  const first=new Uint32Array(nodes.length+1)
  for(let i=0;i<nodes.length;i++)first[i+1]=first[i]+graph.edges[i].size
  const n=first[nodes.length],to=new Uint32Array(n),road=new Uint32Array(n),length=new Float64Array(n)
  let j=0
  for(const links of graph.edges)for(const [b,e] of links){
    to[j]=b;road[j]=e.road;length[j++]=e.metres
  }
  return {valley,tables,fields,times,links:{first,to,road,length}}
}

// Traffic, walkers and the guide generally touch only a handful of junctions.
// Cache each real Map on demand instead of cloning the worker's entire graph.
export function openNetwork({nodes,roads},{first,to,road,length}){
  const edges=new Proxy(new Array(nodes.length),{
    get(cache,key){
      if(key in cache||typeof key!=='string')return cache[key]
      const i=Number(key)
      if(!Number.isInteger(i)||i<0||i>=nodes.length)return
      const links=new Map()
      for(let j=first[i];j<first[i+1];j++){
        const [width,name,kind]=roads[road[j]]
        links.set(to[j],{metres:length[j],width,name,kind})
      }
      return cache[i]=links
    }
  })
  return {nodes,edges}
}
