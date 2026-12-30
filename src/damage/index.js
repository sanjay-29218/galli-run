// Damage in the game: who carries which wound, what is seen and heard of it, and mending.
// The rules are in rules.js, the picture in shader.js. Loaded with the vehicles after Play.
import {fresh,hit,scrape,thump,soil,wear,damaged,broken,price,mend,side,corner,HIT} from './rules.js'
import {SLOTS,fill,rideWear} from './shader.js'
import {tyreMarks} from './marks.js'
import {looseBits} from './bits.js'
import {BOUNDS} from '../vehicle-bounds.js'
import {BIKES} from '../ride.js'
import {CARS} from '../car.js'
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
const WORKSHOP=16,CALL=9 // metres to a workshop's front; seconds until a mechanic is there
const cash=n=>'Rs '+n.toLocaleString('en')
const sizes={}
// Half length and width of the shell, and what else the rules want to know.
function sizeOf(kind){
  if(sizes[kind])return sizes[kind]
  const b=BOUNDS[kind]
  if(!b)return null
  const c=CARS[kind],k=BIKES[kind]
  const base=(c?.wheelbase??1.28)/2,track=c?b.w*.82:0
  return sizes[kind]={l:b.l,w:b.w,offset:b.offset,height:c?.height??1.1,wheel:c?.wheel??k?.wheel??.31,big:!!c?.big&&c.mass>5000,
    bike:!c,pedal:(k?.family??kind)==='cycle'||kind==='rickshaw',electric:kind==='tempo'||kind==='electric',mass:c?.mass??(k?.mass??150)+75,base,track,
    // [to the left, ahead, corner]
    wheels:c?[[track,base,0],[-track,base,1],[track,-base,2],[-track,-base,3]]:[[0,base,0],[0,-base,2]]}
}
// (x,z) on the map seen from a vehicle: to its left, and ahead.
const local=(p,h,x,z)=>{const s=Math.sin(h),c=Math.cos(h),dx=x-p[0],dz=z-p[1];return [-(dx*c+dz*s),dx*s-dz*c]}
const world=(p,h,x,z)=>{const s=Math.sin(h),c=Math.cos(h);return [p[0]-c*x+s*z,p[1]-s*x-c*z]}

export function damage(T,{lit,receive,terrainVertex,terrainUniforms,index,fx,cars,small,workshops,people}){
  const level=(x,z)=>(index.tyreLevel??index.level)(x,z)
  const marks=tyreMarks(T,{terrainVertex,terrainUniforms,time:lit.time,level,small})
  const bits=looseBits(T,{receive,lit,level,small})
  const group=new T.Group();group.add(marks.mesh,bits.group);group.matrixAutoUpdate=false
  // {w, kind, k, slot, car, ride, x, z, h, colour}: at most eight, the player's always among them.
  const known=[],hanging=[]
  let mine=null,last=null,kit=null,searching=null,seeds=1,clock=0,sweep=0,shops=null,near=null,look=0,called=0,told='',smokes=0,sparks=0,rough=0,knock=0,wasLevel=0,phase=0,lastPos=null,worn=0
  const play=(name,o)=>kit?.audio.play(name,o)
  const paintOf=e=>e.ride?.fleet?.colour??e.car?.colour??e.colour??0x8f979b
  function forget(e){
    known.splice(known.indexOf(e),1)
    if(e.car)delete e.car.wound
    if(e.ride){delete e.ride.wound;delete e.ride.wear}
    if(e===mine)mine=null
  }
  function enter(kind,{ride,car}){
    const k=sizeOf(kind)
    if(!k)return null
    if(known.length===SLOTS){
      // The one furthest away gives up its place; it is whole again when one comes back.
      let far=null,d=-1
      for(const e of known)if(e!==mine){const v=lastPos?(e.x-lastPos[0])**2+(e.z-lastPos[1])**2:0;if(v>d){d=v;far=e}}
      forget(far)
    }
    let slot=1
    while(known.some(e=>e.slot===slot))slot++
    const e={w:fresh(seeds++),kind,k,slot,x:0,z:0,h:0,colour:car?.colour,shown:-1}
    // The way back to the vehicle stays out of copies and JSON.
    Object.defineProperties(e,{ride:{value:ride,writable:true},car:{value:car,writable:true}})
    known.push(e)
    if(ride){ride.wound=e;mine=e}
    if(car)car.wound=e
    return e
  }
  const own=ride=>ride.wound??enter(ride.kind,{ride})
  // Where the shell touches something. Cars first: their side is known exactly; then walls,
  // felt from twelve points round the shell.
  function touch(ride,k){
    const p=ride.pos,h=ride.heading
    let best=null,d=.3
    for(const c of cars()){
      if(Math.abs(c.x-p[0])>k.l+c.l+.6||Math.abs(c.z-p[1])>k.l+c.l+.6)continue
      for(let i=0;i<24;i++){
        // Corners and edges of mine against his, then of his against mine.
        const [ex,ez]=edge(i%12),mineFirst=i<12,k2=c.hull??c
        const [x,z]=mineFirst?world(p,h,ex*k.w,ez*k.l+k.offset):world([c.x,c.z],c.heading,ex*k2.w,ez*k2.l+(k2.offset??0))
        const [u,v]=mineFirst?local([c.x,c.z],c.heading,x,z):local(p,h,x,z)
        const out=mineFirst?Math.max(Math.abs(u)-k2.w,Math.abs(v-(k2.offset??0))-k2.l):Math.max(Math.abs(u)-k.w,Math.abs(v-k.offset)-k.l)
        if(out<d-.001){d=out;best={x,z,car:c}}
      }
    }
    if(best)return best
    let n=0,x=0,z=0
    for(let i=0;i<12;i++){
      const [ex,ez]=edge(i),[u,v]=world(p,h,ex*k.w,ez*k.l+k.offset),q=index.push(u,v,.26)
      const deep=q?Math.hypot(q[0]-u,q[1]-v):.3
      if(deep>.02){n+=deep;x+=u*deep;z+=v*deep}
    }
    return n?{x:x/n,z:z/n}:null
  }
  const edge=i=>[[-1,1],[-.35,1],[.35,1],[1,1],[1,.4],[1,-.4],[1,-1],[.35,-1],[-.35,-1],[-1,-1],[-1,-.4],[-1,.4]][i]
  function tell(e,news,x,z,y,speed){
    const p=clip(speed/16,.2,1),loud=e===mine?1:.7
    for(const [what,s,state] of news){
      if(what==='glass'){
        play('glass',{gain:loud*(state===2?1:.45)})
        if(state===2){const v=e.h,s2=Math.sin(v)*speed*.3;bits.scatter(x,y+.95,z,small?4:9,0xcfe5e6,s2,-Math.cos(v)*speed*.3,.05);fx.burst(x,y+1,z,.5*p,'glass')}
      }
      if(what==='lamp'){play('glass',{gain:.3*loud});bits.scatter(x,y+.6,z,3,s<2?0xe8eeee:0xb0241c,0,0,.055)}
      if(what==='bumper'&&state===2)loose(e,s)
    }
    if(speed>5)bits.scatter(x,y+.45,z,Math.round(2+4*p),e.k.bike?0x24262a:paintOf(e),0,0,.1)
    if(e===mine&&e.ride){
      const said=news.find(n=>n[0]==='tyre')?e.k.bike?'Flat tyre! Easy on the bars.':'Flat tyre! It pulls to the '+(news.find(n=>n[0]==='tyre')[1]%2?'right':'left')+'.':
        news.some(n=>n[0]==='steam')?(e.k.electric?'The motor sounds unwell.':'The radiator is leaking.'):null
      if(said&&!kit?.quiet)kit?.notify(said+(kit.touch?'':' 8 calls a mechanic.'),3400)
      if(news.some(n=>n[0]==='tyre'))play('kick',{gain:.8})
    }
  }
  function bumperPose(e,end){
    const {k,w}=e,z=end?-(k.l-.12):k.l-.12,p=[e.x,e.z],wide=k.w*1.9
    // It hangs by the bracket away from the blow and swings with the road.
    const sideways=w.hits.find(h=>(h.z>0)===!end)?.x>0?1:-1
    const droop=sideways*(.20+.035*Math.sin(clock*13+e.slot)*clip(Math.abs(e.speed??0)/6,.1,1))
    const [x,zz]=world(p,e.h,0,z)
    return {x,z:zz,y:(e.y??0)+Math.max(.24,k.height*.21)-.09,turn:Math.PI-e.h+(end?Math.PI:0),droop:end?-droop:droop,width:wide,hex:paintOf(e)}
  }
  function loose(e,end){
    const b=bumperPose(e,end),v=(e.speed??0)*.45
    bits.drop({...b,vx:Math.sin(e.h)*v,vz:-Math.cos(e.h)*v,vy:1.4,rx:0,spin:5,still:false})
    play('bump',{gain:.8})
  }
  function follow(e){
    const r=e.ride,c=e.car
    if(r){e.x=r.pos[0];e.z=r.pos[1];e.h=r.heading;e.speed=r.v}
    else if(c){e.x=c.x;e.z=c.z;e.h=c.heading;e.speed=c.speed;e.y=c.y??0}
  }
  // A blow at a point of the map, pushed along (u,v): on the vehicle of this entry.
  function blow(e,x,z,u,v,speed){
    follow(e)
    const [a,b]=local([e.x,e.z],e.h,x,z),s=Math.sin(e.h),c=Math.cos(e.h)
    const at={x:a,z:b,nx:-(u*c+v*s),nz:u*s-v*c,speed,y:e.k.big?.95:.62}
    const n=Math.hypot(at.nx,at.nz)
    if(n>.01){at.nx/=n;at.nz/=n}else at.nx=at.nz=0
    const news=hit(e.w,e.k,at)
    tell(e,news,x,z,e.y??0,speed)
    return news
  }
  // Told of every step of the player's vehicle, after walls and traffic have had their say.
  function contact(ride,pos,h,result){
    if(ride.type==='air')return
    const k=sizeOf(ride.kind)
    if(!k)return
    const speed=result.crash
    if(speed>HIT&&clock>knock){
      const at=touch(ride,k)
      if(!at)return
      knock=clock+.35
      crash(ride,k,at,speed)
    }else if(Math.abs(ride.v)>2.5&&(ride.grind>2.5||speed>.15&&speed<=HIT||shoved(ride,pos))){
      if(k.pedal||ride.rub||(phase=(phase+1)%3)!==0)return
      const at=touch(ride,k)
      if(!at)return
      ride.rub={x:at.x,z:at.z,v:Math.max(ride.grind??0,Math.abs(ride.v)),car:at.car}
    }
  }
  // Held off its course by a wall it slides along: it went somewhere else than it was heading.
  function shoved(ride,[x,z]){
    const dx=ride.pos[0]-x,dz=ride.pos[1]-z
    return Math.abs(dx*Math.cos(ride.course)+dz*Math.sin(ride.course))>.028*Math.hypot(dx,dz)+1e-4
  }
  function crash(ride,k,at,speed){
    const e=own(ride)
    if(!e||k.pedal&&speed<6)return
    const c=at.car,k2=c&&sizeOf(c.kind)
    // Both feel it, the lighter one more.
    const share=k2?clip(2*k2.mass/(k.mass+k2.mass),.45,1.35):1
    const u=ride.pos[0]-at.x,v=ride.pos[1]-at.z
    blow(e,at.x,at.z,u,v,speed*share)
    if(k2&&!k2.pedal){
      const o=c.wound??enter(c.kind,{car:c})
      if(o)blow(o,at.x,at.z,c.x-at.x,c.z-at.z,speed*(2-share))
    }
  }
  // Traffic ran into the player.
  function struck(speed,car){
    const ride=mine?.ride??last
    if(!ride||!car||clock<knock)return
    const k=sizeOf(ride.kind),at=k&&touch(ride,k)
    if(!at)return
    knock=clock+.35;at.car??=car
    crash(ride,k,at,Math.min(18,speed+Math.abs(ride.v)*.3))
  }
  // Keeps wounds with their vehicle while it changes hands: driven, parked, taken again.
  function track(ride){
    if(ride!==last){
      if(ride&&ride.type!=='air'){
        const [x,z]=ride.pos
        const e=known.find(e=>e.kind===ride.kind&&!e.ride&&Math.hypot(e.x-x,e.z-z)<(e.car&&cars().includes(e.car)?.6:7))??
          (last&&last.kind===ride.kind&&last.fleet===ride.fleet?known.find(e=>e.ride===last):null)
        if(e){if(e.car)delete e.car.wound;e.car=null;e.colour=paintOf(e);e.ride=ride;e.driven=-1;ride.wound=e;mine=e}
        else mine=null
      }
      for(const e of [...known])if(e.ride&&e.ride!==ride){
        const c=cars().find(c=>c.parked&&c.kind===e.kind&&!c.wound&&Math.hypot(c.x-e.x,c.z-e.z)<2.5)
        e.colour=paintOf(e);delete e.ride.wear;e.ride=null
        if(e===mine)mine=null
        if(!damaged(e.w)&&e.w.mud<.1){forget(e);continue}
        if(c){e.car=c;c.wound=e}
      }
      called=0;last=ride;marks.lift()
    }
    if((sweep-=1)<0){
      sweep=40
      const now=cars()
      for(const e of [...known])if(e.car&&!now.includes(e.car))forget(e)
    }
  }
  const night=()=>lit.night?.value??0
  function vapour(e,dt){
    const {w,k}=e,hot=w.engine
    if(hot<(k.electric?.68:.3)||k.pedal||lastPos&&(e.x-lastPos[0])**2+(e.z-lastPos[1])**2>65**2)return
    e.puff=(e.puff??0)+dt*(1.5+6*hot)*(e===mine?1:.6)*(Q()<.6?.6:1)
    if(e.puff<1)return
    e.puff%=1
    const ahead=/^(bus|private|micro)$/.test(e.kind)?k.l*.92:k.bike?.12:k.l*.72,[x,z]=world([e.x,e.z],e.h,(Math.random()-.5)*k.w*.7,ahead)
    const dark=hot>.68&&(k.electric||Math.random()<.55),v=(e.speed??0)*.35,n=night()>.5
    fx.puff({x,z,y:(e.y??0)+(k.bike?.5:k.big?1.2:.86),vx:Math.sin(e.h)*v+.25,vz:-Math.cos(e.h)*v,vy:1.1+Math.random()*.7,age:0,end:1.1+Math.random()*.9,
      dust:true,size:.28+.34*Math.random()+.2*hot,colour:dark?(n?0x17171a:0x3b3937):n?0x5b626c:0xe9eded})
  }
  function spray(x,y,z,vx,vz,n){
    for(let i=0;i<n;i++)fx.puff({x,z,y:y+Math.random()*.08,vx:vx*(.3+.5*Math.random())+(Math.random()-.5)*2.4,vz:vz*(.3+.5*Math.random())+(Math.random()-.5)*2.4,
      vy:.6+Math.random()*2.4,age:0,end:.2+Math.random()*.3,dust:false,size:.009+.008*Math.random(),colour:Math.random()<.4?0xffe08a:0xff9a2c})
  }
  function drive(ride,s,dt){
    const k=sizeOf(ride.kind),v=Math.abs(ride.v),moved=v*dt,y=s.y
    let e=ride.wound??null
    if(e)e.y=y
    const loose=!!ride.loose,wet=ride.wet??0
    // Scraping along a wall or a flank.
    if(ride.rub){
      const {x,z,v:along,car}=ride.rub;ride.rub=null
      e=own(ride)
      if(e){
        const [a,b]=local(ride.pos,ride.heading,x,z)
        scrape(e.w,side(k,a,b),moved*1.6)
        const o=car&&sizeOf(car.kind)&&!sizeOf(car.kind).pedal&&along>5?car.wound??enter(car.kind,{car}):null
        if(o){follow(o);const [a2,b2]=local([car.x,car.z],car.heading,x,z);scrape(o.w,side(o.k,a2,b2),moved)}
        const dx=Math.sin(ride.course)*ride.v,dz=-Math.cos(ride.course)*ride.v
        sparks+=dt*Math.min(60,along*6)
        const n=Math.floor(sparks);sparks-=n
        if(n&&along>4)spray(x,y+.45,z,dx,dz,Math.min(5,n))
        if(clock>smokes){smokes=clock+.42;play('skidGravel',{gain:clip(along*.045,.15,.6)})}
      }
    }
    // Rubber: the rear wheels in a slide, all four under hard braking, the driven ones spinning.
    const skid=ride.skid??0,lock=ride.braking&&v>7&&(ride.stopping??0)>.8?.4:0
    const s1=Math.sin(ride.heading),c1=Math.cos(ride.heading),flat=e?.w.tyres
    for(let j=0;j<k.wheels.length;j++){
      const wheel=k.wheels[j],u=wheel[0],w=wheel[1],i=wheel[2],rear=w<0,spin=rear?ride.wheelspin??0:0
      let power=v<1.2&&!spin?0:Math.max(rear?skid:skid*.55-.1,lock,spin*.8)
      if(flat?.[i]===1&&v>2)power=Math.max(power,.42)
      if(loose&&v>3)power=Math.max(power*1.1,.3)
      power*=(1-.75*wet*(loose?0:1))
      marks.lay(i,ride.pos[0]-c1*u+s1*w,ride.pos[1]-s1*u-c1*w,k.bike?.1:k.big?.3:.17,ride.lift>.06&&!rear?0:Math.min(1,power),loose,lit.time.value)
      if(flat?.[i]===1&&!loose&&v>8&&Math.random()<dt*v*1.1)spray(ride.pos[0]-c1*u+s1*w,y+.04,ride.pos[1]-s1*u-c1*w,s1*ride.v*.6,-c1*ride.v*.6,1)
    }
    // Tyre smoke once a slide lasts, thin and blue-grey.
    if(skid>.5&&v>6&&!loose&&wet<.3&&Math.random()<dt*22*skid){
      const [x,z]=world(ride.pos,ride.heading,(Math.random()<.5?-1:1)*k.track,-k.base)
      fx.puff({x,z,y:y+.12,vx:(Math.random()-.5)*.8,vz:(Math.random()-.5)*.8,vy:.5,age:0,end:.8+Math.random()*.6,dust:true,size:.3+.35*skid,colour:night()>.5?0x3b3d42:0xb9bcc0})
    }
    // Kerbs: the front wheels climb first. The step works on the springs and, taken fast, on the tyre.
    const fx1=ride.pos[0]+s1*k.base,fz1=ride.pos[1]-c1*k.base,h=level(fx1,fz1)
    const step=Math.abs(h-wasLevel);wasLevel=h
    if(step>.06&&step<.4&&v>2&&!s.airborne){
      const blow=Math.min(1,step*v*.55)
      if(k.bike)ride.bankRate=(ride.bankRate||0)+(Math.random()-.5)*blow*1.1
      else{ride.pitchRate=(ride.pitchRate||0)-Math.sign(ride.v)*blow*(k.big?.25:.45);ride.rollRate=(ride.rollRate||0)+(Math.random()-.5)*blow*.5}
      ride.jolt=Math.max(ride.jolt??0,blow)
      if(v>3)play('bump',{gain:.25+.5*blow})
      if(v>9&&step>.07&&!k.pedal){
        e=own(ride)
        const c=k.bike?(Math.random()<.6?0:2):corner(Math.random()<.5?1:-1,1)
        if(e&&thump(e.w,c,step,v))tell(e,[['tyre',c]],fx1,fz1,y,1)
      }
    }
    if(loose&&v>2&&!k.pedal&&!e&&moved>0&&(rough+=moved)>30){rough=0;e=own(ride)}
    if(e){
      soil(e.w,moved,loose,wet)
      if(e.w.version!==e.driven){e.driven=e.w.version;ride.wear=wear(e.w,k.bike)}
      if(e.w.engine>.3&&!e.k.pedal)e.w.engine=Math.min(.9,e.w.engine+dt*(ride.throttle>.5?.0012:0))
      // A sick engine misses a beat now and then.
      if(e.w.engine>.55&&ride.throttle>.3&&!e.k.pedal&&Math.random()<dt*.3){ride.clutch=.2;play('kick',{gain:.22});e.puff=1}
      const bar=e.w.bumper.indexOf(1)
      // A dragging bumper strikes sparks and lets go in the end.
      if(bar>=0&&v>7&&!loose){
        if(Math.random()<dt*v*.8){const b=bumperPose(e,bar);spray(b.x,y+.05,b.z,s1*ride.v*.5,-c1*ride.v*.5,1)}
        e.drag=(e.drag??0)+moved
        if(e.drag>900){e.drag=0;e.w.bumper[bar]=2;e.w.version++;loose(e,bar)}
      }
    }
    if(kit.busy?.())ride.rough=0
    ride.jolt=(ride.jolt??0)*Math.exp(-dt*7)
  }
  const Q=()=>people?.()??1
  // Looks through the shop names of the map a millisecond at a time, once something is broken.
  function search(){
    if(!shops){shops=[];searching=workshops?.(shops)??null}
    if(!searching)return
    const until=performance.now()+1
    do if(searching.next().done)searching=null
    while(searching&&performance.now()<until)
  }
  // A workshop whose front is near.
  function workshop(p){
    let best=null,d=WORKSHOP
    for(const q of shops??[]){const v=Math.hypot(q.x-p[0],q.z-p[1]);if(v<d){d=v;best=q}}
    return best
  }
  // The closest one, however far, to say where to take the dents.
  function nearest(p){
    let best=null,d=1500
    for(const q of shops??[]){const v=Math.hypot(q.x-p[0],q.z-p[1]);if(v<d){d=v;best=q}}
    return best?best.name.split('|')[0]+', '+Math.round(d/10)*10+' m from here.':'a workshop.'
  }
  const button=document.createElement('button')
  button.id='mend';button.hidden=true
  button.innerHTML='<kbd>8</kbd><span></span>'
  button.onclick=()=>repair()
  document.getElementById('ride')?.after(button)
  const label=text=>{if(text===told)return;told=text;button.hidden=!text;button.lastChild.textContent=text}
  // Offers the workshop beside the road, or a mechanic who comes on his bicycle.
  function offer(s,dt){
    const e=mine
    if(e&&(!shops||searching)&&damaged(e.w))search()
    if(!e||!e.ride||kit.quiet||kit.busy?.()||s.speed>1.5||e.k.pedal&&!broken(e.w)||!damaged(e.w)){
      if(called&&s.speed>3){called=0;kit?.notify('The mechanic waves: stop, and call again.',2600)}
      label('');return
    }
    if((look-=dt)<0){look=.4;near=workshop(s.pos)}
    if(called){
      called-=dt
      if(called<=0){called=0;finish(e,false)}
      else label('Mechanic on the way · '+Math.ceil(called)+' s')
      return
    }
    label(near?'Repair everything · '+cash(price(e.w,e.k,true)):broken(e.w)?'Call a mechanic · '+cash(price(e.w,e.k,false)):'')
  }
  function repair(){
    const e=mine
    if(!e||button.hidden||called)return false
    if(near)finish(e,true)
    else{
      called=CALL
      kit.notify('“आउँदै छु!” I am coming, five minutes! Stay with the vehicle.',3000)
    }
    return true
  }
  function patch(e,full){
    mend(e.w,full)
    e.driven=-1;e.drag=0
    if(e===mine){called=0;label('')}
  }
  // A paid repair at the garage counter also straightens the car out on the street.
  function serviced(id){
    for(const e of known)if((e.ride?.fleet?.mine??e.car?.mine)?.id===id)patch(e,true)
  }
  function finish(e,all){
    const cost=price(e.w,e.k,all),paid=kit.pay?.(cost)??true
    // Nobody is left standing at the roadside for want of money; dents have to wait.
    patch(e,all&&paid)
    if(all&&paid&&e.ride?.fleet?.mine)kit.serviced?.(e.ride.fleet.mine.id)
    play('missionStart',{gain:.5});if(paid)play('cash')
    const name=all&&near?.name?.split('|')[0]
    kit.notify(paid?all?(name?name+': g':'G')+'ood as new. '+cash(cost)+', tea included.':'Tyres and engine patched for '+cash(cost)+(damaged(e.w)?'. For the dents: '+nearest(lastPos):'.'):
      '“आज नगद, भोलि उधारो.” Cash today, credit tomorrow, says the sign. He patches it anyway.',4600)
  }
  // Once a picture. `link`: {audio,notify,pay,busy,quiet,touch}.
  function tick(dt,s,link){
    kit=link;clock+=dt;lastPos=s.pos
    const ride=s.ride
    track(ride)
    if(ride&&ride.type!=='air'&&sizeOf(ride.kind))drive(ride,s,dt)
    hanging.length=0
    for(const e of known){
      if(!e.ride||e!==mine)follow(e)
      else{follow(e);e.y=s.y}
      if(e.shown!==e.w.version){e.shown=e.w.version;fill(e.slot,e.w,e.k);worn=null}
      vapour(e,dt)
      if(!e.k.bike&&(e.x-s.pos[0])**2+(e.z-s.pos[1])**2<90**2)for(let i=0;i<2;i++)if(e.w.bumper[i]===1)hanging.push(bumperPose(e,i))
    }
    const bike=mine?.k.bike?mine:0
    if(worn!==bike){worn=bike;rideWear(bike?bike.w:null)}
    marks.tick(lit.time.value)
    if(bits.busy||hanging.length||bits.shown){bits.draw(dt,hanging);bits.shown=bits.busy||hanging.length>0}
    offer(s,dt)
  }
  return {group,contact,struck,tick,serviced,mend:repair,
    // For checks and for a workshop of another kind: the wound of the player's vehicle.
    get mine(){return mine},get known(){return known},marks,bits,
    quote:all=>mine?price(mine.w,mine.k,all):0,repair:all=>{if(mine)finish(mine,all)},
    // For pictures: hurt what the player drives, x to the left and z ahead in halves of its size.
    hurt(x,z,speed){
      const e=last&&own(last)
      if(!e)return null
      follow(e);const [u,v]=world([e.x,e.z],e.h,x*e.k.w,z*e.k.l)
      return blow(e,u,v,e.x-u,e.z-v,speed)
    }}
}
