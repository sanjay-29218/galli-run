import {places} from './places/index.js'
import {oldTown} from './houses.js'
import {length} from './navigation.js'
// What surrounds the player's ears: ground underfoot, water, narrow lanes, famous places.
export function senses(index){
  let at=[Infinity,0],out={ground:'stone',water:0,enclosed:0,place:''}
  return p=>{
    if(length(at,p)<1.5)return out
    at=p.slice();const [x,z]=p
    let water=0,walls=0
    for(const [r,v] of [[2,1],[9,.75],[20,.45],[38,.2]]){
      for(let a=0;a<8&&!water;a++)if(index.wet(x+Math.sin(a*.7854)*r,z+Math.cos(a*.7854)*r))water=v
      if(water)break
    }
    for(let a=0;a<8;a++)if(index.inside(x+Math.sin(a*.7854)*4.5,z+Math.cos(a*.7854)*4.5))walls++
    const hit=index.nearest(x,z),up=index.raised(x,z),on=hit&&hit.d<hit.lane.w/2+.3
    const place=places.find(q=>length(q.at,p)<Math.min(q.radius,260)+30)
    out={water,enclosed:walls/8,place:place?.name??'',
      ground:up>.2||place&&!on||oldTown(x,z)?'stone':on&&hit.lane.k?'asphalt':on?'dirt':index.wet(x,z)?'wood':'grass'}
    return out
  }
}
