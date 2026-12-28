import {statue as carve,withStatues} from '../statues.js'
// Kumbheshwar, Patan. The long hall follows way 508103629.
import {precinct} from './golden-temple.js'
const site=precinct(1704,3284,.5),{p,frame,block,steps,solids,floor}=site
const wood=0xc5a48f,stone=0xcac2b6,red=0xd06c4c,bronze=0xbe9159,gold=0xe6b555
const signs=[-1,1],tanks=[[-13.67,10,7.35,12],[16,-10,10,9]]
const shrines=[[-6.75,12.6],[6.75,12.6],[-6.75,.63],[6.75,.63]]
steps.push([2,1,43,55,.091,0xe2cfc2,54])
for(let i=0;i<4;i++)steps.push([0,6,12.3-i*.66,12.3-i*.66,.29+i*.207,stone,54])
block(0,6,9.3,9.3)
for(const [x,z] of shrines)block(x,z,1.9,1.9)
for(const [x,z,w,d] of tanks)block(x,z,w,d)
for(const s of signs){
  block(-.64,-14.8+s*6.65,10.9,10.5)
  block(s*9.7,22,15.4,.44)
  block(22,s*12,.43,17)
  block(s*2.13,22,.65,.75)
}
block(0,15,2,3)
block(13,14,2,7)
block(-13,-1.1,7,1.3)
const tiers=[ // wall width, eave width, eave height, rise, top half-width
  [9.3,16.6,5.96,2.78,3.24],[6.42,12.2,10.48,2.24,2.42],
  [4.8,9.54,14.45,1.93,1.93],[3.82,7.42,17.89,1.66,1.43],[2.8,5.68,20.97,1.71,.32]
]
function draw(b,detail){
  const {box,masonry,roof,crown,lamp}=site.tools(b,detail)
  let base=.91
  for(const [i,[w,W,y,h,r]] of tiers.entries()){
    masonry(0,6,w,w,base,y-base+.21,i?wood:red,i?29:50)
    roof(0,6,W,W,y,h,r,w/2,i===0?56:35,i===0?0xbaab8e:0xb2a89b)
    if(detail)for(let j=0;j<4;j++){
      const f=frame(0,6,j*Math.PI/2),D=w/2
      for(const Y of [base+.07,y-.54,y-.17])box(f,0,D,w+.23,.26,Y,.16,wood,30)
      for(let k=-2;k<=2;k++)box(f,k*(D-.16)/2,D,.17,.16,base,y-base,wood,27)
      if(i===0){
        for(let k=-1;k<=1;k++){
          const x=k*1.88
          box(f,x,D+.1,1.85,.28,.94,3.42,wood,31)
          if(k){
            box(f,x,D+.26,1.26,.07,1.02,2.93,wood,29)
            for(const y of [1.11,2.28,3.75])box(f,x,D+.32,1.29,.09,y,.11,wood,30)
            box(f,x,D+.32,.127,.08,1.16,2.66,wood,27)
          }
          for(const s of signs){
            box(f,x+.89*s,D+.32,.19,.31,.94,3.49,wood,27)
            box(f,x+.64*s,D+.3,.08,.14,1.01,2.95,bronze,56)
          }
          box(f,x,D+.28,1.84,.25,4,.41,wood,29)
          box(f,x,D+.44,2.09,.36,4.38,.23,wood,28)
        }
        for(const s of signs){
          box(f,s*3.59,D+.12,.78,.21,2.34,.96,bronze,32)
          box(f,s*3.59,D+.12,1.02,.4,3.3,.48,wood,30,30,.2)
        }
      }
      // Closely spaced rafters, bell fringe and corner finials.
      const n=Math.ceil(W/.49)
      for(let k=0;k<n;k++){
        const t=2*k/n-1,x=t*(W/2-.07),H=y+.39*Math.pow(t,6)
        b.beam(f(t*D,D),f(x,W/2),y-.21,H-.14,.084,wood,30)
        if(k%2===1){
          b.drum(...f(x,W/2),H-.51,.08,.17,bronze,56,.033,6)
          b.drum(...f(x,W/2),H-.36,.014,.23,bronze,56,.014,4)
        }
      }
      b.beam(f(W/2-.48,W/2-.48),f(W/2+.14,W/2+.14),y+.39,y+.74,.15,bronze,56)
    }
    base=y+h-.04
  }
  crown(0,6,22.68,1.35)
  // Red limewashed Bagalamukhi court house, open transverse passage.
  for(const s of signs)masonry(-.64,-14.8+s*6.65,10.9,10.5,.08,6.16,red,50)
  masonry(-.64,-14.8,10.9,2.8,3.27,2.97,red,50)
  roof(-.64,-14.8,13,25.8,6.19,2.42,.14,0,58,0xe6b99a)
  for(const s of signs){
    masonry(s*9.7,22,15.4,.44,.08,1.36,red,50)
    masonry(s*2.26,22,.66,.77,.09,3.32,red,50)
  }
  roof(0,22,6.1,2.67,3.36,.92,.09,0,58,0xd4b194)
  for(const [x,z] of shrines){
    masonry(x,z,1.9,1.9,.1,1.96,red,50)
    box(p,x,z,2.14,2.14,2.04,.24,0xf3eae1,51,51,.85)
    b.lathe(...p(x,z),[[1,2.28],[.92,2.56],[.49,2.93],[.21,3.33],[0,3.53]],0xf4eee7,51,detail?16:6)
    if(detail){
      crown(x,z,3.39,.28)
      for(let j=0;j<4;j++){
        const f=frame(x,z,j*Math.PI/2)
        box(f,0,.98,.74,.15,.39,1.21,wood,31)
        box(f,0,1,.93,.28,1.58,.27,bronze,28)
      }
    }
  }
  if(!detail)return
  for(const s of signs){
    const f=frame(-.64+s*5.45,-14.8,-s*Math.PI/2)
    box(f,0,0,24,.31,3.28,.26,wood,30)
    box(f,0,0,24,.31,5.83,.26,wood,30)
    for(let i=-5;i<=5;i++){
      box(f,i*2.06,0,1.37,.25,3.89,1.55,wood,29)
      box(f,i*2.06,0,1.68,.43,5.39,.15,wood,30)
      b.beam(f(i*2.06,0),f(i*2.06,1),5.21,6.27,.16,wood,27)
      if(!i)continue
      box(f,i*2.06,0,1.63,.12,.33,2.63,wood,31)
      box(f,i*2.06,0,1.33,.19,.52,2.12,0xceb492,29)
    }
    for(const t of signs)box(f,t*1.49,0,.23,.44,.1,3.16,wood,27)
    box(f,0,0,3.64,.55,3,.3,bronze,28)
    masonry(s*9.7,22,15.45,.57,1.44,.14,0xe8e3cf,51)
    for(let i=0;i<9;i++){
      const x=s*(2.56+1.82*i)
      box(p,x,22,.35,.56,.08,1.61,red,50)
      box(p,x,22,.53,.65,1.67,.21,stone,54,54,.65)
    }
    for(const z of [1.1,4.3,7.79,10.88])lamp(s*6.54,z,.09)
    lamp(s*1.84,14,.09)
  }
  b.flat([p(-6.09,-16.2),p(4.81,-16.2),p(4.81,-13.4),p(-6.09,-13.4)],3.25,wood,30)
  for(const [x,z,w,d] of tanks){
    b.flat([p(x-w/2,z-d/2),p(x+w/2,z-d/2),p(x+w/2,z+d/2),p(x-w/2,z+d/2)],.145,0x78978b,44)
    for(let j=0;j<4;j++){
      const f=frame(x,z,j*Math.PI/2),W=j%2?d:w,D=(j%2?w:d)/2
      box(f,0,D-.22,W-.44,.43,.11,.75,red,50)
      box(f,0,D-.22,W-.46,.52,.86,.13,stone,54)
      for(let i=1;i<=3;i++)box(f,0,D-.28-.34*i,W-.68*i,.36,.12,.69-.18*i,stone,54)
      for(const s of signs)box(f,s*(W/2-.71),D-.22,.38,.45,.97,.32,stone,54,54,.62)
    }
  }
  // The red and white boundary continues around the eastern tank.
  for(const side of [-1,1]){
    masonry(22,side*12, .43,17,.09,1.42,red,50)
    masonry(22,side*12,.55,17,1.51,.13,0xe9e2d5,51)
    for(let j=0;j<9;j++){
      const z=side*(3.5+2.12*j)
      box(p,22,z,.64,.48,.09,1.69,red,50)
      box(p,22,z,.74,.6,1.75,.18,stone,54,54,.8)
    }
  }
  // Makara spouts and a collecting trough.
  masonry(-13,-1.44,7,.53,.08,2.1,stone,53)
  masonry(-13,-1.44,7.24,.72,2.15,.24,stone,54)
  masonry(-13,-.64,6.95,1.11,.09,.22,stone,54)
  b.flat([p(-16.3,-1.12),p(-9.7,-1.12),p(-9.7,-.22),p(-16.3,-.22)],.34,0x81ada4,44)
  for(const x of [-15,-13,-11]){
    box(p,x,-1.12,.93,.21,.47,1.42,bronze,32)
    carve(b,'makara',p(x,-1.14),.91,p.a,.74,stone)
    b.drum(...p(x,-.36),.33,.025,.77,0xa1d0da,56,.038,6)
  }
  // Recumbent Nandi, facing north on the axis of the south doors.
  masonry(0,15,2,3,.09,.91,stone,53)
  box(p,0,15,2.13,3.12,.98,.19,stone,54)
  carve(b,'nandi',p(0,15),1.17,p.a+Math.PI,.94,gold,56)
  for(let j=0;j<4;j++){
    const f=frame(0,6,j*Math.PI/2)
    for(let k=0;k<12;k++){
      const a=k*Math.PI/12,A=(k+1)*Math.PI/12
      b.beam(f(1.03*Math.cos(a),5.09),f(1.03*Math.cos(A),5.09),4.26+.77*Math.sin(a),4.26+.77*Math.sin(A),.13,bronze,56)
    }
    for(const s of signs){
      box(f,3.06*s,5.18,2.44,.22,1.15,.16,bronze,56)
      for(const k of [2.03,4.08])box(f,k*s,5.18,.1,.1,.68,.49,bronze,56)
      for(let i=0;i<6;i++){
        const q=f(s*(1.98+i*.43),5.18)
        b.drum(...q,1.31,.065,.085,bronze,56,.13,7)
        b.drum(...q,1.393,.032,.091,0xffcb65,89,0,5)
      }
    }
  }
  // Bell pavilion and offering rail.
  for(const s of signs)box(p,13,14+s*2.75,.27,.27,.09,2.64,wood,27)
  box(p,13,14,.48,5.94,2.63,.32,wood,30)
  roof(13,14,2.35,6.83,2.96,.74,.08,0,58,brickTint)
  for(let i=-2;i<=2;i++){
    const q=p(13,14+i*1.02)
    b.drum(...q,2,.03,.64,bronze,56,.03,6)
    b.lathe(...q,[[.36,1.36],[.38,1.43],[.27,1.51],[.21,1.95],[.09,2.03],[0,2.12]],bronze,56,12)
    b.drum(...q,1.27,.054,.23,bronze,56,.04,7)
  }
}
const brickTint=0xd8b69b
export const kumbheshwar={name:'Kumbheshwar',ne:'कुम्भेश्वर',at:p(0,4),radius:40,far:610,ids:[508103629],solids,floor,draw:withStatues(draw),
  stops:[[...p(21,3),'Temple courtyard'],[...p(-10,-14.8),'Bagalamukhi']],
  trees:[[...p(19,-3.88),'pipal',1.12,.09],[...p(-14,19.2),'camphor',.86,.09],
    [...p(18,19),'shrub',1.14,.09],...[2,4,6,8].map(i=>[...p(19+i*.18,i),'marigold',.93,.09])]}
