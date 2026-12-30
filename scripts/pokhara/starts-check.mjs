// Every job of Pokhara can be begun in the street: nothing else starts where it starts.
//   sh scripts/pokhara/run scripts/pokhara/starts-check.mjs
import assert from 'node:assert/strict'
import {data,index,places} from './real.mjs'
import {createMissions} from '../../src/missions.js'
import {taxi,rank} from '../../src/pokhara/jobs-open.js'
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),faults=[]
// The momo round and its first door are drawn by lot, so try many.
for(let seed=0;seed<40;seed++){
  const game=createMissions({data,index,places,save:{get:()=>({seed}),set(){}}}),list=game.list()
  for(const m of list.filter(m=>!m.generated)){
    const got=game.near(m.at)
    if(got!==m)faults.push('At the start of '+m.id+' the button begins '+got?.id)
    if(m.kind!=='travel'){
      const free=index.push(m.at[0],m.at[1],.5)
      if(!free||far(free,m.at)>.6||index.wet(...m.at))faults.push(m.id+' starts in a wall or in the water')
    }
    for(const t of m.steps)for(const line of t.chat??[])if(line.length>64)faults.push('Too long to read while driving: '+line)
  }
}
assert.deepEqual([...new Set(faults)],[])
// A taxi fare is a few minutes, but every stand is somebody's way home now and then.
const roll=seed=>{let v=seed+1;return n=>(v=Math.imul(v,1664525)+1013904223>>>0)%4294967296/4294967296*n|0},fares=[],reached=new Set()
for(let seed=0;seed<200;seed++)for(let i=0;i<rank.length;i++){
  const m=taxi((id,kind,title,place,blurb,vehicle,at,steps,extra)=>({at,steps,...extra}),(at,label)=>({at,label}),roll,seed*7919,i)
  assert.ok(m.distance>400&&m.fare>50);fares.push(m.distance);reached.add(m.steps[1].label)
}
fares.sort((a,b)=>a-b);const part=f=>Math.round(fares[Math.floor(fares.length*f)])
assert.equal(reached.size,rank.length,'every stand is a goal');assert.ok(part(.5)<2900&&part(.8)<4300,'taxi fares too long: half over '+part(.5)+' m, a fifth over '+part(.8)+' m')
console.log('Every job begins where its mark stands; half of all fares are under '+part(.5)+' m, four fifths under '+part(.8)+' m')
process.exit(0)
