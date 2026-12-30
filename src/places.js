import {Q} from './quality.js'
import {wheelMaterial} from './life-wheels.js'
import {Batch} from './batch.js'
import {radial} from './insides/dharahara.js'
import {places} from './places/index.js'
import {floodMaterial} from './floodlights.js'
/*city*/import {flagged} from './pokhara/flags.js'
/*end*/
// Famous places are drawn as their own meshes at fixed map positions, in full
// detail nearby and simplified further away.
// `hazy` is the same surface seen through less haze, for icons on the skyline.
// Queue just the skyline models during the approach. Stepping onto the gallery
// must not wait for five kilometres of ordinary streets or the airport furniture.
const skyline=new Set(['Swayambhunath','Bir Hospital','Rani Pokhari','Basantapur Tower','Patan Durbar Square',
  'Singha Durbar','Dasharath Rangasala','Tribhuvan International Airport'])
export function createPlaces(scene,distant,material,hazy,small,index){
  // A runway, terminal and remote apron share one destination but stream independently.
  const keep=small?3:7,list=places.flatMap(p=>p.sections??p).concat(index.courts??[]).map(p=>({p,mesh:null,level:-1,near:null,used:0}))
  let turn=0,half=null
  function show(e,level,mesh){
    if(e.mesh){e.mesh.removeFromParent();if(e.mesh!==e.near)e.mesh.geometry.dispose()}
    e.mesh=mesh;e.level=level
    if(mesh)(level?scene:distant).add(mesh)
  }
  // Drawing a place takes 10 to 25 ms, so only one is worked on per picture: first its
  // shape, then its mesh. Until then the old one stays up. The last few are kept.
  return (focus,first,preparing=false,ms=3)=>{
    let changed=false,budget=first?Infinity:1,pending=false
    turn++
    const approach=radial(focus[0],focus[1])<27
    const want=e=>{
      const d=Math.hypot(e.p.at[0]-focus[0],e.p.at[1]-focus[1])-e.p.radius
      const landmark=approach&&!e.p.decor&&skyline.has(e.p.name)&&
        (e.p.name!=='Tribhuvan International Airport'||e.p.radius>240)
      return d<(e.p.near??(small?60:110))*Q.places+(e.level===1?15:0)?1:landmark||d<(e.p.far??420)?0:-1
    }
    // The player turned back before it was done.
    if(half&&want(half.e)!==half.level)half=null
    for(const e of list){
      const level=want(e)
      if(level===1)e.used=turn
      if(level===e.level)continue
      if(level<0){show(e,level,null);changed=true;continue}
      if(level&&e.near){show(e,level,e.near);changed=true;continue}
      if(budget<=0||half&&half.e!==e&&!first){pending=true;continue}
      budget--
      if(!half||half.e!==e||half.level!==level){
        const batch=new Batch()
        const parts=level&&e.p.draw.steps?.(batch,true)
        half={e,level,batch,parts}
        if(!parts){
          e.p.draw(batch,!!level)
          if(!first)continue
        }
      }
      // Keep the previous mesh visible while a carved court is assembled.
      if(half.parts){
        do{
          if(half.parts.next().done)half.parts=null
        }while(first&&half.parts)
        if(!first)continue
      }
      const {batch}=half
      const skin=level?(e.closeMat??=floodMaterial(material,e.p)):(e.farMat??=floodMaterial(hazy,e.p))
      // The mesh of a large court takes 100 ms: a few milliseconds of it per picture.
/*city*/      if(globalThis.POKHARA&&batch.flags)half.mesh??=batch.finishing(flagged(skin))
/*end*/      half.mesh??=batch.finishing(wheelMaterial(skin,batch,e.p))
      const begin=performance.now()
      let made
      do made=half.mesh.next()
      while(!made.done&&(first||performance.now()-begin<ms))
      if(!made.done)continue
      const mesh=made.value
      half=null
      // Tell the city how tall it is, once, so aircraft can fly round it.
      if(mesh&&!e.known&&!e.p.decor){index.shapeOf(batch.data,10);e.known=true}
      if(level)e.near=mesh
      show(e,level,mesh);changed=true
    }
    const spare=list.filter(e=>e.near&&e.mesh!==e.near).sort((a,b)=>b.used-a.used)
    for(const e of spare.slice(keep)){e.near.geometry.dispose();e.near=null}
    return preparing?pending||!!half:changed
  }
}
