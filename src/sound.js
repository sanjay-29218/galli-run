/*city*/import {lakeside,lapping,airfield} from './pokhara/life.js'
/*end*/import {roadMix} from './vehicle-sound.js'
import {pipeRate} from './engine-bank.js'
import {BIKES} from './ride.js'
import {CARS} from './car.js'
import {recordings,voices,fieldLibrary} from './foley.js'
import {receiver,stations} from './radio/desk.js'
import {street as townSounds} from './radio/street.js'
import {bank,driveAndFight,rate,rnd,clamp} from './bank.js'

// Heard until the recordings have arrived, or when they are refused: [clip of the bank, pitch, level].
const stand={
  motorcycle:['engine',1,.8],bikeRev:['engine',1.5,.8],classic:['engine',.62,1],classicRev:['engine',1,1],
  vespa:['engine',1.35,.7],vespaRev:['engine',1.8,.7],sedan:['engine',.8,.7],petrolRev:['engine',1.2,.7],
  diesel:['engine',.55,1],busRev:['engine',.85,1],motorWhir:['turbine',.6,.4],tempo:['turbine',.35,.4],
  rotor:['engine',.4,1.2],fly:['engine',1.7,.9],airliner:['air',.6,.35],chain:['murmur',2.4,.25],
  road:['murmur',1.1,.8],pave:['murmur',.8,1],rough:['murmur',1.4,.9],cabin:['murmur',.5,1],
  square:['murmur',.7,.45],market:['murmur',.75,.5],lane:['murmur',.55,.4],court:['murmur',.6,.3],junction:['murmur',.45,.8],
  airport:['murmur',.4,.6],workshop:['murmur',.6,.45],river:['murmur',1.6,.6],wind:['murmur',.6,.8],drip:['spout',.5,.4],
  streetRain:['air',1,.35],roof:['air',.7,.4],
  horn:['hoot',1,1],peep0:['hoot',2,.6],peep1:['hoot',1.9,.6],peep2:['hoot',1.8,.6],scoot:['hoot',1.32,.8],toot:['hoot',.93,1],traffic:['hoot',.8,1],tune:['hoot',.62,1.1],
  slap:['doorClose',1.5,.8],bell:['strike',2.6,.7],ghanta:['strike',1.7,.8],temple:['strike',.55,1],chime:['strike',1,.9],bowl:['strike',.8,.7],
  shift:['ratchet',1.14,.62],airBrake:['jump',.74,.53],brakes:['spring',1.2,.6],skid:['gravel',.9,.35],
  startCar:['engine',.9,.8],startTruck:['engine',.6,1],startBike:['kick',1,1],distant:['crackers',.22,.8],thunder:['crackers',.3,1]
}
// Sounds at once; with what is still fading out never above 24 and 12. The radio's notes come on top.
const MOST=22,FEW=11

export function sound({context,bankData,unlocked,radio:radioWorker,fields=fieldLibrary(matchMedia("(pointer:coarse)").matches||Math.min(screen.width,screen.height)<560)}={}){
  const mix={music:1,cityVolume:1,voices:1},channels={}
  function volume(key,value){
    mix[key]=clamp(value)
    if(channels[key])target(channels[key].gain,mix[key])
    if(dry&&key==='cityVolume')target(dry.gain,mix[key])
  }
  let fm,station=1,homes,laneSend,again,echo,exterior,wide,cutoff=18000,occlusion
  const phone=fields.phone,most=phone?FEW:MOST
  // The recording if it is here, or else what the bank has instead.
  const real=key=>fields.get(key)
  const spare=key=>clips[key]?[key,1,1]:stand[key]
  let playing=0

  if(!context)try{
    const saved=globalThis.localStorage.getItem('galli.fm')
    if(saved!==null&&stations[+saved])station=+saved
  }catch{}
  function nextStation(){
    station=(station+1)%stations.length
    if(!context)try{globalThis.localStorage.setItem('galli.fm',station)}catch{}
    if(clips&&!paused)shot('static',.17,0)
    return stations[station]
  }
  let submerged=false,muffle,under,dry,roomSend,reflection,ctx,clips,bus,master,timer,paused=false,muted=false,last='moto',ride=null
  let stride=0,side=1,street=.45,bird=rnd(1,6),bell=1
  const loops={},shots=new Set()
  // The samples take about a second to make, so a worker does it while the game loads.
  let samples=bankData,waiting=false,busy=false,finishBank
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
    const done=data=>{samples=data??bank();if(waiting)start()}
    try{
      const url=URL.createObjectURL(new Blob([SOUND_WORKER],{type:'text/javascript'})),worker=new Worker(url)
      busy=true
      const close=()=>{worker.terminate();URL.revokeObjectURL(url)}
      worker.onmessage=e=>{
        performance.mark('open:bank')
        finishBank=()=>{
          worker.onmessage=message=>{install(message.data);close()}
          worker.onerror=()=>{close();install(driveAndFight())}
          worker.postMessage('play')
        }
        done(e.data)
      }
      worker.onerror=()=>{finishBank=null;close();done()}
    }catch{done()}
  }
  const targets=new WeakMap()
  function target(p,x,time=.055){
    if(targets.get(p)===x)return
    targets.set(p,x)
    p.setTargetAtTime(x,ctx.currentTime,time)
  }
  function loop(key,clip,data,pan,hz){
    const src=ctx.createBufferSource(),gain=ctx.createGain(),st=ctx.createStereoPanner()
    const tail=ctx.createBiquadFilter(),bed=key.startsWith('bed'),nodes=[src,tail,gain,st]
    src.buffer=data;src.loop=true
    gain.gain.value=0;st.pan.value=pan
    tail.type='lowpass';tail.frequency.value=hz
    const from=bed||key.startsWith('pass')||key.startsWith('exhaust')?Math.random()*data.duration:0
    src.connect(tail).connect(gain).connect(st).connect(clip==='menu'||clip==='deusi'?channels.music:
      key==='bedvoices'?channels.voices:bed?wide:key.startsWith('pass')?exterior:bus)
    src.start(0,from)
    playing++
    return loops[key]={clip,src,gain,nodes,st,volume:gain.gain,pitch:src.playbackRate,cut:tail.frequency,
      pan,hz,level:0,rate:1,pipe:key.startsWith('exhaust')}
  }
  // Opening the sound device blocks for 0.1 to 0.2 s. The title screen can do that
  // ahead of the first key; it stays silent until the player's tap resumes it.
  function open(){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!ctx&&(context||unlocked||Audio))ctx=context||unlocked||new Audio()
    return ctx
  }
  function install(data){
    for(const [name,d] of Object.entries(data)){
      const b=clips[name]=ctx.createBuffer(1,d.length,name.startsWith('pipe')?pipeRate:rate)
      b.copyToChannel(d,0)
    }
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
      install(samples)
      finishBank?.();finishBank=null
      samples=null
      for(const key in mix){
        const channel=channels[key]=ctx.createGain()
        channel.gain.value=mix[key]
      }
      bus=channels.cityVolume
      exterior=ctx.createBiquadFilter();exterior.frequency.value=Math.min(ctx.sampleRate/2,cutoff);exterior.connect(bus)
      // A place surrounds the listener. The beds are single takes; a short different scatter for
      // each ear spreads them out, once for all of them.
      wide=exterior
      if(!phone){
        wide=ctx.createConvolver()
        wide.normalize=false
        const scatter=ctx.createBuffer(2,Math.round(ctx.sampleRate*.045),ctx.sampleRate)
        for(let c=0;c<2;c++){
          const d=scatter.getChannelData(c)
          d[0]=.55
          for(let i=0;i<90;i++)d[Math.floor(d.length*(i+Math.random())/90)]+=(Math.random()<.5?-1:1)*.125*Math.exp(-1.6*i/90)
        }
        wide.buffer=scatter;wide.connect(exterior)
      }
      master=ctx.createGain();master.gain.value=0
      const room=ctx.createConvolver(),ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*.72),ctx.sampleRate)
      for(let c=0;c<2;c++){
        const d=ir.getChannelData(c)
        for(let i=0;i<d.length;i++)d[i]=i<.018*ctx.sampleRate?0:rnd(-1,1)*Math.exp(-7*i/d.length)
      }
      room.buffer=ir
      under=ctx.createGain()
      bus.connect(under)
      // A short bright room for lanes, the long one for courts, and an echo that comes back again
      // between two walls or under an arch (src/radio/space.js).
      const lane=ctx.createConvolver(),near=ctx.createBuffer(2,Math.round(ctx.sampleRate*.17),ctx.sampleRate),back=ctx.createGain(),close=ctx.createGain()
      for(let c=0;c<2;c++){
        const d=near.getChannelData(c)
        for(let i=Math.round(.006*ctx.sampleRate);i<d.length;i++)d[i]=rnd(-1,1)*Math.exp(-6.5*i/d.length)
      }
      lane.buffer=near;again=back.gain;again.value=0;laneSend=close.gain;laneSend.value=0
      const send=ctx.createGain(),comp=ctx.createDynamicsCompressor(),limit=ctx.createWaveShaper()
      roomSend=send.gain;roomSend.value=.12
      const lag=ctx.createDelay(.1),early=ctx.createGain(),soft=ctx.createBiquadFilter()
      echo=lag.delayTime;echo.value=.036;soft.frequency.value=3800
      reflection=early.gain;reflection.value=0
      under.connect(lag).connect(soft).connect(early).connect(comp)
      soft.connect(back).connect(lag)
      under.connect(close).connect(lane).connect(comp)
      channels.music.connect(comp);channels.voices.connect(comp)
      dry=ctx.createGain();dry.gain.value=mix.cityVolume;dry.connect(comp) // Close sounds bypass the 36 ms reflection and room tail.
      comp.threshold.value=-14;comp.knee.value=9;comp.ratio.value=5
      comp.attack.value=.003;comp.release.value=.17
      limit.curve=Float32Array.from({length:2049},(_,i)=>.94*Math.tanh(i/1024-1))
      under.connect(send).connect(room).connect(comp)
      muffle=ctx.createBiquadFilter();muffle.frequency.value=ctx.sampleRate/2;muffle.Q.value=-3
      under.connect(comp).connect(limit).connect(master).connect(muffle).connect(ctx.destination)
      fm=receiver(ctx,clips,channels.music,{phone,worker:radioWorker,onClips:made=>{
        for(const [name,data] of Object.entries(made)){clips[name]=ctx.createBuffer(1,data.length,16000);clips[name].copyToChannel(data,0)}
      }})
      homes=townSounds({
        loop:(name,level,pitch,hz,pan)=>faint('town'+name,name,level,pitch,hz,pan,.45),
        shot:(name,level,pan,pitch,hz)=>shot(name,level,pan,pitch,0,0,hz)
      })
      fields.ahead?.()
      if(!ctx.startRendering)setTimeout(()=>fm.open(),4000)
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
    const sample=spoken?.[key]??clips[w.gender==='female'?'hurtF':'hurt']
    if(!sample)return
    const src=ctx.createBufferSource(),g=ctx.createGain(),st=ctx.createStereoPanner()
    src.buffer=sample
    src.playbackRate.value=pitch
    const v={src,g,st,level:spoken?.[key]?.72:levels.hurt}
    g.gain.value=0;locate(w,v,pos)
    src.connect(g).connect(st).connect(channels.voices)
    talking.set(w,v)
    src.onended=()=>{
      if(talking.get(w)===v)talking.delete(w)
      src.disconnect();g.disconnect();st.disconnect()
      if(!talking.size)target(under.gain,1,.3)
    }
    target(under.gain,.55,.06) // The street makes way for a voice.
    src.start()
  }
  function shot(key,level,pan,pitch=rnd(.96,1.04),delay=0,heel=0,hz=0){
    const contact=/^(fist|boot|guard|swing|stoneFall|earthFall)/.test(key)
    // Keep a place for the instant of impact, even in a busy street.
    const limit=contact?most+1:heel?99:level<.16?most-3:most
    if(muted||paused||level<=.0001||shots.size>=(phone?7:14)||playing+shots.size>=limit)return
    let sample=contact?clips[key]:recorded?.[key]??real(key)
    if(!sample){
      const at=ctx.currentTime,near=fields.near(key),other=near?null:spare(key)
      fields.load(key).then(data=>{
        if(data&&!other&&ctx.currentTime-at<delay+.4)shot(key,level,pan,pitch,Math.max(0,delay+at-ctx.currentTime),heel,hz)
      }).catch(()=>{})
      sample=other&&clips[other[0]]
      if(!sample)return
      pitch*=other[1];level*=other[2]
    }
    const src=ctx.createBufferSource(),g=ctx.createGain(),st=ctx.createStereoPanner(),dull=hz&&ctx.createBiquadFilter()
    src.buffer=sample;src.playbackRate.value=pitch
    g.gain.value=level*rnd(.93,1.05);st.pan.value=Math.max(-1,Math.min(1,pan))
    if(dull)dull.frequency.value=hz
    ;(dull?src.connect(dull):src).connect(g).connect(st).connect(heel||contact||key==='bump'||homely.test(key)?dry:
      /^(school|hurt)/.test(key)?channels.voices:key==='static'?channels.music:exterior)
    shots.add(src)
    src.onended=()=>{shots.delete(src);src.disconnect();dull&&dull.disconnect();g.disconnect();st.disconnect()}
    const start=ctx.currentTime+delay,end=start+src.buffer.duration/pitch
    if(heel){
      const sustain=g.gain.value
      g.gain.setValueAtTime(sustain*heel,start)
      g.gain.linearRampToValueAtTime(sustain,start+.064)
    }
    // A loop reused as a reverse-thrust burst also needs silent endpoints.
    if(key==='airliner'){
      const a=g.gain.value
      g.gain.setValueAtTime(0,start)
      g.gain.linearRampToValueAtTime(a,start+.19)
      g.gain.linearRampToValueAtTime(0,end)
    }
    src.start(start)
  }
  // Gameplay families cover new models. Override when the powertrain
  // differs from the handling model (electric scooter, pedal rickshaw).
  const families={cargo:'scooter',rickshaw:'cycle',electric:'electric',tempo:'electric',
    taxi:'taxi',hatch:'taxi',pickup:'jeep',police:'jeep',van:'micro',private:'truck',tipper:'truck',bus:'truck'}
  const motors={
    cycle:['chain','chain','bell'],moto:['motorcycle','bikeRev','horn'],classic:['classic','classicRev','horn'],scooter:['vespa','vespaRev','scoot'],
    electric:['motorWhir','tempo','scoot'],taxi:['sedan','petrolRev','toot'],petrol:['sedan','petrolRev','horn'],
    jeep:['diesel','busRev','horn'],truck:['diesel','busRev','tune'],micro:['diesel','busRev','traffic'],
    heli:['rotor'],prop:['fly'],jet:['airliner']
  }
  // Most horns on the road belong to motorcycles, and no two sound the same.
  const horns={moto:['peep0','peep1'],classic:['peep1','peep2'],scooter:['peep0','scoot'],taxi:['toot','peep2'],petrol:['horn','toot'],
    jeep:['horn','peep2'],micro:['traffic','peep2'],truck:['tune','traffic']}
  function hornOf(kind,own){
    const of=family(kind),two=horns[of]
    return two?two[own?0:Math.random()<.6?0:1]:motors[of][2]||'horn'
  }
  function family(kind){
    const bike=BIKES[kind],car=CARS[kind],base=bike?.family||car?.family||kind
    if(kind==='classic'||kind==='cruiser'||bike?.tune?.[0]<.7)return 'classic' // The slow thump of the big single.
    return (Object.hasOwn(families,kind)&&families[kind])||(Object.hasOwn(families,base)&&families[base])||(Object.hasOwn(motors,base)?base:
      bike?'moto':car?.big||/bus|truck|lorry|tanker/i.test(kind)?'truck':/bicycle|cycle/i.test(kind)?'cycle':
      /scoot/i.test(kind)?'scooter':/bike|moto/i.test(kind)?'moto':'petrol')
  }
  // What the player's own hand does is heard close by, without the street's echo.
  const homely=/^(tap|cash|map(Open|Close)|mission|pickup|done|stamp|camera)/
  const levels={cheer:.58,damaru:.41,startBike:.3,airBrake:.24,conch:.16,wheel:.29,stopWhistle:.18,goWhistle:.16,moo:.29,screech:.22,flutter:.43,horn:.43,bell:.22,mount:.34,dismount:.32,kick:.37,bump:.104,skid:.34,stamp:.4,pickup:.37,done:.41,tap:.38,
    doorOpen:.32,doorClose:.4,heliDoor:.39,startCar:.34,startTruck:.4,crash:.46,heavy:.61,glass:.41,gravel:.36,
    whoosh:.18,punch:.39,kickHit:.43,block:.34,hurt:.19,fall:.38,heal:.13,knockout:.35,
    jump:.36,cash:.22,missionStart:.26,missionFail:.25,passengerIn:.28,passengerOut:.28,camera:.23,
    mapOpen:.21,mapClose:.21,thunder:.62,distant:.39}
  const aliases={carDoorOpen:'doorOpen',carDoorClose:'doorClose',engineStart:'startCar',truckStart:'startTruck',
    carStart:'startCar',crashLight:'crash',crashHeavy:'heavy',skidAsphalt:'skid',skidGravel:'gravel',
    checkpoint:'pickup',missionDone:'done',cameraShutter:'camera',uiTick:'tap',thunderFar:'distant'}
  const previous={},contacts={punch:'fist',kickHit:'boot',whoosh:'swing',block:'guard'}
  function variant(key,count){
    const last=previous[key]
    const pick=last===undefined?Math.floor(rnd(0,count)):(last+1+Math.floor(rnd(0,count-1)))%count
    previous[key]=pick
    return key+pick
  }
  function foot(ground,v,wet,gain=1,pan=0){
    const jog=clamp((v-1.5)/2.7),rush=clamp((v-4.2)/2.8)
    const level=gain*(.047+.015*jog+.009*rush)
    const heel=.81+.24*jog+.19*rush
    side=-side
    shot(variant((clips[ground+'0']||recorded?.[ground+'0'])?ground:'stone',6),level,pan+side*.13,rnd(.96,1.035)+rush*.035,0,heel)
    if(wet)shot(variant('splash',2),level*.37*wet,pan+side*.16,rnd(.96,1.09),.017,1)
  }
  // The ambulance's two tones, twice, then quiet. Pressing again before the end does nothing.
  let siren1=0
  function siren(){
    const t=ctx.currentTime
    if(t<siren1)return
    siren1=t+1.75;fm.duck(1.2)
    const o=ctx.createOscillator(),soft=ctx.createBiquadFilter(),g=ctx.createGain()
    o.type='sawtooth';soft.frequency.value=2100;soft.Q.value=1.2;g.gain.value=0
    for(let i=0;i<4;i++)o.frequency.setTargetAtTime(i%2?585:780,t+i*.42,.012)
    o.frequency.value=780
    g.gain.setTargetAtTime(.062,t,.02);g.gain.setTargetAtTime(0,t+1.62,.03)
    o.connect(soft).connect(g).connect(exterior);o.start(t);o.stop(t+1.8)
    o.onended=()=>{o.disconnect();soft.disconnect();g.disconnect()}
  }
  let surface='stone',listenerYaw=0,bark=0,rideTime=0
  function play(name,{female=false,final=false,gain=1,pan=0,dx=0,dz=0,ground=surface,far=false,kind=last}={}){
    if(!clips||paused||muted)return
    // Behind a wall it is not only quieter but dull.
    const wall=(dx||dz)&&occlusion?.(dx,dz)
    if(wall)gain*=.42
    if(dx||dz)pan=.9*(dx*Math.cos(listenerYaw)+dz*Math.sin(listenerYaw))/Math.max(1,Math.hypot(dx,dz))
    if(name==='siren')return siren()
    if(quietHour&&(name==='conductor'||name==='stopWhistle'))return
    // The conductor slaps the door: twice to go, once to stop.
    if(name==='conductor'){
      const hz=dx||dz?6500/(1+Math.hypot(dx,dz)*.06):0
      shot('slap',.34*gain,pan,rnd(.95,1.05),0,0,hz)
      if(Math.random()<.7)shot('slap',.29*gain,pan,rnd(1,1.08),rnd(.2,.27),0,hz)
      return
    }
    if(name==='stopWhistle'||name==='goWhistle')shot(name,.031*gain,-pan,.978,.118)
    if(name==='bark'){
      bark=(bark+1+Math.floor(Math.random()*2))%3
      return shot('bark'+bark,.62*gain,pan)
    }
    if(name==='step'||name==='footstep')return foot(ground,1.5,0,gain,pan)
    // Hard falls already have a body impact from the injury event before update.
    if(name==='land'||(name==='fall'&&inAir&&!dx&&!dz)){
      inAir=false
      lastStep=ctx.currentTime
      if(name==='land')return foot(ground,7,0,1.07*gain,pan)
    }
    if(name==='splash')return shot(variant('splash',2),gain,pan,.75)
    const impact=name==='fall'?(ground==='dirt'||ground==='grass'?'earthFall':'stoneFall'):Object.hasOwn(contacts,name)&&contacts[name]
    if(impact){
      // A first swing can beat the second worker message on a slow phone.
      const clip=clips[impact+'0']?variant(impact,5):name==='punch'?variant(name,5):name
      return shot(clip,levels[name]*gain,pan,rnd(.94,1.04),0,0,clips[impact+'0']?0:900)
    }
    if(name==='hurt')return shot(female?'hurtF':'hurt',levels.hurt*gain,pan,final?.76:undefined)
    name=aliases[name]||name
    if(name==='kick')name='startBike'
    if(name==='thunder'&&far)name='distant'
    if(name==='call')name='conch'
    if(!Object.hasOwn(levels,name))return
    if(['horn','crash','heavy','missionStart','missionFail','pickup','done','stamp','cash'].includes(name))
      fm.duck(name==='horn'?.54:1.1)
    if(name==='done'&&fm.done())return // the few bars of src/radio instead of the old jingle
    const key=name==='horn'?hornOf(kind,!dx&&!dz):name
    if(key==='bell'&&kind==='rickshaw')return shot(key,.26*gain,pan,.79)
    shot(key,(name==='horn'&&key!=='horn'?/^peep/.test(key)?.43:.3:levels[name])*gain,pan,undefined,0,0,wall?750:0)
  }
  // Keep the same graph across speed changes. Swap only on a change of
  // vehicle family, allowing the previous source a short tail before disposal.
  function voice(key,clip,level,pitch=1,hz=9000,pan=0,fade=.055){
    let l=loops[key],data,other
    if(!clip&&!l)return
    // A recording that is playing stays, whatever the cache has let go of since.
    if(clip&&!(l?.clip===clip&&l.real)){
      data=/^(pipe|freewheel|mesh|spool|coil)/.test(clip)?clips[clip]:real(clip)
      if(!data){
        fields.request(clip)
        other=spare(clip);data=other&&clips[other[0]]
        if(!data)clip=null
      }
    }
    if(l&&(l.clip!==clip||!l.real&&data&&!other)){
      const {src,gain,nodes}=l
      playing--
      target(gain.gain,0,fade>.1?fade:.012)
      src.onended=()=>{for(const n of nodes)n.disconnect()}
      const end=ctx.currentTime+(fade>.1?fade*6:.09)
      src.stop(end)
      delete loops[key];l=null
    }
    if(!clip)return
    if(!l){
      l=loop(key,clip,data,pan,hz)
      l.real=!other;l.by=other?other[1]:1;l.gainBy=other?other[2]:1
      l.pitch.value=l.rate=pitch*l.by
    }
    // Avoid queuing nearly identical ramps on the sound thread every
    // frame. Compare against the last *sent* value so slow glides still
    // travel all the way. Keep the tighter tolerance for the crank.
    const now=ctx.currentTime
    level*=l.gainBy
    pitch*=l.by
    if(Math.abs(l.pan-pan)>.015)l.st.pan.setTargetAtTime(l.pan=pan,now,.055)
    if(l.level!==level&&(!level||!l.level||Math.abs(l.level-level)>.018*level+.00035))
      l.volume.setTargetAtTime(l.level=level,now,fade)
    if(Math.abs(l.rate-pitch)>(l.pipe?.0008:.0025))
      l.pitch.setTargetAtTime(l.rate=pitch,now,l.pipe?.023:.055)
    if(Math.abs(l.hz-hz)>.025*hz)l.cut.setTargetAtTime(l.hz=hz,now,.055)
  }
  // The same for what is often silent: no source runs while nothing is heard.
  const faint=(key,clip,level,...more)=>voice(key,level>(phone?.02:.0006)?clip:null,level,...more)
  const drive=roadMix(voice,shot,phone)
  const road=Array.from({length:phone?3:6},(_,i)=>({key:'pass'+i})),sky=Array.from({length:phone?1:3},(_,i)=>({key:'passAir'+i}))
  let passTime=0,roadCount=0,airCount=0
  let horn=3,local=1.6,kitchen=6,warning=0,spool=0,previousAltitude=0
  // Match moving sources spatially even when the caller re-sorts by distance.
  function passing(pool,list,air,pos,yaw,y,dt,volume){
    const cos=Math.cos(yaw),sin=Math.sin(yaw)
    let engines=0
    for(const p of pool){p.used=false;if(p.clip)engines++}
    for(let i=0;i<Math.min(pool.length,list.length,air?9:Math.max(1,most-3-playing+engines));i++){
      const {kind,x,z,y:h=0,speed=0,dx=0,dz=0,agl=h}=list[i]
      const clip=air?(kind==='heli'?'heli':kind==='plane'?'prop':'jet'):family(kind)
      if(clip==='cycle'&&speed<.2)continue
      const a=x-pos[0],b=z-pos[1],d=Math.max(1,Math.hypot(a,b,(air?h:0)-y))
      if(d>(air?2200:105))continue
      let slot,best=Infinity
      for(const p of pool){
        if(p.used)continue
        const cost=p.clip===clip?(x-p.x)**2+(z-p.z)**2:p.clip?1e7:1e6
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
        shot('airliner',level*.66,pan,.69,.16)
      }
      const blocked=!air&&occlusion?.(a,b)
      // Idle or revving, with some play between, or a car in a queue would change its engine all the time.
      p.fast=!air&&speed>(same?p.fast?2.4:4.8:3.6)
      voice(p.key,motors[clip][p.fast?1:0],level*(jet?.34:air?.26:heavy?.18:.125)*(blocked?.48:1),
        (air?pitch:.61+.57*pitch)*doppler,blocked?570:600+near*7600,pan)
      if(!air&&!quietHour&&horn<=0&&d<37&&speed>1){
        shot(hornOf(kind),level*.22,pan,doppler,0,0,blocked?700:1200+near*8000)
        horn=rnd(6,17)
      }
      if(!air&&clip==='truck'&&same&&p.speed>1&&speed<.6)shot('airBrake',level*.24,pan,rnd(.9,1.1),0,0,900+near*9000)
      p.speed=speed
      p.used=true;p.clip=clip;p.x=x;p.z=z;p.d=d;p.agl=agl
    }
    for(const p of pool)if(!p.used&&p.clip){voice(p.key,null);p.clip=null}
  }
  const beds=['market','square','court','airport','garden','junction','fields','workshop','lane']
  const voiced=new Set()
  const felt={} // for the music, see src/radio/desk.js
  let post,phase,cracker=2.8,storm=0,ritual=1.2,cheering=3,quietHour=false
  let inAir=false,lastStep=-1,dripping=0,detail=4,goats=9
  // Every place swells and thins out in its own slow time, and never runs at quite the same speed
  // when its take comes round again.
  function bedLoop(clip,gain,pan=0,pitch=1,hz=9000){
    if(gain<=(phone?.02:.0006)){
      if(loops['bed'+clip])voice('bed'+clip,null,0,1,9000,0,.38)
      return
    }
    gain*=.86+.14*Math.sin(ctx.currentTime*(.11+.013*(clip.length%5))+clip.charCodeAt(1))
    pitch*=1+.022*Math.sin(ctx.currentTime*.083+clip.charCodeAt(0))
    faint('bed'+clip,clip==='voices'?'market':clip,gain,pitch,hz,pan,.38)
  }
  function update({bathing,stepPhase,airborne=false,dt=0,pos=[0,0],yaw=0,speed=0,ride:next=null,throttle=0,braking=0,wet=0,rain=wet,night=0,crowd=0,temples=[],
    firstPerson=false,handbrake=false,skid=0,slope=0,
    ground='stone',rotor,airspeed=Math.abs(speed),altitude=0,y=altitude,exposed=false,stall=false,traffic=[],aircraft=[],water=0,
    grade=0,gear:chosen,events=[],signals=[],tihar=false,flash=0,indoors=0,/*city*/gig=false,/*end*/place='',hour=night>.5?23:12,enclosed=0,menu=false,radio,mood,scene,space,blocked,mainRoad=false,old=false}){
    if(!clips||paused)return
    if(!!bathing?.under!==submerged){
      submerged=!!bathing?.under
      target(muffle.frequency,submerged?460:ctx.sampleRate/2,.065)
    }
    const v=Math.abs(speed),motor=next&&family(next),cycle=motor==='cycle',heli=next==='heli',plane=next==='plane',flying=heli||plane
    const engine=next&&!cycle&&!flying?motor:null,up=clamp(grade*10),down=clamp(-grade*10)
    const load=clamp(throttle*(1+.55*up))*(1-clamp(braking))
    quietHour=hour<5||hour>=23
    const dawn=hour>=4&&hour<8,evening=hour>=17&&hour<21
    const stupa=/boud|baud|swayam|charumati/i.test(place),pashu=/pashu/i.test(place)
    const aarati=pashu&&evening,fest=tihar&&!quietHour&&hour>=17
    const [x,z]=pos
    occlusion=blocked
    const distance=(u,w)=>Math.hypot(u-x,w-z)
    const patan=distance(1573,3634)<distance(318,-151)
    const cx=patan?1573:318,cz=patan?3634:-151
    const party=fest?clamp(1-distance(cx,cz)/74):0
    surface=ground;listenerYaw=yaw
    if(talking.size){
      for(const [w,v] of talking)locate(w,v,pos)
      if(mix.voices>0)fm.duck(.1)
    }
    if(engine||cycle)last=next
    if(ride!==next){
      if(!next&&ride&&rideTime>.7&&ride!=='plane'&&!['cycle','electric','heli'].includes(family(ride)))
        shot('stop',.18,0,CARS[ride]?.89:1.14)
      rideTime=stride=spool=0;ride=next;previousAltitude=altitude
    }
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
        if(bathing)shot(variant('splash',2),bathing.swimming?.24:.15,0,rnd(.78,1.2))
        else foot(ground,inAir?7:v,wet,inAir?1.07:1)
        lastStep=ctx.currentTime
      }
    }
    inAir=!ride&&airborne
    stride=nextStride%2
    const single=engine==='moto'||engine==='classic'
    const car=engine&&!single&&engine!=='scooter'&&next!=='electric'
    const wind=flying?airspeed:ride?0:exposed?v+10:v
    // Gusts: three slow waves that never line up. In the air they carry most of the wind.
    const now=ctx.currentTime,gust=clamp(.5+.27*Math.sin(now*.53)+.2*Math.sin(now*1.27+1)+.14*Math.sin(now*2.9+2))
    faint('wind','air',((heli?.05:plane?.075:.19)*(flying?.35+1.1*gust:.8+.4*gust)+.12*stall)*clamp(wind/(flying?38:24))**(flying?1.5:1),.83,
      320+Math.min(3800,wind*(flying?24+22*gust:37)),0,.2)
    rideTime+=dt
    drive({dt,kind:flying?null:ride,key:cycle?'cycle':engine,clips:motors[engine],v,
      top:(CARS[ride]||BIKES[ride])?.top||21,load,up,down,age:rideTime,inside:firstPerson,
      ground,wet,braking,handbrake,skid,gear:chosen,grade:grade+slope})
    if(scene)fm.scene=scene
    felt.dt=dt;felt.mute=menu||radio===false;felt.fight=felt.mute?0:mood?.fight??0;felt.chase=felt.mute?0:mood?.chase??0
    felt.flying=!felt.mute&&flying&&altitude>4;felt.height=clamp(altitude/90)
/*city*/    // Pokhara. The cafés of Lakeside play from half past five, louder at each door, off the street after eleven.
    const strip=globalThis.POKHARA?lakeside(x,z):0,cafes=strip>0&&!menu&&hour>=17.5&&hour<23
    const live=gig?1:cafes?strip*(.22+.4*Math.max(0,Math.sin(x*.031+z*.043))):0
    const cafe=live&&!felt.mute&&!(car&&station)
    felt.volume=cafe?live*(1-.45*indoors):1
    if(cafe)fm.update(gig?1:Math.floor((z+4e3)/420)%2?3:1,false,felt);else
/*end*/    fm.update(!menu&&car&&radio!==false?station:0,aarati||party>.14,felt)
    faint('menu','menu',menu?.142:0,1,12000,0,.35)
    const court=stupa||pashu||/temple|durbar|bhairab|bahal|mandir/i.test(place)/*city*/||globalThis.POKHARA&&/bindhyabasini$|tal barahi/i.test(place)/*end*/
    if(space){
      const [first,strong,more,near,far]=homes.room(space,indoors)
      target(echo,first,.25);target(reflection,strong,.2);target(again,more,.2);target(laneSend,near,.2);target(roomSend,far+(court?.08:0),.2)
    }else{target(roomSend,.12+.24*enclosed+(court?.15:0));target(reflection,.19*enclosed+(court?.1:0))}
    cutoff=15500/(1+enclosed*2+indoors*8+(car&&firstPerson?6:0)+altitude/21)
    target(exterior.frequency,Math.min(ctx.sampleRate/2,cutoff),.19)
    if(flying){
      const goal=rotor??(.52+.48*load)
      spool+=(goal-spool)*(1-Math.exp(-dt*(rotor==null?1.3:9)))
      const rpm=.08+.92*spool
      voice('motor',heli?'rotor':'fly',(.18+.12*load)*spool,rpm,2800+2600*load)
      voice('parts',heli?'turbine':'airliner',spool*(heli?.04:.075),heli?Math.sqrt(rpm):rpm,4200)
      if(plane&&previousAltitude>.5&&altitude<=.5&&airspeed>12)shot('skid',.29,0,1.19)
      previousAltitude=altitude
      warning-=dt
      if(stall&&warning<=0){shot('beep',.15,0,1.53);warning=.78}
    }else{
      voice('motor',null);voice('parts',null)
    }
    const outside=(1-.74*indoors)/(1+altitude/44),bed=outside*(car?.89-.13*load:engine||flying?.56-.17*load:1)
    if(!quietHour)horn-=dt
    // These distant voices glide between positions. Sample motion at
    // 15 Hz or less, but react to arrivals and exits in the same frame.
    passTime+=dt
    if(traffic.length!==roadCount||aircraft.length!==airCount||passTime>=1/15){
      if(traffic.length||roadCount)passing(road,traffic,false,pos,yaw,altitude,passTime,outside*(engine?.53:1))
      if(aircraft.length||airCount)passing(sky,aircraft,true,pos,yaw,y,passTime,(1-.67*indoors)*(car?.74:1))
      roadCount=traffic.length;airCount=aircraft.length;passTime=0
    }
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
    faint('deusi',fields.near('bhajan')?'bhajan':'deusi',party*bed*.24,1,710+party*3200,pan(cx,cz)*.81,.43)
    faint('lamp','lamp',fest?.21*bed*clamp(1-Math.abs(distance(cx,cz)-(patan?6:2.45))/3):0,1,7000,.16,.17)
    // Festivals and what happens in the street (src/events).
    for(const e of events){voiced.add('ev'+e.id);faint('ev'+e.id,e.key,e.gain*outside,e.pitch,9000,pan(e.x,e.z)*.8,.3)}
    for(const id of voiced)if(!events.some(e=>'ev'+e.id===id)){voiced.delete(id);faint(id,null,0,1,9000,0,.3)}
    if(fest&&(cracker-=dt)<=0){
      cracker=rnd(7,21)
      shot('crackers',.154*bed,rnd(-1,1),rnd(.71,1.15))
    }
    const balaju=/balaju/i.test(place),u=balaju?-734:1627,w=balaju?-3144:3586
    const spout=balaju||/patan/i.test(place)?clamp(1-distance(u,w)/(balaju?36:24)):0
    faint('spout','spout',.39*bed*spout,1,8000,pan(u,w)*.76,.22)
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
    // Independent faders let the old street tail overlap a new one.
    // Thamel is awake until eleven: more people, glasses, a rickshaw's bell.
    const lively=(/thamel/i.test(place)/*city*/||strip>.35/*end*/)&&hour>=18&&hour<23
    const market=/asan|ason|bazaar|bazar|market|thamel/i.test(place)||/*city*/!globalThis.POKHARA&&/*end*/distance(318,-151)<115
    const day=menu?0:bed*(1-night*(quietHour?.86:lively?.12:market?.4:.72))*(1-.39*rain)
    const garden=/garden|park|zoo|balaju|forest/i.test(place)
    const airport=/airport|tribhuvan international/i.test(place)||/*city*/(globalThis.POKHARA?airfield(x,z):/*end*/distance(5002,1047)<730/*city*/)/*end*/
    const square=/*city*/!globalThis.POKHARA&&/*end*/distance(-330,262)<105||/durbar/i.test(place)
    const roadNoise=mainRoad||traffic.length>3
    const open=!old&&!place&&!mainRoad&&enclosed<.3&&ground!=='asphalt'
    // Workshops keep to their own few streets of the old town.
    const trade=old&&Math.sin(Math.floor(x/90)*12.9+Math.floor(z/90)*78.2)>.45
    const town=market?'market':square?'square':court?'court':airport?'airport':garden?'garden':
      roadNoise?'junction':open?'fields':trade?'workshop':'lane'
    for(const k of beds){
      const level=k==='lane'&&!old&&!place&&!crowd&&!traffic.length?.04:k==='lane'?.105:k==='fields'?.1:k==='garden'?.13:k==='court'?.12:.164
      bedLoop(k,k===town?day*level*1.35*(k==='fields'?1:quietHour?.5:1):0,0,1,old?6500:9000)
    }
    // The city is never far: a low murmur of engines under everything, less of it at night.
    faint('bedhum','junction',menu||phone||town==='junction'?0:outside*(1-.62*night)*(open?.035:.05)*(quietHour?.4:1),.8,520,.1,.38)
    // A busy hour adds a second crowd from elsewhere in town.
    bedLoop('voices',menu?0:busy*(lively?.34:.15),.41,1.06,3800)
    bedLoop('chant',stupa&&!quietHour?bed*.125:0,.28,1,2800)
    // Evening singing in the temple courts of the old towns.
    bedLoop('bhajan',court&&!stupa&&!pashu&&evening?bed*.1:0,-.2,1,5200)
    bedLoop('puja',aarati?bed*.125:0,.34)
    bedLoop('night',clamp(night*1.4)*(1-rain*.82)*bed*(open||garden||water?.13:quietHour?.09:.05),.1)
/*city*/    const lap=globalThis.POKHARA&&lapping(x,z)
    if(lap)bedLoop('river',water*bed*(.03+.035*Math.max(0,Math.sin(ctx.currentTime*1.9))**2+.03*gust*gust),.32,.58,1500);else
/*end*/    bedLoop('river',water*bed*.128,.32)
    bedLoop('cabin',car&&firstPerson&&v>.2?.046*clamp(v/6):0,-.1,.89+.16*load,1020)
    bedLoop('wind',menu?0:.068*bed*clamp(altitude/90+Math.abs(grade)*4+rain*.4)*(.45+.8*gust),-.25)
    const roof=clamp(indoors+enclosed*.72)
    bedLoop('streetRain',rain*.155*bed,.19)
    bedLoop('roof',rain*(car?.154:.105*roof),-.33,car?.76:1,car?1650:6300)
    if(space&&!menu)homes.update(dt,pos,yaw,space,outside,hour,night,rain,open,old,court,ride,busy,v,water)
    dripping=rain>.15?1:Math.max(0,dripping-dt/48)
    bedLoop('drip',dripping*(1-clamp(rain*6))*.063*bed,.57)
    if((detail-=dt)<=0&&!quietHour){
      detail=rnd(9,24)
      const group=/thamel/i.test(place)?['bowl','tea','fry','bowl','shutter','static']:market?['tea','fry','shutter','hammer','sewing','static']:
        court?['flag','ghanta','coo','flutter']:dawn?['rooster','sweep','shutter']:['flag','hammer','sweep','sewing','weld']
      const key=group[Math.floor(rnd(0,group.length))]
      if(court||market||old||dawn){
        const dx=17*Math.round(x/17)+4-x,dz=21*Math.round(z/21)-5-z
        shot(key,bed*.19/(1+Math.hypot(dx,dz)*.14),pan(x+dx,z+dz),rnd(.97,1.03),0,0,occlusion?.(dx,dz)?1100:9000/(1+Math.hypot(dx,dz)*.05))
      }
    }
    street-=dt*(.18+busy)*(lively?1.7:1)
    if(street<=0){
      street=rnd(1.8,4.9)
      const key=(lively?['tea','bell','tea','bell','peep0','fry']:['tea','sweep',traffic.length?'bell':'traffic','shutter','bell'])[Math.floor(rnd(0,lively?6:5))]
      shot(key,(lively?.3:.15)*busy,rnd(-.96,.96),rnd(.83,1.08),0,0,lively?rnd(1500,6000):0)
    }
    // Children somewhere behind the houses, a goat on a rope.
    if((goats-=dt)<=0&&!quietHour){
      goats=rnd(19,47)
      if(open||old&&Math.random()<.3)shot('goat',bed*.09,rnd(-1,1),rnd(.92,1.1),0,0,3600)
      else if(!mainRoad&&night<.2&&rain<.3&&hour>=7&&hour<19)shot('school',bed*.06,rnd(-.9,.9),rnd(.97,1.03),0,0,2100)
    }
    bird-=dt
    if(bird<=0){
      bird=dawn?rnd(1.8,5):rnd(5,13)
      const key=(pashu||/swayam/i.test(place))&&Math.random()<.43?'screech':
        Math.random()<night?(Math.random()<.6?'dogs':'bark2'):open||garden/*city*/||globalThis.POKHARA&&water/*end*/?['hillbird','hillbird2','myna','crow'][Math.floor(rnd(0,4))]:
        Math.random()<.52?'crow':dawn?'myna':'coo'
      shot(key,bed*(quietHour?.033:.094-rain*.041),rnd(-1,1))
    }
    local-=dt
    if(local<=0&&!quietHour){
      local=rnd(5,13)
      if(stupa)shot('wheel',.18*bed,rnd(-.86,.86))
      if(/school|vidya|college/i.test(place)&&hour>8&&hour<16)shot('school',.19*bed,rnd(-.74,.74))
      if(pashu&&evening){
        for(let i=0;i<6;i++)shot('ghanta',.066*bed,rnd(-.45,.45),rnd(1.22,1.58),i*.29)
      }
    }
    kitchen-=dt
    if(kitchen<=0){
      kitchen=rnd(24,61)
      if(evening&&!space)shot('cooker',.12*busy,rnd(-1,1))
    }
    bell-=dt
    if(bell<=0&&!quietHour){
      let dist=stupa||pashu?21:60,pan=0,dull=0
      for(const [x,z] of temples){
        const dx=x-pos[0],dz=z-pos[1],d=Math.hypot(dx,dz)
        if(d<dist){dist=d;pan=(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,d);dull=occlusion?.(dx*.7,dz*.7)?1300:0}
      }
      if(dist<60){
        const a=.21*(1-dist/60)*bed
        if(Math.random()<.32){
          shot('chime',a*.7,pan,undefined,0,0,dull);shot('chime',a*.5,pan,1.49,.33,0,dull)
        }else shot('temple',a,pan,undefined,0,0,dull)
        bell=rnd(7,17)
      }else bell=.3
    }
  }
  return {volume,prepare,nextStation,message:()=>fm?.message(),get music(){return fm&&{playing:fm.playing,nodes:fm.nodes,waiting:fm.waiting}},get station(){return stations[station]},get ready(){return !!clips},get state(){return ctx?.state??'none'},open,start,pause,mute,get muted(){return muted},play,speak,silence,update}
}
