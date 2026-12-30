// The ground between the houses of Pokhara: the shared fields, then what stands by the road
// (wayside.js) and what grows in the gaps (plants.js), emitted after the solid part of each tile.
import * as base from '../land.js'
import {clear} from '../streets-edge.js'
import {inYard} from '../compounds.js'
import {reserved} from '../land-reserve.js'
import {hash} from '../streets-mesh.js'
import {district,slope} from './districts.js'
import {wayside} from './wayside.js'
import {banana,papaya,poinsettia,tuft} from './plants.js'
import {tint} from '../batch.js'
export function farmland(data,index,small){
  // Between the shops of the market streets the ground is trodden and paved, not sown.
  index.trodden=(x,z)=>district(x,z)==='market'
  const inner=base.farmland(data,index,small)
  const enclosed=(i,j)=>inner.enclosed(i,j)||index.lanesIn(i,j).length>0
  function* dress(batch,i,j,lod){
    const near=!!lod&&!small
    yield* wayside(batch,i,j,index,data,near)
    yield
    yield* inner.dress(batch,i,j,lod)
    if(!lod){batch.plants=null;return}
    const list=batch.plants??[];batch.plants=null
    for(let k=0;k<list.length;k++){
      if(small&&k%3)continue
      list[k]()
      yield
    }
    // Banana groves, papaya and kitchen plots wherever a house has open ground beside it.
    const step=small?16:9,m=Math.ceil(64/step)
    let shown=0
    for(let u=0;u<m;u++)for(let v=0;v<m;v++){
      const id=(i*m+u)*7919+(j*m+v)*104729,r=hash(id),x=(i+(u+.1+.8*hash(id+1))/m)*64,z=(j+(v+.1+.8*hash(id+2))/m)*64
      if(r>.6||shown>26)continue
      const l=index.nearest(x,z)
      if(!l||l.d>30||index.wet(x,z)||index.raised(x,z)!=null||reserved(x-2,z-2,x+2,z+2)||inYard(x,z,1)||!clear(index,[x,z],1.25)||index.onRoad(x,z,1,true))continue
      // Someone lives within fifteen metres.
      let home=false
      for(let k=0;k<6&&!home;k++)home=index.inside(x+11*Math.cos(k*1.047),z+11*Math.sin(k*1.047),2.5)
      if(!home)continue
      const zone=district(x,z),s=Math.floor(hash(id+3)*1e6),warm=zone==='lake'||zone==='field'||zone==='village'
      if(zone==='market')continue
      shown++
      const kerb=l.d<l.lane.w/2+3.6 // tall soft plants stay off the kerb
      if(kerb&&r<.27)continue
      if(r<(warm?.2:.12)){banana(batch,x,z,.85+.4*hash(id+4),s);if(s%2)banana(batch,x+1.3,z+.7,.7,s+7)}
      else if(r<.27)papaya(batch,x,z,.8+.4*hash(id+4),s)
      else if(r<.35)poinsettia(batch,x,z,1+.5*hash(id+4),s)
      else if(r<.48&&clear(index,[x,z],3))plot(batch,x,z,s,slope(x,z)[0])
      else for(let k=0;k<3;k++)tuft(batch,x+k*.7-.6,z+(k&1)*.6,.5+.4*hash(id+k),s+k,[0x7da34e,0x93ab4b,0x6b9446][k])
      yield
    }
  }
  return {...inner,enclosed,dress}
}
// Raised rows of cabbage, mustard and beans.
function plot(b,x,z,s,steep){
  const a=s%7*.45,c=Math.cos(a),q=Math.sin(a),at=(u,v)=>[x+u*c-v*q,z+u*q+v*c]
  for(let r=-1;r<=1;r++){
    const v=r*1.05
    b.quad([[at(-2.2,v-.42),-.02],[at(2.2,v-.42),-.02],[at(2.2,v),.13],[at(-2.2,v),.13]],0xa08064,46,2,.3)
    b.quad([[at(-2.2,v),.13],[at(2.2,v),.13],[at(2.2,v+.42),-.02],[at(-2.2,v+.42),-.02]],0x927457,46,2,.3)
    const kind=(s+r+3)%3
    for(let i=0;i<7;i++){const [X,Z]=at(-1.95+i*.65,v);tuft(b,X,Z,kind===2?.62:.36,s+i*3+r,kind===1?0xb9b83c:kind?0x5f9150:0x86b05a)}
    if(kind===2)for(let i=0;i<4;i++){const p=at(-1.8+i*1.2,v-.2),t=at(-1.8+i*1.2,v);b.beam(p,t,0,1.5,.03,0x9a7b52);b.beam(at(-1.8+i*1.2,v+.2),t,0,1.5,.03,0x9a7b52)}
  }
}
