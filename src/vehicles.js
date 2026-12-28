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
export const outline=kind=>typeOf(kind)==='bike'?[[0,.62,.34],[0,0,.3],[0,-.6,.34]]:typeOf(kind)==='car'?footprint(CARS[kind]):[[0,0,CRAFT[kind].radius]]
// Where one steps out, across and ahead.
export function doors(kind){
  const w=typeOf(kind)==='bike'?.95:typeOf(kind)==='car'?spec(kind).width/2+.6:kind==='heli'?2.1:2.4,l=typeOf(kind)==='car'?spec(kind).length/2+.7:1.4
  return [[w,.2],[-w,.2],[w,-.9],[-w,-.9],[0,-l],[0,l]]
}
