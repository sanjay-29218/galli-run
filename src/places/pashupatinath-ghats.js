// The life round the temple: Arya Ghat below the east gate, Bhasmeshwar Ghat
// downstream, the aarti terrace opposite, the sellers' lane from the west and
// the deer of Mrigasthali. Each is a section of its own that is only built
// when the player is close, so none of it costs anything from afar.
import {withStatues} from '../statues.js'
import {craft,signs,iron,brass,wood} from './ktm-craft.js'
import {bell} from './pashupatinath-craft.js'
import {wisps} from './smoke.js'
import {chaitya,deer,lampRows,lampStand,limb,looseShoes,pagoda,pyre,sadhu,shoeRack,stall,woodpile,cloths} from './devotion.js'

const pi=Math.PI,A=Math.atan2(.6,.8)
const P=(u,v)=>[3912+.8*u-.6*v,-495+.6*u+.8*v]
// Frame with +z towards the viewer. `a` is relative to the temple axes.
function at(u,v,a=0){return world(...P(u,v),A+a)}
function world(x,z,a){const c=Math.cos(a),s=Math.sin(a);return Object.assign((i,j)=>[x+c*i-s*j,z+s*i+c*j],{a})}
const box=(f,w,d)=>[f(-w/2,-d/2),f(w/2,-d/2),f(w/2,d/2),f(-w/2,d/2)]
const east=-pi/2,west=pi/2 // turn so that the front looks towards +u or −u
const deck=1.76,hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)}

export const temples=[ // drawn with the main model, near and far
  {at:[29.8,37],y:deck,half:3.1,o:{tiers:[[2.05,2.9,3.75,1.75],[1.2,1.75,2.35,1.55]],plinth:[[1,.28],[.6,.27]],door:1}}, // Bachhareshwari
  {at:[31.5,77],y:0,half:2.75,o:{tiers:[[1.75,2.6,3.05,1.5],[1,1.4,1.95,1.35]],plinth:[[.95,.3],[.55,.3]],door:0,brick:0x9a4a39}}, // Bhasmeshwar
]
const small=[[31.3,32.4,1.75,0xf1ede2],[28.7,31.6,1.3,0xa9402f],[32.1,29.7,1.05,0xb34a36]]
// Square stone platforms built out over the river stairs. State as in pyre().
export const arya=[[10.4,0],[15.2,1],[20,2]]
const seatsRiver=[[31.9,-13.2],[31.9,-1.1],[31.9,4.6]]
const daises=[[30.6,2.9]] // not at 1.8: the city would hang a cable from it
const votive=[[30.9,8.6,.95,1],[31.1,-15.8,1,3],[30.8,-18.3,.86,1],[31,-20.7,1.05,0],[31.2,-23.2,.9,3],[31.3,-25.7,.8,1]]
// Between the white shikharas, on their upper ledge.
const gaps=[4.3,-9.55,-16.5,-30.3,-37.3,-51]
const row=v=>64.35+.199*v,ledge=deck+18*.176
// Terrace sellers: u, v, kind, tint, roof
const terrace=[[59.8,8.6,'flower',1,'umbrella'],[60.1,11.6,'puja',2,'sheet'],[60.7,14.6,'beads',0,'umbrella'],[61.3,18.4,'tea',4,'umbrella']]
// Sellers' lane from the west gate square, on ground checked against the map.
const lane=[
  [3800.54,-537.99,.275,'flower',0,'sheet'],[3803.33,-537.2,.275,'puja',1,'umbrella'],[3806.02,-536.03,.275,'beads',2,'sheet'],[3808.81,-535.25,.275,'powder',3,'sheet'],[3811.6,-534.46,.275,'brass',4,'umbrella'],[3814.39,-533.67,.275,'flower',2,'sheet'],
  [3828.35,-529.74,.275,'beads',5,'sheet'],[3831.14,-528.96,.275,'puja',3,'sheet'],[3833.93,-528.17,.275,'flower',4,'umbrella'],[3836.72,-527.38,.275,'cloth',0,'sheet'],[3839.51,-526.6,.275,'powder',1,'umbrella'],
  [3804.69,-531.32,-2.867,'cloth',2,'sheet'],[3807.48,-530.53,-2.867,'tea',1,'sheet'],[3812.95,-528.57,-2.867,'beads',3,'umbrella'],[3815.75,-527.79,-2.867,'powder',4,'sheet'],[3818.54,-527,-2.867,'puja',0,'sheet'],[3821.33,-526.21,-2.867,'flower',3,'umbrella'],
  [3832.6,-523.45,-2.867,'brass',2,'sheet'],[3835.39,-522.67,-2.867,'puja',4,'umbrella'],[3838.18,-521.88,-2.867,'beads',1,'sheet'],[3840.98,-521.1,-2.867,'flower',0,'sheet']
]
// And from the south road to the footbridge.
const south=[
  [3842.6,-444.02,.232,'puja',2,'sheet'],[3845.62,-443.31,.232,'flower',1,'umbrella'],[3848.64,-442.59,.232,'beads',4,'sheet'],[3866.74,-438.32,.232,'powder',0,'sheet'],[3869.76,-437.61,.232,'cloth',3,'umbrella'],[3872.68,-436.51,.232,'flower',2,'sheet'],
  [3865.16,-431.61,-2.91,'beads',1,'sheet'],[3868.17,-430.9,-2.91,'puja',3,'sheet'],[3871.19,-430.18,-2.91,'tea',0,'umbrella']
]
// Short racks, stepped down the slope of the forecourt.
const racks=[0,1,2,3,4,5].map(i=>[-42.45,-7.75-.93*i,.88]) // against the white wall of the west gate
const herd=[[4042,-452,.4,0],[4044.6,-449.4,1.9,1,1],[4038.5,-447.8,2.6,0],[4047.7,-455.4,-.7,2],[4049.6,-446.2,3.9,0],[4040,-440.6,1.2,1],[4045.8,-438.4,-1.8,0],[4052.2,-440.8,.2,2],[4037.2,-457.6,3,1,1],[4050.8,-460.2,2.2,0]]
const pen=[[4034,-462],[4055,-465],[4058,-436],[4036,-434]]

export const extraSolids=[
  ...temples.map(t=>box(at(...t.at),2*t.half,2*t.half)),
  ...small.map(([u,v,w])=>box(at(u,v),w,w)),
  ...seatsRiver.map(([u,v])=>box(at(u,v),.5,1.7)),
  ...daises.map(([u,v])=>box(at(u,v),1.7,3.1)),
  ...votive.map(([u,v,s])=>box(at(u,v),1.3*s,1.3*s)),
  ...terrace.map(([u,v])=>box(at(u,v),.95,2.2)),
  ...[...lane,...south].map(([x,z,a])=>box(world(x,z,a),2.2,.95)),
  ...racks.map(([u,v,w])=>box(at(u,v),.42,w+.1)),
  box(at(25.05,-12.4),1.25,4.6),box(at(36.3,93),3.2,7.4),
  ...pen.map((p,i)=>{const q=pen[(i+1)%4],a=Math.atan2(q[1]-p[1],q[0]-p[0]);return box(world((p[0]+q[0])/2,(p[1]+q[1])/2,a),Math.hypot(q[0]-p[0],q[1]-p[1]),.14)})
]
export const aryaBlocks=edge=>arya.map(([v])=>box(at(edge(v)+2.15,v),2.9,3.1))

// People come from the crowd: who sits on the steps, who waits, who prays.
const sit=(u,v,down,turn,type,kind)=>{const [x,z]=P(u,v),yaw=A+turn
  return {x,z,type,kind,level:down,seat:.352,yaw}}
export function people(eastEdge){
  const list=[],look=(u,v,turn,type,kind)=>{const [x,z]=P(u,v);list.push({x,z,type,kind,yaw:A+turn})}
  // On the river stairs of the far bank, looking across to the fires.
  // Seat on tread i, feet two treads lower.
  for(const [v,i,type] of [[-6.2,7,'talk'],[-5,7,'listen'],[2.4,8,'listen'],[3.5,8,'tea'],[4.6,8,'talk'],[9.2,7,'listen'],[12.4,8,'phone'],[13.6,8,'listen'],[17.7,7,'listen'],[-12.4,8,'listen'],[-13.5,8,'talk']]){
    const u=eastEdge(v)-3.45+.34*i+.06
    list.push(sit(u,v,.176*(i-1),-pi/2,type))
  }
  // Mourners stand well back from the platforms, in ones and twos.
  for(const [u,v,t] of [[33,12.6,'listen'],[32.4,13.7,'listen'],[32.9,17.4,'talk'],[32.1,18.3,'listen'],[33.3,21.6,'listen']])look(u,v,pi/2,t,undefined)
  for(const [u,v,t] of [[36.6,71.4,'listen'],[35.9,73.1,'talk'],[35.1,71.7,'listen']])look(u,v,pi/2,t)
  look(58.3,8.7,pi/2,'offer');look(58.6,14.5,pi/2,'photo');look(56.9,-6.4,-pi/2,'photo')
  look(33.7,37.6,-pi/2,'offer');look(33.3,31.9,-pi/2,'offer')
  for(const [x,z,a,type] of [[3806.6,-534.2,.27,'offer'],[3831.8,-527.2,.27,'offer'],[3816.2,-529.6,-2.87,'offer'],[3838.6,-523.7,-2.87,'talk'],[3837.4,-525.4,.27,'photo'],[3867.6,-436.6,.23,'offer'],[4031.9,-447.6,pi/2,'photo'],[4032.1,-445.9,pi/2,'talk']])
    list.push({x,z,type,yaw:a})
  return list
}

export function pole(b,f,x,z,y,h=6.4){
  // Concrete mast with a tin box, two horns and drooping wires.
  limb(b,f(x,z),y,f(x,z),y+h,.11,.075,0xa8a49b,49,7)
  b.box(...f(x,z+.16),.3,.2,y+1.5,.46,0x9aa09c,f.a,50,50)
  for(const s of signs)b.lathe(...f(x+s*.18,z),[[.05,y+h-.6],[.16,y+h-.5],[.19,y+h-.42],[.04,y+h-.46]],0xb9b8b0,56,9,.4)
  b.beam(f(x-.5,z),f(x+.5,z),y+h-.12,y+h-.12,.06,iron,56)
}
// A few turned rings are enough for the small bells of the aarti.
const chime=(b,p,y,r)=>b.lathe(...p,[[.95,0],[.75,.3],[.5,1.1],[.12,1.3],[0,1.7]].map(([x,h])=>[x*r,y+r*h]),0xd6a356,56,9,.45)
export function banner(b,f,x,z,y,h,c){
  // Slender mast bound in saffron cloth, with a long pennant and a trident.
  limb(b,f(x,z),y,f(x,z),y+h,.045,.028,c,50,6)
  for(let i=0;i<4;i++){
    const q=k=>[f(x+.28*k,z+.06*Math.sin(k*1.7)),y+h-.25-.06*k]
    const [p,t]=q(i),[r,e]=q(i+1),d=.52-.12*i
    b.quad([[p,t-d],[r,e-d+.12],[r,e],[p,t]],i%2?c:0xc6431f,50)
  }
  b.drum(...f(x,z),y+h,.05,.08,brass,56,.02,6)
  for(const s of [-1,0,1]){b.beam(f(x,z),f(x+s*.13,z),y+h+.08,y+h+.16,.025,brass,56);b.drum(...f(x+s*.13,z),y+h+.13,.018,s?.24:.34,brass,56,0,4)}
}
export function bench(b,f,x,z,y){
  for(const s of signs){b.box(...f(x+s*.7,z),.06,.42,y,.42,0x2d6aa8,f.a,56,56);b.box(...f(x+s*.7,z-.2),.06,.06,y+.4,.42,0x2d6aa8,f.a,56,56)}
  for(let i=0;i<4;i++)b.box(...f(x,z-.15+i*.11),1.6,.085,y+.42,.035,0x3478b8,f.a,50,50)
  for(let i=0;i<3;i++)b.box(...f(x,z-.225),1.6,.03,y+.56+i*.12,.08,0x3478b8,f.a,50,50)
}
// Leaf bowls, petals and marigold heads left by the day.
export function litter(b,f,w,d,y,n,k=0){
  for(let i=0;i<n;i++){
    const u=(hash(i*2.3+k)-.5)*w,v=(hash(i*5.9+k)-.5)*d,r=.016+.03*hash(i+k),c=[0xe98a1e,0xf1bd2e,0xc3341f,0x6e7f3c,0xe7dcc4,0x8a6a42][Math.floor(hash(i*7+k)*6)],a=i
    const q=t=>f(u+r*Math.cos(a+t),v+r*Math.sin(a+t))
    b.flat([q(0),q(1.5),q(3.1),q(4.7)],(y.call?y(u,v):y)+.012+.004*(i%3),c,50)
  }
}
const floating=(b,edge,v0,v1,n)=>{ // offerings on the water
  for(let i=0;i<n;i++){
    const v=v0+(v1-v0)*hash(i*3.1),u=edge(v)+4.4+5*hash(i*7.3)**2,p=P(u,v)
    b.drum(...p,.07,.05,.022,0x51683a,50,.085,6)
    b.drum(...p,.092,.055,.02,[0xf08a1c,0xf4c22e,0xc3341f][i%3],50,.03,5)
  }
}

// ctx: edge functions of both banks and the slope of the square.
export function surroundings({westEdge,eastEdge,forecourt}){
  const list=[]
  function section(name,centre,radius,near,capacity,make){
    const p={name:'Pashupatinath',part:name,at:centre,radius,near,far:0,decor:true,draw:withStatues(function*(b,detail){
      if(!detail)return
      const fires=[]
      yield* make(b,fires)
      wisps(b,'pashupati-'+name,fires)
    },capacity)}
    list.push(p)
  }
  section('arya',P(32,8),40,42,17000,function*(b,fires){
    // Three stone platforms on the river stairs.
    for(const [k,[v,state]] of arya.entries()){
      const u=westEdge(v)+2.15,f=at(u,v,pi/2),y=deck+.24
      b.box(...P(u,v),2.7,2.9,0,y-.18,0x8d877c,A,53,54);b.box(...P(u,v),2.94,3.14,y-.18,.18,0xa9a294,A,53,54)
      pyre(b,f,0,0,y,state,fires)
      for(const s of signs)b.box(...P(u-1.55,v+s*1.3),.2,.2,deck,.62,0x9c9488,A,53,54,.8)
      // Steel water pots and a bundle of straw kept to one side.
      if(k!==1)for(let i=0;i<2;i++)b.lathe(...P(u-1.15,v-1.05+i*.3),[[.07,y],[.12,y+.1],[.1,y+.19],[.055,y+.22],[.08,y+.26]],i?0xc8c9c8:brass,56,9,.4)
      yield
    }
    woodpile(b,at(25.05,-12.4,east),0,0,deck,4.3,1.7);yield
    for(const [u,v] of seatsRiver)bench(b,at(u,v,east),0,0,deck)
    for(const [u,v,w,c] of small){
      // Plastered domed shrines beside Bachhareshwari, their doors facing the path.
      const p=P(u,v),a=A+east,g=at(u,v,east)
      b.box(...p,w,w,deck,.3,0x9f978c,a,53,54);b.box(...p,w*.84,w*.84,deck+.3,w*.72,c,a,51,51)
      b.box(...p,w,w,deck+.3+w*.72,.1,c,a,51,51)
      b.lathe(...p,[[w*.42,.1],[w*.44,.2],[w*.33,.55],[w*.12,.82],[w*.05,.9]].map(([r,h])=>[r,deck+.3+w*.72+h]),c,51,14,1.5)
      b.lathe(...p,[[.1,.88],[.13,.96],[.04,1.06],[.07,1.12],[0,1.4]].map(([r,h])=>[r,deck+.3+w*.72+h]),brass,56,8,.5)
      b.wall(g(-w*.2,w*.43),g(w*.2,w*.43),deck+.34,deck+.3+w*.52,0x2c211d,31)
      b.beam(g(-w*.27,w*.45),g(w*.27,w*.45),deck+.4+w*.52,deck+.4+w*.52,.09,0xb8442f,50)
      for(const s of signs)b.quad([[g(s*w*.44,w*.46),deck+.3+w*.6],[g(0,w*.46),deck+.3+w*.6],[g(0,w*.46),deck+.3+w*.95],[g(0,w*.46),deck+.3+w*.95]],c,51)
    }
    yield
    for(const [u,v,s,k] of votive)chaitya(b,P(u,v),A,deck,s,k)
    yield
    for(const [u,v] of daises){
      b.box(...P(u,v),1.6,3,deck,.34,0x9c9488,A,53,54)
      const g=at(u,v,east)
      sadhu(b,g,-.72,0,deck+.34,.15,0);sadhu(b,g,.72,.05,deck+.34,-.2,1);yield
      fires.push([...g(.05,.55),deck+.37,2,1]);b.drum(...g(.05,.55),deck+.34,.06,.05,brass,56,.08,7)
      for(const [i,k] of [[-1.55,2]])looseShoes(b,g,i,1.2,deck,k,.6)
    }
    pole(b,at(31.4,-10.7),0,0,deck);pole(b,at(30.9,24.6),0,0,deck,6)
    for(const [v,c] of [[-19.5,0xe9ac2c],[6.6,0xf0b32c],[23.4,0xe08a1e]])banner(b,at(westEdge(v)+.75,v,east),0,0,deck-.176,7.2,c)
    yield
    // Wash lines of cloth on the balustrade of the long rest house, pots below.
    const g=at(31.2,-26,east)
    for(const [x,w,h,c] of [[-7.6,1.1,1.5,0xb8493c],[-6.3,.8,1.1,0xd8cdb9],[-3.9,1.25,1.7,0xc9812f],[-2.4,.7,.9,0x4d6d86],[.9,1.1,1.6,0x8c2f3f],[2.3,.6,1.2,0xe2ddd0],[3.2,.9,.9,0x567a5a],[6.2,1.2,1.65,0xc1604a]]){
      for(let k=0;k<3;k++)b.quad([[g(x+w*k/3,.05*(k%2)),deck+3-h+.07*(k%2)],[g(x+w*(k+1)/3,.05*((k+1)%2)),deck+3-h+.07*((k+1)%2)],[g(x+w*(k+1)/3,0),deck+3],[g(x+w*k/3,0),deck+3]],c,50)
    }
    b.beam(g(-8.3,0),g(8.3,0),deck+3,deck+3,.012,0xd9d2c0,50)
    litter(b,at(33,14,0),2.6,26,deck,110,2);litter(b,at(32,-14,0),4,18,deck,40,7)
    floating(b,westEdge,6,24,34)
    // Vermilion, petals and lamps before Bachhareshwari.
    const door=at(29.8,37,east)
    lampRows(b,door,0,3.35,deck,9,2,.17,fires);litter(b,door,5,1.2,deck,26,4)
    looseShoes(b,door,-1.9,3.6,deck,6,1.6)
    bell(b,door(1.85,3.35),deck+1.3,.24)
    for(const s of signs)limb(b,door(1.85+s*.45,3.35),deck,door(1.85+s*.45,3.35),deck+2.05,.05,.05,0x8a4a34,30,6)
    b.beam(door(1.35,3.35),door(2.35,3.35),deck+2.1,deck+2.1,.1,0x8a4a34,30)
  })
  section('bhasmeshwar',P(40,76),34,24,16000,function*(b,fires){
    const states=[0,3,2,1,3,1,0]
    for(const [i,v] of [60,66,72,78,84,90,96].entries()){
      if(states[i]===3)continue
      pyre(b,at(westEdge(v)-1.1,v,pi/2+.19*i),0,0,deck+.25,states[i],fires);yield
    }
    // The wood store: posts, a rusty sheet roof, and logs sorted by thickness.
    const f=at(36.3,93,east)
    for(const x of [-3.5,0,3.5])for(const z of signs)limb(b,f(x,z*1.35),0,f(x,z*1.35),2.7+(z<0?.4:0),.07,.06,wood,30,5)
    for(let i=0;i<4;i++)b.quad([[f(-3.9+i*1.95,1.8),2.62],[f(-1.95+i*1.95,1.8),2.62],[f(-1.95+i*1.95,-1.75),3.12],[f(-3.9+i*1.95,-1.75),3.12]],[0x9a6a50,0xa98a74,0x8f5b43,0xb39a86][i],57,1,1.8)
    woodpile(b,f,-1.8,-.35,0,3,1.9);yield;woodpile(b,f,1.75,-.35,0,2.9,1.4);yield
    // Beam scale for the wood.
    limb(b,f(3.1,1.9),0,f(3.1,1.9),1.9,.05,.05,wood,30,5);b.beam(f(2.5,1.9),f(3.7,1.9),1.84,1.9,.05,iron,56)
    for(const s of signs){b.beam(f(3.1+s*.57,1.9),f(3.1+s*.57,1.9001),1.84,.9,.012,iron,56);b.drum(...f(3.1+s*.57,1.9),.86,.27,.03,iron,56,.3,10)}
    for(const [i,v] of [57.6,63,69,75,81,87].entries())if(i%2)chaitya(b,P(westEdge(v)-6.6,v),A,.02,.8,i)
    const door=at(31.5,77)
    lampRows(b,door,0,3.1,0,7,1,.19,fires);litter(b,door,4,1,0,24,9);looseShoes(b,door,1.5,3.35,0,4,1.2)
    chaitya(b,P(28,72.8),A,0,.9,1);chaitya(b,P(35.1,81.6),A,0,.75,3)
    for(const [v,c] of [[57.4,0xe9ac2c],[81,0xd9781c]])banner(b,at(westEdge(v)-4.2,v,east),0,0,deck,6.6,c)
    pole(b,at(33.9,85.8),0,0,0);for(let i=0;i<6;i++)litter(b,at(westEdge(60+6*i)-5,60+6*i),2,5,deck,16,12+i)
    yield
  })
  section('aarti',P(57,-8),42,42,18000,function*(b,fires){
    // Evening worship: low tables by the water, lamps, bells and mats.
    for(const [i,v] of [-15.9,-9.1,-2.1].entries()){
      const u=eastEdge(v)+1.83,g=at(u,v,west)
      lampStand(b,g(-.87,.36),2.35,.82,fires);lampStand(b,g(.87,.36),2.35,.82,fires)
      for(let k=0;k<7;k++){const p=g((k-3)*.3,.48);b.drum(...p,2.35,.04,.045,0xb9843f,56,.06,7);fires.push([...p,2.4,3,.9])}
      fires.push([...g(0,-.35),2.5,2,1.1])
      b.blob(...g(-.05,-.38),2.4,.1,.07,.1,0xe88a1c,50,7,0,1)
      // The mat of the priest, and a conch, fan and bell beside it.
      const m=box(at(u+1.75,v),1.1,1.5);b.flat(m,deck+.02,0xa8322a,50);b.flat(box(at(u+1.75,v),.85,1.25),deck+.032,0xd98a2a,28,undefined,.5)
      chime(b,g(.78,-.75),2.36,.07)
      yield
    }
    // Masts either side carry a rail of bells and marigold strings.
    const u=v=>eastEdge(v)+4.2
    for(const v of [-19.4,-12.5,-5.6,1.4]){
      limb(b,P(u(v),v),deck,P(u(v),v),deck+3.7,.055,.045,brass,56,7);b.blob(...P(u(v),v),deck+3.8,.1,.12,.1,0xe0ac48,56,8,0,1)
      b.box(...P(u(v),v),.36,.36,deck,.16,0x9c9488,A,53,54)
    }
    for(let j=0;j<3;j++){
      const v0=-19.4+6.93*j,line=(t,h)=>[P(u(v0+6.93*t),v0+6.93*t),deck+3.62-h*4*t*(1-t)]
      for(let i=0;i<16;i++){
        const [p,h]=line(i/16,.62),[q,k]=line((i+1)/16,.62);limb(b,p,h,q,k,.05,.05,i%5===2?0xb8281f:i%2?0xf08a1c:0xf4bd2a,50,5)
        if(i%2){const [r,t]=line(i/16,.08);b.drum(...r,t-.1,.034,.1,0xffd79a,89,.012,6)}
        else{const [r,t]=line(i/16,.08),[s,e]=line((i+2)/16,.08);b.beam(r,s,t,e,.015,iron)}
      }
      for(const t of [.3,.7]){const [q,h]=line(t,.62);b.drum(...q,h-.24,.007,.24,iron,56,.007,4);chime(b,q,h-.4,.1)}
    }
    yield
    // Striped cotton carpets unrolled for the listeners.
    for(let j=0;j<4;j++){
      const v=-16.6+j*4.6,x=u(v)+1.55
      for(let k=0;k<5;k++)b.flat(box(at(x-.72+k*.36,v),.35,4),deck+.014+.001*(j%2),[0x8f2b30,0xd9c7a4,0x2f5277,0xd9c7a4,0x8f2b30][k],50)
    }
    for(const [v,k] of [[-14,3],[-11,2],[-1.8,4]])looseShoes(b,at(u(v)+.3,v,west),0,-2.55,deck,k,2)
    // A stack of plastic chairs, speakers and the box of the sound man.
    for(let i=0;i<5;i++){const g=at(u(4)+.6,4.4,west);b.box(...g(0,0),.44,.44,deck+.36+i*.09,.04,0x2f6fae,g.a,50,50);if(!i)for(const s of signs)for(const t of signs)b.box(...g(s*.19,t*.19),.04,.04,deck,.38,0x2f6fae,g.a,50,50);b.box(...g(0,-.2),.42,.04,deck+.4+i*.09,.36,0x2f6fae,g.a,50,50)}
    for(const v of [-20.6,2.7]){const g=at(u(v)+.2,v,west);b.box(...g(0,0),.56,.46,deck,1.25,0x242324,g.a,50,50);for(const h of [.36,.86])b.blob(...g(0,.235),deck+h,.18,.18,.03,0x4a4a4a,56,10,g.a,1)}
    yield
    for(const [k,v] of gaps.entries())chaitya(b,P(row(v)+1.1,v),A-.196,ledge,.74,k)
    yield
    // Holy men on their low platforms, in front of the shrine row.
    for(const [k,v] of [-30.2,-18.2,3.6,7.8].entries()){
      const g=at(row(v)-4.82,v,west-.196);sadhu(b,g,0,.05,deck+9*.176+.455,0,k+1);yield
      fires.push([...g(.62,.2),deck+9*.176+.5,2,.9])
    }
    for(const [v,c] of [[-24.6,0xe9ac2c],[-3.8,0xf0b32c],[15.2,0xe08a1e]])banner(b,at(eastEdge(v)+.6,v,west),0,0,deck,7.4,c)
    pole(b,at(62.4,21.4),0,0,deck);litter(b,at(57,6),7,20,deck,70,31);litter(b,at(54,-12),4,18,deck,50,17)
  })
  section('terrace',P(60.5,13),10,24,7000,function*(b){
    for(const [x,v,kind,tint,roof] of terrace){stall(b,at(x,v,west),0,0,deck,kind,tint,roof);yield}
  })
  // West and east half, so that nobody ever loads all of the lane at once.
  for(const half of [0,1])section('lane '+half,half?[3835,-525]:[3812,-532],15,22,18600,function*(b,fires){
    for(const [i,[x,z,a,kind,tint,roof]] of lane.entries()){
      if(+(x>3825)!==half)continue
      const g=world(x,z,a)
      stall(b,g,0,0,0,kind,tint,roof)
      if(kind==='puja'||kind==='flower')fires.push([...g(.85,.3),.72,2,.7])
      if(i%4===1){for(let k=0;k<3;k++)b.lathe(...g(1.15,.1+k*.05),[[.15,0+k*.16],[.24,.16+k*.16],[.22,.17+k*.16],[0,.16+k*.16]],0xb08850,28,9,.4)}
      if(i%5===2)b.box(...g(-.3,-.68),.5,.4,0,.42,0x9a7a4e,a+.3,30,30)
      if(i%2)litter(b,g,2.2,1.4,0,12,i)
      yield
    }
    if(half)return
    const mid=world(3820,-530,.275)
    pole(b,mid,-3.4,-3.2,0,7);yield
  })
  section('gate',P(-44,1),17,34,7000,function*(b,fires){
    for(const [i,[u,v,w]] of racks.entries()){
      const g=at(u,v,west),y=Math.max(...[-.5,0,.5].map(t=>forecourt(u-.4,v+t*w)))-.03
      shoeRack(b,g,0,0,y,w,4);if(i%2)looseShoes(b,g,.1,.75,forecourt(u-.8,v),4,.5)
      b.box(...g(0,-.05),w,.05,y+1.36,.3,0x8f2b26,g.a,50,50)
      if(i%2)yield
    }
    for(const s of signs){
      // Rows of lamps on iron racks beside the gate stair.
      const g=at(-44.2,1.5+s*7.6,west),y=forecourt(-44.4,1.5+s*7.6)
      for(let k=0;k<2;k++){b.box(...g(0,-.2*k),1.5,.2,y+.5+.25*k,.03,iron,g.a,56,56);lampRows(b,g,0,-.2*k,y+.53+.25*k,8,1,.17,fires)}
      for(const e of signs)for(const t of signs)b.box(...g(e*.72,-.1+t*.17),.035,.035,y-.2,t<0?1:.72,iron,g.a,56,56)
      fires.push([...g(0,.1),y+.56,2,1.2])
    }
    litter(b,at(-47,1.5),6,8,(u,v)=>forecourt(-47+u,1.5+v)+.02,30,5)
  })
  section('south-road',[3858,-437],20,16,11000,function*(b,fires){
    for(const [i,[x,z,a,kind,tint,roof]] of south.entries()){
      stall(b,world(x,z,a),0,0,0,kind,tint,roof);if(i%2)litter(b,world(x,z,a),2.2,1.5,0,10,i);yield
    }
  })
  section('deer',[4046,-450],19,46,9500,function*(b){
    for(const [i,[x,z,a,pose,stag]] of herd.entries()){deer(b,x,z,a,pose,i,!!stag);if(i%3===2)yield}
    // Chain fence on angle iron, a feeding trough and a salt lick.
    for(const [i,p] of pen.entries()){
      const q=pen[(i+1)%4],L=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.round(L/2.6),mix=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
      for(let j=0;j<n;j++){
        b.box(...mix(j/n),.07,.07,0,1.72,0x54685a,0,56,56)
        for(const h of [.18,.62,1.06,1.5])b.beam(mix(j/n),mix((j+1)/n),h,h,.014,0x9aa39b,56)
        for(let k=0;k<7;k++){const t=k/7;b.beam(mix((j+t)/n),mix((j+t+1/7)/n),.2,1.5,.009,0x9aa39b,56);b.beam(mix((j+t)/n),mix((j+t+1/7)/n),1.5,.2,.009,0x9aa39b,56)}
      }
      yield
    }
    const g=world(4043.4,-444.4,.5);b.box(...g(0,0),2,.5,.28,.24,0x8a857b,.5,49,49);b.box(...g(0,0),1.84,.36,.5,.03,0x8c9a45,.5,45,45)
    for(const s of signs)b.box(...g(s*.8,0),.16,.5,0,.28,0x8a857b,.5,49,49)
  })
  return list
}
