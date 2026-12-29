// The walled Newar towns of the valley: brick houses, carved windows, brick lanes.
// [x, z, radius, share of traditional houses out of ten]
const towns=[[-60,-40,620,5],[1560,3640,560,5],[-3240,2990,330,8],[7600,3040,380,8],[11990,3710,595,8]]
const town=(x,z)=>towns.find(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)
export const oldTown=(x,z)=>!!town(x,z)
// Around the great squares and stupas houses keep one plain shop sign: no stacked
// boards and nothing on the roofs behind the temples.
const squares=[[-189,229,170],[1585,3627,150],[11755,3747,150],[11873,3831,90],[12449,3603,80],[11710,4000,60],[5225,-1715,130]]
export const quiet=(x,z)=>squares.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)
export const oldShare=(x,z)=>town(x,z)?.[3]??0
// Kirtipur stands on a ridge. The 30 m height survey counts part of the slope as
// building there, so its estimated heights (never the mapped ones) come out a third too tall.
export function settle(tops,kind,start,xy){
  const [a,b,r]=towns[2]
  for(let n=0;n<tops.length;n++){
    const x=xy[start[n]*2]*.1,z=xy[start[n]*2+1]*.1
    if(kind[n]&12)continue
    if((x-a)**2+(z-b)**2<r*r)tops[n]=Math.round(tops[n]*.68)
    // Thimi's mapped levels average 8 m against 12–13 m in the raster.
    // Bhaktapur only has the high bias on the shoulders of the ridge.
    else if(x>7000&&!kind[n]&&tops[n]>100&&oldTown(x,z))
      tops[n]=Math.round(100+(tops[n]-100)*.35)
  }
}
