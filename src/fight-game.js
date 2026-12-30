import {attack,advance,bearing,defend,distance,fighter,hitAdult,nearestTarget,react,strikes,vulnerable} from './fight.js'
import {fallDamage,health,recovery} from './health.js'
import {severity,rebound} from './crash.js'
import {CARS} from './car.js'
import {landing,settle,recycle,vehicleDamage} from './death.js'
import {strong} from './bump.js'
import {speech} from './scold.js'
import {startDodge} from './footwork.js'

const corners=[[-861,1377],[-1379,-1360],[754,1340]]
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
const $=id=>document.getElementById(id)
const offset=(p,a,d)=>[p[0]+Math.sin(a)*d,p[1]-Math.cos(a)*d]
const floor=(index,p)=>index.level(p[0],p[1])

export function streetFights({session,world,index,jobs,audio,notify,places,release,way,goHome,parkAir}){
  const scene=world.combat,crowd=world.crowd.all(),foes=[],rocks=[],used=new Set(),life=health()
  let hero=fighter(),pause=0,stance=0,nextAttack=0,look=0,fee=0,job=null,smoke=0,crashLock=0,shown=100
  const bodies=[],blood=scene.blood
  let checkPeople=0,clock=0,sweep=0,alarm=0,taught=false
  const play=(name,params)=>audio.play(name,params)
  let nextEffort=0
  function hurtSound(female,final=false){
    if(clock<nextEffort||!final&&Math.random()>.18)return
    nextEffort=clock+2.8
    play('hurt',{female,final,gain:.67})
  }
  // The arm moves late in the wind-up, especially for a telegraphed AI strike.
  // Use the same clock as the pose, including queued attacks and hit stops.
  function movement(f,dt){
    if(!strikes[f.action])return
    const at=f.contact-(f.action==='kick'?.132:.105)
    if(f.t<at&&f.t+dt>=at)play('whoosh',{gain:f.enemy?.61:1})
  }
  const incapacitated=()=>!!life.down||hero.action==='tumble'||hero.action==='down'
  const talk=audio.speak&&speech(world,audio)
  if(blood)$('blood').addEventListener('change',()=>{for(const w of crowd)w.stained=false})
  scene.say=talk?.say
  scene.vehicle=talk?.vehicle
  scene.bump=(w,b,p)=>{
    session.slow(b.keep)
    scene.shoulder={rank:b.rank,side:b.side,t:0,end:[.32,.48,.67][b.rank]}
    if(b.damage)hurt(Math.min(life.hp-1,b.damage))
    if(b.down)play('fall',{gain:.78})
    talk?.say(w,b.mood,p)
  }
  scene.provoke=(w,s)=>{
    if(foes.length||job||jobs.state()||s.ride||s.water||s.auto||s.airborne||incapacitated()||
      distance(w.at,s.pos)>3.8||!clear(w.at,s.pos))return false
    return !!enroll(w,w.at)
  }
  function inTraffic(x,z,r,cars){
    if(cars)for(const c of cars){
      const dx=x-c.x,dz=z-c.z
      if(Math.abs(dx*c.fx+dz*c.fz)<c.l+r&&Math.abs(dz*c.fx-dx*c.fz)<c.w+r)return true
    }
    return false
  }
  function clear(p,q){
    if(Math.abs(floor(index,p)-floor(index,q))>=.52)return false
    // Test the whole reach, including the edges of a wall or parked vehicle.
    const n=Math.max(2,Math.ceil(distance(p,q)/.2)),cars=world.cars?.()
    for(let i=1;i<n;i++){
      const x=p[0]+(q[0]-p[0])*i/n,z=p[1]+(q[1]-p[1])*i/n
      if(index.inside(x,z,.1)||inTraffic(x,z,.08,cars))return false
    }
    return true
  }
  function healthBar(){
    if(shown===life.hp)return
    shown=life.hp
    $('vital').setAttribute('aria-valuenow',shown)
    $('vital').classList.toggle('low',shown<=30)
    $('vitalFill').style.transform='scaleX('+shown/100+')'
    $('hp').textContent=shown
    $('hurtEdge').style.opacity=Math.min(1,Math.max(0,(35-shown)/30))
  }
  function dismiss(w){
    w.fight.bar.remove();w.fight=null;w.stained=false
    w.live=w.root.visible=false;w.shove=null
    foes.splice(foes.indexOf(w),1)
  }
  // An opponent who gives up or is left behind walks on, unless nobody would see them go.
  function leave(w){
    if(!world.crowd.rejoin||!w.fight.hp||!scene.inView(w.at,floor(index,w.at)+.7)){dismiss(w);return}
    const {hp,max}=w.fight
    w.fight.bar.remove();foes.splice(foes.indexOf(w),1)
    world.crowd.rejoin(w)
    if(hp<max)w.injury=Math.min(hp,strong(w)?61:45)
  }
  function end(){
    while(foes.length)dismiss(foes[0])
    hero=fighter();scene.hero=scene.lock=job=null;stance=pause=nextAttack=0
    $('handBtns').hidden=true
  }
  function clearStreet(){
    scene.takeover?.reset()
    for(const w of bodies)recycle(w)
    bodies.length=0;blood?.clear();alarm=sweep=0
    for(const w of crowd){
      w.stained=false;w.injury=null;w.immune=0
      if(w.reaction?.shock||w.reaction?.vehicle){
        w.reaction=w.shove=null
        const idle=w.still||w.waiting
        w.player.crossFade(idle?'idle':'walk',.15,idle?1:w.speed/w.natural)
      }
    }
  }
  session.onVisit=()=>{clearStreet();talk?.reset();end()}
  function reset(){
    clearStreet()
    talk?.reset();scene.shoulder=null
    for(const w of crowd){w.reaction=w.contact=w.lastBump=null;w.bumps=0}
    end();life.reset();healthBar();used.clear();smoke=crashLock=look=0
    for(const {traffic} of rocks){delete traffic.roll;delete traffic.stunned;delete traffic.kick}
    rocks.length=0
    $('stage').classList.remove('unconscious','blackout')
  }
  function hurt(damage,from,kick){
    if(!life.hurt(damage))return
    scene.takeover?.cancel()
    healthBar()
    hurtSound(world.character==='heroHood',!!life.down)
    if((from||life.down)&&!session.state().water){
      const s=session.state(),h=from?bearing(from,s.pos):s.heading
      blood?.hit(s.pos,h,kick?1.04:1.4,life.down?3:kick?2:1)
    }
    if(!life.down)return
    const left=session.abandon()
    if(left?.aloft)goHome?.(left)
    else if(left){
      world.park(left.kind,...left.pos,Math.PI-left.heading,left.y,0,left.fleet)
      // An aircraft that stands where its pilot fell stays on the map.
      if(left.type==='air')parkAir?.(left.kind,...left.pos)
    }
    session.stop();release();fee=jobs.knockout();way.clear()
    react(hero,'down',6);scene.hero=hero;hero.weight=1
    const s=session.state()
    if(!s.water){
      scene.surface?.prepare(...s.pos)
      hero.dead=landing(index,s.pos,s.heading,from?bearing(from,s.pos):s.heading,0,scene.surface?.ground)
      blood?.pool(hero.dead)
    }
    play('knockout');$('stage').classList.add('unconscious')
  }
  function wake(p){
    const place=recovery(p,places)
    session.visit(place.at,0);world.recenter(0)
    $('stage').classList.remove('unconscious','blackout')
    play('heal');notify('Recovered near '+place.name+(fee?' · Rs '+fee:'') ,4100)
  }
  function enroll(w,at,mission=false){
    if(!vulnerable(w)||foes.length>=3)return null
    w.reaction=null;w.jump=w.hop=w.twist=0
    const bar=document.createElement('div')
    bar.className='opponent';bar.hidden=true;$('stage').appendChild(bar)
    const hp=mission?110:w.injury??(strong(w)?61:45)
    w.injury=null
    const f=w.fight={...fighter(true),hp,max:hp,bar,job:mission,wait:.7,orbit:foes.length%2?1:-1,clock:0,round:0,cover:0,open:0,kicks:0}
    w.at=w.pos=at.slice();w.live=true;w.task=null;w.yaw=bearing(w.at,session.state().pos)
    world.crowd.play(w,'idle')
    foes.push(w)
    return f
  }
  function spawn(p,h,d=2.55,mission=false){
    let pick=null,score=-Infinity
    for(const w of crowd)if(!w.entry&&!w.fight&&vulnerable(w)&&strong(w)){
      const rank=!w.live?100:distance(w.at??w.pos,p)-(scene.inView(w.at??w.pos,.7)?200:0)
      if(rank>score){pick=w;score=rank}
    }
    if(!pick)return
    for(const turn of [0,.7,-.7,1.6,-1.6,2.8]){
      const q=offset(p,h+turn,d)
      if(session.free(...q)&&!inTraffic(...q,.26,world.cars?.())&&clear(p,q)&&!foes.some(w=>distance(w.at,q)<.8)){
        const f=enroll(pick,q,mission)
        if(f)f.tough=true
        return f
      }
    }
  }
  function challenge(s,touch){
    if(!s.ride&&!s.auto&&!s.airborne&&!incapacitated()&&!job&&!jobs.state()&&!foes.length){
      for(const corner of corners)if(!used.has(corner)&&distance(corner,s.pos)<8&&spawn(s.pos,s.heading,3.4)){
        used.add(corner);notify('Dai haru · Guard or back away',2400);break
      }
    }
    if(touch)$('handBtns').hidden=!!s.ride||incapacitated()||!foes.length&&!crowd.some(w=>w.live&&w.at&&vulnerable(w)&&distance(s.pos,w.at)<3)
    // In a fight the big button steps aside instead of jumping.
    if(touch)$('stage').classList.toggle('fighting',!!foes.length)
  }
  // INSIDES: no fighting in temples. Only a job's own opponents still count there.
  const peace=p=>(index.room?.(p[0],p[1])??null)!==null
  function input(key){
    const s=session.state()
    if(incapacitated()||s.ride||s.water||s.airborne)return
    if((key==='punch'||key==='kick')&&peace(s.pos)&&!foes.some(w=>w.fight.job))return
    if(s.auto)session.stop()
    if(key!=='guard')attack(hero,key)
    stance=2;scene.hero=hero
  }
  function puff(p,q,height,power,kind){
    const [x,z]=offset(p,bearing(p,q),Math.max(.1,distance(p,q)-.17))
    scene.fx.burst(x,floor(index,q)+height,z,power,kind)
  }
  function connect(result,kind,p,q,enemy){
    if(result==='miss')return
    const kick=kind==='kick',guard=result==='block'
    puff(p,q,kick?1.04:1.39,guard?.4:kick?1:.7,'hit')
    play(guard?'block':kick?'kickHit':'punch',{gain:!guard&&!enemy&&hero.finisher?1.24:1})
    pause=guard?.043:kick?.083:.056
    if(enemy&&!guard)hurt(kick?18:12,p,kick)
  }
  function witness(w,p,melee){
    let call
    for(const o of crowd){
      if(o===w||!o.live||!o.at||o.fight||o.dead||o.job||o.cross||o.reaction?.down||o.sleep||o.newPose)continue
      const d=distance(o.at,w.at)
      if(d>8||!clear(o.at,w.at))continue
      o.reaction={watch:true,shock:true,t:0,end:4+o.id%4,x:w.at[0],z:w.at[1],front:0,left:0,turn:0,look:0}
      o.player.crossFade('idle',.14)
      if(vulnerable(o)&&(!call||d<distance(call.at,w.at)))call=o
    }
    if(call&&alarm<=clock){scene.say?.(call,'scared',p);alarm=clock+2.7}
    if(melee&&call&&!job&&!foes.length&&!incapacitated()){
      const ally=enroll(call,call.at)
      if(ally&&!strong(call))ally.retreat=true
    }
  }
  function die(w,h,range,p,melee=false){
    const f=w.fight
    if(f){
      if(f.job&&job)job.defeated=(job.defeated??0)+1
      f.bar.remove();foes.splice(foes.indexOf(w),1);w.fight=null
    }
    talk?.hush(w)
    w.reaction=w.shove=w.injury=w.task=null
    w.jump=w.hop=w.twist=0;w.contact=false
    w.at=w.pos=w.at.slice()
    scene.surface?.prepare(...w.at)
    w.dead=landing(index,w.at,w.yaw,h,range,scene.surface?.ground)
    if(melee&&f)jobs.work?.drop(w,f,w.dead)
    world.crowd.play(w,'idle')
    bodies.push(w);sweep=0
    w.stained=blood?.enabled
    blood?.pool(w.dead)
    hurtSound(w.gender==='female',true)
    witness(w,p,melee)
  }
  function remains(dt,p){
    for(const w of bodies){
      const wasDown=w.dead.rest
      settle(w,dt)
      if(!wasDown&&w.dead.rest)play('fall',{gain:1/(1+.12*distance(w.at,p)),dx:w.at[0]-p[0],dz:w.at[1]-p[1]})
    }
    if((sweep-=dt)>0)return
    sweep=.45
    for(let i=0;i<bodies.length;i++){
      const w=bodies[i],d=w.dead
      if(!d.rest||bodies.length<=6&&(d.t<60||distance(w.at,p)<18)||scene.inView(w.at,d.y))continue
      recycle(w);bodies.splice(i--,1)
    }
  }
  function strike(kind,move){
    const {pos,heading}=session.state()
    world.shoo?.(...pos,heading)
    const w=nearestTarget(foes,pos,heading,move.reach,clear)??nearestTarget(crowd,pos,heading,move.reach,clear)
    for(const o of crowd)if(o.live&&!o.dead&&o.at&&!vulnerable(o)&&!o.job?.seat&&distance(pos,o.at)<1.5){
      const a=bearing(pos,o.at)
      startDodge(o,Math.sin(a),-Math.cos(a),.35)
    }
    if(!w)return
    const yaw=w.yaw,f=w.fight??enroll(w,w.at)
    if(!f)return
    // Toughs learn. A kick opens their guard, a punch into it is answered at once.
    if(f.tough&&kind==='kick'&&f.guard){f.guard=false;f.cover=0}
    // A punch hurts but no longer stops a counter that is on its way; a kick does.
    const going=f.counter&&kind!=='kick'&&strikes[f.action]&&f.t<f.contact&&[f.action,f.t,f.end,f.side]
    const result=hitAdult(w,kind)
    if(going&&f.hp&&result==='hit'){[f.action,f.t,f.end,f.side]=going;f.hp+=strikes[kind].damage*.6}
    connect(result,kind,pos,w.at,false)
    if(result==='block'&&f.tough){
      hero.window=hero.combo=0;hero.queue.length=0
      f.quick=true;f.cover=f.wait=0;nextAttack=Math.min(nextAttack,.05)
      if(!taught){taught=true;notify('They cover up · '+($('stage').classList.contains('touch')?'the boot kicks':'K kicks')+', or hold your guard and wait',3200)}
    }
    if(result!=='hit')return
    f.kicks=kind==='kick'?(f.kicks??0)+1:0
    if(f.tough&&!(f.open>0))f.cover=1.15
    const h=bearing(pos,w.at),kick=kind==='kick'
    blood?.hit(w.at,h,kick?1.04:1.39,!f.hp?3:kick?2:1)
    // In the story nobody is left lying: they have had enough and run.
    if(!f.hp&&f.job&&job?.yield){f.hp=1;f.job=false;f.guard=false;f.flee=true;f.escape=4;job.defeated=(job.defeated??0)+1;world.crowd.play(w,'run');return}
    if(!f.hp){w.yaw=yaw;die(w,h,kick?1.24:.58,pos,true);return}
    hurtSound(w.gender==='female')
    if(f.hp<30)w.stained=blood?.enabled
    if(f.flee){f.flee=false;world.crowd.play(w,'idle')}
    f.wait=.22
    if(!f.tough&&w.id%3===1)f.retreat=true
  }
  function moveEnemy(w,h,d){
    const f=w.fight
    for(const a of [0,.72*f.orbit,-.72*f.orbit]){
      const q=offset(w.at,h+a,d)
      if(index.inside(...q,.34)||index.wet(...q)||inTraffic(...q,.25,world.cars?.())||Math.abs(floor(index,q)-floor(index,w.at))>.38||
        foes.some(o=>o!==w&&distance(o.at,q)<.73))continue
      w.at=w.pos=q;f.step=1;f.phase+=d*5.7;return true
    }
  }
  function opponent(w,s,dt){
    const f=w.fight,p=s.pos,d=distance(w.at,p),angle=bearing(w.at,p)
    if(d>18){leave(w);return}
    if(f.job?!job:peace(p))f.retreat=true
    f.clock+=dt;f.wait-=dt;f.step=0;f.cover-=dt;f.open-=dt
    if(f.flee){
      if((f.escape-=dt)<0||d>11){leave(w);return}
      w.yaw=angle+Math.PI
      // Cornered: find a way round on foot instead of running on the spot.
      if(moveEnemy(w,w.yaw,3.35*dt))f.held=0
      else if((f.held=(f.held??0)+dt)>.5)leave(w)
      return
    }
    if(!f.action&&f.retreat){f.flee=true;f.escape=4;world.crowd.play(w,'run');return}
    if(!f.action||strikes[f.action]&&f.t<f.contact*.68)w.yaw+=delta(angle-w.yaw)*Math.min(1,dt*12)
    f.guard=false
    // The same kick a third time is seen coming.
    if(f.tough&&!f.action&&f.kicks>1&&!(f.open>0)&&hero.action==='kick'&&hero.t<hero.contact&&d<1.9){react(f,'dodge',.34);f.wait=0;f.quick=true;nextAttack=Math.min(nextAttack,.3)}
    if(f.action==='dodge')moveEnemy(w,angle+Math.PI*.6*f.orbit,dt*2.6*(1-f.t/.34))
    if(!f.action){
      if(d>1.08)moveEnemy(w,angle,Math.min(d-1.02,dt*2.15))
      else if(d<.9)moveEnemy(w,angle+Math.PI,dt*1.4)
      else if(f.wait>0||nextAttack>0)moveEnemy(w,angle+Math.PI*.5*f.orbit,dt*.52)
      if(!s.ride&&!s.airborne&&!incapacitated()&&d<1.16&&clear(w.at,p)&&nextAttack<=0&&f.wait<=0){
        attack(f,++f.round%3||f.quick?'punch':'kick')
        if(f.quick){f.contact-=.06;f.end-=.1}
        f.counter=!!f.quick;f.quick=false
        nextAttack=1.28;f.wait=1.61;f.orbit*=-1
      }else f.guard=f.cover>0||f.round>0&&f.wait>.33&&f.wait<.73&&!(f.open>0)
    }else if((f.action==='down'||f.action==='hit'||f.action==='stagger')&&f.t<.23){
      moveEnemy(w,w.yaw+Math.PI,dt*(f.action==='down'?2.4:.6))
    }
    movement(f,dt)
    if(f.action==='down'&&f.t<.48&&f.t+dt>=.48)play('fall')
    advance(f,dt,(kind,move)=>{
      if(s.ride||incapacitated()||d>move.reach||Math.cos(angle-w.yaw)<.7||!clear(w.at,p))return
      const front=Math.cos(bearing(p,w.at)-s.heading)>.16
      const result=defend(hero,kind,front)
      connect(result,kind,w.at,p,true)
      // Blocked or gone past: off balance, and open for a combination.
      if(f.tough&&result!=='hit'){f.open=1.7;f.cover=0;if(result==='block')react(f,'stagger',.51)}
    })
  }
  function pedestrian(s,dt){
    const r=s.ride,k=CARS[r.kind],sn=Math.sin(s.heading),cs=Math.cos(s.heading)
    const l=k?k.length*.5:.86,b=k?k.width*.5:.34
    for(const w of crowd){
      if(!w.live||!w.at||w.dead||w.immune>clock)continue
      const x=w.at[0]-s.pos[0],z=w.at[1]-s.pos[1]
      if(Math.abs(x*sn-z*cs)>l+.16||Math.abs(x*cs+z*sn)>b+.15||Math.abs(s.y-floor(index,w.at))>.55)continue
      jobs.crash?.(Math.max(.1,s.speed))
      if(!vulnerable(w)){talk?.vehicle(w,s.pos);continue}
      const f=w.fight,h=(r.course??s.heading)+(r.v<0?Math.PI:0)
      const hp=f?.hp??w.injury??(strong(w)?61:45),damage=vehicleDamage(r.kind,!!k,s.speed,hp)
      w.immune=clock+2.7
      puff(s.pos,w.at,1,.54,'hit')
      if(damage)blood?.hit(w.at,h,1,damage===hp?3:2)
      if(damage===hp){
        const across=x*Math.cos(h)+z*Math.sin(h)
        die(w,h+(across<0?-1:1)*(k?.36:.23),Math.min(5.6,1.28+s.speed*.24),s.pos)
        // The leading edge can already have crossed the point of contact.
        const overlap=Math.max(0,l-Math.abs(x*sn-z*cs))
        settle(w,dt+Math.min(.06,overlap/s.speed))
        // A body costs a car little speed and a motorcycle more.
        r.v*=k?.95:.86;play('bump',{gain:.5});continue
      }
      if(damage&&hp-damage<30)w.stained=blood?.enabled
      if(damage){hurtSound(w.gender==='female');if(!w.lastLine)talk?.say(w,'hard',s.pos)}
      else talk?.vehicle(w,s.pos)
      if(f){
        if(f.flee){f.flee=false;world.crowd.play(w,'idle')}
        f.hp-=damage;react(f,damage?'down':'stagger',damage?1.9:.55)
      }else{
        const front=Math.cos(h-w.yaw),spin=delta(w.yaw-h-(front>.35?0:Math.PI))
        w.injury=hp-damage;w.jump=0
        w.reaction={vehicle:true,down:!!damage,front,spin,left:Math.sin(w.yaw-h),fx:Math.sin(h),fz:-Math.cos(h),
          side:w.id%2?1:-1,rank:damage?2:1,t:0,turn:0,look:0,duration:.44,end:damage?2.18:1.16,distance:damage?1.36:.82,steps:damage?0:3}
        w.player.crossFade('idle',.14)
      }
      if(!f&&damage)play('fall')
    }
  }
  function crash(speed,traffic){
    const s=session.state(),r=s.ride
    if(crashLock>0||life.down||!r&&incapacitated())return
    crashLock=.38
    const car=CARS[r?.kind],type=r?.type
    const front=offset(s.pos,s.heading,car?car.length*.5:.8)
    if(traffic&&r&&type!=='air'){
      const angle=traffic.heading-s.heading
      speed=Math.min(32,speed+Math.max(0,-r.v*Math.cos(angle)))
      rebound(r,speed,Math.sin(angle))
    }
    if(!traffic&&r){
      traffic=world.cars().find(c=>{
        const x=front[0]-c.x,z=front[1]-c.z
        return Math.abs(x*c.fx+z*c.fz)<c.l+.72&&Math.abs(x*c.fz-z*c.fx)<c.w+.88
      })
      // What counts is how fast the two close in: little for a bump from behind,
      // more than one's own speed for a head-on hit.
      const along=traffic&&!traffic.parked&&type!=='air'?(traffic.speed||0)*(Math.sin(s.heading)*traffic.fx-Math.cos(s.heading)*traffic.fz):0
      if(along>1&&speed>1){
        speed=Math.max(0,speed-along)
        if(speed>3)rebound(r,speed,r.shock?.side??0)
        r.v=along*.82+Math.min(0,r.v)*.5
        if(speed<=3){r.shock=null;crashLock=.2;play('bump',{gain:.3});return}
      }else if(along<-1)speed=Math.min(32,speed-along)
    }
    const power=Math.min(1,speed/16)
    if(traffic&&!traffic.stunned){
      // Transfer only the component along the tyres. A broadside rocks
      // the suspension but cannot send a coach skating across the street.
      const mass=car?.mass??(r?205:80),other=traffic.k?.mass??200
      const impulse=Math.min(3.2,speed*mass/(mass+other)*.54)
      traffic.kick=impulse*Math.cos(s.heading-traffic.heading)
      if(impulse>1.1)play('skid',{gain:impulse*.12})
      traffic.stunned=1.3;if(speed>6)traffic.speed=0;rocks.push({traffic,power:Math.min(1,power*2*mass/(mass+other)),t:0})
      play('horn',{kind:traffic.kind,gain:.74})
    }
    play(speed>8?'crashHeavy':speed>4?'crashLight':'bump',{gain:.34+.66*power})
    const glass=!!(car||traffic)&&speed>11
    if(glass)play('glass')
    scene.fx.burst(front[0],s.y+.56,front[1],power,glass?'glass':'dust')
    const {damage,thrown}=severity(type??'bike',speed)
    if(car&&speed>12)smoke=4
    if(thrown||!r){
      const side=r?.shock?.side<0?-1:1
      if(r){
        const bike=session.abandon()
        world.park(bike.kind,...bike.pos,Math.PI-bike.heading,bike.y,side,bike.fleet)
      }
      session.stop();react(hero,r?'tumble':'down',2.15,side);hero.weight=1
      scene.hero=hero
    }
    hurt(damage)
  }
  function land(speed){
    const damage=fallDamage(speed)
    play('fall',{gain:Math.min(1,speed*.08)})
    if(damage&&!session.state().ride){react(hero,speed>11?'down':'stagger',speed>11?1.69:.5);scene.hero=hero}
    hurt(damage)
  }
  function tick(dt,s,dir,guard,touch){
    clock+=dt
    if(bodies.length)remains(dt,s.pos)
    if(blood?.active)blood.tick(dt,s.pos)
    talk?.tick(dt)
    const shoulder=scene.shoulder
    if(shoulder&&(s.ride||(shoulder.t+=dt)>=shoulder.end))scene.shoulder=null
    if(!scene.hero&&!foes.length&&!guard&&!job&&!rocks.length&&!smoke&&!crashLock&&life.hp===100&&look>dt&&(!s.ride||s.speed<=4)){
      look-=dt;return dir
    }
    if(life.hp<100){
      if(life.tick(dt)){wake(s.pos);healthBar();return}
      healthBar()
    }
    if(life.down){
      hero.t+=dt;hero.clock=hero.t;if(hero.dead)hero.dead.t=hero.t
      if(life.down<2.3)$('stage').classList.add('blackout')
      return
    }
    if(crashLock>0)crashLock=Math.max(0,crashLock-dt)
    for(let i=rocks.length-1;i>=0;i--){
      const v=rocks[i],c=v.traffic
      v.t+=dt;c.roll=v.power*.23*Math.sin(v.t*18)*Math.exp(-v.t*4)
      if(v.t>1.4){delete c.roll;delete c.stunned;rocks.splice(i,1)}
    }
    if(smoke>0){
      if(s.ride?.type!=='car')smoke=0
      else{
        const before=smoke;smoke=Math.max(0,smoke-dt)
        if(Math.floor(before*10)!==Math.floor(smoke*10)){
          const [x,z]=offset(s.pos,s.heading,CARS[s.ride.kind].length*.39)
          scene.fx.burst(x,s.y+.82,z,.55,'smoke')
        }
      }
    }
    if(s.water){
      if(scene.hero||foes.length){for(const w of [...foes])leave(w);end()}
      if(touch){$('handBtns').hidden=true;$('stage').classList.remove('fighting')}
      return dir
    }
    const mission=jobs.state()
    if(mission?.fight&&mission!==job){end();job=mission;session.stop()}
    if(job&&job!==mission)job=null
    if(job&&!s.ride&&distance(s.pos,job.target)<16&&foes.filter(w=>w.fight.job&&w.fight.hp).length+(job.defeated??0)<job.fight&&
      // The next one joins in when the first is half beaten, or has had time enough.
      foes.every(w=>w.fight.hp<w.fight.max*.5||w.fight.clock>6)){
      spawn(s.pos,s.heading+(foes.length?.76:0),foes.length?3.3:2.4,true)
    }
    if((look-=dt)<=0){look=.23;challenge(s,touch)}
    if(s.ride){
      if(scene.hero){hero=fighter();stance=pause=0}
      scene.hero=scene.lock=null
      // At most a third of a metre between contact checks, even on boost.
      if(s.ride.type!=='air'&&s.speed>4&&(checkPeople-=s.speed*dt)<=0){
        checkPeople=.32;pedestrian(s,dt)
      }
    }
    if(!foes.length&&!scene.hero&&(!guard||s.ride))return dir
    if(s.auto&&!hero.action&&!guard){scene.hero=scene.lock=null;stance=0}
    if(pause>0){pause-=dt;return}
    nextAttack-=dt
    if(!s.ride){
      hero.guard=guard;hero.clock+=dt
      // The guard comes up at once: no more queued punches, and none carried on once it has landed.
      if(guard&&strikes[hero.action]){hero.queue.length=0;if(hero.t>hero.contact+.03){hero.action=null;hero.t=0}}
      if(guard||hero.action||!s.auto&&foes.some(w=>w.fight.hp&&!w.fight.flee))stance=1.55
      else stance-=dt
      scene.hero=stance>0?hero:null;scene.lock=null
      if(scene.hero){
        const a=hero.action,move=strikes[a]
        const threat=nearestTarget(foes,s.pos,s.heading,4,clear)
        const target=threat??(move?nearestTarget(crowd,s.pos,s.heading,move.reach+.48,clear):null)
        let h=s.heading,d=0
        if(target&&!incapacitated()){
          const angle=bearing(s.pos,target.at)
          h+=delta(angle-h)*Math.min(1,dt*20)
          scene.lock=angle-.48
          if(move&&hero.t<hero.contact)d=Math.min(dt*3,Math.max(0,distance(s.pos,target.at)-(a==='kick'?1.25:1.07)))
        }
        hero.step=0
        let travel=h
        if(a==='dodge'){
          travel=dir?Math.atan2(dir[0],-dir[1]):h+1.91
          d=dt*5.85*Math.sin(hero.t/.43*Math.PI)
        }else if(a==='tumble'){
          travel=h+hero.side*1.96;d=dt*3.8*Math.exp(-hero.t*3.15)
        }else if((a==='hit'||a==='stagger'||a==='down')&&hero.t<.2)d=-dt*(a==='hit'?.64:1.4)
        else if(!a&&dir&&(target||guard)){
          travel=Math.atan2(dir[0],-dir[1]);d=dt*(guard?1.22:2.46)
          hero.phase+=d*5.5;hero.step=1
        }else if(!a&&dir){scene.hero=null;stance=0}
        if(scene.hero){session.nudge(Math.sin(travel)*d,-Math.cos(travel)*d,h);dir=undefined}
        movement(hero,dt)
        const groundAt=a==='tumble'?.73:.48
        if((a==='down'||a==='tumble')&&hero.t<groundAt&&hero.t+dt>=groundAt)play('fall')
        advance(hero,dt,strike)
        if((a==='tumble'||a==='down')&&!hero.action&&!foes.length){scene.hero=null;stance=0}
        if(a==='tumble'&&!hero.action){
          notify(world.bike?.(...s.pos)?.fallen?touch?'Pick up your bike':'Pick up your bike · E':'Walk back to your bike to pick it up.',2300)
        }
      }
    }
    for(let i=foes.length-1;i>=0;i--)opponent(foes[i],s,dt)
    return dir
  }
  function bars(){
    talk?.draw()
    for(const w of foes){
      const f=w.fight,p=f.hp&&!f.flee&&f.action!=='down'&&world.project(w.at,floor(index,w.at)+1.99)
      f.bar.hidden=!p
      if(!p)continue
      f.bar.style.transform='translate('+Math.round(p[0]-25)+'px,'+Math.round(p[1])+'px)'
      f.bar.style.setProperty('--remaining',f.hp/f.max*100+'%')
      f.bar.classList.toggle('windup',!!strikes[f.action]&&f.t<f.contact)
    }
  }
  function inspect(){
    const pose=f=>({action:f.action,t:f.t,hp:f.hp,guard:f.guard})
    return {hp:life.hp,down:life.down,hero:pose(hero),bodies:bodies.map(w=>({id:w.id,at:w.at,t:w.dead.t,rest:!!w.dead.rest})),blood:blood?.inspect(),foes:foes.map(w=>({...pose(w.fight),kind:w.kind,at:w.at})),rocks:rocks.length}
  }
  return {input,crash,land,drown:amount=>hurt(amount),tick,bars,reset,incapacitated,inspect,spawn,heal(n){life.heal(n);healthBar()},get hp(){return life.hp},get down(){return life.down}}
}
