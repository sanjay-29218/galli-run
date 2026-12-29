// Longitudinal extents from the model origin (rear, front), then half
// width, in metres. Union of fleet, phone and close-up meshes, straight
// wheels and closed doors. Exclude mirrors, include bars and rear racks.
// Keep the model origin for animation, route tracking and wheel contacts.
const box=(rear,front,w)=>({l:(rear+front)/2,w,offset:(front-rear)/2})
export const BOUNDS={
  taxi:box(1.802,1.793,.755),hatch:box(1.969,1.96,.871),sedan:box(1.992,1.999,.886),
  suv:box(2.105,2.122,.913),jeep:box(2.416,2.273,.935),micro:box(2.701,2.663,.949),
  bus:box(5.187,5.191,1.257),private:box(4.357,4.361,1.221),tempo:box(1.744,1.712,.738),
  tipper:box(3.467,3.464,1.215),pickup:box(2.557,2.548,.98),police:box(2.557,2.548,.961),
  van:box(2.39,2.323,.888),
  moto:box(1.022,1.024,.352),scooter:box(.948,.898,.356),cargo:box(1.08,.898,.356),
  classic:box(1.063,1.023,.41),commuter:box(1.046,1.023,.41),cruiser:box(1.046,1.045,.41),
  dirt:box(1.08,1.06,.41),electric:box(.93,.898,.41),
  gorkha:box(1.13,1.023,.386),baagh:box(1.113,1.023,.366),sathi:box(1.044,1.023,.395),
  danfe:box(1.121,1.116,.398),himal:box(1.034,1.067,.398),naag:box(1.022,1.023,.394),
  yak:box(1.022,1.023,.394),chari:box(.93,.898,.368),maiti:box(.996,.898,.368),
  mountain:box(.818,.918,.351),roadster:box(.82,.911,.351),vendor:box(.82,.911,.351),
  cycle:box(.835,1.036,.313),rickshaw:box(1.625,1.015,.65)
}

// A bike has no cross-axle roll. Fit the line through its two tyre
// contacts before rider lean and deliberate front-wheel lift.
export function bikeFooting(level,x,z,fx,fz,front=.64,rear=-.64){
  const a=level(x+fx*front,z+fz*front),b=level(x+fx*rear,z+fz*rear)
  const slope=(a-b)/(front-rear)
  return [b-rear*slope,Math.atan(slope)]
}
