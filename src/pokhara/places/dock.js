import {site,rect,inside} from './site.js'
import {frame,craft,pi,signs,hash,rod,boat,ferry,board,mooring,slack,vest,pedalo,dinghy,kayak,reeds,hyacinth,bulbs,deck,layers,someone,iron} from './lakeside-kit.js'
import {H,Q,ghatLevel,ghat,landing,approach} from './ghat.js'

// Local bow +Z. The playable boat and the moored fleet have the same hull.
export const doonga=(b,p,a=0,index=0,near=true,y=0)=>boat(b,p,a,index,near,y)
const W=pi/2
// Keep the two playable jetties, ferry berth and the clear lane between
// them. The southern approach carries the pilgrims walking off the ferry.
const jetties=[[[-1303.33,168],[-1326.5,168]],[[-1301.12,198.6],[-1321.5,198.6]]]
const decks=[...jetties.map(([p,q])=>rect([(p[0]+q[0])/2,p[1]],p[0]-q[0],2.3)),
  rect([-1327.6,168],2.4,5),rect([-1302.42,196.54],2.6,2.02)]
const floor=(x,z)=>decks.some(d=>inside(d,x,z))?Q:ghatLevel(x,z)
const nose=(x,z,a,i)=>[[x+.25*Math.sin(i*5),z+.18*Math.sin(i*3)],a+.13*Math.sin(i*8),i]
// In a fan below the rescue tower, then in rows alongside the jetties.
const hub=[-1290.4,158.91]
const north=Array.from({length:9},(_,i)=>{
  const t=(i-4)*.29+.01*Math.sin(i*1.4),r=6.26+.19*Math.sin(i*2.3)
  return [[hub[0]+r*Math.sin(t),hub[1]-r*Math.cos(t)],t*.9+.012*Math.sin(i),i+30]
})
const first=[...Array.from({length:7},(_,i)=>nose(-1311.2-2.2*i,163.48,0,i)),
  ...Array.from({length:8},(_,i)=>nose(-1308.4-2.25*i,172.55,pi,i+9))]
const second=Array.from({length:6},(_,i)=>nose(-1310.9-2.02*i,194.1,0,i+18))
// In front of the ramp the bows point to the shore. The rowing start is
// at z=184.9. Allow the whole boat, including its oars, to turn round.
const beach=[[-1308.23,176.89,.04],[-1308.61,178.47,-.03],[-1308.19,180.09,-.08],
  [-1308.11,188.68,-.03],[-1308.38,190.58,.12]].map(([x,z,t],i)=>[[x,z],-W+t,41+i])
const ferries=[[[-1307.7,162],.03,3],[[-1331,168],.05,4]]
const pedals=Array.from({length:6},(_,i)=>[[-1306-2.5*i,201.6+.2*Math.sin(i*4)],pi+.12*Math.sin(i*7),i])
const sails=[[[-1309.5,212],.8,0,true],[[-1316.5,209],2.3,1,false],[[-1304.8,217.5],1.2,2,false]]
const rescue=frame(-1280.88,155.52,.13)
// Keep the repair stands beside the waiting area. The open space from
// the blue bench to the ticket window is also the way to the north jetty.
const repair=frame(-1283.5,168.3,W+.035)
const racks=[frame(-1296.61,178.96,.13),frame(-1283.65,187.32,pi)]
const kayaks=frame(-1294.6,199.6,.2)
// Keep the six cormorant perches in step with life/index.js. A boat can
// now leave by the narrow south channel, between individual posts.
const posts=[[-1306.2,175.6],[-1306.2,192.4],[-1314,161],[-1321.6,161],[-1312.6,175.8],[-1319.4,175.9],
  [-1326.2,175.4],[-1322.6,192],[-1329.4,171.6],[-1329.4,164.4],[-1318,204.4],[-1308,204.6]]

// Inflatable at the rescue post. Twin red tubes, white rub rail, outboard.
function launch(b,near){
  const {box}=craft(b,rescue),red=0xe44929
  box(0,-.23,1.59,3.65,.035,.085,0x615e57,50)
  for(const s of signs){
    const p=rescue(s*.77,-2.19),q=rescue(s*.77,1.6),r=rescue(0,2.26)
    for(const [a,e,y] of [[p,q,.215],[q,r,.44]]){
      rod(b,a,.215,e,y,.273,red,50,.273,near?10:5)
      if(near)rod(b,a,.45,e,y+.247,.042,0xffb333,50,.042,5)
    }
    if(near)b.blob(...p,.215,.273,.274,.273,red,50,8)
  }
  box(0,-1.9,1.53,.1,.05,.43,iron,56)
  box(0,-2.28,.45,.69,.27,.53,iron,56)
  box(0,-2.41,.2,.33,-.11,.61,iron,56)
  box(0,-.77,1.26,.41,.28,.095,0x99948a,50)
  slack(b,rescue(0,2.35),.53,[-1282.1,159.2],H+.07,.17,3)
}
function* draw(b,near){
  yield* landing(b,near)
  for(const [p,q] of jetties)deck(b,p,q,1.12,Q,near)
  deck(b,[-1326.4,168],[-1328.8,168],2.5,Q-.01,near)
  deck(b,[-1302.42,195.53],[-1302.42,197.55],1.3,Q-.01,near)
  b.lathe(...hub,[[.14,H],[.12,H+.14],[.066,H+.18],[.07,H+.27],[.13,H+.31],[0,H+.32]],iron,56,9)
  launch(b,near)
  yield
  // The boat under repair belongs to Man Bahadur's story.
  const f=repair
  boat(b,f(0,0),f.a,2,near&&globalThis.galliLevel!==0,H+.7,{paint:4,cushions:false,paddle:false,number:false,distant:!near})
  for(const z of [-1.4,1.4]){
    for(const s of signs)b.beam(f(s*.75,z),f(s*.35,z),H,H+.63,.08,0x8a6a48,30)
    b.beam(f(-.8,z),f(.8,z),H+.6,H+.6,.09,0x8a6a48,30)
  }
  if(near)for(const [x,z,c] of [[1.2,.3,0x2a72b4],[1.45,.55,0xd9dcd8],[1.1,.85,0xc9402f]]){
    b.drum(...f(x,z),H,.09,.19,0xaeb2b2,56,.09,9)
    b.drum(...f(x,z),H+.186,.082,.012,c,50,.082,9)
  }
}

const moored=[...north,...first,...second,...beach]
// The bows converge at the bollard. Full-width rectangular colliders seal
// off the space between them, even where the hulls have already tapered.
const openBoats=moored.map(([p,a])=>{
  const at=frame(...p,a)
  return signs.flatMap(s=>[-3,-1.5,0,1.5,3].map(z=>at(s*(.62*(1-Math.abs(z/3)**2.7)+.07),s*z)))
})
export const berths=[...openBoats,...ferries.map(([p,a])=>rect(p,3,7,a)),
  ...pedals.map(([p,a])=>rect(p,1.5,2.9,a)),...sails.map(([p,a])=>rect(p,1.4,4.2,a)),
  rect(rescue(0,0),2,4.6,rescue.a)]
const queue=frame(-1294.21,186.6,-W)
export const dock=site('Barahi Ghat','बाराही घाट',[-1292,179],55,[-1278,183.2,'Jetty'],(b,near)=>{
  for(const _ of draw(b,near)){}
},{
  ...ghat,near:58,floor,flood:[0,0],
  solids:[...ghat.solids,...berths,...posts.map(p=>rect(p,.24,.24)),rect(repair(0,0),1.5,6,repair.a),
    ...racks.map(f=>rect(f(0,0),2.95,.51,f.a)),rect(kayaks(0,0),4,1.4,.2)],
  visitors:[...ghat.visitors,
    ...Array.from({length:7},(_,i)=>someone(queue,.14*Math.sin(i*2.7),i*.91,
      ['listen','phone','talk','call','photo'][i%5],{turn:pi+(i===3?2.6:.23*Math.sin(i*1.7)),vest:i<5,night:i%3===0})),
    someone(frame(-1301.92,181,W),0,0,'photo',{night:true}),
    someone(frame(-1301.68,186.6,W),0,0,'talk',{turn:.8,vest:true}),
    someone(frame(-1302.41,187.57,W),0,0,'listen',{turn:-2.2,vest:true}),
    someone(frame(-1327.6,169.6,W),0,0,'photo',{level:Q,turn:.3,night:true}),
    someone(frame(-1327.6,166.4,W),0,0,'phone',{level:Q,turn:-.5}),
    someone(repair,1.25,-.58,'touch',{turn:W}),someone(racks[1],.64,.96,'sort',{turn:pi,night:true})]
})
dock.draw.steps=draw

const group=(at,radius,near,list)=>{
  function* crew(b,close){
    for(const [i,[p,a,n,covered]] of list.entries()){
      const rich=close&&globalThis.galliLevel!==0
      if(covered)ferry(b,p,a,n,rich,0,false,!close)
      else{
        // Blue boards with red thwarts dominate the ramp and jetty photos.
        // The open boats below the willows have a few yellow and teal bows.
        const paint=n>=41?0:[0,6,0,0,5,0,0,3,0,1,0,0][n%12]
        boat(b,p,a,n,rich,0,{paint,moored:true,distant:!close,cushions:false})
      }
      if(i%4===3)yield
    }
  }
  return [at,radius,near,b=>crew(b,true),b=>crew(b,false)]
}
function* ties(b){
  for(const [list,z] of [[north,null],[first,168],[second,198.6]])for(const [p,a] of list){
    const q=z?[p[0]+.3,z+Math.sign(p[1]-z)*1.12]:hub
    slack(b,frame(...p,a)(0,2.8),.6,q,z?Q+.04:H+.19,.07,3)
  }
  for(const [p,a] of beach){
    const q=[-1304.02,p[1]],y=ghatLevel(...q)
    mooring(b,q,0,y+.32)
    slack(b,q,y+.23,frame(...p,a)(0,2.85),.57,.11,4)
  }
  yield
  for(const [x,z] of posts)mooring(b,[x,z],-.8,.95+.25*hash(x))
  yield
  for(const [i,[x,z,r]] of [[-1303.4,205.6,1.6],[-1301.6,211,1.5],[-1279.6,155.6,1.2],[-1279.4,150.6,1.2]].entries())
    reeds(b,[x,z],-.05,r,24,i*17,1.7)
  hyacinth(b,[-1305.6,206.5],.03,1.2,16,3)
  hyacinth(b,[-1281,157],.03,.9,12,8)
}
function* equipment(b){
  const jackets=[0xe65f25,0x278683,0x273752,0xef6d28,0x327b83,0x33373f,0xe55625,0x364563]
  for(const [n,f] of racks.entries()){
    const {box}=craft(b,f)
    for(const s of signs){
      box(s*1.4,0,.07,.07,H,1.63,0x7d5a48,30)
      box(s*1.4,0,.08,.62,H,.07,0x7d5a48,30)
    }
    for(const h of [.86,1.62])box(0,0,2.9,.05,H+h,.05,0x7d5a48,30)
    for(let i=0;i<7;i++)for(const [j,h] of [.32,1.08].entries())if(hash(i+h*9+n)>.13){
      const x=(i-3)*.389
      box(x,.054,.025,.17,H+h+.482,.062,iron,56)
      vest(b,f,x,.079,H+h,.25*Math.sin(i),i,1,jackets[(i+2*n+j*3)%8])
    }
    if(!n)board(b,f,'लाइफ ज्याकेट लगाउनुहोस्',0,.03,H+1.93,2.7,0xf2ead6,0xb33a2e,
      {sub:'WEAR A LIFE JACKET',legs:.32,both:true})
    yield
  }
  const f=kayaks,{box}=craft(b,f)
  for(const s of signs)for(const h of [0,.62])box(s*.9,0,.08,1.2,.35+h,.06,0x8a6a48,30)
  // Raise the lake-side uprights to carry the hire sign. The walk from
  // the ticket booth and the return from the jetty see opposite faces.
  for(const s of signs)for(const t of signs)box(s*.9,t*.55,.08,.08,0,t>0?2.02:1.4,0x8a6a48,30)
  for(let i=0;i<4;i++)kayak(b,f(0,-.32+.64*(i%2)),.2+W,.34+.62*(i>1),[0xe0a030,0xc9402f,0x2f8a9a,0x7aa84a][i])
  board(b,f,'KAYAK',0,.55,2.05,1.98,0xe8dfc6,0x2c5f7d,{both:true})
  // Paddles against the repair stands, clear of the ferry passengers.
  const h=frame(...repair(-.86,0),repair.a+W)
  for(let i=0;i<6;i++){
    const x=-1+.36*i
    rod(b,h(x,.42),H,h(x+.05,.06),H+1.45,.018,0xa9824f,30,.018,5)
    b.quad([[h(x-.04,.09),H+1.4],[h(x+.13,.09),H+1.4],[h(x+.15,.03),H+1.85],[h(x-.05,.03),H+1.85]],0xc89a5e,30)
  }
  board(b,frame(-1297.2,161,-W-.3),'पौडी नखेल्नुहोस्',0,0,H+1.15,1.8,0xf2ead6,0xb33a2e,{sub:'NO SWIMMING',legs:H+1.15})
}
function jettyLights(b){
  const ends=[[-1306,166.95],[-1316,166.95],[-1326,166.95],[-1305,197.5],[-1313,197.5],[-1321,197.5]]
  for(const p of ends)rod(b,p,Q,p,3.1,.045,0x8a7a66,30,.035,6)
  for(const i of [0,1,3,4])bulbs(b,ends[i],3.05,ends[i+1],3.05,13,.5)
}
layers(dock,[
  group([-1290.5,154],13,44,north),
  group([-1319,168],18,42,[...first,...ferries.map(entry=>[...entry,true])]),
  group([-1313,187],15,40,[...second,...beach]),
  [[-1311,208],16,40,function*(b){
    pedals.forEach(([p,a,i])=>pedalo(b,p,a,i,true));yield
    sails.forEach(([p,a,i,set])=>dinghy(b,p,a,i,true,0,set))
  },function*(b){
    pedals.forEach(([p,a,i])=>pedalo(b,p,a,i,false))
    sails.forEach(([p,a,i,set])=>dinghy(b,p,a,i,false,0,set))
  }],
  [[-1310,182],38,44,function*(b){yield* ties(b);jettyLights(b)}],
  [[-1290,181],24,43,equipment],
  [[-1257,190],19,45,b=>approach(b,true),b=>approach(b,false)]
])
