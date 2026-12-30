import {share} from './quality.js'
import {perimeter} from './places/boudhanath.js'
import {marketNear,marketStalls} from './dressing.js'
import {shopkeepers} from './life-shops.js'
import {accessories} from './life-props.js'
/*city*/import {people as lakePeople} from '../data/pokhara/life.js'
/*end*/
const pi=Math.PI,tau=pi*2
const dist=(p,x,z)=>Math.hypot(x-p[0],z-p[1])
const near=(p,a)=>dist(p,a.x,a.z)
const yaw=(x,z)=>Math.atan2(x,-z)

// Travel in the +x to +z direction, keeping the stupa on the right.
// At Boudha follow the actual wheel gallery, then go around Ajima's roof.
function path(points){
  let length=0
  const segments=points.map(([x,z],i)=>{
    const [a,b]=points[(i+1)%points.length],l=Math.hypot(a-x,b-z)
    const s={x,z,dx:(a-x)/l,dz:(b-z)/l,start:length}
    length+=l
    return s
  })
  function at(s,off=0){
    s=(s+length)%length
    let i=segments.length-1
    while(s<segments[i].start)i--
    const {x,z,dx,dz,start}=segments[i]
    return [x+dx*(s-start)+dz*off,z+dz*(s-start)-dx*off]
  }
  return {length,at}
}
function circuit(place){
  const [x,z]=place.at
  if(place.name==='Boudhanath'){
    const local=(u,v)=>[x+Math.cos(.16)*u-Math.sin(.16)*v,z+Math.sin(.16)*u+Math.cos(.16)*v]
    const ring=[...perimeter].reverse().concat([local(-4.6,-50.4),local(4.6,-50.4)])
    const wall=path(ring)
    return path(Array.from({length:180},(_,i)=>wall.at(wall.length*i/180,1.19)))
  }
  const sway=place.name==='Swayambhunath'
  const shrines=[.18,-.16,.18+pi/2,pi+.02,-pi/2+.08]
  return path(Array.from({length:112},(_,i)=>{
    const a=i*tau/112
    const r=sway?13.92+.80*Math.max(0,...shrines.map(b=>1-93*(1-Math.cos(a-b)))):8.41
    return [x+r*Math.cos(a),z+r*Math.sin(a)]
  }))
}

// Local coordinates in the same frames as Patan's measured plinths.
function restSpots(){
  const seats=[]
  function add(x,z,a,u,v,type,kind,bench=false){
    const c=Math.cos(a),s=Math.sin(a)
    seats.push({x:x+c*u-s*v,z:z+s*u+c*v,yaw:a+pi/2,type,kind,bench})
  }
  add(1596,3560.16,.274,5.59,2.6,'tea','M02')
  add(1574.5,3587.9,.261,7.85,-.64,'read','M03')
  add(1574.5,3587.9,.261,7.85,.73,'phone','M07')
  add(1591.22,3578.08,.268,6.31,.52,'tea','M17')
  add(1573.71,3633.66,.273,7.22,-.66,'talk','M02')
  add(1573.71,3633.66,.273,7.22,.46,'tea','M08')
  add(1611.75,3578.61,.262+pi,1.81,.13,'read','M03',true)
  add(1609.39,3587.35,.262+pi,1.81,.13,'tea','M07',true)
  return seats
}
const seats=restSpots()

export function streetLife(scene,uniforms,index,list,open,play){
  const small=list.length<=32,draw=accessories(scene,uniforms,small)
  const routes=new Map(),reserved=[],balls=[]
/*city*/  let hours=12
/*end*/  let t=0,last=[Infinity,Infinity],night=false,rain=false,dawn=false,refresh=0
  function plan(p,reset,seen){
    const jobs=[]
    let nearestPlace
    for(const place of index.places??[]){
      const d=dist(p,...place.at)
      if(d>place.radius+34)continue
      if(!night){
        for(const seat of place.seats??[])if(near(p,seat)<32)jobs.push(seat)
        for(const points of place.walks??[]){
          if(!routes.has(points))routes.set(points,path(points))
          const route=routes.get(points),n=Math.max(2,Math.round(route.length/(small?29:18)))
          for(let i=0;i<n;i++){
            const start=route.length*(i+.36)/n,[x,z]=route.at(start+.89*t)
            if(dist(p,x,z)<34)jobs.push({x,z,route,start,id:place.name+' walk '+points[0]+' '+i})
          }
        }
        if(!rain)for(const pair of place.passing??[]){
          if(Math.min(...pair.map(q=>dist(p,...q)))>32)continue
          for(const [i,[x,z]] of pair.entries()){
            const [u,v]=pair[1-i]
            jobs.push({x,z,yaw:yaw(u-x,v-z),type:'pass',pair,i})
          }
        }
      }
      if(!nearestPlace||d<dist(p,...nearestPlace.at))nearestPlace=place
      if(!/^(Boudhanath|Swayambhunath|Charumati Stupa)$/.test(place.name)||d>(place.name==='Boudhanath'?88:49))continue
      if(!routes.has(place))routes.set(place,circuit(place))
      const route=routes.get(place)
      // Keep a stable station for each pilgrim over changes of hour.
      // Dawn fills gaps in the procession without moving existing walkers.
      const n=Math.round(route.length/(small?7.5:4.4))
      const close=[]
      for(let j=0;j<n;j++){
        if(night?j%3!==0:!dawn&&j%4===3)continue
        const s=route.length*j/n+.89*t,[x,z]=route.at(s)
        if(dist(p,x,z)>39)continue
        const type=dawn&&j%3===1?'offer':j%3===2?'wheel':'touch'
        close.push({x,z,type,route,start:s-.89*t,kind:j%5===0?'M14':undefined,id:place.name+j})
      }
      close.sort((a,b)=>near(p,a)-near(p,b))
      jobs.push(...close.slice(0,small?6:13))
    }
    for(const s of seats)if(near(p,s)<36&&(!night||s.bench)){
      const level=Math.max(.055,index.level(s.x+.412*Math.sin(s.yaw),s.z-.412*Math.cos(s.yaw)))
      const seat=s.bench?.43:index.level(s.x,s.z)-level
      if(seat>.31&&seat<.56)jobs.push({...s,seat,level})
    }
    for(const place of index.visitorSites??index.places??[]){
      if(!place.visitors||dist(p,...place.at)>place.radius+34)continue
      for(const job of place.visitors)if(near(p,job)<32&&(!night||job.night)&&(job.fixed||open(job.x,job.z)))jobs.push(job)
    }
/*city*/    if(globalThis.POKHARA)for(const [x,z,yaw,type,kind,from,to] of globalThis.pokharaLife?.folk??lakePeople)
      if(hours>=from&&hours<to&&dist(p,x,z)<34&&open(x,z))jobs.push({x,z,yaw,type,kind:kind||undefined})
/*end*/    if(nearestPlace&&!night){
      for(const [x,z] of nearestPlace.stops??[]){
        if(dist(p,x,z)>32)continue
        const [u,v]=nearestPlace.at
        for(const [a,b] of [[1.75,-.78],[-1.48,.82],[.21,1.76]]){
          if(!open(x+a,z+b))continue
          jobs.push({type:dawn?'offer':'photo',x:x+a,z:z+b,yaw:yaw(u-x-a,v-z-b)})
          break
        }
        if(open(x-2.8,z-2.6)&&open(x-1.64,z-2.25)){
          jobs.push({x:x-2.8,z:z-2.6,type:'talk',yaw:1.88},{x:x-1.64,z:z-2.25,type:'talk',yaw:-1.37})
          if(open(x-2.53,z-1.39))jobs.push({x:x-2.53,z:z-1.39,type:'listen',yaw:.37})
        }
      }
    }
    if(!night){
      const stalls=[]
      function place(x,z,u,v,type,seat,level){
        if(dist(p,x,z)>33||!open(x,z)||marketNear(x,z,null,.243))return
        if(level==null){
          const road=index.nearest(x,z)
          if(road?.lane.k>=2&&road.d<road.lane.w*.5+2.14)level=Math.max(.156,index.level(x,z))
        }
        stalls.push({x,z,yaw:yaw(u,v),type,seat:seat?.43:0,stool:seat,level})
      }
      marketStalls(p[0],p[1],s=>{
        if(near(p,s)>34)return
        const low=s.t===7&&s.s%4>=2
        for(const sign of [-1,1]){
          const n=stalls.length
          place(s.x+sign*s.u*.68,s.z+sign*s.v*.68,-sign*s.u,-sign*s.v,low?'sort':s.s%2?'tea':'call',low||s.s%2===1)
          if(stalls.length!==n)break
        }
      })
      for(const s of vendors){
        if(near(p,s)>34||s.fly)continue
        const u=Math.sin(s.turn),v=Math.cos(s.turn),low=s.name==='fruit'||s.name==='flowers'
        const [a,b]=low?[.53,.31]:[s.r+.62,0]
        for(const sign of [-1,1]){
          const n=stalls.length
          place(s.x+v*a*sign-u*b,s.z-u*a*sign-v*b,-v*sign+.4*u,u*sign+.4*v,low?'sort':'call',low,s.y)
          if(n!==stalls.length)break
        }
      }
      shopkeepers(p[0],p[1],({x,z,u,v,seed,either})=>{
        if(dist(p,x,z)>34)return
        if(either){
          if(index.inside(x+u*.62,z+v*.62,.28)){u=-u;v=-v}
          x+=u*.62;z+=v*.62
        }
        place(x,z,u,v,seed%3===1?'tea':'call',seed%3===1)
      })
      stalls.sort((a,b)=>near(p,a)-near(p,b))
      let left=small?3:7
      for(const s of stalls)if(!jobs.some(j=>dist([s.x,s.z],j.x,j.z)<2.5)){
        jobs.push(s)
        if(!--left)break
      }
    }
    // Retain previous assignments as the map streams. Only recycle distant
    // walkers, so a passerby cannot change clothes in front of the camera.
    for(const w of list){
      if(!w.job)continue
      const j=jobs.findIndex(s=>s.id?s.id===w.job.id:s.x===w.job.x&&s.z===w.job.z)
      if(!reset&&!w.sleep&&j>=0){
        w.job=jobs.splice(j,1)[0]
      }else if(w.inTalk&&!reset&&!w.sleep&&dist(p,...w.pos)<5){
        continue // Keep a pilgrim's place while stopped for a conversation.
      }else if(reset||w.sleep||(near(p,w.job)>34||!w.reaction&&(w.job.stool||w.job.route||night))&&!seen(w)){
        w.job=null;w.live=false
      }
    }
    jobs.sort((a,b)=>!!b.fixed-!!a.fixed||!!b.kind-!!a.kind||near(p,a)-near(p,b))
    for(const job of jobs){
      const free=w=>!w.role&&!w.entry&&!w.dead&&!w.fight&&!w.sleep&&!w.job&&(!w.live||dist(p,...w.pos)>18&&!seen(w))&&w.kind!=='M05'&&
        !list.some(o=>o!==w&&o.live&&o.kind===w.kind&&dist(o.pos,job.x,job.z)<25)
      // Every spot draws its own people, or the same four stand at each temple.
      const from=Math.abs(Math.round(job.x*7.3+job.z*13.7))%list.length,others=list.slice(from).concat(list.slice(0,from))
      const w=(job.kind&&others.find(w=>free(w)&&w.kind===job.kind))||
        others.find(w=>free(w)&&!(w.kind==='M08'&&/sort|call|offer/.test(job.type))&&(!job.seat||/^M(?!14|15)/.test(w.kind))&&(job.route||w.kind!=='M14'))
      if(!w)continue
      w.live=w.newPose=true;w.still=!job.route;w.job=job;w.prayerDelay=0
      w.paved=false;w.cross=null;w.kerb=w.jump=w.twist=w.hop=0;w.off2=[0,0]
      w.pos=[job.x,job.z];w.yaw=job.yaw??0
      play(w,job.route?'walk':job.type==='talk'?'talk':'idle',job.route ? .89/w.natural : 1)
    }
    reserved.length=0
    for(const w of list)if(w.job)reserved.push(w)
  }
  let vendors=[]
  function prepare(p,dt,first,hour,goods,seen=()=>false){
    const gone=w=>first||!seen(w)
    t+=dt;refresh-=dt;vendors=goods
/*city*/    hours=hour
/*end*/    const dark=hour<5||hour>=20,early=hour>=5&&hour<8.25
    rain=uniforms.wet?.value>.33
    if(first||night!==dark||dawn!==early||refresh<0||dist(last,...p)>6){
      night=dark;dawn=early;refresh=first?.5:4;last=[...p]
      for(const w of list){
        // A lower level keeps every so many-th place in the crowd empty, once nobody would see them go.
        const porter=w.kind==='M05'&&!goods.some(s=>near(p,s)<32)&&(first||!w.live||dist(p,...w.pos)>30&&gone(w))
        const few=share('people',small),spare=porter||few<1&&(w.rank??w.id)*.618034%1>=few&&(w.sleep||first||!w.live||dist(p,...w.pos)>25&&gone(w))
        w.sleep=!w.role&&!w.entry&&!w.dead&&!w.fight&&(spare||night&&(w.sleep||gone(w))&&(w.rank??w.id)%5<2&&w.kind!=='F05'&&w.kind!=='M14')
        if(w.sleep)w.live=w.root.visible=false
      }
      plan(p,first,seen)
      for(const w of list)if(w.kind==='M14'&&!w.job&&!w.entry&&!w.fight&&!w.dead&&(first||!w.live||dist(p,...w.pos)>30&&gone(w))){
        w.sleep=true;w.live=w.root.visible=false
      }
    }
    balls.length=0
    for(const w of list)if(w.job){
      const j=w.job
      if(w.inTalk){
        if(j.route)w.prayerDelay+=dt
        continue // src/talk turns the person towards the player.
      }
      if(j.pair){
        // Contact, rolling pass, trap, return. Use one clock for both feet
        // and the ball so animation LOD and a streaming reset cannot drift.
        const phase=(t+j.pair[0][0])%4
        j.kick=(phase+4-2*j.i+.5)%4-.5
        const mate=list.find(o=>o!==w&&o.job?.pair===j.pair&&o.live&&!o.sleep)
        if(!mate)j.kick=1
        else if(!j.i){
          const a=phase>=2?mate.pos:w.pos,b=phase>=2?w.pos:mate.pos
          const u=Math.min(1,(phase%2)/1.56),l=dist(a,...b),f=.34/l+(1-.68/l)*u*(1.42-.42*u)
          const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
          balls.push(['football',x,.151+.25*Math.sin(pi*u),z,(z-j.z)*9,0,(j.x-x)*9])
        }
      }
      if(j.route){
        if(w.reaction)w.prayerDelay=(w.prayerDelay||0)+dt
        const s=j.start+(t-(w.prayerDelay||0))*.89
        const [x,z]=j.route.at(s),[u,v]=j.route.at(s+.36)
        w.pos[0]=x;w.pos[1]=z;w.yaw=yaw(u-x,v-z)
      }else w.yaw=j.yaw
    }
  }
  function role(w){
    if(w.inTalk&&!w.job?.seat)return 'talk'
    if(rain&&!w.job?.fixed&&(w.rank??0)%5<3&&!w.job?.seat&&w.kind!=='M05')return 'rain'
    if(w.job)return w.job.type
    if(w.still&&w.kind!=='M05')return ['phone','tea',null,null,null][(w.rank??0)%5]
    return null
  }
  function occupied(x,z){
    for(const w of reserved)if(!w.job?.fixed&&(w.pos[0]-x)**2+(w.pos[1]-z)**2<.31)return true
    return false
  }
  // In crowded places reserve the mobile draw budget for people in the
  // square. Keep far walkers simulated so entering the area stays seamless.
  const distant=(w,d)=>small&&reserved.length>=3&&d>(w.job?32:30)
  return {prepare,draw:list=>draw(list,balls),role,occupied,distant,time:w=>t+w.id*3.727}
}
