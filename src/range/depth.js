// Where land beyond the drawn city stands in the depth range: also for what must stand on it,
// the far streetlamps (src/city-lights.js). In a file of its own because they come in a pack.
export const depthOf=`
// Land beyond the city shares the last sliver of the depth range, on a scale of its own that
// still tells ridges apart at a hundred kilometres. The city is always nearer.
float rangeDepth(float w){return 1.-2.4e-5*clamp(1.-log2(max(w,1.)/1200.)/7.6,0.,1.);}
`
