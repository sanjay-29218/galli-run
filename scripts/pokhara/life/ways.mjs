// Which mapped paths the trekkers, porters and mules of the hills walk on: the shortest way on foot
// between points of the real map, thinned to 8 m, written to data/pokhara/life-ways.js.
//   sh scripts/pokhara/run scripts/pokhara/life/ways.mjs
import {writeFileSync} from 'node:fs'
import {data,index,rise} from './world.mjs'
const links=new Map(),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
for(const [w,,kind,ids] of data.roads)for(let i=1;i<ids.length;i++){
  const a=ids[i-1],b=ids[i],l=far(data.nodes[a],data.nodes[b])
  // Paths first: a hill road is only taken where no path leads on.
  const cost=l*(kind===0?1:kind===1?1.7:3)
  for(const [p,q] of [[a,b],[b,a]]){if(!links.has(p))links.set(p,[]);links.get(p).push([q,cost,w,kind])}
}
const nearest=p=>{let best,d=1e9;for(const n of links.keys()){const k=far(data.nodes[n],p);if(k<d){d=k;best=n}}return best}
function way(from,to){
  const a=nearest(from),b=nearest(to),cost=new Map([[a,0]]),back=new Map(),open=[[0,a]]
  const push=e=>{let i=open.push(e)-1;while(i){const k=i-1>>1;if(open[k][0]<=e[0])break;open[i]=open[k];i=k}open[i]=e}
  const pull=()=>{
    const top=open[0],e=open.pop(),n=open.length
    if(n){let i=0;for(;;){let k=2*i+1;if(k>=n)break;if(k+1<n&&open[k+1][0]<open[k][0])k++;if(open[k][0]>=e[0])break;open[i]=open[k];i=k}open[i]=e}
    return top
  }
  while(open.length){
    const [c,n]=pull()
    if(n===b)break
    if(c>cost.get(n))continue
    for(const [q,l] of links.get(n)){const d=c+l;if(d<(cost.get(q)??1e12)){cost.set(q,d);back.set(q,n);push([d,q])}}
  }
  const out=[];for(let n=b;n!=null;n=back.get(n))out.unshift(data.nodes[n]);return out
}
const spec={
  sarangkot:[[-1340,-1560],[-1680,-3740]],
  ridge:[[-1680,-3740],[-2500,-4600]],
  pagoda:[[-1180,1700],[-2300,960]],
  north:[[-1960,-1720],[-2600,-3600]]
}
const out={}
for(const [name,[a,b]] of Object.entries(spec)){
  const p=way(a,b),thin=[p[0]]
  for(let i=1;i<p.length;i++){
    const q=thin.at(-1),n=Math.max(1,Math.round(far(q,p[i])/8))
    if(far(q,p[i])<3&&i<p.length-1)continue
    for(let k=1;k<=n;k++)thin.push([q[0]+(p[i][0]-q[0])*k/n,q[1]+(p[i][1]-q[1])*k/n])
  }
  out[name]=thin.map(q=>q.map(v=>Math.round(v*10)/10))
  let l=0,inside=0;for(let i=1;i<thin.length;i++){l+=far(thin[i-1],thin[i]);if(index.inside(...thin[i],.2))inside++}
  console.log(name,p.length,'nodes',Math.round(l),'m from',thin[0].map(Math.round),'to',thin.at(-1).map(Math.round),'climbs',Math.round(rise(...p[0])),Math.round(rise(...p.at(-1))),'in walls',inside)
}
writeFileSync('data/pokhara/life-ways.js','// Written by scripts/pokhara/life/ways.mjs from OpenStreetMap paths.\nexport const ways='+JSON.stringify(out)+'\n')
