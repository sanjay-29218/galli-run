// Writes src/story/paths.js: the ways of the people one follows, races and runs after in the story,
// along the connected streets.  node scripts/story-bake.mjs [--print]
import {writeFileSync} from 'node:fs'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {places} from '../src/places/index.js'
// name: [how, from, by way of…, to]. A van keeps off footpaths and narrow lanes, a runner takes all.
const ways={
  alleys:['bike',[188,-483],[-56,-545],[-175,-183],[51,4],[324,-151]],
  van:['van',[1719,1330],[1103,1260],[-363,1302]],
  cousin:['foot',[-3192,2947],[-3060,3205],[-3005,3290]],
  race:['bike',[5204,-1600],[3700,-1530],[1145,-262]]
}
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
const main=(()=>{const seen=new Uint8Array(data.nodes.length),todo=[data.stops[0]];seen[todo[0]]=1;while(todo.length)for(const n of graph.edges[todo.pop()].keys())if(!seen[n]){seen[n]=1;todo.push(n)}return seen})()
const toll={foot:e=>e.metres,bike:e=>e.metres*(e.kind===0||e.width<2.8?8:1),van:e=>e.metres*(e.kind===0||e.width<4?20:e.kind===1?2:1)}
function snap(p){const {lane,t}=index.closest(...p,l=>main[l.from]&&graph.edges[l.from].has(l.to));return t<.5?lane.from:lane.to}
function way(a,b,cost){
  const best=new Map([[a,0]]),from=new Map(),open=[[0,a]]
  while(open.length){
    let k=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[k][0])k=i
    const [d,n]=open.splice(k,1)[0]
    if(n===b)break
    if(d>best.get(n))continue
    for(const [m,e] of graph.edges[n]){const c=d+cost(e);if(c<(best.get(m)??Infinity)){best.set(m,c);from.set(m,n);open.push([c,m])}}
  }
  const out=[b];while(out[0]!==a)out.unshift(from.get(out[0]))
  return out
}
const lines=[]
for(const [name,[how,...stops]] of Object.entries(ways)){
  const ids=stops.map(snap),list=[ids[0]]
  for(let i=1;i<ids.length;i++)list.push(...way(ids[i-1],ids[i],toll[how]).slice(1))
  let m=0,narrow=99
  for(let i=1;i<list.length;i++){const e=graph.edges[list[i-1]].get(list[i]);m+=e.metres;narrow=Math.min(narrow,e.width)}
  console.log(name,list.length,'points',Math.round(m),'m, narrowest',narrow)
  lines.push('  '+name+':'+JSON.stringify(list.flatMap(n=>data.nodes[n].map(v=>Math.round(v*10)))))
}
if(!process.argv.includes('--print'))writeFileSync('src/story/paths.js','// Baked by scripts/story-bake.mjs: decimetres, x and z in turn.\nexport const paths={\n'+lines.join(',\n')+'\n}\n')
