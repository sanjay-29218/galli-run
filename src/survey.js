// Survey is the union of the original rectangle and a lower eastern arm.
// wing = [join x, north z, south z]. Positive inside, including the seam.
export function margin({bounds:[w,n,e,s],wing},x,z){
  const outer=Math.min(x-w,e-x,z-n,s-z)
  return wing?Math.min(outer,Math.max(wing[0]-x,Math.min(z-wing[1],wing[2]-z))):outer
}
// Is a street segment clear of the edge all along? The player is held 30 m inside,
// so a route must not lead along or across the border.
export const within=(data,pad=31)=>(a,b)=>{
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12))
  for(let i=0;i<=n;i++)if(margin(data,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)<pad)return false
  return true
}
export function perimeter({bounds:[w,n,e,s],wing}){
  if(!wing)return [[w,n],[e,n],[e,s],[w,s]]
  const [j,a,b]=wing
  return [[w,n],[j,n],[j,a],[e,a],[e,b],[j,b],[j,s],[w,s]]
}
// Project to the closer side at a re-entrant corner, so the player slides
// along the edge without jumping from one arm to the other.
export function limitWing(x,z,wing){
  if(wing&&x>wing[0]){
    const v=Math.min(wing[2],Math.max(wing[1],z))
    if(x-wing[0]<Math.abs(v-z))x=wing[0]
    else z=v
  }
  return [x,z]
}
