// The southern leg of pedestrian way 1101426943. The shop signs, flags and
// wire bundles belong to street dressing. Add the high gallery crossings.
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
const {p}=precinct(186.54,-986,.282)
const brick=0xe5ae92,wood=0x946c56,iron=0x5e5853,brass=0xb59261
const bridges=[[8.25,.65,6.16],[-9.12,-.1,5.84]]
const trees=[]
for(const [z,x] of bridges)for(const s of [-1,1])for(let j=-4;j<=4;j+=2)
  trees.push([...p(x+.39*j,z+.81*s),j%4?'rose':'marigold',.82+.09*Math.cos(j),5.879])
function* draw(b,d){
  for(const [z,x,w] of bridges){
    const box=(u,v,a,r,y,h,c,id)=>b.box(...p(u+x,z+v),a,r,y,h,c,p.a,id,id)
    box(0,0,w,1.74,4.74,.29,wood,30)
    for(const s of [-1,1]){
      box(0,s*.81,w,.29,4.98,.56,brick,37)
      box(0,s*.81,w,.36,5.54,.113,wood,30)
      box(0,s*.81,w,.115,6.21,.102,wood,30)
      if(!d)continue
      for(let i=-10;i<=10;i++){
        const u=w*i/21
        box(u,s*.81,i%5?.034:.078,.08,5.61,.66,iron,56)
        if(i%5===0)box(u,s*.81,.116,.135,6.29,.083,brass,56)
        if(s===1&&i%2===0)box(u,0,.16,2.16,4.58,.18,wood,27)
      }
      for(let j=-4;j<=4;j+=2)box(j*.39,s*.81,.47,.29,5.65,.235,j%3?0xbb694c:0x9b5340,37)
    }
    yield
  }
  if(!d)return
  // Cross-lane festive strings, each lamp hanging vertically off the catenary.
  for(const [v,offset,r] of [[16,.36,2.93],[12.3,.48,3.21],[6.6,.6,3.27],[3.17,.4,3.1],[-.3,.16,2.46],[-5.12,0,2.76],[-13.18,0,3.23]]){
    const at=t=>[p(offset+r*t,v+.36*t),5.39+.55*t*t]
    for(let i=-8;i<8;i++){
      const [q,y]=at(i/8),[a,h]=at((i+1)/8)
      b.beam(q,a,y,h,.021,iron,56)
      if(i%2||Math.abs(i)>5)continue
      b.drum(...q,y-.175,.023,.18,iron,56,.011,8)
      b.lathe(...q,[[.049,y-.13],[.061,y-.215],[.091,y-.24]],brass,56,24)
      b.blob(...q,y-.285,.081,.102,.081,0xffda8a,89,10)
    }
    yield
  }
}
export const mandalaStreet={name:'Mandala Street',ne:'मण्डला स्ट्रिट',at:p(0,0),radius:20,ids:[],solids:[],trees,
  stops:[[...p(0,19.42),'South entrance']],draw:withStatues(draw,15000)}
