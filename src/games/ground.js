// What the games ask of the map: free room beside a way, and a way to turn a place's own
// coordinates (metres across and ahead) into the map's.
export const roomAt=index=>(x,z,dx,dz,half)=>{
  const d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d
  const free=side=>{let u=0;while(u<half&&!index.inside(x-uz*side*(u+.3),z+ux*side*(u+.3),.42))u+=.3;return Math.min(u,half)}
  return [free(-1),free(1)]
}
export function frame([x,z],heading){
  const s=Math.sin(heading),c=Math.cos(heading)
  return {heading,at:[x,z],
    out:(u,v,p=[0,0])=>{p[0]=x+c*u+s*v;p[1]=z+s*u-c*v;return p},
    in:(X,Z,p=[0,0])=>{const a=X-x,b=Z-z;p[0]=c*a+s*b;p[1]=s*a-c*b;return p}}
}
