// The shared mesh follows the hill with every vertex, which suits roads and nearly flat towns. On
// a slope a house must stand plumb: `level` keeps what `draw` emits on one flat height, and what
// begins below the floor (steps, garden walls, verandas) running down to the ground.
import {rise,terrainOn} from '../terrain.js'
import {Batch} from '../batch.js'
export function level(b,seat,draw){
  const vert=b.vert,blocker=b.blocker
  b.vert=function(p,h,...r){return Batch.prototype.vert.call(this,p,h<0?Math.min(h,h+seat-rise(p[0],p[1])):h+seat-rise(p[0],p[1]),...r)}
  b.blocker=function(p,q,y,top){this.walls.push(p[0],p[1],q[0],q[1],y+seat+.05,top+seat-.05)}
  try{return draw()}finally{
    if(Object.hasOwn(b,'vert'))delete b.vert
    delete b.blocker
    if(vert!==Batch.prototype.vert)b.vert=vert
    if(blocker!==Batch.prototype.blocker)b.blocker=blocker
  }
}
// The height a footprint stands on, or null where the ground is flat enough to follow.
export function seatOf(pts,front,limit=.4){
  if(!terrainOn)return null
  let lo=1e9,hi=-1e9
  for(const [x,z] of pts){const h=rise(x,z);if(h<lo)lo=h;if(h>hi)hi=h}
  if(hi-lo<limit)return null
  const door=front?rise((front[0][0]+front[1][0])/2,(front[0][1]+front[1][1])/2):hi
  return Math.max(door,hi-1.5)
}
export function plinth(b,pts,seat,mask,lod){
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],P=seat-rise(...p),Q=seat-rise(...q),L=Math.hypot(q[0]-p[0],q[1]-p[1])
    if(L<.05||P<.25&&Q<.25)continue
    b.quad([[p,-.3],[q,-.3],[q,Math.max(-.2,Q)],[p,Math.max(-.2,P)]],0xd3cabb,53+mask,L/2,(Math.max(P,Q)+.3)/2)
  }
}
