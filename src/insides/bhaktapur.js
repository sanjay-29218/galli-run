// Bhaktapur: the walk round Nyatapola's fifth terrace and the court of the Pujari Math.
import {inside,finish,tools,gallery,signs,pi,stone,brass,copper,red,wood} from './kit.js'
export function nyatapolaWalk({statue}){
  // Terraces, stairs and columns belong to src/places/bhaktapur-taumadhi.js.
  const k=inside('Nyatapola walk',11872.83,3830.82,.347,16,70),Y=6.98
  k.room(0,0,9.6,9.6,10.9)
  // The timber columns of the gallery and the sill between them.
  for(let j=0;j<4;j++)for(let i=0;i<7;i++){
    const u=(i*2/7-1)*4.64
    k.wall(...[[u,4.75],[-4.75,u],[-u,-4.75],[4.75,-u]][j],.22,.22)
  }
  for(const s of signs){k.deck(0,s*4.75,9.76,.3,Y+.22);k.deck(s*4.75,0,.3,9.76,Y+.22)}
  k.act('look',0,4.2,Y,'Stand at the door','Siddhi Lakshmi lives here. Only her priests have ever seen the image inside.\nThe temple was finished in 1702, in well under a year, and has outlived every earthquake.',1.8)
  k.act('bell',1.75,4.6,Y,'Ring the bell','All of Taumadhi looks up for a moment.',1.3)
  k.act('sit',4.1,-2.6,Y,'Sit between the columns','Tenfold strength below you, says the stair: wrestlers, elephants, lions, griffins, goddesses.',2)
  k.act('look',-4.2,0,Y,'Look at the struts','A hundred and eight painted struts carry the roofs, each one a goddess.',1.6)
  k.person(4.5,1.4,12,2,'photo');k.person(4.2,5.7,4.2,12,'talk');k.person(5.2,5.7,4.2,5.7,'listen')
  function* steps(b){
    const t=tools(b,k)
    for(let j=0;j<4;j++){
      const g=k.turned(j)
      b.quad([[g(-4.9,4.9),10.92],[g(4.9,4.9),10.92],[g(3.5,3.5),10.92],[g(-3.5,3.5),10.92]],wood,30,5,.8)
      for(let i=-6;i<=6;i++)b.beam(g(i*.56,3.5),g(i*.78,4.86),10.92,10.92,.1,0x6b4a3b,30)
      t.lamps(0,3.72,Y+.02,j?3:9,g);t.tray(.95,3.8,Y+.01,g)
      yield
    }
  }
  return finish(k,steps)
}
export function pujariCourt({statue}){
  // Three wings stand round the court, which opens to the south lane. North arcade and a walk
  // on either side, with pieces of the woodcarving museum in them.
  const k=inside('Pujari Math court',12479.86+Math.sin(.028)*8.2,3613.56+Math.cos(.028)*8.2,-.028,9),Y=.26
  const walks=[
    gallery(k,k.turned(0,0,-4.6),7.3,1.7,Y,{high:2.6,bay:1.8}),
    gallery(k,k.turned(3,-3.66,1.1),7,1.25,Y,{high:2.5,bay:1.75}),
    gallery(k,k.turned(1,3.66,1.1),7,1.25,Y,{high:2.5,bay:1.75})
  ]
  k.wall(0,1.4,.9,.9)
  k.act('look',-1.6,-3.4,Y,'Look at the carved window','A small sister of the Peacock Window, which looks onto the lane behind this wall.\nStand close: every feather of the tail was cut by hand.',1.6)
  k.act('look',1.7,-3.4,Y,'Look at the old strut','A tree goddess with her foot on a flower, and leaves above her head.\nThe wood is sal, hard as horn, held by joints and not by nails.',1.6)
  k.act('look',0,2.4,.1,'Look into the well','The water stands three metres down and shows you the sky.\nPriests of Dattatreya have lived round this court since the fifteenth century.',1.4)
  k.act('sit',2.85,2.6,Y,'Sit in the arcade','Someone upstairs is planing wood. Thin, even strokes.',1.2)
  k.person(-1,-2.2,-1.6,-4.5,'photo');k.person(-3,2.6,0,1,'read',{kind:'M03'})
  function* steps(b){
    const t=tools(b,k)
    for(const w of walks)yield* w(b,t)
    t.box(0,1.4,.9,.9,.03,.62,stone,53);t.box(0,1.4,1,1,.65,.09,stone,54);t.slab(0,1.4,.62,.62,.75,0x14181c,40)
    for(const e of signs)t.box(e*.42,1.4,.08,.08,.7,1.4,wood,27);t.box(0,1.4,1,.09,2.1,.09,wood,30);t.pot(0,1.4,1.9,.12,.07,0x5a4a42,56)
    // The small peacock window and the strut goddess against the north wall.
    const g=k.turned(0,-1.6,-4.5)
    b.box(...g(0,0),1.3,.1,Y+.8,1.45,0x5d3d2e,g.a,27,27)
    for(let i=0;i<13;i++){const a=pi*(i/12*1.24-.12);b.beam(g(0,.08),g(.5*Math.cos(a),.08),Y+1.3,Y+1.3+.6*Math.sin(a),.05,0xb8906c,27);b.blob(...g(.5*Math.cos(a),.09),Y+1.3+.6*Math.sin(a),.05,.06,.03,0xc9a07a,27,7,g.a)}
    b.blob(...g(0,.1),Y+1.22,.1,.2,.07,0xc9a07a,27,9,g.a);b.blob(...g(0,.13),Y+1.46,.05,.08,.05,0xc9a07a,27,7,g.a)
    statue(b,'vishnu',k.f(1.7,-4.4),Y+.35,k.a,1.35,0x9a7359,27,1,true);t.box(1.7,-4.4,.6,.3,Y,.35,stone,53)
    yield
  }
  k.wall(1.7,-4.4,.6,.3)
  return finish(k,steps)
}
