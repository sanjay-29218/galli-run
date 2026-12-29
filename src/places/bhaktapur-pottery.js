import {life,layers,someone,umber,timber} from './bhaktapur-life.js'
import {court,place,stone,ash,wood,lightWood,brick,signs,tile,pinnacle} from './bhaktapur-craft.js'
// Talako Tole. Leave the diagonal through the drying yard for traffic.
const s=court(11710,4000,-.02),{p,block}=s
s.steps.push([0,2,28,21,.084,0xe0bfab,36])
block(-6.7,9.5,5.65,5.63)
block(4.86,17.61,10.9,.36)
for(const x of [.72,3.51,6.3])block(x,13.68,1.4,1.4)
const rows=[[-11,1,7,8],[-1,4,18,6],[-.6,-6.48,16,5],[10,5.1,5,7]]
for(const [x,z,n,m] of rows)block(x+.28*(n-1),z+.28*(m-1),n*.56,m*.56)
const matka=[[.1,0],[.235,.085],[.265,.215],[.21,.36],[.175,.4],[0,.31]]
const surahi=[[.09,0],[.22,.1],[.235,.24],[.12,.34],[.095,.44],[.15,.5],[.08,.54],[0,.55]]
const bowl=[[.1,0],[.29,.045],[.31,.11],[.25,.145],[0,.085]]
const clay=[0xc47a55,0xd18d63,0xb36a49,0xaa5f42,0xcc8760,0xba704d]
function* draw(b,near){
  const {box,masonry,roof}=s.tools(b,near),pf=s.frame(0,0)
  const bx=(f,u,v,w,d,y,h,c,id=40,top=id)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,top)
  // Kiln with a thatched swept roof and a tall brick chimney.
  masonry(-6.7,9.5,5.65,5.63,.06,2.27,brick,37)
  roof(-6.7,9.5,6.5,6.5,2.33,1.25,.22,0,58,0xa89a88)
  if(near){
    b.drum(...p(-8.7,11.35),2.5,.64,2.55,brick,37,.45,8)
    b.drum(...p(-8.7,11.35),5.05,.72,.2,ash,54,.68,10)
    b.drum(...p(-8.7,11.35),5.25,.52,.18,0x6f6259,53,.5,8)
    // arched firing mouths on the south face, with brick surrounds and embers
    const kf=s.frame(-6.7,6.685,Math.PI)
    for(const a of signs){
      const u=a*1.31,w=.46,y0=.1
      b.quad([[kf(u-w,.012),y0],[kf(u+w,.012),y0],[kf(u+w,.012),.72],[kf(u-w,.012),.72]],0x32231d,50,1,1)
      for(let i=0;i<5;i++){
        const a0=Math.PI*i/5,a1=Math.PI*(i+1)/5
        const P=q=>[u+w*Math.cos(q),.72+w*.88*Math.sin(q)]
        const p0=P(a0),p1=P(a1)
        for(const [qx,qy] of [[u,.72],p0,p1])b.vert(kf(qx,.014),qy,0x32231d,50,qx,qy)
      }
      for(let i=0;i<6;i++){
        const a0=Math.PI*i/6,a1=Math.PI*(i+1)/6,R=w+.1
        const x0=u+R*Math.cos(a0),x1=u+R*Math.cos(a1),yq0=.72+R*.88*Math.sin(a0),yq1=.72+R*.88*Math.sin(a1)
        b.beam(kf(x0,.032),kf(x1,.032),yq0+.045,yq1+.045,.09,0xb96b4d,50)
      }
      bx(kf,u-w-.07,.035,.14,.1,y0,.71,0xb96b4d,50)
      bx(kf,u+w+.07,.035,.14,.1,y0,.71,0xb96b4d,50)
      b.blob(...kf(u,.07),.33,.22,.15,.08,0xdc6f3d,42,6,kf.a)
    }
    // narrow smoke vents on the side walls
    for(const a of signs)for(let j=0;j<4;j++){
      const x=-6.7+a*2.83,z=7.6+j*1.22
      bx(pf,x,z,.1,.18,.15,1.12,0x3a2b24,31)
      bx(pf,x,z,.1,1.0,1.28,.12,0xb96b4d,50)
    }
  }
  // Long back wall as a potter's workshop frontage under a pent tiled roof.
  masonry(4.86,17.61,10.9,.36,.05,3.06,brick,59)
  const wf=s.frame(4.86,17.43,Math.PI)
  if(near){
    bx(wf,0,.03,1.42,.14,.1,2.2,0x7d5b46,31)
    for(const a of signs){
      bx(wf,a*.78,.05,.16,.18,.1,2.2,wood,27)
      bx(wf,a*3.05,.04,1.5,.13,1.02,1.35,wood,29)
      bx(wf,a*3.05,.1,1.86,.18,2.33,.19,wood,27)
      bx(wf,a*3.05,.12,1.74,.16,.91,.12,wood,30)
    }
    bx(wf,0,.1,1.84,.18,2.3,.2,wood,27)
    // pent roof, rafters and fascia
    b.quad([[wf(-5.65,.02),3.18],[wf(5.65,.02),3.18],[wf(5.65,1.2),2.58],[wf(-5.65,1.2),2.58]],0xd2ac8b,58,5,1)
    b.beam(wf(-5.75,1.18),wf(5.75,1.18),2.46,2.6,.13,wood,27)
    for(let i=0;i<7;i++){
      const x=-5.3+i*1.77
      b.beam(wf(x,.04),wf(x,1.16),2.98,2.56,.11,lightWood,30)
    }
    bx(wf,0,.06,11.3,.16,2.98,.12,wood,30)
    // extra stock drying on the bench under the pent roof
    for(let i=0;i<14;i++){
      const x=-.25+i*.76,k=.82+((i*7)%5)*.035
      b.lathe(...p(x,16.98),matka.map(([r,h])=>[r*k,.09+h*k]),clay[i%clay.length],50,5)
    }
  }
  if(near)yield
  // Potters' wheels under a timber shed supported by posts on the wheel pads.
  const shed=[[.35,13.04],[.35,14.3],[3.51,13.04],[3.51,14.3],[6.65,13.04],[6.65,14.3]]
  if(near){
    for(const [x,z] of shed)bx(pf,x,z,.14,.14,.084,2.56,wood,27)
    for(const z of [13.04,14.3])b.beam(p(.35,z),p(6.65,z),2.52,2.66,.14,wood,27)
    for(const x of [.35,3.51,6.65])b.beam(p(x,13.04),p(x,14.3),2.44,2.56,.12,lightWood,30)
  }
  roof(3.51,13.68,7.1,2.75,2.72,.78,.55,0,58,tile)
  if(near){
    for(const x of [.72,3.51,6.3]){
      const q=p(x,13.68)
      b.drum(...q,.084,.54,.12,0xc99a76,50,.5,10)
      b.drum(...q,.204,.36,.1,0x8d6a52,30,.32,8)
      b.drum(...q,.304,.07,.2,0x7d5a43,30,.065,6)
      b.drum(...q,.504,.34,.075,0xd4b48c,30,.34,10)
      b.drum(...q,.579,.24,.05,0xcbbca6,54,.24,8)
      b.blob(...q,.68,.145,.115,.135,0xd08a62,50,7)
      b.blob(...p(x+.5,14.02),.24,.19,.12,.17,0x957358,37,6)
      // a freshly thrown pot waiting beside the wheel
      b.lathe(...p(x-.45,14.08),matka.map(([r,h])=>[r*.8,.1+h*.8]),clay[2],50,6)
    }
  }
  // Rows of drying pots on low brick plinths.
  for(const [ri,[x,z,n,m]] of rows.entries()){
    const cx=x+.28*(n-1),cz=z+.28*(m-1)
    if(!near){
      masonry(cx,cz,n*.56,m*.56,.08,.31,0xc78463,37)
      continue
    }
    bx(pf,cx,cz,n*.56+.1,m*.56+.1,.084,.055,0xa47f6c,37)
    const base=.139
    for(let j=0;j<m;j++){
      for(let i=0;i<n;i++){
        const h1=(i*17+j*7+ri*13)%11,h2=(i*7+j*13+ri*5)%13
        const px=x+.56*i+.026*Math.sin(24*i+57*j+x),pz=z+.56*j+.023*Math.cos(i+j)
        if(h2===4){
          b.lathe(...p(px,pz),bowl.map(([r,h])=>[r*.86,base+h*.86]),clay[(i+j+ri)%clay.length],50,10)
        }else if(h1<2){
          const k=.86+((i+j)%4)*.05
          b.lathe(...p(px,pz),surahi.map(([r,h])=>[r*k,base+h*k]),clay[(i*3+j+ri)%clay.length],50,10)
        }else{
          const k=.9+Math.sin(24*i+57*j+x)*.083,r=j%3===2?1.82:1
          b.lathe(...p(px,pz),matka.map(([r0,h0])=>[r0*k,base+h0*k*(h0>.32?r:1)]),clay[(i*5+j*2+ri)%clay.length],50,10)
        }
      }
      if(j%2===1)yield
    }
  }
}
export const pottery=place('Pottery Square','तालाक्व चोक',p(0,0),25,[1162226320,1162226323],[s],[[...p(0,1),'Drying yard'],[...p(4,11),'Potters’ wheels']],draw)

// Straw, ash and grain between the pots, a smoking heap being fired the old
// way, carts of clay, wet pots carried on boards, washing over the shops.
s.block(-11.4,9.6,3,3)
function* yard(b){
  const f=s.frame(0,0),l=life(b,f)
  l.straw(-11.4,9.6,.06,1.95,1.05,2,0x8f8371);l.straw(-11.1,9.4,.6,1.1,.75,7,0xc9ab69);for(let i=0;i<9;i++)l.jar(-11.4+1.9*Math.cos(i*.7),9.6+1.9*Math.sin(i*.7),.07,.8,i,7)
  yield
  l.straw(-3.1,6.6,.09,1.2,.4,3);l.straw(9.6,9.7,.09,1.3,.45,5);l.straw(-9.6,-1.7,.09,1.1,.3,9)
  l.drying(-7.4,-2.4,.095,2.7,1.9,0,2);l.drying(8.4,2.4,.095,2.4,1.8,2,6);l.drying(10.8,2.5,.095,1.4,1,1,8);yield
  for(let i=0;i<7;i++)l.sack(-4+.43*(i%4),8.1+.42*(i>>2),.08,1,i);l.doko(-2.6,8.9,.08,1);l.bucket(1.6,12.3,.09);l.bucket(5.2,12.4,.09,0x8d3a30);l.broom(-1.6,8.3,.09)
  // Boards of small wet bowls, a clay heap under a cloth.
  for(let k=0;k<3;k++){l.box(1+k*2.6,11.55,1.9,.3,.09,.05,0x9c7450,30);for(let i=0;i<7;i++)l.bowl(.2+k*2.6+i*.26,11.55,.14,.6,k+i,6)}
  l.ball(9.9,13.6,.2,.8,.5,.65,0x7d6650,55,8);l.ball(10.3,13.2,.34,.5,.2,.45,0x3e5a72,50,7);l.bicycle(9.6,15.4,.08,1,2);yield
  l.birds(-1,-1,.1,7,2,3);l.kharpan(8.4,-1.2,.09,0xb5694a)
  for(let i=0;i<9;i++)l.wear(-7+i*1.7,17.4-.02,1.4,.1,.4,3)
}
const north=court(11721.9,3992.3,.014).p,east=court(11723.9,4014.3,1.659).p
function* shops(b){
  let l=life(b,north);
  for(let k=0;k<3;k++){l.box(-1.4,.3+k*.34,3.8,.34,.03,.95-k*.3,0x8d6a4c,30);for(let i=0;i<9;i++)(i+k)%3?l.jar(-3.2+i*.42,.3+k*.34,.98-k*.3,.62,i+k,7):l.bowl(-3.2+i*.42,.3+k*.34,.98-k*.3,.9,i,7)}
  yield
  l.washing(-3.4,.3,4.3,3.4,.3,4.4,7,5);l.rack(2.3,.6,.03,1.7,0);l.doko(1.1,.6,.03,.9);yield
  l=life(b,east);l.ledge(-3.6,0,3.6,.03);l.box(1.8,.8,1.6,.6,.03,.75,umber,30);l.gagri(1.4,.8,.8,.8,0xb9bcbf);l.cable(-6,.1,4.9,6,.1,5,.5,10);l.planter(5,.5,.03,1,1);l.tuft(5,.5,.45,2,4)
}
layers(pottery,[[p(0,5),13,26,yard],[p(4,-13),16,24,shops]])
pottery.visitors=[...[[3.51,14.95],[.72,14.95],[6.3,14.95]].map(([u,v],i)=>someone(p,u,v,'sort',{turn:Math.PI,kind:i?undefined:'M08'})),
  someone(p,-8.8,-3.9,'sort',{turn:.6}),someone(p,-2.6,2.9,'sort',{turn:2.4}),someone(p,6.6,2.4,'sort',{turn:4.6}),someone(p,-9.4,5.4,'talk',{turn:1.6}),
  someone(p,2.3,11,'photo',{turn:Math.PI}),someone(north,.6,1.4,'call'),someone(north,-1.6,1.5,'photo',{turn:Math.PI}),
  ...[-4.4,-3.3].map((u,i)=>someone(east,u,.42,i?'phone':'tea',{seat:.44,level:.03})),...['C02','C04'].map((kind,i)=>someone(p,-3.4+i,.6+i*.3,'talk',{kind,turn:i*3}))]

const lake=court(10988.6,3775.38,-.029)
// The mapped water (38605233) already provides the reflective surface
// and water collision. The two roofs are 341481895 and 341481947.
for(const a of signs){
  lake.block(0,a*37.71,176,.51)
  lake.solids.at(-1).bankHeight=.84
  for(const k of signs){
    lake.block(a*89,k*21.1,1.05,33)
    lake.solids.at(-1).bankHeight=.99
    lake.block(a*92,k*4.54,5.3,5.86)
  }
}
function* pond(b,near){
  const {masonry,box,roof}=lake.tools(b,near)
  const pf=lake.frame(0,0)
  const bx=(f,u,v,w,d,y,h,c,id=40,top=id)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,top)
  const frameWood=0xf2d2ae
  for(const a of signs){
    // stone ghat apron around each gate and along the southern arrival bank
    b.flat([lake.p(a*104.2,-8.8),lake.p(a*84.3,-8.8),lake.p(a*84.3,8.8),lake.p(a*104.2,8.8)],.082,0xd9cfbf,54,undefined,2.1)
    if(a>0)b.flat([lake.p(-20,38.2),lake.p(34,38.2),lake.p(34,47.2),lake.p(-20,47.2)],.078,0xd6cbba,54,undefined,2)
    for(let i=0;i<16;i++){
      const x=-82.5+i*11
      masonry(x,a*37.71,11,.51,.01,.67,stone,53)
      masonry(x,a*37.71,11,.68,.68,.16,ash,54)
      if(near)for(let j=0;j<3;j++)masonry(x-5.5+j*11/3,a*37.71,.62,.77,.08,1.08,stone,53)
    }
    // stepped ghat courses inside the retaining walls
    masonry(0,a*37.15,168,.56,.02,.42,stone,54)
    masonry(0,a*36.94,167,.44,.02,.24,ash,54)
    for(const k of signs){
      masonry(a*89,k*21.1,1.05,33,.04,.95,stone,53)
      masonry(a*88.2,k*21.1,.55,32.4,.02,.46,stone,54)
      masonry(a*88.0,k*21.1,.42,32.2,.02,.25,ash,54)
      // whitewashed gate pavilions on a stone plinth
      masonry(a*92,k*4.54,5.3,5.86,.07,3.47,0xe6e0cc,51)
      masonry(a*92,k*4.54,5.5,6,.07,.66,stone,53)
      masonry(a*92,k*4.54,5.62,6.12,0,.24,ash,53)
      if(near){
        masonry(a*92,k*4.54,5.56,6.06,.66,.16,0xf1e8d2,51)
        masonry(a*92,k*4.54,5.5,6.0,3.14,.2,0xd8c7ae,53)
        bx(pf,a*92,k*4.54,5.42,5.9,3.34,.16,wood,30)
        // framed lattice windows on both long faces
        for(const j of signs)for(const z of [3,5.7]){
          const wx=a*92+j*2.68,wz=k*z
          bx(pf,wx,wz,.1,1.12,1.18,1.66,wood,29)
          for(const zz of [-1,1])bx(pf,wx,wz+zz*.63,.16,.14,1.08,1.86,frameWood,27)
          bx(pf,wx,wz,.18,1.46,1.04,.13,frameWood,27)
          bx(pf,wx,wz,.18,1.46,2.84,.12,frameWood,27)
          const xoff=j*.06
          b.quad([[pf(wx+xoff,wz-.51),2.94],[pf(wx+xoff,wz+.51),2.94],[pf(wx+xoff,wz),3.25],[pf(wx+xoff,wz),3.25]],0xf3c55e,32,1,.2)
        }
        yield
      }
    }
    // central gateway between the pavilions: plaster walls, timber torana, arch
    masonry(a*92,0,5.3,3.22,2.81,.73,0xe6e0cc,51)
    if(near)bx(pf,a*92,0,5.34,3.28,2.66,.16,wood,30)
    for(const side of signs){
      const face=a*92+side*2.67
      const af=lake.frame(face,0,side>0?-Math.PI/2:Math.PI/2)
      if(near){
        // arched torana band on the outer and pond-side faces
        const R=1.61,r=.98,cy=1.78,N=7
        for(let i=0;i<N;i++){
          const a0=Math.PI*i/N,a1=Math.PI*(i+1)/N
          const P=q=>[R*Math.cos(q),cy+R*.68*Math.sin(q)],Q=q=>[r*Math.cos(q),cy+r*.68*Math.sin(q)]
          const P0=P(a0),P1=P(a1),Q0=Q(a0),Q1=Q(a1)
          b.quad([[af(P0[0],.06),P0[1]],[af(P1[0],.06),P1[1]],[af(Q1[0],.06),Q1[1]],[af(Q0[0],.06),Q0[1]]],frameWood,27,1,.5)
          b.beam(af(P0[0],.09),af(P1[0],.09),P0[1]+.07,P1[1]+.07,.13,0xf3c96b,28)
          b.beam(af(Q0[0],.07),af(Q1[0],.07),Q0[1]+.04,Q1[1]+.04,.1,0xe6c39c,30)
        }
        bx(af,0,.09,3.36,.22,1.66,.22,frameWood,27)
        bx(af,0,.11,3.5,.26,1.88,.09,0xefc156,28)
        b.blob(...af(0,.16),2.5,.17,.23,.11,frameWood,27,6,af.a)
        b.blob(...af(0,.21),2.54,.08,.1,.055,0xf6c95f,56,5,af.a)
        for(const q of [-1,1])b.blob(...af(q*1.35,.15),2.02,.12,.18,.1,frameWood,27,5,af.a)
      }
    }
    if(near){
      // threshold paving and open timber doors inside the passage
      b.flat([pf(a*92-2.6,-1.55),pf(a*92+2.6,-1.55),pf(a*92+2.6,1.55),pf(a*92-2.6,1.55)],.092,0xd6cbb9,54,undefined,2)
      b.flat([pf(a*92-2.5,-1.5),pf(a*92+2.5,-1.5),pf(a*92+2.5,1.5),pf(a*92-2.5,1.5)],2.795,0x6d5748,30,undefined,1.4)
      for(const k of signs){
        bx(pf,a*92+k*1.15,k*1.48,.9,.1,.1,2.5,0x8d6b52,27)
        b.blob(...pf(a*92+k*1.55,k*1.38),1.33,.045,.05,.058,0xe8b04c,56,4,0)
      }
      yield
    }
    roof(a*92,0,7.31,16.51,3.54,1.79,.12,0,58,tile)
    if(near){
      b.box(...lake.p(a*92,0),.34,9.44,5.3,.16,0xd49a7e,lake.p.a,58,58)
      pinnacle(b,near,lake,5.39,.52,a*92,0)
      for(const k of signs)pinnacle(b,near,lake,5.38,.3,a*92,k*3.4)
      // brass lamps flanking the outer entry
      for(const k of signs){
        const lx=a*95.35,lz=k*2.15,q=lake.p(lx,lz)
        b.drum(...q,.02,.24,.5,ash,53,.2,8)
        b.drum(...q,.5,.07,1.55,0xc59a4d,56,.05,6)
        b.lathe(...q,[[.12,1.72],[.24,1.8],[.22,1.94],[.1,2.02],[.06,2.34],[0,2.5]],0xe3b354,56,8)
      }
    }
  }
}
export const pokhari=place('Siddha Pokhari','सिद्ध पोखरी',lake.p(0,0),105,[341481895,341481947],[lake],[[...lake.p(9,42),'Southern bank'],[...lake.p(88,0),'East gate']],pond)
// Life round the pond: people on the wall, puffed rice for the carp, lamps and
// small shrines at the gate, weeds and stains on the lime-washed walls.
function* gateLife(b){
  const f=lake.frame(97.2,0,-Math.PI/2),l=life(b,f)
  l.sign(0,-1.72,2.75,'SIDDHA POKHARI',{k:.04,back:0x7a2a24});l.fringe(0,-1.62,16,3.5,.3,.3,46);yield
  for(const s of signs){l.wear(s*4.5,-2.5,5.6,.2,.9,12);l.ledge(s*6.2,-2.6,2.4,.09);l.altar(s*1.95,-1.9,.1,.8,s+3);l.planter(s*3.2,-1.9,.1,1.2,2);l.tuft(s*3.2,-1.9,.58,2.2,s+2)}
  yield
  l.kharpan(4,1.2,.09,0xd9c48a);l.spread(-4.6,1,.09,1.6,.9,1);l.notice(6.6,.6,.09);yield
  l.birds(0,2.6,.1,12,2.6,3);l.bicycle(7.4,-1.2,.09,2)
  yield
  for(let i=0;i<22;i++){l.perch(-4.5+i*.41+.12*Math.sin(i*5),-5.2,5.46,i);if(i%8===7)yield}
}
function* bankLife(b){
  const f=lake.frame(7,38.1),l=life(b,f)
  for(let i=0;i<7;i++){l.wear(-22+i*7.4,.36,6.6,.12,.5,14);l.tuft(-20+i*7,-.1,.85,1,i)}
  yield
  l.spread(-6,1.5,.09,1.6,.9,2);l.kharpan(3,1.6,.09,0xe8dcb4);l.sign(9,1.2,1,'FISH FOOD',{k:.035,back:0xe8e2d2,ink:0x7a2a24,legs:.92})
  for(const u of [-17,12]){l.box(u,3.6,1.9,.45,.42,.08,0x8d6a4c,30);for(const s of signs)l.box(u+s*.7,3.6,.12,.4,.08,.36,ash,53)}
  yield
  l.birds(0,4,.1,10,3.4,6);l.altar(-17,1,.1,1.1,4);l.bucket(3.9,1.3,.09)
}
layers(pokhari,[[lake.p(97,0),10,30,gateLife],[lake.p(7,40),24,26,bankLife]])
const bank=lake.frame(7,38.45),gateBench=lake.frame(97.2,0,-Math.PI/2)
pokhari.visitors=[...[-21,-19.8,-16,-15,0,7,16,17.2].map((u,i)=>someone(bank,u,0,['talk','talk','phone','talk','tea','read','talk','tea'][i],{seat:.75,level:.08})),
  someone(f1(-17),0,0,'read',{seat:.48,level:.08}),someone(f1(12),0,0,'phone',{seat:.48,level:.08}),someone(bank,2.4,2.4,'call'),
  ...[-6.6,-5.7,6].map((u,i)=>someone(gateBench,u,-2.15,['tea','talk','read'][i],{seat:.45,level:.09,kind:i?undefined:'M08'})),someone(gateBench,3.4,2.1,'call'),someone(gateBench,.6,4,'photo',{turn:Math.PI})]
function f1(u){return lake.frame(7+u,41.75)}
