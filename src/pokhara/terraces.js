// The raster sees the hillside under each constructed platform. Level the
// supporting grid samples before deriving either CPU or shader heights. Keep
// the lake, flying field, bridge grades and their road constraints untouched.
// Each row is the surveyed centre and horizontal radius of the flat court.
const terraces=[
  [-2332.5,949.6,26],[-3809.4,1089.7,21],[-1942.7,-4050.7,18],
  [1540.5,-3130.5,16],[-1057.5,2256.4,7],[-889.6,2132.4,12],
  [1097.1,-6918.5,9],[707.1,-6425.7,9],[1098.1,2263.6,48],
  [4475.3,2355,108],[981.1,1126.9,45],[1966.6,-4056.8,14]
]
export function levelCourts(heights,[width,,west,north],step,sample){
  for(const [x,z,r] of terraces){
    const h=sample(x,z)
    for(let j=Math.floor((z-r-north)/step);j<=Math.ceil((z+r-north)/step);j++)
      for(let i=Math.floor((x-r-west)/step);i<=Math.ceil((x+r-west)/step);i++){
        const d=Math.hypot(west+step*i-x,north+step*j-z)
        const f=Math.min(1,Math.max(0,(r+step*1.4-d)/(step*.7)))
        heights[j*width+i]+=(h-heights[j*width+i])*f
      }
  }
}
