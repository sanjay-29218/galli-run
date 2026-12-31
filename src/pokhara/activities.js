// Pure, mutable per-ride state. Headings clockwise from north, altitude at feet.
// Limit each physics step so the shoreline and the flare work on slow phones.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const relax=(v,to,k,dt)=>v+(to-v)*(-Math.expm1(-k*dt))
function advance(dt,step){
  if(!Number.isFinite(dt)||dt<0)throw RangeError('Invalid elapsed time')
  const n=Math.ceil(dt*60)
  for(let i=0;i<n;i++)step(dt/n)
}
export const launch=[-1668,-3776],field=[-1749.3,-1282.7]
const bearing=(p,q)=>Math.atan2(q[0]-p[0],p[1]-q[1])
const dist=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
const surface=(w,x,z)=>Math.max(w.ground(x,z),w.roof?.(x,z)??-Infinity)
export function tandem(world){
  return {kind:'tandem',pos:launch.slice(),heading:bearing(launch,field),y:world.ground(...launch),v:0,vy:0,roll:0,
    phase:'ready',leg:0,run:0,agl:0,brake:0,flare:0,lift:0,pitch:0,wing:0}
}
export function liftAt(w,x,z,agl){
  // Southerly breeze meeting a south-facing slope. Heat rises in discrete cores.
  const slope=(w.ground(x,z-32)-w.ground(x,z+32))/64
  const ridge=clamp(slope*2.8)*2.3*Math.exp(-agl/165)
  const heat=w.warm?.(x,z)??Math.exp(-(((x+1850)/104)**2+((z+3210)/121)**2))
  return (ridge+2.65*clamp(heat))*clamp((660-agl)/210)
}
export function glide(r,dt,input,w){
  advance(dt,t=>{
    if(r.phase==='landed')return
    const [x,z]=r.pos
    if(r.phase!=='flying'){
      const go=input.run?1:0
      r.wing=relax(r.wing,go,2.2,t)
      r.v=relax(r.v,go*7.4,go?1.1:4,t)
      r.run+=r.v*t
      r.pos=[x+Math.sin(r.heading)*r.v*t,z-Math.cos(r.heading)*r.v*t]
      r.y=w.ground(...r.pos)
      r.phase=r.v>.1?'running':'ready'
      if(r.run>=17&&r.v>6&&r.wing>.95){
        r.phase='flying';r.vy=1.65;r.wing=1
      }
      return
    }
    // Holding run hands the glide path to the tandem pilot. Weight shift or
    // manual brakes can take over at any point, including for ridge soaring.
    const distance=dist(r.pos,field)
    // Round the lake buoy before the final northbound approach. Advance
    // before crossing each waypoint, leaving room for a banked turn.
    const route=w.approach??[]
    const height=r.y-w.ground(...field)
    if(r.leg<route.length&&(dist(r.pos,route[r.leg])<47||height<distance*.14+12))r.leg++
    const target=route[r.leg]??field
    const error=bearing(r.pos,target)-r.heading
    const assist=input.run&&(target!==field||distance>16)
    const guide=assist?clamp(Math.atan2(Math.sin(error),Math.cos(error))*2,-.72,.72):0
    const steer=clamp(input.weight||guide,-1,1)
    let remaining=dist(r.pos,target)
    for(let i=r.leg;i<route.length;i++)remaining+=dist(route[i],route[i+1]??field)
    // Reserve clearance on the sheltered face. In lift, let the canopy
    // accelerate through the first part of the ridge before trimming down.
    const grade=route.length?.182:.23
    const trim=route.length&&r.run<260?0:clamp(.53+(height-remaining*grade)*.05)
    // A pilot in a hurry for tea steps on the speed bar: faster and steeper, and off it near the ground.
    const bar=route.length&&assist&&!input.weight&&!input.brake&&r.run>260&&r.agl>45&&remaining>330?1:0
    const brake=clamp(input.brake??(input.run?trim:0))
    const spiral=!!input.spiral&&r.agl>22
    const flare=!!(input.flare||input.run&&distance<48)&&r.agl<4&&r.run>30
    r.flare=relax(r.flare,Number(flare),3,t)
    r.brake=relax(r.brake,brake,3,t)
    r.roll=relax(r.roll,steer*(spiral?1.04:.46)*(1-r.flare),2.45,t)
    r.heading+=9.81*Math.tan(r.roll)*t/Math.max(6,r.v)
    r.v=relax(r.v,10.2+4.6*bar-3*r.brake+3*r.roll**2-5.8*r.flare,1.42,t)
    r.lift=liftAt(w,x,z,r.agl)
    const sink=1.16+1.15*bar+1.92*r.brake**2+4.8*r.roll**4
    r.vy=relax(r.vy,(r.lift-sink)*(1-r.flare)-.42*r.flare,flare?4:1.45,t)
    r.pitch=.18*r.flare-.08*r.roll**2
    r.run+=r.v*t
    const [u,v]=w.wind?.(x,z,r.y)??[0,0]
    r.pos=[x+(r.v*Math.sin(r.heading)+u)*t,z+(v-r.v*Math.cos(r.heading))*t]
    r.y+=r.vy*t
    const ground=r.agl>100?w.ground(...r.pos):surface(w,...r.pos)
    r.agl=r.y-ground
    if(r.agl<=0){
      r.result={field:dist(r.pos,field)<42,soft:r.vy> -1.8&&r.v<8,impact:r.vy,water:!!w.water?.(...r.pos)}
      r.phase='landed';r.y=ground;r.agl=r.vy=r.v=r.roll=r.wing=0
    }
  })
  return r
}

export const docks=[
  {name:'Barahi Ghat',water:[-1308.7,184.9],ashore:[-1301,184]},
  {name:'Tal Barahi',water:[-1426,235],ashore:[-1432,235]},
  // Where the footpath to the Peace Pagoda meets the water. New ones go to the end.
  {name:'Anadu',water:[-2021,170],ashore:[-2022.5,175.2]}
]
export function boardBoat(y=0,from=0,craft){
  const pos=(craft?.slip??docks[from]).water.slice()
  return {kind:craft?.kind??'doonga',craft,pos,y,heading:craft?.heading??bearing(pos,docks[from?0:1].water),
    v:0,turn:0,stroke:0,pull:0,helm:0,roll:0,phase:'rowing',from}
}
export function dockAt(r,reach=5.6){
  const slip=r.craft?.slip
  return slip&&dist(slip.water,r.pos)<reach?slip:docks.find(d=>dist(d.water,r.pos)<reach)
}
export function ashore(r,w){
  if(r.phase!=='rowing'||Math.abs(r.v)>.8)return null
  const dock=dockAt(r)
  if(!dock||w.blocked?.(...dock.ashore))return null
  r.phase='moored';r.v=r.turn=0
  return dock.ashore.slice()
}
// Half-beams at stations from stern to bow. The small hires bring their own
// sections and propulsion in the after-Play pack. One collision rule for all.
const doonga=[-3,-1.5,0,1.5,3].map(l=>[l,.65*(1-Math.abs(l/3)**2.8)])
export function afloat(r,w,x=r.pos[0],z=r.pos[1],heading=r.heading){
  const c=Math.cos(heading),s=Math.sin(heading)
  for(const [l,b] of r.craft?.hull??doonga)for(let sign=-1;sign<=1;sign+=2){
    const p=x+l*s+sign*b*c,q=z-l*c+sign*b*s
    if(!w.water(p,q)||w.blocked?.(p,q))return false
  }
  return true
}
export function row(r,dt,input,w){
  if(r.phase!=='rowing')return r
  advance(dt,t=>{
    const steer=clamp(input.steer??0,-1,1),pull=clamp(input.pull??0,-1,1)
    // The ferryman checks the last few metres so a held stroke doesn't
    // bounce a first-time visitor off the landing. Reverse to back away.
    const landing=dockAt(r,4.5)
    if(r.craft&&!landing)r.departed=true
    const berth=landing&&pull>=0&&Math.abs(steer)<.1&&(r.craft?r.departed:landing!==docks[r.from])
    const brake=!!(input.brake||berth)
    r.pull=relax(r.pull,berth||r.craft&&brake?0:pull,5,t)
    if(r.craft){
      r.helm=relax(r.helm,brake?0:steer,7,t)
      r.craft.drive(r,t,brake)
    }else{
      r.stroke=(r.stroke+t*4.15*Math.max(Math.abs(r.pull),Math.abs(steer)))%(2*Math.PI)
      const drive=Math.max(0,Math.sin(r.stroke))
      r.v+=t*(r.pull*(.42+2.24*drive)-r.v*(.15+.084*Math.abs(r.v)+(brake?1.8:0)))
      r.turn=relax(r.turn,steer*(.78-.06*Math.abs(r.v)),2.6,t)
      r.roll=.025*Math.sin(r.stroke)-r.turn*r.v*.027
    }
    const h=r.heading+r.turn*t,[x,z]=r.pos,[u,v]=w.current?.(x,z)??[0,0]
    const X=x+(r.v*Math.sin(h)+u)*t,Z=z+(v-r.v*Math.cos(h))*t
    if(afloat(r,w,X,Z,h)){r.pos=[X,Z];r.heading=h}
    else{
      // Against a piling, allow backing straight off even while the helm unwinds.
      if(afloat(r,w,x,z,h))r.heading=h
      else if(r.craft&&afloat(r,w,X,Z)){r.pos=[X,Z];r.turn=0;return}
      r.v*=.5
    }
  })
  return r
}

// Attach to the downhill and uphill lips so the descending cable clears the roofs.
export const zipTop=[-2528.2,-4643.2],zipEnd=[-1086.7,-5380.35]
export function zipline(w){
  const high=w.ground(...zipTop)+4,low=w.ground(...zipEnd)+2
  return {kind:'zip',phase:'ready',pos:zipTop.slice(),y:high,v:0,heading:bearing(zipTop,zipEnd),high,low,
    length:dist(zipTop,zipEnd),travel:0,sag:Math.min(30,Math.max(0,(high-low)*.17))}
}
export function cable(r,t){
  return [zipTop[0]+(zipEnd[0]-zipTop[0])*t,r.high+(r.low-r.high)*t-4*r.sag*t*(1-t)+3.4,zipTop[1]+(zipEnd[1]-zipTop[1])*t]
}
export function slide(r,dt,input){
  if(input.go&&r.phase==='ready')r.phase='moving'
  advance(dt,t=>{
    if(r.phase!=='moving')return
    const u=r.travel/r.length,slope=(r.high-r.low+4*r.sag*(1-2*u))/r.length
    const gravity=9.81*slope/Math.hypot(1,slope)
    const remaining=r.length-r.travel
    // Receiver brake regulates stopping distance independently of the hand brake.
    r.v=clamp(r.v+(gravity-.00155*r.v*r.v-(input.brake?2.6:0))*t,0,Math.min(39,Math.sqrt(7*remaining)))
    r.travel=Math.min(r.length,r.travel+r.v*t/Math.hypot(1,slope))
    if(r.length-r.travel<.015){r.travel=r.length;r.phase='arrived';r.v=0}
    const [x,y,z]=cable(r,r.travel/r.length)
    r.pos=[x,z];r.y=y-3.4
  })
  return r
}

// The raft of Fish Tail Lodge, hauled along a rope between the town bank and the garden.
export const ropeLine={lodge:[-443.4,887.5],town:[-402.6,858.2]}
const along=u=>{const {lodge,town}=ropeLine,l=dist(lodge,town);return [lodge[0]+(town[0]-lodge[0])*u/l,lodge[1]+(town[1]-lodge[1])*u/l]}
const reach=dist(ropeLine.lodge,ropeLine.town)
export const landings=[{name:'Town bank',u:reach-6.8,ashore:along(reach-.9)},{name:'Fish Tail Lodge',u:7.7,ashore:along(1.2)}]
export const raftHeading=bearing(ropeLine.lodge,ropeLine.town)
export function boardRaft(from=0){
  const u=landings[from].u
  return {kind:'raft',phase:'hauling',from,back:from===0,u,pos:along(u),y:0,v:0,haul:0,roll:0,heading:raftHeading+(from===0?Math.PI:0)}
}
export function haul(r,dt,input){
  // The ferryman hauls by himself; a passenger who lends a hand doubles the pace.
  advance(dt,t=>{
    if(r.phase!=='hauling')return
    const goal=landings[1-r.from].u,left=Math.abs(goal-r.u),pull=clamp(input.pull??0)
    const want=input.brake?0:Math.min(.85+pull,.18+left*.55)
    r.haul+=t*(1.2+2*r.v)*(input.brake?0:1)
    r.v=relax(r.v,want*(1+.22*Math.sin(r.haul*2)),1.7,t)
    r.u+=Math.sign(goal-r.u)*Math.min(left,r.v*t);r.pos=along(r.u)
    r.roll=.012*Math.sin(r.haul);r.y=.015*Math.sin(r.haul*.7)
    if(Math.abs(goal-r.u)<.05){r.phase='arrived';r.v=0}
  })
  return r
}
