// What an ordinary Pokhara house looks like: height, roof, paint and front by district.
// Footprint, door side and seed stay those of src/houses-plan.js, so signs and yards agree.
import * as base from '../houses-plan.js'
import {district} from './districts.js'
import {strip} from './strip.js'
import {seen} from '../../data/pokhara/strip.js'
export const {mix,oldTown}=base
// The city paints everything: apricot, lime, lilac, sky, lemon, rose, mint and much white.
const PAINT=[0xf6c492,0xf3d77c,0xcfe08f,0xa9dcc3,0xa8cfe8,0xc9bfe6,0xf2b9ba,0xf7f1e2,0xf1a784,0xe9e4d4,0x9fd3d6,0xfbe3b4,0xffffff,0xdce9c4,0xe7b1d0,0xf4cf9f]
const DEEP=[0xc65a35,0xd89a2b,0x6d9a3c,0x2f8f7d,0x3a7eb0,0x7a62ab,0xc2505c,0x9a5a3c,0xa93f33,0x4d8a96,0x2f7f8a,0xcb7b2c,0x3f6f9e,0x7da052,0xab4d84,0xb35f33]
const HOTEL=[0xfaf5e8,0xf5e7c9,0xffffff,0xf3cf9c,0xe8efe6,0xf6dcc4,0xdfeaf0,0xf0bf93]
const SHEET=[0x5f94b6,0x9c4a3c,0x5d8f72,0x7fa3b5,0xb05a42,0x8f9a9c,0x4f86a6]
// Lakeside's own street: cement, cream and brick, and every fourth house in one strong colour.
const STREET=[0xe9dcc0,0xd6d3c8,0xf0ece2,0xcdb48c,0xbdbab1,0xdccfb6,0xe4e2dc,0xc9a886],STRONG=[0xc8502a,0x2f86c9,0xa83a30,0xe0a53a,0x2f8f7d,0xd9663a,0x3f78b0,0xb5482f]
function onStreet(p,b,pts){
  if(p.x>-880||p.x<-1260||p.z<-900||p.z>170)return
  const known=seen[b[6]],q=strip(p.x,p.z)
  if(!known&&(q.s<170||q.s>1060||q.d>55))return
  const s=mix(p.seed+211),front=q.d<27,big=p.area>230
  const n=known?known[0]:front?big?5+(s>>>3)%3:p.area<45?2+s%2:s%11===0?1:3+(s>>>3)%2+(p.area>120&&s%3===0):Math.max(2,p.floors+1)
  p.strip=front?2:1;p.kind=0;p.zone='lake';p.avenue=false;p.old=false;p.floors=n-1
  p.ground=3.3;p.h=n===1?3.55:3.3+(n-1)*3
  p.paint=known?known[1]:s%4===0?STRONG[(s>>>5)%8]:STREET[(s>>>5)%8]
  p.trim=known?known[2]:s%4===0?0xf4f0e6:[0xf4f0e6,0x9a5340,0xf4f0e6,0x3f78a8,0x8a8d8c][(s>>>9)%5]
  p.deep=known?known[2]:[0x8a4a38,0x5d6a70,0x3f6f95,0x9a5340][(s>>>12)%4]
  p.wall=known?.[4]??[50,51,50,59,50,49][(s>>>15)%6];if(p.wall===59&&!known)p.paint=0xe2b698
  p.tanks=known?.[3]==='g'||s%3===0
  if(known?.[3]==='t'){p.style2='simple';p.roof=58;p.cap=0;p.roofColor=0x4a4f55;return p}
  p.style2=p.area>95&&n>2?'hotel':'villa';p.family=(s>>>7)%4
  p.roof=48;p.cap=.55;p.roofColor=[0xb4b1aa,0xa9aaa7,0xbfb6a6][s%3]
  return p
}
export function plan(b,pts){
  const p=base.plan(b,pts)
  if(onStreet(p,b,pts))return p
  if(p.old||p.kind>0&&p.kind<4||p.kind===8)return p
  const zone=p.zone=district(p.x,p.z),s=mix(p.seed+101),{area}=p
  if(zone==='old')return p
  const own=!b[4],pick=(...w)=>{let r=(s>>>4)%100;for(let i=0;i<w.length;i++)if((r-=w[i])<0)return i;return 0}
  if(p.kind>=6){p.style2='shed';p.roofColor=SHEET[s%7];return p}
  const small=area<34
  let floors=p.floors
  if(own)floors=small?pick(70,30):zone==='lake'?(area>150?2+pick(20,45,35):1+pick(35,40,25)):
    zone==='market'?1+pick(12,40,35,13):zone==='town'?pick(12,46,34,8):zone==='field'?pick(30,56,14):pick(42,58)
  floors=Math.min(floors,zone==='village'?2:9)
  const ground=zone==='village'?2.45:zone==='market'||zone==='lake'?3.35:3.05
  if(own){
    p.h=floors?ground+floors*(zone==='village'?2.25:3.05)+(p.tone-5)*.018:ground+(zone==='village'?0:.25)
    p.ground=floors?ground:p.h
  }
  p.floors=floors
  p.kind=0
  p.avenue=false
  // Sheet roofs are for low houses, slate for the villages.
  const simple=pts.length<=6&&floors<2&&area<130
  const cottage=zone==='village'&&area<190&&floors<=2&&(s>>>11)%10<8
  p.style2=cottage?'cottage':simple&&(s>>>11)%100<(zone==='field'?46:zone==='town'?16:zone==='village'?70:7)?'simple':
    zone==='lake'&&area>95&&floors>=2?'hotel':zone==='market'?'block':'villa'
  const k=(s>>>17)%16
  p.paint=p.style2==='hotel'?HOTEL[k%8]:PAINT[k];p.deep=DEEP[(k+(s>>>22)%3)%16]
  if(p.style2==='block'&&s%3===0)p.paint=0xe6e1d5
  p.trim=(s>>>25)%4?0xfffaf0:p.deep
  p.family=(s>>>7)%4
  if(cottage||p.style2==='simple'){
    p.roof=cottage&&(s>>>14)%10<6?35:57;p.cap=0
    p.roofColor=p.roof===35?[0xb9bcc0,0xa3a9ad,0xc4beb4][s%3]:SHEET[(s>>>3)%7]
  }else{
    p.roof=48;p.cap=.5+(s>>>9)%4*.09;p.roofColor=[0xc6c1b6,0xb4b1aa,0xa9aaa7,0xc9a08a,0xbfc0ba][(s>>>12)%5]
  }
  return p
}
