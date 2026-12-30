// nice node scripts/low-walls-check.mjs   Walks at every low wall and bench: it stops a
// walker, a jump at a run gets over it, and nobody ends up inside or stuck on it.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {newSession} from '../src/session.js'
import {low} from '../src/low-walls-map.js'
const data=valley(),index=cityIndex(data,places),s=newSession(data,index)
let walls=0,over=0,blocked=0,step=0,crowded=0
const faults=[]
for(const p of places)for(let i=0,l=low[p.name]??[];i<l.length;i+=2){
  const poly=p.solids[l[i]],top=l[i+1]/100,n=[0,1,2,3].map(k=>Math.hypot(poly[(k+1)%4][0]-poly[k][0],poly[(k+1)%4][1]-poly[k][1]))
  const k=n[0]+n[2]>n[1]+n[3]?0:1,c=[0,1].map(j=>poly.reduce((v,q)=>v+q[j],0)/4),u=[(poly[k+1][0]-poly[k][0])/n[k],(poly[k+1][1]-poly[k][1])/n[k]],w=[-u[1],u[0]]
  walls++
  let sides=0
  for(const side of [1,-1]){
    const half=Math.min(n[1-k],n[3-k]||9)/2,a=[c[0]+w[0]*side*(half+1.6),c[1]+w[1]*side*(half+1.6)],go=[-w[0]*side,-w[1]*side]
    const past=()=>{const q=s.state().pos;return ((q[0]-c[0])*w[0]+(q[1]-c[1])*w[1])*-side}
    const run=jump=>{
      s.visit(a,0);const q=s.state().pos,h=s.state().y
      if(Math.hypot(q[0]-a[0],q[1]-a[1])>.05||index.inside(a[0]+go[0]*(half*2+3.2),a[1]+go[1]*(half*2+3.2),.45))return null
      for(let f=0;f<150;f++){
        if(jump&&-past()<half+1&&!s.state().airborne&&past()<0)s.jump()
        s.step(1/60,[...go,4.2])
        if(past()>half+.45)return true
      }
      return h
    }
    const r=run(false)
    if(r===null)continue
    sides++
    // A wall of a step's height is simply stepped over.
    if(r===true)top<=.45+(index.raised(...a)??0)?step++:faults.push([p.name,l[i],top,'walked through'])
    else blocked++
    if(run(true)===true)over++
    else faults.push([p.name,l[i],top,'jump fails at',...s.state().pos.map(v=>v.toFixed(1)),s.state().y.toFixed(2)])
    // Standing on it and stepping off slowly.
    s.visit(a,0)
    for(let f=0;f<200;f++){if(-past()<half+1&&past()<-half&&!s.state().airborne)s.jump();s.step(1/60,past()<0?[...go,1.5]:null)}
    const from=s.state().pos;let moved=0
    for(let f=0;f<120;f++)s.step(1/60,[...go,1.5])
    moved=Math.hypot(s.state().pos[0]-from[0],s.state().pos[1]-from[1])
    if(moved<.4&&s.state().y>.05&&past()<half+.4)faults.push([p.name,l[i],top,'stuck on top'])
  }
  if(!sides)crowded++
}
// A railing at the kerb: a row of posts 65 cm apart with a height, as src/streets-edge.js sets it.
{
  const [x,z]=[4910,790],rail=(u,v)=>Array.from({length:20},(_,i)=>Object.assign([x-6+i*.65,z,.27],{low:.93})).filter(o=>Math.hypot(o[0]-u,o[1]-v)<2)
  for(const jump of [false,true]){
    s.obstacles=rail;s.visit([x,z+3],0)
    for(let f=0;f<120;f++){const p=s.state().pos;if(jump&&p[1]<z+1.5&&p[1]>z)s.jump();s.step(1/60,[0,-1,4.2])}
    assert.equal(s.state().pos[1]<z-1,jump,'railing '+(jump?'holds a jump':'lets a walker through'))
  }
  s.obstacles=()=>[]
}
console.log(walls,'low walls:',blocked,'runs stopped,',step,'stepped over,',over,'jumped over,',crowded,'without room for a run-up,',faults.length,'faults')
for(const f of faults.slice(0,30))console.log(...f)
assert(!faults.length)
