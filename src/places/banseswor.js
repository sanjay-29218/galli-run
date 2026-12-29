// The white dome over the textile sellers at Indra Chowk. Anonymous way
// 1027363308 has the position, bearing and 10 m height of the larger shrine.
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
import {statue,lean,rafter} from './lean.js'
import {life,layers,someone} from './bhaktapur-life.js'
const site=precinct(64.905,-15.75,.25),{p,frame,block,steps,floor,solids}=site
const pi=Math.PI,wood=0x926c53,red=0xbc4536,stone=0xb7aea3,lime=0xf3ede2,brick=0xe6a791
for(let i=0;i<4;i++){
  const w=7.59-.69*i
  steps.push([0,0,w,w,.485+i*.492,i===3?stone:0xc95f50,54])
}
// Approach beside the textile stand on the southern edge.
for(let i=0;i<8;i++)steps.push([1.58,4.9875-i*.297,1.84,.297,1.961*(i+1)/8,stone,54])
block(0,0,4.18,4.18)
for(const s of [-1,1]){
  for(const x of [-2.51,-.71,.71,2.51])block(x,s*2.51,.21,.21)
  for(const z of [-.71,.71])block(s*2.51,z,.21,.21)
}
// Repeat small groups of folded cotton and wool, alternating the checks and
// stripes. Keep every fold over the existing platform, clear of the lanes.
export function cloth(b,f,x,z,y,n,h){
  const colors=[0x8c334a,0xb98c64,0xe2cfb5,0xad3745,0x2d626a,0x924466,0xf1c8a0,0x393849,0xc13f29]
  const w=.216
  b.beam(f(x-n*w/2,z),f(x+n*w/2,z),y,y,.078,wood,30)
  for(const s of [-1,1]){
    const u=x+s*n*w*.48
    b.beam(f(u,z),f(u,z-.43),y,y-.33,.055,wood,30)
    b.beam(f(u,z),f(u,z),y-.72,y,.046,wood,30)
  }
  for(let i=0;i<n;i++){
    const u=x+w*(i-(n-1)/2),c=colors[(i+(x>0?2:0))%colors.length]
    const H=h+.055*Math.sin(i*2.2),a=y+.038*Math.cos(i)
    for(let k=0;k<3;k++){
      const pt=(t,v)=>[f(u+w*(t/3-.5),z+.034*Math.sin(t*4+i)+v*.156),a-v*H]
      for(const [r,R,col] of [[0,.714,c],[.714,.747,0xe4a861],[.747,.834,c],[.834,.899,i%2?0xeacaa1:0x81504d],[.899,1,c]])
        b.quad([pt(k,R),pt(k+1,R),pt(k+1,r),pt(k,r)],col,50)
      b.quad([pt(k,0),pt(k+1,0),[f(u+w*((k+1)/3-.5),z-.32),a-.05],[f(u+w*(k/3-.5),z-.32),a-.05]],c,50)
    }
  }
}
function* draw(b,d){
  const {masonry,box,roof}=site.tools(b,d)
  for(let i=0;i<4;i++){
    const w=7.59-.69*i
    masonry(0,0,w+.03,w+.03,.01+i*.492,.396,red,37)
  }
  masonry(0,0,4.18,4.18,1.96,2.84,brick,37)
  masonry(0,0,5.34,5.34,4.29,.37,wood,27)
  roof(0,0,7.92,7.92,4.68,1.25,1.89,2.09,58,0xb9a28f,14)
  masonry(0,0,3.86,3.86,5.88,1.07,lime,51)
  for(const [w,y,h] of [[4.03,5.91,.12],[4.02,6.68,.15],[4.21,6.9,.18]])masonry(0,0,w,w,y,h,lime,51)
  const turn=(a,c,id)=>b.lathe(...p(0,0),a,c,id,d?40:14)
  turn(Array.from({length:d?17:7},(_,i)=>{
    const t=i*pi/(d?32:12)
    return [1.86*Math.cos(t),7.07+1.99*Math.sin(t)]
  }),lime,51)
  turn([[.45,8.95],[.47,9.16],[.31,9.21],[.27,9.42],[.17,9.47],[.21,9.56],[0,9.92]],lime,51)
  yield
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    box(f,0,2.14,1.59,.21,1.962,2.33,wood,30)
    box(f,0,1.97,.68,.12,6.06,.51,red,27)
    if(d){
      box(f,0,1.996,.47,.077,6.13,.331,wood,29)
      for(let k=-6;k<=6;k++)box(f,k*.287,2.017,.142,.122,6.798,.127,0xd5cdc0,51)
    }
    for(const x of [-2.51,-.71,.71]){
      box(f,x,2.51,.21,.21,1.96,2.49,wood,27)
      if(!d)continue
      for(const y of [2.04,2.37,3.88,4.14])box(f,x,2.51,.292,.29,y,.146,y<2.1?stone:wood,y<2.1?53:27)
      box(f,x,2.51,.62,.34,4.22,.21,wood,27)
    }
    if(!d)continue
    for(const s of [-1,1]){
      box(f,.362*s,2.26,.67,.17,1.98,2.05,0x7b503c,27)
      box(f,.81*s,2.26,.185,.21,1.96,2.19,wood,27)
      box(f,1.54*s,2.14,.82,.16,2.52,1.38,wood,29)
      box(f,0,1.98,.87,.17,6.24+s*.26,.09,red,30)
      b.blob(...f(.14*s,2.36),2.96,.045,.061,.05,0xb7824a,56,10)
    }
    box(f,0,2.31,1.96,.25,4.08,.21,wood,27)
    statue(b,'mask',f(0,2.42),3.87,f.a,.234,0xa78057,30,2,true)
    for(let k=0;k<32;k++){
      const t=k/16-1
      const edge=(u,v)=>[f(3.96*u,3.99),4.68+.34*u**6-v]
      b.quad([edge(t,.39),edge(t+.0625,.39),edge(t+.0625,.079),edge(t,.079)],k%2?0xa65349:red,50)
      if(k%2===0)b.beam(f(t*2.64,2.62),f(t*3.99,4),4.42,4.54+.33*t**6,.11,wood,30)
    }
    yield
    // The worn front edge of the clay skirt has a faded pleated valance.
    for(let k=0;k<27;k++){
      const u=(k-13)*.286,y=4.29+.334*(u/3.96)**6
      b.quad([[f(u-.14,3.996),y],[f(u,4.007),y-.073],[f(u+.14,3.996),y],[f(u,4.016),y+.156]],k%2?0xd79776:0xab6950,50)
    }
    if(!j){
      cloth(b,f,-1.36,3.56,1.21,17,.86)
      cloth(b,f,-1.36,3.18,1.71,17,.58)
    }
    if(j%2)for(let i=0;i<2;i++)cloth(b,f,.07,3.58-i*.49,1.04+.7*i,25,.75)
    yield
  }
}
export const banseswor={name:'Banseswor Mahadev',ne:'वंशेश्वर महादेव',at:p(0,0),radius:7,ids:[1027363308],solids,floor,
  stops:[[...p(1.61,6.26),'Dome steps']],draw:withStatues(lean(draw),15000)}

// ---- Close work on the plinth: offerings, masks, weeds, mould, pigeons.
function* close(b){
  for(let j=0;j<4;j++){
    const l=life(b,frame(0,0,j*pi/2));l.altar(0,2.75,1.98,1,j+2);l.garland(0,2.45,3.7,.55,j);l.chimes(0,4,7.8,4.62,16,.34);
    for(let i=0;i<4;i++){l.tuft(-3+i*2,3.7,4.85,.9,i+j);l.wear(0,3.81-.345*i,6.8-.6*i,.05+.49*i,.35,9)}for(let i=0;i<3;i++)l.perch(-1.2+i*1.1,1.98,7.08,i+j);yield
  }
  const l=life(b,frame(0,0));l.cable(-3.6,3.9,4.5,3.6,3.9,4.5,.3,14,1)
}
layers(banseswor,[[p(0,0),5,20,close]])
banseswor.visitors=[...[-2.8,-1.7].map((u,i)=>someone(frame(0,3.82),u,0,i?'talk':'tea',{seat:.44,level:.04}))]
