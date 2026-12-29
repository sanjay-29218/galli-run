import {courtLife} from './court-life.js'
import {statue as carve,withStatues} from '../statues.js'
import {precinct} from './golden-temple.js'
const wood=0xb68d76,stone=0xc5bdb1,brass=0xe6b156,red=0xb64536
// A recessed sanctum, with a free-standing colonnade under the first eave.
// Each tier specifies the wall, eave span, lip height, rise, neck and finish.
// `pagodaSteps` pauses after each side of a tier; `pagoda` builds it in one go.
export function pagoda(...a){
  const work=pagodaSteps(...a)
  for(;;){const {done,value}=work.next();if(done)return value}
}
export function* pagodaSteps(site,b,detail,base,tiers,stretch=0){
  const {frame}=site,{box,masonry,roof,crown}=site.tools(b,detail)
  for(const [i,[w,W,y,rise,neck,id,color]] of tiers.entries()){
    masonry(0,0,w+stretch,w,base,y+.19-base,i?0xe2bba1:0xf3dbbd,i===2?29:59)
    roof(0,0,W+stretch,W,y,rise,neck,i||stretch?0:w/2,id,color)
    if(detail)for(let j=0;j<4;j++){
      const f=frame(0,0,j*Math.PI/2),u=j%2?0:stretch,v=stretch-u
      const D=(w+v)/2,L=w+u,E=(W+v)/2,A=(W+u)/2
      const band=(d,l,h,t,c=wood,k=30)=>box(f,0,d,l,.24,h,t,c,k)
      band(D,L+.26,base+.04,.17)
      band(D,L+.29,y-.37,.23)
      if(i){
        band(D+.03,L+.41,base+.18,.095,brass,28)
        for(const s of [-1,1])box(f,s*L*.236,D+.072,L*.21,.17,base+.34,y-base-.77,wood,29)
      }
      const n=i?4:5
      for(let k=0;k<=n;k++){
        const t=2*k/n-1
        box(f,t*(L/2-.1),D,.18,.16,base,y-base,wood,27)
        if(i)box(f,t*(L/2-.19),D+.09,.32,.21,y-.55,.17,brass,28)
        if(i||stretch)b.beam(f(t*L/2,D-.04),f(t*(A-.27),E-.26),Math.max(base+.15,y-1.65),y+.11+.31*t**6,.17,wood,27)
      }
      if(!i){
        const d=D+1.21,l=L+2.42
        band(d,l+.27,y-.64,.51,wood,29)
        band(d,l+.38,y-.7,.12,red,50)
        for(let k=0;k<n;k++){
          const x=l*(k/n-.5)
          box(f,x,d,.2,.2,base,y-base-.47,wood,27)
          box(f,x,d,.33,.33,base,.32,stone,53)
          box(f,x,d,.36,.36,y-1,.34,wood,30,30,1.43)
          box(f,x,d,.59,.41,y-.79,.1,brass,28)
        }
        box(f,0,D+.09,1.86,.21,base,2.57,wood,31)
        band(D+.18,2.16,base+2.48,.23,brass,28)
      }
      // Exposed purlin ends and a scalloped textile valance.
      const count=Math.ceil(A*4)
      for(let k=0;k<count;k++){
        const t=2*k/count-1,h=y+.39*t**6
        b.beam(f(t*L/2,D),f(t*A,E),y-.23,h-.16,.09,wood,30)
        if(!i)box(f,(t+1/count)*A,E-.06,A*2/count,.065,h-.39,.24,red,50)
      }
      yield
    }
    base=y+rise-.05
  }
  crown(0,0,base,.87)
  return {box,masonry,roof,crown}
}
const site=precinct(-3382.42,2887.53,2.079),{p,block,steps,solids,floor}=site
steps.push([0,0,22,27,.09,0xe7d4c5,54])
for(let i=0;i<3;i++){
  const w=13.2-1.76*i,y=1.02+.93*i
  steps.push([0,0,w,w,y-.15,0xe2bda6,59],[0,0,w-.04,w-.04,y,stone,54])
}
for(let i=0;i<15;i++)steps.push([0,9.4-i*.32,2.55,.33,.09+(i+1)*.186,stone,54])
block(0,0,4.6,4.6)
for(const s of [-1,1])block(s*2.04,7.57,1.36,2.18)
const tiers=[[4.6,11.6,7.42,1.87,1.86,58,0xd7b29a],[3.83,8,11.47,1.69,1.23,58,0xcfa990],[2.55,5.18,14.88,1.68,.16,58,0xe1b08b]]
function* draw(b,detail){
  const {box,masonry}=yield* pagodaSteps(site,b,detail,2.88,tiers)
  if(!detail)return
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const q=p(3.74*s,3.74*t)
      b.lathe(...q,[[.19,2.88],[.15,3.12],[.06,3.23],[.06,3.9],[.27,4.03],[0,4.07]],brass,56,9)
      b.drum(...q,4.07,.054,.18,0xffb553,89,.003,6)
    }
    const q=p(2.72*s,3.54)
    b.drum(...q,4.74,.031,2.16,brass,56,.032,6)
    b.lathe(...q,[[.36,4.35],[.38,4.42],[.28,4.49],[.22,4.82],[.06,4.92],[0,5]],0xbc915b,56,14)
    b.drum(...q,4.24,.06,.19,brass,56,.06,8)
    const x=s*2.04
    masonry(x,7.57,1.36,2.18,.09,.82,0xd4ad90,59)
    masonry(x,7.57,1.43,2.24,.91,.17,stone,54)
    carve(b,'rider',p(x,7.57),1.08,p.a,.91,stone)
  }
}
export const umaMaheshwor={name:'Uma Maheshwor',ne:'उमा महेश्वर',at:p(0,0),radius:19,far:515,ids:[323644534],solids,floor,draw:withStatues(draw,21000),stops:[[...p(-3,16),'Elephant stair']]}
// Daily life in the court. See court-life.js for the fields.
courtLife(umaMaheshwor,[-3382.42,2887.53,2.079],[
  ['grain',-7,11.6,0,2],['shoes',4.6,9.2,0],['litter',0,10.6,0,4,2,24],['plant',4.4,11.6,0,3,1.1],['stall',8.6,12.2,3.142,'tea',2,'umbrella'],['line',9.4,2,1.571,5],['pots',-9.4,4.4,1.571],['bench',-9.6,-3,-1.571],['wood',-9.2,8.6,1.571]
],[
  [8.4,10.8,0,'tea'],[-5.4,10.5,0,'sort'],[2.2,12.4,3.142,'photo']
])
