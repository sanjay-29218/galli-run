// All water of the game: rivers, ponds, lakes, basins.
//
// A body is described by {kind, depth, colour, flow, level}:
//   kind    one of KINDS. It sets waves, foam, scum, clouding and how the shore falls off.
//   depth   metres in the middle (up to 15.9; deeper looks the same)
//   colour  what the water itself looks like from above, 0xrrggbb
//   flow    [x, z] metres a second. Leave it out for mapped rivers: they find
//           their own current (src/water-shore.js).
//   level   metres above the sea of the map, for `surface` only.
// On map tiles and in places, set `batch.body` before drawing with texture id 44: that part of
// the batch becomes water of this body. A body that is on no tile, such as a lake of kilometres,
// is made with `galliWater.surface(ring, body)` (src/water.js): one flat mesh at one level that never gives way to the far
// land. `ring` is [x,z,x,z,...] in metres. `stir(x, z, {...})`, called while drawing, makes ripples.
export const KINDS=['river','pond','lake','glacier','tank','pool','wake']
export const BODIES={
  river:{kind:'river',depth:.7,colour:0x67614c,flow:[0,0]},
  pond:{kind:'pond',depth:1.8,colour:0x3b4830,flow:[0,0]},
  lake:{kind:'lake',depth:14,colour:0x1d3b3a,flow:[0,0]},
  glacier:{kind:'glacier',depth:1.4,colour:0x9aa6a2,flow:[0,0]},
  tank:{kind:'tank',depth:2.2,colour:0x3d4a33,flow:[0,0]},
  pool:{kind:'pool',depth:.6,colour:0x35504f,flow:[0,0]},
  wake:{kind:'wake',depth:.4,colour:0x67614c,flow:[0,0]}
}
export const body=(kind,more)=>({...BODIES[kind],...more})
const codes=new WeakMap()
export function code(b){
  let c=codes.get(b)
  if(!c){
    const speed=Math.min(63,Math.round(Math.hypot(...b.flow)*16)),turn=Math.atan2(b.flow[1],b.flow[0])
    codes.set(b,c=[KINDS.indexOf(b.kind)+Math.min(.99,b.depth/16),speed+(speed?(turn+3.5)/7:0),(b.colour>>16)/255,((b.colour>>8)&255)/255,(b.colour&255)/255])
  }
  return c
}
// One corner of water in a batch's stream of its own (src/batch.js). A wake brings its own u, v.
export function wetVertex(out,p,height,b=BODIES.pool,u,v){
  const c=code(b)
  out.push(p[0],height,p[1],c[2],c[3],c[4],44,b.kind==='wake'?6+u*.8:c[0],b.kind==='wake'?v:c[1],0)
}
