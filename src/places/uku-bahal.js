// Rudrabarna Mahabihar, OSM relation 2805994. The lane passes behind
// the houses on the NW. Approach the lion steps from the gap to their SW.
import {withStatues} from '../statues.js'
import {statue,lean,rafter,rib,leaf,some,level} from './lean.js'
import {life,layers,someone,oldGold} from './bhaktapur-life.js'
import {court,torana,wood,stone,signs,brick,gold} from './bhaktapur-craft.js'
const site=court(1799.8,4186.5,2.107),{p,frame,steps,block,floor,solids}=site
const pewter=0x998371,bronze=0xa17953,red=0xd59582,soot=0x84736a
const hall=[0,-10,12.8,7.6],wings=[]
for(const s of signs){
  wings.push([s*10.53,0,2.85,24],[s*5.18,11.2,7.94,1.6],[s*7.76,-10.45,2.7,3.1])
  block(s*2.17,12.79,1.27,1.55)
  for(const z of [-5.35,-2.17,.84])block(s*2.37,z,1.11,1.12)
  for(let j=-3;j<=3;j++)block(s*7.91,j*2.8,.2,.2)
  steps.push([s*8.25,.2,1.85,20,.28,stone,54])
}
for(const wall of [hall,...wings])block(...wall)
steps.push([0,.1,23.9,24.6,.078,0xf1d8c4,36],[2.88,14.31,12.2,4.08,.09,stone,54],
  [0,11.69,2.86,5.36,.25,stone,54],[0,11.69,2.68,4.64,.42,stone,54],[0,11.69,2.48,3.91,.6,stone,54],
  [0,-5.46,12.8,1.59,.27,stone,54],[0,-5.66,12.8,1.21,.48,stone,54],[0,-5.85,12.8,.81,.67,stone,54])
block(0,2.98,1.92,1.92)
block(0,-2.14,.86,.86)
function* draw(b,near){
  const {box,masonry,roof}=site.tools(b,near)
  const spin=(x,z,y,k,profile,tint,id=56)=>b.lathe(...p(x,z),profile.map(([r,h])=>[k*r,y+h*k]),tint,id,near?24:8,1)
  const gajur=(x,z,y,k)=>spin(x,z,y,k,[[.44,0],[.53,.13],[.23,.24],[.38,.47],[.31,.68],[.12,.76],[.24,.88],[.07,1],[.12,1.29],[0,1.68]],gold)
  masonry(...hall,.03,4.44,brick,59)
  masonry(0,-10,9.65,5.42,5.47,2.48,red,59)
  for(const [x,z,w,d] of wings)masonry(x,z,w,d,.04,5.65,z>0?red:brick,59)
  masonry(0,11.2,2.6,1.6,3.85,1.84,red,59)
  roof(0,11.2,24.4,3.51,5.72,.89,.06,0,58,brick)
  for(const s of signs)roof(s*9.57,-.86,5.55,23.03,5.69,1.26,.1,0,58,brick)
  yield
  for(const [w,d,y,h,r] of [[15.88,11.46,4.08,1.78,2.6],[12.97,8.76,7.52,2.17,.16]]){
    // Individual folded sheets meet along the hips. Keep the seam on
    // the same curved profile as the sheet, even at the lifted corners.
    for(let j=0;j<4;j++){
      const f=frame(0,-10,j*Math.PI/2),W=(j%2?d:w)/2,D=(j%2?w:d)/2,n=near?12:2
      const pt=(i,k)=>{
        const t=i*2/n-1,u=k/3,v=u*(d/2-r)
        return [f((W-v)*t,D-v),y+h*(.39*u+.61*u*u)+.36*t**6*(1-u)]
      }
      for(let i=0;i<n;i++){
        const [a,A]=pt(i,0),[c,C]=pt(i+1,0)
        b.quad([[a,A-.18],[c,C-.18],[c,C],[a,A]],bronze,28)
        if(near)b.beam(a,c,A-.16,C-.16,.082,gold,56)
        for(let k=0;k<3;k++){
          const l=pt(i,k),m=pt(i,k+1)
          b.quad([l,pt(i+1,k),pt(i+1,k+1),m],i%3===0?0x9a9488:0xb0aa9b,56)
          if(near){if(!i||level()>1||i%2)rib(b,l[0],m[0],l[1]+(i?.05:.1),m[1]+(i?.05:.1),i?.055:.13,i?pewter:gold,56)}
        }
      }
    }
    box(p,0,-10,w-d+2*r,2*r,y+h-.08,.08,bronze,56)
    yield
    box(p,0,-10,w-.19,d-.19,y-.19,.14,wood,30)
    if(!near)continue
    for(const s of signs){
      const f=frame(0,-10,s===1?0:Math.PI)
      for(let j=-8;j<=8;j++){
        const x=j*w/17.2,H=y+.35*(j/8.6)**6
        b.beam(f(x*.76,d*.32),f(x,d*.48),y-1.2,H,.145,wood,27)
        leaf(b,f,x,d/2,H-.17,level()||j%2)
      }
      yield
    }
  }
  for(let j=-4;j<=4;j++)gajur(.51*j,-10,9.66,j===0?.94:.38)
  if(near){
    for(const [y,z,w,h] of [[.67,-6.12,12.7,3.17],[5.8,-7.21,9.64,1.54]]){
      box(p,0,z,w,.17,y,h,wood,31)
      for(let j=-4;j<=4;j++){
        const x=j*w/9
        if(j)box(p,x,z+.12,w/10,.16,y+.2,h-.36,j%2?0xeabe78:wood,j%2?32:29)
        box(p,x,z+.24,w/9+.02,.31,y+h-.12,.14,gold,28)
        for(const s of signs)box(p,x+s*w/19,z+.21,.14,.18,y,h,bronze,27)
      }
      torana(b,p,0,y+h*.69,z+.36,h*.64,{gilt:true,steps:12})
      yield
    }
    statue(b,'buddha',p(0,-5.99),.68,p.a,.77,gold,56,1)
    for(const s of signs){
      // Doubled gilded ribbons falling from the top ridge across the eaves.
      for(const dx of [-.08,.08])for(const [z,y,Z,Y] of [[-9.92,9.8,-5.52,7.62],[-5.52,7.62,-4.19,4.18],[-4.19,4.18,-4.19,2.68]]){
        const x=s*.62+dx
        b.wall(p(x-.071,z),p(x+.071,z),y,Y,gold,28,1,5,p(x-.071,Z),p(x+.071,Z))
      }
      const f=frame(s*9.09,0,s*Math.PI/2)
      for(let i=-3;i<=3;i++){
        const x=i*2.8
        box(f,x,0,2.54,.12,1.19,1.22,wood,29)
        box(f,x,0,2.66,.14,3.33,1.81,wood,31)
        box(f,x,1.18,.21,.21,.27,5.28,wood,27)
        box(f,x,1.18,.42,.42,5,.39,wood,27)
        b.beam(f(x,1.16),f(x,2.21),4.4,5.69,.17,wood,27)
        for(const y of [.89,2.63,3.06,5.24])box(f,x,.08,2.8,.29,y,.19,wood,28)
        for(let j=-1;j<=1;j++){
          const q=f(x+j*.79,.24)
          b.drum(...q,1.41,.19,.52,bronze,32,.19,8)
          for(const y of level()>1?[1.4,1.89]:[])b.drum(...q,y,.205,.045,gold,56,.205,8)
          box(f,x+j*.79,.24,.04,.04,1.19,1.21,bronze,56)
        }
        if(i%3===0)yield
      }
    }
  }
  // The three scalloped arches and the paired lions of the red gate.
  for(const x of [0,-2.19,2.19]){
    const R=x?.9:1.22,Y=x?2.94:2.81
    for(let i=0;i<(near?24:8);i++){
      const arc=(j,r,v=12.09)=>{const a=j*Math.PI/(near?24:8);return [p(x+r*Math.cos(a),v),Y+r*Math.sin(a)]}
      const [l,h]=arc(i,R),[r,H]=arc(i+1,R)
      b.quad([[l,h],[r,H],[r,4.39],[l,4.39]],red,59)
      if(!x)b.quad([[l,h],[r,H],arc(i+1,R,10.4),arc(i,R,10.4)],stone,51)
      b.quad([arc(i,R,12.14),arc(i+1,R,12.14),arc(i+1,R+.19,12.14),arc(i,R+.19,12.14)],stone,51)
      if(near)b.beam(l,r,h+.04,H+.04,.1,brick,27)
    }
  }
  if(near){
    for(const s of signs){
      box(p,s*6.56,12,9.13,.2,.16,.53,soot,53)
      box(p,s*6.56,12,9.13,.16,.69,.12,stone,51)
      box(p,s*6.56,12,9.13,.23,2.84,.095,stone,51)
      for(let i=0;i<16;i++)box(p,s*(1.29+i*.51),12.06,.2,.28,4.21,.22,stone,51,51,1.68)
      for(let i=0;i<5;i++){
        const x=s*(3.86+i*1.53)
        box(p,x,12,.99,.11,1.17,1.38,wood,29)
        box(p,x,12.09,1.22,.23,1.03,.16,wood,27)
        box(p,x,12.08,1.26,.31,2.51,.14,wood,27)
      }
    }
    box(p,0,12.23,2.6,.19,4.24,.44,bronze,56)
    box(p,0,12.35,2.46,.04,4.29,.33,wood,27)
    yield
  }
  box(p,0,12,8,.35,4.42,.21,stone,51)
  box(p,0,11.92,2.44,.48,4.55,1.42,stone,51,51,.55)
  gajur(0,11.9,5.92,.56)
  yield
  for(const s of signs){
    box(p,s*1.27,12,.19,.31,.24,2.63,brick,27)
    box(p,s*2.17,12.79,1.28,1.55,.08,.69,stone,53)
    box(p,s*2.17,12.79,1.42,1.67,.77,.13,stone,54)
    if(!near)continue
    statue(b,s===1?'singha':'singhini',p(s*2.17,12.79),.9,p.a,1.03,0xb5a18b,53,1)
    for(const [z,name,k] of [[-5.35,'elephant',.68],[-2.17,'singha',.65],[.84,'garuda',.64]]){
      const x=s*2.37
      box(p,x,z,1.14,1.18,.075,.31,stone,53)
      box(p,x,z,.91,.94,.38,.53,pewter,53)
      box(p,x,z,1.12,1.16,.91,.17,stone,54)
      statue(b,name,p(x,z),1.08,p.a+s*.21,k,0xc3b5a0,49,1,true)
      yield
    }
  }
  spin(0,-2.14,.08,1,[[.52,0],[.41,.4],[.23,.55],[.19,4.61],[.37,4.85],[.46,4.99],[0,5.01]],stone,53)
  if(near)statue(b,'garuda',p(0,-2.14),5.09,p.a+Math.PI,.47,bronze,56,1)
  for(let i=0;i<4;i++)box(p,0,2.98,1.97-i*.19,1.97-i*.19,.08+.21*i,.21,i%2?pewter:stone,53)
  spin(0,2.98,.91,1,[[.68,0],[.74,.12],[.55,.29],[.63,.39],[.55,.48],[.47,.94],[.39,1.08],[.51,1.19],[.4,1.5],[.18,1.61]],0x655d55,49)
  gajur(0,2.98,2.49,.73)
}
export const ukuBahal={name:'Uku Bahal',ne:'रुद्रवर्ण महाविहार',at:p(0,0),radius:24,ids:[2805994],solids,floor,
  stops:[[...p(5.78,15.15),'Lion gate']],draw:withStatues(lean(draw),44000),
  trees:signs.map(s=>[...p(s*1.31,3.2),'shrub',.82,.078])}

// ---- Lived-in court: bikes under the gallery, pots, washing, blackened
// votive stupa, statues with garlands and red powder.
function* courtLife(b){
  const l=life(b,frame(0,0))
  for(const s of signs)for(const [i,z] of [-5.35,-2.17,.84].entries()){l.garland(s*2.37,z+.42,1.75,.24,i);l.altar(s*2.37,z+.85,.09,.8,i+s+3);l.tika(s*2.37,z+.5,1.9,.05)}yield
  l.altar(0,4.25,.09,1.3,4);l.garland(0,3.7,2,.42);l.lamps(0,3.85,.3,5);for(let j=0;j<4;j++){const m=life(b,frame(0,2.98,j*Math.PI/2));m.deity(0,.62,1.15,.62,oldGold,56,2);m.tuft(.6,.9,.3,.6,j)}yield
  l.altar(0,-5.2,.69,1.6,6);l.lamps(-2.4,-5.6,.68,6);l.lamps(2.4,-5.6,.68,6);l.crest(0,-5.85,3.85,2.3);for(const x of [-4.2,-2.1,0,2.1,4.2])l.garland(x,-5.8,3.4,.5);l.bell(-1.6,-5.4,3.8,.8);l.bell(1.6,-5.4,3.8,.8);l.fringe(0,-4.35,15.4,3.9,.28,.34,46);yield
  const g=frame(0,-10),m=life(b,g);for(let i=0;i<9;i++)m.strut(-6+i*1.5,3.95,2.75,-6.7+i*1.67,5.4,4,.18,0xb48a6c,i)
}
function* sideLife(b){
  for(const s of signs){
    const f=frame(s*9.09,0,s*Math.PI/2),l=life(b,f)
    for(let i=0;i<4;i++)l.motorbike(-6.6+i*1.05+(s>0?6:0),2.3+.12*(i%2),.08,i+(s>0?1:0));yield
    for(let i=0;i<8;i++){l.planter(-9+i*2.6,1.75,.08,.9,i);l.tuft(-9+i*2.6,1.75,.42,1.7,i)}l.washing(-8.4,1.3,4.4,-1.4,1.3,4.4,7,s+3);l.bucket(8.4,2,.08);l.broom(8.8,1.8,.08);yield
  }
  const l=life(b,frame(0,0));l.birds(4.6,5,.09,9,1.6,3);l.cable(-9,9,5.4,9,9,5.4,1,18,2)
}
function* gateLife(b){
  const l=life(b,frame(0,12.2))
  for(const s of signs){l.tika(s*2.17,1.2,2.2,.08);l.garland(s*2.17,1.1,2,.32,s+2);l.altar(s*2.17,1.7,.1,.8,s+3);l.ledge(s*7,-.05,5.4,.08);}
  l.garland(0,.2,3.5,1.1);l.sign(5.2,.2,3.05,'RUDRA VARNA',{k:.045,back:0x5a2a22});l.motorbike(8.2,1.6,.09,3);l.kharpan(4.4,2.4,.09);l.notice(3.4,1.3,.09);l.birds(6,3.4,.09,6,1.4,2)
}
layers(ukuBahal,[[p(0,-1),8,5,courtLife],[p(0,0),11,2,sideLife],[p(1,14),8,14,gateLife]])
ukuBahal.visitors=[someone(p,.5,-4.5,'offer',{turn:Math.PI}),someone(p,-4.4,3,'photo',{turn:Math.PI}),...[5.4,6.6,8.4].map((u,i)=>someone(frame(0,12.55),u,.05,['tea','talk','read'][i],{seat:.45,level:.08,kind:i?undefined:'M08'})),
  ...['C01','C02','C04'].map((kind,i)=>someone(p,3.7+i*.7,6.4+i%2,'talk',{kind,turn:i*2}))]
