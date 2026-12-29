import {courtLife} from './court-life.js'
// Shobha Bhagwati's riverside steps. Keep a separate radius so the temple
// does not suppress the park, trees and street furniture across the road.
// The west edge of 200892987 just upstream of footbridge 119313488.
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
const bank=precinct(-734.06,-996.86,-.441)
const stone=0xbfb3a2,bronze=0xa7794c,signs=[-1,1],pi=Math.PI
// Climb five shallow risers from the fields to the landing, then six to water.
for(let i=0;i<6;i++)bank.steps.push([-5,0,10-i*1.26,13.82,i*.177+.193,i<2?0xa99f8c:stone,54])
for(const s of signs)bank.block(-5,5.68*s,1.04,1.04)
function* draw(b,d){
  const g=bank.tools(b,d)
  // Worn bullnoses and patches of dark stone along the waterline.
  if(d)for(const s of signs)for(let i=0;i<6;i++){
    for(let j=-4;j<=4;j++){
      const y=.193+.177*i
      g.box(bank.p,-5+s*(5-.63*i),j*1.52,.119,1.509,y-.104,.092,
        (j+2*i)%3?0xb2a591:0x8f8274,53,54)
    }
    yield
  }
  for(const s of signs){
    const v=s*5.68,q=bank.p(-5,v)
    g.masonry(-5,v,1.04,1.04,1.078,.41,stone,53)
    b.lathe(...q,[[.41,1.48],[.46,1.62],[.23,1.74],[.18,2.69],[.37,2.78],[.31,2.98],[.51,3.04],[.56,3.19],[0,3.19]],bronze,56,d?24:8)
    if(!d)continue
    for(let i=0;i<12;i++){
      const a=i*pi/6
      b.drum(...bank.p(-5+.42*Math.cos(a),v+.42*Math.sin(a)),3.19,.046,.151,0xffba64,89,0,8)
    }
  }
}
export const bishnumatiGhat={name:'Bishnumati Ghat',ne:'विष्णुमती घाट',at:bank.p(-5,0),radius:10,ids:[],
  solids:bank.solids,floor:bank.floor,stops:[[...bank.p(-12.47,0),'Riverside steps']],draw:withStatues(draw,3700)}
// Daily life in the court. See court-life.js for the fields.
courtLife(bishnumatiGhat,[-734.06,-996.86,-.441],[
  ['wash',-3,-2.2,-1.571],['wash',-3,2.4,-1.571],['line',-12.4,4.2,1.571,4.6],['litter',-5,0,0,4,6,30],['row',-5,-3.9,-1.571,6,2],['pots',-12.6,-4.6,-1.571],['wood',-12.8,-7.6,-1.571]
],[
  [-3.6,-1.2,-1.571,'offer'],[-3.8,3.3,-1.571,'sort']
])
