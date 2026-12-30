// node scripts/solid-check.mjs [seed] [--mesh | --drive | --focus | --roads] [--all]
// --trial n replays one drive of a seed step by step.
// Mesh findings are survey candidates, not a reason to seal a mapped passage.
import {lake} from './ground.mjs'
import {execFileSync} from 'node:child_process'
import {CARS} from '../src/car.js'
import assert from 'node:assert/strict'
import {valley} from './load.mjs'
import {Batch} from '../src/batch.js'
import {places} from '../src/places/index.js'
import {cityIndex} from '../src/spatial.js'
import {newSession} from '../src/session.js'
import {outline} from '../src/vehicles.js'
import {props} from '../src/props.js'
import {compoundSolids} from '../src/compounds.js'
import {margin} from '../src/survey.js'
const data=valley(),city=cityIndex(data,places)
let index=city
// Pokhara: points in the middle of what is drawn there, and stairs to walk up at every rate.
const lakeTargets=[[981,1127],[4475,2355],[-1489.1,232.4],[-2332,950],[-3809,1089],[1540.5,-3130.5],[-1943,-4051],[1603,-2352]]
const fmt=p=>p.map(x=>+x.toFixed(2)).join(',')
const all=process.argv.includes('--all')
function survey(p){
  // Intersect real near triangles with horizontal planes. Require samples
  // at two heights in a 25 cm cell to discard trim, cables and paving.
  const drawn=new Map(),key=(i,j)=>i*1e6+j,solid=p.solids??[]
  // Only this site's polygons count. A nearby OSM house or an
  // adjacent temple should not mask an error in the model under test.
  const boxes=solid.map(poly=>{
    const xs=poly.map(a=>a[0]),zs=poly.map(a=>a[1])
    return {poly,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...zs),b:Math.max(...zs)}
  })
  function inside(x,z,r=0){
    for(const box of boxes){
      if(x+r<box.l||x-r>box.r||z+r<box.t||z-r>box.b)continue
      const poly=box.poly
      let odd=false
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const [u,v]=poly[i],dx=poly[j][0]-u,dz=poly[j][1]-v
        if((v>z)!==(poly[j][1]>z)&&x<u+dx*(z-v)/dz)odd=!odd
        if(!r)continue
        const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
        if((x-u-t*dx)**2+(z-v-t*dz)**2<r*r)return true
      }
      if(odd)return true
    }
    return false
  }
  for(const part of p.sections??[p]){
    const b=new Batch()
    part.draw(b,true)
    const a=b.data.buffer instanceof Float32Array?b.data.buffer:b.data
    for(let i=0;i<b.data.length;i+=30){
      const lo=Math.min(a[i+1],a[i+11],a[i+21]),hi=Math.max(a[i+1],a[i+11],a[i+21])
      if(hi<.5||!p.floor&&lo>1.72)continue
      for(let h=Math.max(.5,Math.ceil(lo*4)/4);h<hi;h+=.25){
        let x,z
        for(let j=i;j<i+30;j+=10){
          const k=j===i+20?i:j+10
          if((a[j+1]>h)===(a[k+1]>h))continue
          const t=(h-a[j+1])/(a[k+1]-a[j+1]),u=a[j]+(a[k]-a[j])*t,v=a[j+2]+(a[k+2]-a[j+2])*t
          if(x===undefined){x=u;z=v;continue}
          const n=Math.ceil(Math.hypot(x-u,z-v)*6)||1
          for(let m=0;m<=n;m++){
            const X=x+(u-x)*m/n,Z=z+(v-z)*m/n,y=h-(p.floor?.(X,Z)??0)
            if(y<.48||y>1.72)continue
            const id=key(Math.round(X*4),Math.round(Z*4))
            drawn.set(id,(drawn.get(id)??0)|1<<Math.floor(y*4))
          }
        }
      }
    }
  }
  const misses=new Set(),ghost=new Set()
  const xy=id=>[Math.round(id/1e6)/4,(id-Math.round(id/1e6)*1e6)/4]
  for(const [id,mask] of drawn){
    if(!(mask&(mask-1)))continue
    const [x,z]=xy(id)
    if(inside(x,z,.36)||index.nearest(x,z)?.d<.55)continue
    // The riser itself is represented by the abrupt change in floor.
    if(p.floor){
      const around=[[0,0],[.26,0],[-.26,0],[0,.26],[0,-.26]].map(([u,v])=>p.floor(x+u,z+v)??0)
      if(Math.max(...around)-Math.min(...around)>.42)continue
    }
    misses.add(id)
  }
  // Exposed boundary with no knee-to-head surface within ~60 cm.
  for(const poly of solid)for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length],d=Math.hypot(u-x,v-z)
    outer:for(let j=0;j<d*4;j++){
      const X=x+(u-x)*j/(4*d),Z=z+(v-z)*j/(4*d),id=key(Math.round(X*4),Math.round(Z*4))
      for(let m=-2;m<=2;m++)for(let n=-2;n<=2;n++)if(drawn.has(id+key(m,n)))continue outer
      const dx=.45*(v-z)/d,dz=.45*(x-u)/d
      if(!inside(X+dx,Z+dz)||!inside(X-dx,Z-dz))ghost.add(id)
    }
  }
  function groups(set){
    const out=[]
    for(const id of set){
      const q=[id];set.delete(id)
      for(const a of q)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(set.delete(a+key(i,j)))q.push(a+key(i,j))
      if(q.length>=3)out.push(q)
    }
    return out.sort((a,b)=>b.length-a.length).slice(0,all?Infinity:3).map(q=>q.length+'@'+fmt(xy(q[0]))).join(' ')||'-'
  }
  console.log(p.name,'drawn only',misses.size,groups(misses),'solid only',ghost.size,groups(ghost))
}
// Try both mapped directions. Approach along the lane with a small
// steering error, then steer back to a point three metres ahead.
function traverse(session,id,foot,reverse){
  const l=index.lane(id),d=Math.sqrt(l.d2),a=reverse?l.b:l.a
  const u=(reverse?-1:1)*l.dx/d,v=(reverse?-1:1)*l.dz/d
  const start=[a[0]-1.2*u,a[1]-1.2*v],h=Math.atan2(u,-v)
  session.abandon()
  session.visit(start,h)
  if(!foot)session.mount('scooter',start,h)
  const {pos}=session.state()
  if(Math.hypot(pos[0]-start[0],pos[1]-start[1])>1.5)return false
  let high=-2,still=0
  for(let i=0;i<60*(5+d);i++){
    const s=session.state(),dx=s.pos[0]-a[0],dz=s.pos[1]-a[1]
    const along=dx*u+dz*v,side=dz*u-dx*v
    if(Math.abs(side)>Math.max(1,l.w/2))return false
    if(along>=d-.08)return true
    if(along>high+.05){high=along;still=0}
    if(++still>115)return false
    const turn=h-Math.atan2(side,foot?1.25:2.7)+.12*Math.cos(i/36)
    if(foot)session.step(1/60,[Math.sin(turn),-Math.cos(turn),4.2])
    else session.step(1/60,null,{throttle:s.speed<4?1:0,steer:Math.max(-1,Math.min(1,3*Math.sin(turn-s.heading)))})
  }
  return false
}
// Width of a vehicle travelling along the street, independent of the
// controller's former permission to clip a wall at a lane centre. Sample
// every 25 cm, including junctions. Count segments, not repeated contacts.
// Compare identities too so opening one street cannot hide closing another.
function widths(reference){
  const result={taxi:[],bus:[],bike:[],pinched:[]},total={taxi:0,bus:0,bike:0}
  const session=newSession(data,index),cost=session.state().field.cost
  for(let id=0;id<index.laneCount;id++){
    const {a,dx,dz,d2,k,w,from}=index.lane(id)
    if(!d2)continue
    const taxi=k>=1&&k<=3&&w>=4,bus=taxi&&k>=2&&w>=6
    const bike=Number.isFinite(cost[from]),length=Math.sqrt(d2),n=Math.ceil(length*4)
    if(!taxi&&!bike)continue
    if(taxi)total.taxi++
    if(bus)total.bus++
    if(bike)total.bike++
    let large=!bus,small=!taxi,wheel=!bike
    for(let j=0;j<=n;j++){
      const x=a[0]+dx*j/n,z=a[1]+dz*j/n
      if(!large&&index.inside(x,z,CARS.bus.width/2)){large=true;result.bus.push(id)}
      if(large&&!small&&index.inside(x,z,CARS.taxi.width/2)){small=true;result.taxi.push(id)}
      if(small&&!wheel&&index.inside(x,z,.38)){
        if(result.bike.at(-1)!==id)result.bike.push(id)
        // Is even steering to the opposite side insufficient?
        let room=false
        for(let t=.05;t<=w/2-.38+1e-6&&!room;t+=.05)for(const sign of [-1,1])
          if(!index.inside(x-sign*t*dz/length,z+sign*t*dx/length,.38)){room=true;break}
        if(!room){result.pinched.push(id);wheel=true}
      }
      if(small&&wheel)break
    }
  }
  const stopped={scooter:[],walker:[]}
  for(const id of reference??result.pinched)for(const kind of Object.keys(stopped)){
    if(!traverse(session,id,kind==='walker',false)&&!traverse(session,id,kind==='walker',true))stopped[kind].push(id)
    session.events.length=0
  }
  return {total,result,stopped}
}
// Whose wall stands in the way of a lane.
function blame(id,r){
  const {a,dx,dz,d2}=index.lane(id),n=Math.ceil(Math.sqrt(d2)*4),found=new Set()
  for(const p of places){
    if(!p.solids?.length)continue
    const one=cityIndex.solo??=new Map()
    if(Math.hypot(a[0]-p.at[0],a[1]-p.at[1])>p.radius+Math.sqrt(d2))continue
    if(!one.has(p))one.set(p,p.solids)
    for(const poly of one.get(p))for(let j=0;j<=n;j++)if(touches(poly,a[0]+dx*j/n,a[1]+dz*j/n,r)){found.add(p.name);break}
  }
  return [...found].join(' + ')||'a garden wall'
}
function touches(poly,x,z,r){
  let odd=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [u,v]=poly[i],dx=poly[j][0]-u,dz=poly[j][1]-v
    if((v>z)!==(poly[j][1]>z)&&x<u+dx*(z-v)/dz)odd=!odd
    const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
    if((x-u-t*dx)**2+(z-v-t*dz)**2<r*r)return true
  }
  return odd
}
function buried(id){
  const {a,dx,dz,d2}=index.lane(id)
  for(let j=0,n=Math.ceil(Math.sqrt(d2)*4);j<=n;j++){
    const x=a[0]+dx*j/n,z=a[1]+dz*j/n
    if(!index.inside(x,z))continue
    const p=index.push(x,z,.001)
    if(!p||Math.hypot(p[0]-x,p[1]-z)>.18)return true
  }
  return false
}
if(process.argv.includes('--roads')&&lake){
  // Pokhara has no older state to compare with. Its mapped houses alone are the measure: a street
  // that they leave open must not be narrowed by a wall, fence or landmark of our own.
  index=cityIndex(data,[],false)
  const bare=widths()
  index=city
  const now=widths(bare.result.pinched)
  for(const kind of ['taxi','bus','bike','pinched']){
    const before=new Set(bare.result[kind]),added=now.result[kind].filter(id=>!before.has(id))
    console.log(kind,now.total[kind]??now.total.bike,'roads, narrow by mapped houses',before.size,'with our own walls',now.result[kind].length,'new',added.length)
    if(kind!=='bus')for(const id of added)console.log(id,index.lane(id).name||'-',index.lane(id).w,fmt(index.lane(id).a),blame(id,kind==='taxi'?CARS.taxi.width/2:.38))
    if(added.length&&kind!=='bus')process.exitCode=1
  }
  for(const kind of Object.keys(now.stopped)){
    const newly=now.stopped[kind].filter(id=>!bare.stopped[kind].includes(id)&&!buried(id))
    console.log(kind,'stalled at pinch points',now.stopped[kind].length,'new',newly.join(','))
    if(newly.length)process.exitCode=1
  }
}else if(process.argv.includes('--roads')){
  if(process.argv.includes('--snapshot'))console.log(JSON.stringify(widths()))
  else{
    // Run this detector with the original world modules, without changing
    // the checkout. The road IDs and car specifications must be comparable.
    const hook=`
      import {registerHooks} from 'node:module'
      import {execFileSync} from 'node:child_process'
      import {fileURLToPath} from 'node:url'
      import {relative} from 'node:path'
      const changed=new Set(execFileSync('git',['diff','--name-only','164ac33','--','src'],{encoding:'utf8'}).trim().split('\\n'))
      registerHooks({load(url,c,next){
        const file=url.startsWith('file:')&&relative(process.cwd(),fileURLToPath(url))
        return changed.has(file)?{shortCircuit:true,format:'module',source:execFileSync('git',['show','164ac33:'+file],{maxBuffer:32000000})}:next(url,c)
      }})`
    const old=JSON.parse(execFileSync(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(hook),process.argv[1],'--roads','--snapshot'],{encoding:'utf8',maxBuffer:4000000}))
    const now=widths(old.result.pinched)
    assert.deepEqual(now.total,old.total)
    for(const kind of Object.keys(now.stopped)){
      const before=old.stopped[kind],after=now.stopped[kind]
      console.log(kind,'passed at least one way at 164ac33',old.result.pinched.length-before.length,'of',old.result.pinched.length,'now',old.result.pinched.length-after.length,'of',old.result.pinched.length)
      // Where the mapped centre itself lies in a wall a wheel must stop: scripts/buried-lanes-check.mjs.
      const newly=after.filter(id=>!before.includes(id)&&!buried(id))
      if(all||newly.length)console.log('stalled',kind,after.join(','),'new stalls',newly.join(','))
      if(newly.length)process.exitCode=1
    }
    for(const kind of ['taxi','bus','bike','pinched']){
      const before=new Set(old.result[kind]),after=now.result[kind],added=after.filter(id=>!before.has(id))
      console.log(kind,now.total[kind]??now.total.bike,'roads, narrow at 164ac33',before.size,'now',after.length,'new',added.length)
      for(const id of added)console.log(id,index.lane(id).name,index.lane(id).a)
      if(added.length)process.exitCode=1
    }
  }
}else{
  if(!process.argv.includes('--drive')&&!process.argv.includes('--focus'))for(const p of places)survey(p)
  if(!process.argv.includes('--mesh'))drive()
}
function climbs(s){
  // Eight sides of each hilltop: from outside in to its middle, and back out.
  for(const p of places.filter(p=>p.floor&&p.stops?.length))for(const fps of [15,120]){
    const [x,z]=p.stops[0];s.abandon();s.visit([x,z],0)
    const y=s.state().y
    for(let k=0;k<16;k++){
      const a=k*Math.PI/8
      for(let j=0;j<fps*2;j++)s.step(1/fps,[Math.sin(a),-Math.cos(a),4.2])
      const q=s.state()
      assert(q.pos.every(Number.isFinite)&&q.y>-90,p.name+' lost the walker at '+fmt(q.pos))
    }
  }
}
function drive(){
  const seed=+process.argv[2]||2929
  let state=seed
  const rand=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
  const s=newSession(data,index),totals={},worst={},kinds=['foot','moto','scooter','taxi','bus','hatch','danfe','foot']
  const cost=s.state().field.cost
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  let trials=0,frames=0,exits=0,relocated=0
  const focus=process.argv.includes('--focus'),replay=process.argv.includes('--trial')?+process.argv[process.argv.indexOf('--trial')+1]:-1
  for(let i=0;!focus&&i<3000;i++){
    const kind=kinds[i%kinds.length],fps=[15,24,30,60,90,120][Math.floor(rand()*6)]
    const p=places[i%places.length],lane=index.lane(Math.floor(rand()*index.laneCount))
    const t=rand(),angle=rand()*Math.PI*2
    const target=p.solids?.length?p.solids[Math.floor(rand()*p.solids.length)][0]:p.at
    const near=i%3===0,d=kind==='bus'?10:5
    const at=near?[target[0]-Math.sin(angle)*d,target[1]+Math.cos(angle)*d]:[lane.a[0]+lane.dx*t,lane.a[1]+lane.dz*t]
    const steer=rand()*2-1,speed=6+rand()*15
    if(margin(data,...at)<45)continue
    const foot=kind==='foot',h=near||foot?angle:Math.atan2(lane.dx,-lane.dz)+(rand()-.5)*1.3
    if(replay>=0&&i!==replay)continue
    // Independent bike envelope, including the tips of the grips.
    const probes=foot?[[0,0,.4]]:['moto','scooter','danfe'].includes(kind)?[[0,.62,.38],[0,0,.36],[0,-.6,.38]]:outline(kind)
    const points=({pos:[x,z],heading:h})=>{
      const c=Math.cos(h),s=Math.sin(h)
      return probes.map(([u,v,r])=>[x+u*c+v*s,z+u*s-v*c,r])
    }
    const clear=([x,z,r])=>!index.inside(x,z,r-.001)&&!index.wet(x,z)
    if(!points({pos:at,heading:h}).every(clear))continue
    s.abandon();s.visit(at,h)
    if(foot){if(i%5===0)s.jump()}
    else{s.mount(kind,at,h);s.state().ride.v=speed}
    let prev=s.state(),start=prev.pos,peak=0,squeezed=0,jump=0,tunnel=0,where,water=0
    if(dist(start,at)>.05){
      relocated++
      if(all)console.log('relocated',i,kind,fmt(at),fmt(start))
    }
    trials++
    const input={throttle:1,steer,boost:true,drift:i%4===0}
    if(replay>=0)console.log(kind,fps,near?p.name:lane.name,'from',fmt(at),'heading',h.toFixed(2),'steer',steer.toFixed(2),'speed',speed.toFixed(1))
    const note=(fault,n,q)=>{
      if(!n)return
      totals[fault]=(totals[fault]??0)+1
      const msg=[fault,+n.toFixed(3),i,kind,fps,near?p.name:lane.name||lane.id,fmt(at),fmt(q)]
      if(all)console.log(...msg)
      if(!worst[fault]||n>worst[fault][1])worst[fault]=msg
    }
    for(let j=0;j<fps*1.4;j++){
      s.step(1/fps,foot?[Math.sin(h),-Math.cos(h),7]:null,input)
      const q=s.state()
      if(replay>=0)console.log(j,fmt(q.pos),'y',q.y.toFixed(2),'v',(q.ride?.v??q.speed).toFixed(1),'wall',index.inside(...q.pos,.36)?1:0,'wet',index.wet(...q.pos)?1:0,'lane',index.nearest(...q.pos)?.d.toFixed(1))
      frames++
      jump=Math.max(jump,q.y-prev.y)
      if(index.wet(...q.pos)&&q.y<.3){
        const hit=index.nearest(...q.pos)
        if((!hit||hit.d>hit.lane.w/2)&&!q.water&&!q.airborne&&!q.ride?.flooding&&!q.ride?.wading)water++
      }
      // Test the volume the walker occupies, including during a jump.
      // Vehicles still have to clear the footprint of every low wall.
      const y=q.ride?0:q.y,y0=prev.ride?0:prev.y
      for(const [x,z,r] of !foot&&!q.ride?[[...q.pos,.4]]:points(q)){
        if(!index.inside(x,z,Math.max(0,r-.025),null,y))continue
        let lo=0,hi=r
        for(let n=0;n<6;n++){
          const mid=(lo+hi)/2
          if(index.inside(x,z,mid,null,y))hi=mid
          else lo=mid
        }
        // Report mapped squeezes separately. The wall at the actual
        // lane centre must be at least this close (25 mm tolerance).
        const lane=r<=.4&&index.nearest(x,z,l=>Number.isFinite(cost[l.from]))
        if(lane&&lane.d<(foot?.45:.3)&&index.inside(lane.lane.a[0]+lane.t*lane.lane.dx,lane.lane.a[1]+lane.t*lane.lane.dz,lo+.025,null,y))
          squeezed=Math.max(squeezed,r-lo)
        else if(r-lo>peak){peak=r-lo;where=[x,z,y]}
      }
      // A chord crossing solid material with both endpoints outside.
      if(!index.inside(...q.pos,0,null,y)&&!index.inside(...prev.pos,0,null,y0)){
        const n=Math.ceil(dist(q.pos,prev.pos)/.09)
        for(let k=1;k<n;k++)if(index.inside(...q.pos.map((x,i)=>x+(prev.pos[i]-x)*k/n),0,null,y+(y0-y)*k/n)){tunnel++;break}
      }
      const stopped=!foot&&q.speed<.05&&dist(q.pos,prev.pos)<.001
      prev=q
      if(stopped&&j>fps*.35)break
    }
    note('squeeze',squeezed,prev.pos);note('penetration',peak,where);note('crossing',tunnel,prev.pos);note('rise',jump>.43?jump:0,prev.pos);note('wet',water,prev.pos)
    if(dist(start,prev.pos)<.3){
      for(let j=0;j<fps*2;j++)s.step(1/fps,foot?[-Math.sin(h),Math.cos(h),7]:null,{throttle:-1})
      prev=s.state()
      if(dist(start,prev.pos)<.3){
        // The reverse can end at the starting point even after travelling
        // metres in both directions. Keep that flag, then try a three-point
        // turn and report separately whether this is a genuine trap.
        note('reverseFailed',1,prev.pos)
        let far=0
        turn:for(const side of [-1,1,-1,1])for(let j=0;j<fps*2;j++){
          s.step(1/fps,foot?[Math.cos(h)*side,Math.sin(h)*side,7]:null,{throttle:side,steer:side})
          prev=s.state()
          far=Math.max(far,dist(start,prev.pos))
          if(far>3)break turn
        }
        console.log('recovery',i,kind,'reached',far.toFixed(2),'m from start')
        note('stuck',far<1?1:0,prev.pos)
      }
    }
    if(!foot&&!prev.ride)assert(s.events.some(([kind])=>kind==='flooded'),'driver lost vehicle without flooding')
    if(!foot&&prev.ride){
      prev.ride.v=0
      if(s.dismount()){
        exits++
        const q=s.state().pos
        note('badExit',index.inside(...q,.32)||points(prev).some(([x,z,r])=>dist([x,z],q)<r+.3)?1:0,q)
      }
    }
  }
  console.log({seed,trials,frames,exits,relocated,totals},worst)
  if(replay>=0)return
  // Block every door including ones directly on a lane. A fallback
  // must also clear the vehicle the player is about to park.
  let blocked=0,attempts=0
  for(let i=0;i<120;i++){
    const l=index.lane(Math.floor(rand()*index.laneCount)),h=Math.atan2(l.dx,-l.dz)
    if(l.w<3||margin(data,...l.a)<50||index.inside(...l.a,2))continue
    const [x,z]=l.a
    s.abandon();s.obstacles=()=>[];s.mount('taxi',[x,z],h)
    const row=[-1,0,1].map(k=>[x+Math.sin(h)*k*1.8,z-Math.cos(h)*k*1.8,1.65])
    s.obstacles=()=>row
    attempts++
    if(!s.dismount()||row.some(a=>dist(a,s.state().pos)<a[2]+.39))blocked++
  }
  console.log({attempts,blocked})
  s.abandon();s.obstacles=()=>[]
  // No renderer needed to park an actual prop. Both wheels should be
  // solid to a walker; the side of the saddle must stay accessible.
  const yard=props(null,{},null,data,index,false,{})
  let wheels=0
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=5000+10*i,z=1047
    yard.park('moto',x,z,a)
    for(const k of [-1,1]){
      const u=x+k*1.16*Math.sin(a),v=z+k*1.16*Math.cos(a)
      if(!yard.near(u,v).some(([X,Z,r])=>Math.hypot(X-u,Z-v)<r+.4))wheels++
    }
  }
  console.log('missed wheel contacts',wheels,'of 24')
  let shoves=0,through=0
  compoundSolids(([a,b])=>{
    const d=dist(a,b)
    if(shoves>=100||d<5||margin(data,...a)<40)return
    const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,u=(b[1]-a[1])/d,v=(a[0]-b[0])/d
    const start=[x+u*.7,z+v*.7]
    s.visit(start)
    if(dist(s.state().pos,start)>.01)return
    shoves++;s.nudge(-u*1.75,-v*1.75)
    const [X,Z]=s.state().pos
    if((X-x)*u+(Z-z)*v<0){
      if(!through||all)console.log('wall crossed',fmt(start),fmt([X,Z]))
      through++
    }
  })
  // Fixed points taken from the geometry, independent of solid outlines.
  const frame=(x,z,a)=>(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
  const airport=frame(4692.52,655.67,Math.atan2(1245.8,3073.84)),palace=frame(1261,839.5,.229)
  const targets=lake?lakeTargets:[palace(222,48),palace(222,-48),airport(115,-190),airport(116,15),airport(112,110),
    airport(149.5,-78.4),airport(156.7,-81),airport(106,-230),airport(135,-90),[484,442],[705,447],[697,695],[481,650]]
  if(!lake)for(const p of [[480,447],[711,453],[697,699],[482,655]])assert(!index.inside(...p),'ghost plinth at '+fmt(p))
  if(!lake)for(const v of [-11.5,9.5])targets.push(frame(4433,537,-.44)(6,v))
  // Both gatehouse paths and the mission bends must have physical
  // clearance even without the walker's allowance for tight lanes.
  if(!lake)for(const [id,r] of [[102801,.4],[103494,.4],[55864,1],[55865,1],[107181,.4],[107180,.4],[49606,.4],[140337,.38],[140339,.38],[140340,.38]]){
    const {a,dx,dz,d2}=index.lane(id),n=Math.ceil(Math.sqrt(d2)*10)
    for(let j=0;j<=n;j++){
      const x=a[0]+dx*j/n,z=a[1]+dz*j/n
      assert(!index.inside(x,z,r),'blocked lane '+id+' at '+fmt([x,z]))
    }
  }
  // Both former temple centres now lie in the paved courts of the mapped
  // models. The shrines must block, the old points must stand open and dry.
  if(lake)for(const p of [[-1475,238],[1543,-3114]]){
    assert(index.raised(...p)>.4&&!index.column(...p)&&!index.inside(...p),'blocked temple court '+fmt(p))
  }
  const missed=targets.filter(p=>!index.inside(...p))
  console.log({shoves,through,targets:targets.length,missed:missed.map(fmt)})
  if(lake)climbs(s)
  const steps=frame(11872.83,3830.82,.347)
  if(!lake)for(const fps of [15,30,60,120]){
    s.visit(steps(0,13))
    for(let j=0;j<fps*7;j++)s.step(1/fps,[Math.sin(.347),-Math.cos(.347),2])
    console.log('Nyatapola ascent',fps,fmt(s.state().pos),s.state().y.toFixed(2))
    assert(s.state().y>6.9,'stalled on Nyatapola stairs at '+fps)
  }
  // Check an actual descent, including the touchdown state and dismount.
  for(const fps of [15,120]){
    s.mount('heli',lake?[749,1367]:[4910,790],0,9)
    for(let j=0;j<fps*6;j++)s.step(1/fps,null,{climb:-1})
    assert(s.state().ride.landed&&s.dismount(),'helicopter landing at airport '+fps)
  }
  if(!focus)assert(trials>1000&&attempts>5)
  assert(!totals.penetration,'over 25 mm inside a wall beyond mapped clearance')
  assert(!totals.wet,'entered open water without wading, swimming or flooding')
  assert(!totals.stuck,'unable to steer or walk out after straight reverse failed')
  assert(!totals.badExit&&!totals.crossing&&!totals.rise,'unsafe exit, crossing or vertical snap')
  assert.equal(missed.length,0,'missing landmark collision')
  assert(shoves>50&&!through,'shoved across garden wall')
  assert.equal(wheels,0,'walked through a parked bike')
  assert.equal(blocked,0,'exited into a parked vehicle')
}
