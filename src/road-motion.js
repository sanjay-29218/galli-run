// Each route point is the control point of a quadratic arc between the
// adjacent half-way marks. Neighbours share both position and tangent.
export function track(path,i,q){
  const n=Math.round(i),p=path[n],a=path[n-1],b=path[n+1],t=i-n+.5,s=1-t
  const dx=a?p.x-a.x:b.x-p.x,dz=a?p.z-a.z:b.z-p.z
  const ex=b?b.x-p.x:dx,ez=b?b.z-p.z:dz
  q.x=p.x+(ex*t*t-dx*s*s)*.5
  q.z=p.z+(ez*t*t-dz*s*s)*.5
  const x=s*dx+t*ex,z=s*dz+t*ez,len=Math.sqrt(x*x+z*z)
  q.fx=x/len;q.fz=z/len
  return len
}

// Route indices are evenly spaced only on a straight. Integrate by metres
// along the curve, including the wider outside line of an overtake.
export function rollTo(c,metres,end,q){
  const {path,i}=c
  const inv=1/track(path,i,q)
  let j=i+metres*inv
  if(metres&&j>0&&j<path.length-1)j=i+metres/track(path,(i+j)*.5,q)
  j=metres<0?Math.max(end,j):Math.min(end,j)
  track(path,j,q)
  return j
}

export function wheels(c,q,dt,back){
  const ds=(back?-1:1)*Math.hypot(q.x-c.x,q.z-c.z)
  const dh=Math.atan2(c.fx*q.fz-c.fz*q.fx,c.fx*q.fx+c.fz*q.fz)
  const steer=Math.atan((c.k.wheelbase??1.32)*dh/(ds||1))/.49
  c.steer=Math.max(-1,Math.min(1,steer))
  c.spin+=ds/c.k.wheel
  if(c.bike)c.bank=(c.bank??0)+(Math.max(-.36,Math.min(.36,dh*ds/(dt*dt*9.81)))-(c.bank??0))*(1-Math.exp(-10*dt))
  c.x=q.x;c.z=q.z;c.fx=q.fx;c.fz=q.fz
  c.heading=Math.atan2(q.fx,-q.fz);c.turn=Math.PI-c.heading
}
