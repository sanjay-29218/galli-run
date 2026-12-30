// Swayambhunath: the gumba on the terrace east of the stupa. Its shell is monastery() in
// src/places/swayambhunath.js; H is the height of the hilltop there.
import {inside,finish,signs} from './kit.js'
import {hall} from './boudha.js'
const H=77
export function swayambhuGumba({statue}){
  const c=Math.cos(.26),s=Math.sin(.26),k=inside('Swayambhu gumba',-1835.35+33.5,-989.75-25.3,.26,12),Y=H+.6
  k.open(0,0)
  // Sill and one step before the only door.
  k.deck(0,4.95,1.64,.3,Y);k.deck(0,5.45,3.2,.9,H+.3)
  k.wall(0,-4.85,15.6,.3)
  for(const e of signs){
    k.wall(e*7.65,0,.3,9.7);k.wall(e*4.4,4.87,7.2,.4)
    for(const u of [1.03,3.09,5.15,7.2])k.wall(e*u,5.26,.3,.3)
  }
  k.act('look',0,-2.4,Y,'Look at the great image','Shakyamuni in gilded clay, his eyes half closed. The silk on the pillars is new each Losar.\nVisitors are welcome, shoes stay outside, and nobody speaks loudly.',1.7)
  k.act('lamp',-4.6,-2.3,Y,'Light a butter lamp','The monk nods. The flame settles.',1.5).flame=[...k.f(-4.9,-3.1),Y+1]
  k.act('bell',4.7,-2.3,Y,'Strike the gong','One can hear it down on the great stair.',1.5)
  k.act('sit',-1.65,1.3,Y+.3,'Sit in the row','Twice a day the long horns sound here. Between those times there is only the rain, or birds.',1.3)
  for(const [u,v] of [[-1.65,-.4],[1.65,.3],[3.6,-.5],[-3.6,.9]])k.person(u,v,0,v-.4,'read',{kind:'M14',night:v<0,seat:.33,level:Y})
  k.person(5.6,2.2,0,-3,'photo')
  return finish(k,hall(k,statue,{W:15.3,D:9.5,Y,TOP:H+5.35,door:1.62,lintel:H+4.2,step:.02}))
}
