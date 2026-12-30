// The courts round Kathmandu's palace square: Kumari Ghar and Nasal Chok.
import {inside,finish,tools,gallery,signs,pi,stone,brass,copper,red,wood} from './kit.js'
export function kumariCourt({statue}){
  // The court between the four wings of src/places/kumari-ghar.js: 10.2 by 13.6 m.
  const k=inside('Kumari court',-250.35,250.44,pi+.181,14),Y=.3
  const walks=[
    gallery(k,k.turned(3,-5.1,0),13.6,1.6,Y,{high:2.55,bay:2.2}),
    gallery(k,k.turned(1,5.1,0),13.6,1.6,Y,{high:2.55,bay:2.2})
  ]
  k.room(0,9.8,2.7,5.5,2.95)
  k.wall(0,0,1.5,1.5)
  k.act('look',0,-4.6,.094,'Look up at the middle window','If Kumari wishes, she shows herself up there for a moment. No photographs then, please.\nA girl of the Shakya community, chosen as a small child, goddess until she grows up.',2)
  k.act('look',-1.7,1.4,.094,'Look at the little shrine','A chaitya in the court of a Hindu goddess who comes from a Buddhist family.\nNobody here finds that strange.',1.7)
  k.act('sit',4.2,-2.6,Y,'Sit under the gallery','It is quiet. A pigeon, a broom, a child laughing somewhere upstairs.',1.5)
  k.act('look',-4.1,3.2,Y,'Look at the carved strut','Built in 1757 by King Jaya Prakash Malla.\nThe house came through the earthquake of 2015 with hardly a crack.',1.5)
  k.person(-1.4,-3,0,-7,'photo');k.person(1.6,-2.8,0,-7,'listen');k.person(4.4,2.2,0,2,'read',{kind:'M03'});k.person(-4.3,-3.3,-4.3,0,'talk')
  function* steps(b){
    const t=tools(b,k)
    for(const w of walks)yield* w(b,t)
    t.box(0,0,1.5,1.5,.094,.28,stone,54);t.box(0,0,1.15,1.15,.374,.3,0xc7bba9,53)
    b.lathe(...k.f(0,0),[[.5,.674],[.52,.8],[.46,1.1],[.3,1.36],[.12,1.45]],0xeee6d8,51,20)
    t.box(0,0,.24,.24,1.43,.2,0xe7ddca,51);b.lathe(...k.f(0,0),[[.13,1.63],[.09,1.85],[.04,2.05],[0,2.2]],brass,56,10)
    for(const s of signs){t.lamps(s*.35,.68,.38,3);t.garland(s*1.25,-6.78,1.3,2.7,.3)}
    t.tray(0,.95,.1);t.bell(0,-6.55,3.1,.7,.15)
    for(let i=0;i<5;i++)t.pot(-4.6+i*.02,-5.6+i*.5,Y,.13,.2,0xa65b3a,50,.17,9)
    yield
  }
  return finish(k,steps)
}
