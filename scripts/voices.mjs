// Cuts the takes in assets/source/voice-*.mp3 into single lines and packs them like foley:
// one 24 kHz track with a sync click at sample 1200, and [offset, length] of each line. Needs ffmpeg.
//   node scripts/voices.mjs
import {execFileSync,spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
const RATE=24000,GAP=2400
// Seconds in the take where each line is spoken.
const cuts={
  m:{look:[.08,1.72],eyes:[2,2.76],slow:[3.02,4],push:[4.22,5.64],ouch:[5.92,6.42,1],mad:[7.76,8.72],donkey:[9.01,10.28],owl:[10.53,11.48],shame:[11.68,12.44],
    again:[12.62,13.8],beating:[13.97,14.97],enough:[15.04,16.12],leave:[16.32,17.16],police:[17.33,17.96],what:[18.15,19.16],calm:[19.35,20.56]},
  f:{look:[.08,1.8],eyes:[2.07,2.84],slow:[3.1,4.24],push:[4.46,6.04],ouch:[6.32,6.92,1],mad:[8.06,9.2],donkey:[9.49,10.76],owl:[10.94,11.88],shame:[12.06,12.88],
    beating:[13.02,14],enough:[14.16,15.4],leave:[15.6,16.52],police:[16.69,17.4],what:[17.59,18.68],aama:[19.04,20.64]},
  m2:{jatha:[0,1.04],wait:[1.12,1.84]},
  f2:{jatha:[0,.64],wait:[.96,1.84]}
}
const parts=[],ranges={};let at=GAP
const lead=new Float32Array(GAP);lead[1200]=.95;parts.push(lead)
for(const [who,list] of Object.entries(cuts)){
  const raw=execFileSync('ffmpeg',['-v','error','-i',`assets/source/voice-${who}.mp3`,'-af','highpass=f=90','-ac','1','-ar',RATE,'-f','f32le','-'],{maxBuffer:1<<28})
  const take=new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
  // Word times are a guide; the real edges are where the voice stops and starts.
  const log=spawnSync('ffmpeg',['-hide_banner','-i',`assets/source/voice-${who}.mp3`,'-af','silencedetect=n=-38dB:d=0.06','-f','null','-']).stderr.toString()
  const times=k=>[...log.matchAll(new RegExp(k+': ([0-9.]+)','g'))].map(m=>+m[1])
  const near=(list,t,limit)=>{const x=list.reduce((a,b)=>Math.abs(b-t)<Math.abs(a-t)?b:a,1e9);return Math.abs(x-t)<limit?x:t}
  const starts=times('silence_end'),ends=times('silence_start')
  // A third number: the line goes on in the take, so it is cut at that very moment.
  for(const [name,[a,b,cut]] of Object.entries(list)){
    const from=Math.max(0,Math.round((near(starts,a,.16)-.03)*RATE)),to=Math.min(take.length,Math.round((cut?b+.04:near(ends,b,.3)+.09)*RATE))
    const clip=take.slice(from,to)
    let sum=0,n=0;for(const v of clip)if(Math.abs(v)>.01){sum+=v*v;n++}
    const rms=Math.sqrt(sum/(n||1))||1;let gain=.16/rms
    for(let k=0;k<clip.length;k++){
      const edge=Math.min(1,k/240,(clip.length-1-k)/960),v=clip[k]*gain
      clip[k]=Math.tanh(v*1.1)/1.1*edge*.92
    }
    ranges[name+'-'+who[0]]=[at,clip.length];parts.push(clip,new Float32Array(GAP));at+=clip.length+GAP
    console.log(who,name.padEnd(8),(clip.length/RATE).toFixed(2)+' s','gain '+gain.toFixed(1))
  }
}
const all=new Float32Array(at);let o=0;for(const p of parts){all.set(p,o);o+=p.length}
execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',RATE,'-ac','1','-i','-','-codec:a','libmp3lame','-b:a','40k','assets/runtime/voices.mp3'],{input:Buffer.from(all.buffer)})
writeFileSync('assets/runtime/voices.json',JSON.stringify(ranges))
