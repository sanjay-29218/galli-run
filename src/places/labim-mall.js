// OSM 134726867, local axes parallel to Shri Sai Marg. Keep the stepped
// west frontage, passage between wings and the notch at the south stairs.
// The projecting upper floor stops short of Labim Mall Marga at grade.
import {court,signs} from './bhaktapur-craft.js'
import {withStatues} from '../statues.js'
import {inscription} from './patan-lettering.js'
const site=court(800.9,3196.7,.515),{p,frame,block,steps,floor,solids}=site
const cream=0xf2eee6,steel=0xb6bbc0,brick=0xe3bfa9,black=0x414953,bronze=0xcda878
const wings=[
  [-16.03,-18.02,83.34,24.76,21.6],
  [20.41,-6.21,10.3,1.14,21.6],
  [19.56,14.54,12.12,29.75,19.95],
  [6.34,15.74,14.33,27.35,19.95],
  [13.16,-1.9,1.94,7.93,19.95]
]
const wedge=[[-40.8,.1],[-5.6,27.9],[-5.6,18.1],[-.83,18.1],[-.83,.12]]
for(const w of wings)block(...w)
solids.push(wedge.map(q=>p(...q)))
const diag=Math.atan2(27.8,35.2),face=frame(-23.2,14,diag)
const plaza=court(...face(0,0),face.a)
for(let j=0;j<4;j++)plaza.steps.push([0,1.95-j*.22,44.86,3.9-.44*j,.13+j*.132,cream,54])
steps.push([-20.71,-2.76,73.91,5.73,.103,cream,52],[-14.6,-2.76,54,5.73,.256,cream,52],
  [-13.6,-2.76,52,5.73,.411,cream,52],[-12.6,-2.76,50,5.73,.56,cream,52],
  [5.59,1.07,12.84,2.11,.56,cream,52])
const trees=[]
for(const x of [15,21])trees.push([...face(x,5.89),'palm',.85+.1*Math.cos(x),0])
for(const x of [-32,-24,-17,-9,1,9]){
  block(x,-4.79,.81,.81)
  trees.push([...p(x,-4.79),'shrub',.8,1.04])
}
function* draw(b,near){
  const {box,masonry}=site.tools(b,near)
  plaza.tools(b,near)
  for(const [x,z,w,d,h] of wings)masonry(x,z,w,d,.03,h,brick,59,48)
  const edge=wedge.map(q=>p(...q))
  for(let i=0;i<5;i++)b.wall(edge[i],edge[(i+1)%5],.03,20.12,i?brick:cream,i?59:51,i?9:13,8)
  b.flat(edge,20.12,steel,48,[0,1,2,0,2,4,4,2,3],3)
  // The angled public face has a dark fascia, brass discs, striped shop
  // canopies, white joints and a continuous glass clerestory.
  box(face,0,0,44.85,.54,6.26,11.52,cream,51)
  box(face,0,0,44.9,.74,17.74,2.31,0xbdd2d6,64)
  box(face,0,0,45.4,1.33,20.05,.39,steel,56)
  box(face,0,.34,19.3,.27,14.12,3.36,0x844f43,50)
  if(near){
    inscription(b,face,'LABIM MALL',0,.55,16.82,.313,cream)
    yield
    for(let j=0;j<11;j++){
      const x=(j-5)*4
      box(face,x,.12,3.89,.27,.52,5.69,0xd3e3e3,64)
      for(const s of signs)box(face,x+s*1.91,.34,.17,.36,.54,5.76,cream,51)
      box(face,x,.29,3.84,.4,4.43,1.43,black,50)
      box(face,x,.3,3.82,.43,5.89,.28,steel,56)
      for(let k=0;k<12;k++){
        const u=x+(k-5.5)*.32,c=k%2?cream:[0xa25743,0x487668,0x536d83][j%3]
        b.quad([[face(u-.16,.53),4.52],[face(u+.16,.53),4.52],[face(u+.16,1.71),3.96],[face(u-.16,1.71),3.96]],c,50)
        box(face,u,1.71,.318,.05,3.75,.24,c,50)
      }
      for(const s of signs)box(face,x+s*.26,.39,.044,.115,1.45,1.25,steel,56)
      if(j%4===3)yield
    }
    // Vary spacing and radius across the metal field.
    for(let j=0;j<9;j++){
      for(let k=0;k<50;k++){
        const u=(k-24.5)*.88+(j%2)*.29,y=6.92+j*.779,t=(Math.cos(u*.29+y*.43)+1)/2
        if(t<.32&&k%2)continue
        const r=.044+.151*t
        for(let i=0;i<10;i++){
          const pt=l=>[face(u+r*Math.sin(l*Math.PI/5),.387),y+r*Math.cos(l*Math.PI/5)]
          for(const [q,h] of [[face(u,.48),y],pt(i),pt(i+1)])b.vert(q,h,bronze,56,.5,h)
        }
      }
      if(j%2===1)yield
    }
  }
  const west=frame(-57.7,-18.02,Math.PI/2),north=frame(-16.03,-30.4,Math.PI)
  for(const [f,L,H,n] of [[west,24.76,21.6,6],[north,83.34,21.6,20],[frame(12.4,29.43),26.2,19.95,7],
    [frame(-8.9,-5.64),42,21.6,11],[frame(-20.8,.1,Math.PI),39.9,20.12,10]]){
    for(let j=0;j<5;j++){
      const h=H/5,y=.83+j*h
      box(f,0,.02,L,.51,y+h-.98,.18,steel,48)
      if(!near)continue
      for(let i=0;i<n;i++){
        const x=L*((i+.5)/n-.5),w=L/n
        box(f,x,.02,w-.41,.23,y,h-1.08,0xbfd0d3,64)
        for(let k=-1;k<=1;k++)box(f,x+k*(w-.42)/3,.159,.068,.065,y,h-1.08,black,56)
        box(f,x,.16,w-.32,.15,y+h-1.26,.14,steel,56)
        if(j===0&&i%3!==1)box(f,x,.21,w-.76,.11,y+h-1.05,.09,0xf2c58c,89)
      }
    }
    if(near)yield
  }
  // A braced entrance portal spans the gap between the two public wings.
  const entry=frame(-40.72,-2.77,Math.PI/2)
  for(const s of signs){
    box(entry,s*2.72,0,.25,.49,.12,7.41,black,56)
    box(entry,s*2.72,-3.86,.24,.2,.34,4.5,black,56)
    box(entry,s*2.72,.29,.155,.11,.21,6.25,bronze,56)
    for(let j=0;j<8;j++)box(entry,s*2.72,-1.94,.29,3.77,.47+j*.51,.057,steel,56)
  }
  box(entry,0,0,5.91,.52,5.58,1.84,black,50)
  box(entry,0,.84,6.17,2.84,5.3,.23,steel,56)
  for(const t of [-2,-1,0,1,2])box(entry,t,.94,.078,2.33,5.196,.083,0xf8d391,89)
  box(entry,0,2.33,5.55,.25,4.18,1.37,black,50)
  inscription(b,entry,'LABIM MALL',0,2.48,5.11,.077,cream)
  // Along the north wing case the bare brick in shop glass.
  for(let j=0;j<4;j++){
    const x=-55.07+4.08*j
    box(p,x,-5.6,3.65,.23,.36,4.26,0xcbd8db,64)
    box(p,x,-5.46,3.74,.25,4.48,.26,steel,56)
    box(p,x,-5.38,3.07,.19,4.42,.064,0xf2cd91,89)
  }
  yield
  // Skylight trusses land on columns between the shop bays.
  for(let j=0;j<6;j++){
    const x=-36.76+j*7.66
    for(const z of [-5.45,-.06]){
      box(p,x,z,.245,.3,.56,19.2,cream,51)
      box(p,x,z,.29,.39,.56,.92,steel,56)
      box(p,x,z,1.04,.68,4.64,.4,steel,56,56,1.47)
    }
  }
  // High glazed canopy and open atrium with two tiers of railed balconies.
  box(p,-13.3,-2.68,50.8,6.32,19.72,.17,0xdce9ef,64)
  if(!near)return
  const end=frame(12.17,-1.65,Math.PI/2)
  for(let j=0;j<4;j++){
    box(end,0,0,7.6,.32,.61+4.74*j,4.26,0xa4bac2,64)
    box(end,0,.16,7.6,.46,4.77+4.74*j,.31,steel,56)
  }
  for(const x of [-32,-24,-17,-9,1,9])box(p,x,-4.79,.81,.81,.56,.48,steel,54)
  for(const v of [-4.74,-.72])for(const y of [5.05,10.09,15.07]){
    box(p,-14.8,v,50.96,1.88,y,.29,cream,51)
    const d=v+(v< -2?1:-1)*.92
    for(const h of [.36,1.43])box(p,-14.8,d,50.96,.11,y+h,.093,steel,56)
    for(let i=0;i<145;i++)box(p,-40.18+i*.352,d,.039,.041,y+.28,1.24,steel,56)
    yield
  }
  for(let j=0;j<14;j++){
    const x=-39.2+j*3.91
    box(p,x,-2.73,.19,6.33,19.38,.4,steel,56)
    if(j%3===1){
      box(p,x,-2.73,.053,.051,15.1,4.37,steel,56)
      b.drum(...p(x,-2.73),14.94,.47,.27,0xf4d394,89,.3,20)
    }
  }
}
export const labimMall={name:'Labim Mall',ne:'लाबिम मल',at:p(0,0),radius:67,ids:[134726867],trees,solids,
  floor(x,z){
    const h=floor(x,z),k=plaza.floor(x,z)
    return h===null?k:k===null?h:Math.max(h,k)
  },stops:[[...face(6.2,4.02),'Shopfronts'],[...p(-43.73,-2.72),'West entrance']],draw:withStatues(draw,34000)}
