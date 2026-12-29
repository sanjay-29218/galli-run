// The Pratap Malla figure at Rani Pokhari is a different monument. Place
// this one in the gap west of Jagannath, sighted against the two pagodas.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
const site=precinct(-192.33,150.06,.192),{p,frame,steps,block,solids,floor}=site
const stone=0xdac6ac,gilt=0xbb8e52,black=0x785d43
steps.push([0,0,3.64,3.64,.19,stone,54],[0,0,3.03,3.03,.38,stone,54])
block(0,0,1.8,1.8)
function* draw(b,d){
  const {masonry,box}=site.tools(b,d),q=p(0,0)
  masonry(0,0,1.8,1.8,.38,.84,0xd1ad8d,37)
  masonry(0,0,1.96,1.96,1.2,.21,stone,54)
  box(p,0,0,1.19,1.19,1.41,6.9,stone,53,53,.9)
  for(let i=0;i<4;i++){
    const y=8.31+i*.63
    box(p,0,0,1.13,1.13,y,.63,stone,53)
    box(p,0,0,1.26,1.26,y,.11,0xc3ac91,53)
    if(d)for(let j=0;j<4;j++){
      const f=frame(0,0,j*Math.PI/2)
      for(let l=-2;l<=2;l++)b.blob(...f(.216*l,.561),y+.39,.098,.222,.067,stone,53,6,f.a)
    }
  }
  b.lathe(...q,[[.73,10.82],[.86,10.99],[.79,11.16],[.94,11.32],[1.09,11.41],[1.18,11.74],[1.2,12.08],[1.24,12.2],[0,12.2]],black,53,d?32:12)
  if(!d){b.drum(...q,12.2,.49,1.64,gilt,56,.21,8);return}
  yield
  for(let i=0;i<22;i++){
    const f=frame(0,0,i*Math.PI/11)
    b.blob(...f(0,1.075),11.82,.149,.44,.157,0xa48c6d,53,10,f.a)
  }
  statue(b,'king',q,12.19,p.a,.76,gilt,56,1,true)
  yield
  for(const s of [-1,1]){
    statue(b,'king',p(.761*s,.05),12.19,p.a,.404,black,56,2,true)
    statue(b,'king',p(.45*s,-.69),12.19,p.a,.367,black,56,2,true)
    yield
  }
  // The cobra hood arches forward over the royal group.
  const hood=[[0,-.47,12.2,.12],[0,-.53,13.28,.117],[0,-.4,13.91,.25],[0,-.18,14.17,.39],[0,.13,14.25,.31],[0,.33,14.2,.18]]
  for(let i=0;i<hood.length-1;i++){
    const [,z,h,r]=hood[i],[,Z,H,R]=hood[i+1]
    b.quad([[p(-r,z),h],[p(r,z),h],[p(R,Z),H],[p(-R,Z),H]],gilt,32)
    b.beam(p(0,z),p(0,Z),h,H,.08,black,56)
  }
}
export const pratapMalla={name:'Pratap Malla Column',ne:'प्रताप मल्लको स्तम्भ',at:p(0,0),radius:4,solids,floor,ids:[],
  stops:[[...p(-3.84,1.24),'Royal column']],draw:withStatues(draw,17000)}
