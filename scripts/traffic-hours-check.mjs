import {lake} from './ground.mjs'
import assert from 'node:assert/strict'
import {sites as kathmandu} from './traffic-kerbs.mjs'
import {kerbs} from './pokhara/sites.mjs'
import {valley} from './load.mjs'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
import {createTraffic} from '../src/traffic.js'
import {oldTown} from '../src/towns.js'
import {choose,NAMES} from '../src/quality.js'

// The densities asked for are those of Kathmandu; quieter Pokhara must only never stand still or run dry.
const sites=lake?kerbs:kathmandu,first=Object.keys(sites)[0]
const data=valley(),index=cityIndex(data,places),graph=network(data.nodes,data.roads,within(data))
// Default 57° vertical chase lens, 16:9, 4.7 m behind the player.
// Test the sightline at driver height. Skip the short camera cutaway.
function seen(c,p,yaw){
  const dx=c.x-p[0],dz=c.z-p[1],fx=Math.sin(yaw),fz=-Math.cos(yaw)
  const ahead=dx*fx+dz*fz+4.7
  if(dx*dx+dz*dz>100**2||ahead<=0||Math.abs(dx*fz-dz*fx)>ahead*Math.tan(57*Math.PI/360)*16/9+c.w)return false
  const dist=Math.hypot(dx,dz)
  for(let d=1;d<dist;d+=1.5)if(index.inside(p[0]+dx*d/dist,p[1]+dz*d/dist,0))return false
  return true
}
function watch(name,hour,level,seconds=180,small=false,yaw=0){
  const p=sites[name][Math.round(yaw*2/Math.PI)],who={kind:'walk',pos:p,heading:yaw}
  assert(!index.onRoad(...p,0,true),name+" observer standing in traffic")
  globalThis.galliLevel=level;choose(NAMES[level])
  const traffic=createTraffic(null,{data},null,index,graph,data.nodes,small)
  const fps=15,stops=new Map(),counts=[]
  let waiting=[],released=false
  let empty=0,dry=0,worst=0,peak=0,bikes=0,total=0
  // Enter the junction from the starting square.
  for(let i=0;i<3*fps;i++)traffic.update(lake?[1200,-1500]:[-250,240],0,1/fps,null,null,hour)
  for(let i=1;i<=seconds*fps;i++){
    traffic.update(p,yaw,1/fps,who,null,hour)
    if(i===1&&hour===9.25&&level===2){
      waiting=traffic.inspect().filter(c=>c.atSignal&&c.speed===0)
      if(!lake)assert(waiting.length>=4,name+' missing standing queue')
      if(!lake)assert(waiting.some(c=>c.bike),name+' no filtering bikes')
      for(const a of waiting)for(const b of waiting){
        if(a===b||a.kind!==b.kind||a.fx*b.fx+a.fz*b.fz<.85)continue
        const x=b.x-a.x,z=b.z-a.z
        assert(Math.abs(x*a.fz-z*a.fx)>5||Math.abs(x*a.fx+z*a.fz)>a.l+b.l+2,
          name+' repeated '+a.kind+' in adjacent queue positions')
      }
    }
    if(!released&&i<=fps*35)released=waiting.some(c=>c.speed>1)
    let active=0,near=0
    for(const c of traffic.inspect()){
      if(c.parked)continue
      if(i%fps===0&&seen(c,p,yaw))near++
      active++
      total++;if(c.bike)bikes++
      // Ignore only actual signal waits. Test progress independently of AI timers.
      const last=stops.get(c.id)
      if(!last||c.atSignal||Math.hypot(c.x-last.x,c.z-last.z)>=1)stops.set(c.id,{x:c.x,z:c.z,t:i})
      else worst=Math.max(worst,(i-last.t)/fps)
    }
    if(i%fps===0){counts.push(near);empty=near<3?empty+1:0;dry=Math.max(dry,empty)}
    peak=Math.max(peak,active)
  }
  const mean=counts.reduce((a,b)=>a+b,0)/counts.length
  console.log(name,hour,level,small?'phone':'desktop',{yaw,peak,mean,worst,dry,arrival:counts[2]})

  if(waiting.length)assert(released,name+' no departure on the next phase')
  if(hour===9.25&&level===2)assert(worst<20,'circular wait in the central box')
  assert(worst<=40,name+' stationary for '+worst+' seconds')
  return {peak,mean,dry,bikeShare:bikes/total,arrival:counts[2]}
}

const avg=samples=>samples.reduce((sum,s)=>sum+s.mean,0)/samples.length
const day=[],night=[],morning=[]
for(const name of Object.keys(sites)){
  if(process.argv[2]&&process.argv[2]!==name)continue
  const rush=[]
  for(let i=0;i<4;i++){
    const yaw=i*Math.PI/2
    const sample=watch(name,9.25,2,180,false,yaw)
    assert(sample.mean>=(lake?2:6),name+' '+i+' has too few vehicles')
    assert(sample.dry<=(lake?60:10),name+' '+i+' below three vehicles for '+sample.dry+' s')
    assert(sample.arrival>=(lake?1:5),name+' not filled within three seconds')
    assert(sample.bikeShare>=.3&&sample.bikeShare<=(lake?.7:.6),name+' bike share '+sample.bikeShare)
    rush.push(sample);morning.push(sample)
    day.push(watch(name,13,2,90,false,yaw))
    night.push(watch(name,23,2,90,false,yaw))
  }
  assert(avg(rush)>=(lake?4:12),name+' rush-hour approach mean '+avg(rush))
}
console.log('Mean visible by day and night',avg(day),avg(night))
assert(avg(day)>=avg(morning)*.45&&avg(day)<=avg(morning)*.85)
assert(avg(night)>=(lake?1:4)&&avg(night)<=9)
assert.equal(watch(first,17.5,1,40).peak,48)
assert.equal(watch(first,17.5,2,40).peak,110)
assert.equal(watch(first,17.5,3,40).peak,140)
assert(watch(first,17.5,0,40).peak<45)
assert(watch(first,17.5,2,40,true).peak<=16)

// Two cars meet on a single lane. The older car has a bay behind it.
// Give the pair both arrival orders so a tie-break by ID cannot mask a jam.
for(const order of [[1,-1],[-1,1]]){
  const traffic=createTraffic(null,{data},null,{...index,lanesIn:()=>[]},graph,data.nodes,false)
  const cars=order.map(side=>{
    const heading=side===1?0:Math.PI
    const path=Array.from({length:80},(_,i)=>({
      x:side===1?Math.max(0,20-i)*.6:0,z:side*(2.65+(20-i)*.85),
      heading,fx:0,fz:-side,limit:5
    }))
    path.gates=[]
    return Object.assign(traffic.park('sedan',0,side*2.65,heading),
      {path,parked:false,pace:1,gap:1.5,gate:0,i:20,mark:20,wait:2})
  })
  traffic.update([0,0],0,1/30)
  assert((cars[order.indexOf(1)].retreat??Infinity)<16,'back into the nearest passing bay')
  assert(cars[order.indexOf(-1)].retreat==null,'only one driver should reverse')
}

// A bike enters a tight turn too fast for a single frame at cruising speed.
{
  const traffic=createTraffic(null,{data},null,{...index,lanesIn:()=>[]},graph,data.nodes,false)
  const path=Array.from({length:36},(_,i)=>{
    const heading=(i-18)*.34
    return {x:2.5*(1-Math.cos(heading)),z:-2.5*Math.sin(heading),heading,
      fx:Math.sin(heading),fz:-Math.cos(heading),limit:7}
  })
  path.gates=[]
  const bike=Object.assign(traffic.park('moto',0,0,0),
    {path,parked:false,pace:1,gap:1,gate:0,i:18,mark:18,speed:7})
  traffic.update([0,0],0,1/30)
  assert(bike.i>18&&Math.abs(bike.heading)*30<=2.4,'bike must slow through the bend')
}

// Freight on the central approaches used to trap taxis between two tippers.
{
  const traffic=createTraffic(null,{data},null,index,graph,data.nodes,false)
  choose('high')
  for(let i=0;i<600*15;i++){
    traffic.update(lake?[1430,-1500]:[437,660],0,1/15,null)
    for(const c of traffic.inspect())if(c.kind==='tipper')
      assert(lake?!oldTown(c.x,c.z):Math.hypot(c.x+60,c.z+40)>950,'tipper in the central lanes')
  }
}
