// What ordinary houses of this city are made of. Everything a town decides for itself stands
// here, so another city can bring a file of its own (as it does with towns.js).
export const style={
  // Fired brick of many kilns and ages; the scan itself is bright and red.
  brick:[0xfff0dc,0xf4dfca,0xf0d2b4,0xffe6cc,0xe0d0c0,0xffdab4,0xe9dccd],
  cement:[0xc6bca8,0xb8b09f,0xd0c6b1,0xbfb39d],
  // Bare slabs weather to grey and black; a few are painted against the rain or tiled.
  roof:[0xbab7ae,0xa8a59d,0xc6c0b3,0x9b9a94,0xb3ada0,0xaeb1ab,0xa38c7e,0x9eaea6,0xd2cfc5,0x94908a,0xb8a89a,0xa9aaa7],
  // Clay tiles after a few monsoons.
  tiles:[0xae9a8c,0x978a80,0xb9a290,0x8a8279,0xa79b89,0x9f8a7c],
  // Corrugated sheets over the top floor: blue above all.
  sheet:[0x3270b4,0x2d66a8,0x4484c0,0xc3c8c8,0xa2463a,0x3f8068,0xa1958a,0x3a78b8,0xb3b8b8,0x8e5a48],
  tank:[0x232527,0x26282a,0x1f2123,0x2a2c2d,0x232527,0xe4e0d4,0xd9d6cb,0x35597a],
  // Shares of a hundred roofs.
  tower:82,room:38,shed:18,heater:36,panel:9,plants:46,line:34,flags:11,dish:34,frame:16,
  oldSheet:24
}
// Share of house sides left without plaster, and how much is planted, by neighbourhood:
// [x, z, radius, bare share, plants]. Elsewhere it grows with the distance from the old city.
const quarters=[
  [1100,-1700,1000,.14,1.5],[2400,1700,900,.26,1],[3500,-1500,900,.30,1],[-2500,1450,900,.42,.7],
  [1600,3500,1300,.22,1.1],[-3100,2800,900,.34,1],[-1250,-1950,900,.40,.8],[4100,2300,900,.36,.8]
]
export function quarter(x,z){
  for(const [a,b,r,raw,green] of quarters)if((x-a)**2+(z-b)**2<r*r)return [raw,green]
  return [Math.min(.44,.20+Math.hypot(x,z)*.00004),1]
}
// Openings of a storey, as shares of the bay and the storey: half width, sill, head.
// The shader cuts the same ones (houses-shader.js), so walls agree at every distance.
export const opening=(layout,column)=>layout===1?[.39,.31,.83]:layout===2?[.215,.24,.85]:
  layout===3&&(column&31)%3===1?[.15,.55,.83]:layout===3?[.33,.27,.835]:[.31,.27,.835]
