// Centres of OSM signal clusters and major intersections, in valley metres.
// The third value is the distance from the centre to the existing zebra.
export const crossings=[
  [1549,5237,18,'Satdobato'],[1332,5325,15],[917,4939,16],[20,3199,11],[720,3187,15],
  [876,2668,14],[510,1357,16,'Tripureshwor'],[1106,1301,13,'Maitighar'],[1167,1209,14],[1233,836,20,'Singha Durbar'],
  [1979,3476,11],[3999,3024,24,'Koteshwor'],[4319,3409,15],[2620,1971,18,'New Baneshwor'],[5512,3493,16],
  [436,686,15,'Sundhara'],[-317,-318,11],[-509,-332,10],[-404,-336,10],[-423,-242,10],
  [1296,549,12],[1295,-474,12,'Hattisar'],[631,-848,11,'Tridevi'],[1277,-850,14],[1783,-979,13],
  [3714,-1235,26,'Chabahil'],[-2699,1405,25,'Kalanki'],[-1127,-2082,14,'Balaju'],[3383,-196,16,'Gaushala'],
  [23,-3207,13,'Gongabu'],[1286,-3348,13,'Samakhusi'],[-423,-2321,16],
  [712,-17,16,'Ratnapark'],[820,-446,16,'Jamal'],[1307,486,13,'Putalisadak'],
  [855,1696,17,'Thapathali'],[-1428,2303,17,'Balkhu'],[2773,-3767,17,'Maharajgunj'],
  [-926,833,15,'Kalimati'],[3954,2480,21,'Tinkune'],
  [7185,1805,12],[9803,3804,19,'Sallaghari'],[11500,4469,19,'Suryabinayak']
]
export function busBay(safe,s,dir,r,n){
  const k=-dir
  return n<.68&&safe(s,k*(r+1.55),1.04)&&safe(s+dir*2.3,k*(r+.55),.25)&&
    [-2.5,-1.62,1.62].every(m=>safe(s+m*dir,k*(r+1.55),.96))
}
