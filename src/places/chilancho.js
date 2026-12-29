import {courtLife} from './court-life.js'
import {statue as carve,withStatues} from '../statues.js'
import {precinct} from './golden-temple.js'
// Chilandeo Stupa (1074769018) and the four mapped satellite chaityas.
const site=precinct(-3062.4,3219.75,.478),{p,frame,block,steps,solids,floor}=site
const gold=0xf0c366,stone=0xb2a89b,white=0xf4eee1,ink=0x3b333a
const corners=[[-8.89,-9.37],[6.65,-10.21],[-8.49,10],[7.87,9.86]]
steps.push([0,0,27,30,.091,0xe6cfba,54])
for(let i=0;i<5;i++)steps.push([0,0,25.2-.58*i,27.3-.58*i,.29+i*.205,stone,54])
for(let i=0;i<6;i++){
  const w=15.9-1.12*i,h=1.66+i*.56
  steps.push([0,0,w,w,h-.16,0xc79980,59],[0,0,w-.06,w-.06,h,stone,54])
}
for(let i=0;i<16;i++)steps.push([0,10.37-i*.36,2.37,.37,1.11+.209375*(i+1),stone,54])
for(const [x,z] of corners)block(x,z,4.1,4.1)
for(const s of [-1,1])for(const t of [-1,1]){
  block(2.44*s,6.9*t,1.87,2.04)
  block(6.9*s,2.44*t,2.04,1.87)
}
solids.push(Array.from({length:24},(_,i)=>p(4.64*Math.sin(i*Math.PI/12),4.64*Math.cos(i*Math.PI/12))))
function* draw(b,detail){
  const {box,masonry,crown,lamp}=site.tools(b,detail)
  function* chaitya(x,z,y,k,main){
    const q=p(x,z),n=detail?(main?40:16):10
    const turn=(profile,c,id)=>b.lathe(...q,profile.map(([r,h])=>[r*k,y+h*k]),c,id,n)
    turn([[4.7,0],[4.74,.2],[4.4,.37],[4.35,.65],[4.55,.78],[4.53,1],[0,1]],stone,53)
    turn([[4.31,.99],[4.29,1.72],[4.14,2.4],[3.79,3.08],[3.28,3.69],[2.56,4.21],[1.5,4.63],[0,4.79]],white,51)
    for(const [w,h,t] of [[2.95,4.44,.26],[2.66,4.7,1.6],[3.11,6.3,.24],[3.38,6.54,.15]])masonry(x,z,w*k,w*k,y+h*k,t*k,gold,56)
    const rings=[]
    for(let i=0;i<13;i++){
      const r=1.35-i*.087,h=6.69+i*.392
      rings.push([r,h],[r-.053,h+.28])
      if(detail)rings.push([r+.042,h+.32],[r+.032,h+.39])
    }
    turn([...rings,[0,11.79]],gold,56)
    crown(x,z,y+11.69*k,k)
    if(!detail)return
    yield
    for(let j=0;j<4;j++){
      if(main&&j===2)yield
      const f=frame(x,z,j*Math.PI/2)
      for(const s of [-1,1]){
        const eye=(u,h,d,w,r,c)=>b.blob(...f(u*k,d*k),y+h*k,w*k,r*k,.053*k,c,42,8,f.a)
        eye(s*.59,5.52,1.35,.46,.217,ink)
        eye(s*.59,5.51,1.4,.385,.153,white)
        eye(s*.54,5.51,1.45,.121,.141,ink)
        b.beam(f(s*.15*k,1.38*k),f(s*1.07*k,1.38*k),y+5.8*k,y+5.94*k,.075*k,ink,42)
        b.drum(...f(s*1.5*k,1.49*k),y+6.66*k,.12*k,.55*k,gold,56,0,6)
      }
      b.blob(...f(0,1.36*k),y+6*k,.092*k,.105*k,.067*k,0xb34539,42,6)
      for(let i=0;i<8;i++){
        const nose=t=>[f(Math.sin(t)*.124*k,1.41*k),y+(5.36-t*.083)*k]
        const [a,h]=nose(i*.76),[c,H]=nose((i+1)*.76)
        b.beam(a,c,h,H,.044*k,ink,42)
      }
    }
  }
  yield* chaitya(0,0,4.46,1,true)
  yield
  for(const [x,z] of corners){yield* chaitya(x,z,1.11,.46,false);yield}
  yield
  if(!detail)return
  for(let j=0;j<4;j++){
    if(j)yield
    const f=frame(0,0,j*Math.PI/2)
    for(const s of [-1,1]){
      const x=s*2.44,q=f(x,6.9)
      box(f,x,6.9,1.87,2.04,1.11,2.76,stone,53)
      box(f,x,7.91,1.22,.17,1.93,1.79,0x9f7962,31)
      carve(b,'buddha',f(x,8.04),2.28,f.a,.68,gold,56,1)
      for(const t of [-1,1])box(f,x+.62*t,8.02,.13,.17,1.84,1.86,stone,27)
      box(f,x,6.9,2.06,2.23,3.87,.29,stone,54)
      b.lathe(...q,[[.96,4.16],[.84,4.39],[.68,4.82],[.37,5.08],[.32,5.29],[0,5.73]],stone,53,12)
      lamp(...[[x,8.71],[-8.71,x],[-x,-8.71],[8.71,-x]][j],1.11)
    }
  }
}
export const chilancho={name:'Chilancho Stupa',ne:'चिलान्चो स्तूप',at:p(0,0),radius:22,far:510,ids:[1074769015,1074769016,1074769017,1074769018,1074769019],draw:withStatues(draw),solids,floor,stops:[[...p(-2,19),'Five chaityas']]}
// Daily life in the court. See court-life.js for the fields.
courtLife(chilancho,[-3062.4,3219.75,.478],[
  ['grain',9.2,16.2,0,2],['grain',-9,16.4,0,2],['row',-1.2,11,0,4,2],['row',1.2,11,0,4,2],['pots',12.2,14.4,0],['line',-12.2,3,1.571,4.4],['shoes',5.2,14.45,0],['frame',-6.2,14.35,0],['votive',0,18.4,0],['litter',0,12.2,0,6,1.8,24],['bench',-13.10,-3.32,-1.571],['stall',5.4,18.6,3.142,'flower',2,'umbrella']
],[
  [7.6,15.3,0,'sort'],[5.2,17.3,0,'offer'],[-1.1,12.3,3.142,'offer']
])
