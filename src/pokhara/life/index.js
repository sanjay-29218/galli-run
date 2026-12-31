// The life that is only in Pokhara, drawn from the rules in src/pokhara/life/rules.js. A pack of its
// own after Play. Every kind belongs to a scene with a middle and a radius: far from it, a scene costs
// one comparison a picture. Places follow from the clock, so nothing has to be carried on out of sight.
import {Group,Matrix4,Quaternion,Vector3,Euler,Frustum,Sphere} from 'three'
import {rise} from '../../terrain.js'
import {tripWorld} from '../trip-world.js'
import {ways} from '../../../data/pokhara/life-ways.js'
import {spots} from '../../../data/pokhara/life-spots.js'
import {folk} from '../../../data/pokhara/life-folk.js'
import {people} from '../../../data/pokhara/life.js'
import {promenade,passengers,watchers,pilgrims} from './places.js'
import {troupe,stroke} from './troupe.js'
import {kit} from './kit.js'
import {mist,sparks,shade,cafeAir} from './air.js'
import * as R from './rules.js'
const {sin,cos,PI,hypot,min,max,floor}=Math,tau=PI*2
const hash=n=>{const s=sin(n*127.1+311.7)*43758.5453;return s-floor(s)}
const shirts=[0x9c3b34,0x3f6f9a,0x3f7f5a,0xc99a3a,0xd9d2c0,0x7a4a7c,0xb8603a,0x4a5a86,0x2f8a8a,0xa0506a]
const saris=[0xa3243e,0xb86837,0x236e6a,0x622f59,0xc2503f]
const shirt=i=>shirts[floor(hash(i*3.3)*shirts.length)],sari=i=>saris[floor(hash(i*2.7)*saris.length)]
export async function pokharaLife({scene,models,lit,skin,index,data,small,camera,pace,warm}){
  const group=new Group();group.name='pokhara-life';group.matrixAutoUpdate=group.matrixWorldAutoUpdate=false
  const uniforms=skin.uniforms,trip=tripWorld(data,index),{water}=trip
  // An instance across the lake shares a draw with the one beside us.
  // Cull each one as it goes into the batch, never out of the simulation.
  const shot=new Frustum(),clip=new Matrix4(),bounds=new Sphere()
  const inView=(sphere,matrix)=>shot.intersectsSphere(bounds.copy(sphere).applyMatrix4(matrix))
  const things=kit(group,skin,small,inView);await pace()
  for(const n of things.names){things.make(n);await pace()}
  const cast=await troupe(group,models,lit,small,pace,inView),spots3=shade(group,small?40:90)
  // ---- What stays the same all day: lines, flights, banks of mist.
  const lane=R.track(R.lane,{closed:true,soft:true}),rounds=R.rounds.map(r=>R.track(r,{closed:true,soft:true})),walk=R.track(promenade)
  const hills=Object.entries(ways).map(([name,w])=>({name,line:R.track(w),box:w.reduce((b,[x,z])=>[min(b[0],x),min(b[1],z),max(b[2],x),max(b[3],z)],[1e9,1e9,-1e9,-1e9])}))
  await pace()
  const ground=(x,z)=>rise(x,z)+index.level(x,z)
  const flights=[R.flight(ground,0),R.flight(ground,1)],{count:wings,round:cycle}=R.circuit(...flights);await pace()
  const banks=[]
  for(let i=0;banks.length<(small?26:64)&&i<900;i++){
    const x=-3300+2650*hash(i+.3),z=-1750+2500*hash(i*1.7+4)
    if(water(x,z)&&water(x+30,z)&&water(x-30,z)&&water(x,z+25)&&water(x,z-25))banks.push([x,z,48+70*hash(i*2.9),hash(i*5.1)])
  }
  const veil=mist(group,uniforms,banks),flies=sparks(group,uniforms,small?40:110)
  const supper=index.places.flatMap(p=>p.supper??[])
  const air=cafeAir(group,uniforms,index.places,small)
  const woods=data.shapes.filter(([kind,r])=>kind===2&&r.length>=8).map(([,r])=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<r.length;i+=2){a=min(a,r[i]);c=max(c,r[i]);b=min(b,r[i+1]);d=max(d,r[i+1])}return {r,a:a*.1,b:b*.1,c:c*.1,d:d*.1}})
  await pace()
  await warm(group);scene.add(group)

  // ---- Small helpers without garbage.
  const m=new Matrix4(),part=new Matrix4(),local=new Matrix4(),pos=new Vector3(),one=new Vector3(1,1,1),size=new Vector3(),q=new Quaternion(),e=new Euler(),down=new Vector3(0,-1,0),dir=new Vector3(),way=[0,0,0],g={},v={}
  const place=(x,y,z,h,roll=0,pitch=0,s=1,out=m)=>out.compose(pos.set(x,y,z),q.setFromEuler(e.set(-pitch,PI-h,roll,'YXZ')),size.setScalar(s))
  // Something fastened to `m`: at x, y, z in its frame, turned by `a` round the upright.
  const on=(x,y,z,a=0,sx=1,sy=sx,sz=sx,tilt=0)=>part.multiplyMatrices(m,local.compose(pos.set(x,y,z),q.setFromEuler(e.set(tilt,a,0,'YXZ')),size.set(sx,sy,sz)))
  const eye=new Vector3(),ahead=new Vector3()
  let from=0,T=(Date.now()/1000)%86400,first=true,hour=12,sky={rain:0,cloud:0,fog:0},gust=0,today=false,turn=0,last=-1,told=0,calling=0,player=[0,0]
  const off=(x,y,z)=>{pos.set(x-eye.x,y-eye.y,z-eye.z);from=pos.length();return from}
  const seen=(x,y,z,r,most)=>{const d=off(x,y,z);return d<most&&(d<r+4||pos.dot(ahead)>-r)}
  // Nobody comes or goes before one's eyes: that happens far off or behind one's back.
  // Keys are numbers, for no picture should make strings: a thousand for each kind, a place in it.
  const FERRY=1e3,TOUR=2e3,NET=3e3,WALK=4e3,HIKE=2e4,MULE=4e4,WING=5e3,FLOCK=6e3,POST=7e3,HERD=8e3,STILL=9e3,ROUND=1e4
  const state=new Map()
  function there(key,want,near=60){
    const now=state.get(key)
    if(now===undefined||first||now!==want&&(from>near||pos.dot(ahead)<-3)){state.set(key,want);return want}
    return now
  }
  // The hours change slowly: looked up twice a second, not for each of them in every picture.
  const shares={},kinds=Object.keys(R.hours);let due=0
  function look(dt){if((due-=dt)>0&&!first)return;due=.5;for(const k of kinds)shares[k]=R.share(k,hour,sky)}
  const out=(kind,i,n)=>shares[kind]>(i+.5)/n*.94+.02
  const held=new Map(),events=[],bodies=[],boats=[]
  const wait=(key,dt)=>held.set(key,(held.get(key)??0)+dt)
  const late=key=>held.get(key)??0
  const solid=(x,z,r)=>{if((x-player[0])**2+(z-player[1])**2<900)bodies.push(x,z,r)}
  function person(kind,act,phase,x,y,z,h,dye,{shadow=true,distance=1}={}){
    if(!cast.put(kind,act,phase,place(x,y,z,h),dye,from*distance))return false
    if(shadow&&from<45)spots3.put(x,y,z,.42)
    return true
  }
  // ---- Boats. `m` holds the hull while its people and things are put in.
  function hull(i,x,z,h,rock){
    const bob=.03*sin(T*1.1+i*2)*(1+rock),roll=(.022+.05*rock)*sin(T*1.7+i),pitch=(.012+.035*rock)*sin(T*1.25+i*1.4)
    place(x,R.FLOAT+bob,z,h,roll,pitch)
    boats.push(x,z,h)
    return things.put(from<85?'hull'+i%3:'hullFar',m)
  }
  function rower(i,u,moving){
    on(0,0,-1.5);cast.put('M02',moving?'row':'sit',moving?u:T*.1+i,part,shirt(i+40),from)
    if(from>120)return
    if(moving){
      const [a,b]=stroke(u)
      dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      local.compose(pos.set(a[0],a[1],a[2]-1.5),q.setFromUnitVectors(down,dir),one);things.put('paddle',part.multiplyMatrices(m,local))
    }else{on(.3,.36,-1.1,0,1,1,1,-1.5);things.put('paddle',part)}
  }
  const benches=[-.54,.48,1.44]
  function guests(i,n,praying){
    for(let k=0;k<n;k++){
      const woman=(i+k)%2===0,kind=praying&&woman?'F14':woman?'F08':'M08',z=benches[k]
      on((k%2?.12:-.1),0,z)
      // No jacket without its passenger, when the crowd is full.
      if(cast.put(kind,praying&&woman?'offer':'sit',T*.09+k*.37+i,part,kind==='F14'?sari(i*3+k):shirt(i*5+k),from)&&from<70){on((k%2?.12:-.1),.63,z+.035);things.put('vest',part);if(praying&&woman){on(k%2?.12:-.1,.585,z+.34);things.put('plate',part)}}
    }
  }
  function wash(x,z,h,speed,u){
    const w=globalThis.galliWater
    if(!w||from>60)return
    w.stir(x+sin(h)*1.4,z-cos(h)*1.4,{radius:.85,power:.05+.1*speed,vx:sin(h)*speed,vz:-cos(h)*speed})
    if(sin(u*tau)>.4)w.stir(x+cos(h)*.75-sin(h)*1.1,z+sin(h)*.75+cos(h)*1.1,{radius:.26,power:.2})
  }
  const jetty=R.track(pilgrims)
  function lakeBoats(dt){
    const rock=min(1,gust+.5*sky.rain),hurry=1+.5*gust,ferries=small?3:4,turnaround=R.ferryRound(lane)
    for(let i=0;i<ferries;i++){
      const key=FERRY+i,t=T-late(key)+turnaround*i/ferries,f=R.ferry(lane,t)
      lane.at(f.s,0,way);const [x,z,h]=way
      if(!seen(x,0,z,5,650))continue
      if(!there(key,out('ferries',i,ferries),190))continue
      const moving=f.berth<0
      if(moving&&from<60&&R.waits(x,z,h,player,8.5,3.4))wait(key,dt)
      const u=(T-late(key))*.42+i*.3,n=floor(t/turnaround),some=out('pilgrims',i,ferries)
      if(!hull(i,x,z,h,rock))continue
      rower(i,u,moving)
      // At the ghat those who come back walk ashore, then the next ones come along the jetty.
      const come=f.berth===0&&f.wait<.98,back=f.berth===0?0:3
      if(!come&&(moving||f.berth===1)&&some)guests(i+(n&3)*7,back,f.berth!==1&&f.out===true||f.berth===1)
      if(moving)wash(x,z,h,R.PACE.ferry,u)
      if(come&&some&&from<110)for(let k=0;k<3;k++){
        const leaving=f.wait<.46,s=leaving?f.wait*R.DWELL*1.35+k*1.5-3:(.98-f.wait)*R.DWELL*1.35-k*1.5+1.5
        if(s<0||s>jetty.length)continue
        jetty.at(s,(k-1)*.35,way);const woman=k%2===0,j=i*3+k+n*5+(leaving?0:7)
        off(way[0],1,way[1]);person(woman?'F14':'M08','walk',T*.9+k*.4,way[0],rise(way[0],way[1])+max(.05,index.raised(way[0],way[1])??.35),way[1],way[2]+(leaving?0:PI),woman?sari(j):shirt(j))
        solid(way[0],way[1],.24)
      }
    }
    // Slow rounds with two or three sightseers under orange jackets.
    for(let r=0;r<rounds.length;r++)for(let i=0,line=rounds[r],n=small?2:r===1?4:3;i<n;i++){
      const id=r*4+i,key=TOUR+id,s=(T-late(key))*R.PACE.tour*hurry+line.length*i/n
      line.at(s,0,way);const [x,z,h]=way
      if(!seen(x,0,z,5,650)||!there(key,out('tours',id%5,5),190))continue
      if(from<60&&R.waits(x,z,h,player,8.5,3.4)){wait(key,dt*hurry)}
      if(!hull(id+4,x,z,h,rock))continue
      const u=(T-late(key))*.34*hurry+i*.27;rower(id+9,u,true);guests(id+3,2+id%2,false);wash(x,z,h,R.PACE.tour,u)
    }
    for(let i=0;i<R.nets.length;i++){
      const net=R.nets[i],x=net[0],z=net[1],h=net[2]
      if(!seen(x,0,z,5,520)||!there(NET+i,out('fishers',i,R.nets.length),170))continue
      const a=h+.25*sin(T*.03+i),X=x+1.5*sin(T*.017+i),Z=z+1.5*cos(T*.021+i),u=T*.055+i*.31,k=u-floor(u)
      if(!hull(i+17,X,Z,a,rock))continue
      on(0,.02,.95);cast.put('M02','net',u,part,shirt(i+60),from)
      if(from>150)continue
      on(-.05,.0,.1);things.put('basket',part)
      // The net: a bundle in the hands, out in a wide ring, then down.
      if(k<.33){on(-.2,.72,1.2,0,.13,1.1,.13);things.put('net',part)}
      else if(k<.56){const f=(k-.33)/.23,w=.3+1.75*min(1,f*1.7),y=1.35+1.1*f-2.5*f*f;on(.05,y,2+3.2*f,0,w,.9-.5*f,w);things.put('net',part);if(f>.93&&from<80)globalThis.galliWater?.stir(X+sin(a)*5,Z-cos(a)*5,{radius:1.7,power:.35,spray:.4})}
      else{const f=(k-.56)/.44;on(.02,.5*f,5.1-3.6*f,0,1.9-1.65*f,.25+f*.5,1.9-1.65*f);if(f>.12)things.put('net',part)}
    }
  }
  // ---- Along the lake on foot.
  // Some people go only as far as the cafés and garden, others the whole way to the ghat.
  const garden=R.track(promenade.filter(([,z])=>z>=-206&&z<=-6))
  const shore=[
    {kind:'joggers',line:walk,offset:500,n:small?3:6,pace:2.7,act:'jog',who:['M08','F08']},
    {kind:'walkers',line:walk,offset:0,n:small?11:24,pace:1.12,act:'walk',who:['M02','F14','M08','F08','M02']},
    {kind:'walkers',line:garden,offset:200,n:small?6:14,pace:.94,act:'walk',who:['F08','M08','F14','M02']},
    {kind:'diners',line:R.track(promenade.filter(([,z])=>z>=-206&&z<=-74)),offset:300,n:11,pace:1.01,act:'walk',who:['F08','M08','F14','M02']},
    {kind:'diners',line:R.track(promenade.filter(([,z])=>z>=-6)),offset:600,n:11,pace:1.05,act:'walk',who:['F14','M08','M02','F08']}
  ]
  // Use the existing lower detail poses sooner in the supper crowd.
  const friends=['M08','F14','F08','M02'],crowd={distance:1.92}
  // Only the ghat group wears the jackets. Draw all four paints in one
  // batch and use the existing daily attendance and weather ramps.
  const quay={distance:3.4},lightQuay={distance:5.1}
  const vests=[null,[1,.43,.13],[.13,.57,.55],[.16,.26,.41],[.26,.26,.28]]
  function onshore(list,short,evening){
    const n=short?(evening?4:8):globalThis.galliLevel===1?(evening?8:12):list.length
    const offset=evening?800:700
    for(let i=0;i<n;i++){
      const [x,z,h,jacket]=list[i],key=WALK+offset+i
      if(!seen(x,1,z,2,short?29:42)){state.delete(key);continue}
      if(!there(key,out(evening?'diners':'walkers',i,n),32))continue
      // The pose batches skip Three's frustum culling. Don't keep a row
      // of people just outside both sides of the camera in those batches.
      if(from>9&&pos.dot(ahead)<from*.28)continue
      const k=friends[(i+offset/100)%4],dye=k==='F14'?sari(i+11):shirt(i+offset)
      if(!person(k,'stand',T*.14+i*.57,x,ground(x,z),z,h,dye,short||globalThis.galliLevel===1?lightQuay:quay))continue
      solid(x,z,.25)
      if(jacket&&from<31){
        const [r,g,b]=vests[jacket]
        on(0,k[0]==='F'?1.16:1.23,.024,0,1.03,1.08,1.04)
        things.put('shoreVest',part,r,g,b)
      }
    }
  }
  function strollers(dt){
    const short=small||globalThis.galliLevel===0
    const cafe=eye.x>-1360&&eye.x< -1160&&eye.z>-275&&eye.z<0
    const field=eye.x>-1360&&eye.x< -1160&&eye.z>-71&&eye.z<250
    if(field&&eye.z>88){
      onshore(passengers,short,false)
      onshore(watchers,short,true)
    }
    if(cafe)for(let i=0,n=short?min(6,supper.length):supper.length;i<n;i++){
      const [x,z,h]=supper[i],key=WALK+400+i
      if(!seen(x,1,z,2,short?32:57)){state.delete(key);continue}
      if(!there(key,out('diners',i,n),33))continue
      const kind=friends[i%4],dye=kind==='F14'?sari(i+5):shirt(i+61)
      if(person(kind,'stand',T*.13+i*.38,x,ground(x,z)+.032,z,h,dye,crowd))solid(x,z,.25)
    }
    for(const {kind,line,offset,n:count,pace,act,who} of shore){
      const dinner=kind==='diners'
      if(dinner&&!(offset===600?field:cafe))continue
      const n=dinner&&short?4:count
      for(let i=0;i<n;i++){
        const key=WALK+offset+i,speed=pace*(.9+.2*hash(i+n)),s=(T-late(key))*speed+2*line.length*(i+.5*hash(i*7))/n
        R.patrol(line,s,R.walkSide(i),way);const [x,z,h]=way
        if(!seen(x,1,z,2,dinner?short?34:62:small?70:130)){if(dinner)state.delete(key);continue}
        if(!there(key,out(kind,(i*5)%n,n)))continue
        const k=who[i%who.length],stop=from<30&&R.waits(x,z,h,player,1.7,.65)
        if(stop)wait(key,dt)
        const phase=stop?T*.2+i:(T-late(key))*(act==='jog'?1.32:.93)+i*.31
        const seed=dinner?i+offset:i,dye=k==='F14'?sari(seed):shirt(seed+n)
        if(person(k,stop?'stand':act,phase,x,ground(x,z),z,h,dye,dinner?crowd:undefined))solid(x,z,.25)
      }
    }
  }
  // ---- The paths up to Sarangkot and the pagoda.
  function hikers(dt){
    for(let w=0;w<hills.length;w++){
      const {line,box}=hills[w]
      if(eye.x<box[0]-170||eye.x>box[2]+170||eye.z<box[1]-170||eye.z>box[3]+170)continue
      const round=2*line.length,slope=(x,z,h)=>(rise(x+sin(h),z-cos(h))-rise(x-sin(h),z+cos(h)))*.5
      // Pairs of trekkers, now and then a porter ahead of them.
      const n=floor(line.length/230)
      for(let i=0;i<n;i++){
        const key=HIKE+w*2000+i*4,s=(T-late(key))*.95+round*i/n
        for(let k=0;k<3;k++){
          const load=k===2;if(load&&i%2)continue
          R.patrol(line,s+(load?9:-k*2.1),.34+.1*k,way);const [x,z,h]=way
          if(!seen(x,rise(x,z)+1,z,2,small?80:150)||!there(key+k,out(load?'porters':'trekkers',i,n)))continue
          if(k===0&&from<30&&R.waits(x,z,h,player,2,.7))wait(key,dt)
          const kind=load?'M02':(i+k)%2?'F08':'M08',y=ground(x,z)
          if(!person(kind,'walk',(T-late(key))*.82+k*.4+i*.2,x,y,z,h,shirt(i*3+k)))continue
          solid(x,z,.28)
          on(0,load?1.12:1.2,load?-.1:-.13,0,1,1,1,load?.16:0);things.put(load?'doko':'pack',part)
        }
      }
      // A mule train with its man behind: bells first, then the plumes.
      const trains=max(1,floor(line.length/1300))
      for(let i=0;i<trains;i++){
        const key=MULE+w*2000+i*10,s=(T-late(key))*.86+round*(i+.43)/trains,five=small?3:5
        for(let k=0;k<=five;k++){
          R.patrol(line,s-k*3.1,.12*sin(k*2.3),way);const [x,z,h]=way
          if(!seen(x,rise(x,z)+1,z,2.5,170)||!there(key+k,out('mules',i,trains),90))continue
          if(k===0&&from<30&&R.waits(x,z,h,player,3,.9))wait(key,dt)
          const y=ground(x,z),step=(T-late(key))*5.1+k*1.9
          if(k===five){person('M02','walk',(T-late(key))*.8,x,y,z,h,shirt(i+80));solid(x,z,.28);continue}
          const tilt=slope(x,z,h)
          place(x,y+.02*sin(step*2),z,h,.015*sin(step),Math.atan(tilt));if(!things.put('mule',m,.85+.3*hash(k+i*5),.85+.27*hash(k+i*5),.85+.24*hash(k+i*5)))continue
          for(const [j,[a,b]] of [[.17,.42],[-.17,.42],[.17,-.5],[-.17,-.5]].entries()){on(a,.91,b,0,1,1,1,.38*sin(step+[0,PI,PI*1.1,.1*PI][j]));things.put('hoof',part)}
          if(from<45)spots3.put(x,y,z,.85)
          solid(x+.5*sin(h),z-.5*cos(h),.42);solid(x-.4*sin(h),z+.4*cos(h),.42)
          if(k===0&&from<60&&T-told>1.15){told=T;events.push(['chime',x,z,.34])}
        }
      }
    }
  }
  // ---- Paragliders: one after the other from Sarangkot down to the meadow.
  function gliders(){
    for(let i=0;i<wings;i++){
      const t=(T+i*R.GAP)%cycle,key=WING+i,f=flights[i%2],want=out('gliders',i%4,4);R.glider(f,t,g)
      const s=t-R.BEFORE-R.RUN-f.end
      if(g.phase==='wait'&&t<24){ // over from the jeeps, side by side
        const u=(24-t)*1.25,h=f.heading,sx=f.start[0]-sin(h)*27,sz=f.start[1]+cos(h)*27,a=R.bearing([-1706,-3772],[sx,sz])
        for(let k=0;k<2;k++){const x=sx-sin(a)*u+k*.8*cos(a),z=sz+cos(a)*u+k*.8*sin(a);if(seen(x,rise(x,z),z,3,260)&&there(key,want,900)){person(k?'F08':'M08','walk',T*.95+k*.5,x,ground(x,z),z,a,shirt(i*2+k));solid(x,z,.3)}}
        continue
      }
      if(g.phase==='down'&&s>6){
        const u=(s-6)*1.15,a=R.bearing(f.touch,[-1716,-1300.5]);if(u>R.far(f.touch,[-1716,-1300.5]))continue
        for(let k=0;k<2;k++){
          const x=f.touch[0]+sin(a)*u+k*.8*cos(a),z=f.touch[1]-cos(a)*u+k*.8*sin(a);if(!seen(x,rise(x,z),z,3,260)||!there(key,want,900))continue
          person(k?'F08':'M08','walk',T*.95+k*.5,x,ground(x,z),z,a,shirt(i*2+k));solid(x,z,.3)
          if(!k){on(0,1.15,-.28,0,.8);things.put('bundle',part)}
        }
        continue
      }
      const y=g.y??ground(g.x,g.z)
      if(!seen(g.x,y+4,g.z,12,3800))continue
      // Whoever is still up when the light or the weather goes is lost sight of, never over one's head.
      if(!there(key,want,900))continue
      const flying=g.phase==='air',c=g.canopy
      place(g.x,y,g.z,g.heading,g.roll,flying?.04:0)
      if(c>.03){
        on(0,0,-3*(1-c),0,.55+.45*c,max(.03,c),1)
        things.put(from<260?'canopy'+i%3:'canopyFar',part)
      }
      if(from>700)continue
      const act=flying?null:g.phase==='run'?'jog':'stand'
      for(const [k,who] of ['M08','F08'].entries()){
        on(k?.04:0,0,flying?0:k?.35:-.35);cast.put(who,act??(k?'guest':'pilot'),flying?g.brake*1.4:T*(act==='jog'?1.3:.15)+k*.5,part,shirt(i*2+k),from)
        if(from<90){flying?on(0,k?1.47:1.6,k?.2:-.38):on(0,1.755,k?.39:-.31);things.put('helmet',part,...k?[1,.85,.3]:[1,1,1])}
      }
      if(from<160&&flying){on(0,0,0);things.put('harness',part)}
    }
  }
  const flock=(kind,line,s,y,spread,n,flap,tint,scale)=>{
    for(let i=0;i<n;i++){
      const arm=(i+1)>>1,side=i%2?1:-1
      line.at(s-arm*spread,side*arm*spread*.72,way);const [x,z,h]=way,Y=y+.35*sin(T*.9+i)
      if(!seen(x,Y,z,1,520)||!there(FLOCK+(kind==='egrets'?100:200)+i,out(kind,i%3,3),200))continue
      const beat=sin(T*flap+i*1.3)
      place(x,Y+.05*beat,z,h,0,0,scale);if(!things.put('bird',m,tint,tint,tint))return
      for(let w=1;w>-2;w-=2){part.multiplyMatrices(m,local.compose(pos.set(.05*w,.04,.04),q.setFromEuler(e.set(0,0,w*(.12+.62*beat))),size.set(w,1,1)));things.put('wing',part,tint,tint,tint)}
    }
  }
  const summit=rise(...R.core)
  function birds(){
    const n=small?4:9
    if(seen(R.core[0],summit+280,R.core[1],420,2600))for(let i=0;i<n;i++){
      R.soaring(i,T,v);const y=summit+v.above
      if(!seen(v.x,y,v.z,3,1700)||!there(FLOCK+i,out('vultures',i,n),500))continue
      place(v.x,y,v.z,v.heading,v.roll,0,1.25*v.scale);things.put('vulture',m,v.scale<1?1.35:1,v.scale<1?1.1:1,v.scale<1?.85:1)
    }
    // Two lines over the lake: egrets to and from their roost, cormorants low over the water.
    const lap=homeward.length+260,morning=hour<12,s=(T*8.2)%lap
    if(hour>4.8&&hour<19.2){
      flock('egrets',homeward,morning?homeward.length-s:s,15,1.7,small?5:9,7.2,1,1)
      flock('cormorants',skimming,(T*9.4)%(skimming.length),1.15,1.5,small?3:5,14,.1,.85)
    }
    for(let i=0;i<posts.length;i++){
      const x=posts[i][0],z=posts[i][1],h=posts[i][2]
      if(!seen(x,1,z,1,120)||!there(POST+i,out('cormorants',i,posts.length),45))continue
      place(x,posts[i][3],z,h+.25*sin(T*.2+i));things.put('dryer',m)
    }
  }
  const homeward=R.track(R.roost,{soft:true,step:4}),skimming=R.track(R.low,{closed:true,soft:true,step:4})
  // The mooring posts of Barahi Ghat (src/pokhara/places/dock.js), with their heads .95 m and more over the water.
  const posts=[[-1329.4,171.6],[-1329.4,164.4],[-1326.2,175.4],[-1322.6,192],[-1318,204.4],[-1321.6,161]].map(([x,z],i)=>[x,z,1.2+i*.9,.94+.25*(k=>k-floor(k))(sin(x*127.1+311.7)*43758.5453)])
  // Buffaloes in the shallows below the Bhainsi Ghat, a few metres out, an egret on the broadest back.
  const herd=[]
  for(let i=0,a=0;herd.length<(small?4:8)&&a<400;a++){
    const [cx,cz]=[[-1283,34],[-1322,-292],[-1300,-196]][a%3],x=cx-7*hash(a*1.3),z=cz+13*(hash(a*2.1)-.5)
    if(water(x,z)&&water(x+2,z)&&water(x-2,z)&&water(x,z+2)&&water(x,z-2)&&!index.inside(x,z,1.6)&&!herd.some(h=>hypot(h[0]-x,h[1]-z)<3.1))herd.push([x,z,hash(a*4.4)*tau,i++])
  }
  function wallow(){
    for(const [x,z,h,i] of herd){
      if(!seen(x,0,z,2,190)||!there(HERD+i,out('wading',i,herd.length),70))continue
      const a=h+.3*sin(T*.05+i),y=.03+.025*sin(T*.7+i);place(x,y,z,a,.02*sin(T*.6+i));things.put('wader',m)
      solid(x,z,.8);if(from<40&&sin(T*.5+i*2)>.985)globalThis.galliWater?.stir(x+sin(a)*1.6,z-cos(a)*1.6,{radius:.5,power:.12})
      if(i%3===0&&from<90){on(.04,.56,-.35,.9);things.put('bird',part);m.copy(part);for(let w=1;w>-2;w-=2){local.compose(pos.set(.05*w,.03,.03),q.setFromEuler(e.set(0,0,-1.35*w)),size.set(w,1,1));things.put('wing',part.multiplyMatrices(m,local))}}
    }
  }
  // ---- What stands on the ground: [kind of the hours, thing, its radius for whoever walks].
  const fixed=[]
  for(const [kind,list] of Object.entries(spots))for(const [i,[x,z,h]] of list.entries())fixed.push({id:fixed.length,kind,i,n:list.length,x,z,h,y:ground(x,z)})
  const yogis=[[0,0],[-1.5,1.6],[1.5,1.6],[-1.6,-1.5],[1.6,-1.5]]
  function still(){
    for(const f of fixed){
      const {kind,i,x,z,h,y}=f
      if(!seen(x,y+1,z,4,kind==='fires'?320:150)||!there(STILL+f.id,out(kind,0,2),70))continue
      const cosh=cos(h),sinh=sin(h),at=(u,w)=>{way[0]=x-u*cosh+w*sinh;way[1]=z-u*sinh-w*cosh;return way} // u to the left, w ahead
      if(kind==='yoga'){
        // Everyone holds a pose for eight seconds, the teacher faces the others.
        const u=T/8,k=floor(u),hold=(k+R.smooth(u-k,.62,1))/6
        for(const [j,[a,b]] of yogis.entries()){at(a,b);const Y=ground(way[0],way[1]);place(way[0],Y+.01,way[1],h);things.put('mat',m,[1,.55,1.3,.8,1.1][j],[1,1.1,.6,.8,.7][j],1)
          person(j%2?'F08':j===0?'F08':'M08','yoga',hold-(j?.004*j:0),way[0],Y+.02,way[1],j?h:h+PI,shirt(i*7+j));solid(way[0],way[1],.4)}
        continue
      }
      place(x,y,z,h)
      if(kind==='fires'){
        things.put('fire',m);if(from<60)spots3.put(x,y,z,.9);solid(x,z,.62)
        for(let j=0;j<3;j++){const t=T*(5+j)+j*2+i,s=.72+.3*sin(t)*sin(t*.37+1);place(x+.09*sin(j*2.1),y,z+.09*cos(j*2.1),T*.4+j*2,.1*sin(t*.6),0,1);part.copy(m).multiply(local.makeScale(.95-.15*j,s,.95-.15*j));things.put('flame',part)}
        const play=out('guitars',i,5),people=small?4:7
        for(let j=0;j<people;j++){
          const a=h+1+j*tau/7*.93,r=j===0?1.75:1.95+.2*hash(j+i),X=x+r*sin(a),Z=z-r*cos(a),Y=ground(X,Z),turn=a+PI
          off(X,Y,Z)
          if(!there(ROUND+i*10+j,j===0?play:out('fires',j,people),45))continue
          if(j===0){place(X,Y,Z,turn);things.put('stool',m);things.put('guitar',m);person('M08','guitar',T*1.55,X,Y,Z,turn,shirt(i+90))}
          else{const clap=play&&sin(T*.11+j*1.7+i)>.35;person(j%2?'F08':'M08',clap?'clap':'ground',clap?T*.78+j*.02:T*.07+j*.3,X,Y,Z,turn,shirt(i*9+j))}
          solid(X,Z,.36)
        }
        continue
      }
      const thing={corn:'corn',bicycles:'bicycles',stalls:'stalls',beads:'beads'}[kind]
      things.put(thing,m)
      if(kind==='corn'){
        on(0,0,-.02,0,1,.86,1);things.put('stool',part);person('F14','fan',T*1.5+i,x,y,z,h,sari(i+2));place(x,y,z,h)
        on(-.2+.13*sin((T*1.5+i)*tau),.52,.5,.25*sin((T*1.5+i)*tau),1);things.put('fan',part);solid(x,z,.75)
        // Coal glows up under the fan.
        if(from<45)spots3.put(x,y,z,.9)
      }else if(kind==='beads'){
        for(let j=0;j<2;j++){at(j?.55:-.5,-.1);place(way[0],y,way[1],h);const Y=y;things.put('stool',m);on(0,.36,0);things.put('apron',part);person('F14','beads',T*.55+j*.4+i,way[0],Y,way[1],h+(j?-.2:.2),[0x33475e,0x4a2f3a][j]);solid(way[0],way[1],.4)}
      }else if(kind==='stalls'){
        at(1.2,1);person(i%2?'M02':'F14','stand',T*.11+i,way[0],y,way[1],h,i%2?shirt(i):sari(i));solid(x,z,.95);solid(x-cosh*.8,z-sinh*.8,.5);solid(x+cosh*.8,z+sinh*.8,.5);if(from<45)spots3.put(x,y,z,1.4)
      }else{
        at(-2.35,.5);person('M08','stand',T*.09+i,way[0],y,way[1],h,shirt(i+20));for(const u of [-1.5,-.5,.5,1.5])solid(x-u*cosh,z-u*sinh,.72)
      }
    }
  }
  // ---- Fireflies near the player, only where the map has woods.
  let gone=[1e9,1e9]
  function wood(x,z){for(const {r,a,b,c,d} of woods)if(x>a&&x<c&&z>b&&z<d){let w=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]*.1>z)!==(r[j+1]*.1>z)&&x<r[i]*.1+(z-r[i+1]*.1)*(r[j]-r[i])/(r[j+1]-r[i+1]))w=!w;if(w)return true}return false}
  function glow(day){
    const v=R.fireflies(hour,day,sky)
    if(v>.02&&hypot(eye.x-gone[0],eye.z-gone[1])>14){
      gone=[eye.x,eye.z];const list=[],step=6.5,n=small?6:8
      for(let i=-n;i<=n&&list.length<110;i++)for(let j=-n;j<=n;j++){
        const a=floor(eye.x/step)+i,b=floor(eye.z/step)+j,s=hash(a*17.3+b*5.1),x=(a+hash(s*9))*step,z=(b+hash(s*23))*step
        if(s<.62&&wood(x,z)&&!index.inside(x,z,.4))list.push([x,.7+1.9*hash(s*41),z,s])
      }
      flies.places(list)
    }
    flies.set(v)
  }
  // ---- Gusts run over the water as dark patches; the boats rock with them.
  let puff=0
  function gusts(dt){
    if(gust<.05||(puff-=dt)>0)return
    puff=.09
    const w=R.wind(T,sky,gust),a=T*1.7,x=eye.x+(12+34*hash(floor(a*7)))*sin(a*2.4),z=eye.z+(12+34*hash(floor(a*5)))*cos(a*3.1)
    if(water(x,z))globalThis.galliWater?.stir(x,z,{radius:2.4,power:.05*w,vx:.7*w,vz:.45*w})
  }
  // What the men at the ghats call out. Said, not sung: a line on the screen, at most every forty seconds.
  const calls=['Dai, didi! Boat? One hour, thousand rupees. Life jacket free!','डुङ्गा, डुङ्गा! Tal Barahi, a hundred rupees, there and back.','The wind sleeps in the morning. Best hour for the lake, hajur.','Barahi Mai is waiting, hajur. Flowers here, boat there!']
  const crying=[[-1290,182],[-1292.4,-292]]
  function call(dt){
    if((calling-=dt)>0)return
    for(const [i,p] of crying.entries())if(hypot(p[0]-player[0],p[1]-player[1])<15&&shares.ferries>.6){calling=42+20*hash(T);const n=floor(hash(floor(T)+i)*calls.length);events.push(['boatman',...p,calls[gust>.3?2:n===2&&hour>10?0:n]]);return}
    calling=1
  }
  // ---- Thunder in the afternoon. `base` is the weather the player has chosen.
  let base=null,stormed=false
  function thunder(lighting,alone){
    base??={rain:sky.rain,cloud:sky.cloud,fog:sky.fog}
    const step=hour-last
    if(last>=0&&last<14.4&&hour>=14.4&&step<1){today=alone&&R.stormy(day,turn++);if(base.rain>.05||base.fog>.5)today=false}
    if(step>1||step<-.02&&step>-20)today=false
    if(last>=0&&Math.abs(step)>.4&&Math.abs(step)<23.6)first=true
    last=hour
    const s=R.storm(hour,today)
    gust=max(s.gust,.55*sky.rain)
    if(today&&(s.cloud>0||s.rain>0)){lighting.setWeather({cloud:max(base.cloud,s.cloud),rain:s.rain,fog:max(base.fog,.22*s.rain)});stormed=true}
    else if(stormed){lighting.setWeather(base);stormed=false}
  }
  let day=96
  function update(focus,dt,lighting,alone=true){
    const now=lighting.clock();hour=now.hour;sky=now;day=now.day??96
    dt=min(dt,.25);T+=dt;player=focus
    thunder(lighting,alone);look(dt)
    eye.copy(camera.position);camera.getWorldDirection(ahead)
    shot.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    things.begin();cast.begin();spots3.begin();bodies.length=boats.length=0
    const {lie,lift}=R.morning(hour,sky),lake=eye.x>-4300&&eye.x<500&&eye.z>-2900&&eye.z<1700
    veil.set(lake?lie:0,lift);glow(day)
    air(eye,shares.diners)
    if(lake){lakeBoats(dt);strollers(dt);wallow();gusts(dt);call(dt)}
    hikers(dt)
    if(eye.x>-5200&&eye.x<1500&&eye.z>-7200&&eye.z<2400){gliders();birds()}
    still()
    things.end();cast.end();spots3.end();first=false
  }
  return {
    update,group,
    // Places of the city's own crowd (src/life.js), students and travellers among them.
    folk:[...people,...folk],
    // The player chose a weather: it stays, no cloud of ours over it today.
    fair({rain=base?.rain??0,cloud=base?.cloud??.13,fog=base?.fog??0}){base={rain,cloud,fog};today=stormed=false},
    // For whoever walks or rides: [x, z, radius].
    near(x,z,hits){for(let i=0;i<bodies.length;i+=3)if((bodies[i]-x)**2+(bodies[i+1]-z)**2<36)hits.push([bodies[i],bodies[i+1],bodies[i+2]]);return hits},
    // Is there a hull at this point of the water?
    afloat(x,z){
      for(let i=0;i<boats.length;i+=3){
        const dx=x-boats[i],dz=z-boats[i+1];if(dx*dx+dz*dz>11)continue
        const h=boats[i+2],l=dx*sin(h)-dz*cos(h),s=dx*cos(h)+dz*sin(h)
        if(Math.abs(l)<3.1&&Math.abs(s)<.72*(1-Math.abs(l/3.1)**2.8)+.1)return true
      }
      return false
    },
    events(){return events.length?events.splice(0):events},
    jump(){first=true},storm(on=true){today=on;turn++},get inside(){return {T,hour,gust,today,boats:boats.length/3,bodies:bodies.length/3,states:state.size}}
  }
}
