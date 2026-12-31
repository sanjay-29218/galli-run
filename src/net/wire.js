// v1. Use action and vehicle names in the game, null on foot. All game
// angles are radians. Only the wire uses turns and signed whole degrees.
import {margin} from '../survey.js'
import {presets} from '../weather.js'

export const VERSION=1, MOVE_BYTES=22, MAX_BYTES=256, CAPACITY=8
export const ACTIONS=['idle','walk','run','jump','fall','wave','punch','kick','block','down',
  'right','dodge','hit','stagger','tumble',
  'namaste','thumb','laugh','clap','shrug','point','facepalm','dance','sit','pray','selfie','angry',
  'wade','tread','swim','crawl','dive'] // append only
const V1_ACTIONS=15,FLEET_ACTIONS=27 // idle to tumble, then gestures through angry
export const waterAction=a=>ACTIONS.indexOf(a)>=FLEET_ACTIONS
export const RIDES=[null,'cycle','scooter','cargo','moto','taxi','hatch','jeep','micro','bus',
  'private','tempo','tipper','pickup','van','police','heli','plane',
  'rickshaw','commuter','classic','cruiser','dirt','electric','roadster','vendor','mountain','gorkha','baagh','sathi','danfe','himal','sedan','suv','chari','maiti','naag','yak'] // append only
/*city*/// Pokhara boats are v1 ride slots 38 onward. Old rooms and pages get
// a seated player (idle on the original client) in the same 22 bytes.
export const BOATS=['doonga','kayak','pedalo','dinghy']
RIDES.push(...BOATS)
export function shoreFrame(data,fleet=true){
  if(typeof data==='string')return data
  const i=data.byteLength-1
  if(!BOATS.includes(RIDES[new Uint8Array(data)[i]]))return data
  const copy=new Uint8Array(data.slice(0))
  copy[i]=0;copy[i-1]=fleet?ACTIONS.indexOf('sit'):0
  copy[i-2]=copy[i-3]=0
  return copy.buffer
}
/*end*/// Keep v1 slots 0–17 stable. Translate the ride byte only for peers that
// did not advertise the extension. Never modify the replay stored by Room.
const legacy={rickshaw:'cycle',commuter:'moto',classic:'moto',cruiser:'moto',dirt:'moto',electric:'scooter',roadster:'cycle',vendor:'cycle',mountain:'cycle',gorkha:'moto',baagh:'moto',sathi:'moto',danfe:'moto',himal:'moto',sedan:'hatch',suv:'hatch',chari:'scooter',maiti:'scooter',naag:'moto',yak:'moto'}
export function legacyFrame(data,fleet=false){
  if(typeof data==='string')return data
/*city*/  data=shoreFrame(data,fleet)
/*end*/  const i=data.byteLength-1,old=new Uint8Array(data),fallback=!fleet&&legacy[RIDES[old[i]]]
  const limit=fleet?FLEET_ACTIONS:V1_ACTIONS
  if(!fallback&&old[i-1]<limit)return data
  const copy=new Uint8Array(data.slice(0))
  if(fallback)copy[i]=RIDES.indexOf(fallback)
  // A room or page of before closes the line on a gesture it does not know: stand still instead.
  if(copy[i-1]>=limit)copy[i-1]=0
  return copy.buffer
}
export const LOOKS=['hero','heroHood','heroDenim']
export const ALPHABET='abcdefghijkmnpqrstuvwxyz23456789'
export const validRoom=s=>typeof s==='string'&&/^(?:pkr)?[a-km-np-z2-9]{10}$/.test(s)
// Count Unicode code points. Keep combining marks on their base letters
// so names in Devanagari and other scripts can include vowel signs.
export const validName=s=>typeof s==='string'&&s.trim().length>0&&[...s].length<=16&&/^(?:\p{L}\p{M}*|[\p{Nd} ._-])+$/u.test(s)
export const validLook=v=>LOOKS.includes(v)||(Number.isInteger(v)&&v>=0&&v<LOOKS.length)
// What somebody has bought and wears, as one number (src/economy/clothes.js).
export const validWear=n=>Number.isInteger(n)&&n>=0&&n<512
export const validSay=n=>Number.isInteger(n)&&n>=0&&n<12
export const validSky=({hour,weather})=>Number.isFinite(hour)&&hour>=0&&hour<24&&typeof weather==='string'&&Object.hasOwn(presets,weather)

const tau=2*Math.PI,degree=Math.PI/180
// data/valley.bin header, including the eastern extension. No map download.
const survey={bounds:[-3649,-4876,13216,6206],wing:[6805,1219,5430]}
const lake={bounds:[-5743,-7802,8001,8821]}
const inMap=(x,z,y,pokhara=globalThis.POKHARA)=>margin(pokhara?lake:survey,x,z)>=0&&y>=-500&&y<=1200

export function encode({x,z,y,heading,speed=0,pitch=0,roll=0,action='idle',ride=null},seq=0){
  const a=ACTIONS.indexOf(action),r=RIDES.indexOf(ride)
  if(a<0||r<0||![x,z,y,heading,speed,pitch,roll].every(Number.isFinite)||!inMap(x,z,y)||
    Math.abs(speed)>327.67||Math.abs(pitch)>127*degree||Math.abs(roll)>127*degree)return null
  const v=new DataView(new ArrayBuffer(MOVE_BYTES))
  v.setUint16(0,seq,true)
  v.setInt32(2,Math.round(x*100),true)
  v.setInt32(6,Math.round(z*100),true)
  v.setInt32(10,Math.round(y*100),true)
  v.setUint16(14,Math.round(heading/tau*65536),true)
  v.setInt16(16,Math.round(speed*100),true)
  v.setInt8(18,Math.round(pitch/degree))
  v.setInt8(19,Math.round(roll/degree))
  v.setUint8(20,a)
  v.setUint8(21,r)
  return v.buffer
}

export function decode(buffer,withId=false,pokhara=globalThis.POKHARA){
  const offset=withId?1:0
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==MOVE_BYTES+offset)return null
  const v=new DataView(buffer,offset)
  const x=v.getInt32(2,true)/100,z=v.getInt32(6,true)/100,y=v.getInt32(10,true)/100
  const action=ACTIONS[v.getUint8(20)],ride=RIDES[v.getUint8(21)]
  if(!action||ride===undefined||!inMap(x,z,y,pokhara))return null
  return {id:withId?new Uint8Array(buffer)[0]:undefined,seq:v.getUint16(0,true),x,z,y,
    heading:v.getUint16(14,true)*tau/65536,speed:v.getInt16(16,true)/100,
    pitch:v.getInt8(18)*degree,roll:v.getInt8(19)*degree,action,ride}
}
