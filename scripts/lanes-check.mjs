// Every mapped street near a hand-built place must stay walkable: no step taller than one
// can climb across it, and none ending in the air. Prints where one is.
import './ground.mjs'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {extras} from '../src/landmarks/index.js'
import {newSession} from '../src/session.js'
const data=valley();data.add(extras);const index=cityIndex(data,places),STEP=.42;let bad=0,seen=0
const session=newSession(data,index),tested=new Set()
let reference,external=0,connected=0
const home=session.state().field.cost
// Check the centre line as well as arrival. Session movement can slide
// along a wall, so a target alone could allow a detour around an obstruction.
function leg(s,a,b){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])
  let left=Math.ceil(len*60/4.2)+45
  while(left>0){
    const [x,z]=s.state().pos,dx=b[0]-x,dz=b[1]-z,d=Math.hypot(dx,dz)
    if(d<.05)return
    if(Math.abs((x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]))>len*.4)return {offLine:[x,z]}
    const frames=Math.min(5,Math.max(1,Math.floor(d*60/4.2)))
    for(let i=0;i<frames;i++)s.step(1/60,[dx,dz,4.2])
    left-=frames
  }
  return {stuck:s.state().pos,target:b}
}
// visit pushes a spawn away from buildings even over a legal underpass.
// In that case walk in from a nearby junction before starting the test.
function walk(s,from,to){
  const a=data.nodes[from],b=data.nodes[to]
  s.visit(a)
  const pos=s.state().pos
  if(Math.hypot(pos[0]-a[0],pos[1]-a[1])>.05&&leg(s,pos,a)){
    const next=new Map([[from,null]])
    let reached=false
    for(const [node] of next){
      if(next.size>40||reached)break
      for(const [neighbor] of s.graph.edges[node]){
        if(next.has(neighbor))continue
        next.set(neighbor,node)
        const start=data.nodes[neighbor]
        s.visit(start)
        const [x,z]=s.state().pos
        if(Math.hypot(x-start[0],z-start[1])>.05)continue
        let i=neighbor
        while(i!==from&&!leg(s,data.nodes[i],data.nodes[next.get(i)]))i=next.get(i)
        if(i===from){reached=true;break}
      }
    }
    if(!reached)return {unreachableStart:a}
  }
  return leg(s,a,b)
}
// --part 1/3 takes every third lane, so three runs side by side cover them all.
const [part,parts]=(process.argv[process.argv.indexOf('--part')+1]?.match(/^(\d+)\/(\d+)$/)?.slice(1)??[1,1]).map(Number)
if(process.argv.includes('--part')&&!(part>=1&&part<=parts&&parts>1))throw new Error('--part needs something like 1/3')
for(const p of places){
  const found=[],r=p.radius
  for(let i=Math.floor((p.at[0]-r)/64);i<=Math.floor((p.at[0]+r)/64);i++)for(let j=Math.floor((p.at[1]-r)/64);j<=Math.floor((p.at[1]+r)/64);j++)for(const l of index.lanesIn(i,j)){
    if(tested.has(l.id))continue
    tested.add(l.id)
    if(tested.size%parts!==part-1)continue
    const len=Math.sqrt(l.d2),n=Math.ceil(len/.1);let last=null;seen++
    for(let k=0;k<=n;k++){
      const x=l.a[0]+l.dx*k/n,z=l.a[1]+l.dz*k/n,h=index.raised(x,z)??0
      if(last!==null&&Math.abs(h-last)>STEP){found.push({at:[+x.toFixed(1),+z.toFixed(1)],step:+(h-last).toFixed(2),kind:l.k,name:l.name||'path',way:l.way})}
      last=h
    }
    for(const [from,to] of [[l.from,l.to],[l.to,l.from]]){
      const failure=walk(session,from,to)
      if(!failure)continue
      // Generic buildings can cover a disconnected path even without a
      // landmark. Report these separately, keeping the same hidden IDs.
      reference??=newSession(data,cityIndex(data),session.graph)
      if(walk(reference,from,to)){
        external++
        if(Number.isFinite(home[from]))connected++
        if(process.argv.includes('--all'))console.log('Also blocked without places',JSON.stringify({from,to,...failure}))
      }else found.push({a:data.nodes[from],b:data.nodes[to],...failure})
    }
  }
  if(found.length){bad+=found.length;console.log(p.name,found.length);for(const f of found.slice(0,40))console.log('  ',JSON.stringify(f))}
}
if(!seen){console.log('No lanes were checked');process.exit(1)}
console.log(seen,'lanes checked both ways,',bad,'blocked by places')
console.log(external,'directions also blocked without places,',connected,'on the connected network (--all for details)')
process.exit(bad?1:0)
