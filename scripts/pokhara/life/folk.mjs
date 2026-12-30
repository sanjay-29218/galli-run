// Finds where small groups of the city's own crowd stand and talk, on top of data/pokhara/life.js:
// students at Prithvi Narayan Campus, travellers and porters at the bus park, slow evenings at the bars.
//   sh scripts/pokhara/run scripts/pokhara/life/folk.mjs
// Written to data/pokhara/life-folk.js as [x, z, yaw, what, kind, from hour, to hour]. Run again when a site moves.
import {writeFileSync} from 'node:fs'
import {index,places,rise,water} from './world.mjs'
import {solid} from './clutter.mjs'
import {spots} from '../../../data/pokhara/life-spots.js'
import {people} from '../../../data/pokhara/life.js'
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),tau=Math.PI*2,round=v=>Math.round(v*10)/10
const others=[...people,...places.flatMap(p=>p.visitors??[]).map(v=>[v.x,v.z]),...Object.values(spots).flat()],trees=places.flatMap(p=>p.trees??[]),out=[]
const wide={fires:3,yoga:3.6,corn:1.5,bicycles:2.6,stalls:2.1,beads:1.7},still=Object.entries(spots).flatMap(([k,l])=>l.map(([x,z])=>[x,z,wide[k]]))
const lane=(x,z)=>{const h=index.nearest(x,z);return h?h.d-h.lane.w/2:99}
const level=(x,z)=>rise(x,z)+index.level(x,z)
function free(x,z){
  if(index.inside(x,z,.45)||water(x,z)||lane(x,z)<.45||[0,1,2,3].some(i=>water(x+Math.sin(i*tau/4),z+Math.cos(i*tau/4))||Math.abs(level(x+.5*Math.sin(i*tau/4),z+.5*Math.cos(i*tau/4))-level(x,z))>.13))return false
  if(solid(x,z).some(([a,b,s])=>far([a,b],[x,z])<s+.35))return false
  return !others.some(p=>far(p,[x,z])<1.3)&&!out.some(p=>far(p,[x,z])<.75)&&!trees.some(t=>far(t,[x,z])<.8)&&!still.some(s=>far(s,[x,z])<s[2])
}
let seed=7;const roll=()=>(seed=(seed*16807)%2147483647)/2147483647
// One circle of people round a free middle, everybody turned to it.
function circle(at,near,away,from,to,who,r=.62){
  for(let k=0;k<4000;k++){
    const a=roll()*tau,d=near+(away-near)*Math.sqrt(roll()),x=at[0]+d*Math.sin(a),z=at[1]+d*Math.cos(a),turn=roll()*tau
    const all=who.map((w,i)=>{const b=turn+i*tau/who.length;return [round(x+r*Math.sin(b)),round(z+r*Math.cos(b)),round(Math.atan2(-Math.sin(b),Math.cos(b))),...w,from,to]})
    if(out.some(p=>far(p,[x,z])<3.2)||!all.every(([u,v])=>free(u,v)))continue
    out.push(...all);return
  }
  throw Error('No place for a group at '+at)
}
const site=n=>places.find(p=>p.name===n),steps=site('Prithvi Narayan Campus').stops[0],counter=site('Tourist Bus Park').stops[0]
// Morning classes begin at six in Nepal; the lawn is full until the afternoon.
circle(steps,2,16,6,17,[['talk','F08'],['listen','M03']]);circle(steps,3,20,6.5,16.5,[['talk','M15'],['listen','F06'],['read','M08']]);circle(steps,3,24,8,17,[['read','F03'],['talk','F08'],['phone','M03']]);circle(steps,3,24,9,16,[['tea','M08'],['talk','M15']])
circle(steps,6,30,6,12,[['read','M03'],['listen','F06']]);circle(steps,6,30,11,17,[['photo','F08'],['phone','F06']])
// The coaches for Kathmandu leave between six and eight, others come in at three.
circle(counter,3,22,5,9,[['call','M02'],['listen','F08'],['phone','M08']]);circle(counter,4,30,5,10,[['talk','M05'],['listen','F14'],['tea','M17']]);circle(counter,6,34,5.5,18,[['tea','M02'],['talk','M05']]);circle(counter,6,36,13.5,19,[['call','M02'],['photo','F06']]);circle(counter,6,36,14,19,[['talk','M17'],['tea','M05'],['listen','M07']])
// Evenings by the water: nobody hurries.
for(const [x,z] of [[-1249.6,-103.6],[-1262,-59],[-1262,60],[-1147,147],[-1270,-150],[-1213,-300]]){circle([x,z],3,26,17,22.5,[['tea','M15'],['listen','F08']]);circle([x,z],3,30,18,22.8,[['talk','F06'],['tea','M03'],['listen','M08']])}
writeFileSync('data/pokhara/life-folk.js','// Written by scripts/pokhara/life/folk.mjs: [x, z, yaw, what, kind, from hour, to hour].\nexport const folk='+JSON.stringify(out)+'\n')
console.log(out.length,'people')
