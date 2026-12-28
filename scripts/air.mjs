// Flies both aircraft at random through the real city and checks that nothing is entered.
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {Batch} from '../src/batch.js'
import {boardUp,flyStep,CRAFT} from '../src/flight.js'
const data=valley(),index=cityIndex(data,places)
let t=performance.now()
for(const p of places){const b=new Batch();p.draw(b,false);const a=performance.now();index.shapeOf(b.data,10);console.log(p.name,'far shape',(performance.now()-a).toFixed(1),'ms, top',index.roof(...p.at)?.toFixed(1))}
const [a,b,c,d]=data.bounds
const world={wing:[data.wing[0]-40,data.wing[1]+40,data.wing[2]-40],bounds:[a+40,b+40,c-40,d-40],ground:(x,z)=>index.raised(x,z)??0,roof:index.roof,hit:index.hit}
let seed=77;const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
let time=0,steps=0,bumps=0,stuck=0,landed=0,slow=0
for(const kind of Object.keys(CRAFT))for(let run=0;run<24;run++){
  const p=run<places.length?places[run].at:data.nodes[Math.floor(rnd()*data.nodes.length)],x=Math.max(a+300,Math.min(c-300,p[0])),z=Math.max(b+300,Math.min(d-300,p[1]))
  const r=boardUp(kind,[x+90,z+90],60+rnd()*60,rnd()*6);let input={throttle:1,steer:0,climb:0}
  let still=0
  for(let i=0;i<60*45;i++){
    if(i%80===0)input={throttle:rnd()<.8?1:-1,steer:rnd()*2-1,climb:r.y<8?1:rnd()<.35?1:-.7,boost:rnd()<.3}
    const s=performance.now(),q=flyStep(r,1/60,input,world),ms=performance.now()-s
    time+=ms;steps++;if(ms>3)slow++;if(q.crash>4)bumps++;if(r.landed)landed++
    assert(Number.isFinite(r.pos[0]+r.y),'finite')
    const top=index.roof(...r.pos)??0
    assert(r.y>=top-.6,`${kind} inside a roof at ${r.pos} y ${r.y} top ${top}`)
    still=q.moved<.001&&r.y<top+30&&!r.landed?still+1:0;if(still===600)stuck++
  }
}
console.log(steps,'steps',(time/steps*1000).toFixed(0),'µs each,',slow,'over 3 ms,',bumps,'bumps,',landed,'landed,',stuck,'stuck')
