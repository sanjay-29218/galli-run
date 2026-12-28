import {tint,center} from './batch.js'
import {faces,starts} from './houses-map.js'
import {oldTown,oldShare} from './towns.js'
const paints=[0xffefd2,0xf5c9bb,0xf8f4e8,0xf7dfa4,0x9fcad9,0xb2deca,0xdf925e,0xf5dbca,0xc0c8db,0xf5bc9c,0xfff6ec,0xc3e0d4,0xf2d3a6,0xe6b7b8,0xf9f5e7,0xded6cc,0xe9ca84,0xb5d2de,0xf8e1ce,0xdba590]
const accents=[0x994d37,0x886151,0xf6eddb,0xf2e2ce,0x678389,0xc77354,0xecc587,0xf3f1eb,0x908780,0xa46c56]
const tin=[0x7197a2,0xaf6860,0x91a1a0,0xd8d3cb,0x54858c,0x758697]
const traditional=[0,4,8,4,0]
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
  let h=Math.max(2.4,dm*.1)
  if(!source){
    if(area<13||type===7)h=2.65
    else if(type===1)h=4.8
    else if(type===6)h=Math.min(7,h)
    else if(type===5&&area>350)h+=1.4
    else h=Math.max(2.8,h+[-1.9,0,2.6,-.6,1.4,-.3,.55][seed%7])
  }
  // OSM uses "yes" for most houses. Long, low sheds and wide
  // thoroughfare showrooms can still be recognised from their surroundings.
  const kind=type|| (old?0:h<4.6&&area<45&&!street?7:
    h<8&&area>310&&L>area*1.7&&!major?6:
    h>=21&&area>175?5:retail&&area>33&&seed%5<3?4:major&&area>68&&seed%7<3?4:0)
  const shed=kind===6||kind===7
  const ground=h<4.95?h:Math.min(3.28,h*.5)
  const floors=Math.max(0,Math.round((h-ground)/3.06))
  const paint=old?0xffecdc:kind===3?0xf4f4f1:paints[(seed>>>8)%paints.length]
  const trim=old?0xc8a793:accents[(seed>>>16)%accents.length]
  const roof=shed?57:old?58:48
  return {x,z,start,h,floors,ground,kind,old,angle,paint,trim,area,s,seed,roof,
    cap:shed||kind===1?0:old?.24:.52+seed%4*.094,
    roofColor:shed?tin[seed%tin.length]:old?0xe1b69e:tint(0xeee6da,.81+(seed%12)*.016),
    style:old?traditional[(seed>>>6)%5]:66+((seed>>>5)&3)}
}

