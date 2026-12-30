// The part of the rooms that belongs to the game's own code: where shop fronts and house doors are
// on the map, and fetching the pack `interiors` (src/interiors/index.js) with all the rest after Play.
import {shops,title} from '../shop-data.js'
import {frontage} from '../shop-bays.js'
import {ringPoints} from '../batch.js'
import {plan} from '../houses-plan.js'
import {oldTown} from '../towns.js'
import {standing} from './doors.js'
import {Batch} from '../batch.js'
import {vertex,fragment} from '../surfaces.js'
import {hero,heroes,pedestrian} from '../people.js'
import {accessories} from '../life-props.js'
import {limbs} from '../life-pose.js'
import {rise} from '../terrain.js'
import {places} from '../places/index.js'
import {three} from '../three-kit.js'
import {Scene,DataTexture,Vector2,Vector4,HemisphereLight,DirectionalLight} from 'three'

export function finder(data,index,places){
  const hubs=[...data.stops.map(n=>data.nodes[n]),...places.flatMap(p=>(p.stops??[]).slice(0,2).map(([x,z])=>[x,z]))]
  const about=n=>{const b=data.building(n),poly=ringPoints(b[0]);return [b,poly,plan(b,poly)]}
  return {hubs,shops,title,seedOf:n=>n<data.count?data.seed[n]:n,
    front(n,r){
      // Boudha's own houses and hidden ones keep their doors shut.
      if(n>=data.count||data.hidden(n))return null
      const [b,poly,info]=about(n),f=frontage(poly,r.i,info)
      if(b[3]||index.opening(b))return null
      const {x,z,nx,nz,width}=f.bay(r.j)
      return {x:x-nx*.265,z:z-nz*.265,nx,nz,width,ground:info.ground}
    },
    // Yields nothing now and then, so that whoever asks can take a breath.
    *houses(){
      const seen=new Set();let n=0
      for(const [x,z] of hubs){
        if(!oldTown(x,z))continue
        for(let i=Math.floor((x-150)/64);i<=Math.floor((x+150)/64);i++)for(let j=Math.floor((z-150)/64);j<=Math.floor((z+150)/64);j++){
          const key=i+','+j
          if(seen.has(key))continue
          seen.add(key)
          if(++n%6===0)yield null
          for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++){
            if(data.hidden(n)||shops.has(n)||data.seed[n]%7||data.start[n+1]-data.start[n]>9)continue
            const k=data.start[n]*2
            yield {number:n,x:data.xy[k]*.1,z:data.xy[k+1]*.1}
          }
        }
      }
    },
    wall(n){
      const [b,poly,info]=about(n)
      if(!info.old||info.floors<2||info.area<26||info.area>170||index.opening(b))return null
      let best=null
      for(let i=0;i<poly.length;i++){
        const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],L=Math.hypot(u-x,v-z)
        if(L<2.6)continue
        const nx=info.s*(v-z)/L,nz=info.s*(x-u)/L,mx=(x+u)/2,mz=(z+v)/2,lane=index.nearest(mx+nx,mz+nz)
        if(!lane||lane.d>lane.lane.w/2+3)continue
        if(!best||lane.d<best.d)best={d:lane.d,x:mx,z:mz,nx,nz,width:1.05,ground:info.ground}
      }
      return best
    },
    stand:standing(index)}
}
// `kit` comes from the city (src/world.js, part `rooms`), `game` from src/main.js.
export async function loadRooms(kit,game){
  const bytes=await globalThis.galliInflate(await globalThis.galliBlob('interiors'))
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
  try{
    const {rooms}=await import(url)
    return await rooms({...kit,...game,finder:finder(game.data,game.index,places),Batch,vertex,fragment,hero,heroes,pedestrian,accessories,limbs,rise,
      three:{...three,Scene,DataTexture,Vector2,Vector4,HemisphereLight,DirectionalLight}})
  }finally{URL.revokeObjectURL(url)}
}
