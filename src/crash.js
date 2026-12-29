// Resolve the component of velocity into the contact normal. A tyre grazing
// a kerb should not eject the rider at road speed.
export function collision(r,dx,dz,loss){
  const n=Math.hypot(dx,dz),sin=Math.sin(r.course),cos=Math.cos(r.course)
  const side=n?(dx*cos+dz*sin)/n:0
  const speed=Math.max(loss,n?Math.abs(r.v*(dx*sin-dz*cos)/n):0)
  if(speed>3)rebound(r,speed,side)
  return speed
}
export function rebound(r,speed,side=0){
  const car=r.type==='car'||r.pitch!=null,sign=Math.sign(r.v||1)
  const twist=Math.abs(side)>.05?side:r.steer||.15
  r.shock={age:0,power:Math.min(1,speed/16),side:twist,sign}
  r.yawKick=twist*Math.min(car?3:4,speed*.22)*sign
  r.v=-sign*Math.min(car?5:3.8,speed*(car?.26:.22))
  r.course=r.heading
}
export function spring(r,dt){
  if(!r.shock)return 0
  const t=r.shock.age+=dt
  if(t>1){r.shock=null;return 0}
  return r.yawKick*Math.exp(-5*t)
}
// Add suspension displacement to this frame only. Physics roll and wheel
// rotation are separate and must not accumulate the visual spring.
export function sprung(r){
  if(!r?.shock)return r
  const {age:t,power,side,sign}=r.shock
  const kick=power*Math.exp(-4.5*t)*Math.sin(18*t+.4)
  return r.type==='bike'?{...r,lean:r.lean+kick*side*.44,lift:r.lift-kick*.18*sign}:
    {...r,pitch:r.pitch+kick*.17*sign,roll:r.roll-kick*side*.29}
}
// `speed` is what the two close in with, straight against the thing hit. Below 55 km/h the bike
// rocks and bounces back but the rider stays on: getting up after every knock is no fun.
export function severity(type,speed){
  const thrown=type==='bike'&&speed>=55/3.6
  return {thrown,damage:Math.max(0,Math.round((speed-(type==='bike'?5:6))*(type==='bike'?3.1:1.8)))}
}
