import {front,shell,windows,ivory,rust,glass,steel,slate} from './valley-fronts.js'
import {signs} from './ktm-craft.js'
// OSM 500325571. The public stair fills only the recess between the wings.
// The through footpath passes just outside the two projecting window bays.
const s=front(430.35,496.6,Math.atan2(-17.2,.5)),{p,solids,guest}=s
solids.push([[423.6,472.9],[423.1,487.8],[430.6,488],[430.1,505.2],[428,505.2],[427.5,520.2],[390.6,519.1],[390.4,525],[380,524.7],[380.4,510.1],[392.6,510.4],[393.3,488.2],[386.9,488],[387.2,477.8],[390.2,477.9],[390.4,471.9]])
s.walk(0,16.87,8,.32,.174,.84)
guest(-5.4,3.45,'talk',1.47)
guest(-4.25,3.44,'listen',-1.49)
guest(3.36,3.13,'phone',.13,true)
function* draw(b,near){
  const {box,panel,line,doors,label}=s.tools(b,near)
  b.flat([p(-17,.04),p(17,.04),p(17,2.79),p(-17,2.79)],.084,0xc8bcaf,60,undefined,2)
  shell(b,solids[0],21.7,0xeac9a9,51)
  box(0,-5.66,18.1,11.61,21.68,2.4,0xc48b78,59)
  panel(0,.19,16.89,22.13,1.69,slate,64,13,1)
  box(0,-5.66,19.22,12.51,24.07,.32,steel,49)
  for(const k of signs){
    const z=k>0?-7.5:-2.1
    for(const x of [8.54,14.18,23.27])box(k*x,z+.28,.68,.72,.11,21.59,rust,59)
    for(let j=0;j<5;j++){
      if(j===2)yield
      const y=4.35+j*3.21
      panel(k*18.82,z+.13,8.05,y,2.57,glass,64,6,2)
      box(k*18.82,z+.51,8.24,1.18,y-.37,.42,ivory,51)
      panel(k*4.13,.13,7.37,y,2.64,glass,64,5,2)
      box(k*4.13,.31,7.57,.89,y-.36,.42,ivory,51)
      if(near){
        for(let i=0;i<6;i++)box(k*(15.13+i*1.4),z+.27,.11,.31,y,2.57,slate,56)
        box(k*18.82,z+.27,8.08,.29,y+1.97,.11,slate,56)
        box(k*4.13,.34,7.3,.27,y+2.01,.11,slate,56)
        for(let u=0;u<2;u++){
          const X=k*(2.03+u*4.24)
          box(X,.42,1.32,.61,y,.89,ivory,49)
          panel(X,.75,1.02,y+.13,.65,0x757774,41)
        }
      }
      if(near)for(let i=0;i<3;i++)box(k*(2.14+2*i),.22,.17,.32,y,2.64,steel,56)
    }
    for(let i=0;i<14;i++){
      if(i%5===0)yield
      const q=j=>p(k*(8.88+5.07*j/14),z+.14+1.14*Math.sin(Math.PI*j/14))
      b.wall(q(i),q(i+1),4,19.78,glass,64,1,12)
      if(near){
        b.box(...q(i),.071,.071,4,15.78,slate,0,56,56)
        for(let j=0;j<=10;j++)b.beam(q(i),q(i+1),4+j*1.56,4+j*1.56,.078,slate,56)
      }
    }
    yield
    const shop=k*20.65
    box(shop,z+.42,4.49,.46,3.31,.83,k>0?0x59717c:0xdab37a,50)
    if(near)for(let h=0;h<3;h++)panel(shop,z+.7,3.42-.52*h,3.49+.2*h,.06,ivory)
    doors(k*17.37,z+.13,.15,10.52,3.35,8)
    box(k*13.7,z+.4,9.17,.63,2.91,1.01,k<0?0x9e2e29:slate,50)
    label(k<0?'TITAN':'KFC',k*13.7,z+.74,3.41,4.45,.73,ivory)
    // Paired shallow segmental arches above the central banks of glass.
    for(let j=0;j<20;j++){
      const q=i=>[p(k*(.09+8.21*i/20),.46),19.8+.94*Math.sin(Math.PI*i/20)]
      const [a,y]=q(j),[d,h]=q(j+1)
      b.quad([[a,y],[d,h],[d,21.76],[a,21.76]],rust,59,.26,.84)
    }
    if(near){
      for(const x of [3.9,7.9]){
        line(k*x,.69,2.4,k*x,3.18,.87,.061,steel)
        for(let j=0;j<=3;j++)box(k*x,.69+j*.83,.055,.062,1.39-j*.49,1.03,steel,56)
      }
      yield
    }
  }
  for(const x of [-8.27,0,8.27])box(x,.46,.51,.91,4.04,17.76,rust,59)
  for(const k of signs){
    box(k*7.97,1.51,.32,3.01,3.95,.38,steel,56)
    if(near)for(let i=0;i<8;i++)box(k*8.25,.83+i*.32,.31,.34,.01,1.57-i*.174,0xd4c5b1,54)
  }
  // Recess the tall vestibule behind the signboard and stainless rails.
  for(const k of signs){
    box(k*7.77,.31,.47,.69,1.4,2.79,0x844f42,59)
    if(near)for(let j=0;j<5;j++)box(k*(1+j*1.45),.89,.16,.24,5.39,14.36,steel,56)
  }
  doors(0,.17,1.41,15.94,2.83,12)
  box(0,1.55,17.13,3.43,4.19,.97,0x913d36,50)
  label('KATHMANDU MALL',0,3.31,4.71,14.57,.69,ivory)
  box(0,.96,7.42,.23,20.73,.99,rust,59)
  label('काठमाडौं मल',0,1.11,21.24,4.11,.63,ivory)
  if(!near)return
  for(let i=-4;i<=4;i++)box(i*1.87,2.7,1.01,.24,4.11,.1,ivory,89)
  yield
  for(const k of signs)for(let j=0;j<8;j++)box(k*5.96,.86+j*.32,3.62,.062,1.39-j*.174,.036,steel,56)
  if(near)yield* windows(b,solids[0],[5,8,10,15],6)
}
export const kathmanduMall=s.place('Kathmandu Mall','काठमाडौं मल',p(0,-25),43,[500325571],[0,6.1],
  'The main steps of Kathmandu Mall face the Tundikhel parade ground.',draw,'market')
