// Offline only. node scripts/drive-sound-check.mjs [folder] [ride ...]
// Then python3 scripts/drive-spectrum.py <folder> --check
// Repeat with PHONE=1, NOPACK=1 or LAYER=model / LAYER=recording.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {build} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import 'node-web-audio-api/polyfill.js'
import {fieldPacks} from './field-pack.mjs'
import {BIKES} from '../src/ride.js'
import {CARS} from '../src/car.js'

const out=process.argv[2]||'checks/drives',only=process.argv.slice(3)
const rides=only.length?only:['taxi','sedan','jeep','micro','bus','tipper','scooter','moto','gorkha','electric','tempo','cycle','fight']
mkdirSync(out,{recursive:true})
const {outputFiles}=await build({stdin:{contents:"export {sound} from './src/sound.js';export * from './src/foley.js';export {bank} from './src/bank.js'",resolveDir:resolve(process.env.AUDIO_ROOT||'.')},loader:{'.mp3':'base64'},bundle:true,write:false,format:'esm'})
const audio=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const packs=process.env.NOPACK?{}:Object.fromEntries(fieldPacks())
for(const n of ['voices.json','voices.mp3'])packs[n]=readFileSync('assets/runtime/'+n)
globalThis.galliBlob=async n=>packs[n]&&new Uint8Array(packs[n])
let seed=31
Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const start=performance.now(),samples=audio.bank()
console.log('Bank ms',Math.round(performance.now()-start),'bytes',Object.values(samples).reduce((sum,d)=>sum+d.byteLength,0))
const fields=audio.fieldLibrary(!!process.env.PHONE)
const intake='diesel busRev sedan petrolRev motorcycle bikeRev classic classicRev vespa vespaRev'.split(' ')
for(const key of [...intake,...'road lane junction cabin motorWhir tempo chain shift airBrake brakes skid'.split(' ')]){
  const b=await fields.load(key)
  if(!process.env.NOPACK)assert(b,key)
  if(process.env.LAYER==='model'&&intake.includes(key))b.getChannelData(0).fill(0)
}
if(process.env.LAYER==='recording')for(const k in samples)if(k.startsWith('pipe'))samples[k].fill(0)
await audio.recordings();await audio.voices()
const rate=24000
for(const ride of rides){
  for(let attempt=0;;attempt++){
    try{await renderRide(ride);break}
    catch(e){
      if(attempt>=2||e.name!=='InvalidStateError')throw e
      console.warn('Retrying offline context for',ride,e.message)
    }
  }
}
async function renderRide(ride){
  const fight=ride==='fight',seconds=fight?20:40,top=(CARS[ride]||BIKES[ride])?.top
  if(fight&&!samples.fist0)return // baseline
  assert(fight||top,ride)
  seed=888
  const context=new OfflineAudioContext(2,seconds*rate,rate)
  let live=0,liveMax=0,started
  const make=context.createBufferSource.bind(context)
  context.createBufferSource=()=>{
    const n=make()
    liveMax=Math.max(liveMax,++live)
    n.addEventListener('ended',()=>live--)
    started=n
    return n
  }
  const game=audio.sound({context,fields,bankData:samples})
  await game.prepare();game.start()
  const costs=[],last={},events=[]
  function play(name,options={}){
    started=null
    game.play(name,options)
    const key=name+(options.ground||'')
    assert(started?.buffer&&last[key]!==started.buffer,'Absent or repeated '+key)
    last[key]=started.buffer
    events.push([context.currentTime,name])
  }
  function tick(i){
    if(fight){
      // Five combinations with a missed swing, a block and a fall.
      const j=Math.floor(i/96),frame=i%96
      if(j<5){
        if([0,13,28,50,66].includes(frame))play('whoosh')
        if(frame===3||frame===16)play('punch',{pan:frame===3?-.15:.15})
        if(frame===32)play('kickHit',{gain:1.24})
        if(frame===69)play('block')
        if(frame===84)play('fall',{ground:j%2?'stone':'dirt'})
      }
      // Leave the final four seconds for level references.
      if(i===492)game.play('step',{ground:'stone'})
      if(i===531)game.speak({at:[0,0]},'look-m',1,[0,0])
      return
    }
    // Twenty seconds outside, then repeat with the throttle pinned at
    // cruise in first person, as with a held key in the actual game.
    const t=i/30%20,speed=top*Math.max(0,Math.min(1,(t-2)/6,1-(t-13)*.08,(18-t)*.28))
    const throttle=t>=2&&t<13?(t<8||i>=600?1:.23):0
    const begin=performance.now()
    game.update({ride,dt:1/30,speed,throttle,braking:t>=15&&t<18,ground:'asphalt',radio:false,firstPerson:i>=600,hour:2})
    costs.push(performance.now()-begin)
  }
  const stops=Array.from({length:seconds*30-1},(_,i)=>context.suspend((i+1)/30))
  // Native suspend calls register asynchronously. Let the registration
  // tasks run before the renderer reaches the first quantum, and handle
  // a late rejection even if an earlier suspension has not resolved yet.
  Promise.all(stops).catch(()=>{})
  await new Promise(resolve=>setTimeout(resolve,150))
  tick(0)
  const cpu=process.cpuUsage(),main=process.threadCpuUsage?.(),begin=performance.now(),done=context.startRendering()
  for(let i=0;i<stops.length;i++){await stops[i];tick(i+1);await context.resume()}
  const b=await done,used=process.cpuUsage(cpu),render=performance.now()-begin,L=b.getChannelData(0),R=b.getChannelData(1),pcm=new Int16Array(L.length*2)
  // An upper bound on the native render thread. This also includes
  // garbage collection and any other worker activity during the drive.
  const thread=main&&process.threadCpuUsage(main)
  const other=thread?(used.user+used.system-thread.user-thread.system)/1000:null
  for(let i=0;i<L.length;i++){
    if(!(Math.max(Math.abs(L[i]),Math.abs(R[i]))<.99))throw Error(ride+' invalid or clipped at '+i/rate)
    pcm[2*i]=L[i]*32767;pcm[2*i+1]=R[i]*32767
  }
  const file=out+'/'+ride
  execFileSync('ffmpeg',['-v','error','-y','-f','s16le','-ar','24000','-ac','2','-i','-',file+'.wav'],{input:Buffer.from(pcm.buffer)})
  if(['taxi','moto','scooter','bus','fight'].includes(ride))execFileSync('ffmpeg',['-v','error','-y','-i',file+'.wav','-t',fight?'16':'20','-af',fight?'afade=t=out:st=15.93:d=0.07':'afade=t=out:st=19.93:d=0.07','-b:a','112k',file+'.mp3'])
  if(fight){
    writeFileSync(file+'.json',JSON.stringify(events))
    return
  }
  costs.sort((a,b)=>a-b)
  const mean=costs.reduce((a,b)=>a+b,0)/costs.length,p99=costs[Math.floor(costs.length*.99)]
  console.log(ride,'sources',liveMax,'update ms',mean.toFixed(3),'p99',p99.toFixed(2),'40s offline ms',Math.round(render),'process CPU ms',Math.round((used.user+used.system)/1000),'off-main CPU ms',other===null?'unavailable':Math.round(other))
}
