import {build} from 'esbuild'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs'
import {openBrowser,openWebKit} from './headless.mjs'
import {fieldPacks} from './field-pack.mjs'

const {outputFiles}=await build({stdin:{contents:"export {sound} from './src/sound.js';export {recordings,fieldLibrary,voices} from './src/foley.js';",resolveDir:process.cwd()},loader:{'.mp3':'base64'},bundle:true,write:false,format:'iife',globalName:'audio'})
mkdirSync('checks/sound',{recursive:true})
mkdirSync('checks/sounds',{recursive:true})
const field='assets/runtime/field/'
const names=readdirSync(field).filter(k=>/^[a-z0-9]+$/i.test(k)),packs=fieldPacks()
const clips=Object.fromEntries(packs.map(([k,d])=>[k,d.toString('base64')]))
const bytes=packs.reduce((n,[,d])=>n+d.length,0)
// The first of the three brings the street one starts in, so it stays the smaller part.
console.log('Packs',packs.map(([k,d])=>k+' '+d.length).join(', '),'together',bytes)
if(bytes>2.6e6||names.length<90||packs[0][1].length>1e6)throw Error('Field budget or missing assets '+bytes)
for(const name of ['voices.json','voices.mp3'])clips[name]=readFileSync('assets/runtime/'+name).toString('base64')
async function decode(page,phone){
  await page.addScriptTag({content:outputFiles[0].text})
  return page.evaluate(async ({clips,phone,names})=>{
    globalThis.galliBlob=name=>clips[name]?Uint8Array.from(atob(clips[name]),x=>x.charCodeAt(0)):null
    const lib=window.fields=audio.fieldLibrary(phone)
    let total=0,worst=0,peak=0
    // A refused pack and an unknown clip must both answer, with nothing.
    if(await audio.fieldLibrary(phone,async()=>null).load('market')||await lib.load('nothing'))throw Error('Missing clip')
    for(const name of names){
      const b=await lib.load(name),d=b.getChannelData(0)
      let max=0
      for(const x of d)max=Math.max(max,Math.abs(x))
      if(!(max>.01))throw Error('Invalid '+name+' '+max)
      worst=Math.max(worst,Math.abs(d[0]-d.at(-1)));peak=Math.max(peak,max)
      total+=d.byteLength
    }
    if(worst>.0001)throw Error('Loop seam '+worst)
    const size=o=>Object.values(o).reduce((n,b)=>n+b.length*4,0)
    const base=size(await audio.recordings())+size(await audio.voices())
    return {phone,base,cache:lib.bytes,total,worst,peak}
  },{clips,phone,names})
}
const browser=await openBrowser()
try{
  // Keep the cross-browser default. Allow a labelled single-engine run on
  // build hosts which have only Chromium installed.
  const safari=process.env.CHROMIUM_ONLY?browser:await openWebKit()
  let mobile
  try{mobile=await decode(await safari.newPage(),true);console.log(safari===browser?'Chromium phone':'WebKit',mobile)}
  finally{if(safari!==browser)await safari.close()}
  const page=await browser.newPage()
  const studio=await build({entryPoints:['src/radio/worker.js'],bundle:true,write:false,format:'iife'})
  await page.evaluate(code=>{window.radioURL=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))},studio.outputFiles[0].text)
  const desktop=await decode(page,false)
  console.log('Chromium',desktop,'encoded',bytes)
  const worker=await build({entryPoints:['src/bank-worker.js'],bundle:true,write:false,format:'iife'})
  const bank=await page.evaluate(async code=>{
    const start=performance.now()
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'})),w=new Worker(url)
    const data=window.samples=await new Promise((resolve,reject)=>{
      w.onerror=reject
      w.onmessage=e=>{
        w.onmessage=more=>resolve(Object.assign(e.data,more.data))
        w.postMessage('play')
      }
    })
    w.terminate();URL.revokeObjectURL(url)
    const ms=performance.now()-start,bytes=Object.values(data).reduce((sum,d)=>sum+d.byteLength,0)
    if(bytes>=40e6)throw Error('Bank budget '+bytes+' bytes')
    for(const [key,d] of Object.entries(data))if(!d.every(Number.isFinite))throw Error('Invalid '+key)
    const loops=['air','menu','lamp','deusi','spout','spool','mesh','freewheel','coil','turbine',...Object.keys(data).filter(k=>k.startsWith('pipe'))]
    for(const k of loops){
      const d=data[k]
      let max=0
      for(let i=1;i<d.length;i++)max=Math.max(max,Math.abs(d[i]-d[i-1]))
      if(Math.abs(d.at(-1)-d[0])>max*1.02+.0001)throw Error('Loop seam '+k)
    }
    return {ms,bytes,loops:loops.length}
  },'let seed=781;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);'+worker.outputFiles[0].text)
  console.log(bank)
  for(const item of [mobile,desktop]){
    const memory=bank.bytes+item.base+item.cache+2*48000*.72*4
    console.log('Decoded bytes including room',memory)
    if(memory>(item.phone?25e6:60e6))throw Error('Audio memory')
  }
  const failures=[]
  if(bank.ms>2500)failures.push('Bank budget '+bank.ms+' ms')
  if(Math.max(mobile.peak,desktop.peak)>=1.05)failures.push('Decoder overshoot')
  const levels={}
  const walks=['stone','asphalt','dirt','grass','wet','wood','metal'].flatMap(g=>['walk','jog','sprint'].map(p=>p+'-'+g))
  // Parseval, 100 ms Hann windows with 50% overlap. Sum both channels,
  // counting positive and negative frequencies once apiece (DC only once).
  function bass(pcm){
    const n=2400,w=Float64Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/n))
    const x=new Float64Array(n)
    let low=0,total=0
    for(let ch=0;ch<2;ch++)for(let start=0;start+n<=pcm.length/4;start+=n/2){
      for(let i=0;i<n;i++){
        x[i]=w[i]*pcm.readInt16LE(4*(start+i)+2*ch)
        total+=x[i]*x[i]
      }
      for(let k=0;k<12;k++){
        const c=2*Math.cos(2*Math.PI*k/n)
        let a=0,b=0
        for(let i=0;i<n;i++){const y=x[i]+c*a-b;b=a;a=y}
        low+=(k?2:1)*(a*a+b*b-c*a*b)
      }
    }
    return 100*low/(n*total)
  }
  async function render(name){
    const {spectrum,peak,rms,wav,bands,active,peakNodes,cost}=await page.evaluate(async name=>{
      // Repeat the same street scene for each pass.
      let seed=738
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
      const station=['radio-juhari','sanjhbatti','dhime-khalah','jhyal-fm','tal-kinar','raat-baki'].indexOf(name)
      const [pace,ground]=name.split('-'),speed={walk:1.5,jog:4.2,sprint:7}[pace]
      const fight=['whoosh','punch','punch','punch','kickHit','block','hurt','hurt','fall','heal','knockout','crashLight','crashHeavy','glass']
      const isolated=name==='fight'||speed||pace==='reference'||pace==='contact'
      const drive=name==='drive',rate=24000,length=name==='tour'?77:isolated?10:station>=0?30:drive?308:name==='shots'?24:8,frames=length*rate,context=new OfflineAudioContext(2,frames,rate)
      const steps=[],recordings=await audio.recordings()
      const keys=new Map(Object.entries(recordings).map(([key,buffer])=>[buffer,key]))
      let active=0,peakNodes=0,cost=0
      for(const type of ['Gain','StereoPanner','BiquadFilter','BufferSource']){
        const create=context['create'+type].bind(context)
        context['create'+type]=()=>{
          const n=create(),disconnect=n.disconnect.bind(n)
          if(speed&&type==='BufferSource'){
            const start=n.start.bind(n)
            n.start=(...args)=>{
              const key=keys.get(n.buffer)
              if(key&&!key.startsWith('splash'))steps.push(key)
              start(...args)
            }
          }
          peakNodes=Math.max(peakNodes,++active)
          n.disconnect=()=>{active--;disconnect()}
          return n
        }
      }
      // Silence unrelated ambience without altering gain, room or dynamics.
      const bankData=isolated?Object.fromEntries(Object.entries(samples).map(([key,d])=>
        [key,/^(foot|step|splash|horn|bump|land|fist|boot|guard|swing|stoneFall|earthFall)/.test(key)?d:new Float32Array(d.length)])):samples
      // The city's murmur never stops. These measure single sounds, so they go without the beds.
      const lib=window.fields,bed=/^(square|market|lane|workshop|junction|court|airport|garden|fields|night|frogs|river|wind)$/
      const alone=isolated||name==='animals'||name==='switch'
      const fields=alone?{phone:lib.phone,near:k=>!bed.test(k)&&lib.near(k),get:k=>bed.test(k)?undefined:lib.get(k),
        request:k=>bed.test(k)||lib.request(k),load:async k=>bed.test(k)?undefined:lib.load(k)}:lib
      // Earlier scenes can evict effects from the bounded field cache.
      // Decode them before the offline clock races past their cue.
      if(name==='animals')for(const key of ['bark0','bark1','bark2','screech','flutter','moo']){
        if(!await fields.load(key))throw Error('Missing animal clip '+key)
      }
      // Use the game's actual worker. Offline audio can run faster than the
      // studio, so keep the clock still while it supplies the requested blocks.
      // Time both posting and receiving on the main thread.
      let studio,due=0,waiting,ready,fail
      const radio={postMessage(m){
        if(!studio){
          studio=new Worker(window.radioURL)
          studio.onerror=e=>fail(Error(e.message))
          studio.onmessage=e=>{
            const begin=performance.now()
            try{radio.onmessage(e)}catch(error){fail(error)}
            cost+=performance.now()-begin
            if(!--due)ready()
          }
        }
        const replies=m.street?1:m.more||0
        if(replies&&!due)waiting=new Promise((resolve,reject)=>{ready=resolve;fail=reject})
        due+=replies
        studio.postMessage(m)
      }}
      const game=audio.sound({context,radio,bankData:name==='animals'||name==='switch'?{...bankData,murmur:new Float32Array(bankData.murmur.length)}:bankData,fields})
      await game.prepare()
      game.update({dt:0})
      for(let i=0;i<station;i++)game.nextStation()
      game.start();game.start()
      const baseline=active
      const events=['horn','bell','mount','dismount','kick','bump','skid','stamp','pickup','done','tap','doorOpen','doorClose','startCar','startTruck','crashLight','crashHeavy','glass','skidGravel','jump','land','checkpoint','missionStart','missionDone','missionFail','cash','passengerIn','passengerOut','cameraShutter','mapOpen','mapClose','uiTick','heliDoor']
      const signal={post:[8,4],go:1}
      function tick(i){
        const t=i/20,state={dt:.05,crowd:1,pos:[0,0],yaw:0,temples:[]}
        if(name==='tour'){
          const section=Math.floor(t/11),u=t%11
          Object.assign(state,[
            {pos:[-330,262],place:'Durbar Square',temples:[[-316,258]],speed:1.6,crowd:.54},
            {pos:[318,-151],place:'Asan',speed:1.35,enclosed:.64},
            {pos:[1100,120],ride:'moto',ground:'asphalt',speed:Math.min(16,u*2.5,4*(11-u)),throttle:u<7?.78:0,braking:u>8,mainRoad:true},
            {pos:[3912,-495],place:'Pashupatinath',hour:18.5,water:.5,night:.22,crowd:.6},
            {pos:[5228,-1715],place:'Boudhanath',hour:7,crowd:.32,speed:1.3},
            {pos:[85,-96],old:true,rain:Math.min(1,u*.45),wet:1,enclosed:u>5?.83:.12,crowd:.23},
            {pos:[-1215,-2037],hour:1,night:1,crowd:0}
          ][section])
          if(i===75)game.play('flutter',{dx:-6,dz:2,gain:.51})
          if(i===451)game.play('horn',{kind:'moto',gain:.44})
          if(i===944)game.play('wheel',{dx:3,dz:1})
          if(i===1160)game.play('thunder',{far:true,gain:.52})
          if(i===1440)game.play('bark',{dx:-19,dz:4,gain:.18})
          if(i===1535)game.mute(true)
        }
        if(isolated){
          if(name==='fight'){
            const j=(i-4)/14
            if(fight[j])game.play(fight[j],{female:j===7,dx:j%2?4:-4,dz:1,gain:.78})
            return
          }
          if(i===5&&!speed)game.play(ground)
          // Exercise the live phase input as well as standalone fallback timing.
          const stepPhase=ground==='metal'?(t*({walk:1.2356,jog:1.528,sprint:1.998}[pace])+.12)%1:undefined
          game.update({dt:.05,speed,stepPhase,ground:ground==='wet'?'stone':ground,wet:ground==='wet'?1:0,rain:0,enclosed:1})
          return
        }
        if(station>=0||name==='switch')Object.assign(state,{dt:0,crowd:0,ride:'tempo'})
        if(name==='switch'&&[20,34,48,62,76,90].includes(i))game.nextStation()
        if(name==='junction'){
          signal.go=t<1?1:t<3.6?-1:0
          state.signals=[signal]
          if(i===105)game.play('conductor',{dx:-8,dz:3})
        }
        if(['tihar','late-night','festival-car'].includes(name)){
          Object.assign(state,{pos:[318,-154],tihar:true,night:1,hour:name==='late-night'?2:19,place:'Asan'})
          if(name==='festival-car')Object.assign(state,{ride:'taxi',speed:8,throttle:.63,rain:.77})
        }
        if(name==='charumati'){
          Object.assign(state,{place:'Charumati Stupa',hour:7,crowd:.27})
          if(i===94)game.play('wheel',{dx:1,dz:1})
        }
        if(name==='balaju')Object.assign(state,{place:'Balaju Baisdhara',pos:[-734,-3144+9*Math.abs(t-4)],crowd:.27})
        if(name==='stadium')Object.assign(state,{place:'Dasharath Rangasala',pos:[584,875],hour:15})
        if(name==='kirtipur')Object.assign(state,{place:'Bagh Bhairab',enclosed:.71})
        if(name==='hill'||name==='bike-descent')Object.assign(state,{ride:name==='hill'?'micro':'cycle',speed:7,throttle:name==='hill'?.7:0,grade:(name==='hill'?1:-1)*.1*Math.min(1,t/5),radio:false})
        if(name==='storm-roofs')Object.assign(state,{rain:1,flash:i===20?.5:0,indoors:t>2&&t<5?1:0,ride:t>5?'taxi':null,radio:false,crowd:.1})
        if(name==='run')state.speed=4.2
        if(name==='moto')Object.assign(state,{ride:name,speed:t<6?t*20/6:10*(8-t),throttle:t<6?1:0,braking:t>=6})
        if(name==='scooter')Object.assign(state,{ride:name,speed:Math.min(12,t*4),throttle:.72})
        if(name==='cycle')Object.assign(state,{ride:name,speed:6,throttle:t<4?1:0})
        if(name==='rain')Object.assign(state,{wet:1,night:1,temples:[[12,-8]]})
        if(name==='shots'){
          state.crowd=0
          if(i%14===0)game.play(events[i/14])
        }
        if(name==='old-town-noon')Object.assign(state,{enclosed:.85,temples:[[28,4]],speed:1.4,ground:'stone'})
        if(name==='boudha-dawn')Object.assign(state,{place:'Boudhanath',hour:6,crowd:.34})
        if(name==='pashupati-evening')Object.assign(state,{place:'Pashupatinath',hour:18,water:.8,night:.25})
        if(name==='rain-night'){
          Object.assign(state,{rain:1,night:1,water:.4,indoors:.27})
          if(i===5||i===82)game.play('thunder',{far:i===5})
        }
        if(name==='truck-passing')Object.assign(state,{crowd:.22,traffic:[{kind:'tipper',speed:15,x:15*(t-4),z:4,dx:1,dz:0}]})
        if(['ring-road-taxi','street','idle','entry','pileup'].includes(name)||drive){
          const kinds=['micro','jeep','tempo','taxi','hatch','bus','moto','pickup']
          Object.assign(state,{ride:'taxi',speed:drive?12+8*Math.sin(t):Math.min(t*3.8,22),throttle:t%8<6?.89:.08,
            traffic:kinds.map((kind,j)=>({kind,x:7*j-28+13*Math.sin(t+j),z:6+j,speed:12,dx:1,dz:0})),
            aircraft:[{kind:'jet',x:80*t-340,y:80,z:92,speed:80}]})
          if(name==='street'||name==='idle'||name==='entry'){
            Object.assign(state,{ride:name==='street'||(name==='entry'&&t<2)?null:'taxi',speed:0,throttle:0,radio:false})
            if(name==='entry'){
              if(i===40)game.play('doorOpen')
              if(i===49){game.play('doorClose');game.play('startCar')}
            }
          }
          if(name==='pileup'){
            Object.assign(state,{ride:'tipper',rain:1,wet:1,place:'Pashupati',hour:18,enclosed:.9})
            if(i===40)for(const event of ['horn','bell','crashHeavy','glass','missionDone'])game.play(event)
          }
          if(drive){
            state.ride=['taxi','hatch','jeep','micro','bus','private','tempo','tipper','pickup','van','police'][Math.floor(t/12)%11]
            if(Math.floor(t)%2)state.traffic.reverse()
          }
          if(drive&&t>=300){game.mute(true);state.crowd=0;state.traffic=[];state.aircraft=[];state.ride=null;state.speed=0}
        }
        if(name==='helicopter-flight')Object.assign(state,{ride:'heli',rotor:Math.min(1,t*.39,(8-t)*.62),throttle:.84,airspeed:t*4,altitude:t*7})
        if(name==='surfaces')Object.assign(state,{speed:2.3,ground:['stone','asphalt','dirt','grass','metal','wood'][Math.floor(t*.75)],crowd:.16})
        if(name==='runway')Object.assign(state,{crowd:.1,aircraft:[{kind:'jet',x:t*65-260,y:Math.max(0,12-t*4),z:52,speed:65}]})
        if(name==='plane')Object.assign(state,{ride:'plane',rotor:.87,airspeed:32,altitude:Math.max(0,18-3*t),stall:t>2&&t<3})
        if(name==='rickshaw'){
          Object.assign(state,{ride:'rickshaw',speed:3.4,crowd:0,throttle:.4})
          if(i===80)game.play('horn',{kind:'rickshaw'})
        }
        if(name==='fleet'){
          const ride=['roadster','electric','commuter','unknownBus','unknownBike','unknown'][Math.floor(t*.75)]
          Object.assign(state,{ride,speed:5,radio:false,crowd:0})
          if(i%27===7)game.play('horn',{kind:ride})
        }
        if(name==='menu')Object.assign(state,{crowd:0,menu:true})
        if(name==='animals'){
          state.crowd=0;state.dt=0 // Freeze unrelated bird and street timers.
          const k=[2,37,72,107,123,150].indexOf(i)
          if(k>=0)game.play(['bark','bark','bark','screech','flutter','moo'][k],{gain:.8,dx:k%2?4:-4,dz:1})
        }
        if(name==='sliders'){
          Object.assign(state,{ride:'taxi',speed:10,throttle:.7})
          if(i===20)for(const k of ['cityVolume','voices','music'])game.volume(k,0)
          if(i===80)for(const k of ['cityVolume','voices','music'])game.volume(k,1)
        }
        if(name==='silence'){
          state.ride='bus'
          if(i===20||i===60)game.mute(i===20)
          if(i===80||i===120)game.pause(i===80)
        }
        const start=performance.now()
        game.update(state)
        cost+=performance.now()-start
      }
      tick(0)
      if(due)await waiting
      const stops=Array.from({length:length*20-1},(_,i)=>context.suspend((i+1)/20))
      const rendering=context.startRendering()
      for(let i=0;i<stops.length;i++){
        await stops[i]
        tick(i+1)
        if(due)await waiting
        await context.resume()
      }
      studio?.terminate()
      const result=await rendering,L=result.getChannelData(0),R=result.getChannelData(1)
      if(speed){
        const surface=ground==='wet'?'stone':ground
        if(steps.some((key,i)=>!key.startsWith(surface)||key===steps[i-1])||new Set(steps).size<5)
          throw Error('Wrong or repeated footfall '+name+' '+steps)
        if(Math.abs(steps.length-({walk:24,jog:30,sprint:39}[pace]))>1)throw Error('Cadence '+name+' '+steps.length)
      }
      if(drive){
        if(!L.every(Number.isFinite)||!R.every(Number.isFinite))throw Error('Invalid drive sample')
        // What is left are the lane and the city's murmur, four nodes each.
        if(active!==baseline+8)throw Error('After drive '+active+' nodes, expected '+(baseline+8))
        return {peakNodes,active,cost:cost/(length*20)}
      }
      if(name==='switch'&&(game.station!=='Off'||L.slice(6*rate).some(x=>Math.abs(x)>.00001)))throw Error('Radio off leaked')
      if(name==='fight')for(const [j,key] of fight.entries()){
        const i=(4+14*j)*rate/20
        const power=c=>c.slice(i,i+rate*.35).reduce((a,x)=>a+x*x,0)
        const a=power(L),b=power(R)
        if((j%2?b:a)<Math.max(.01,2*(j%2?a:b)))throw Error('Missing or misplaced '+key)
      }
      if(name==='animals'){
        for(const [k,i] of [2,37,72,107,123,150].entries()){
          const power=c=>c.slice(i*rate/20+240,i*rate/20+5300).reduce((a,x)=>a+x*x,0)
          const a=power(L),b=power(R)
          if((k%2?b:a)<Math.max(.05,2*(k%2?a:b)))throw Error('Animal missing or wrong side '+k+' '+a+' '+b)
        }
      }
      if(name==='entry'){
        // Compare short-window power around boarding through starter release.
        let previous=0
        for(let j=2*rate;j<4*rate;j+=480){
          const rms=Math.sqrt(L.slice(j,j+480).reduce((a,x)=>a+x*x,0)/480)
          if(Math.abs(rms-previous)>.18)throw Error('Boarding level jump')
          previous=rms
        }
      }
      let peak=0,sum=0
      const pcm=new Int16Array(frames*2)
      for(let i=0;i<pcm.length;i++){
        const x=(i%2?R:L)[i>>1]
        if(!Number.isFinite(x))throw Error(name+' nonfinite sample')
        const t=(i>>1)/rate
        if(name==='sliders'&&t>2.8&&t<4&&Math.abs(x)>1e-6)throw Error('Channel volume leaked')
        if(name==='silence'&&((t>1.4&&t<3)||(t>4.4&&t<6))&&Math.abs(x)>1e-6)throw Error('Mute/pause leaked')
        sum+=x*x;peak=Math.max(peak,Math.abs(x))
        pcm[i]=Math.round(x*32767)
      }
      // The old check followed one sine between 60 and 170 Hz. A single
      // cylinder changes its strongest harmonic as it crosses a resonance.
      // Measure unloading in the actual mix, including road and traffic.
      function db(t){
        let power=0
        const at=Math.round(rate*t)
        for(let i=at;i<at+.09*rate;i++)power+=L[i]**2+R[i]**2
        return 10*Math.log10(power)
      }
      const bands=name==='moto'?[.23,.414,.64,.863].map(u=>{
        const t=Math.ceil(20*6*22*u/20)/20
        return db(t-.13)-db(t+.025)
      }):[]
      // Log-frequency spectrogram from stereo frames (35 Hz to 10 kHz).
      const canvas=document.createElement('canvas'),w=canvas.width=512,h=canvas.height=180
      const g=canvas.getContext('2d'),pixels=g.createImageData(w,h)
      for(let row=0;row<h;row++){
        const f=35*(10000/35)**(1-row/h),n=Math.min(3072,Math.max(384,Math.round(rate*12/f)))
        const a=new Float32Array(n),b=new Float32Array(n)
        for(let j=0;j<n;j++){
          const angle=2*Math.PI*j*f/rate,window=1-Math.cos(2*Math.PI*j/n)
          a[j]=Math.cos(angle)*window;b[j]=Math.sin(angle)*window
        }
        for(let col=0;col<w;col++){
          const offset=Math.floor((frames-n)*col/w)
          let re=0,im=0
          for(let j=0;j<n;j++){
            const x=(L[offset+j]+R[offset+j])*.5
            re+=a[j]*x;im+=b[j]*x
          }
          const db=20*Math.log10(Math.hypot(re,im)/n+1e-8),v=(db+88)/68,i=(row*w+col)*4
          pixels.data.set([Math.max(0,Math.min(255,(v-.32)*500)),Math.max(0,Math.min(255,(v-.62)*720)),Math.max(0,Math.min(255,v*340)),255],i)
        }
      }
      g.putImageData(pixels,0,0)
      g.fillStyle='white';g.fillText(name,6,13)
      const bytes=new Uint8Array(pcm.buffer)
      let raw=''
      for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return {spectrum:canvas.toDataURL().split(',')[1],peak,rms:Math.sqrt(sum/pcm.length),wav:btoa(raw),bands}
    },name)
    if(name==='drive'){
      console.log({active,peakNodes,cost})
      if(active>60||peakNodes>160||cost>=.1)throw Error('Drive budget')
      return
    }
    const pcm=Buffer.from(wav,'base64'),hdr=Buffer.alloc(44)
    hdr.write('RIFF');hdr.writeUInt32LE(36+pcm.length,4);hdr.write('WAVEfmt ',8)
    hdr.writeUInt32LE(16,16);hdr.writeUInt16LE(1,20);hdr.writeUInt16LE(2,22)
    hdr.writeUInt32LE(24000,24);hdr.writeUInt32LE(96000,28);hdr.writeUInt16LE(4,32)
    hdr.writeUInt16LE(16,34);hdr.write('data',36);hdr.writeUInt32LE(pcm.length,40)
    writeFileSync('checks/sound/'+name+'.wav',Buffer.concat([hdr,pcm]))
    writeFileSync('checks/sound/'+name+'.png',Buffer.from(spectrum,'base64'))
    if(name==='tour'){
      execFileSync('ffmpeg',['-v','error','-y','-i','checks/sound/tour.wav','-b:a','144k','checks/sounds/tour.mp3'])
      const stats=spawnSync('ffmpeg',['-hide_banner','-i','checks/sounds/tour.mp3','-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'}).stderr.split('Summary:').at(-1)
      console.log(stats)
      if(!stats.includes('LUFS'))throw Error('Missing LUFS')
    }
    if(walks.includes(name)||name.startsWith('reference-')||name.startsWith('contact-')){
      const low=bass(pcm)
      console.log(name,'peak',peak.toFixed(4),'RMS',rms.toFixed(5),'below 120 Hz %',low.toFixed(3))
      if(name==='reference-horn')levels.horn=peak
      else if(!(low<3&&peak>.01&&peak<levels.horn*.45))throw Error('Contact spectrum or level '+name)
      return
    }
    levels[name]=rms
    console.log(name,'peak',peak.toFixed(4),'RMS',rms.toFixed(4))
    if(bands.length){
      console.log('Motorcycle shift dips dB',bands.map(x=>x.toFixed(1)))
      if(bands.filter(d=>d>1).length<3)throw Error('Missing shift dips')
    }
    if(!(peak<=.8&&rms>.004&&rms<.16))throw Error('Invalid level for '+name)
  }
  for(const name of process.argv.length>2?process.argv.slice(2):['tour','reference-horn','contact-bump','contact-land',...walks,'fight',
    'junction','tihar','late-night','charumati','balaju','kirtipur','stadium','hill','bike-descent','storm-roofs','festival-car','radio-juhari','sanjhbatti','dhime-khalah','jhyal-fm','tal-kinar','raat-baki','switch','bed','run','moto','scooter','cycle','rain','shots','old-town-noon','boudha-dawn','ring-road-taxi','truck-passing','helicopter-flight','pashupati-evening','rain-night','menu','surfaces','runway','plane','rickshaw','fleet','sliders','silence','animals','street','idle','entry','pileup','drive']){
    try{await render(name)}catch(error){console.error(name,error.message);failures.push(name)}
  }
  if(failures.length)throw Error('Audio failures '+failures.join(', '))
  if(levels['late-night']>=levels.tihar*.55)throw Error('Festival too loud at 02:00')
  if(levels.idle>levels.street*1.25||levels['ring-road-taxi']>levels.street*1.55)throw Error('Engine dominates the street')
  if(levels.run>levels.bed*1.3)throw Error('Footsteps dominate the street')
  // Require at least twice the bed's power so the added layer clears the bed.
  for(const key of ['moto','scooter'])if(levels[key]**2<=2*levels.bed**2)throw Error(key+' too quiet')
}finally{await browser.close()}
