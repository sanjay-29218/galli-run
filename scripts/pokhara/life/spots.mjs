// Finds free ground for what stands still in the life of the lake: the nearest place to a wish that
// is dry, off every path and road, clear of houses, stalls, benches, trees and of the other spots.
//   sh scripts/pokhara/run scripts/pokhara/life/spots.mjs
// Written to data/pokhara/life-spots.js. Run again when a site moves.
import {writeFileSync} from 'node:fs'
import {index,places,rise,water} from './world.mjs'
import {solid} from './clutter.mjs'
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),tau=Math.PI*2
const trees=places.flatMap(p=>p.trees??[]),taken=[]
const folk=places.flatMap(p=>p.visitors??[]).map(v=>[v.x,v.z])
const roads=(x,z)=>{const h=index.nearest(x,z);return h?h.d-h.lane.w/2-(h.lane.k>=2?1.6:0):99} // wayside.js furnishes the edge of the streets
function free(x,z,r,edge){
  if(index.inside(x,z,r)||water(x,z)||roads(x,z)<edge+r*.8)return false
  for(let i=0;i<10;i++)if(water(x+(r+.6)*Math.sin(i*tau/10),z+(r+.6)*Math.cos(i*tau/10)))return false
  for(const [u,v] of [[0,0],[r,r],[r,-r],[-r,r],[-r,-r]])if(solid(x+u,z+v).some(([a,b,s])=>Math.hypot(a-x,b-z)<r+s+.45))return false
  // Flat enough to put a stall down, and nothing raised beneath it.
  const at=(u,v)=>rise(u,v)+index.level(u,v),c=at(x,z)
  for(let i=0;i<8;i++)if(Math.abs(at(x+r*Math.sin(i*tau/8),z+r*Math.cos(i*tau/8))-c)>.09+.05*r)return false
  return !trees.some(t=>far(t,[x,z])<r+.5)&&!folk.some(v=>far(v,[x,z])<r+.5)&&!taken.some(t=>far(t,[x,z])<r+t[2]+.5)
}
const out={}
function put(kind,wish,r,edge=.3,look=null,reach=45){
  for(let d=0;d<reach;d+=.5)for(let i=0,n=Math.max(1,Math.round(d*2));i<n;i++){
    const a=i*tau/n+d,x=wish[0]+d*Math.sin(a),z=wish[1]+d*Math.cos(a)
    if(!free(x,z,r,edge))continue
    taken.push([x,z,r])
    let h
    if(look==='street'){const {lane:l}=index.nearest(x,z),t=Math.max(0,Math.min(1,((x-l.a[0])*l.dx+(z-l.a[1])*l.dz)/l.d2));h=Math.atan2(l.a[0]+l.dx*t-x,-(l.a[1]+l.dz*t-z))}
    else h=look?Math.atan2(look[0]-x,-(look[1]-z)):0
    const p=[x,z,h].map(v=>Math.round(v*100)/100)
    ;(out[kind]??=[]).push(p);console.log(kind.padEnd(9),p.join(),d?'moved '+d+' m':'');return p
  }
  console.log(kind,wish.join(),'NO PLACE')
}
const lake=[-1480,239]
for(const q of [[-1273,-132],[-1270,-58],[-1284,-236],[-1279,70]])put('fires',q,2.7,.2,lake)
for(const q of [[-1282,-160],[-1268,-15],[-1275,140]])put('yoga',q,3.4,.2,[1000,-1200])
for(const q of [[-1262,-30],[-1276,-184],[-1268,80],[-1290,-292],[-1700,-3783],[-908,2168]])put('corn',q,1.2,.35,'street')
for(const q of [[-1104,40],[-1240,-60],[-1068,260],[-1055,-480]])put('bicycles',q,2.2,.35,'street')
for(const q of [[-1108,90],[-1240,170],[-1000,-700],[-913,2160],[-2280,975],[1530,-3085]])put('stalls',q,1.7,.35,'street')
for(const q of [[-922,2172],[-936,2180],[-1262,150],[-2290,985]])put('beads',q,1.3,.35,'street')
writeFileSync('data/pokhara/life-spots.js','// Written by scripts/pokhara/life/spots.mjs: [x, z, heading].\nexport const spots='+JSON.stringify(out)+'\n')
