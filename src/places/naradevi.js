// Nardevi Ajima, way 1030661606. +z looks out onto Gangalal Marg.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
const site=precinct(-173.38,-190.12,-1.297),{p,frame,steps,block,solids,floor}=site
const bronze=0xa37649,gilt=0xe1ae56,dark=0x786248,wood=0xad866e,stone=0xbdb4a5
steps.push([0,0,10.9,11.2,.23,stone,54],[0,0,10.33,10.53,.46,stone,54])
block(0,0,8.39,8.39)
for(const s of [-1,1])block(s*1.69,4.91,1.05,1.3)
function* draw(b,d){
  const {masonry,box,roof}=site.tools(b,d)
  const tiers=[[8.35,11.82,.46,3.97,1.83,2.29],[4.68,8.83,5.62,7.89,1.4,1.23],[2.53,5.3,9.13,10.9,1.19,.1]]
  for(const [w,W,base,y,rise,neck] of tiers){
    masonry(0,0,w,w,base,y-base+.25,base<1?dark:0xe6ac89,base<1?30:37)
    masonry(0,0,w+.35,w+.35,base+.04,.18,bronze,28)
    masonry(0,0,w+.52,w+.52,y-.4,.25,wood,27)
    roof(0,0,W,W,y,rise,neck,w/2,56,base<1?0xaf9a86:0x998775,12)
    yield
    if(!d)continue
    for(let j=0;j<4;j++){
      const f=frame(0,0,j*Math.PI/2),z=w/2
      const n=base<1?5:3
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*w/n
        b.wall(f(x-w/n*.48,z+.103),f(x+w/n*.48,z+.103),base+.28,y-.5,i===2&&base<1?wood:dark,29,2,base<1?4:2)
        for(const t of [-1,1])box(f,x+t*w/n*.466,z+.161,.115,.189,base+.18,y-base-.44,bronze,27)
        if(base<1){
          box(f,x,z+.17,w/n,.19,base+1.5,.16,bronze,27)
          const rim=t=>[f(x+.79*Math.cos(t*Math.PI/12),z+.204),3.01+.44*Math.sin(t*Math.PI/12)]
          for(let k=0;k<12;k++){
            const [a,h]=rim(k),[q,H]=rim(k+1)
            b.beam(a,q,h,H,.112,bronze,32)
          }
        }
      }
      for(let i=-8;i<=8;i++){
        const t=i/8
        b.beam(f(t*z,z),f(t*W/2,W/2),y-.21,y-.125+.39*t**6,.096,wood,30)
        if(base>1&&i%2===0)b.blob(...f(t*W/2,W/2),y-.33+.39*t**6,.044,.057,.044,0xfbe3aa,89,7)
      }
      yield
    }
  }
  b.lathe(...p(0,0),[[.34,12.03],[.35,12.25],[.18,12.41],[.25,12.66],[.11,12.85],[.165,13.03],[0,13.64]],gilt,56,d?24:8)
  const chain=[[0,13.06],[2.8,11.02],[4.55,8.05],[6.04,4.11],[6.1,3.38]]
  for(let i=1;i<chain.length;i++){
    const [z,h]=chain[i-1],[Z,H]=chain[i]
    b.quad([[p(-.13,Z),H],[p(.13,Z),H],[p(.13,z),h],[p(-.13,z),h]],gilt,32,1,8)
    if(d)for(const s of [-1,1])b.beam(p(s*.18,z),p(s*.18,Z),h,H,.049,bronze,56)
  }
  if(!d)return
  box(p,0,4.41,2.13,.17,.47,2.52,0x674639,30)
  for(const s of [-1,1]){
    box(p,s*.49,4.55,.92,.13,.47,2.52,bronze,29)
    box(p,s*1.04,4.56,.24,.39,.46,2.53,gilt,32)
    box(p,s*1.69,4.91,1.05,1.3,.09,.64,stone,53)
    box(p,s*1.69,4.91,1.12,1.38,.7,.14,stone,54)
    statue(b,s>0?'singha':'singhini',p(s*1.69,4.97),.84,p.a,.73,0xece2cf,51,0)
    const q=p(s*2.94,4.93)
    b.lathe(...q,[[.22,.46],[.19,.6],[.066,.68],[.065,1.28],[.21,1.34],[.28,1.43],[0,1.44]],bronze,56,24)
    b.drum(...q,1.44,.057,.14,0xffce72,89,0,7)
    yield
  }
  box(p,0,4.61,2.66,.47,2.91,.22,gilt,28)
  statue(b,'mask',p(0,4.8),2.72,p.a,.465,gilt,56,1,true)
}
export const naradevi={name:'Naradevi Temple',ne:'नारदेवी अजिमा मन्दिर',at:p(0,0),radius:10,ids:[1030661606],solids,floor,
  stops:[[...p(-3.16,7.16),'Shweta Kali']],draw:withStatues(draw,34000)}
