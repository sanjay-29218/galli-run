// Plain public buildings on their mapped outlines: storeys, window bands, parapets, roof tanks.
import {ShapeUtils,Vector2} from 'three'
import {frame,length,mix,edges,inside,white,steel} from './site.js'
import {windows,PI,cos,sin,abs,max,round,atan2,min} from './kit.js'
// Frame at the middle of edge i: +u to the right of someone facing the wall, +v outwards.
export function facade(ring,i){
  const p=ring[i],q=ring[(i+1)%ring.length],m=mix(p,q,.5);let a=atan2(q[1]-p[1],q[0]-p[0])
  if(inside(ring,...frame(m,a)(0,.3)))a+=PI
  return [frame(m,a),a,length(p,q)]
}
export function block(b,ring,floors,{base=ring,h=3.4,c=0xefe6d2,band=0xf7f4ec,trim=0x9fb4ba,pane=0x9dbcc8,plinth=.45,foot=1.6,skip=[],gap=3.3,tanks=1},near){
  const top=plinth+floors*h
  const section=(outline,start,end)=>edges(outline,(p,q,i)=>{
    const [P,a,l]=facade(outline,i),l0=P(-l/2,0),l1=P(l/2,0)
    if(!start)b.wall(l0,l1,-foot,plinth,0xcbe2f6,53,l/2.4,1)
    b.wall(l0,l1,plinth+start*h,end===floors?top+.95:plinth+end*h,c,50,l/3.4,end-start)
    if(end===floors)b.beam(P(-l/2-.1,.1),P(l/2+.1,.1),top+1.05,top+1.05,.4,band,48)
    for(let f=start;f<end;f++){
      const y=plinth+f*h
      if(near||f===0)b.beam(l0,l1,y+h,y+h,.34,band,50)
      const n=round((l-1)/gap);if(n<1||skip.includes(i)&&f===0)continue
      windows(b,P(-l/2+.4,.05),P(l/2-.4,.05),y+1,1.45,near?n:max(1,round(n/2)),near?1.75:3.6,near,white,pane)
      // Sunshade above each row, and stains where the pipes run.
      if(near)b.beam(P(-l/2+.3,.42),P(l/2-.3,.42),y+2.66,y+2.66,.62,trim,48)
    }
    if(near&&l>7){for(const s of [-1,1])b.box(...P(s*(l/2-.35),.12),.12,.12,plinth+start*h,(end-start)*h+(end===floors?.6:0),0x8b9396,a,56,56)
      for(let k=max(start,skip.includes(i)?1:0);k<end;k++){const u=(sin(i*7+k*3)*.36)*l,y=plinth+k*h+.35;b.box(...P(u,.35),.85,.4,y,.58,0xe9e9e4,a,50,50);b.box(...P(u-.1,.56),.46,.02,y+.06,.46,0x5a6266,a,50,50)}}
  })
  if(base!==ring)section(base,0,1)
  section(ring,base===ring?0:1,floors)
  const tris=ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]).flat();b.flat(ring,top+.05,0xc9c3b4,48,tris,2.4)
  const spots=[];for(let i=0;i<ring.length&&spots.length<tanks;i++){const [P,a,l]=facade(ring,i);if(l>9&&inside(ring,...P(-l*.2,-4.4)))spots.push([P(-l*.2,-4.2),a])}
  for(const [p,a] of spots){b.box(...p,3.6,3.2,top,2.6,c,a,50,48);if(near)for(let k=0;k<2;k++){const q=frame(p,a)(-.8+k*1.6,0);b.lathe(...q,[[.62,top+2.6],[.68,top+2.9],[.66,top+3.9],[.5,top+4.1],[.22,top+4.2],[0,top+4.22]],0x25282b,50,14)}}
  return top
}
// Pillared entrance with a flat canopy and steps, in the frame of a facade.
export function porch(b,P,a,u,w,d,h,near,c=0xf7f4ec){
  const B=(x,z,W,D,y,H,k,id=50)=>b.box(...P(u+x,z),W,D,y,H,k,a,id,id)
  B(0,d/2,w,d,h,.4,c,48);for(const s of [-1,1])for(const t of near?[-1,-.33,.33,1]:[-1,1])if(abs(t)===1||w>9)B(t*(w/2-.4),d-.4,.36,.36,-.6,h+.6,c)
  B(0,.05,min(w*.6,6),.14,.25,h-1.1,0x567480,64);if(near)for(let i=-2;i<=2;i++)B(i*min(w*.6,6)/5,.14,.07,.05,.25,h-1.1,white,56)
  B(0,d/2+.1,w+.4,d+.4,-1.2,1.36,0xd9d5ca,48)
}
