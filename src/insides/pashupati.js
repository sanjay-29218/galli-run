// Pashupatinath: a rest house open to the river, the threshold of the main temple and the
// ghats. The temple itself is not entered; the frames are those of src/places/pashupatinath.js.
import {inside,finish,tools,signs,pi,stone,brass,copper,red,wood} from './kit.js'
const A=Math.atan2(.6,.8),P=(u,v)=>[3912+.8*u-.6*v,-495+.6*u+.8*v],DECK=1.76,COURT=4.4
export function riverSattal({statue}){
  // Long side 11.7 m. The river lies at -v.
  const k=inside('Pashupati sattal',...P(27,17.85),A+pi/2,9),Y=DECK+.2,W=11.7,D=5.8
  k.open(0,0);k.deck(0,0,W,D,Y)
  k.wall(0,D/2-.05,W,.4);for(const s of signs)k.wall(s*(W/2-.05),0,.4,D)
  for(let j=0;j<=4;j++)k.wall(-W/2+j*W/4,-D/2,.44,.44)
  // A sleeping bench along the back, low enough to step onto.
  k.deck(0,1.95,W-.6,1.5,Y+.36)
  k.room(0,0,W-.3,D-.1,DECK+3.02)
  k.act('sit',-2.6,1.6,Y+.36,'Sit down with the old men','They nod and make room. One of them has come from Dolakha on foot, he says, and means to stay.',1.6)
  k.act('lamp',2.9,-1.2,Y,'Light a lamp for the river','A leaf cup, a wick, a drop of ghee. In the evening hundreds of them float down.',1.5).flame=[...k.f(2.9,-.6),Y+.44]
  k.act('look',0,-2.1,Y,'Look out at the river','The Bagmati, on its way to the Ganges. Across the water the deer forest of Mrigasthali.\nUpstream families say goodbye to their dead. One lowers the voice here, and the camera.',1.6)
  k.act('look',4.7,1.6,Y+.36,'Look at the wall','Names, dates, a trident in red, and the sum of somebody’s expenses for ghee and wood.',1.5)
  k.person(-3.6,1.5,-3.6,-3,'tea',{kind:'M08',night:true,seat:.36,level:Y});k.person(-1.4,1.5,-1.4,-3,'read',{kind:'M02',night:true,seat:.36,level:Y})
  k.person(1.2,1.5,.4,-3,'talk',{kind:'M03',seat:.36,level:Y});k.person(3.9,-1.5,2.9,-.6,'offer',{kind:'F05'})
  function* steps(b){
    const t=tools(b,k),{box}=t
    t.slab(0,0,W-.2,D-.1,Y,0xc9b7a2,54,1.6);b.wall(k.f(-W/2,-D/2+.02),k.f(W/2,-D/2+.02),DECK,Y,stone,54,7,.2)
    for(const [g,L,o] of [[k.turned(2),W,-D/2+.18],[k.turned(1),D,-W/2+.18],[k.turned(3),D,-W/2+.18]]){
      t.panel(0,o,L-.3,Y,3,0xe6d9c0,51,L/3,1,g);t.panel(0,o+.02,L-.3,Y,.7,0x9b5a44,50,1,1,g)
    }
    t.ceiling(0,0,W-.2,D-.1,DECK+3.02,.65)
    yield
    box(0,1.95,W-.6,1.5,Y,.34,wood,30);box(0,1.95,W-.56,1.54,Y+.3,.06,0x7b5644,30)
    for(const [u,w,c] of [[-3.6,1.5,0xa84c3c],[-1.2,1.4,0x3f5f7a],[1.4,1.5,0xc9ad78],[4,1.3,0x8a7a4a]])t.mat(u,1.95,w,1.3,Y+.36,c)
    // Bundles, a water pot, sticks and an umbrella left against the wall.
    for(const [u,c] of [[-4.9,0xb5542f],[2.7,0x5f6f4a],[5.1,0x8c4a5a]])b.blob(...k.f(u,2.35),Y+.55,.26,.2,.2,c,50,10,k.a)
    b.lathe(...k.f(-2.4,2.4),[[.05,Y+.36],[.14,Y+.44],[.15,Y+.56],[.06,Y+.66],[.09,Y+.7]],copper,56,12)
    for(let i=0;i<3;i++)t.beam(.1+i*.12,2.62,.02+i*.12,2.35,Y+1.5,Y+.4,.035,0x8a6a48,30)
    // Lamp stone, and Shiva’s small shrine at the east end.
    box(2.9,-.6,.5,.5,Y,.42,0x8d867c,53);t.lamps(2.9,-.68,Y+.43,3)
    b.drum(...k.f(4.9,-1.5),Y,.3,.28,0x57504b,53,.26,14);b.blob(...k.f(4.9,-1.5),Y+.38,.12,.2,.12,0x3a3533,53,12);t.garland(4.9,-1.33,.4,Y+.5,.12);t.tray(4.4,-1.1,Y)
    t.bell(0,-2.4,DECK+2.9,.72,.14);t.lamps(-4.6,2.5,Y+.37,2)
  }
  k.wall(2.9,-.6,.5,.5);k.wall(4.9,-1.5,.6,.6)
  return finish(k,steps)
}
// Two places to stand and look; what one sees there is drawn by src/places/pashupatinath.js.
function lookout(name,u,v,y,label,text){
  const k=inside(name,...P(u,v),A,9)
  k.act('look',0,0,y,label,text,2.2)
  return finish(k,function*(){})
}
export const pashupatiGate=()=>lookout('Pashupatinath west gate',-44.4,1.5,COURT,'Stand at the west gate','Beyond this door only Hindus may go. From here one sees the back of the great gilded Nandi.\nIn between: bells, smoke, and a queue with no visible end.')
export const pashupatiPrayer=()=>lookout('Pashupatinath evening prayer',56.2,-5.6,DECK,'Watch the evening prayer','At dusk three priests swing lamps of many flames over the river, to bells and singing.\nThe steps fill up long before, and everybody claps along.')
