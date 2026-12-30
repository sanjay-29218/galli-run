// The game's side of the radio in Node, with a make-believe sound card: which music plays when,
// how many nodes there are, that nothing is asked for while paused, the station texts, the echo
// of streets and the small sounds of the town.   node scripts/radio-desk-check.mjs
import {receiver,stations} from '../src/radio/desk.js'
import {STATIONS} from '../src/radio/stations.js'
import {programme} from '../src/radio/worker.js'
import {host,traffic,weather} from '../src/radio/talk.js'
import {streetClips} from '../src/radio/street-clips.js'
import {acoustics,hollows} from '../src/radio/space.js'
import {street} from '../src/radio/street.js'
import {onAir,label} from '../src/radio/onair.js'
import {crossings} from '../src/junctions-map.js'

let faults=0
const check=(ok,text)=>{if(!ok){faults++;console.log('  ✗ '+text)}}

// A sound card that only keeps the time.
function card(){
  const ctx={currentTime:0,sampleRate:48000,live:new Set(),most:0,starts:[]}
  const param=(value=0)=>({value,setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v},cancelScheduledValues(){}})
  const node=extra=>{const n={connect:o=>o,disconnect(){ctx.live.delete(n)},...extra};ctx.live.add(n);ctx.most=Math.max(ctx.most,ctx.live.size);return n}
  ctx.createGain=()=>node({gain:param(1)})
  ctx.createBuffer=(c,n,rate)=>({length:n,duration:n/rate,copyToChannel(){}})
  ctx.createBufferSource=()=>node({at:Infinity,end:Infinity,start(t,o,d){this.at=t;this.end=t+d;ctx.starts.push(t)},stop(t){this.end=Math.min(this.end,t)}})
  ctx.advance=dt=>{ctx.currentTime+=dt;for(const n of [...ctx.live])if(n.end<=ctx.currentTime)n.onended?.()}
  return ctx
}
// The worker without its sound: counts what it is asked for.
function studio(){
  const w={asked:0,log:[],postMessage(m){
    w.log.push(m)
    if(m.id){w.id=m.id;w.key=m.station?'s'+m.station:m.theme;w.count=0}
    if(m.more)for(let i=0;i<m.more;i++){w.asked++;w.count++;const id=w.id,first=w.count===1&&w.key[0]==='s',over=w.key==='done'&&w.count>=12
      queue.push(()=>w.onmessage({data:{id,block:[[],[]],news:first?[{song:'x',np:'y',station:1}]:[],over}}))}
  }}
  const queue=[]
  w.deliver=()=>{for(const f of queue.splice(0))f()}
  return w
}
{
  const ctx=card(),box=studio(),r=receiver(ctx,{},{},{worker:box})
  const run=(seconds,channel,s)=>{for(let i=0;i<seconds*30;i++){r.update(channel,false,{dt:1/30,...s});box.deliver();ctx.advance(1/30)}}
  run(3,0,{})
  check(box.asked===0&&r.playing==='','Music without a reason')
  run(20,2,{})
  check(r.playing==='s2','Station 2 does not play')
  check(Math.abs(box.asked-(20*2+3))<=2,'Twenty seconds took '+box.asked+' blocks')
  check(r.message()?.song==='x','The title does not reach the screen')
  let seams=0
  for(let i=2;i<ctx.starts.length;i++){const d=(ctx.starts[i]-ctx.starts[i-1]-.5)*ctx.sampleRate;if(Math.abs(d)>1e-3)seams++}
  check(!seams,seams+' seams between blocks')
  check(ctx.starts.every(t=>Math.abs(t*ctx.sampleRate-Math.round(t*ctx.sampleRate))<1e-4),'A block does not begin on a sample')
  const before=box.asked
  for(let i=0;i<300;i++)box.deliver() // paused: update() is not called
  check(box.asked===before,'Work while paused')
  run(4,2,{fight:.9})
  check(r.playing==='fight','No music in a fight')
  run(2,2,{});check(r.playing==='fight','The music stops at the first pause of a fight')
  run(5,2,{});check(r.playing==='s2','The station does not come back after the fight')
  run(6,0,{chase:.8});check(r.playing==='chase','No music in a chase')
  run(9,0,{});check(r.playing==='','Music after the chase')
  run(8,0,{flying:true,height:.5});check(r.playing==='flight','No music in the air')
  run(6,0,{});check(r.playing==='','Music after landing')
  check(r.done()===true,'No fanfare');run(2,0,{});check(r.playing==='done','No fanfare')
  run(12,0,{});check(r.playing==='','The fanfare does not end')
  run(3,1,{});check(r.done()===false,'A fanfare over the radio')
  for(let i=0;i<40;i++)run(.3,1+i%6,{}) // somebody turning the knob
  run(4,1,{});check(ctx.live.size<=1+2*6,'Nodes after switching: '+ctx.live.size)
  run(3,0,{mute:true});check(r.playing===''&&ctx.live.size<=1,'Not silent: '+ctx.live.size+' nodes')
  check(ctx.most<=31,'Up to '+ctx.most+' nodes at once')
}
// A block after the other is the same music as in one go, and a programme goes on for ever.
{
  const rate=8000,a=programme({station:1,rate,seed:5}),b=programme({station:1,rate,seed:5})
  const one=new Float32Array(rate*4),two=new Float32Array(rate*4),r1=new Float32Array(rate*4),r2=new Float32Array(rate*4)
  a.block(one,r1);for(let i=0;i<8;i++)b.block(two.subarray(i*rate/2,(i+1)*rate/2),r2.subarray(i*rate/2,(i+1)*rate/2))
  let off=0;for(let i=0;i<one.length;i++)off=Math.max(off,Math.abs(one[i]-two[i]))
  check(one.some(x=>Math.abs(x)>.01),'Silence on the air')
  check(off<.2,'Blocks differ from the whole: '+off)
  const songs=new Set(),L=new Float32Array(rate/2),R=new Float32Array(rate/2),news=[]
  a.scene={hour:9,junctions:['Kalanki','Balaju']}
  for(let i=0;i<360&&songs.size<2;i++){a.block(L,R);for(const n of a.news.splice(0)){news.push(n);if(n.song)songs.add(n.song)}}
  check(songs.size===2&&news.some(n=>n.say),'The next song does not come, or nobody says anything')
}
// Texts: short enough for the screen, no gaps left open, only real junctions.
const names=crossings.filter(c=>c[3]).map(c=>c[3])
let longest=''
for(let s=1;s<=6;s++){
  check(STATIONS[s].name===stations[s]&&label(stations[s]).includes(STATIONS[s].np),'Station '+s+' without its label')
  const say=host(s,s*3),told=[]
  for(let i=0;i<120;i++){
    const text=say({hour:i%24,rain:i%7===0?.9:0,fog:i%5===0?.6:0,cloud:0,festival:i%11===0,junctions:names.slice(i%30,i%30+7)})
    if(!text||/[{}]|undefined|NaN/.test(text)||text.length>132)check(false,'Text: '+text)
    if(text.length>longest.length)longest=text
    told.push(text)
  }
  check(told.slice(0,30).every((t,i)=>i===0||t!==told[i-1]),'Station '+s+' says the same thing twice in a row')
}
check(traffic({hour:9,junctions:[]})===''&&host(1)({hour:9,junctions:[]}).length>5,'No junctions, no text')
check(/heavy rain/.test(weather({hour:12,rain:1}))&&/night/.test(weather({hour:23,rain:0})),'Weather report')
// Clips of the town: numbers, level, and no step where a loop closes.
for(const [name,d] of Object.entries(streetClips(16000))){
  let peak=0,sum=0,step=0
  for(let i=0;i<d.length;i++){peak=Math.max(peak,Math.abs(d[i]));sum+=d[i]*d[i];if(i)step=Math.max(step,Math.abs(d[i]-d[i-1]))}
  check(Number.isFinite(sum)&&peak<=.95&&sum/d.length>1e-5,name+': peak '+peak)
  if(name!=='steelplates')check(Math.abs(d[0]-d.at(-1))<=step+.001,name+': clicks where the loop closes')
}
// Echoes: never louder than what came in, longer in wide streets.
{
  const lane=acoustics({width:4,walls:1}).slice(),road=acoustics({width:24,walls:.8}).slice(),field=acoustics({width:72,walls:0}).slice(),arch=acoustics({width:4,walls:1,roofed:true}).slice()
  check(lane[0]<road[0]&&lane[3]>road[3]&&road[3]>=field[3]&&field[1]===0,'The width of the street is not heard')
  check(arch[2]>lane[2],'No boom under an arch')
  for(const r of [lane,road,field,arch])check(r[2]<.7&&r[0]>=.008&&r[0]<=.1,'Unsafe echo '+r)
  let asked=0
  const look=hollows({inside:x=>{asked++;return Math.abs(x)>3},ceiling:()=>null})
  look(0,0);const first=asked;for(let i=0;i<100;i++)look(.5,.5)
  check(asked===first&&first<=48,'Walls looked at '+asked+' times while standing still')
  check(look(0,5).width<9&&look(0,5).wall,'A lane six metres wide measures '+look(0,5).width)
}
// The town: silent where it should be.
{
  const levels={},shots=[],town=street({loop:(k,l)=>levels[k]=l,shot:(...a)=>shots.push(a)})
  const space={width:6,walls:.8,roofed:false,wall:[3,0]},base={hour:12,night:0,rain:0,open:false}
  const run=(n,s)=>{shots.length=0;for(let i=0;i<n;i++){const {hour,night,rain,open}={...base,...s};town.update(.05,[0,0],0,space,1,hour,night,rain,open,true,false,null,.3,0,0)}}
  run(400,{});check(Object.values(levels).every(l=>l===0),'Noise at noon: '+JSON.stringify(levels))
  run(2400,{hour:19,night:.7});check(shots.some(s=>s[0]==='cooker'),'No pressure cooker in two evening minutes')
  run(2400,{hour:1,night:1});check(shots.some(s=>/bark|dogs/.test(s[0]))&&!shots.some(s=>s[0]==='coo'),'Dogs or pigeons at the wrong hour')
  run(10,{rain:1});check(levels.tinroof>.02,'No rain on the roofs')
  run(10,{rain:.05,open:true,hour:21,night:1});check(levels.paddyfrogs>.05,'No frogs after the rain')
  run(1200*5,{open:true,hour:21,night:1});check(levels.paddyfrogs===0,'Frogs in a dry field')
  for(const s of shots)check(s.slice(1).every(Number.isFinite),'Shot '+s)
}
// Moods.
{
  const people=[],said=[],air=onAir({audio:{message:()=>null},notify:t=>said.push(t),world:{people:()=>people,clock:()=>({hour:9,rain:0})},jobs:{state:()=>null},shown:()=>false})
  const s={pos:[0,0],speed:0}
  check(air(s,1).mood.fight===0&&air(s,1).mood.chase===0,'Excited about nothing')
  people.push({fight:{},live:true});check(air(s,1).mood.fight>.5,'A fight is not noticed')
  people[0]={entry:{temper:2,age:1},live:true};check(air(s,1).mood.chase>.5,'An angry owner is not noticed')
  let scene;for(let i=0;i<9;i++)scene??=air(s,1).scene
  check(scene.junctions.length===7&&names.includes(scene.junctions[0]),'No junctions for the traffic news')
}
console.log('Longest text ('+longest.length+'): '+longest)
if(faults){console.error(faults+' faults');process.exit(1)}
console.log('Radio desk check passed')
