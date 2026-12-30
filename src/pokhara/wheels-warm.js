import {Group} from 'three'
import {Batch} from '../batch.js'
import {prayerWheel,wheelMaterial} from '../life-wheels.js'
import {floodMaterial} from '../floodlights.js'
import {flagged} from './flags.js'
import {gumba,wheels,wheelSize} from './places/gumba.js'
// The turning wheels of Matepani Gumba have a shader of their own. It is made ready
// with the other places; otherwise the first look at the monastery waits 80 ms for it.
export function wheelsWarm(mat){
  const b=new Batch(),group=new Group()
  for(const [u,v] of wheels)prayerWheel(b,[gumba.at[0]+u,gumba.at[1]+v],0,...wheelSize)
  // Out of everybody's reach until the monastery itself takes its name over.
  group.add(b.finish(wheelMaterial(floodMaterial(mat,gumba),b,{name:gumba.name,at:gumba.at,radius:-9})))
  // So has the floor of Barahi Ghat on Medium. On other levels it only stands by for a change.
  const floor=flagged(mat)
  if(globalThis.galliLevel===1){const f=new Batch();f.flat([[0,0],[1,0],[1,1],[0,1]],-90,0);group.add(f.finish(floor))}
  return group
}
