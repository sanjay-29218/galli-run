// Auto round the corners of Baidam and Bagar with a lamp post at every inside of a bend: it has to
// see them, or it wedges itself against one for minutes (as at Street 40, on the way to the bus park).
//   sh scripts/pokhara/run scripts/pokhara/posts-check.mjs [route …] [--blind]
import {data as d,index as ix} from './real.mjs'
import {network} from '../../src/navigation.js';import {within} from '../../src/survey.js';import {newSession} from '../../src/session.js'
import {waypoints} from '../../src/atlas-route.js';import {autoDrive} from '../../src/jobs-drive.js';import {spec} from '../../src/vehicles.js'
globalThis.POKHARA=true
const graph=network(d.nodes,d.roads,within(d)),session=newSession(d,ix,graph),args=process.argv.slice(2),blind=args.includes('--blind'),want=args.filter(a=>a!=='--blind').map(Number)
const routes=[['taxi',[-731,-140],[-585,-49],[-480,-420]],['taxi',[-920,339],[-1054,-494]],['van',[1054,-1500],[1559,-3053]],['jeep',[-1212,-1291],[-683,470]]]
let bad=0
for(const [kind,from,...to] of routes.filter((_,i)=>!want.length||want.includes(i))){
  const goal=to.at(-1),way=waypoints(ix,session,()=>{},()=>{}),w=spec(kind).width
  session.abandon();session.reset();session.visit(from,0);session.mount(kind,from,0)
  way.mark(goal,'x',true)
  const posts=[],near=(x,z)=>posts.filter(p=>Math.hypot(p[0]-x,p[1]-z)<2.2)
  session.obstacles=near
  let s=session.state();while(true){way.guide(s=session.state());if(!s.routing)break;await new Promise(setImmediate)}
  // The posts: on the inside of each bend of the way, just off the carriageway.
  for(let n=s.front,p=s.pos;n>=0;n=s.field.next[n]){
    const a=d.nodes[n],m=s.field.next[n],b=m>=0?d.nodes[m]:null
    if(b){const u=Math.atan2(a[0]-p[0],p[1]-a[1]),v=Math.atan2(b[0]-a[0],a[1]-b[1]),turn=Math.atan2(Math.sin(v-u),Math.cos(v-u))
      if(Math.abs(turn)>.7){
        const inx=Math.sin(v)-Math.sin(u),inz=-Math.cos(v)+Math.cos(u),l=Math.hypot(inx,inz)
        for(let r=2;r<9;r+=.3){const q=[a[0]+inx/l*r,a[1]+inz/l*r];if(ix.inside(...q,.3))break;const on=ix.nearest(...q);if(on.d>on.lane.w/2+.35){posts.push([...q,.14]);break}}
      }}
    p=a}
  const wheel=autoDrive(session,ix,blind?null:near);let t=0,stood=0,longest=0,bumps=0,where
  const m={target:goal,radius:7},limit=s.distance/3.2+60,whole=s.distance
  for(;t<limit;t+=1/30){
    s=session.state();way.guide(s);if(Math.hypot(s.pos[0]-goal[0],s.pos[1]-goal[1])<7)break
    const bars={throttle:0,steer:0,drift:false,boost:false};wheel.drive(m,s,bars,1/30,spec(kind));session.step(1/60,null,bars);session.step(1/60,null,bars)
    for(const [e] of session.events.splice(0))if(e==='bump')bumps++
    stood=Math.abs(session.state().speed)<1?stood+1/30:0;if(stood>longest){longest=stood;where=s.pos.map(Math.round)}
  }
  const ok=t<limit;if(!ok||bumps>10)bad++
  console.log(kind,from+'→'+goal,ok?'arrives':'STUCK at '+s.pos.map(Math.round),Math.round(whole)+' m in '+t.toFixed(0)+' s',posts.length+' posts',bumps+' bumps','longest halt',longest.toFixed(1)+' s',where??'')
}
process.exitCode=bad?1:0
