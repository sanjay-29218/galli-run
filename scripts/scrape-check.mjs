// A straight, level test lane. Use the session's real steering, tyre
// constraints, mount grace list and contact callback, with no scenery.
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {network} from '../src/navigation.js'
import {within} from '../src/survey.js'
import {newSession} from '../src/session.js'
import {createTraffic} from '../src/traffic.js'
import {BOUNDS} from '../src/vehicle-bounds.js'

export function scrapes(data,index,graph){
  const lane=index.closest(0,0)
  const road={...index,closest:()=>lane,push:(x,z)=>[x,z],inside:()=>false,level:()=>0,raised:()=>null,nearest:()=>null}
  const game=newSession(data,road,graph)
  let failed=0,total=0,dead=0,deeper=0,locked=0
  for(const parked of ['hatch','taxi','bus','jeep']){
    const t=createTraffic(null,{data},null,road,graph,data.nodes,false)
    const b=BOUNDS[parked]
    t.park(parked,0,0,0)
    game.obstacles=(x,z,riding)=>t.near(x,z,[],riding)
    game.contact=t.contact
    function run(kind,degrees,gap,speed,throttle=1){
      const a=BOUNDS[kind],h=degrees*Math.PI/180,side=degrees>0?-1:1
      const extent=h=>Math.abs(Math.sin(h))*a.l+Math.abs(Math.cos(h))*a.w
      const x=side*(b.w+extent(h)+gap)-Math.sin(h)*a.offset
      game.mount(kind,[x,0],h,undefined,{})
      const r=game.state().ride
      r.v=speed
      let min=gap,first,stuck=false,penetrated=false,dist=0
      for(let j=0;j<240;j++){
        game.step(1/60,undefined,{throttle,steer:j||!speed?side:0})
        const [u,v]=r.pos,s=Math.sin(r.heading),c=Math.cos(r.heading)
        const dx=u+s*a.offset,dz=v-c*a.offset+b.offset
        const d=Math.max(Math.abs(dx)-b.w-extent(r.heading),Math.abs(dz)-b.l-Math.abs(c)*a.l-Math.abs(s)*a.w,
          Math.abs(dx*s-dz*c)-a.l-Math.abs(s)*b.w-Math.abs(c)*b.l,
          Math.abs(dx*c+dz*s)-a.w-Math.abs(c)*b.w-Math.abs(s)*b.l)
        if(d<Math.min(0,min)-.000002)penetrated=true
        min=d
        dist=Math.hypot(u-x,v)
        if(!j){first=r.v;stuck=speed>0&&first<speed*.7}
        if(dist>3&&d>.15)break
      }
      total++
      if(stuck)dead++
      if(penetrated)deeper++
      if(dist<=3||min<=.15)locked++
      if(stuck||penetrated||dist<=3||min<=.15){
        if(++failed<=10)console.error({kind,parked,degrees,gap,speed,first,dist,min,penetrated})
      }
    }
    if(parked==='hatch'){
      for(const kind of ['hatch','moto']){
        for(let i=1;i<=9;i++)for(const side of [-1,1])for(let cm=-2;cm<=5;cm++)run(kind,side*i*5,cm/100,0)
        for(const gap of [-.01,.03])for(const throttle of [-1,1])run(kind,0,gap,0,throttle)
      }
    }else for(const kind of ['hatch','moto','gorkha','classic','scooter','cycle','taxi','jeep','sedan','suv'])
      for(const speed of [6,44/3.6])for(const side of [-1,1])for(let i=1;i<=10;i++)for(const gap of [0,.003])run(kind,i*side,gap,speed)
  }
  console.error('Scrapes',{total,dead,deeper,locked,failed})
  if(failed)process.exitCode=1
}
if(import.meta.main){
  const data=valley()
  scrapes(data,cityIndex(data,[]),network(data.nodes,data.roads,within(data)))
}
