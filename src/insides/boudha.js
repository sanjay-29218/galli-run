// Boudhanath: the hall of the monastery north of the stupa, and the way up onto the terraces.
import {inside,finish,tools,signs,pi,brass,copper,red,wood} from './kit.js'
const gold=0xe0ab48
// The furnished prayer hall of a gumba, W by D metres inside, its altar along the wall at -v.
//   door, lintel, step   width of the open front, height of the beam over it, rise of the sill
export function hall(k,statue,{W,D,Y,TOP,door,lintel,step=Y}){
  const H=D/2,U=W/2,back=4.04-H
  k.deck(0,0,W,D,Y)
  k.wall(0,back-3.1,8.4,1.7);k.wall(-4.9,back-2.3,1,.5);k.wall(4.9,back-2.3,1.5,.7);k.wall(4.2,2.7,.8,.4)
  for(const s of signs)for(const v of [-1.35,1.9])k.wall(s*2.55,v,.36,.36)
  for(const s of signs)for(const u of [1.65,3.6])k.deck(s*u,.35,.72,2.7,Y+.3)
  for(const s of signs)for(let i=0;i<3;i++)k.wall(s*1.1,-.5+i*.85,.26,.6)
  k.room(0,0,W-.4,D-.2,TOP)
  function* steps(b){
    const t=tools(b,k),{box,panel,beam,pot,lamps,mat}=t
    t.slab(0,0,W-.1,D-.05,Y,0xc9a184,30,2)
    b.wall(k.f(-door/2,H),k.f(door/2,H),Y-step,Y,0xbdb4a4,54,4,.2)
    // Painted walls: ochre field, a dark dado, a frieze of lotus and cloth above.
    for(const [g,L,off] of [[k.turned(0),W,-H+.31],[k.turned(1),D,-U+.31],[k.turned(3),D,-U+.31]]){
      panel(0,off,L-.5,Y,TOP-Y,0xd99a4e,50,L/3,2,g);panel(0,off+.02,L-.5,Y,.85,0x7a2a25,50,1,1,g)
      panel(0,off+.025,L-.5,Y+.85,.1,gold,28,Math.round(L*2),1,g);panel(0,off+.02,L-.5,TOP-.95,.5,0x2c5f7d,50,1,1,g);panel(0,off+.03,L-.5,TOP-.82,.24,gold,28,Math.round(L*2),1,g)
      yield
    }
    panel(0,H-.06,W-.5,lintel,TOP-lintel,0xd99a4e,50,4,1)
    t.ceiling(0,0,W-.4,D-.15,TOP,.7,0xa8432f)
    yield
    for(const s of signs)for(const v of [-1.35,1.9]){
      // Red pillars under broad painted brackets, wrapped in brocade.
      pot(s*2.55,v,Y,.2,.14,0xb9ab97,53,.2,14);pot(s*2.55,v,Y+.14,.155,TOP-Y-.9,red,50,.14,14)
      for(const [h,c] of [[1.2,gold],[2.6,0x2c5f7d],[3.4,gold]])pot(s*2.55,v,Y+h,.163,.09,c,c===gold?56:50,.163,14)
      box(s*2.55,v,.42,.42,TOP-.8,.16,gold,56);box(s*2.55,v,1.5,.3,TOP-.64,.2,0x2c5f7d,50);box(s*2.55,v,2,.34,TOP-.44,.2,gold,28)
      // Silk cylinders of victory between the pillars.
      for(let i=0;i<4;i++)pot(s*1.1,v,Y+2.7+i*.34,.2,.32,[0xc7323a,0xf0c235,0x2b8a57,0x2f56a8][i],50,.2,12)
    }
    box(2.55,.3,.26,7.2,TOP-.25,.2,red,50);box(-2.55,.3,.26,7.2,TOP-.25,.2,red,50)
    yield
    {
    const g=k.turned(0,0,back),{box,panel,beam,pot,lamps}=tools(b,{f:g})
    // Altar: two steps, the image in its niche, bowls, lamps, butter flowers.
    box(0,-3.1,8.4,1.7,Y,.85,0x8f2f28,50);box(0,-3.1,8.46,1.76,Y+.85,.07,gold,28);box(0,-3.45,7.8,1,Y+.92,.4,0x2c5f7d,50);box(0,-3.45,7.86,1.05,Y+1.32,.06,gold,28)
    panel(0,-3.68,2.7,Y+1.3,3.5,0x7a1f22,50);panel(0,-3.66,2.3,Y+1.4,3.2,0xb5533a,28,3,4)
    for(const s of signs)box(s*1.35,-3.6,.22,.24,Y+1.38,3.4,gold,32)
    statue(b,'buddha',g(0,-3.3),Y+1.4,k.a,1.75,gold,56,0)
    for(const s of signs){statue(b,'buddha',g(s*2.6,-3.35),Y+1.4,k.a,.95,s>0?0xd8a044:0xe7dfd0,56,1);panel(s*2.6,-3.68,1.5,Y+1.4,2.1,0x2a4c6b,50)}
    yield
    for(let i=0;i<7;i++)pot(-1.05+i*.35,-2.5,Y+.93,.09,.07,0xd8dce0,56,.115,12)
    for(const s of signs){
      for(let i=0;i<3;i++)lamps(s*2.6,-2.75+i*.16,Y+.93,9,g,.2)
      for(let i=0;i<3;i++){pot(s*(1.55+i*.3),-3.05,Y+1.38,.1,.16+.1*i,0xf1e4c4,50,.03,10);b.blob(...g(s*(1.55+i*.3),-3.0),Y+1.6+.1*i,.07,.07,.05,[0xd8442c,0x2b8a57,0xf0c235][i],50,8)}
      // Lamp table at the west end, gong at the east end.
      for(const v of [-.9,.6])t.thangka(0,0,Y+1.8,Object.assign((u,w)=>k.f(s*(U-.36-w),v-s*u),{a:k.a+s*pi/2}),v>0?1:0)
    }
    box(-4.9,-2.3,1,.5,Y,.92,copper,56);lamps(-4.9,-2.42,Y+.93,5);lamps(-4.9,-2.2,Y+.93,5)
    for(const s of signs)beam(4.9+s*.6,-2.3,4.9+s*.6,-2.299,Y+1.9,Y+1.9,.05,red,50)
    for(const s of signs)box(4.9+s*.62,-2.3,.09,.09,Y,2,red,50);box(4.9,-2.3,1.4,.1,Y+1.95,.12,red,50)
    b.lathe(...g(4.9,-2.3),[[.02,Y+1],[.4,Y+1.08],[.44,Y+1.4],[.4,Y+1.72],[.02,Y+1.8]],brass,56,18)
    yield
    }
    // Long seats with carpets, low tables with books and cups.
    for(const s of signs)for(const u of [1.65,3.6]){
      box(s*u,.35,.72,2.7,Y,.27,0x7d3a2a,30);mat(s*u,.35,.7,2.66,Y+.27,u<2?0x9c2f3a:0x8a3140)
      for(let i=0;i<4;i++)panel(s*u,1.704+i*.0001,.7,Y+.05,.16,gold,28,2)
    }
    for(const s of signs)for(let i=0;i<3;i++){box(s*1.1,-.5+i*.85,.26,.6,Y,.42,0x9c3a2a,50);box(s*1.1,-.5+i*.85,.13,.42,Y+.42,.05,0xe9dcc0,42);pot(s*1.1,-.18+i*.85,Y+.42,.04,.07,0xf4f1e8,50,.055,8)}
    b.lathe(...k.f(4.2,2.7),[[.02,Y+.75],[.36,Y+.82],[.4,Y+1.05],[.36,Y+1.28],[.02,Y+1.35]],0x2b8a57,50,16);box(4.2,2.7,.1,.1,Y,.8,red,50)
  }
  return steps
}
export function boudhaGumba({statue,centre}){
  // Front edge of way 520755992 as in src/places/boudhanath.js; +v looks out to the stupa.
  const p=[centre[0]+1,centre[1]-58.5],q=[centre[0]+14.7,centre[1]-57.1]
  const W=Math.hypot(q[0]-p[0],q[1]-p[1]),D=8.08,a=Math.atan2(q[1]-p[1],q[0]-p[0])
  const mid=(u,v)=>[p[0]+Math.cos(a)*u-Math.sin(a)*v,p[1]+Math.sin(a)*u+Math.cos(a)*v]
  const [x,z]=mid(W/2,-D/2),k=inside('Boudha gumba',x,z,a,11),Y=.3,TOP=5.7,H=D/2,U=W/2
  k.open(0,0)
  k.wall(0,-H+.1,W,.4);for(const s of signs){k.wall(s*(U-.1),0,.4,D);k.wall(s*U*.75,H+.12,U/2+.2,.95)}
  k.wall(0,H+.31,.5,.6)
  for(const u of [-6.13,-4.63,-3.13,-1.63,1.37,2.87,4.37,5.87])k.wall(u,H+1.2,.36,.36)
  k.act('look',0,-1.7,Y,'Look at the great image','Shakyamuni touches the earth with his right hand and calls it as his witness.\nSeven bowls of water stand before him, filled every morning, emptied every evening.',1.6)
  k.act('lamp',-4.6,-1.5,Y,'Light a butter lamp','One lamp among a hundred. Its light is meant for everybody.',1.5).flame=[...k.f(-4.9,-2.3),Y+1.0]
  k.act('look',5.7,.4,Y,'Look at the thangka','The Wheel of Life in the arms of impermanence: pig, snake and rooster turn it from the middle.\nPainters in the lanes outside still need a month for one like this.',1.5)
  k.act('bell',4.7,-1.5,Y,'Strike the gong','Low, and long. Wait until it has quite gone.',1.4)
  k.act('sit',-1.65,1.3,Y+.3,'Sit in the row','The carpet is warm from the last prayer. Someone has left a cup of butter tea.',1.3)
  for(const [u,v] of [[-1.65,-.4],[-3.6,.4],[1.65,.3],[3.6,-.5],[1.65,1.2]])
    k.person(u,v,0,v-.4,'read',{kind:'M14',night:v<0,seat:.33,level:Y})
  k.person(-4.7,-1.6,-4.9,-3,'offer');k.person(5.4,1.9,5.9,.4,'photo')
  const steps=hall(k,statue,{W,D,Y,TOP,door:U,lintel:3.28})
  return finish(k,steps)
}
export function boudhaTerraces({centre}){
  // Stair and platforms are the place's own; here is what there is to do up there.
  const k=inside('Boudhanath terraces',centre[0],centre[1],.16,52,70)
  k.act('look',0,-27.5,5.52,'Look up at the eyes','Four pairs of eyes, and between them the sign for one: the way is one.\nThe thirteen gilded steps above are the thirteen steps to awakening.',2.4)
  k.act('sit',21,16,5.52,'Sit on the terrace','Below you the whole neighbourhood walks in one direction. Clockwise, always.',2.4)
  k.act('look',0,38.5,2.16,'Look at the mandala','Seen from the air the three terraces make a mandala. From here one simply walks round it.\nSaffron water drawn in lotus arcs colours the white dome.',2.4)
  k.act('look',21,-21,3.84,'Look over the roofs','Monasteries, cafés, thangka schools, and prayer flags on every string.',2.4)
  k.person(1.4,-29.5,0,0,'photo');k.person(-24,9,-40,14,'read',{kind:'M14'});k.person(23,14,40,30,'photo');k.person(-22,-20,-23.2,-20,'talk');k.person(-23.2,-20,-22,-20,'listen')
  function* steps(b){
    const t=tools(b,k)
    for(let j=0;j<4;j++){const g=k.turned(j);t.lamps(0,19.4,5.54,9,g);t.tray(1.4,19.5,5.53,g);t.tray(-1.4,19.5,5.53,g)}
    yield
  }
  return finish(k,steps)
}
