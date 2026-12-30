// Patan: the corridor round the court of the Golden Temple, the arcades of Mul Chok and
// Sundari Chok, and the walk round Kumbheshwar. The buildings are those of src/places.
import {inside,finish,tools,gallery,signs,pi,stone,brass,copper,red,wood} from './kit.js'
import {prayerWheel} from '../life-wheels.js'

export function goldenCorridor({statue}){
  const k=inside('Golden Temple corridor',1538.79,3410.47,-.961,14),H=3.3
  for(const s of signs)k.room(s*8.7,0,3.1,20,H)
  k.room(0,-8.4,14.3,3.1,H);k.room(0,8.4,14.3,3.1,H);k.room(0,11,2.4,4,H)
  // Wheels along the outer walls, low benches between them.
  const rows=[[-10.02,-1,.35],[10.02,-1,-.35]],wheels=[]
  for(const [u] of rows)for(let i=0;i<7;i++)wheels.push([u,-4.2+i*.62])
  for(const [u] of rows)k.wall(u,-2.34,.42,4.7)
  for(const s of signs)k.wall(s*1.42,6.85,.28,.5)
  k.wall(5,9.7,2.6,.36);k.wall(-9.95,4.3,.5,3.2);k.wall(9.95,4.3,.5,3.2)
  for(const s of signs){
    const a=k.act('wheel',s*9.4,-2.4,.09,'Turn the prayer wheels','Om mani padme hum, seven times over. Always with the right hand, always clockwise.',1.7)
    a.wheels=wheels.filter(([u])=>u*s>0).map(([u,v])=>{const [x,z]=k.f(u-s*.12,v);return [x,1.32,z]})
  }
  k.act('look',0,3.1,.09,'Look into the golden shrine','Swayambhu’s small golden house stands in the middle of the court, a lamp always burning.\nThe priest is a boy of the community, chosen for a month at a time.',1.7)
  k.act('look',0,-7.6,.09,'Stand at the threshold','Behind the silver door sits Shakyamuni in a robe of gems. Visitors stay outside.\nThe long metal ribbons on the front are the path by which the god comes down.',1.7)
  k.act('look',-2.3,8.8,.09,'Read the board','Leather shoes, belts and bags stay outside the inner court.\nTortoises live here too. Please look where you step.',1.4)
  k.act('lamp',5,8.6,.09,'Light a butter lamp','Five rupees in the box, one small flame more in the row.',1.5).flame=[...k.f(5,9.62),.98]
  k.person(-8.7,3.4,-8.7,-6,'read',{kind:'M14',night:true});k.person(4.2,8.7,5,9.6,'offer');k.person(8.4,-7.6,8.4,8,'touch')
  k.person(-3,-8.6,0,-4,'talk');k.person(-1.9,-8.5,-3,-8.6,'listen')
  function* steps(b){
    const t=tools(b,k)
    for(const [u,v,w,d] of [[-8.7,0,2.9,20.2],[8.7,0,2.9,20.2]]){
      for(let i=0;i<=22;i++)t.beam(u-w/2,v-d/2+d*i/22,u+w/2,v-d/2+d*i/22,3.52,3.52,i%4?.1:.18,i%4?0x6b4a3b:wood,i%4?30:27)
    }
    for(const v of [-8.4,8.4])for(let i=0;i<=14;i++)t.beam(-7.1+i*14.2/14,v-1.5,-7.1+i*14.2/14,v+1.5,3.48,3.48,i%4?.1:.18,i%4?0x6b4a3b:wood,i%4?30:27)
    yield
    for(const [u] of rows){
      t.box(u,-2.34,.42,4.7,.09,.62,0xb98a70,37);t.box(u,-2.34,.46,4.76,.71,.07,stone,54)
      t.box(u,-2.34,.44,4.76,1.78,.12,wood,27)
      for(let i=0;i<8;i++)t.box(u,-4.51+i*.62,.09,.09,.78,1,wood,27)
    }
    for(const [u,v] of wheels)prayerWheel(b,k.f(u,v),1.0,.17,.6)
    yield
    for(const s of signs){
      t.box(s*9.95,4.3,.5,3.2,.42,.08,wood,30);for(const v of [2.9,4.3,5.7])t.box(s*9.95,v,.42,.12,.09,.33,wood,27)
      t.mat(s*9.95,4.3,.46,3,.5,0xa84c3c)
      t.thangka(s*3.2,-9.86,1.05,k.f,s>0?1:0)
      t.garland(s*8.7,6.82,2.7,3.2,.35)
    }
    // Lamp rows before the south wall, under a sheet of soot.
    t.box(5,9.7,2.6,.36,.09,.78,copper,56)
    for(let i=0;i<3;i++)t.lamps(5,9.58+i*.12,.87,12)
    t.box(-2.3,9.9,.9,.05,1.2,.62,0x7a2f26,50);for(let i=0;i<4;i++)t.panel(-2.3,9.87,.62-.1*(i%2),1.68-i*.11,.03,0xf0e2c0,42)
    t.bell(0,-7.1,3.4,1,.16)
    yield
    // A monk's place by the west wall: carpet, low table, book, lamp.
    t.mat(-8.9,1.1,1.2,1.1,.09,0x8d2a33);t.box(-8.9,.35,.7,.34,.09,.3,0xa8452f,50);t.box(-8.9,.35,.42,.16,.39,.05,0xe9dcc0,42);t.lamps(-9.2,.35,.39,1)
  }
  return finish(k,steps)
}

const palace=[1600,3635,Math.atan(.25)]
const inPalace=(u,v)=>{const [x,z,a]=palace,c=Math.cos(a),s=Math.sin(a);return [x+c*u-s*v,z+s*u+c*v]}
export function mulChok({statue}){
  // The court measures 13.5 by 14.7 m between its wings.
  const [x,z]=inPalace(8.6,27.55),k=inside('Mul Chok',x,z,palace[2],14),Y=.24
  const walks=[
    gallery(k,k.turned(3,-6.7,0),14.6,2,Y,{gaps:[[-1.7,1.7]]}),
    gallery(k,k.turned(1,6.7,0),14.6,2,Y),
    gallery(k,k.turned(2,0,7.33),9.2,2,Y,{gaps:[[-1.6,1.6]]})
  ]
  k.act('look',0,4.7,Y,'Look at the golden door','Ganga stands on her tortoise, Yamuna on her crocodile, both of gilded copper.\nTaleju’s room behind them opens to priests alone, and to the city on one day of Dashain.',2.2)
  k.act('sit',5.5,-2.2,Y,'Sit in the arcade','The court of Taleju, where the royal family prayed. Now sparrows hold it.',1.6)
  k.act('look',-5.6,4.2,Y,'Look at the strut','Each carved goddess has her own animal and her own number of arms.\nThe carver’s knife marks still show on the back of the wood.',1.5)
  k.act('bell',-2.6,5.9,Y,'Ring the bell','The court gives the note back, twice.',1.3)
  k.person(5.6,2.6,0,0,'read',{kind:'M03'});k.person(-5.7,-3.4,-5.7,-1,'talk');k.person(-5.7,-2.2,-5.7,-4,'listen');k.person(1.5,3.2,0,8,'photo')
  function* steps(b){
    const t=tools(b,k)
    for(const w of walks)yield* w(b,t)
    for(const s of signs){t.lamps(s*2.6,6.9,Y+.02,5);t.box(s*5.95,-5,.42,1.8,Y+.36,.08,wood,30);for(const v of [-5.7,-4.3])t.box(s*5.95,v,.36,.12,Y,.36,wood,27)}
    t.bell(-2.6,5.75,2.75,.7,.16);t.garland(0,5.2,3,2.6,.5)
    t.mat(5.8,2.6,1,1.3,Y);t.tray(.9,6.3,Y)
    statue(b,'mask',k.f(0,5.15),2.62,k.a+pi,.4,0xad7754,30,2,true)
  }
  for(const s of signs)k.wall(s*5.95,-5,.42,1.8)
  return finish(k,steps)
}
export function sundariChok({statue}){
  // Tusha Hiti fills the middle; the walk round it lies under the balconies.
  const [x,z]=inPalace(4.68,53.7),k=inside('Sundari Chok',x,z,palace[2],9)
  k.act('look',0,1.7,0,'Look into Tusha Hiti','King Siddhinarasimha’s bath of 1646: seventy-odd small gods in stone round one gilded spout.\nTwo stone snakes lie on the rim and guard the water.',2.6)
  k.act('look',-2.6,-2.8,0,'Look at the ivory window','The middle window of the wing was framed in ivory and gold.\nFrom behind the lattice the queen saw everything and nobody saw her.',1.5)
  k.person(2.9,-2.4,0,0,'photo');k.person(-2.9,2.7,0,0,'read',{kind:'M03'})
  function* steps(b){
    const t=tools(b,k)
    // Eaves boards and a hem of small bells above the walk.
    for(let j=0;j<4;j++){
      const g=k.turned(j),L=j%2?3.93:3.68,D=j%2?3.68:3.93
      b.quad([[g(-L,D),3.05],[g(L,D),3.05],[g(L-.75,D-.75),2.86],[g(-L+.75,D-.75),2.86]],wood,30,4,.5)
      b.quad([[g(-L,D),3.4],[g(L,D),3.4],[g(L-.75,D-.75),2.94],[g(-L+.75,D-.75),2.94]],0xb59a88,58,4,.5)
      b.quad([[g(-L+.75,D-.75),2.74],[g(L-.75,D-.75),2.74],[g(L-.75,D-.75),2.96],[g(-L+.75,D-.75),2.96]],0xe1c2a7,28,14,1)
      for(let i=0;i<9;i++)b.beam(g(-L+.4+i*(2*L-.8)/8,D-.04),g((-L+.4+i*(2*L-.8)/8)*.86,D-.72),2.3,2.84,.09,wood,27)
      yield
    }
    for(const s of signs)t.lamps(s*2.9,-3.6,.06,4)
  }
  return finish(k,steps)
}
export function kumbheshwarWalk({statue}){
  const k=inside('Kumbheshwar walk',1704,3284,.5,14),[cu,cv]=[0,6],Y=.911
  k.room(cu,cv,13.5,13.5,5.2)
  const g=k.turned(0,cu,cv)
  k.act('look',cu,cv+5.6,Y,'Look into the sanctum','Kumbheshwar, Shiva as lord of the pot of nectar. The lingam wears a brass face and fresh leaves.\nThe water in the court is said to come under the hills from Gosainkunda.',2)
  k.act('bell',cu+3.1,cv+5.6,Y,'Ring the bell','For the lord of the water pot.',1.4)
  k.act('lamp',cu-3.1,cv+5.6,Y,'Light a butter lamp','In August, at Janai Purnima, there is no room here even for one more lamp.',1.4).flame=[...k.f(cu-3.1,cv+5.02),Y+.06]
  k.act('sit',cu+5.4,cv-2,Y,'Sit on the plinth','Five roofs above you. Only two temples in the valley stand so high and so slender.',1.6)
  k.person(cu-1.6,cv+7,cu,cv,'offer');k.person(cu+6.9,cv+.4,cu,cv,'photo')
  function* steps(b){
    const t=tools(b,k)
    t.panel(0,4.99,1,Y+.1,2.3,0x15100e,40,1,1,g)
    b.drum(...g(0,5.02),Y+.1,.2,.5,0x3a332f,53,.18,12);b.blob(...g(0,5.02),Y+.62,.18,.17,.05,brass,56,12,g.a)
    t.lamps(.42,5.06,Y+.02,2,g);t.lamps(-3.1,5.05,Y+.01,7,g);t.tray(.75,5.12,Y,g)
    for(const s of signs)t.garland(0,5.03+s*.01,1.7,Y+2.9,.45,g)
    t.bell(3.1,5.35,5.1,2.1,.2,g)
    yield
  }
  return finish(k,steps)
}
// The two open pavilions beside Manga Hiti: three steps up, twelve posts, benches to sit on.
export const maniMandap=()=>mandap('Mani Mandap',1611.75,3578.61,true)
export const southMandap=()=>mandap('Manga Hiti pavilion',1609.39,3587.35,false)
function mandap(name,x,z,royal){
  const k=inside(name,x,z,.262,6.5),Y=.65,TOP=3.1
  k.room(0,0,5.3,5.3,TOP)
  for(let j=0;j<4;j++){const g=k.turned(j);for(let i=0;i<3;i++){const v=2.57*(i*2/3-1);k.solids.push([[-.15,-.15],[.15,-.15],[.15,.15],[-.15,.15]].map(([a,c])=>g(v+a,2.57+c)))}}
  // Benches stand along two sides, the way in stays open on the others.
  for(const s of signs)k.deck(s*2.05,0,.55,3.1,Y+.38)
  k.act('sit',-1.75,.3,Y+.38,'Sit down in the pavilion','A cool floor, a carved roof, the whole square in view. Nobody here is in a hurry.',1.4)
  if(royal)k.act('look',0,-1.2,Y,'Look at the stone seat','The Mani Mandap, a pavilion of about 1700, made for the coronations of the kings of Patan.\nIt fell in the earthquake of 2015 and was put up again.',1.4)
  else k.act('look',0,1.6,Y,'Look down at Manga Hiti','Three stone spouts in the shape of makaras. They have run since the sixth century.\nPeople still queue here with their jars every morning.',1.5)
  k.person(2.05,-.8,0,-.8,'talk',{kind:'M02',night:true,seat:.38,level:Y});k.person(2.05,.7,0,.2,'listen',{kind:'M08',seat:.38,level:Y})
  k.person(-2.05,-1,0,-1,'read',{kind:royal?'M03':'F05',seat:.38,level:Y})
  if(royal)k.wall(0,-1.95,1.5,.7)
  return finish(k,function*(b){
    const t=tools(b,k)
    t.ceiling(0,0,5,5,TOP,.7)
    for(const s of signs){t.box(s*2.05,0,.55,3.1,Y+.31,.07,wood,30);for(const v of [-1.3,0,1.3])t.box(s*2.05,v,.4,.14,Y,.31,wood,27)}
    t.mat(0,.4,1.6,1.3,Y);t.lamps(2.1,2.05,Y+.02,3)
    if(royal){t.box(0,-1.95,1.5,.7,Y,.42,0xb0a594,53);t.box(0,-1.95,1.36,.58,Y+.42,.05,0x9b2f2a,50);t.garland(0,-1.58,1.2,Y+.42,.12)}
    yield
  })
}
