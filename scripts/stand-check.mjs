// Vehicles stop close to people who stand: they step aside or stay, and nobody disappears in view.
//   node scripts/stand-check.mjs [seeds]
import {street} from './street.mjs'
const s=await street(),seeds=+(process.argv[2]||7),dt=1/30
const sites=[[-254,205],[318,-151],[312,604],[1570,3645],[70,-60],[-2707,1423],[5228,-1625]]
// A camera that sees everything within 60 m: whoever goes, goes in view.
s.combat.inView=(p)=>Math.hypot(p[0]-s.session.state().pos[0],p[1]-s.session.state().pos[1])<60
let tests=0,gone=0,pressed=0,moved=0,jumps=0,frozen=0
for(let n=0;n<seeds;n++){
  s.populate(100+n*37)
  s.session.abandon();s.session.visit(sites[n%sites.length],n)
  for(let i=0;i<60;i++)s.tick(dt)
  const p=s.session.state().pos
  const near=s.list.filter(w=>w.live&&w.still&&!w.job&&w.at&&Math.hypot(w.at[0]-p[0],w.at[1]-p[1])<45).slice(0,6)
  for(const w of near){
    if(!w.live||s.traffic.occupied(...w.at,.4))continue
    // Beside them, 24 cm from the middle of the body to the door.
    const car=s.traffic.park('taxi',9e4,9e4,w.yaw+Math.PI/2)
    const side=car.w+.24,x=w.at[0]+Math.sin(w.yaw)*side,z=w.at[1]-Math.cos(w.yaw)*side
    Object.assign(car,{x,z,heading:w.yaw+Math.PI/2,fx:Math.sin(w.yaw+Math.PI/2),fz:-Math.cos(w.yaw+Math.PI/2)})
    if(!s.traffic.occupied(...w.at,.27)||s.traffic.occupied(...w.at,.2)){s.traffic.inspect().splice(s.traffic.inspect().indexOf(car),1);continue}
    tests++
    const from=w.at.slice();let last=w.at.slice(),lost=false,far=0
    for(let i=0;i<150&&!lost;i++){
      s.tick(dt)
      if(!w.live){lost=true;break}
      const step=Math.hypot(w.at[0]-last[0],w.at[1]-last[1]);if(step>4*dt)jumps++
      last=w.at.slice();far=Math.hypot(last[0]-from[0],last[1]-from[1])
    }
    if(lost)gone++
    else if(far>.03)moved++
    if(!lost&&s.traffic.occupied(...w.at,.15))pressed++
    const i=s.traffic.inspect().indexOf(car);if(i>=0)s.traffic.inspect().splice(i,1)
  }
}
console.log('taxi stopped beside',tests,'standing people: vanished',gone,'stepped aside',moved,'inside the taxi',pressed,'jumps',jumps)
if(tests<seeds||gone||pressed||jumps)process.exitCode=1

// A driver pulled out while the player watches, with walls or cars all round: never running on
// the spot, never gone, and walking on once there is a way.
import {takeovers} from '../src/takeover.js'
let pulled=0,spot=0,lost=0,wall=0,stay=0,freed=0,off=0
const inside=s.index.inside
for(let n=0;n<seeds+13&&pulled<8;n++){
  s.populate(900+n*61);s.session.abandon()
  const site=[[312,604],[-2707,1423],[1570,3645],[900,900],[3995,2296]][n%5]
  s.session.visit(site,0)
  for(let i=0;i<90;i++)s.tick(dt)
  const near=c=>Math.hypot(c.x-site[0],c.z-site[1])
  const c=s.traffic.inspect().filter(c=>!c.parked&&!c.bike&&c.k&&near(c)<60).sort((a,b)=>near(a)-near(b))[n%3]
  if(!c)continue
  c.speed=0
  const world={cars:()=>s.traffic.inspect(),people:()=>s.list,combat:s.combat,crowd:s.crowd}
  const take=takeovers({world,index:s.index,session:s.session,audio:{play(){}},notify(){},getOff(){},jobs:{state:()=>null,begin(){}},
    board(c){const t=s.traffic.take(c);if(!t)return false;s.session.mount(t.kind,t.pos,t.heading,0,{colour:t.colour});return true}})
  s.session.visit([c.x-c.fz*(c.w+.6),c.z+c.fx*(c.w+.6)],Math.atan2(c.fz,-c.fx))
  s.session.stop()
  // Beside the door, wherever visit() would rather have put us.
  const at=s.session.state().pos;at[0]=c.x-c.fz*(c.w+.6);at[1]=c.z+c.fx*(c.w+.6)
  take.take(c)
  const cast=s.list.filter(w=>w.entry)
  for(let i=0;i<120&&take.active;i++){take.tick(dt,s.session.state());s.tick(dt)}
  if(!s.session.state().ride||!cast.length)continue
  // Walls on every side of the driver, or on all but one.
  const w=cast[0],[x,z]=w.at,gap=n%2?null:n
  let shut=true
  s.index.inside=(u,v,r=0)=>{
    if(inside(u,v,r))return true
    const d=Math.hypot(u-x,v-z)
    return shut&&d+r>.75&&d-r<.95&&(gap===null||Math.cos(Math.atan2(u-x,v-z)-gap)<.4)
  }
  pulled++
  let run=0,worst=0
  const check=()=>{
    if(!w.live){lost++;return false}
    return true
  }
  for(let i=0;i<14/dt;i++){
    const was=w.at.slice();take.tick(dt,s.session.state());s.tick(dt)
    if(!check())break
    const going=/run|walk/.test(w.player.clip),moved=Math.hypot(w.at[0]-was[0],w.at[1]-was[1])
    run=going&&moved<.002?run+dt:0;worst=Math.max(worst,run)
    if(!i)continue
    if(inside(...w.at,.1))wall++
  }
  if(worst>1)spot++
  if(gap===null&&w.live&&Math.hypot(w.at[0]-x,w.at[1]-z)>.8)off++
  shut=false
  const held=w.at.slice()
  for(let i=0;i<12/dt&&w.live;i++){take.tick(dt,s.session.state());s.tick(dt)}
  if(w.live&&Math.hypot(w.at[0]-held[0],w.at[1]-held[1])>.8||!w.live&&w.sleep)freed++
  else stay++
  s.index.inside=inside
}
console.log('drivers pulled out and hemmed in',pulled,': on the spot',spot,'vanished',lost,'through a wall',wall+off,'walked on later',freed,'still there',stay)
if(pulled<4||spot||lost||wall||off||freed<pulled-1)process.exitCode=1
