// The narrow range joining the two palace wings, OSM 1117943799.
// +z looks west across the small outer court, x follows the west wall south.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
const site=precinct(-197.14,188.27,1.766),{p,frame,steps,block,solids,floor}=site
const lime=0xf3eee4,blue=0x6a939a,gold=0xe2ae54,wood=0x765442,red=0xc43622,stone=0xd1c6b5
const signs=[-1,1]
steps.push([0,0,3,6.88,.128,stone,54],[-.8,5.9,16,5,.078,0xd9c9bb,54])
for(const s of signs){
  block(s*5.97,0,8.99,6.52)
  block(2.01*s,4.11,1.2,1.49)
}
block(-4.71,5.36,1.6,1.6)
function* draw(b,d){
  const {box,masonry,roof}=site.tools(b,d)
  for(const s of signs){
    masonry(5.97*s,0,8.99,6.52,.01,3.56,lime,51)
    masonry(5.97*s,0,8.99,6.59,.03,.41,stone,53)
  }
  masonry(0,0,20.94,6.52,3.56,6.41,lime,51)
  b.flat([p(-1.5,-3.26),p(1.5,-3.26),p(1.5,3.26),p(-1.5,3.26)],3.56,wood,30)
  roof(0,0,22.4,8.66,9.96,1.53,.16,0,58,0x9b8373)
  for(const y of [3.65,6.77,9.49])masonry(0,0,21,6.73,y,.17,y===3.65?stone:wood,y===3.65?51:30)
  for(const s of signs){
    box(p,s*1.77,3.51,.66,.57,.08,3.72,blue,50)
    box(p,s*1.42,3.44,.18,.42,.13,3.48,gold,32)
    masonry(s*2.01,4.11,1.2,1.49,.078,.51,stone,53)
    masonry(s*2.01,4.11,1.27,1.54,.58,.13,stone,54)
  }
  box(p,0,3.52,4.38,.62,3.54,.64,blue,50)
  box(p,0,3.63,4.73,.76,4.09,.16,gold,28)
  const q=p(-4.71,5.36)
  masonry(-4.71,5.36,1.6,1.6,.078,.28,stone,54)
  masonry(-4.71,5.36,1.15,1.15,.35,1.53,0x694e45,53)
  masonry(-4.71,5.36,1.78,1.78,1.87,.26,0xa7644e,27)
  b.lathe(...q,[[1.35,4.94],[1.33,5.14],[.7,5.38],[.15,5.54],[0,5.81]],0x87674b,56,d?36:12)
  b.lathe(...q,[[1.38,4.68],[1.31,5.08]],red,50,d?36:12)
  for(const s of signs)box(p,-4.71+1.18*s,5.36,.068,.068,.078,5.02,0x735849,56)
  if(!d){box(p,-4.71,5.36,1.14,.86,2.13,2.17,red,50,50,.54);return}
  yield
  for(const s of signs){
    const f=frame(0,0,s===1?0:Math.PI)
    for(let i=-4;i<=4;i++){
      const x=2.27*i
      for(const y of [1.12,4.28,7.37]){
        if(y===1.12&&Math.abs(i)<2||s===1&&y===4.28&&Math.abs(i)<2)continue
        box(f,x,3.31,1.22,.17,y,1.68,wood,30)
        box(f,x,3.41,1.04,.08,y+.09,1.48,y===7.37?wood:lime,29)
        for(const t of signs)box(f,x+.53*t,3.46,.068,.07,y+.09,1.5,stone,51)
      }
      b.beam(f(x,3.24),f(x,4.24),8.89,9.81,.127,wood,30)
    }
    box(f,0,3.78,20.77,.99,6.81,.13,wood,30)
    for(const y of [7.02,7.78])box(f,0,4.21,20.77,.081,y,.088,wood,30)
    for(let i=-44;i<=44;i++)box(f,i*.233,4.21,.055,.055,6.9,.9,wood,27)
    yield
  }
  for(const s of signs){
    statue(b,s===1?'singha':'singhini',p(s*2.01,4.18),.71,p.a,.79,lime,51,0)
    for(let j=0;j<6;j++)b.blob(...p(s*1.78,3.82),.46+.51*j,.12,.16,.039,gold,32,9,p.a)
    for(const z of [-2.98,0,2.98])box(p,s*1.37,z,.19,.25,.128,3.45,wood,27)
    yield
  }
  for(const s of signs){
    box(p,1.27*s,3.74,.17,.16,.13,3.37,gold,32)
    box(p,2.08*s,3.74,.14,.16,.13,3.46,wood,27)
    for(let i=0;i<6;i++)box(p,1.75*s,3.85,.36,.06,.25+.51*i,.34,0xd69d59,32)
  }
  box(p,0,3.86,4.44,.16,3.54,.42,gold,28)
  for(const i of [-1,0,1]){
    yield
    const x=i*1.43
    box(p,x,3.53,1.44,.5,4.25,1.82,blue,50)
    statue(b,i?'king':'garuda',p(x,3.8),4.25,p.a,i?.74:.82,gold,56,1,true)
    for(const s of signs){
      box(p,x+s*.67,3.8,.115,.32,4.25,1.79,wood,27)
      b.beam(p(x+s*.81,3.84),p(x,3.84),6,6.54,.167,gold,32)
    }
  }
  yield
  // Only the vermilion-coated face is visible above the folded ritual shawl.
  statue(b,'king',q,2.13,p.a,1.03,red,50,1,true)
  for(let i=0;i<32;i++){
    const pt=(j,r,y)=>{const a=j*Math.PI/16;return [p(-4.71+r*Math.cos(a),5.36+r*Math.sin(a)),y]}
    const fold=(j,t)=>pt(j,.77-.34*t+.061*(j%2)+.082*Math.sin(t*Math.PI),2.14+1.42*t+.072*Math.sin(j*Math.PI/8)*t)
    const bands=[0,.08,.104,.16,.181,.79,.82,.91,1]
    for(let k=0;k<bands.length-1;k++){
      const a=bands[k],h=bands[k+1]
      b.quad([fold(i,a),fold(i+1,a),fold(i+1,h),fold(i,h)],k%2?gold:i%2?0xa83524:0xc53b23,k%2?28:50,1,1)
    }
    b.quad([pt(i,1.39,4.64+.065*(i%2)),pt(i+1,1.39,4.64+.065*((i+1)%2)),pt(i+1,1.34,5.09),pt(i,1.34,5.09)],i%2?red:0x982b27,50)
    b.drum(...pt(i,1.39,0)[0],4.61,.046,.089,gold,56,.029,8)
  }
  // The red face of the idol sits between a diadem and strings of beads.
  b.blob(...p(-4.71,5.71),3.73,.297,.346,.17,0xca4225,50,24,p.a)
  statue(b,'mask',p(-4.71,5.79),3.11,p.a,.37,0xc94627,50,1,true)
  b.lathe(...p(-4.71,5.54),[[.35,3.99],[.39,4.05],[.27,4.11],[.29,4.18],[.09,4.32],[0,4.48]],gold,32,24)
  for(let i=0;i<21;i++){
    const t=i/20
    b.blob(...p(-4.71+.84*(t-.5),5.85+.285*Math.sin(t*Math.PI)),3.51-.59*Math.sin(t*Math.PI),.049,.058,.052,i%3?0xdf6b32:gold,56,8)
  }
  for(const s of signs){
    b.beam(p(-4.71+s*.4,5.83),p(-4.71,6.12),3.54,2.99,.098,red,50)
    for(let j=0;j<10;j++){
      const t=j/10
      b.blob(...p(-4.71+s*.46*(1-t),5.69+.49*t),3.56-.92*t,.067,.075,.058,j%3?0xd68d32:0xb73a23,50,8)
    }
  }
}
export const hanumanDhoka={name:'Hanuman Dhoka Gate',ne:'हनुमानढोका',at:p(0,0),radius:14,ids:[1117943799],solids,floor,
  // The Hanuman statue is inside the enclosed palace compound. Collect
  // the album stamp and prayer flag at the public north doors instead.
  stops:[[-192,158,'North palace doors']],draw:withStatues(draw,29000)}
