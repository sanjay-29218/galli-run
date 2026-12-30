// Once: const missions=createMissions({data,index,graph,places,save}), view=createMissionView(scene,{uniforms,small}).
// After player physics: missions.update(dt,player); drain missions.events (shift), show missions.state().
// On interact: missions.start(missions.near(player.pos)?.id); consume missions.request once, then set it to null.
// Cancel: missions.quit(). Before render: view.update(missions.state(),missions.list(),camera,dt,index.level).
import {neighbourhood} from './jobs-story.js'
import {BIKES} from './ride.js'
import {CARS} from './car.js'
import {CRAFT} from './flight.js'
/*city*/import * as lake from './pokhara/jobs-open.js'
/*end*/
// A reference is ±(lane id + 1). Use the lane count painted by streets-mesh.
export function lanePoint(index,n){
  const l=index.lane(Math.abs(n)-1),sign=Math.sign(n)
  const count=l.w<5.4?1:l.w>=11?4:l.way&&l.w>=9?3:2
  const offset=l.w*.5*(1-1/count)*sign/Math.sqrt(l.d2)
  return {at:[l.a[0]+l.dx*.5+l.dz*offset,l.a[1]+l.dz*.5-l.dx*offset],
    heading:Math.atan2(sign*l.dx,-sign*l.dz),street:l.name,lane:n}
}
// Map bake
const runs=[[[1785,-85,265,-192,-1475,251,-1770,1785],[385,618,1071,675,1026,550,328]],[[135450,-135090,-135082,-135079,136023,135494,135806,135450],[516,270,123,2904,1300,1159,477]],[[27726,-27412,28255,-28248,27767,-41122,40239,27726],[806,875,255,470,524,572,1860]],[[95579,96439,-95635,95659,95855,95862,-2082,95579],[1333,242,656,610,200,469,1468]],[[53083,-53579,-53066,53246,-53943,53450,55050,53083],[287,441,527,730,437,462,648]],[[14192,14229,14248,14270,15396,7912,-8025,14192],[233,447,631,700,871,1230,1182]],[[717,685,1143,43600,-92496,-1561,1974,717],[498,718,1092,689,382,273,450]],[[-97436,-97453,-94125,94420,94582,1042,2081,-97436],[328,539,680,1093,969,398,401]],[[41129,38817,39000,-38881,40746,41142,41341,41129],[608,1869,412,659,612,591,665]],[[85307,-85169,-84958,-84681,84473,83505,84068,85307],[297,324,413,299,394,571,344]]]
const ways=[[385,382,751,363,697,386,328],[516,270,123,870,506,588,477],[293,295,255,470,382,527,546],[213,242,652,501,200,469,384],[287,441,527,657,410,462,648],[233,447,631,603,871,1037,621],[497,278,529,689,382,273,386],[328,539,470,444,500,398,401],[608,587,412,659,612,369,519],[297,324,413,299,394,571,344]]
const gullies=[[[642,299,302,306,-178,-655,-652,-648,-61,-57,-54,-47,-42,1787],[111,79,89,72,76,68,90,66,90,85,86,75,102]],[[600,-581,-127,-125,-116,-109,95601,95604,703,263,-2082,-95685],[80,96,66,78,74,64,64,85,67,73,62]],[[1055,-805,-796,-792,-678,-676,-674,92452,-92649,-92641,-92635,-92496,-92494],[67,68,66,93,76,65,88,65,65,69,66,81]],[[95745,-95741,95758,95761,95707,95710,95738,95740,-95851,-95847,-95840,-95833,-95830,96438,96439,96441,96443,-97465,-2081,-516],[65,76,74,76,92,93,73,65,83,68,65,80,95,68,72,83,76,147,123]],[[39948,-39947,40028,40032,-39784,-39781,39738,39742,39746,27556,27561,-40007,-27728,-27722,-27717,-40262,41204,40453,40300,40302,27572,-28350,-28346],[104,89,69,91,77,84,65,69,90,80,76,69,64,65,74,65,81,65,68,80,73,53]],[[79176,79180,79137,79141,92719,-92721,-667,-662,-657,-652,-62],[67,80,75,96,88,69,76,75,95,124]],[[78927,78929,78937,20685,20672,20362,20366,20367,43011,-43151,-43146,-43266,-43263],[66,72,73,68,68,97,66,96,69,75,93,53]]]
const circuit=[[18929,19033,77688,77695,77702,78503,77711,81717,81737,81774,81782,84499,84513,110099,110943,111685,110654,110665,111115,111125,113534,113541,113549,126021,126041,125261,-120385,-120375,-123748,-123268,-108663,-108651,-109316,108647,107588,103321,103775,103336,103232,103252,103265,70726,56711,56732,55948,-50935,50911,51215,49436,49520,34232,33736,34009,33122,23979,24628,23967,25851,25855,25866,26652,25796,25802,16108,16117,16146,13935,13943,13951,13960,18617,18929],[393,379,360,386,357,375,355,375,354,398,515,433,363,420,380,357,357,356,361,355,371,360,298,372,357,378,354,383,355,364,353,293,363,362,415,358,358,355,365,352,569,361,379,401,415,491,359,365,411,442,431,352,364,364,559,392,365,394,420,370,509,371,379,380,539,418,357,361,352,418,340]]
const taxis=[1012,97567,-70717,-109459,-19117,53418,41129,-95738,45410,92489,51230,85423,135442,27593]
const fares=[[0,1346,5452,5031,5281,4309,4692,1922,2330,2197,5406,4132,6292,6269],[3770,0,4805,4384,7725,4465,5914,1719,2486,3419,5562,3930,5645,7491],[7838,4711,0,3204,11696,3381,8808,5690,4862,7488,2105,7901,4465,7075],[7408,3980,3189,0,10268,4037,9553,4262,5042,7058,5234,6472,1856,10204],[5051,6397,10070,10426,0,7474,4626,6051,5494,4700,8571,4423,11687,6231],[6763,4477,3083,4326,9497,0,8193,5456,1984,6413,1584,7667,5587,6461],[5363,6709,9013,9408,6465,6456,0,7284,4477,5012,7553,8382,10669,2128],[5357,1112,5804,4629,6006,5577,6557,0,3598,5007,6674,2211,6373,8134],[4993,2707,4790,5146,7727,2194,7138,3686,0,4643,3291,5897,6407,7781],[350,1696,5803,5381,5301,4659,4713,2272,2680,0,5757,4483,6642,6290],[8143,5857,1842,5045,10497,1884,6987,6836,3364,7793,0,9047,6306,5255],[5830,3285,7978,6802,4405,7750,7030,2288,5771,5480,8848,0,8547,8607],[8663,5236,4445,1937,12320,5293,10808,6313,6298,8313,6490,8524,0,11460],[6655,8001,6984,10187,6429,6984,1844,8577,5769,6305,6070,9592,11448,0]]
const outings={"firstRide":[[1977,683],[443]],"firstDrive":[[683,1],[785]],"climb":[[-14201,13612,-11610,11881],[1413,656,253]],"descent":[[11595,13159,-13240,13874],[666,994,406]],"kopan":[[136152,141481,143657],[2171,2310]],"tihar":[[1512,825,-264,-95829],[427,552,1415]],"night":[[-53379,45585,92971,-97543],[1836,926,3104]],"bus":[[84502,125261,107574,50913,24623,13937,18927],[5073,2875,5253,3381,4890,1593]]}
const hillWay=[1538,1727]
// End bake
/*city*/if(globalThis.POKHARA)taxis.splice(0,99,...lake.rank.keys())
/*end*/
const areas=[
  ['Asan','Before the shutters lift','The market opens early. The breakfast crowd opens earlier.',0,3],
  ['Boudha','Extra achar','Three doors on the main road. The red lid goes last.',0,3],
  ['Patan','Lunch for the lane','One neighbour ordered. Then everybody smelled it.',1,4],
  ['Thamel','One more plate','The kitchen is closing. Take the last batch round Thamel.',1,5],
  ['Baneshwor','Short lunch break','Five desks are empty and the tea is already poured.',0,5],
  ['Kirtipur Road','Steam on the visor','Head east along Kirtipur Road with the morning batch.',0,3],
  ['New Road','Small change','Lunch for the shopkeepers. Keep the change for tea.',3,4],
  ['Durbar Marg','Under the trees','Find the lunch crowd along the palace roads.',0,3],
  ['Bakhundole','The long table','A family lunch spread over four kitchens.',2,4],
  ['Khusibu','Last of the steam','Five portions, one insulated bag. Mind the corners.',0,5]
]
const trials=[
  ['Ganesh Galli','The long bend','Follow Chittadhar Marg into Asan.'],
  ['Inabaha Marg','Thread the needle','Turn off Jyatha Marg into Ashok Galli.'],
  ['Tabo Marg','South of the square','Ride the lanes south of the old palace.'],
  ['Bhagwati Marg','Thamel hairpin','Swing north and come back down Amrit Marg.'],
  ['Na Tole','The Patan weave','Find the gaps on the way to Purnachandi.'],
  ['Dhumakhel Marg','Cross the Bishnumati','Pick up speed over Dallu bridge.'],
  ['Ganeshman Singh Path','Out of the side streets','A quick stretch of open road between tight turns.']
]
const ranks=['New Road','Durbar Marg','Tribhuvan airport','Chabahil','Kalanki','Baneshwor','Pulchowk','Lekhnath Sadak','Maitighar','Sundhara','Koteshwor','Balaju','Boudha','Patan']
const lines=['Namaste! I have a bus to catch.','A little shade at the other end would be lovely.','My family is already at the table.','I promised I’d be there before the tea went cold.','Bistārai, please. I’m carrying a cake.']
const drops=['The steam’s still in the box!','Dhanyabad. Just in time.','You remembered the achar!','Come back for tea sometime.','Everyone’s here. Let’s eat!']
const medalNames=['bronze','silver','gold']
const bearing=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
const dist2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2
const stop=(at,instruction,radius=4,other)=>({at,instruction,radius,...other})
const spot=(p,n=0)=>p.stops[n].slice(0,2)
const sum=ds=>ds.reduce((a,b)=>a+b,0)
function random(seed){
  let n=seed|0
  return limit=>{
    n=(n+0x9e3779b9)|0
    let x=Math.imul(n^n>>>16,0x21f0aaad)
    x=Math.imul(x^x>>>15,0x735a2d97)
    return ((x^x>>>15)>>>0)%limit
  }
}
function job(id,kind,title,place,blurb,vehicle,at,steps,extra){
  return {id,kind,title,place,at,blurb,vehicle,steps,best:null,medal:null,done:false,unlocked:true,...extra}
}
// Time budget includes acceleration, bends and the hand-offs. No time
// pressure for walking, sightseeing, collecting stamps or taking pictures.
// `way` is the length of the shown route where that ignores one-way streets.
function timing(vehicle,distance,pace,overhead=4,way=distance){
  const top=(BIKES[vehicle]??CARS[vehicle]??CRAFT[vehicle]).top
  const par=way/(top*pace)
  return {distance,gold:Math.ceil(overhead+par),silver:Math.ceil(overhead+par*1.26),bronze:Math.ceil(overhead+par*1.85)}
}
function momo(index,i,seed){
/*city*/  if(globalThis.POKHARA)return lake.momo(job,stop,timing,random,seed)
/*end*/  const [place,title,blurb,start,count]=areas[i],rand=random(seed^0x51ed270b)
  const [path,ds]=runs[i],n=ds.length,steps=[],extra=seed!==undefined
  let j=extra?(start+1+rand(n-1))%n:start,distance=0,way=0
  while(extra&&(j===start||taxis.includes(path[j])))j=(j+1)%n
  const first=lanePoint(index,path[j]),total=extra?3+rand(3):count
  for(let k=0;k<total;k++){
    distance+=ds[j];way+=ways[i][j];j=(j+1)%n
    const p=lanePoint(index,path[j])
    steps.push(stop(p.at,'Slow to deliver · '+p.street,5,{...p,slow:3.8}))
  }
  return job(extra?'special':'momo-'+i,'momo',extra?'Momo rush #'+(seed+1):title,place,
    extra?total+' hot deliveries around '+place+'.':'Momo rush · '+blurb,'cargo',first.at,steps,
    {...first,...timing('cargo',distance,.72,4+total*4,way),generated:extra})
}
function race(index,id,kind,vehicle,[place,title,blurb],[path,ds],first=0,last=ds.length){
  const start=lanePoint(index,path[first]),steps=[],ring=kind==='ring'
  for(let i=first+1;i<=last;i++){
    const p=lanePoint(index,path[i])
    const label=i===last?'Finish':ring&&p.lane===circuit[0][11]?'Balaju':ring&&p.lane===circuit[0][32]?'Chabahil':p.street||'Next gate'
    steps.push(stop(p.at,label,ring?7:3.5,{...p,gate:true}))
  }
  return job(id,kind,title,place,blurb,vehicle,start.at,steps,
    {...start,...timing(vehicle,sum(ds.slice(first,last)),ring?.84:vehicle==='cycle'?.78:.72)})
}
function taxi(index,seed,i){
/*city*/  if(globalThis.POKHARA)return lake.taxi(job,stop,random,seed,i)
/*end*/  const rand=random(seed),j=(i+1+rand(ranks.length-1))%ranks.length
  const a=lanePoint(index,taxis[i]),b=lanePoint(index,taxis[j]),distance=fares[i][j]
  return job('taxi','taxi','Taxi duty',ranks[i],'Stop for a passenger. A smooth, quick ride earns a tip.','taxi',a.at,[
    stop(a.at,'Stop at '+ranks[i]+' · '+a.street,7,{...a,slow:1.2}),
    stop(b.at,'Drop off at '+ranks[j]+' · '+b.street,7,{...b,slow:1.2})
  ],{...a,distance,generated:true,line:lines[rand(lines.length)]+' '+ranks[j]+', please.',fare:50+Math.round(distance*.064),tipTime:12+distance/11})
}

function walks(places,index){
  const [hill,dome,,tower,pond,square,palace,,,stadium]=places
  const stairs=[[232,63],[168,49],[138,41],[121,23],[99,17],[57,11],[35,7]]
  const rise=['Take the east steps','Follow the rail uphill','Round the bend','Stay on the steps','The long climb','One last flight','Reach the top']
  const out=[
    job('steps','walk','365 steps',hill.name,'Climb to the Great Vajra on foot. Take your time.',null,spot(hill),
      stairs.map(([x,z],i)=>stop([hill.at[0]+x,hill.at[1]+z],rise[i],3.6))),
    job('kora','walk','A clockwise turn',dome.name,'Walk a quiet circuit with the stupa on your right.',null,spot(dome),[
      stop([5211,-1662],'Walk towards the white dome',6),stop(spot(dome,2),'Keep the dome on your right',7),
      stop(spot(dome,1),'Continue past the Ajima shrine',7),stop([5278,-1716],'Follow the east side',7),
      stop([5230,-1663],'Complete the kora',7)]),
    job('square','walk','Stone and timber',square.name,'A short walk between three landmarks of Patan.',null,spot(square,2),[
      stop(spot(square,1),'Walk north to Patan Museum'),stop(spot(square),'Find Krishna Mandir')])
  ]
  // New sites come after all existing pages in saved albums.
  const order=[4,6,0,1,2,8,7,9,5,3,17,11,12,14,13,18,21,19,20,22,23,15,16,10]
  for(let i=order.length;i<places.length;i++)order.push(i)
  out.push(job('wonders','wonders','Valley album',pond.name,'Visit all '+order.length+' places. Collect stamps as you explore or follow this trail.',null,
    spot(pond,1),order.map(i=>stop(spot(places[i]),places[i].name+' · '+places[i].stops[0][2],i===4?30:9,{page:i,fact:places[i].stops[0][2],name:places[i].name}))))
  const photos=[
    [hill,1,2,hill.at,'Above the steps'],[dome,1,2,dome.at,'Eyes of Boudha'],
    [tower,2,0,tower.at,'Against the sky'],[pond,2,1,pond.at,'Still water'],
    [square,0,1,[1607,3620],'The palace windows'],[palace,[868,-770],0,palace.at,'The palace gate'],
    [stadium,1,0,[580,1217],'Match day']
  ]
  for(const [p,start,end,look,title] of photos){
    const at=spot(p,end),heading=bearing(at,look),dir=['north','north-east','east','south-east','south','south-west','west','north-west'][(Math.round(heading*4/Math.PI)+8)%8]
    out.push(job('photo-'+out.length,'photo',title,p.name,'Find the frame at '+p.stops[end][2]+'.',null,Array.isArray(start)?start:spot(p,start),[
      stop(at,'Stand still facing '+dir+' · '+p.stops[end][2],3,{heading,photo:true,hold:1,slow:.65})]))
  }
  // Place IDs are append-only. Opt in shrine precincts, historic squares,
  // monasteries, ghats and hills only. Preserve gaps in pre-filter journals.
  const sites=new Set([0,1,2,5,13,14,15,17,18,19,20,21,23,24,25,26,27,28,29,30,31,33,34,35,36,37,38,39,40,42,45,46,47,48,51,53,54,55,56,58,59,60,62,63,66,67])
  const flags=[]
  let slot=0
  for(const [i,p] of places.entries())for(const [x,z,name] of p.stops){
    if(name==='Apron'||name==='Grand staircase'||name==='Singha Durbar')continue
    if(sites.has(i))flags.push(stop([x,z],p.name+' · '+name,2.8,{token:true,slot,site:i}))
    slot++
  }
  // The old journal ended with six hillside and stupa stops, then eight
  // street detours. Keep the old numbering, even for the retired detours.
  for(const [x,z,name] of [
    [-1635.35,-933.75,'Eastern steps'],[-1714.35,-966.75,'Eastern steps'],[-1778.35,-978.75,'Eastern steps'],
    [5278,-1716,'Boudhanath'],[5211,-1662,'Boudhanath'],[5230,-1663,'Boudhanath']
  ])flags.push(stop([x,z],name,2.8,{token:true,slot:slot++}))
  out.push(job('flags','flags','Strings of colour','Asan','Find '+flags.length+' strings of prayer flags on foot. You can collect them even between jobs.',null,lanePoint(index,-54).at,flags,{tokens:flags,slots:slot+8}))
  return out
}

function flights(airport){
  const pad=[4910,790],airportName='Tribhuvan airport'
  const hover=(x,z,y,name)=>stop([x,z,y],'Hover at '+y+' m · '+name,66,{slow:5,hold:2.5,alt:32})
  const land=stop([...pad,0],'Land on the apron and stop',26,{land:true,slow:1.5})
  const air=(at,name,radius)=>stop(at,name+' · '+at[2]+' m',radius,{gate:true,alt:radius})
  const tour=[hover(-1835,-989,175,'Swayambhu'),hover(5225,-1715,135,'Boudha'),
    hover(3912,-495,125,'Pashupati'),hover(1585,3627,125,'Patan'),land]
  const rings=[[4510,1230,115],[3980,1640,145],[3140,1430,195],[2540,860,155],[2330,180,130],
    [2660,-460,180],[3380,-950,220],[4140,-965,175],[4770,-450,135],[4910,230,110]]
  let distance=0,last=pad
  const course=rings.map((at,i)=>{
    distance+=Math.hypot(at[0]-last[0],at[1]-last[1],at[2]-(last[2]??0));last=at
    return air(at,'Air gate '+(i+1),39)
  })
  // OSM runway 02/20. Approach along the extended centreline from the south.
  const h=Math.atan2(1245.8,3073.84),runway=d=>[4273.51+d*Math.sin(h),2706.85-d*Math.cos(h)]
  const circle=[air([...runway(950),105],'Lift off and climb',77),air([...runway(2850),215],'Climb past the terminal',100),
    air([5700,-1470,280],'Turn left over Boudha',125),air([3200,-3020,300],'Follow the northern arc',135),
    air([-740,-2720,290],'West to Balaju',135),air([-2420,120,300],'Turn south past Swayambhu',135),
    air([-1150,3490,275],'Cross the Bagmati',135),air([1750,5010,250],'East past Patan',135),
    air([...runway(-1650),198],'Line up with the runway',105),air([...runway(-620),114],'Descend on final',67),
    air([...runway(110),42],'Reduce power',37),
    stop([...runway(820),0],'Land and brake on the runway',300,{land:true,slow:9,runway:h})]
  for(const steps of [course,circle]){
    for(let i=0;i<steps.length;i++)steps[i].heading=bearing(i?steps[i-1].at:pad,steps[i].at)
  }
  circle[0].heading=h
  return [
    job('tour','flight','Four skylines',airportName,'Hold steady above four landmarks, then return to the apron.','heli',spot(airport),tour,{spawn:pad}),
    job('medicine','flight','A cool box for Bir Hospital',airportName,'Carry medicine to the hospital. Hover while the crew lowers the box.','heli',spot(airport,1),
      [hover(430,90,95,'Bir Hospital'),land],{spawn:pad}),
    job('air-rings','flight','Garlands in the sky',airportName,'Thread ten rings over the eastern valley.','heli',[4555,780],course,
      {spawn:pad,...timing('heli',distance,.81,9)}),
    job('plane','flight','Valley circuit',airportName,'Take off, circle the valley and return to the runway.','plane',[4530,875],circle,
      {spawn:runway(95),heading:h})
  ]
}
// Public lanes only. The pedestrian errands continue inside the precincts
// using the same entrances as the place guide and the stamp album.
function stories(data,index,places){
  const at=(i,n)=>spot(places[i],n)
  function ride(id,title,place,blurb,vehicle,labels,opts={}){
    const [route,ds]=outings[id],first=lanePoint(index,route[0]),distance=sum(ds)
    const steps=route.slice(1).map((lane,i)=>{
      const p=lanePoint(index,lane),[instruction,line]=labels[i]
      const pass=opts.coast&&i<ds.length-1
      return stop(p.at,instruction,vehicle==='micro'?10:6,{...p,line,slow:pass?undefined:opts.dwell ? .9 : 2.4,hold:opts.dwell})
    })
    return job(id,opts.kind??'story',title,place,blurb,vehicle,first.at,steps,{...first,distance,...opts,
      ...(opts.pace?timing(vehicle,distance,opts.pace,12,sum(ds.map((d,i)=>opts.way?.[i]??d))):{})})
  }
  // The lane first bends south around Kasthamandap before turning east.
  const start=data.nodes[data.stops[0]].slice()
  const bike=ride('firstRide','Borrow a cycle','Basantapur','A cycle for the short leg. Your cousin has the car ready.','cycle',
    [['Pedal to the car and slow down']],{requires:'firstWalk',intro:2})
  const car=ride('firstDrive','To the pond','New Road','Learn the left lane. Look for the temple on the water.','hatch',
    [['Slow down by Rani Pokhari']],{mode:'cab',requires:'firstRide',intro:3})
  const dawn=[0,15,1].map((i,j)=>{
    const p=at(i,i===0?2:i===1?2:0),heading=bearing(p,places[i].at)
    const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(heading*4/Math.PI)+8)%8]
    return stop(p,['Swayambhu','Charumati','Boudha'][j]+' · Face '+dir+' and hold still',4,{heading,photo:true,slow:.6,hold:1})
  })
  return [
    job('firstWalk','walk','Walk to Jhochhen','Basantapur','Your cousin left a bicycle just down the lane.',null,
      start,[stop(bike.at,'Follow the arrows to Jhochhen',5)],{intro:1,heading:bearing(start,[-305.28,243.26])}),
    bike,car,
    ride('climb','One gear left','Kirtipur','Aama says she used to walk this hill. See how far you can pedal.','cycle',[
      ['Climb past Chilancho','Keep a little in reserve.'],['Ride towards Bagh Bhairab','One last bend, then tea.'],['Slow near Uma Maheshwor']
    ],{coast:true}),
    ride('descent','Easy on the tyres','Kirtipur','Back down the hill on fresh tyres. Coast the bends for a clean ride bonus.','cycle',[
      ['Follow the ridge south'],['Coast down to Ring Road'],['Brake gently at the foot']
    ],{requires:'climb',coast:true}),
    ride('kopan','Steam on the hill','Boudha','Two plates of momo for the gardeners up at Kopan. Keep the lid on.','cargo',[
      ['Slow to collect the achar','Almost forgot the pickle!'],['Slow down near Kopan']
    ],{kind:'momo',pace:.65,way:hillWay,requires:'kora'}),
    ride('tihar','Three marigold strings','Asan','Three homes need sayapatri for Tihar. Deliver the garlands before deusi.','chari',[
      ['Slow at the first doorstep','One over the door, please.'],['Stop for the second family','The children made the rangoli.'],['Last garland for Thamel']
    ],{hour:19,tihar:true}),
    ride('night','One more story','New Baneshwor','The meeting ran late. Your passenger has enough stories for the ride home.','taxi',[
      ['Pull up by Maitighar','We used to walk this way after school.'],['Wait by Bhadrakali','My sister always raced me to the gate.'],['Drop off near Tridevi Sadak']
    ],{mode:'cab',hour:21,speaker:'Passenger'}),
    ride('bus','Khali cha!','Balaju','Call out the stops. Wait at each one until everyone is aboard.','micro',[
      ['Stop at Maharajgunj','Room in the back!'],['Stop at Chabahil','Chabahil! Anyone getting off?'],['Stop at Koteshwor','Two more for Satdobato.'],
      ['Stop at Satdobato','Balkhu next!'],['Stop at Balkhu','Last stop coming up.'],['Stop at Kalanki']
    ],{mode:'ring',dwell:1.4}),
    job('pickup','flight','Hill pickup','Tribhuvan airport','A clinic team needs a lift from the hill by Kopan. Hold steady for the winch.','heli',[4590,840],[
      stop([5340,-3920,125],'Hover by Kopan · 125 m',58,{slow:4,hold:4,alt:25,line:'Team aboard. Back to the apron.'}),
      stop([4910,790,0],'Land and stop on the apron',26,{land:true,slow:1.5})
    ],{spawn:[4910,790]}),
    job('dawn','photo','Three white domes','Swayambhu','Three stupas from the hill to Boudha, 7 km. Take any ride in between and get off for each picture.',null,[-1736.35,-972.75],dawn,{hour:6.25,any:true}),
    job('chariot','walk','A coil of rope','Patan','The chariot crew needs rope for the jatra. Ask along the way.',null,at(14,1),[
      stop(at(13),'Meet the weaver at the lion gate',5,{line:'The rope is ready. Take both ends.'}),
      stop(at(5,1),'Gather helpers at Patan Museum',5,{line:'La, let’s carry it together.'}),
      stop(at(18),'Bring rope to Rato Machhindranath',6)
    ],{requires:'square'}),
    job('lost','walk','Which way to the garden?','Bhadrakali','A visitor lost the map but remembers three clues. Walk together.',null,at(17),[
      stop(at(16),'Find the tower that tells time',6,{line:'Ghantaghar! Now I remember the water.'}),
      stop(at(4),'Look for a temple in a pond',6,{line:'A garden with lilies comes next.'}),
      stop(at(10,2),'Find the lilies in the Garden of Dreams',5)
    ],{requires:'firstDrive'}),
    job('helper','walk','Tea on duty','Singha Durbar','Walk two flasks of chiya between the traffic police posts.',null,[1234,845],[
      stop([1106,1299],'Meet the officer at Maitighar',5,{line:'Dhanyabad. One flask left.'}),
      stop([861,1689],'Bring tea to Thapathali',5)
    ]),
    job('spouts','walk','Count the spouts','Balaju','Baje counts twenty-two spouts. Start at the pool and check his arithmetic.',null,at(22,1),[
      stop(at(22),'Walk along the spouts',4,{slow:1,hold:1})
    ]),
    job('ridge','walk','Along the ridge','Kirtipur','Trade the bicycle for a quiet walk along the hilltop.',null,at(20),[
      stop(at(19),'Find the swords at Bagh Bhairab',5,{line:'Look up under the eaves.'}),
      stop(at(21),'Walk to the five chaityas',5)
    ],{requires:'climb'})
  ]
}

const valid=n=>Number.isSafeInteger(n)&&n>=0?n:0
function read(save){
  try{
    const data=save?.get()
    return data&&typeof data==='object'&&!Array.isArray(data)?data:{}
  }catch{return {}}
}
// Offline tools use the full catalogue. The page adds the second part with the map book.
export function createMissions(options){
  const game=openingJobs(options)
  game.extend(neighbourhood)
  return game
}
// Jobs without a clock pay by the way to go. Doing one again pays about a third.
function strolls(m){
  if(m.intro||m.fight||m.steps[0].fight||m.kind==='wonders'||m.kind==='flags')return 120+m.steps.length*20
  const metres=m.steps.reduce((n,t,i)=>n+Math.sqrt(dist2(t.at,i?m.steps[i-1].at:m.spawn??m.at)),0)
  return (m.kind==='photo'?40:m.kind==='flight'?120:50)+m.steps.length*20+(m.kind==='flight'?.012*metres:.15*Math.min(3500,metres))
}
export function openingJobs({data,index,graph,places=index.places,save}){
  // All the pathfinding happens in missions-check. Creation and play touch
  // only the referenced lanes, never the whole graph or the building atlas.
  const saved=read(save),events=[],records=Object.create(null)
  let money=valid(saved.money),seed=valid(saved.seed)>>>0,rides=valid(saved.rides)>>>0
  const album=saved.dharahara
  if(album)saved.dharahara={...album,climbed:album.climbed===true,
    seen:Array.isArray(album.seen)?[...new Set(album.seen.filter(i=>Number.isSafeInteger(i)&&i>=0))]:[]}
  else delete saved.dharahara
  const list=/*city*/globalThis.POKHARA?lake.opening({places,job,stop}):/*end*/areas.map((_,i)=>momo(index,i))
/*city*/  if(!globalThis.POKHARA){
/*end*/  for(let i=0;i<trials.length;i++)list.push(race(index,'dash-'+i,'gully',i%2?'chari':'cycle',trials[i],gullies[i],0,i===4?14:undefined))
  list.push(
    race(index,'north','ring','baagh',['Kalanki','North sprint','Ride through Balaju and finish in Chabahil.'],circuit,0,32),
    race(index,'south','ring','hatch',['Koteshwor','South sprint','Take the southern arc to Kalanki.'],circuit,45),
    race(index,'lap','ring','baagh',['Balaju','All the way round','One complete lap of Ring Road, back to Balaju.'],
      [circuit[0].slice(11).concat(circuit[0].slice(1,12)),circuit[1].slice(11).concat(circuit[1].slice(0,11))]),
    ...walks(places,index),...flights(places[8]),
    job('thieves','walk','The missing satchel','Thamel','Two bag thieves are cornered off Thamel Marg. Make them give up.',null,[224,-953],
      [{at:[224,-953],radius:19,instruction:'Chase off both bag thieves',fight:2}],
      {opening:'“That’s my bag!”  ·  Block what comes, then hit back. A kick opens a guard.'}))
  for(const m of stories(data,index,places)){
    if(!m.intro)m.opening=m.blurb
    list.push(m)
  }
/*city*/  }
/*end*/  const flags=list.find(m=>m.kind==='flags'),wonders=list.find(m=>m.kind==='wonders')
  const tokens=flags.tokens,stamps=wonders.steps
  let found=0,visited=0
  let extra
  function extend(factory){
    if(extra)return
    extra=factory({index,places,spot,taxis,lanePoint,job,stop,bearing,timing,events,saved,persist,
      spend(cost){if(!Number.isSafeInteger(cost)||cost<0||money<cost)return false;money-=cost;return true}})
    for(const t of stamps)t.fact=extra.facts[t.page]??t.fact
    for(const m of extra.jobs){restore(m);list.push(m)}
    unlock()
  }
  for(const m of list)restore(m)
  function restore(m){
    const r=saved.records?.[m.id]
    if(r&&Number.isFinite(r.best)&&r.best>=0&&medalNames.includes(r.medal)){
      records[m.id]={best:r.best,medal:r.medal}
      Object.assign(m,records[m.id],{done:true})
    }
  }
  // Added places precede the last 14 slots. Retired sites keep their old
  // bits and money, but never count toward a different location.
  const oldCount=Array.isArray(saved.flags)?saved.flags.length:0
  const added=oldCount>=38&&oldCount<flags.slots?flags.slots-oldCount:0
  const journal=Array.from({length:flags.slots},(_,i)=>{
    const slot=added&&i>=oldCount-14?(i<flags.slots-14?-1:i-added):i
    return slot>=0&&saved.flags?.[slot]===true
  })
  for(const t of tokens)if(journal[t.slot]){t.done=true;found++}
  for(const [i,t] of stamps.entries()){
    if(saved.stamps?.[i]!==true)continue
    t.done=true;visited++
  }
  flags.done=found===tokens.length;flags.score=found
  wonders.done=visited===stamps.length;wonders.score=visited
  function unlock(){
    for(const m of list)if(m.requires){
      const before=list.find(t=>t.id===m.requires)
      m.unlocked=m.done||before.done
      m.lockedBy=before.title
    }
  }
  unlock()
  const rankPoints=taxis.map(n=>/*city*/globalThis.POKHARA?lake.rank[n]:/*end*/lanePoint(index,n).at)
  let rank=valid(saved.rank)%taxis.length
  const special=list.push(momo(index,random(seed)(areas.length),seed))-1
  const cab=list.push(taxi(index,rides,rank))-1
  let active=null,s=null,goal=null,inTaxi=false,hold=0,hit=false,pickup=0,wait=0
  function persist(){
    try{save?.set({...saved,money,seed,rides,rank,wardrobe:extra?.wardrobe??saved.wardrobe,records:{...saved.records,...records},flags:journal,stamps:stamps.map(t=>!!t.done)})}
    catch{events.push(['say','Journal','Could not save this time.'])}
  }
  function near(pos){
    if(active)return null
    if(inTaxi&&!list.some(m=>m.chapter&&m.unlocked&&!m.done&&dist2(m.at,pos)<100))return list[cab]
    let best=null,d=100
    for(const m of list){
      // A momo round drawn by lot may start at the door of a story: the story comes first.
      const r=dist2(pos,m.at)/*city*/+(globalThis.POKHARA&&m.generated?30:0)/*end*/
      if(m.unlocked&&r<d&&!(m===flags&&m.done)){best=m;d=r}
    }
    return best
  }
  function quit(){
    active?.work?.cancel()
    active=null;s=null;goal=null;api.request=null;hold=hit=pickup=wait=0
  }
  function aim(step,pos){
    const steps=active.steps
    if(active===flags){
      let d=Infinity
      for(const [i,t] of steps.entries())if(!t.done&&dist2(pos,t.at)<d){d=dist2(pos,t.at);step=i}
    }
    if(active===wonders&&!wonders.done)step=steps.findIndex(t=>!t.done)
    goal=steps[step]
    s.checkpoint=s.step=active===flags?found+1:active===wonders&&!wonders.done?visited+1:step+1;s.total=s.stepCount
    s.fight=goal.fight;s.target=goal.at;s.radius=goal.radius;s.instruction=goal.instruction
    s.heading=goal.heading;s.gate=!!goal.gate;/*city*/s.wet=!!goal.wet;/*end*/s.next=steps[step+1]?.gate?steps[step+1]:null
    s.progress=(s.step-1)/steps.length;s.hold=hold=0
    s.hidden=!!goal.clue;s.since=s.time
    events.push(['step',s.instruction])
  }
  function start(id,seated=inTaxi,request){
    const m=request??list.find(t=>t.id===id)
    if(!m?.unlocked||active||m===flags&&m.done)return false
    active=m
    s={id,any:m.any||m===wonders,replay:!m.generated&&m.best!=null,title:m.title,kind:m.kind,vehicle:m.vehicle,opening:m.opening,stepCount:m.steps.length,timeLeft:m.bronze??null,
      time:0,score:m.score??0,progress:0,gold:m.gold,silver:m.silver,bronze:m.bronze}
    if(m.work)s.work=m.work
    else extra?.start(s,m)
    const resume=m.resume,prev=resume&&m.steps[resume.step-1]
    if(resume){s.time=resume.time;hit=resume.hit;s.score=resume.step}
    const at=prev?.at??m.spawn??m.at
    if(!m.work&&m.vehicle&&!(m.kind==='taxi'&&seated))api.request={give:m.vehicle,at:at.slice(),heading:prev?bearing(at,m.steps[resume.step].at):m.heading??bearing(at,m.steps[0].at)}
    events.push(['start',m.title])
    if(m.opening)events.push(['say',m.place,m.opening])
    aim(m===wonders&&!m.done?visited:resume?.step??0,m.at)
    return true
  }
  function finish(){
    const m=active,time=Math.round(s.time*100)/100
    if(m.work){
      money+=m.work.finish(s)
      events.push(['paid'])
      quit();persist();return
    }
    const cabRide=m.kind==='taxi',fast=cabRide&&s.time-pickup<=m.tipTime&&!hit
    // Auto may drive a race or a delivery, but the gold is for one's own hands.
    const medal=cabRide?(fast?'gold':hit?'bronze':'silver'):s.late?'bronze':!m.gold||s.time<=m.gold&&!s.helped?'gold':s.time<=m.silver?'silver':'bronze'
    const bonus=hit?0:cabRide?Math.ceil(m.fare*(fast?.45:.25)):m.vehicle&&m.distance&&m.kind!=='flight'?35:0
    const tips=extra?.tips(s,m,hit)??0
    const reward=bonus+tips+(cabRide?m.fare:
      Math.round((m.distance?100+m.distance*.045:strolls(m)*(s.replay?.35:1))*[1,1.25,1.5][medalNames.indexOf(medal)]))
    money+=reward
    m.done=true;m.best=Math.min(m.best??Infinity,time)
    if(medalNames.indexOf(medal)>medalNames.indexOf(m.medal))m.medal=medal
    if(!m.generated)records[m.id]={best:m.best,medal:m.medal}
    if(cabRide){
      events.push(['say','Passenger',fast?'Dhanyabad! Keep the change.':'Thank you. This is my stop.'])
      rides=(rides+1)>>>0
      rank=taxis.indexOf(goal.lane);list[cab]=taxi(index,rides,rank)
    }else if(m.generated){
      seed=(seed+1)>>>0;list[special]=momo(index,random(seed)(areas.length),seed)
    }
    unlock()
    events.push(['done',{time,medal,reward,bonus,tips,best:m.best,title:m.title,ending:m.ending}])
    quit();persist()
  }
  function collect(pos){
    for(const t of tokens){
      if(t.done||dist2(t.at,pos)>t.radius*t.radius)continue
      journal[t.slot]=t.done=true;flags.score=++found;money+=25
      if(!active?.chapter)events.push(['say','Prayer flags',found+' / '+tokens.length+' · '+t.instruction+' · Rs 25'])
      if(active===flags){
        s.score=found;events.push(['checkpoint',found,tokens.length])
        if(found===tokens.length){finish();return}
        aim(0,pos)
      }else if(found===tokens.length)flags.done=true
      persist()
      return
    }
  }
  // Fares come from the stand nearest to the cab.
  function stand(pos){
    if(active)return
    let nearest=rank
    for(let i=0;i<taxis.length;i++)if(dist2(pos,rankPoints[i])+100<dist2(pos,rankPoints[nearest]))nearest=i
    if(nearest!==rank){rank=nearest;list[cab]=taxi(index,rides,rank)}
  }
  function update(dt,p){
    inTaxi=p.vehicle==='taxi'
    if(inTaxi)stand(p.pos)
    if(!p.vehicle&&!p.airborne&&found<tokens.length)collect(p.pos)
    // A visit counts in free roam and on errands. During the guided
    // trail only stamp the current target, so the counter stays consistent.
    if(active!==wonders&&visited<stamps.length&&!p.airborne&&Math.abs(p.speed)<3){
      for(const t of stamps)if(!t.done&&dist2(t.at,p.pos)<=t.radius*t.radius){
        t.done=true;wonders.score=++visited;wonders.done=visited===stamps.length
        if(!active)events.push(['say','Album',t.name+' · '+visited+'/'+stamps.length+' · '+t.fact])
        persist();break
      }
    }
    if(!active)return
    if(!active.work&&p.crash&&active.kind!=='taxi'&&!hit){
      hit=true
      if(active.distance&&active.kind!=='flight')events.push(['say','Ride','Bump · clean bonus lost, base pay safe'])
    }
    s.time+=dt
    if(s.auto&&active.gold)s.helped=true
    if(active.work&&!active.work.tick(s,p,dt)){events.push(['fail','Trip cancelled · ready for another.']);quit();return}
    if(active===flags)return
    if(active.bronze&&!s.late){
      s.timeLeft=Math.max(0,active.bronze-s.time)
      if(!s.timeLeft){
        if(active.kind==='ring'||active.kind==='gully'||active.kind==='flight'){events.push(['fail','Time is up.']);quit();return}
        if(!s.late)events.push(['say','Time','Take your time · finish for base pay'])
        s.late=true;s.timeLeft=null
      }
    }
    if(!active.work&&active.kind==='taxi'&&s.step===2&&p.crash&&!hit){
      hit=true;events.push(['say','Passenger','Easy there! No tip this time.'])
    }
    if(active!==wonders&&!active.any&&(p.vehicle??null)!==active.vehicle){
      hold=s.hold=0
      // The clock still runs while climbing into a replacement vehicle.
      if(!p.vehicle&&active.vehicle&&p.boarding===active.vehicle)return
      wait+=dt
      if(active.vehicle)s.instruction='Get back on · '+Math.ceil(Math.max(0,15-wait))+' s'
      if(wait>15||!active.vehicle){
        if(active.vehicle){events.push(['fail','You left your vehicle.']);quit()}
        else s.instruction='Continue on foot · '+goal.instruction
      }
      return
    }
    wait=0;s.instruction=goal.instruction
    let ok=dist2(p.pos,s.target)<=s.radius*s.radius
    if(!active.work&&extra?.tick(s,active,goal,p,dt,ok,hit)===false)return
    if(goal.fight){
      if(dist2(p.pos,s.target)>30**2){events.push(['fail','They got away. Try again in Thamel.']);quit();return}
      s.progress=(s.defeated??0)/goal.fight
      s.instruction=goal.instruction+' · '+(s.defeated??0)+' / '+goal.fight
      if(s.progress<1)return
    }
    if(ok&&goal.slow!=null&&Math.abs(p.speed)>goal.slow){
      s.instruction=goal.photo?'Stand still to frame the shot':/*city*/globalThis.POKHARA&&!p.vehicle?'Stand still a moment':/*end*/'Brake · below '+Math.floor(goal.slow*3.6)+' km/h'
      ok=false
    }
    /*city*/if(globalThis.POKHARA&&active.any){
      const hint=lake.rule(goal,p,s)
      if(hint){s.instruction=hint;ok=false}
    }else /*end*/if(ok&&active.any&&p.vehicle){s.instruction='Get off to take the picture';ok=false}
    // The eight compass directions on the HUD are 45 degrees apart.
    if(ok&&goal.photo&&Math.cos(p.heading-goal.heading)<.92){
      s.instruction=Math.sin(goal.heading-p.heading)>0?'Turn right to frame the shot':'Turn left to frame the shot'
      ok=false
    }
    if(goal.land){
      if(p.airborne||p.y>1.2)ok=false
      if(goal.runway&&Math.abs((p.pos[0]-s.target[0])*Math.cos(goal.runway)+(p.pos[1]-s.target[1])*Math.sin(goal.runway))>21)ok=false
    }else if(goal.alt){
      if(!p.airborne||Math.abs(p.y-s.target[2])>goal.alt)ok=false
    }else if(p.airborne)ok=false
    if(!ok){hold=s.hold=0;return}
    if(goal.hold){
      hold+=dt;s.hold=Math.min(1,hold/goal.hold)
      if(hold<goal.hold)return
    }
    const step=s.step
    if(active.work)active.work.stop(s)
    else if(goal.line)events.push(['say',active.speaker??active.place,goal.line])
    else if(active===wonders){
      if(!goal.done){goal.done=true;wonders.score=++visited}
      events.push(['say',goal.name,goal.fact])
      if(step<s.stepCount)persist()
    }else if(active.kind==='taxi'&&step===1){
      pickup=s.time;events.push(['say','Passenger',active.line])
    }else if(active.kind==='momo'){
      s.reply??=Math.abs((active.lane??0)+seed+Math.floor(s.time/10))
      events.push(['say','Customer',drops[s.reply++%drops.length]])
    }
    s.score=step;events.push(['checkpoint',step,s.stepCount])
    if(active.chapter)extra.checkpoint(active,s,hit)
    if(step===s.stepCount)finish()
    else aim(step,p.pos)
  }
  function knockout(){
    const working=!!active?.work
    if(active){events.push(['fail','Take a rest. You can try the job again.']);quit()}
    const fee=working?0:Math.min(25,money);money-=fee;persist();return fee
  }
  // The album and both one-time awards survive a reload in the same journal as cash.
  function tower(id,count){
    const d=saved.dharahara??={seen:[]}
    if(id===undefined)return d.seen
    if(id==='climb'){
      if(d.climbed)return 0
      d.climbed=true;money+=50;persist();return 50
    }
    if(d.seen.includes(id))return 0
    d.seen.push(id)
    const gift=d.seen.length===count?100:0
    money+=gift;persist();return gift
  }
  // For the shops and homes (src/economy): the same purse and the same saved game.
  const wallet={get work(){return saved.work},saveWork(w){saved.work=w;persist()},get money(){return money},pay(n){if(!Number.isSafeInteger(n)||money+n<0)return false;money+=n;return true},
    get saved(){return saved.economy},keep(e){saved.economy=e;persist()},get goods(){return extra?.wardrobe},buy:key=>!!extra?.buy(key)}
  const api={pay(n){if(!Number.isSafeInteger(n)||money+n<0)return false;money+=n;persist();return true},tower,wallet,extend,get extra(){return extra},list:()=>list,near,stand,start,quit,knockout,state:()=>s,events,request:null,update,get money(){return money},spend(cost){if(!Number.isSafeInteger(cost)||cost<0||money<cost)return false;money-=cost;persist();return true}}
  return api
}
