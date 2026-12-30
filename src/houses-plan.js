import {tint,center} from './batch.js'
import {faces,starts} from './houses-map.js'
import {oldTown,oldShare} from './towns.js'
import {style as city,quarter} from './houses-style.js'
const paints=[0xffefd2,0xf5c9bb,0xf8f4e8,0xf7dfa4,0x9fcad9,0xb2deca,0xd4b399,0xf5dbca,0xc0c8db,0xe2c4b2,0xfff6ec,0xc3e0d4,0xf2d3a6,0xe6b7b8,0xf9f5e7,0xded6cc,0xe9ca84,0xb5d2de,0xf8e1ce,0xdba590]
// Lime, oxide, ochre and blue washes seen along the Vishnumati.
const washes=[0xffedbb,0xe59482,0x99c4d1,0xa4c6b4,0xeeb95f,0xe4aaa4,0xffdb98,0xeea277,0x8dc3d8,0xe7dacf,0xbcbcb7,0xb3c3a0]
const faded=[0xecdcb8,0xefc9b8,0xf4ead3,0xf2dc9f,0xbfd3da,0xe9bfa3,0xe7d6b5,0xc6d8c4,0xe6bdb4,0xe0ded3,0xd6c5b2,0xf1ebdf]
const accents=[0x885547,0x886151,0xf6eddb,0xf2e2ce,0x678389,0xa16f5e,0xecc587,0xf3f1eb,0x908780,0xa46c56]
const tin=[0x3a76b4,0xaf5a4e,0x91a1a0,0xd8d3cb,0x3f7f9c,0x9aa7ab,0x2f68a8]
export {oldTown}
export function mix(x){
  x=Math.imul(x^x>>>16,0x7feb352d)
  x=Math.imul(x^x>>>15,0x846ca68b)
  return (x^x>>>16)>>>0
}

// All three distances use the same OSM walls, storeys, roof and street face.
// Map byte: blocked 1, close road 2, road kind 4/8, setback 16, principal 32,
// New Road / Durbar Marg 64.
export function plan(b,pts){
  const [,,dm,,source,id,number]=b,[x,z]=center(pts)
  const seed=mix(id+37),start=starts[number],type=faces[start]&127
  let area=0,L=0,angle=0,street=0
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1]
    area+=p[0]*q[1]-p[1]*q[0]
    const d=dx*dx+dz*dz
    if(d>L){L=d;angle=Math.atan2(dz,dx)}
    if(faces[start+i+1]&32)street=faces[start+i+1]
  }
  const s=area>0?1:-1
  area=Math.abs(area)*.5
  const core=oldTown(x,z),major=!!(street&8),retail=!!(street&64)
  const old=core&&!type&&seed%10<(retail?1:major?2:oldShare(x,z))
  const tone=b[7]??(seed>>>8)%12
  const avenue=!core&&major&&area>70&&(!type||type===4)&&area<1250
  const shopBlock=avenue&&(type===4||seed%5!==1)
  let h=Math.max(2.4,dm*.1)
  if(!source){
    if(area<13||type===7)h=2.65
    else if(type===1)h=4.8
    else if(type===6)h=Math.min(7,h)
    else if(type===5&&area>350)h+=1.4
    else if(shopBlock)h=/*city*/globalThis.POKHARA?(retail?10.1:6.7)+((seed>>>11)%3)*3.04:/*end*/12.6+((seed>>>11)%4)*3.04+(tone-5)*.11
    else h=Math.max(2.8,h+[-1.9,0,2.6,-.6,1.4,-.3,.55][seed%7])
  }
  // OSM uses "yes" for most houses. Long, low sheds and wide
  // thoroughfare showrooms can still be recognised from their surroundings.
  const kind=type|| (old?0:h<4.6&&area<45&&!street?7:
    h<8&&area>310&&L>area*1.7&&!major?6:
    shopBlock?4:h>=21&&area>175?5:retail&&area>33&&seed%5<3?4:major&&area>68&&seed%7<3?4:0)
  const shed=kind===6||kind===7
  const ground=h<4.95?h:Math.min(core?3.28:3.08+tone%5*.095,h*.5)
  const floors=Math.max(0,Math.round((h-ground)/3.06))
  const rana=core&&!old&&!kind&&area>57&&seed%5===0
  // One choice per footprint, independent of which tiles have loaded.
  // Rail gallery, solid gallery, bay, sunshades, loggia and unfinished frame.
  const family=core||shed||kind===1||!floors?-1:kind===2?6:kind===3||kind===4?7:
    kind===5?4:area<40?seed%2:major?seed%5:((seed>>>12)+tone)%6
  // The colour assignment starts afresh at a tile boundary. Interleave
  // the parapet heights on the four tiles that can meet at a corner.
  const row=(Math.floor(pts[0][0]/64)&1)+2*(Math.floor(pts[0][1]/64)&1)
  const palette=family<0?paints:seed%4===0?washes:faded
  const paint=old?0xf3dcd0:rana?0xf8f5ef:kind===3?0xf4f4f1:family===5?0xcac7c0:palette[family<0?(seed>>>8)%palette.length:tone]
  const trim=old?0xbca292:rana?0xe9e5db:family>=0&&seed%3?0xfff2d9:accents[(seed>>>16)%accents.length]
  const roof=shed?57:old?58:48
  // How the sides are finished: 0 bare brick, 1 grey cement render, 2 painted like the front.
  const [bare,green]=quarter(x,z),luck=(mix(seed+911)>>>4)%1000/1000
  const flank=luck<bare?0:luck<bare+(1-bare)*.27?1:2
  // Which openings the storeys have (houses-style.js); one mould for all windows of a house.
  const layout=family<0||old||rana?0:(seed>>>13)%7%4
  return {x,z,start,tone,avenue:shopBlock&&floors>=3,family,h,floors,ground,kind,old,rana,angle,paint,trim,area,s,seed,roof,
    cap:shed||kind===1?0:old?.24:family<0?.52+seed%4*.094:.42+(seed>>>9)%8*.076+row*.019,
    flank,layout,green,sheet:old&&seed%100<city.oldSheet,
    roofColor:shed?tin[seed%tin.length]:old?seed%100<city.oldSheet?city.sheet[(seed>>>9)%city.sheet.length]:city.tiles[(seed>>>9)%city.tiles.length]:
      tint(city.roof[(seed>>>15)%city.roof.length],.86+tone*.018),
    wall:66+(((seed>>>5)+(family<0?0:tone))&3),
    style:old?85+((seed>>>6)&1):rana?67:66+(((seed>>>5)+(family<0?0:tone))&3)}
}

