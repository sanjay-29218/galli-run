// Lays the races of src/games/ along the mapped streets and writes src/games/routes-map.js.
// Run it after roads change: node scripts/games-routes.mjs (add --check to verify only).
import {readFileSync,writeFileSync} from 'node:fs'
import {valley} from './load.mjs'
import {routes} from '../src/games/routes.js'

const data=valley(),{nodes,roads}=data,out=new Map(),known=new Map()
const seen=new Map()
for(const [w,name,kind,ids,open,way] of roads){
  if(!open||kind===0||w<2.2)continue
  for(let i=1;i<ids.length;i++){
    const a=ids[i-1],b=ids[i],m=Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1])
    const put=(p,q)=>{(out.get(p)??out.set(p,[]).get(p)).push([q,m,w,kind,name]);known.set(p+','+q,[m,w,kind,name])}
    if(way>=0)put(a,b)
    if(way<=0)put(b,a)
  }
}
// A stop lies on a road of the wanted size.
const near=(x,z,wide)=>{let best=1e9,n=-1;for(const [id,ways] of out){if(!ways.some(e=>e[3]>=wide))continue;const d=(nodes[id][0]-x)**2+(nodes[id][1]-z)**2;if(d<best){best=d;n=id}}return n}
function path(a,b,wide,shun){
  const cost=new Map([[a,0]]),from=new Map(),heap=[[0,a]]
  const up=()=>{let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}}
  const down=()=>{let i=0;for(;;){let j=2*i+1;if(j>=heap.length)break;if(heap[j+1]?.[0]<heap[j][0])j++;if(heap[i][0]<=heap[j][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j}}
  while(heap.length){
    const [c,n]=heap[0],last=heap.pop();if(heap.length){heap[0]=last;down()}
    if(n===b)break
    if(c>cost.get(n))continue
    for(const [q,m,w,kind] of out.get(n)??[]){
      const next=c+m*(kind<wide?5:1)*(w<3?1.8:1)*(shun.has(n+','+q)||shun.has(q+','+n)?4:1)
      if(next<(cost.get(q)??1e9)){cost.set(q,next);from.set(q,n);heap.push([next,q]);up()}
    }
  }
  if(!from.has(b))throw Error('No way from '+a+' to '+b)
  const list=[b];while(list[0]!==a)list.unshift(from.get(list[0]))
  return list
}
const made={}
for(const r of routes){
  const ids=[],shun=new Set()
  const stops=r.via.map(p=>near(...p,r.wide??1))
  for(let i=1;i<stops.length;i++){
    const part=path(stops[i-1],stops[i],r.wide??1,shun)
    for(let k=1;k<part.length;k++)shun.add(part[k-1]+','+part[k])
    ids.push(...part.slice(ids.length?1:0))
  }
  // A stop that lies up a side street would mean turning round on the spot: leave the detour out.
  for(let i=1;i<ids.length-1;)if(ids[i-1]===ids[i+1]){ids.splice(i,2);i=Math.max(1,i-1)}else i++
  let far=0,narrow=99;const names=[],line=[]
  ids.forEach((id,i)=>{
    const e=i?known.get(ids[i-1]+','+id):known.get(id+','+ids[1])
    if(i)far+=e[0]
    narrow=Math.min(narrow,e[1]);if(e[3]&&names.at(-1)!==e[3])names.push(e[3])
    line.push(Math.round(nodes[id][0]*10),Math.round(nodes[id][1]*10),Math.round(e[1]*10))
  })
  made[r.id]=line
  console.log(r.id.padEnd(9),Math.round(far)+' m',ids.length+' points','narrowest',narrow,'|',names.slice(0,12).join(', '))
}
const file=new URL('../src/games/routes-map.js',import.meta.url)
const text='// Made by scripts/games-routes.mjs from the mapped streets: x, z and width in decimetres, point after point.\nexport const lines='+JSON.stringify(made)+'\n'
if(process.argv.includes('--check')){
  if(readFileSync(file,'utf8')!==text){console.error('Run node scripts/games-routes.mjs: the streets have changed.');process.exit(1)}
}else writeFileSync(file,text)
