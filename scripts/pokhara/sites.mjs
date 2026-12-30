// Where the checks that also run for Kathmandu look in Pokhara. Points in Pokhara's own metres.
export const spots={
  Prithvi:[1683,6],MahendraPul:[2223,-1512],Lakeside:[-971,325],ZeroKilometer:[686,-361],Birauta:[297,1924],
  BusPark:[394,968],Bazaar:[1665,-2574],Chipledhunga:[1430,-1500],Bindhyabasini:[1543,-3060],SinghPul:[2032,-3984],
  Ramghat:[2313,-1006],Sarangkot:[-1943,-4051],Pagoda:[-2200,1000],Khapaudi:[-4171,-2833],DevisFalls:[-898,2150],
  BuddhaChok:[2566,378],AmarSingh:[3191,515],Kundhar:[4609,363],Bijaypur:[6104,2103],Khahare:[-1213,-1290],
  Museum:[1166,2261],RatnaChowk:[656,457],Dam:[-440,948],Airport:[981,1127],International:[4475,2355],
  Caves:[900,-6700],Hemja:[-1080,-5383],Bagar:[1900,-4300],Pumdikot:[-3809,1089]
}
export const all=Object.entries(spots).map(([name,[x,z]])=>[x,z,0,name])
const some=(...names)=>Object.fromEntries(names.map(n=>[n,spots[n]]))
// Broad and busy, one after the other: scripts/traffic-check.mjs and dodge-check.mjs.
export const busy=some('Prithvi','MahendraPul','Lakeside','ZeroKilometer','Birauta','BuddhaChok','AmarSingh','Khahare','Bazaar')
export const broad=some('Prithvi','MahendraPul','ZeroKilometer','Birauta','AmarSingh','Bijaypur','Lakeside')
// Long ways along and across the city: scripts/ends-check.mjs, with the speed driven.
export const journeys=[[[-1213,-1290],[1683,6],9],[[1683,6],[2032,-3984],8],[[2566,378],[7602,3496],13],[[7602,3496],[2566,378],13],[[297,1924],[2223,-1512],11],[[2223,-1512],[-582,2194],10]]
// Where someone on foot looks along the streets of the old town and the lake front: x, z, direction.
export const views=[[1668,-2580],[1668,-2580,3.14],[1434,-1506,1.57],[-1062,262],[-1062,262,3.14],[2222,-1500,4.71]]
// Player positions in north, east, south and west viewing order: scripts/traffic-hours-check.mjs.
export const kerbs={
  Prithvi:[[1663,30],[1677,10],[1659,-26],[1705,8]],AmarSingh:[[3189,537],[3157,511],[3201,501],[3225,519]],
  Birauta:[[295,1944],[271,1932],[299,1904],[323,1918]],ZeroKilometer:[[694,-393],[714,-335],[682,-395],[706,-361]]
}
