// Metres of error allowed in a triangle, by distance from where one can stand. What the
// triangles leave out is still in the picture of the surface, so only outlines suffer.
const FINE={rim:.0018,range:.001,far:.0024},EARLY={rim:.0024,range:.0022,far:.004}
export const allowance=(name,fine,share=1)=>{
  const k=(fine?FINE:EARLY)[name]/share
  return (x,z)=>k*Math.max(7000,Math.hypot(x-3000,z)-6000)
}
