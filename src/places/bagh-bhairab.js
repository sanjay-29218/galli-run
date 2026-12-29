import {courtLife} from './court-life.js'
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
import {pagodaSteps} from './uma-maheshwor.js'
// The worship building at the north end of the Baghbhairab compound.
// The two southern outlines are interpreted as low votive precincts.
const site=precinct(-3205.94,2939.25,.325),{p,block,steps,floor,solids}=site
const wood=0xb79479,stone=0xbfb4a8,metal=0x967c60,gold=0xe4ac50
steps.push([0,6,21,27,.09,0xe9dbca,54],[0,0,11.9,9.4,.29,stone,54],[0,0,11.35,8.85,.48,stone,54])
block(0,0,7.9,5.4)
const shrines=[[-4,11,1],[5,10,.74],[4,16,.56]]
for(const [x,z,k] of shrines)block(x,z,3*k,3*k)
const tiers=[[5.4,10.41,4.72,1.51,2.54,58,0xe5bc8b],[5.2,9.22,9.05,1.78,2,58,0xbfa88b],[4.12,6.63,12.72,1.46,.19,56,0xb59870]]
function* draw(b,detail){
  const {box,crown,masonry,roof}=yield* pagodaSteps(site,b,detail,.48,tiers,2.5)
  for(const [x,z,k] of shrines){
    for(let i=0;i<3;i++)masonry(x,z,(3.9-i*.45)*k,(3.9-i*.45)*k,.09+i*.26*k,.26*k,stone,53,54)
    const q=p(x,z)
    b.lathe(...q,[[1.43,.78],[1.2,1],[1.08,1.34],[1.36,1.49],[1.41,1.66],[.78,1.77],[.68,2.63],[.93,2.79],[.71,2.96],[.6,3.58],[.21,4.21],[0,4.49]].map(([r,y])=>[k*r,.09+y*k]),stone,53,detail?16:8)
    if(detail){
      crown(x,z,.09+4.19*k,.38*k)
      for(let j=0;j<4;j++){
        const f=site.frame(x,z,j*Math.PI/2)
        box(f,0,.67*k,.67*k,.16*k,.09+1.76*k,.91*k,wood,31)
        box(f,0,.74*k,.79*k,.25*k,.09+2.6*k,.14*k,metal,28)
      }
    }
  }
  roof(0,0,1.94,1.72,14.77,.46,.13,0,56,gold)
  if(!detail)return
  yield
  for(const s of [-1,1]){
    box(p,s*.56,0,.1,.11,14.13,.67,metal,56)
    for(let i=1;i<=5;i++){
      const x=.53+i*.57,r=Math.min(1,(4.565-x)/3.125)
      crown(s*x,0,12.69+1.46*(.37*r+.63*r*r),.24)
    }
    for(let i=0;i<4;i++)b.beam(p(s*.05,1.298*i),p(s*.05,1.298*(i+1)),14.98-2.57*i,14.98-2.57*(i+1),.07,gold,56)
  }
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const x=s*(1.13+i*.49)
      box(p,x,4.31,.42,.35,.48,.24,stone,54)
      b.drum(...p(x,4.31),.72,.087,.15,metal,56,.164,8)
      b.drum(...p(x,4.31),.87,.051,.16,0xffb75b,89,.002,6)
    }
  }
  yield
  // Embossed entrance arch with a central medallion.
  for(let i=0;i<14;i++){
    const a=i*Math.PI/14,A=a+Math.PI/14
    b.beam(p(1.26*Math.cos(a),3.08),p(1.26*Math.cos(A),3.08),3.26+.83*Math.sin(a),3.26+.83*Math.sin(A),.22,gold,32)
  }
  for(const s of [-1,1])box(p,s*1.19,2.94,.22,.28,.48,2.7,metal,27)
  b.blob(...p(0,3.08),3.53,.33,.36,.14,gold,32,10,p.a)
  // Trophy rack, with downturned blades and bossed round shields.
  for(const [y,d,width] of [[7.79,2.93,7.48],[11.28,2.41,6.44]]){
    box(p,0,d,width,.17,y,.13,wood,30)
    for(let i=-8;i<=8;i++){
      const x=i*width/18
      if(i%4===0){
        b.blob(...p(x,d+.13),y-.16,.31,.31,.085,0x625449,56,10,p.a)
        b.blob(...p(x,d+.21),y-.16,.097,.097,.062,metal,56,8,p.a)
      }else{
        const t=Math.sin(i*2)*.16
        b.beam(p(x,d+.12),p(x+t,d+.14),y+.09,y-.56,.085,0xc1b8aa,56)
        b.beam(p(x+t,d+.14),p(x+t-.097,d+.14),y-.56,y-.79,.067,metal,56)
        box(p,x,d+.12,.24,.11,y+.09,.068,gold,56)
        box(p,x,d+.12,.061,.06,y+.14,.19,wood,30)
      }
    }
  }
}
export const baghBhairab={name:'Bagh Bhairab',ne:'बाघ भैरव',at:p(0,0),radius:25,far:485,ids:[317754748,649092579,649092581],draw:withStatues(draw,30000),solids,floor,stops:[[...p(-2.24,19),'Sword courtyard']]}
// Daily life in the court. See court-life.js for the fields.
courtLife(baghBhairab,[-3205.94,2939.25,.325],[
  ['grain',-6.4,16.6,0,2],['row',-2.4,5.4,0,8,2],['row',2.4,5.4,0,8,2],['shoes',7.8,2.6,-1.571],['pots',8.6,12.6,1.571],['stall',8.9,16.5,1.571,'flower',3,'umbrella'],['litter',0,6.8,0,6,2,28],['line',-9.2,9.6,1.571,4.4],['plant',4.4,6.4,0,3,1.1],['bench',-8.8,4.2,-1.571]
],[
  [7.7,16.4,-1.571,'offer'],[-4.4,15.6,0,'sort'],[.5,7,3.142,'offer']
])
