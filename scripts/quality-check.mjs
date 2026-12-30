// The automatic level on simulated machines: it settles, holds its pace, never flips back and
// forth, survives single hitches, and remembers. No browser needed.   node scripts/quality-check.mjs
import assert from 'node:assert/strict'
import {pilot,guess,LEVELS,NAMES,Q,choose,customise,recipe,PARTS} from '../src/quality.js'
assert.equal(['cars-taxi','materials-hd3'].some(globalThis.galliWants),false,'nothing before a level is chosen')
const cost={low:1,medium:2.2,high:6.5,ultra:13} // chip time next to Low
async function play({chip,cpu=4,timer=true,start,store={},seconds=150,noise=.12,hz=60,beat=0,capAt=1e9,sharp=0}){
  let seed=7;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  choose(start);let scale=Q.start,log=[],moves=[],t=0
  const p=pilot({gpu:'x',start,beat:()=>beat,sharp:()=>sharp,store:{read:()=>store.v??{},write:v=>store.v=v},resize:s=>{scale=s;log.push([t,s])},set:async n=>{choose(n);moves.push([+(t/1000).toFixed(0),n])}})
  const vs=1000/hz,late=[]
  for(let i=0;t<seconds*1000;i++){
    const g=chip*cost[Q.name]*(.25+.75*(scale/Q.start)**2)*(1+noise*(random()-.5)*2),c=cpu*(.6+.4*NAMES.indexOf(Q.name))*(1+noise*(random()-.5))
    const v=t>capAt*1000?1000/30:vs
    let ms=Math.ceil(Math.max(g,c)/v-.02)*v
    if(i%211===210)ms+=180 // a hitch now and then
    // An idle chip clocks itself down and reads slow.
    if(timer&&i%5===0)p.chip(g*(g<9?1.8:1))
    t+=ms;if(t>seconds*600)late.push(ms)
    p.frame(ms,c,t>4000);await null;await null;await null;await null
  }
  late.sort((a,b)=>a-b)
  return {level:p.level,scale,moves,resizes:log.filter(l=>l[0]>seconds*500).length,median:late[late.length>>1],p95:late[Math.floor(late.length*.95)],store}
}
const rows=[]
for(const timer of [true,false])for(const [name,o] of Object.entries({
  'very weak':{chip:24,cpu:9,start:'low'},'this laptop':{chip:9,cpu:6,start:'low'},'guessed too high':{chip:9,cpu:6,start:'high'},
  'middling':{chip:3.2,cpu:5,start:'medium'},'good':{chip:1.1,cpu:3,start:'medium'},'strong':{chip:.35,cpu:2,start:'high'},'strong, 144 Hz':{chip:.3,cpu:2,start:'high',hz:144},'slow processor':{chip:.6,cpu:15,start:'high'}})){
  const r=await play({...o,timer});rows.push([name,timer,r])
  console.log((timer?'timer ':'no timer ')+name.padEnd(18),r.level.padEnd(7),'scale',r.scale,'median',r.median.toFixed(1),'p95',r.p95.toFixed(1),'moves',JSON.stringify(r.moves),'late resizes',r.resizes)
  // At most one turn: a level left downward is not tried again.
  const turns=r.moves.map(m=>NAMES.indexOf(m[1])).filter((n,i,a)=>i>1&&Math.sign(n-a[i-1])!==Math.sign(a[i-1]-a[i-2])).length
  assert.ok(turns<=1,name+' flips');assert.ok(r.resizes<=6,name+' keeps resizing')
  if(name!=='very weak')assert.ok(r.median<=34,name+' too slow')
  // The next visit starts where this one settled and stays.
  const again=await play({...o,timer,start:r.store.v?.level??r.level,store:r.store,seconds:60})
  assert.ok(again.moves.length<=1,name+' moves again: '+JSON.stringify(again.moves))
}
// Pokhara on this laptop: the script alone rules out 60, so 30 are held with a sharper picture.
// Where the smallest picture does reach 60, 60 stay.
{
  const heavy=await play({chip:24,cpu:33,start:'low',sharp:.76})
  console.log('30 held',heavy.scale,heavy.median.toFixed(1),heavy.p95.toFixed(1),heavy.resizes)
  assert.ok(heavy.scale>=.8&&heavy.median<=34&&heavy.p95<=34&&heavy.resizes<=6,'30 with a sharper picture')
  const chip=await play({chip:36,cpu:9,start:'low',sharp:.76})
  console.log('30 held, slow chip',chip.scale,chip.median.toFixed(1),chip.p95.toFixed(1),chip.resizes)
  assert.ok(chip.scale>=.64&&chip.median<=34&&chip.resizes<=6,'30 on a slow chip')
  const light=await play({chip:24,cpu:9,start:'low'});assert.ok(light.median<17,'60 where 60 can be had')
  const plain=await play({chip:38,cpu:9,start:'low'});assert.equal(plain.scale,.6,'without a sharp size nothing changes')
  // Pokhara keeps its picture sharp for 60, and gives it up only when 30 are in danger.
  const keen=await play({chip:19,cpu:9,start:'low',sharp:.76});console.log('sharp 60',keen.scale,keen.median.toFixed(1));assert.ok(keen.scale>=.76&&keen.median<17&&keen.resizes<=6)
  const poor=await play({chip:55,cpu:9,start:'low',sharp:.76});console.log('sharp, poor chip',poor.scale,poor.median.toFixed(1),poor.resizes);assert.ok(poor.scale<.7&&poor.median<=34&&poor.resizes<=6)
}
// A battery saver holds the screen to 30 pictures a second: nothing is wrong with the picture.
for(const [name,o] of Object.entries({'30 Hz':{hz:30,beat:33.3},'30 Hz, no timer':{hz:30,beat:33.3,timer:false},'saver comes on in play':{capAt:20}})){
  const r=await play({chip:.35,cpu:3,start:'high',...o})
  console.log(name,r.level,r.scale,JSON.stringify(r.moves));assert.ok(NAMES.indexOf(r.level)>=2&&r.scale>=LEVELS[r.level].start*.9,name+' shows less')
}
// A slow machine on such a screen still gets help.
assert.equal((await play({chip:9,cpu:6,start:'high',hz:30,beat:33.3})).moves[0]?.[1],'medium')
// A level found too heavy is tried again a week later, or when Automatic is chosen again.
{
  const make=(v,at)=>pilot({gpu:'x',start:'medium',store:{read:()=>v,write:n=>Object.assign(v,n)},set:async n=>choose(n),resize(){},now:()=>at})
  const rises=async p=>{for(let i=0;i<3000;i++){p.frame(16.7,3);if(i%5===0)p.chip(1);await null;await null}return p.level!=='medium'}
  const v={gpu:'x',level:'medium',stop:1,stopAt:1e12};choose('medium')
  assert.equal(await rises(make({...v},1e12+864e5)),false,'tried again too soon');choose('medium')
  assert.equal(await rises(make({...v},1e12+8*864e5)),true,'never tried again');choose('medium')
  const p=make({...v},1e12+864e5);p.forget();assert.equal(await rises(p),true,'Automatic chosen again')
}
assert.equal(guess({gpu:'ANGLE (Intel, Vulkan 1.4 (Intel(R) UHD Graphics 620 (KBL GT2)), Mesa)',cores:8}),'low')
assert.equal(guess({gpu:'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11)',cores:12}),'high')
assert.equal(guess({gpu:'ANGLE (Apple, ANGLE Metal Renderer: Apple M2)',cores:8}),'high')
assert.equal(guess({gpu:'Apple GPU',cores:6,small:true}),'low')
assert.equal(guess({gpu:'ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11)',cores:12}),'medium')
assert.equal(guess({gpu:'ANGLE (Google, SwiftShader)',cores:8}),'low')
assert.equal(guess({gpu:'',cores:8}),'medium')
for(const n of NAMES)assert.deepEqual(Object.keys(LEVELS[n]).sort(),Object.keys(LEVELS.high).sort())
for(const [n,plain,fine] of [['low',false,false],['medium',true,false],['high',true,true],['ultra',true,true]]){
  choose(n)
  for(const p of ['cars-taxi','big-bus.glb','bikes-road'])assert.equal(globalThis.galliWants(p),plain,n+' '+p)
  for(const p of ['trees','civic','cabin','C01.glb','car-signs-hd.webp','animal-valley.glb','voices.mp3'])assert.equal(globalThis.galliWants(p),true,n+' '+p)
  for(const p of ['cars-taxi-near','materials-hd3'])assert.equal(globalThis.galliWants(p),fine,n+' '+p)
}
// The short test of the chip moves a guess by one step at most.
assert.equal(guess({gpu:'ANGLE (Apple, ANGLE Metal Renderer: Apple M4)',cores:10,ms:.25}),'high')
assert.equal(guess({gpu:'something new',cores:8,ms:.2}),'high');assert.equal(guess({gpu:'something new',cores:8,ms:4}),'low')
assert.equal(guess({gpu:'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)',cores:12,ms:30}),'medium')
// A strong chip busy with something else keeps its level.
assert.equal(guess({gpu:'ANGLE (Apple, ANGLE Metal Renderer: Apple M4)',cores:10,ms:.8}),'high')
// Parts set by hand: they stay whatever the level, and unknown values are ignored.
customise({shadows:'ultra',picture:'0.5',edges:'2',effects:'off',trees:'nonsense'});choose('low')
assert.deepEqual([Q.shadow,Q.start,Q.least,Q.most,Q.samples,Q.post,Q.trees],[LEVELS.ultra.shadow,.5,.5,.5,2,false,LEVELS.low.trees])
for(const keys of Object.values(PARTS))for(const k of keys)assert.ok(k in LEVELS.high,k)
{const r=await play({chip:.2,cpu:2,start:'high'});assert.equal(r.scale,.5,'a picture size set by hand stays')}
customise({});choose('high');assert.equal(Q.shadow,LEVELS.high.shadow)
// A strong chip earns the full picture.
assert.ok((await play({chip:.6,cpu:2,start:'high'})).scale>.95,'a chip with room draws every dot')
console.log('OK: settles, never flips, remembers')

// With a build named, every change between two levels in one running page, without one complaint
// from WebGL:  GALLI_GPU=linux GALLI_OUT=game.html node scripts/quality-check.mjs
if(process.env.GALLI_OUT){
  const {openBrowser,waitForCity,gameURL}=await import('./headless.mjs')
  const tour=['low','medium','low','high','low','ultra','medium','high','medium','ultra','high','ultra','low']
  assert.equal(new Set(tour.slice(1).map((n,i)=>tour[i]+n)).size,12)
  const b=await openBrowser();let bad=0,step='start'
  try{
    const p=await b.newPage({viewport:{width:1000,height:600}})
    p.on('pageerror',e=>{bad++;console.log(step,e.message)})
    p.on('console',m=>{
      // What the browser lacks or finds slow is not a fault of the picture.
      if(!['warning','error'].includes(m.type())||/KHR_parallel_shader_compile|GPU stall/.test(m.text()))return
      if(++bad<6)console.log(step,m.text().slice(0,220))
    })
    await p.addInitScript(q=>localStorage.setItem('galli-settings',JSON.stringify({quality:q})),tour[0])
    if(process.env.GALLI_GPU==='software')await p.addInitScript(waitForCity)
    await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe?.cars().length,null,{timeout:90000})
    for(let i=1;i<tour.length;i++){
      step=tour[i-1]+' to '+tour[i];const before=bad
      const ms=await p.evaluate(async name=>{
        const q=document.querySelector('#quality'),f=()=>new Promise(requestAnimationFrame),t=performance.now()
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}))
        q.value=name;q.onchange()
        while(galliQ.name!==name&&performance.now()-t<20000)await f()
        const there=performance.now()-t
        for(let n=0;n<9;n++)await f()
        if(galliQ.name!==name)throw Error('never became '+name)
        return Math.round(there)
      },tour[i])
      console.log(bad>before?'BAD':'ok ',step,ms+' ms',bad-before+' warnings')
    }
  }finally{await b.close()}
  assert.equal(bad,0,'WebGL warnings while the level changes')
  console.log('OK: all 12 changes of level')
}
