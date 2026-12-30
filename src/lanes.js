// Puts the goods of the old lanes (src/lanes-goods.js, a pack after Play) round the player:
// one mesh for each 32 m, built a little per picture, in the city's own material.
import {Batch} from './batch.js'
import {building,oldTown} from './houses.js'
import {statue} from './statues.js'
import {sites,landmark} from './landmarks/index.js'
import {solid,streetObstacles} from './streets-edge.js'
import {hash} from './streets-mesh.js'
import {shopDoor} from './life-shops.js'
import {marketNear} from './dressing.js'
import {TILE} from './valley.js'
import {Q} from './quality.js'

const REACH=40
// The brick towns, and what the brick part of Kathmandu leaves out: Thamel and the back lanes of New Road.
export const lanesAt=(x,z)=>oldTown(x,z)||((x-244)/335)**2+((z+1060)/450)**2<1||Math.abs(x-211)<330&&Math.abs(z-400)<230
export async function loadLanes({group,material,data,index,city,clutter}){
  const bytes=await globalThis.galliInflate(await globalThis.galliBlob('bazaar'))
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  try{
    const {lanesGoods}=await import(url)
    const draw=lanesGoods({Batch,building,landmark,index,data,statue,sites,solid,obstacles:streetObstacles,shopDoor,oldTown:lanesAt,hash,TILE,Q})
    return keeper(draw,{group,material,index,city,clutter})
  }finally{URL.revokeObjectURL(url)}
}
export function keeper(draw,{group,material,city,clutter}){
  const tiles=new Map(),taken=(x,z,r)=>marketNear(x,z,null,r)||clutter(x,z,r)
  let job=null,level=globalThis.galliLevel??2
  const drop=c=>{if(c.mesh){group.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=null}}
  function* make(t,c){
    t.eye??=yield* draw.look(t.i,t.j,city.retail(t.i,t.j))
    const b=new Batch()
    yield* draw.cell(b,t.eye,t.i,t.j,c.k,taken,c.near)
    const mesh=yield* b.finishing(material)
    drop(c);c.mesh=mesh;c.done=true
    if(mesh)group.add(mesh)
  }
  const known=new Map(),near=(k,i,j)=>{let is=known.get(k);if(is===undefined)known.set(k,is=town(i,j));return is}
  const HALF=TILE/2,away=(p,x,z,w)=>Math.hypot(Math.max(x-p[0],0,p[0]-x-w),Math.max(z-p[1],0,p[1]-z-w))
  // True when something new stands, so the shadows are drawn again.
  return (p,budget=1.6,all=false)=>{
    const now=globalThis.galliLevel??2,reach=REACH*Q.props
    if(now!==level){level=now;job=null;for(const t of tiles.values())for(const c of t.cells)c.done=false}
    let next=null,best=1e9
    for(let i=Math.floor((p[0]-reach)/TILE);i<=Math.floor((p[0]+reach)/TILE);i++)for(let j=Math.floor((p[1]-reach)/TILE);j<=Math.floor((p[1]+reach)/TILE);j++){
      const k=i*8192+j
      if(!tiles.has(k)&&near(k,i,j)&&away(p,i*TILE,j*TILE,TILE)<reach)tiles.set(k,{i,j,eye:null,cells:[0,1,2,3].map(k=>({k,mesh:null,done:false,near:false}))})
    }
    for(const [k,t] of tiles){
      if(away(p,t.i*TILE,t.j*TILE,TILE)>reach+50){if(job?.t===t)job=null;t.cells.forEach(drop);tiles.delete(k);continue}
      for(const c of t.cells){
        const d=away(p,(t.i+(c.k&1)/2)*TILE,(t.j+(c.k>>1)/2)*TILE,HALF)
        if(c.mesh)c.mesh.visible=d<=reach
        // Round things get their full number of sides within a dozen metres.
        if(c.done&&now>1&&(c.near?d>16:d<7))c.done=false
        // What is missing comes before what is only coarse.
        const rank=d+(c.mesh?60:0)
        if(!c.done&&d<reach&&rank<best){best=rank;next={t,c,near:d<10}}
      }
    }
    if(!next)return false
    if(job?.c!==next.c){next.c.near=next.near;job={t:next.t,c:next.c,work:make(next.t,next.c)}}
    const start=performance.now()
    do{if(job.work.next().done){job=null;return true}}while(all||performance.now()-start<budget)
    return false
  }
}
const town=(i,j)=>[0,.5,1].some(u=>[0,.5,1].some(v=>lanesAt((i+u)*TILE,(j+v)*TILE)))
