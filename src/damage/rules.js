// What a knock does to a vehicle, how it drives afterwards and what mending costs. Pure sums.
// Vehicle space, as in the models: x to the driver's LEFT, y up, z ahead, metres from the middle.
// Corners: 0 front left, 1 front right, 2 rear left, 3 rear right. Sides: 0 front, 1 rear, 2 left, 3 right.
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
export const HITS=4,HIT=2.6
export const fresh=(seed=1)=>({seed,hits:[],panes:[0,0,0,0],lamps:[0,0,0,0],bumper:[0,0],tyres:[0,0,0,0],scratch:[0,0,0,0],
  engine:0,track:0,mud:0,version:1})
// The same dice for the same knock, so that a test can repeat it.
const dice=(w,n)=>{const v=Math.sin(w.seed*12.9898+w.version*4.137+n*78.233)*43758.5453;return v-Math.floor(v)}
export const corner=(x,z)=>(z>0?0:2)+(x>0?0:1)
export function side(k,x,z){
  return Math.abs(z)/k.l>Math.abs(x)/k.w?(z>0?0:1):x>0?2:3
}
// k: {l,w half length and width,height,big,bike}. (x,z) where, (nx,nz) which way it was pushed,
// speed the closing speed in m/s. Says what broke: ['glass',side,2] and the like.
export function hit(w,k,{x,z,y=.62,nx=0,nz=0,speed}){
  const news=[],p=clip((speed-HIT)/(k.big?19:14),0,1)
  if(!(p>0))return news
  w.version++
  x=clip(x,-k.w,k.w);z=clip(z,-k.l,k.l)
  const s=side(k,x,z),end=s<2,c=k.bike?(z>0?0:2):corner(x,z),edge=Math.abs(x)/k.w
  if(!nx&&!nz)end?nz=z>0?-1:1:nx=x>0?-1:1
  const depth=(k.big?.07:.05)+.25*p,wide=(k.big?.55:.36)+.42*p
  // A second knock in the same place goes deeper; a fifth place takes over the lightest.
  const old=w.hits.find(h=>Math.hypot(h.x-x,h.z-z)<.55)
  if(old){old.depth=Math.min(.32,Math.max(depth,old.depth+depth*.45));old.wide=Math.max(old.wide,wide)}
  else{
    const dent={x,y:y+(dice(w,1)-.5)*.24,z,nx,nz,depth,wide}
    if(w.hits.length<HITS)w.hits.push(dent)
    else{
      let i=0
      w.hits.forEach((h,j)=>{if(h.depth<w.hits[i].depth)i=j})
      if(w.hits[i].depth<depth)w.hits[i]=dent
    }
  }
  w.scratch[s]=Math.min(1,w.scratch[s]+.22+.5*p)
  if(end){
    const from=s*2
    for(const i of k.bike||edge<.38&&p>.4?[from,from+1]:[c])if(p>.1&&!w.lamps[i]&&dice(w,2+(k.bike?from:i))<.35+p*1.6){w.lamps[i]=1;news.push(['lamp',i])}
    const b=w.bumper[s]
    if(b<2&&!k.bike&&(p>.74||p>.26&&dice(w,7)<.4+p)){w.bumper[s]=p>.74||b?2:1;news.push(['bumper',s,w.bumper[s]])}
  }
  if(!k.bike){
    // The windscreen feels a blow on the nose late, a side window one on the door early.
    const crack=end?.34:.2,gone=end?.8:.46,state=p>gone?2:p>crack?1:0
    if(state>w.panes[s]){w.panes[s]=state;news.push(['glass',s,state])}
  }
  if(s===0){
    const was=w.engine
    w.engine=Math.min(1,w.engine+.62*p*p+.1*p)
    if(was<.3&&w.engine>=.3)news.push(['steam'])
  }else w.engine=Math.min(1,w.engine+.12*p*p)
  // A bicycle or motorbike has one lamp and one wheel at each end: they count as a pair.
  // A blow on a front corner bends the steering towards that corner.
  if(z>0&&edge>.4)w.track=clip(w.track+(x>0?-1:1)*.38*p,-1,1)
  if(edge>.55&&p>.42&&!w.tyres[c]){w.tyres[c]=Math.min(1,w.tyres[c]+(p>.7||dice(w,5)<p?1:.4));if(w.tyres[c]===1)news.push(['tyre',c])}
  return news
}
// Sliding along something: metres of it take the paint off.
export function scrape(w,s,metres){
  const was=w.scratch[s]
  w.scratch[s]=Math.min(1,was+metres*.035)
  if(Math.floor(was*12)!==Math.floor(w.scratch[s]*12))w.version++
}
// A hard kerb or a pothole works on the tyre until it gives up.
export function thump(w,c,height,speed){
  if(w.tyres[c]===1||speed<9||height<.07)return false
  w.tyres[c]=Math.min(1,w.tyres[c]+(speed-8)*height*.16)
  if(w.tyres[c]<1)return false
  w.version++
  return true
}
// Mud from a dirt road; rain and puddles wash it off again.
export function soil(w,metres,loose,wet){
  const was=w.mud
  w.mud=clip(was+(loose?metres*.0016*(1+wet):-metres*wet*.0011),0,1)
  if(Math.floor(was*20)!==Math.floor(w.mud*20))w.version++
}
// How it drives now. Nobody is ever stranded: the worst wreck still does 40 km/h and steers.
export function wear(w,bike=false){
  const front=w.tyres[1]-w.tyres[0]>=1?1:w.tyres[0]-w.tyres[1]>=1?-1:0,rear=w.tyres[3]-w.tyres[2]>=1?1:w.tyres[2]-w.tyres[3]>=1?-1:0
  const flats=w.tyres.filter(t=>t===1).length
  return {
    power:1-.42*w.engine-.06*flats,
    top:Math.max(.52,1-.3*w.engine-.13*flats),
    pull:clip(w.track*.055+front*.085+rear*.035,-.13,.13)*(bike?.6:1),
    grip:1-Math.min(.2,flats*.07),
    flats
  }
}
const weigh=w=>({
  dents:w.hits.reduce((n,h)=>n+h.depth,0),paint:w.scratch.reduce((a,b)=>a+b,0),
  glass:w.panes.reduce((a,b)=>a+b,0),lamps:w.lamps.reduce((a,b)=>a+b,0),
  bumpers:w.bumper.reduce((a,b)=>a+b,0),tyres:w.tyres.filter(t=>t>.35).length
})
export const broken=w=>w.engine>.12||Math.abs(w.track)>.12||w.tyres.some(t=>t===1)
export const damaged=w=>w.hits.length>0||broken(w)||w.lamps.some(Boolean)||w.scratch.some(s=>s>.3)
// A workshop does everything. A mechanic at the roadside patches tyres, radiator and
// steering, and leaves the dents for another day. Rupees, on the scale of what jobs pay.
export function price(w,k,workshop){
  const n=weigh(w),size=k.bike?.55:k.big?1.7:1
  const road=n.tyres*60+w.engine*190+Math.abs(w.track)*70
  const all=road+(n.dents*240+n.paint*22+n.glass*45+n.lamps*30+n.bumpers*40)*size
  return Math.max(20,Math.round((workshop?all:road*1.3)/10)*10)
}
export function mend(w,workshop){
  w.tyres.fill(0);w.track=0
  if(workshop)Object.assign(w,{...fresh(w.seed),version:w.version})
  else w.engine=Math.min(w.engine,.1)
  w.version++
}
