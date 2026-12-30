// What ordinary houses of Pokhara are made of, where they keep the shared builder: a young town of
// painted concrete, washed clean by the wettest sky of Nepal. Less bare brick than Kathmandu,
// paler slabs, more plants on the roofs, blue and green sheets.
import * as base from '../houses-style.js'
export const {opening}=base
export const style={...base.style,
  brick:[0xffe4cc,0xf0cfb4,0xf6dcc6,0xe8d2c0,0xffdcbc],
  cement:[0xd0c8b8,0xc4bdad,0xdad2c2,0xc9c2b2],
  roof:[0xc9c5bb,0xb7b3a9,0xd4cec1,0xaeaba2,0xc0bcb1,0xbcc0ba,0xb98e78,0xa9b8ad,0xdcd8cd,0xa4a197,0xc9b8a6,0xb9b8b4],
  sheet:[0x3a78b4,0x3f8068,0x4f8f74,0x4484c0,0xb8562f,0xc3c8c8,0x9c4a3c,0x5f94b6,0x3f8068,0xb3b8b8],
  tower:74,room:34,shed:14,heater:48,panel:14,plants:68,line:40,flags:5,dish:30,frame:10,oldSheet:18}
// Lakeside and the market are plastered and green, the edges still show raw walls.
const quarters=[[-950,-150,1300,.05,1.7],[1800,-900,1000,.10,1.1],[2500,700,1200,.18,1.2],[1650,-2700,700,.16,1.1],[-2500,-5200,1800,.24,1.3]]
export function quarter(x,z){
  for(const [a,b,r,raw,green] of quarters)if((x-a)**2+(z-b)**2<r*r)return [raw,green]
  return [.17,1.35]
}
