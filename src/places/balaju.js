import {body as waterBody} from '../water-body.js'
import {courtLife} from './court-life.js'
import {statue as carve,withStatues} from '../statues.js'
// Balaju Water Garden. The Baisdhara node is east of the mapped tank (951466517).
import {precinct} from './golden-temple.js'
const site=precinct(-734,-3144,-.166),{p,steps,block,solids,floor}=site
const cream=0xf2dfac,blue=0x447ab1,stone=0x968578,dark=0x635950,gold=0xd49e40,red=0xc4553e
const tank=[[-762.73,-3140.4],[-760.21,-3123.43],[-760.48,-3120.81],[-812.86,-3110.95],[-814.45,-3130.02],[-795.13,-3135.15]]
solids.push(tank)
steps.push([-5,5,40,18,.1,0xe0d4bc,54])
block(0,-.38,29,.84)
block(0,.64,28.8,1.32)
block(-22,10.5,6.8,8)
const trees=[]
for(let i=0;i<13;i++){
  trees.push([...p(i*2.63-17,-3.6-Math.cos(i)) ,['ashoka','camphor','bamboo'][i%3],.82+.17*Math.cos(i*7),0])
  trees.push([...p(i*2.64-19,15.7+Math.sin(i)),'shrub',.95+.15*Math.sin(i*3),0])
}
for(let i=0;i<9;i++)trees.push([-767-i*5.74,-3144+i*.97,i%3?'pine':'pipal',.92+.16*Math.sin(i),0])
function* draw(b,d){
  const {masonry,box,crown,lamp}=site.tools(b,d)
  b.body=waterBody('tank',{depth:1.6})
  b.flat(tank,.138,0x82aaa0,44,[0,1,2,0,2,3,0,3,4,0,4,5])
  tank.forEach((a,i)=>b.beam(a,tank[(i+1)%6],.36,.36,.36,stone,54))
  masonry(0,-.41,29,.8,.1,2.04,stone,53)
  masonry(0,-.53,29,.54,2.14,1.79,cream,50)
  masonry(0,-.36,29.2,.98,2.08,.18,dark,54)
  masonry(0,-.53,29.2,.77,3.82,.17,blue,50)
  masonry(0,-.53,29.3,.79,4,.12,cream,51)
  b.flat([p(-14.42,.02),p(14.42,.02),p(14.42,1.4),p(-14.42,1.4)],.2,0x93b4a2,44)
  masonry(0,1.39,28.87,.15,.1,.21,stone,54)
  for(let i=-2;i<=2;i++){
    const x=6.93*i
    box(p,x,-.24,1.37,.28,2.26,1.57,blue,50)
    box(p,x,-.14,1.56,.32,3.58,.15,0x31567d,50)
    box(p,x,-.16,.83,.26,2.34,1.05,gold,32)
    crown(x,-.53,4.09,.33)
    if(d){
      box(p,x,.02,.39,.37,3.42,.1,dark,56)
      box(p,x,.12,.28,.17,3.32,.12,cream,89)
    }
    if(d)for(const s of [-1,1]){
      box(p,x+s*1.92,-.24,1.84,.08,2.94,.1,red,50)
      b.blob(...p(x+s*1.92,-.17),3,.17,.17,.045,blue,50,8,p.a)
    }
  }
  for(let i=0;i<22;i++){
    if(d&&i%4===0)yield
    const x=(i-10.5)*1.25,k=i===10||i===11?1.23:1
    box(p,x,.07,.52*k,.23,.28,1.66,stone,53)
    carve(b,'makara',p(x,.05),1.04,p.a,k,0xb1a193,53,d?(k>1?0:1):2)
    if(!d)continue
    const lip=p(x,.05+1.055*k)
    b.drum(...lip,.2,.011,.84+.24*k,0xc0deed,56,.021,6)
    b.blob(...lip,.207,.069,.018,.078,0xc3d7d0,56,6)
  }
  // Small separate reflecting pool and the reclining figure on Shesha.
  const pool=(x,z,w,h,y,H,c,id)=>box(p,x-22,z+10.5,w,h,y,H,c,id)
  pool(0,0,6.8,8,.08,.32,stone,53)
  b.flat([p(-25.18,6.68),p(-18.82,6.68),p(-18.82,14.32),p(-25.18,14.32)],.43,0x719f99,44)
  for(const s of [-1,1]){
    pool(s*3.29,0,.22,8,.4,.23,stone,54)
    pool(0,s*3.9,6.4,.2,.4,.23,stone,54)
  }
  if(d)yield
  carve(b,'vishnu',p(-22,10.5),.4,p.a,1,0x9c9994,53,d?0:2)
  if(!d)return
  for(const s of [-1,1])for(const t of [-1,1])lamp(-22+3.21*s,10.5+t*3.81,.63)
}
export const balaju={name:'Balaju Baisdhara',ne:'बालाजु बाइसधारा',at:p(0,0),radius:86,ids:[],trees,solids,floor,draw:withStatues(draw),
  stops:[[...p(10,6),'Twenty-two spouts'],[...p(-17,11),'Vishnu pool']]}
// Daily life in the court. See court-life.js for the fields.
courtLife(balaju,[-734,-3144,-.166],[
  ['wash',-9.9,2.5,3.142],['wash',-3.4,2.6,3.142],['wash',4.4,2.5,3.142],['wash',11.2,2.6,3.142],['line',9.6,12.9,0,5.4],['line',2.6,13.1,0,4.6],['bench',-3.6,12.9,3.142],['bench',-7.4,12.9,3.142],
  ['stall',-14.6,8.2,1.571,'flower',2,'umbrella'],['lamps',-15.4,11.6,1.571,2],['litter',-17.4,9.6,0,1.4,6,26],['row',-17.9,12.6,1.571,7,2],['shoes',13.8,8.6,1.571],['plant',13.9,5,0,2,1.3],['pots',13.6,11.6,0],['chaitya',-12.6,12.7,3.142,.8,1]
],[
  [-8.9,2.4,3.142,'offer'],[-2.5,2.5,3.142,'offer'],[3.4,2.4,3.142,'offer'],[9.8,2.5,3.142,'offer'],[6.8,3.6,3.142,'talk'],[-16.9,10.2,1.571,'offer'],[8,11.8,0,'sort']
])
