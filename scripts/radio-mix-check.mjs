// src/sound.js with the radio and the town in it, on a make-believe sound card in Node: nothing
// throws in any scene, no parameter becomes NaN, nodes stay few, a pause silences everything.
//   node scripts/radio-mix-check.mjs
import {build} from 'esbuild'
const {outputFiles}=await build({stdin:{contents:"export {sound} from './src/sound.js';export {bank} from './src/bank.js';export {programme} from './src/radio/worker.js';export {streetClips} from './src/radio/street-clips.js'",resolveDir:process.cwd()},
  loader:{'.mp3':'empty'},bundle:true,write:false,format:'esm',logLevel:'error'})
globalThis.localStorage={getItem:()=>null,setItem(){}}
const {sound,bank,programme,streetClips}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
const faults=new Set(),live=new Set()
let most=0
const good=v=>{if(!Number.isFinite(v))faults.add('Parameter '+v+' '+new Error().stack.split('\n')[3]);return v}
const param=()=>{let v=0;return {get value(){return v},set value(x){v=good(x)},setValueAtTime(x,t){v=good(x);good(t)},linearRampToValueAtTime(x,t){v=good(x);good(t)},setTargetAtTime(x,t,c){v=good(x);good(t);good(c)},cancelScheduledValues(){}}}
class Card{
  constructor(){this.currentTime=0;this.sampleRate=48000;this.state='running';this.destination={}}
  node(more){const n={connect(o){n.out=o;return o},disconnect(){live.delete(n)},...more};live.add(n);most=Math.max(most,live.size);return n}
  createGain(){return this.node({gain:param()})}
  createStereoPanner(){return this.node({pan:param()})}
  createBiquadFilter(){return this.node({frequency:param(),Q:param(),gain:param()})}
  createConvolver(){return this.node({})}
  createDelay(){return this.node({delayTime:param()})}
  createWaveShaper(){return this.node({})}
  createOscillator(){return this.node({frequency:param(),start(){},stop(){}})}
  createDynamicsCompressor(){return this.node({threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()})}
  createBuffer(c,n,rate){const d=Array.from({length:c},()=>new Float32Array(n));return {numberOfChannels:c,length:n,duration:n/rate,getChannelData:k=>d[k],copyToChannel(){}}}
  createBufferSource(){
    const card=this,n=this.node({playbackRate:param(),start(t=0,o,d){n.end=good(t||card.currentTime)+(n.loop?1e9:(d??n.buffer.duration)/(n.playbackRate.value||1))},stop(t){n.end=Math.min(n.end??1e9,good(t??card.currentTime))}})
    // Only the studio streams stereo blocks. Follow a block through
    // its own fade to the receiver's shared volume control.
    const start=n.start
    n.start=(...args)=>{
      if(n.buffer.numberOfChannels===2)card.fader=n.out.out.gain
      start(...args)
    }
    n.playbackRate.value=1
    return n
  }
  async resume(){this.state='running'} async suspend(){this.state='suspended'}
  startRendering(){}
  tick(dt){this.currentTime+=dt;for(const n of [...live])if(n.end<=this.currentTime){n.end=Infinity;n.onended?.()}}
}
const card=new Card(),clip={duration:3,length:72000}
let on,id,blocks=0
const radio={postMessage(m){
  if(m.street)radio.onmessage({data:{clips:streetClips(8000)}})
  if(m.id){id=m.id;on=m.station??m.theme}
  for(let i=0;i<(m.more??0);i++){blocks++;radio.onmessage({data:{id,block:[new Float32Array(1),new Float32Array(1)],news:[],over:false}})}
}}
globalThis.OfflineAudioContext=class{async decodeAudioData(){throw Error('no recordings here')}}
console.warn=()=>{}
const fields={phone:false,get:()=>clip,request(){},near:()=>true,load:async()=>clip}
const samples=bank()
samples.hurt=new Float32Array(16000)
const game=sound({context:card,bankData:samples,fields,radio})
game.start()
if(!game.ready)throw Error('No sound')
const lane={width:5,walls:.9,roofed:false,wall:[3,2]},square={width:34,walls:.6,roofed:false,wall:[16,4]},arch={width:3,walls:1,roofed:true,wall:[1,2]},field={width:72,walls:0,roofed:false,wall:null}
const blocked=(dx,dz)=>dx>0
const scenes={
  lane:{space:lane,old:true,hour:19.5,night:.8,crowd:.4,speed:1.4,temples:[[12,5],[-9,3]]},square:{space:square,old:true,hour:9,crowd:.6,speed:5,place:'Durbar Square'},
  arch:{space:arch,old:true,ride:'moto',speed:7,throttle:.7,hour:14},field:{space:field,rain:.8,wet:1,hour:21,night:1},frogs:{space:field,hour:21,night:1},
  radio:{space:square,ride:'taxi',speed:11,throttle:.6,hour:9.5,mainRoad:true,traffic:[0,1,2,3].map(i=>({kind:['bus','moto','taxi','tipper'][i],x:-20+13*i,z:5,speed:9,dx:1,dz:0}))},
  fight:{space:lane,old:true,mood:{fight:.8,chase:0}},chase:{ride:'taxi',space:lane,speed:12,mood:{fight:0,chase:.8}},flight:{ride:'heli',rotor:1,airspeed:30,altitude:120,space:field},
  rainy:{space:lane,old:true,rain:1,wet:1,hour:18.6,night:.5},map:{space:lane,radio:false},title:{menu:true},before:{old:true,enclosed:.4}
}
let cost=0,ticks=0
for(const [name,s] of Object.entries(scenes)){
  most=live.size
  for(let i=0;i<30*24;i++){
    const t=process.cpuUsage().user
    game.update({dt:1/30,pos:[i*.04,0],yaw:i*.01,temples:[],blocked,...s})
    if(i%90===50){game.play('horn',{kind:'taxi',dx:7,dz:3});game.play('bark',{dx:-7,dz:3})}
    cost+=(process.cpuUsage().user-t)/1000;ticks++
    card.tick(1/30)
  }
  const plays=game.music.playing,wanted={radio:'s1',fight:'fight',chase:'chase',flight:'flight'}[name]??''
  if(plays!==wanted)faults.add(name+': plays "'+plays+'"')
  if(most>190)faults.add(name+': '+most+' nodes')
  console.log(name.padEnd(7),'music',(plays||'none').padEnd(7),'nodes at most',most)
}
const step=(n,s)=>{for(let i=0;i<n;i++){game.update({dt:1/30,pos:[0,0],temples:[],...s});card.tick(1/30)}}
game.play('missionDone');step(3,{})
if(game.music.playing!=='done')faults.add('No fanfare for a finished job')
step(300,{ride:'taxi'})
if(game.music.playing!=='s1')faults.add('The radio does not come back')
const normal=card.fader.value
game.speak({at:[0,0],gender:'female'},'look-f',1,[0,0])
step(8,{ride:'taxi'})
if(card.fader.value!==normal)faults.add('Missing speech silences station')
game.speak({at:[0,0]},'look-m',1,[0,0])
step(8,{ride:'taxi'})
if(!(normal>0&&card.fader.value<normal*.5))faults.add('Station masks speech')
step(40,{ride:'taxi'})
if(card.fader.value!==normal)faults.add('Station stays low after speech')
step(12,{})
if(game.music.playing||game.music.nodes!==1)faults.add('Station still running after dismount')
step(30,{ride:'taxi'})
const before=blocks;game.pause(true)
for(let i=0;i<60;i++)game.update({dt:1/30,pos:[0,0],temples:[],ride:'taxi'})
if(blocks!==before)faults.add('Asks for music while paused')
console.log('Main thread',(cost/ticks).toFixed(3),'ms of processor per picture')
if(faults.size){console.error([...faults].join('\n'));process.exit(1)}
console.log('Radio mix check passed')
