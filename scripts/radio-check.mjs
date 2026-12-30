// The radio in Node: every piece played from the first bar to the last by the game's own code.
// No NaN, no clipping, all pieces equally loud, instruments in tune, tunes in the metre, and cheap.
//   node scripts/radio-check.mjs            of each piece the opening, the fullest section and the last
//   node scripts/radio-check.mjs --full     all of every piece (forty-eight minutes of music)
//   node scripts/radio-check.mjs name …     only these
//   node scripts/radio-check.mjs --levels   the same, and sets the faders in src/radio/levels.js; run it twice, the fader before the limiter is not linear
//   node scripts/radio-check.mjs --wav dir [name ...]   writes pieces to listen to
import {mkdirSync,writeFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {Song,melody,harmony,tone} from '../src/radio/score.js'
import {PIECES} from '../src/radio/pieces.js'
import {BANDS} from '../src/radio/bands.js'
import {LEVELS} from '../src/radio/levels.js'
import {Studio,Biquad} from '../src/radio/synth.js'

const args=process.argv.slice(2),tune=args.includes('--levels'),wav=args.includes('--wav')
const faults=[],fail=text=>{faults.push(text);console.log('  ✗ '+text)}
const RATE=24000,full=args.includes('--full')||wav

// Loudness as in broadcasting (ITU-R BS.1770): weighted like the ear, silence left out.
export function loudness(L,R,rate){
  const power=[]
  for(const d of [L,R]){
    const x=Float32Array.from(d)
    new Biquad().set('shelf',1500,.71,4,rate).run(x,x.length)
    new Biquad().set('high',38,.5,0,rate).run(x,x.length)
    const n=Math.round(rate*.4),hop=n/4|0
    for(let i=0,k=0;i+n<=x.length;i+=hop,k++){let s=0;for(let j=i;j<i+n;j++)s+=x[j]*x[j];power[k]=(power[k]??0)+s/n}
  }
  const db=p=>-.691+10*Math.log10(p+1e-12),mean=l=>l.reduce((a,b)=>a+b,0)/l.length
  const loud=power.filter(p=>db(p)>-70),floor=db(mean(loud))-10
  return db(mean(loud.filter(p=>db(p)>floor)))
}
function perform(name,rate=RATE,limit=1e9){
  const theme=PIECES[name].theme,song=new Song({...PIECES[name],level:LEVELS[name]??1},rate,{seed:3}),whole=song.plan.length*song.grid*song.step/rate
  if(!full&&!song.loop&&!theme){
    const heads=song.plan.filter(p=>!p.bar),loudest=heads.reduce((a,b)=>b.force>=a.force?b:a)
    const full=heads.indexOf(loudest),end=heads.length-1
    let k=-1
    song.plan=song.plan.filter(p=>{if(!p.bar)k++;return !k&&p.bar<4||k===full||k===end})
  }
  const size=Math.round(rate/2),parts=[]
  let n=0
  if(theme&&theme!=='done')limit=Math.min(limit,18)
  while(!song.done&&n<limit*rate){const L=new Float32Array(size),R=new Float32Array(size);song.render(L,R,size);parts.push([L,R]);n+=size}
  const L=new Float32Array(n),R=new Float32Array(n)
  parts.forEach(([l,r],i)=>{L.set(l,i*size);R.set(r,i*size)})
  return {L,R,seconds:n/rate,whole,song}
}
function file(path,L,R,rate){
  const pcm=Buffer.alloc(44+L.length*4)
  pcm.write('RIFF',0);pcm.writeUInt32LE(36+L.length*4,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(2,22)
  pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*4,28);pcm.writeUInt16LE(4,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(L.length*4,40)
  for(let i=0;i<L.length;i++){pcm.writeInt16LE(Math.round(L[i]*32767),44+4*i);pcm.writeInt16LE(Math.round(R[i]*32767),46+4*i)}
  writeFileSync(path,pcm)
}
if(wav){
  const at=args.indexOf('--wav'),dir=args[at+1],names=args.slice(at+2)
  mkdirSync(dir,{recursive:true})
  for(const name of names.length?names:Object.keys(PIECES)){const {L,R}=perform(name,32000);file(`${dir}/${name}.wav`,L,R,32000);console.log(name)}
  process.exit()
}

// 3. Every piece, a third of them in each worker.
function measure(name){
  const cpu=process.threadCpuUsage(),{L,R,seconds,whole,song}=perform(name)
  const end=process.threadCpuUsage(),ms=(end.user-cpu.user)/1000
  let peak=0,bad=0,left=0,right=0,jump=0
  for(let i=0;i<L.length;i++){
    const l=L[i],r=R[i]
    if(!(Math.abs(l)<=1&&Math.abs(r)<=1))bad++
    peak=Math.max(peak,Math.abs(l),Math.abs(r));left+=l*l;right+=r*r
  }
  for(let i=L.length-200;i<L.length;i++)jump=Math.max(jump,Math.abs(L[i]))
  const p=PIECES[name]
  return {name,station:p.station??p.theme,seconds:Math.round(whole),heard:Math.round(seconds),loud:+loudness(L,R,RATE).toFixed(2),peak:+peak.toFixed(2),balance:+(10*Math.log10(left/right)).toFixed(1),cpu:+(ms/seconds/10).toFixed(2),bad,end:song.loop?0:+jump.toFixed(3)}
}
if(!isMainThread){
  for(const name of workerData)parentPort.postMessage(measure(name))
}else{
const asked=args.filter(a=>PIECES[a]),names=asked.length?asked:Object.keys(PIECES),shares=[[],[],[]]
names.forEach((n,i)=>shares[i%3].push(n))
const measured=Promise.all(shares.map(share=>new Promise((resolve,reject)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:share}),out=[]
  w.on('message',m=>{out.push(m);process.stderr.write('.')});w.on('error',reject);w.on('exit',()=>resolve(out))
}))).then(all=>names.map(n=>all.flat().find(r=>r.name===n)))

// 1. The notes: every bar full, the harmony under the tune, no two tunes alike.
const seen=new Map()
for(const [name,p] of Object.entries(PIECES)){
  const grid=p.grid??BANDS[p.band].grid??8
  let fit=0,all=0
  for(const [key,text] of Object.entries(p.tunes)){
    let t
    try{t=melody(text,grid)}catch(e){fail(name+' '+key+': '+e.message);continue}
    const chords=harmony(t,grid,p.scale,p.hints?.[key])
    for(const n of t.notes){const d=((n.k-chords[Math.floor(n.at/grid)])%7+7)%7;all+=n.len;if([0,2,4].includes(d))fit+=n.len}
    const shape=t.notes.slice(1,13).map((n,i)=>n.k-t.notes[i].k).join()
    if(seen.has(shape))fail(name+' '+key+' begins like '+seen.get(shape))
    seen.set(shape,name+' '+key)
  }
  if(fit/all<.5)fail(name+': only '+Math.round(100*fit/all)+'% of the tune in its chords')
}
const counts=[1,2,3,4,5,6].map(s=>Object.values(PIECES).filter(p=>p.station===s).length)
if(counts.some(n=>n<4))fail('A station with fewer than four pieces: '+counts)

// 2. In tune: one long note of each instrument, its pitch found by autocorrelation.
function pitch(d,rate,near){
  const from=Math.floor(rate/near/1.09),to=Math.ceil(rate/near*1.09),n=Math.round(rate*.25)
  let best=0,top=-1
  const at=lag=>{let s=0;for(let i=0;i<n;i++)s+=d[i]*d[i+lag];return s}
  const sums=[]
  for(let lag=from-1;lag<=to+1;lag++)sums[lag]=at(lag)
  for(let lag=from;lag<=to;lag++)if(sums[lag]>top){top=sums[lag];best=lag}
  const a=sums[best-1],b=sums[best],c=sums[best+1]
  return rate/(best+.5*(a-c)/(a-2*b+c))
}
for(const [kind,notes] of Object.entries({guitar:[45,57,69],nylon:[52,64],electric:[45,64],tungna:[62,74,81],bass:[33,45],tanpura:[45,57],harmonium:[57,69],keys:[60,72],pad:[57],saw:[60],sub:[36],bellkey:[72],
  sarangi:[57,69],bansuri:[72,81],muhali:[62,74]}))for(const midi of notes)for(const rate of [24000,48000]){
  const s=new Studio(rate,{tracks:{x:{kind,send:0}}}),n=rate*1.2|0,L=new Float32Array(n),R=new Float32Array(n),want=440*2**((midi-69)/12)
  s.play({track:'x',t:0,midi,dur:rate,vel:.8})
  s.render(L,R,n)
  // After the attack; with a vibrato, over one whole swing before it opens.
  const got=pitch(L.subarray(Math.round(rate*(['sarangi','bansuri','muhali'].includes(kind)?.1:.3))),rate,want),cents=1200*Math.log2(got/want)
  if(!(Math.abs(cents)<14))fail(`${kind} ${midi} at ${rate}: ${cents.toFixed(1)} cents off`)
}

const rows=await measured
console.table(rows)
for(const {name,station,seconds,loud,peak,balance,bad,end} of rows){
  if(bad)fail(name+': '+bad+' samples are not numbers or too loud')
  if(peak>.96)fail(name+': clips at '+peak)
  if(Math.abs(balance)>3)fail(name+': leans to one side')
  if(+station&&(seconds<70||seconds>260))fail(name+': '+seconds+' seconds long')
  if(end>.02)fail(name+': cut off at the end '+end)
}
const TARGET=-19
if(tune){
  const out={...LEVELS,...Object.fromEntries(rows.map(r=>[r.name,+((LEVELS[r.name]??1)*10**((TARGET-r.loud)/16)).toFixed(3)]))}
  writeFileSync('src/radio/levels.js','// Written by scripts/radio-check.mjs --levels: how far each fader is up, so that all pieces are equally loud.\nexport const LEVELS='+JSON.stringify(out,null,1).replace(/\n\s*/g,' ').replace(/"/g,'')+'\n')
  process.exit()
}
const heard=rows.map(r=>r.loud),spread=Math.max(...heard)-Math.min(...heard)
if(spread>2)fail('Loudness differs by '+spread.toFixed(1)+' dB')
const played=rows.reduce((n,r)=>n+r.heard,0),cpu=rows.reduce((n,r)=>n+r.cpu*r.heard,0)/played
console.log(`${rows.length} pieces, ${(played/60).toFixed(0)} minutes, loudness within ${spread.toFixed(1)} dB, ${cpu.toFixed(2)}% of a core at ${RATE} Hz`)
if(faults.length){console.error(faults.length+' faults');process.exit(1)}
console.log('Radio check passed')
}
