// Geographic bounds are west, south, east, north. Local z increases south.
export const kathmandu={
  id:'kathmandu',origin:[85.309,27.706],scale:[98627.5,110814.7],
  bounds:[85.272,27.65,85.443,27.75],wing:[6805,1219,5430],
  stops:[13005769259,1803523644,31019262],packs:'data',tables:'src',osm:'research/osm',
  terrain:[568,384,-4352,-5504],datum:1315
}
export const pokhara={
  id:'pokhara',origin:[83.9685,28.2096],scale:[98170.9,110822.8],
  bounds:[83.91,28.13,84.05,28.28],wing:null,
  packs:'data/pokhara',tables:'data/pokhara',osm:'research/osm/pokhara',
  stops:[5296074697,5104846993,1241578054],towns:[[1541,-3131,225,3],[1770,-2530,330,4]],
  // The stone street of the old bazaar: mapped as a main road and as wide, but a lane without kerbs or street lamps.
  oldLanes:['Ganesh Tol','Bhimsen Tole','Bhairab Tol','Mohariya Tol','Singhnath Tole'],
  lake:8202581,lakeShape:3040,places:'src/pokhara/places.js',
  terrain:[448,544,-6016,-8192],datum:794.5
}
