// Nasal Chok, the coronation court of the old palace, behind the Hanuman gate.
import {inside,finish,tools,gallery,signs,pi,stone,brass,copper,red,wood} from './kit.js'
export function nasalChok({statue}){
  // Between the mapped palace wings: 21.3 by 19.9 m, the gate passage in the west wall.
  const c=Math.cos(.1675),s=Math.sin(.1675),k=inside('Nasal Chok',-182-1.87*c+.7*s,193-1.87*s-.7*c,.1675,15,60),Y=.32
  const walks=[
    gallery(k,k.turned(0,0,-9.72),20.6,2.6,Y,{high:3.1,bay:2.4,id:4}),
    gallery(k,k.turned(1,10.35,1.4),16.4,2,Y,{high:2.9}),
    gallery(k,k.turned(2,-1.2,9.65),18.6,2,Y,{high:2.9})
  ]
  // The dais where kings were crowned: two steps, open on every side.
  k.deck(0,1,5.6,5.6,.26);k.deck(0,1,4.8,4.8,.52)
  k.wall(0,-9.05,1.5,1.1)
  k.act('look',0,-7.7,Y,'Look at the throne','The kings of Kathmandu heard petitions here, in the open gallery, with the court looking on.\nThe lions under the seat have had their noses rubbed smooth.',1.7)
  k.act('look',2.6,1,.52,'Stand on the dais','On this platform the Shah kings were crowned, the last of them in June 2001.\nSeven years later Nepal was a republic.',1.6)
  k.act('look',9,2.5,Y,'Look at Nasaleshwar','Nasal Chok is named after this small dancing Shiva, lord of music and theatre.\nDancers still ask him before a performance.',1.6)
  k.act('sit',-4,8.4,Y,'Sit in the gallery','Nine storeys of Basantapur look down on you.',1.6)
  k.act('lamp',6.8,-7.9,Y,'Light a butter lamp','The wick catches at the second try.',1.5).flame=[...k.f(6.8,-8.9),Y+.86]
  k.act('look',-6.5,-7.9,Y,'Look at the portraits','A row of kings with plumed crowns, all looking a little past you.\nThe painter took more care over the moustaches than over the hands.',1.7)
  k.person(1.7,-6.9,0,-9,'photo');k.person(-6.1,-7.7,-6.1,-9.5,'talk');k.person(-7.2,-7.7,-6.1,-9.5,'listen')
  k.person(9,-2.4,0,-2,'read',{kind:'M03'});k.person(3.4,5.2,0,1,'photo');k.person(-3.1,8.5,0,0,'tea',{kind:'M08'})
  function* steps(b){
    const t=tools(b,k)
    for(const w of walks)yield* w(b,t)
    for(const [w,y,h,c] of [[5.6,.03,.23,0xb98a70],[4.8,.26,.26,0xc0947a]]){t.box(0,1,w,w,y,h-.05,c,37);t.box(0,1,w+.06,w+.06,y+h-.05,.05,stone,54)}
    // Throne: lion feet, seat, a back with nagas, a canopy of cloth.
    t.box(0,-9.05,1.5,1.1,Y,.35,0xb98a70,37);t.box(0,-9.05,1.3,.95,Y+.35,.4,0xb87f34,32);t.box(0,-9.05,1.2,.85,Y+.75,.09,0x8d2430,50)
    t.box(0,-9.42,1.3,.12,Y+.8,1.15,0xc8953e,32)
    for(const e of signs){t.box(e*.62,-9.1,.1,.8,Y+.84,.3,0xc8953e,56);statue(b,e>0?'singha':'singhini',k.f(e*.5,-8.5),Y,k.a,.34,0xb87f34,56,1)}
    for(let i=-2;i<=2;i++)b.blob(...k.f(i*.24,-9.4),Y+2+.12*(2-Math.abs(i)),.1,.2,.07,0xd9a243,56,8,k.a)
    t.garland(0,-8.4,2.2,Y+2.8,.4)
    yield
    // Portraits along the back wall.
    for(let i=0;i<9;i++){
      const u=-9+i*2.1+(i>3?1.2:0)
      if(Math.abs(u)<1.3||u>9.6)continue
      t.box(u,-9.6,.86,.07,Y+1.1,1.2,0xb98a3a,56)
      t.panel(u,-9.55,.7,Y+1.18,1.04,[0x4a3038,0x2f4238,0x3a3550][i%3],50)
      b.blob(...k.f(u,-9.54),Y+1.42,.24,.22,.03,[0x9c2f36,0x274a78,0xd8d0c0][i%3],50,10,k.a)
      b.blob(...k.f(u,-9.52),Y+1.78,.1,.13,.03,0xb98262,50,10,k.a)
      b.blob(...k.f(u,-9.52),Y+1.93,.13,.07,.035,0xe6cf8a,56,10,k.a);b.blob(...k.f(u+.02,-9.52),Y+2.06,.03,.1,.02,0xf4f0e2,50,6,k.a)
    }
    t.box(6.8,-8.9,1,.3,Y,.84,copper,56);t.lamps(6.8,-8.98,Y+.85,5)
    // Nasaleshwar in his niche on the east side.
    const g=k.turned(1,10.2,2.5)
    b.box(...g(0,.2),1.1,.5,Y,.6,0xb98a70,g.a,37,54);b.box(...g(0,.06),1.2,.16,Y+.6,1.5,0x7d5a44,g.a,27,27);b.wall(g(-.42,.16),g(.42,.16),Y+.68,Y+1.9,0x2b201c,40)
    statue(b,'garuda',g(0,.24),Y+.62,g.a,.72,0x9b958c,53,1)
    t.lamps(0,.42,Y+.61,3,g);t.garland(0,.3,1,Y+2,.4,g)
    for(const e of signs)t.box(-4+e*2,9.15,1.7,.42,Y+.36,.08,wood,30)
    for(const u of [-6.6,-5.4,-2.6,-1.4])t.box(u,9.15,.12,.36,Y,.36,wood,27)
  }
  for(const e of signs)k.wall(-4+e*2,9.15,1.7,.42)
  k.wall(6.8,-8.9,1,.3);k.wall(9.95,2.5,.6,1.1)
  return finish(k,steps)
}
