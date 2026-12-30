import {rise} from '../terrain.js'
// Revet the uphill cut where the verge still climbs sharply. The wall
// sits beyond the kerb. Leave driveways, bridge abutments and junctions open.
export function retaining(b,{l,d,r,at},index){
  if(l.k<1||d<6||l.closed)return
  const pieces=Math.ceil(d/6)
  for(const sign of [-1,1])for(let i=0;i<pieces;i++){
    const t=(i+.5)*d/pieces,offset=sign*(r+(l.k>1?2.6:1.5))
    const p=at(t,offset),q=at(t,offset+sign*6)
    const h=rise(...q)-rise(...p)
    if(h<1.15||index.onRoad(...p,.55,true)||index.inside(...p,1)||index.wet(...p))continue
    const u=at(i*d/pieces,offset),v=at((i+1)*d/pieces,offset)
    if(index.onRoad(...u,.4,true)||index.onRoad(...v,.4,true))continue
    const height=Math.min(2.6,h*.76),w=sign*.36
    const a=at(i*d/pieces,offset+w),c=at((i+1)*d/pieces,offset+w)
    b.wall(u,v,-.18,height,0xb1ab94,38,d/pieces/2.2,height/2)
    b.wall(c,a,-.18,height,0x847e70,38,d/pieces/2.2,height/2)
    b.flat([u,v,c,a],height,0xb4b59e,40)
    b.wall(a,u,-.18,height,0x868675,40)
    b.wall(v,c,-.18,height,0x868675,40)
  }
}
