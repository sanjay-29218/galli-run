// Planted island 194581975 inside the ring of way 171020947.
// Its geometric centre is about 5 m east of the Jawalakhel POI.
import {statue,withStatues} from '../statues.js'
const X=452.94,Z=3669.43,pi=Math.PI,stone=0xcabfae,green=0x35574c,gold=0xcba55b,cream=0xe6ddbf
const point=(r,a)=>[X+r*Math.cos(a),Z+r*Math.sin(a)]
const circle=(r,n)=>Array.from({length:n},(_,i)=>point(r,i*2*pi/n))
const trees=[],solids=[circle(7.19,48)],fence=[]
for(let i=0;i<60;i++){
  const a=i*pi/30
  if(i%30===0||i%30===29)continue
  const b=a+pi/30
  fence.push(a)
  solids.push([point(16.52,a),point(16.52,b),point(16.74,b),point(16.74,a)])
  if(i%5===2)trees.push([...point(13.4,a+.05),i%10===2?'palm':'shrub',.86+.15*Math.sin(i*9),.2])
  trees.push([...point(9.2+.28*Math.sin(i),a),i%3?'marigold':'rose',1.12+.1*Math.sin(i*6),.2])
  if(i%3)trees.push([...point(15.55,a),'shrub',.88+.11*Math.cos(i),.2])
}
function* draw(b,near){
  const n=near?120:40
  for(let i=0;i<n;i++){
    const a=i*2*pi/n,c=(i+1)*2*pi/n
    for(const [r,R,y,col,id] of [[7.1,8.51,.206,cream,54],[8.51,16.35,.2,0xf2edcf,45],[16.35,17.15,.2,i%2?cream:0x46484a,51]]){
      b.flat([point(r,a),point(R,a),point(R,c),point(r,c)],y,col,id,undefined,2.5)
    }
    b.wall(point(17.15,a),point(17.15,c),.02,.2,i%2?cream:0x46484a,51)
    if(near&&i%40===39)yield
  }
  // Swept buttresses separated by four shallow reflecting pools.
  b.drum(X,Z,.02,7.21,.47,stone,53,7.21,near?72:32)
  b.lathe(X,Z,[[7.22,.43],[7.25,.58],[6.88,.58],[6.88,.45]],cream,54,near?80:32)
  b.flat(circle(6.89,64),.513,0xc2d3cf,44,Array.from({length:62},(_,i)=>[0,i+1,i+2]).flat(),1)
  const profile=[[6.8,.52],[5.61,.73],[4.53,1.16],[3.61,1.76],[2.88,2.58],[2.26,3.52],[1.72,4.56],[1.25,5.79],[1.07,6.47]]
  for(let j=0;j<4;j++){
    const t=j*pi/2+.53
    const edge=(i,s)=>{
      const [r,y]=profile[i],w=.41+.4*i/8
      return [point(Math.hypot(w,r),t+s*Math.atan2(w,r)),y]
    }
    for(let i=1;i<profile.length;i++){
      const l=edge(i-1,-1),r=edge(i-1,1),L=edge(i,-1),R=edge(i,1)
      b.quad([l,r,R,L],cream,54)
      for(const s of [-1,1]){
        const a=edge(i-1,s),c=edge(i,s),core=(q,h)=>[point(.65,t+q*.79),h]
        b.quad([a,c,core(s,c[1]),core(s,a[1])],stone,53)
        if(near)b.beam(a[0],c[0],a[1]+.051,c[1]+.051,.074,cream,54)
      }
    }
    if(near)for(let i=0;i<4;i++){
      const a=t+.32+.32*i
      b.drum(...point(6.12,a),.51,.08,.22,green,56,.05,10)
      b.drum(...point(6.12,a),.73,.061,.058,cream,89,.061,10)
    }
  }
  b.drum(X,Z,.46,.79,6.11,stone,53,.91,near?32:12)
  b.lathe(X,Z,[[1.18,6.38],[1.29,6.54],[1.29,6.75],[1.04,6.8],[0,6.8]],0xb35b48,50,near?48:16)
  b.drum(X,Z,6.8,.95,.14,gold,56,.95,near?32:12)
  yield
  // A generic bronze with the game's own king carving.
  statue(b,'king',[X,Z],6.94,2.84,1.23,0x57746a,49,near?0:2,true)
  if(!near)return
  yield
  for(const a of fence){
    const c=a+pi/30
    for(const y of [.33,.97,1.19])b.beam(point(16.64,a),point(16.64,c),y,y,.052,y>1?gold:green,56)
    for(let j=0;j<8;j++){
      const t=a+(c-a)*j/8,l=j?.034:.086
      b.box(...point(16.64,t),l,l,.2,j?.94:1.08,green,t,56,56)
      if(!j)b.drum(...point(16.64,t),1.28,.068,.115,gold,56,.01,8)
    }
    if(Math.round(a*30/pi)%10===9)yield
  }
}
export const jawalakhel={name:'Jawalakhel Chowk',ne:'जावलाखेल चोक',at:[X,Z],radius:20,ids:[],solids,trees,
  floor(x,z){const r=Math.hypot(x-X,z-Z);return r>17.15||r<7.19?null:r<8.51?.206:.2},
  stops:[[X+12.47,Z,'Garden path']],draw:withStatues(draw,18000)}
