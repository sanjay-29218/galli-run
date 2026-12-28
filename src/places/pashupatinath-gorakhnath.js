// OSM 112664329 sits inside the loop of footway 80913709. The route
// back to the bridge follows ways 80913706 and 32911668 across the hill.
import {bell,linga} from './pashupatinath-craft.js'
const a=.428,c=Math.cos(a),s=Math.sin(a)
const at=(u,v)=>[4188.14+c*u-s*v,-501.94+s*u+c*v]
const rect=(x,z,w,d)=>[at(x-w,z-d),at(x+w,z-d),at(x+w,z+d),at(x-w,z+d)]
const pillars=[[4.6,-2],[4.6,0],[4.6,2],[-.6,5.1]]
export const gorakhSolids=[rect(0,0,2.01,2.76),...pillars.map(([u,v])=>rect(u,v,.61,.61))]
export function* gorakhnath(b,detail){
  const stone=0xb1a69a,red=0xbb4934,brass=0xd6a74e,cream=0xf3e9d4
  b.flat(rect(3,.4,6.3,9.3),.084,0xd9ccb6,36,undefined,2)
  const layer=(w,d,y,h,color,id,k=1)=>b.box(...at(0,0),w,d,y,h,color,a,id,id,k)
  layer(4.02,5.52,0,.63,red,37)
  layer(4,5.23,.63,3.47,red,50)
  layer(4.44,5.68,4.1,.31,0xd39264,28)
  layer(4.62,5.82,4.41,.45,cream,51,.81)
  b.lathe(...at(0,0),[[1.94,4.85],[1.94,5.54],[1.71,7.47],[1.16,9.73],[.73,10.7],[.51,10.9],[0,11]],cream,51,detail?32:10)
  b.lathe(...at(0,0),[[.64,10.63],[.82,10.84],[.84,11],[.47,11.17],[.55,11.46],[.24,11.81],[0,12.78]],brass,56,detail?24:8)
  if(!detail)return
  yield
  for(let i=0;i<4;i++){
    const angle=i*Math.PI/2
    const f=(u,v)=>at(u*Math.cos(angle)-v*Math.sin(angle),u*Math.sin(angle)+v*Math.cos(angle))
    const d=i%2?2:2.62
    b.wall(f(-1.07,d+.02),f(1.07,d+.02),.64,3.58,cream,31)
    b.wall(f(-1.3,d+.03),f(1.3,d+.03),3.54,3.89,cream,28,3)
    for(const sign of [-1,1]){
      b.box(...f(sign*1.46,d+.03),.28,.28,.61,3.4,0xb68362,a,27)
      b.box(...f(sign*1.46,d+.03),.46,.46,.6,.36,cream,a,53)
      b.beam(f(0,d+.13),f(sign*1.2,d+.13),4.92,4.1,.22,cream,51)
    }
    bell(b,f(0,d+.22),2.99,.3)
    b.box(...f(0,d+.22),.038,.038,3.47,.44,brass,a,56)
  }
  for(let j=0;j<16;j++){
    const f=r=>at(r*Math.cos(.392699*j),r*Math.sin(.392699*j))
    for(const [r,h,l,t] of [[1.94,5,1.71,7.47],[1.71,7.47,1.16,9.73],[1.16,9.73,.73,10.7]])
      b.beam(f(r),f(l),h,t,.097,0xcebfab,51)
  }
  yield
  for(const [x,z] of pillars){
    b.box(...at(x,z),1.22,1.22,.08,.21,stone,a,53,54)
    linga(b,at(x,z),.29,1.13)
  }
}
