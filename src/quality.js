// How much the game shows, from an old laptop to a strong PC.
//
// `Q` holds the values in force; every part of the game reads them as it draws, so a change
// needs no rebuild. High is the measure: 1 everywhere means "as built". The numbers for
// phones (`small`) stay in the parts themselves and are multiplied by these.
export const NAMES=['low','medium','high','ultra']
export const LEVELS={
  low:{
    shader:0,        // LEVEL of the city's shader (surfaces.js, houses-shader.js)
    dpr:1,pixels:1.05e6, // canvas: dots per CSS pixel and in all
    start:1,         // size of the inner picture to begin with; a chip with room to spare earns the rest
    least:.6,        // how far the inner picture may shrink to hold the frame time
    samples:2,       // anti-aliasing of the inner picture
    post:false,      // contact shading and bloom
    shadow:[1024,768,512],lazy:3, // near, wide and people maps; how long a sun angle is kept
    beat:2,          // people's shadows every n-th picture
    view:.62,        // how far the city is drawn
    blocks:.62,close:.6, // full houses; houses with every window frame
    places:.6,       // famous places in full
    trees:.6,leaves:.36, // reach; triangles
    people:.5,figures:.6, // share of the crowd; distances at which a person is simplified
    traffic:.55,cars:.6, // share of the traffic; distances at which a car is simplified
    props:.6,signs:.65,  // reach of stalls and parked bikes; of painted shop names
    hd:false,rich:false  // the 4352 px material atlas; close-up people and cars
  },
  medium:{
    shader:1,dpr:1.25,pixels:1.45e6,start:1,least:.6,samples:4,post:true,
    shadow:[1536,1024,768],lazy:2,beat:1,
    view:.82,blocks:.82,close:.8,places:.8,trees:.8,leaves:.62,people:.75,figures:.8,
    traffic:.8,cars:.8,props:.8,signs:.85,hd:false,rich:true
  },
  high:{
    shader:2,dpr:2,pixels:3.4e6,start:.74,least:.5,samples:4,post:true,
    shadow:[2048,1536,768],lazy:1,beat:1,
    view:1,blocks:1,close:1,places:1,trees:1,leaves:1,people:1,figures:1,
    traffic:1,cars:1,props:1,signs:1,hd:true,rich:true
  },
  ultra:{
    shader:2,dpr:2,pixels:5.2e6,start:.84,least:.58,samples:4,post:true,
    shadow:[4096,2048,1024],lazy:1,beat:1,
    view:1.35,blocks:1.3,close:1.6,places:1.4,trees:1.3,leaves:1.5,people:1.4,figures:1.4,
    traffic:1.35,cars:1.4,props:1,signs:1,hd:true,rich:true
  }
}
// The cabin and the courtyards arrive as bundles of their own: all share one set of values.
export const Q=globalThis.galliQ??={...LEVELS.high,name:'high',turn:0,ready:false}
// Settings > Graphics: a part of the picture may follow another level than the rest, or have a
// value of its own (src/graphics-menu.js).
export const PARTS={textures:['hd','rich'],surface:['shader'],shadows:['shadow','lazy','beat'],
  distance:['view','blocks','close','places','props','signs'],trees:['trees','leaves'],people:['people','figures'],traffic:['traffic','cars']}
export const mine={}
export function customise(values){
  for(const k in mine)delete mine[k]
  for(const k of Object.keys(PARTS))if(NAMES.includes(values[k]))mine[k]=values[k]
  if(['0.5','0.75','1'].includes(values.picture))mine.picture=values.picture
  if(['0','2','4'].includes(values.edges))mine.edges=values.edges
  if(['on','off'].includes(values.effects))mine.effects=values.effects
}
// A level with those parts put in.
export function recipe(name){
  const r={...LEVELS[name],most:1}
  for(const part in PARTS)if(mine[part])for(const k of PARTS[part])r[k]=LEVELS[mine[part]][k]
  if(mine.edges)r.samples=+mine.edges
  if(mine.effects)r.post=mine.effects==='on'
  // A share of the screen's own dots, held whatever the load.
  if(mine.picture)Object.assign(r,{dpr:4,pixels:8.4e6,start:+mine.picture,least:+mine.picture,most:+mine.picture})
  return r
}
export function choose(name){
  Object.assign(Q,recipe(name));Q.name=name;Q.turn++
  globalThis.dispatchEvent?.(new Event('galli-level'))
}
// Asked by whoever loads the big picture and model packs, by file name with or without its
// ending, before each request. No until the first level is chosen. The event `galli-level`
// tells of a change: a pack refused before may be wanted then.
//   Low: none. Medium: all but those for near detail (…-near, -close, -hd, -hd3).
const near=/-(?:near|close|hd\d*)(?=[-.]|$)/i
let phone=false
// Only packs that something plainer stands in for are ever refused (src/parts.js).
const spare=/HD(?=\.glb$|$)|^(?:bikes|scooters|cars|big)-|^materials-hd|^(?:courtyards|instruments|mountains-fine)$/
// A filter that was there before (a test, or this file in the first bundle) keeps its say.
const before=globalThis.galliWants
globalThis.galliWants=name=>before?.(name)!==false&&(!spare.test(name)||Q.turn>0&&!phone&&Q.rich&&(Q.hd||!near.test(name)))
// The street is furnished once, with the packs of the level in force then. A finer level chosen
// later has the finer picture but not the closer models: those come with the next visit.
export const furnished=()=>{Q.built={hd:Q.hd,rich:Q.rich}}
export const unfinished=()=>!phone&&!!Q.built&&(Q.hd&&!Q.built.hd||Q.rich&&!Q.built.rich)
// How many to make room for: buffers are filled when the city is furnished, and only Ultra
// asks for more than was built for High.
export const room=(n,key)=>Math.round(n*Math.max(1,Q[key]))

// ---------------------------------------------------------------- choosing by itself
const KEY='galli-quality'
const mobile=/adreno|mali|powervr|apple gpu|videocore|xclipse/i
const none=/swiftshader|llvmpipe|softpipe|basic render|software/i
const strong=/rtx|gtx 1[06]|radeon.{0,8}(rx|pro) ?[5-9w]|\brx ?[5-9]\d{3}|\barc\b.{0,12}[ab]\d{3}|apple m\d|quadro rtx/i
const weak=/\bhd graphics\b|\buhd\b|intel.{0,20}\b(gma|4000|5[0-9]{3})\b|geforce (?:gt|mx|[2-9]\d{2}m?\b)|radeon (?:hd|r[2-7])\b|mobile intel/i
// Milliseconds of the short test up to which High holds 60 pictures a second. An M4 reads .29.
const HIGH_MS=.48
// A careful first guess, before anything has been drawn.
export function guess({gpu='',cores=4,small=false,pixels=1e6,ms=0}){
  if(none.test(gpu)||small||mobile.test(gpu)&&!/apple m\d/i.test(gpu))return 'low'
  let n=strong.test(gpu)?2:weak.test(gpu)?0:1
  // The short test (src/bench.js) knows better than the name, but moves it by one step at most:
  // a chip that is resting, or busy with something else, reads slow.
  // So a level is only taken away for a clear miss, by half or more.
  if(ms>0){
    const could=ms<HIGH_MS?2:ms<HIGH_MS*3?1:0,sure=ms<HIGH_MS*2?2:ms<HIGH_MS*6?1:0
    n=could>n?n+1:sure<n?n-1:n
  }
  if(cores<=2||n&&cores<=4&&!strong.test(gpu))n--
  if(n===1&&pixels>4.5e6)n--
  return NAMES[Math.max(0,n)]
}
export function gpuName(gl){
  try{
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER))
  }catch{return ''}
}
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))??{}}catch{return {}}}
const write=value=>{try{localStorage.setItem(KEY,JSON.stringify(value))}catch{}}
export const device=()=>({small:matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<560,
  cores:navigator.hardwareConcurrency||4,pixels:screen.width*screen.height*devicePixelRatio**2})
// The level to build the city with. `choice` is what the settings say.
let chipMs=0,suits=null
export function firstLevel(gl,choice,measure){
  const gpu=gpuName(gl),known=read()
  phone=device().small
  // Measured at every visit: the best reading is the true one.
  const readings=[known.gpu===gpu&&known.ms,!none.test(gpu)&&measure?.(gl)].filter(v=>v>0)
  chipMs=readings.length?Math.min(...readings):0
  const first=guess({gpu,...device(),ms:chipMs})
  suits=known.gpu===gpu&&NAMES.includes(known.level)?known.level:first
  write({...known.gpu===gpu?known:{},gpu,ms:chipMs})
  const name=NAMES.includes(choice)?choice:suits
  choose(name)
  // Read by the shader and by the street map's river mask (surfaces.js).
  globalThis.galliLevel=Q.shader
  return name
}

// Phones start from small numbers of their own: a level takes little more away from those.
export const share=(key,small)=>small?Math.max(.9,Q[key]):Q[key]

// The level that suits this device: found by playing if it has been, otherwise by the test.
export const advice=()=>suits??Q.name
// How hard a level with the player's own parts works this chip; 1 just holds the pace. An
// estimate: the chip's time next to Low (scripts/quality-check.mjs), shared out over the parts.
const WORK={low:1,medium:2.2,high:6.5,ultra:14}
const SHARE={size:.4,surface:.22,shadows:.12,distance:.12,edges:.05,effects:.04,trees:.03,people:.01,traffic:.01}
export function strain(name){
  const cost=part=>WORK[NAMES.includes(mine[part])?mine[part]:name]
  let sum=0
  for(const [part,share] of Object.entries(SHARE)){
    let c=cost(part)
    if(part==='size'&&mine.picture)c=WORK.high*Math.min(8.4e6,innerWidth*innerHeight*devicePixelRatio**2)*mine.picture**2/1.85e6
    if(part==='edges'&&mine.edges)c=[1,0,1.6,0,6.5][+mine.edges]
    if(part==='effects'&&mine.effects)c=mine.effects==='on'?6.5:0
    sum+=c*share
  }
  // Where nothing was measured: the recommended level is taken to use four fifths.
  const unit=chipMs?chipMs/HIGH_MS/WORK.high:.8/WORK[advice()]
  // Playing showed what this device can do; the test must not contradict it.
  const known=.8/WORK[advice()]
  return sum*Math.min(known*1.24,Math.max(known*.62,unit))
}

const median=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:0
// What a level costs the graphics chip next to the one below it, from measurements on an
// Intel UHD 620. On the high side: better to stay than to return. High is full size by the
// time Ultra is considered, so less is added there.
const DEARER={medium:1.5,high:2.5,ultra:1.6}
// Holds the frame time. Small steps change the size of the inner picture; when that is not
// enough, or there is plenty left, the level moves by one, slowly and never back and forth.
//   `sharp()` is the size below which the picture is not shrunk for 60 a second, only for 30.
// Without it (Kathmandu) 60 are tried for at any size.
//   `set(level)` changes the level and answers when it is in force, `resize(scale)` the inner picture.
export function pilot({gpu='',set,resize,least=()=>Q.least,most=()=>Q.most,sharp=()=>0,store={read,write},start=Q.name,beat=()=>0,now=Date.now}){
  let level=NAMES.indexOf(start),scale=recipe(start).start,times=[],work=[],chipTimes=[],since=0,calm=0,ease=0,patience=2,tried=99,low=0,high=0,busy=false,stop=NAMES.length-1
  // A screen held to 30 pictures a second is no reason to show less.
  let quickest=Infinity
  // On Low with `sharp`, where even the smallest picture misses 60 a second, 30 are held instead, and what
  // that leaves of the chip goes into a sharper picture. `doubt` grows with every wrong return.
  let half=false,missed=0,easier=0,doubt=6
  const WEEK=7*864e5;let stopAt=0
  const known=store.read()
  if(known.gpu===gpu&&Number.isInteger(known.stop)&&now()-known.stopAt<WEEK){stop=Math.max(level,known.stop);stopAt=known.stopAt}
  // What the next larger inner picture costs next to this one.
  const grown=s=>(.25+.75*Math.min(1,s+.08)**2)/(.25+.75*s*s)
  const remember=()=>{suits=NAMES[level];store.write({...store.read(),gpu,level:NAMES[level],stop,stopAt});globalThis.dispatchEvent?.(new Event('galli-advice'))}
  const floor=()=>half||level?least():Math.min(most(),Math.max(least(),sharp()))
  // The chip's time at another size of the inner picture.
  const at=(ms,to)=>ms*(.25+.75*to*to)/(.25+.75*scale*scale)
  const wipe=()=>{times.length=work.length=chipTimes.length=0;since=0}
  function rescale(value){
    value=Math.min(most(),Math.max(floor(),Math.round(value*25)/25))
    if(Math.abs(value-scale)<.03)return false
    scale=value;resize(scale);return true
  }
  async function move(to){
    busy=true
    const up=to>level
    try{
      // The inner picture starts small enough for the level above, large for the one below.
      const from=recipe(NAMES[level]).start,next=recipe(NAMES[to]).start
      if(up)rescale(.8*next)
      await set(NAMES[to]);level=to
      if(!up)rescale(Math.min(1,scale/from+.12)*next)
      remember()
    }finally{busy=false;calm=8;low=high=0;wipe()}
  }
  return {
    get level(){return NAMES[level]},get scale(){return scale},get busy(){return busy},get half(){return half},
    get last(){return {frame:+median(times).toFixed(1),script:+median(work).toFixed(1),chip:+median(chipTimes).toFixed(1)}},
    // Taken over by hand, or the window changed.
    reset(name){level=NAMES.indexOf(name);scale=recipe(name).start;low=high=0;calm=4;half=false;missed=easier=0;wipe()},
    forget(){stop=NAMES.length-1;stopAt=0;remember()},
    chip(ms){chipTimes.push(ms)},
    // One picture: milliseconds since the last one and the script's share. `settled` is false
    // while the city is still arriving: then only the inner picture changes.
    frame(ms,script,settled=true){
      if(busy||!(ms>0)||ms>1500)return
      times.push(ms);work.push(script);since+=ms
      if(times.length<14||since<700)return
      const sorted=times.slice().sort((a,b)=>a-b),n=sorted.length,mid=sorted[n>>1]
      quickest=Math.min(quickest,sorted[Math.floor(n*.12)])
      const late=sorted[Math.floor(n*.8)],own=median(work),timed=chipTimes.length>=2
      const slow=beat()>28&&quickest>28,goal=slow||half?1000/30:1000/60,g=timed?median(chipTimes):null
      wipe()
      // 1. The inner picture. About a quarter of the work does not depend on its size.
      // An idle chip clocks itself down and reads slow: on time is on time, whatever it says.
      const over=late>goal*1.42&&(timed?g>goal*.8:own<mid*.55)
      const under=late<goal*1.18||timed&&g<goal*.5
      if(over){
        const want=timed?Math.sqrt(Math.max(.05,(goal*.74/g-.25)/.75)):.9
        // Enlarged only just now, and wrong: wait twice as long before the next attempt.
        if(tried<6)patience=Math.min(64,patience*2)
        ease=0;tried=99
        rescale(scale*Math.max(.72,Math.min(.95,want)))
      }else if(under&&scale<most()&&!(timed&&(half||scale>=Q.start)&&g*grown(scale)>goal*(half?.64:.8))){
        if(++ease>=patience){ease=tried=0;rescale(scale+.08)}
      }
      tried++
      if(calm>0){calm--;return}
      if(!settled)return
      // Low has nothing below it: choose between 60 small pictures and 30 sharper ones.
      if(level===0&&!slow&&sharp()){
        if(!half){
          missed=mid>goal*1.42&&scale<=floor()+.03?missed+1:0
          if(missed>=4){
            half=true;missed=easier=0;ease=0;tried=99;patience=2
            if(timed)rescale(Math.sqrt(Math.max(.05,(.6*2*goal/at(g,1)-.25)/.75)))
            return
          }
        }else{
          easier=timed&&at(g,Math.max(least(),sharp()))<1000/60*.7&&own<1000/60*.7?easier+1:0
          if(easier>=doubt){half=false;easier=missed=0;doubt=Math.min(96,doubt*2);ease=0;tried=99;patience=2;rescale(floor());return}
        }
      }
      // 2. The level. Down after three slow windows in a row, up after ten easy ones.
      const smallest=scale<=floor()+.03||!over
      // Neither the chip nor the script is busy: the pictures wait for something else.
      const ours=!timed||g+own>goal*.9
      low=mid>goal*1.62&&smallest&&ours||own>goal*1.44?low+1:Math.max(0,low-1)
      if(low>=3&&level>0){stop=level-1;stopAt=now();move(level-1);return}
      if(!half&&level<stop&&scale>most()-.03){
        const next=DEARER[NAMES[level+1]]
        const easy=late<goal*1.12&&own*1.5<goal*.8&&(!timed||g*next<goal)
        high=easy?high+1:0
        if(high>=10)move(level+1)
      }
    }
  }
}
// Times the graphics chip now and then without ever waiting for it.
export function stopwatch(gl,done){
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');if(!ext)return null
  let query=null,open=false,count=0
  return {
    begin(){
      if(query){
        if(gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
          const ms=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
          if(!gl.getParameter(ext.GPU_DISJOINT_EXT)&&ms>.05)done(ms)
          gl.deleteQuery(query);query=null
        }
        return
      }
      if(++count%4)return
      query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query);open=true
    },
    end(){if(open){gl.endQuery(ext.TIME_ELAPSED_EXT);open=false}}
  }
}
