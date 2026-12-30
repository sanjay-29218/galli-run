// No wall, coach, kiosk or tree of a large city place may stand on a mapped street or in a mapped house.
//   node --import ./scripts/pokhara/register.mjs scripts/pokhara/lanes-free-check.mjs [place ...]
globalThis.POKHARA=true;globalThis.galliHasTerrain=true
import {readFileSync} from 'node:fs'
import {openValley} from '../../src/valley.js'
import {prepareMap} from '../../src/open-map.js'
const terrain=await import('../../src/terrain.js');terrain.initTerrain(new Uint8Array(readFileSync('data/pokhara/terrain.bin')))
const places=await import('../../src/pokhara/places/index.js'),{inside}=await import('../../src/pokhara/places/site.js')
const data=openValley(prepareMap(readFileSync('data/pokhara/valley.bin')).valley)
const keys=process.argv.length>2?process.argv.slice(2):['airport','basundhara','bhadrakali','bus','campus','chowk','fishtail','gumba','hemja','hospital','international','memorial','mountain','stadium','zip']
// Steps over a path, a wall beside a gate and the fence across a closed runway road are meant to be there.
const plants=['rose','marigold','hedge','shrub']
let bad=0
for(const key of keys){
  const p=places[key],r=Math.min(p.radius,420),near=[]
  for(const [w,name,kind,ids] of data.roads)for(let i=1;i<ids.length;i++){
    const a=data.nodes[ids[i-1]],b=data.nodes[ids[i]]
    if(Math.min(Math.hypot(a[0]-p.at[0],a[1]-p.at[1]),Math.hypot(b[0]-p.at[0],b[1]-p.at[1]))<r+60)near.push([a,b,w/2,kind,name])
  }
  const lane=(x,z,pad=0)=>{
    for(const [a,b,h,kind,name] of near){
      const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)
      if(d<h+pad)return [kind,name,+(h-d).toFixed(2)]
    }
  }
  const houses=[]
  for(let i=Math.floor((p.at[0]-r)/64);i<=(p.at[0]+r)/64;i++)for(let j=Math.floor((p.at[1]-r)/64);j<=(p.at[1]+r)/64;j++)for(const b of data.tile(i,j)??[]){
    const ring=[];for(let n=0;n<b[0].length;n+=2)ring.push([b[0][n]*.1,b[0][n+1]*.1]);houses.push(ring)
  }
  const mine=ring=>p.solids.some(s=>inside(s,ring.reduce((n,q)=>n+q[0],0)/ring.length,ring.reduce((n,q)=>n+q[1],0)/ring.length))
  const say=(...a)=>{bad++;console.log(key,...a)}
  p.solids.forEach((s,k)=>{
    let worst=null
    s.forEach((a,i)=>{const b=s[(i+1)%s.length],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.5));for(let j=0;j<n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n,h=lane(x,z);if(h&&h[0]&&(!worst||h[2]>worst[2]))worst=[...h,+x.toFixed(1),+z.toFixed(1)]}})
    if(worst)say('solid',k,'on lane',...worst)
  })
  for(const t of p.trees??[])if(!plants.includes(t[2])){
    const h=lane(t[0],t[1],.3);if(h)say(t[2],t.slice(0,2).map(v=>+v.toFixed(1)).join(),'on lane',...h)
    if(houses.some(q=>inside(q,t[0],t[1])&&!mine(q)))say(t[2],t.slice(0,2).map(v=>+v.toFixed(1)).join(),'in a house')
  }
  // A parked car may stand at the edge, never where another drives.
  for(const c of p.parked??[]){const h=lane(c[1],c[2],.4);if(h)say('parked',c[0],c.slice(1,3).map(v=>+v.toFixed(1)).join(),'on lane',...h)}
  for(const c of p.parked??[]){if(houses.some(q=>inside(q,c[1],c[2])))say(c[0],'in a house');if(p.solids.some(s=>inside(s,c[1],c[2])))say(c[0],'in a wall',c[1],c[2])}
}
console.log(bad,'conflicts')
if(bad&&process.env.STRICT)process.exit(1)
