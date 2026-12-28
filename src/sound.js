import {recordings,voices} from './foley.js'
import {receiver,stations} from './music.js'
import {bank,rate,rnd,clamp} from './bank.js'

export function sound({context,bankData,unlocked}={}){
  let fm,station=1
  if(!context)try{
    const saved=globalThis.localStorage.getItem('galli.fm')
    if(saved!==null&&stations[+saved])station=+saved
  }catch{}
  function nextStation(){
    station=(station+1)%stations.length
    if(!context)try{globalThis.localStorage.setItem('galli.fm',station)}catch{}
    if(clips&&!paused)shot('fmTune',.21,0)
    return stations[station]
  }
  let dry,roomSend,reflection,ctx,clips,bus,master,timer,paused=false,muted=false,last='moto',ride=null
  let stride=0,side=1,gear=0,shift=0,street=.45,bird=2,bell=1,brake=false
  const loops={},shots=new Set()
  // The samples take about a second to make, so a worker does it while the game loads.
  let samples=bankData,waiting=false,busy=false
  let recorded,loading,spoken
  const talking=new Map()
  function prepare(){
    loading??=recordings().then(data=>{
      recorded=data
      if(clips)Object.assign(clips,data)
      voices().then(lines=>{spoken=lines}).catch(error=>console.warn('Voices unavailable',error))
    }).catch(error=>console.warn('Recorded sounds unavailable',error))
    prepareBank()
    return loading
  }
  function prepareBank(){
    if(clips||samples||busy||typeof SOUND_WORKER==='undefined')return
    const done=clips=>{samples=clips??bank();if(waiting)start()}
    try{
      const url=URL.createObjectURL(new Blob([SOUND_WORKER],{type:'text/javascript'})),worker=new Worker(url)
      busy=true
      worker.onmessage=e=>{performance.mark('open:bank');done(e.data);worker.terminate();URL.revokeObjectURL(url)}
      worker.onerror=()=>{worker.terminate();URL.revokeObjectURL(url);done()}
    }catch{done()}
  }
  const targets=new WeakMap()
  function target(p,x,time=.055){
    if(targets.get(p)===x)return
    targets.set(p,x)
    p.setTargetAtTime(x,ctx.currentTime,time)
  }
  function loop(key,clip,pan=0,filter,hz){
    const src=ctx.createBufferSource(),gain=ctx.createGain(),st=ctx.createStereoPanner()
    src.buffer=clips[clip];src.loop=true
    gain.gain.value=0;st.pan.value=pan
    let tail=src,cut
    if(filter){
      tail=src.connect(ctx.createBiquadFilter())
      tail.type=filter;cut=tail.frequency;cut.value=hz
    }
    tail.connect(gain).connect(st).connect(bus)
    src.start(0,key.startsWith('pass')?Math.random()*src.buffer.duration:0)
    return loops[key]={clip,src,gain,tail,st,volume:gain.gain,pitch:src.playbackRate,cut}
  }
  // Opening the sound device blocks for 0.1 to 0.2 s. The title screen can do that
  // ahead of the first key; it stays silent until the player's tap resumes it.
  function open(){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!ctx&&(context||unlocked||Audio))ctx=context||unlocked||new Audio()
    return ctx
  }
  function start(){
    if(!open())return
    if(!clips){
      if(!loading)prepare()
      if(!samples&&busy){
        // Unlock now, while the browser still counts this as the player's tap.
        waiting=true
        if(ctx.state!=='running')ctx.resume().catch(()=>{})
        return
      }
      samples??=bank();clips={...recorded}
      for(const [name,data] of Object.entries(samples)){clips[name]=ctx.createBuffer(1,data.length,rate);clips[name].copyToChannel(data,0)}
      samples=null
      bus=ctx.createGain();master=ctx.createGain();master.gain.value=0
      const room=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.72),ctx.sampleRate)
      for(let c=0;c<2;c++){
        const d=ir.getChannelData(c)
        for(let i=0;i<d.length;i++)d[i]=i<.018*ctx.sampleRate?0:rnd(-1,1)*Math.exp(-7*i/d.length)
      }
      room.buffer=ir
      const send=ctx.createGain(),comp=ctx.createDynamicsCompressor(),limit=ctx.createWaveShaper()
      roomSend=send.gain;roomSend.value=.12
      const echo=ctx.createDelay(.1),early=ctx.createGain()
      echo.delayTime.value=.036
      reflection=early.gain;reflection.value=0
      bus.connect(echo).connect(early).connect(comp)
      dry=comp // Close sounds bypass the 36 ms reflection and room tail.
      comp.threshold.value=-14;comp.knee.value=9;comp.ratio.value=5
      comp.attack.value=.003;comp.release.value=.17
      limit.curve=Float32Array.from({length:2049},(_,i)=>.94*Math.tanh(i/1024-1))
      bus.connect(send).connect(room).connect(comp)
      bus.connect(comp).connect(limit).connect(master).connect(ctx.destination)
      loop('wind','air',0,'lowpass',450)
      loop('rain','air',.14,'lowpass',5100)
      loop('left','left',-.65);loop('right','right',.65)
      loop('bugs','insects',-.45)
      loop('lamp','lamp',.16);loop('deusi','deusi',0,'lowpass',2300);loop('spout','spout',.1)
      loop('tin','tin',-.34,'lowpass',5100);loop('river','river',.31);loop('drone','drone',-.12)
      loop('menu','menu');loop('boost','turbo',.12)
      loop('roar','jet',0,'lowpass',1200)
      loop('tyre','air',0,'bandpass',320)
      loop('chain','ratchet',-.18)
      fm=receiver(ctx,clips,bus)
    }
    if(!paused&&ctx.state!=='running'&&ctx.state!=='closed'&&!ctx.startRendering)ctx.resume().catch(()=>{})
    target(master.gain,paused||muted?0:1,.018)
  }
  function pause(value){
    paused=!!value
    if(!clips)return
    clearTimeout(timer)
    if(!paused)return start()
    target(master.gain,0,.012)
    if(!ctx.startRendering)timer=setTimeout(()=>{if(paused)ctx.suspend().catch(()=>{})},100)
  }
  function mute(value){
    muted=!!value
    if(muted)silence()
    if(clips)target(master.gain,muted||paused?0:1,.016)
  }
  function silence(w){
    if(w){talking.get(w)?.src.stop();talking.delete(w);return}
    for(const {src} of talking.values())src.stop()
    talking.clear()
  }
  function locate(w,v,pos){
    const dx=w.at[0]-pos[0],dz=w.at[1]-pos[1],d=Math.hypot(dx,dz)
    target(v.st.pan,.86*(dx*Math.cos(listenerYaw)+dz*Math.sin(listenerYaw))/Math.max(1,d),.04)
    target(v.g.gain,v.level/(1+.16*d),.035)
  }
  function speak(w,key,pitch,pos){
    if(!clips||paused||muted||talking.has(w)||talking.size>=2)return
    const src=ctx.createBufferSource(),g=ctx.createGain(),st=ctx.createStereoPanner()
    src.buffer=spoken?.[key]??clips[w.gender==='female'?'hurtF':'hurt']
    src.playbackRate.value=pitch
    const v={src,g,st,level:spoken?.[key]?.72:levels.hurt}
    g.gain.value=0;locate(w,v,pos)
    src.connect(g).connect(st).connect(bus)
    talking.set(w,v)
    src.onended=()=>{
      if(talking.get(w)===v)talking.delete(w)
      src.disconnect();g.disconnect();st.disconnect()
    }
    src.start()
  }
  function shot(key,level,pan,pitch=rnd(.96,1.04),delay=0,heel=0){
    if(!clips[key]||muted||level<=.0001||shots.size>=14)return
    const src=ctx.createBufferSource(),g=ctx.createGain(),st=ctx.createStereoPanner()
    src.buffer=clips[key];src.playbackRate.value=pitch
    g.gain.value=level*rnd(.93,1.05);st.pan.value=Math.max(-1,Math.min(1,pan))
    src.connect(g).connect(st).connect(heel||key==='bump'?dry:bus)
    shots.add(src)
    src.onended=()=>{shots.delete(src);src.disconnect();g.disconnect();st.disconnect()}
    const start=ctx.currentTime+delay,end=start+src.buffer.duration/pitch
    if(heel){
      const sustain=g.gain.value
      g.gain.setValueAtTime(sustain*heel,start)
      g.gain.linearRampToValueAtTime(sustain,start+.064)
    }
    // A loop reused as a reverse-thrust burst also needs silent endpoints.
    if(key==='jet'){
      const a=g.gain.value
      g.gain.setValueAtTime(0,start)
      g.gain.linearRampToValueAtTime(a,start+.19)
      g.gain.linearRampToValueAtTime(0,end)
    }
    src.start(start)
  }
  const engines={taxi:'taxi',hatch:'petrol',jeep:'jeep',pickup:'jeep',police:'jeep',micro:'micro',van:'micro',
    bus:'truck',private:'truck',tipper:'truck',moto:'moto',scooter:'scooter',cargo:'scooter',tempo:'electric'}
  const horns={truck:'tune',micro:'tune',scooter:'scoot',taxi:'beep',electric:'scoot'}
  const levels={wheel:.29,stopWhistle:.18,goWhistle:.16,call:.38,moo:.29,screech:.22,flutter:.43,horn:.28,bell:.22,mount:.34,dismount:.32,kick:.37,bump:.104,skid:.34,stamp:.4,pickup:.37,done:.41,tap:.38,
    doorOpen:.32,doorClose:.4,heliDoor:.39,startCar:.34,startTruck:.4,crash:.46,heavy:.61,glass:.41,gravel:.36,
    whoosh:.2,punch:.33,kickHit:.38,block:.26,hurt:.19,fall:.3,heal:.13,knockout:.35,
    jump:.36,cash:.22,missionStart:.26,missionFail:.25,passengerIn:.28,passengerOut:.28,camera:.23,
    mapOpen:.21,mapClose:.21,thunder:.62,distant:.39}
  const aliases={carDoorOpen:'doorOpen',carDoorClose:'doorClose',engineStart:'startCar',truckStart:'startTruck',
    carStart:'startCar',crashLight:'crash',crashHeavy:'heavy',skidAsphalt:'skid',skidGravel:'gravel',
    checkpoint:'pickup',missionDone:'done',cameraShutter:'camera',uiTick:'tap',thunderFar:'distant'}
  const previous={}
  function variant(key,count){
    const last=previous[key]
    const pick=last===undefined?Math.floor(rnd(0,count)):(last+1+Math.floor(rnd(0,count-1)))%count
    previous[key]=pick
    return key+pick
  }
  function foot(ground,v,wet,gain=1,pan=0){
    const jog=clamp((v-1.5)/2.7),rush=clamp((v-4.2)/2.8)
    const level=gain*(.054+.022*jog+.017*rush)
    const heel=.81+.24*jog+.19*rush
    side=-side
    shot(variant(clips[ground+'0']?ground:'stone',6),level,pan+side*.13,rnd(.96,1.035)+rush*.035,0,heel)
    if(wet)shot(variant('splash',2),level*.37*wet,pan+side*.16,rnd(.96,1.09),.017,1)
  }
  let surface='stone',listenerYaw=0,bark=0,rideTime=0
  function play(name,{female=false,final=false,gain=1,pan=0,dx=0,dz=0,ground=surface,far=false,kind=last}={}){
    if(!clips||paused||muted)return
    if(dx||dz)pan=.9*(dx*Math.cos(listenerYaw)+dz*Math.sin(listenerYaw))/Math.max(1,Math.hypot(dx,dz))
    if(quietHour&&(name==='conductor'||name==='stopWhistle'))return
    if(name==='conductor')return shot('board'+Math.floor(rnd(0,3)),.37*gain,pan)
    if(name==='stopWhistle'||name==='goWhistle')shot(name,.031*gain,-pan,.978,.118)
    if(name==='bark'){
      bark=(bark+1+Math.floor(Math.random()*2))%3
      return shot('bark'+bark,.36*gain,pan)
    }
    if(name==='step'||name==='footstep')return foot(ground,1.5,0,gain,pan)
    // Hard falls already have a body impact from the injury event before update.
    if(name==='land'||(name==='fall'&&inAir&&!dx&&!dz)){
      inAir=false
      lastStep=ctx.currentTime
      if(name==='land')return foot(ground,7,0,1.07*gain,pan)
    }
    if(name==='punch')return shot(variant(name,5),levels.punch*gain,pan)
    if(name==='hurt')return shot(female?'hurtF':'hurt',levels.hurt*gain,pan,final?.76:undefined)
    name=aliases[name]||name
    if(name==='thunder'&&far)name='distant'
    if(!Object.hasOwn(levels,name))return
    if(['horn','crash','heavy','missionStart','missionFail','pickup','done','stamp','cash'].includes(name))
      fm.duck(name==='horn'?.54:1.1)
    shot(name==='horn'?horns[engines[kind]]||'horn':name,levels[name]*gain,pan)
  }
  function set(key,level,pitch,hz,fade){
    const l=loops[key]
    if(!l)return
    target(l.volume,level,fade)
    if(pitch)target(l.pitch,pitch)
    if(hz)target(l.cut,hz)
  }
  // Keep the same graph across speed changes. Swap only on a change of
  // vehicle family, allowing the previous source a short tail before disposal.
  function voice(key,clip,level,pitch,hz,pan=0){
    let l=loops[key]
    if(l?.clip!==clip){
      if(l){
        const {src,gain,tail,st}=l
        target(gain.gain,0,.012)
        src.onended=()=>{src.disconnect();tail.disconnect();gain.disconnect();st.disconnect()}
        src.stop(ctx.currentTime+.09)
        delete loops[key]
      }
      if(!clip)return
      l=loop(key,clip,pan,'lowpass',hz)
      l.pitch.value=pitch
    }
    if(!l)return
    target(l.st.pan,pan)
    set(key,level,pitch,hz)
  }
  const shifts=[5,9,14,19],ratios=[8.6,5.5,3.9,3,2.4]
  const road=Array.from({length:8},(_,i)=>({key:'pass'+i})),sky=Array.from({length:4},(_,i)=>({key:'passAir'+i}))
  let horn=3,local=1.6,kitchen=6,warning=0,spool=0,previousAltitude=0
  // Match moving sources spatially even when the caller re-sorts by distance.
  function passing(pool,list,air,pos,yaw,y,dt,volume){
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    for(const p of pool)p.used=false
    for(let i=0;i<Math.min(pool.length,list.length);i++){
      const {kind,x,z,y:h=0,speed=0,dx=0,dz=0,agl=h}=list[i]
      const clip=air?(kind==='heli'?'heli':kind==='plane'?'prop':'jet'):engines[kind]
      if(!clip)continue
      const a=x-pos[0],b=z-pos[1],d=Math.max(1,Math.hypot(a,b,(air?h:0)-y))
      if(d>(air?2200:105))continue
      let slot,best=Infinity
      for(const p of pool){
        if(p.used)continue
        const cost=p.kind===kind?(x-p.x)**2+(z-p.z)**2:p.kind?1e7:1e6
        if(cost<best){slot=p;best=cost}
      }
      const p=slot,same=best<(air?160:18)**2,pan=(a*cos+b*sin)/d
      const approach=same&&dt>0?(p.d-d)/dt:-(a*dx+b*dz)*speed/d
      const doppler=343/(343-Math.max(-120,Math.min(120,approach)))
      const jet=clip==='jet',heavy=clip==='truck'||clip==='micro',range=air?(jet?145:68):heavy?12:8
      const near=range/(range+d),level=near*volume
      const pitch=air?(jet?.65+.45*clamp(speed/75):1):clip==='electric'?.35+speed*.1:
        (.51+.72*clamp(speed/18))*(heavy?.87:1)
      if(jet&&same&&p.agl>.5&&agl<=.5&&speed>25){
        shot('skid',level*.44,pan,1.3)
        shot('jet',level*.66,pan,.69,.16)
      }
      voice(p.key,clips[clip+'Pass']?clip+'Pass':clip,level*(jet?.43:air?.23:heavy?.148:.1),pitch*doppler,410+near*5300,pan)
      if(!air&&!quietHour&&horn<=0&&d<37&&speed>1){
        shot(horns[clip]||'traffic',level*.22,pan,doppler)
        horn=rnd(6,17)
      }
      p.used=true;p.kind=kind;p.x=x;p.z=z;p.d=d;p.agl=agl
    }
    for(const p of pool)if(!p.used&&p.kind){voice(p.key,null);p.kind=null}
  }
  let post,phase,cracker=2.8,storm=0,ritual=1.2,cheering=3,quietHour=false
  let inAir=false,lastStep=-1
  function update({stepPhase,airborne=false,dt=0,pos=[0,0],yaw=0,speed=0,ride:next=null,throttle=0,braking=0,wet=0,rain=wet,night=0,crowd=0,temples=[],
    ground='stone',rotor,airspeed=Math.abs(speed),altitude=0,y=altitude,stall=false,traffic=[],aircraft=[],water=0,
    grade=0,signals=[],tihar=false,flash=0,indoors=0,place='',hour=night>.5?23:12,enclosed=0,menu=false,radio}){
    if(!clips||paused)return
    const v=Math.abs(speed),cycle=next==='cycle',heli=next==='heli',plane=next==='plane',flying=heli||plane
    const engine=engines[next],up=clamp(grade*10),down=clamp(-grade*10)
    const load=clamp(throttle*(1+.55*up))*(1-clamp(braking))
    quietHour=hour<5||hour>=23
    const dawn=hour>=4&&hour<8,evening=hour>=17&&hour<21
    const stupa=/boud|baud|swayam|charumati/i.test(place),pashu=/pashu/i.test(place)
    const aarati=pashu&&evening,fest=tihar&&!quietHour&&hour>=17
    const [x,z]=pos
    const distance=(u,w)=>Math.hypot(u-x,w-z)
    const patan=distance(1573,3634)<distance(318,-151)
    const cx=patan?1573:318,cz=patan?3634:-151
    const party=fest?clamp(1-distance(cx,cz)/74):0
    surface=ground;listenerYaw=yaw
    if(talking.size)for(const [w,v] of talking)locate(w,v,pos)
    if(engine)last=next
    if(ride!==next){rideTime=stride=gear=shift=spool=0;ride=next;previousAltitude=altitude;brake=false}
    // The previous painted frame supplies the rig's actual cycle, including
    // blended strides and the female rig. A half cycle is one foot plant.
    let nextStride=stepPhase*2
    if(stepPhase===undefined){
      // Offline mixes and the map can run without a rendered character.
      const t=clamp((v-3.1)/2.8),run=2.3573+(3.504-2.3573)*t*t*(3-2*t)
      const u=clamp((v-1.55)/1.3),cycleLength=1.214+(run-1.214)*u*u*(3-2*u)
      nextStride=stride+2*v*dt/cycleLength
    }
    if(!ride&&!airborne){
      // Changing gait can briefly move the blended contact phase backwards.
      const crossed=Math.floor(nextStride)!==Math.floor(stride)&&(nextStride-stride+2)%2<1
      if(inAir||(v>.15&&crossed&&ctx.currentTime-lastStep>.14)){
        foot(ground,inAir?7:v,wet,inAir?1.07:1)
        lastStep=ctx.currentTime
      }
    }
    inAir=!ride&&airborne
    stride=nextStride%2
    const wind=flying?airspeed:v
    set('wind',(.24+.12*stall)*clamp(wind/24),.83,320+Math.min(3800,wind*37))
    set('tyre',ride&&!heli&&altitude<.5?(.15+.12*wet+(cycle?.08*down:0))*clamp(v/6):0,1.12,230+v*48)
    const coast=load<.1||down>.4
    set('chain',cycle?clamp(v/2)*(coast?.155+.077*down:.079):0,.23+v*(coast?.12+.05*down:.24))
    fm.update(!menu&&engine&&engine!=='moto'&&engine!=='scooter'&&radio!==false?station:0,aarati||party>.14)
    set('menu',menu?.142:0,undefined,undefined,.35)
    target(roomSend,.12+.24*enclosed);target(reflection,.19*enclosed)
    const diesel=engine==='truck'||engine==='micro'||engine==='jeep'
    let boost=0,rev=0
    rideTime+=dt
    // Let the latch and starter lead the idle. Moving cars respond immediately.
    const car=engine&&engine!=='moto'&&engine!=='scooter'
    const driveGain=car?(.46+.16*load)*Math.max(clamp(v/3),clamp((rideTime-.42)/.8)):1
    if(engine&&engine!=='electric'){
      const old=gear,u=v*(engine==='truck'?1.28:engine==='moto'?1:.9)
      while(u>shifts[gear])gear++
      while(u<shifts[gear-1]-1.1)gear--
      if(old!==gear&&engine!=='scooter')shift=.16
      shift=Math.max(0,shift-dt)
      const idle=.48*Math.sin(ctx.currentTime*8)
      const firing=engine==='scooter'?17+idle+26*clamp(v/7)+v*.87+load*10:13+idle+u*ratios[gear]+load*2
      const pitch=diesel?.46+(firing-13)*.016:firing/40*(engine==='taxi'?1.04:1)
      rev=clamp((firing-15)/54)
      const overrun=(1-load)*rev
      voice('motor',engine,driveGain*(.118+.105*load+.036*overrun+.051*up*load)*(1-shift*3),pitch*(1-.045*up*load),640+load*1260+rev*740)
      voice('parts',engine+'Mech',driveGain*(.049+.135*rev+.048*(1-load)+(diesel?.044:0)),pitch,1900+2700*rev,.11)
      if(diesel)boost=.083*rev*load
    }else if(flying){
      const goal=rotor??(.52+.48*load)
      spool+=(goal-spool)*(1-Math.exp(-dt*(rotor==null?1.3:9)))
      const rpm=.08+.92*spool
      voice('motor',heli?'heli':'prop',(.16+.07*load)*spool,rpm,1750+1800*load)
      voice('parts',heli?'turbine':'plane',spool*(heli?.17:.21),heli?Math.sqrt(rpm):rpm,4200)
      if(plane&&previousAltitude>.5&&altitude<=.5&&airspeed>12)shot('skid',.29,0,1.19)
      previousAltitude=altitude
      warning-=dt
      if(stall&&warning<=0){shot('beep',.15,0,1.53);warning=.78}
    }else{
      voice('motor',engine||null,(.074+.16*load)*clamp(v/2),.29+v*.112,3500)
      voice('parts',engine?'prop':null,.11*clamp(v/6),.38+v*.094,780)
    }
    set('boost',boost,.53+rev*.73)
    set('roar',flying?spool*(.12+.2*load):0,.9+load*.23,810+load*1150)
    if(ride&&!flying&&braking>.55&&!brake&&v>5)shot(ground==='dirt'?'gravel':'skid',.21,0)
    brake=braking>.55
    const outside=(1-.74*indoors)/(1+altitude/44),bed=outside*(car?.89-.13*load:engine||flying?.56-.17*load:1)
    if(!quietHour)horn-=dt
    passing(road,traffic,false,pos,yaw,altitude,dt,outside)
    passing(sky,aircraft,true,pos,yaw,y,dt,1-.67*indoors)
    const quietCourt=/kirtipur|bagh bhairab|uma maheshwor|chilancho/i.test(place)
    const busy=crowd*(1-.64*night)*bed*(quietHour?.17:quietCourt?.32:1)
    // Use each traffic drum's actual phase. Arriving during green is silent.
    let closest,range=64
    for(const signal of signals){
      const [u,w]=signal.post,d=distance(u,w)
      if(d<range){range=d;closest=signal}
    }
    if(closest&&closest===post&&phase!==closest.go&&!quietHour&&phase!=null){
      const [u,w]=closest.post
      play(closest.go<0?'stopWhistle':'goWhistle',{gain:outside*(1-range/64),dx:u-x,dz:w-z})
    }
    post=closest;phase=closest?.go
    const pan=(u,w)=>((u-x)*Math.cos(yaw)+(w-z)*Math.sin(yaw))/Math.max(1,distance(u,w))
    target(loops.deusi.st.pan,pan(cx,cz)*.81,.18)
    set('deusi',party*bed*.24,1,710+party*3200,.43)
    set('lamp',fest?.21*bed*clamp(1-Math.abs(distance(cx,cz)-(patan?6:2.45))/3):0,1,undefined,.17)
    if(fest&&(cracker-=dt)<=0){
      cracker=rnd(7,21)
      shot('crackers',.154*bed,rnd(-1,1),rnd(.71,1.15))
    }
    const balaju=/balaju/i.test(place),u=balaju?-734:1627,w=balaju?-3144:3586
    const spout=balaju||/patan/i.test(place)?clamp(1-distance(u,w)/(balaju?36:24)):0
    set('spout',.39*bed*spout,1,undefined,.22)
    if(spout)target(loops.spout.st.pan,pan(u,w)*.76,.14)
    if(!quietHour&&(ritual-=dt)<=0){
      ritual=1.2
      if(aarati){
        ritual=rnd(12,22)
        shot('conch',.115*bed,-.39)
        shot('damaru',.19*bed,.32)
      }else if(stupa&&hour>=5&&hour<10){
        ritual=rnd(15,26)
        shot('longHorn',.14*bed,.28)
        shot('chime',.1*bed,-.24,1.17,.37)
      }
    }
    if(/rangasala|stadium/i.test(place)&&hour>11&&hour<20&&(cheering-=dt)<=0){
      cheering=rnd(12,32)
      shot('cheer',.21*bed*clamp(1-distance(584,875)/225),pan(584,875))
    }
    storm-=dt
    if(rain>.68&&flash>.075&&storm<=0){
      storm=9
      shot('distant',.32*bed,rnd(-1,1),rnd(.83,1.08),rnd(1.7,3.8))
    }
    set('left',.17*busy);set('right',.17*busy,1.037)
    set('rain',rain*.104*bed,1.27)
    // A fabric canopy damps high drops. Thin sheet metal rings above the street.
    const roof=clamp(indoors+enclosed*.72)
    set('tin',rain*(car?.25:.138+.13*roof),car?.61:.86+.31*roof,car?1640:2350+3650*roof,.18)
    set('river',water*bed*.3)
    set('drone',!ride&&!menu&&evening&&(stupa||pashu)?.146*bed:0,1+.006*Math.sin(ctx.currentTime*.63),undefined,.74)
    set('bugs',night*(1-rain*.8)*.122*bed)
    street-=dt*(.18+busy)
    if(street<=0){
      street=rnd(1.8,4.9)
      const key=['metal','call',traffic.length?'bell':'traffic','shutter','bell'][Math.floor(rnd(0,5))]
      shot(key,.15*busy,rnd(-.96,.96),rnd(.83,1.08))
    }
    bird-=dt
    if(bird<=0){
      bird=dawn?rnd(1.8,5):rnd(5,13)
      const key=(pashu||/swayam/i.test(place))&&Math.random()<.43?'monkey':
        Math.random()<night?'dog':Math.random()<.52?'crow':dawn?'myna':'coo'
      shot(key,bed*(quietHour?.033:.094-rain*.041),rnd(-1,1))
    }
    local-=dt
    if(local<=0&&!quietHour){
      local=rnd(5,13)
      if(stupa)shot('wheel',.18*bed,rnd(-.86,.86))
      if(/school|vidya|college/i.test(place)&&hour>8&&hour<16)shot('school',.19*bed,rnd(-.74,.74))
      if(pashu&&evening){
        for(let i=0;i<6;i++)shot('chime',.092*bed,rnd(-.45,.45),rnd(1.22,1.58),i*.29)
      }
    }
    kitchen-=dt
    if(kitchen<=0){
      kitchen=rnd(24,61)
      if(evening)shot('cooker',.12*busy,rnd(-1,1))
    }
    bell-=dt
    if(bell<=0&&!quietHour){
      let dist=stupa||pashu?21:60,pan=0
      for(const [x,z] of temples){
        const dx=x-pos[0],dz=z-pos[1],d=Math.hypot(dx,dz)
        if(d<dist){dist=d;pan=(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,d)}
      }
      if(dist<60){
        const a=.21*(1-dist/60)*bed
        if(Math.random()<.32){
          shot('chime',a*.7,pan);shot('chime',a*.5,pan,1.49,.33)
        }else shot('temple',a,pan)
        bell=rnd(7,17)
      }else bell=.3
    }
  }
  return {prepare,nextStation,get station(){return stations[station]},get ready(){return !!clips},get state(){return ctx?.state??'none'},open,start,pause,mute,get muted(){return muted},play,speak,silence,update}
}
