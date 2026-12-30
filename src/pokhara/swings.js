// A possible garden swing on the dry verge opposite High Tide. No reference
// fixes the position. The frame, moving seats and player all use these pivots.
import {rise} from '../terrain.js'
const {sin,cos,PI,min,max}=Math
export const ROPE=2.15,SOLE=.39
export const swingFrame={at:[-1270.6,-117.4],heading:-PI/2-.12,high:2.72,wide:3}
const {at,heading,high}=swingFrame
export const seats=[-.72,.72].map((u,id)=>({id,u,heading,high,
  at:[at[0]+u*cos(heading),at[1]+u*sin(heading)]}))

function hang(r){
  const {at}=r.seat,d=ROPE*sin(r.a)
  r.pos[0]=at[0]+d*sin(heading)
  r.pos[1]=at[1]-d*cos(heading)
  r.y=rise(...swingFrame.at)+high-ROPE*cos(r.a)-SOLE
  r.v=r.w*ROPE
  return r
}
export const sitDown=seat=>hang({kind:'swing',seat,pos:[0,0],heading,a:-.055,w:0})
export const stepOff=r=>[r.seat.at[0]+1.42*sin(heading),r.seat.at[1]-1.42*cos(heading)]

// Drive in phase. Taper the push by total energy (including velocity at
// the bottom), so holding forward cannot carry the seat over the bar.
export function swing(r,dt,{pull=0,brake=false}={}){
  const n=max(1,Math.ceil(dt*120)),t=dt/n,g=9.81/ROPE
  const stop=brake||pull<0||r.leaving
  for(let i=0;i<n;i++){
    const energy=r.w*r.w/2+g*(1-cos(r.a)),room=max(0,1-energy/(g*(1-cos(.69))))
    const drive=stop?0:.89*min(1,pull)*room*Math.sign(r.w||-r.a||1)
    r.w+=t*(drive-(r.leaving?4.9:stop?3.1:.088)*r.w-(r.leaving?11:g)*sin(r.a))
    r.a+=r.w*t
  }
  return hang(r)
}
