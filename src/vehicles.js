// One table of everything the player can drive or fly.
import {BIKES,mountUp,rideStep} from './ride.js'
import {CARS,driveUp,driveStep,footprint} from './car.js'
import {CRAFT,boardUp,flyStep} from './flight.js'
export const typeOf=kind=>BIKES[kind]?'bike':CARS[kind]?'car':CRAFT[kind]?'air':null
export const spec=kind=>BIKES[kind]??CARS[kind]??CRAFT[kind]
export const label=kind=>spec(kind).label
export function begin(kind,pos,heading,height=0){
  const type=typeOf(kind),r=type==='bike'?mountUp(kind,pos,heading):type==='car'?driveUp(kind,pos,heading):boardUp(kind,pos,height,heading)
  r.type=type
  return r
}
export const advance=(r,dt,input,solve,sky)=>r.type==='bike'?rideStep(r,dt,input,solve):r.type==='car'?driveStep(r,dt,input,solve):flyStep(r,dt,input,sky)
// Circles that cover the vehicle, as [across, ahead, radius].
export const outline=kind=>kind==='rickshaw'?[[0,.62,.38],[0,0,.36],[0,-1,.73]]:typeOf(kind)==='bike'?[[0,.62,.38],[0,0,.36],[0,-.6,.38]]:typeOf(kind)==='car'?footprint(CARS[kind]):[[0,0,CRAFT[kind].radius]]
// Where one steps out, across and ahead.
export function doors(kind){
  const w=typeOf(kind)==='bike'?.95:typeOf(kind)==='car'?spec(kind).width/2+.6:kind==='heli'?2.1:2.4,l=typeOf(kind)==='car'?spec(kind).length/2+.7:1.4
  return [[w,.2],[-w,.2],[w,-.9],[-w,-.9],[0,-l],[0,l]]
}

// Shared by the coachbuilder, the traffic pilot and the entry animation.
// Seat is along +Z, across is model X. A right-hand door is side +1 in
// road coordinates. Zero means either side of the saddle is accessible.
export const boarding={}
for(const [kind,k] of Object.entries(BIKES)){
  const family=k.family??kind,cycle=family==='cycle'||kind==='rickshaw',sport=family==='moto'
  boarding[kind]={class:cycle?'cycle':'bike',side:0,across:0,seat:cycle?-.29:sport?-.25:-.22,hip:cycle?1.03:sport?.91:.86}
}
for(const [kind,k] of Object.entries(CARS)){
  const bus=kind==='bus'||kind==='private',truck=kind==='tipper',tall=bus||truck
  const box=tall||kind==='micro'||kind==='van'||kind==='tempo'
  const belt=bus?1.53:truck?1.65:box?1.12:k.height*.61
  const front=k.length/2-(tall?.09:box?.49:kind==='jeep'?1.26:1.06)
  boarding[kind]={class:bus?'bus':truck?'truck':'car',side:1,tall,belt,front,top:k.height-.09,
    seat:front-.725,across:-k.width*.24,hip:Math.min(belt-.386,k.height-1.007)}
}
