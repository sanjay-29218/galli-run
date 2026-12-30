import {festivalSounds} from './events/drums.js'
// A small sample bank, synthesised in the load worker. All times are in seconds.
import {contacts} from './contact-sound.js'
import {buildPipes} from './engine-bank.js'
export const rate=16000
const tau=2*Math.PI
export const rnd=(a,b)=>a+Math.random()*(b-a)
const sin=x=>Math.sin(tau*x)
export const clamp=x=>Math.max(0,Math.min(1,x))
// Returns every sound as raw samples, so a worker can prepare them off the main thread.
function generators(){
  const clips={}
  function make(name,len,fn){
    const data=clips[name]=new Float32Array(Math.round(len*rate))
    for(let i=0;i<data.length;i++)data[i]=fn(i/rate)
    return data
  }
  // Mix into a circular buffer so the last note can ring across the loop point.
  function add(dst,start,len,fn,attack=.004){
    const offset=Math.round(start*rate)
    for(let i=0;i<len*rate;i++){
      const t=i/rate
      dst[(offset+i)%dst.length]+=fn(t)*Math.min(1,t/attack,(len-t)*80)
    }
  }
  const empty=(key,len)=>make(key,len,()=>0)
  const noise=()=>rnd(-1,1)
  // A resonant noise burst, with independent grain and body.
  function dust(d,s,l,f,q,a,decay){
    let x=0,y=0
    const w=2*Math.sin(Math.PI*Math.min(f,3250)/rate)
    add(d,s,l,t=>{
      x+=w*y
      y+=w*(noise()-x-q*y)
      return a*y*Math.exp(-decay*t)
    },.002)
  }
  function knock(d,s,f,a){
    add(d,s,.22,t=>a*Math.exp(-24*t)*(sin(f*t+1.1*(1-Math.exp(-50*t)))+.32*sin(f*2.23*t)))
    dust(d,s,.14,830,.6,a,32)
  }
  return {clips,make,add,noise,empty,dust,knock}
}
export function bank(full=true){
  const {clips,make,add,noise,empty,dust,knock}=generators()
  make('air',2,noise)
  for(const [key,f,a] of [['tap',520,.35],['stamp',116,1],['mount',190,.65],['dismount',132,.6],['kick',80,.9]]){
    const d=empty(key,.86)
    knock(d,0,f,a)
    if(key==='tap')continue
    dust(d,.01,.32,1300,.7,.38,12)
    if(key==='mount'||key==='dismount')knock(d,.14,f*1.6,.5)
    if(key==='kick')for(let j=1;j<9;j++)knock(d,.112*j-.005*j*j,f+j*6,.48)
  }
  // Voiced harmonics concentrated around two vowel formants.
  function vowel(d,s,l,f,a,F,G,bend){
    const partials=new Float64Array(18)
    let last=0
    for(let h=1;h<18;h++){
      const k=a*(.32/h+Math.exp(-(((h*f-F)/160)**2))+.46*Math.exp(-(((h*f-G)/230)**2)))
      if(k>=.009){partials[h]=k;last=h}
    }
    // Each harmonic shares the same bend and envelope. Use the sine
    // recurrence so the worker only computes the phase once per sample.
    add(d,s,l,t=>{
      const phase=tau*(f*t+bend*t*(1-t/l)+.026*sin(5*t)),twice=2*Math.cos(phase)
      let prev=0,now=Math.sin(phase),sum=0
      for(let h=1;h<=last;h++){
        sum+=partials[h]*now
        const next=twice*now-prev
        prev=now;now=next
      }
      return sin(.5*t/l)*sum
    },.03)
  }
  // Stand-ins until the recordings arrive: an engine at forty strokes a second, a street heard
  // through a wall, a horn and struck metal.
  const engine=empty('engine',1.2),murmur=empty('murmur',4.3)
  for(let i=0;i<48;i++){
    const s=i/40+rnd(0,.0012),a=i%2?.8:1
    add(engine,s,.09,t=>a*.5*Math.exp(-52*t)*(sin(86*t)+.5*sin(173*t+.2)),.001)
    dust(engine,s,.04,900,.7,.45*a,70)
  }
  for(let i=0;i<70;i++)dust(murmur,rnd(0,4.3),rnd(.3,1.2),rnd(140,900),.9,.12,1.6)
  add(empty('hoot',.6),0,.55,t=>.2*(sin(405*t)+sin(508*t)+.5*sin(812*t)+.4*sin(1015*t)+.25*sin(1520*t)),.02)
  add(empty('strike',2.6),0,2.5,t=>.3*(Math.exp(-2.2*t)*sin(620*t)+.6*Math.exp(-3.5*t)*sin(1301*t)+.4*Math.exp(-6*t)*sin(2110*t)),.002)
  make('turbine',2,t=>.19*sin(720*t+.11*sin(6*t))+.09*sin(1451*t)+.054*sin(2840*t)+.26*noise())
  for(const [key,f] of [['doorOpen',212],['doorClose',81],['heliDoor',117],['camera',510],['passengerIn',105],['passengerOut',183]]){
    const d=empty(key,.79),s=key==='camera'?.072:key==='heliDoor'?.57:.19
    knock(d,0,f*2,.47);knock(d,s,f,.91)
    dust(d,.01,s,950,.85,.29,2)
    if(key==='doorClose')dust(d,s,.43,150,.43,1.34,9)
  }
  for(const [key,f] of [['jump',710],['gravel',1620]]){
    const d=empty(key,1.42)
    dust(d,0,key==='jump'?.33:1.33,f,.65,.68,key==='gravel'?2:6)
    if(key==='jump')continue
    for(let i=0;i<32;i++){
      dust(d,rnd(.01,.77),.07,rnd(1740,4120),.56,.22,44)
    }
  }
  for(const [key,notes] of [['cash',[1190,1570,2020]],['missionStart',[330,494,660]],['missionFail',[392,330,247]],['mapOpen',[370,495]],['mapClose',[495,370]],['beep',[470,570]]]){
    const d=empty(key,1)
    notes.forEach((f,i)=>add(d,key==='beep'?0:i*.098,key==='beep'?.145:.48,t=>
      .37*(sin(f*t)+.32*sin(2*f*t))*Math.exp(-(key==='beep'?2:9)*t)))
  }
  // Pea whistle. The two short blasts release the waiting lane.
  for(const [key,pattern] of [['stopWhistle',[[0,.48]]],['goWhistle',[[0,.16],[.24,.17]]]]){
    const d=empty(key,.88)
    for(const [s,l] of pattern){
      add(d,s,l,t=>.32*Math.min(1,(l-t)*26)*(.83+.17*sin(49*t))*sin(2080*t+.29*sin(31*t)+2*Math.exp(-87*t)),.018)
      dust(d,s,l,2300,.52,.12,3)
    }
  }
  const fire=empty('crackers',2.2)
  for(const s of [0,.12,.18,.51,.86,1.04,1.1,1.44]){
    dust(fire,s,.19,720,.66,.73,33)
    dust(fire,s+.055,.61,139,.47,1.2,8)
  }
  const lamp=empty('lamp',3.7),spout=empty('spout',4.8)
  for(let i=0;i<90;i++){
    dust(lamp,rnd(0,3.7),.17,rnd(640,1720),.87,.16,24)
    const f=rnd(620,1790),s=rnd(0,4.8)
    dust(spout,s,.26,1890,.85,.17,8)
    add(spout,s,.089,t=>.108*sin(f*t*(1+3*t))*Math.exp(-49*t))
  }
  // Two groups in a courtyard, alternating an original wordless refrain.
  const beat=.272,group=empty('deusi',64*beat)
  for(let i=0;i<64;i++){
    const b=i%8,s=i*beat,answer=i%16>=8
    if(b!==1&&b!==5){
      const f=b%4?219:107
      add(group,s,.34,t=>(b%4?.21:.46)*Math.exp(-14*t)*(sin(f*t+.45*(1-Math.exp(-64*t)))+.31*sin(f*1.58*t)))
      dust(group,s,.1,1750,.73,.21,48)
    }
    const n=['035.7.5.','53.20...','3.578.7.','5.320...','7.50.35.','875.3...','3.52.30.','2.0.....'][i>>3][b]
    if(n==='.')continue
    const f=146.83*2**(+n/12)
    for(let j=0;j<(answer?4:2);j++)vowel(group,s+rnd(0,.042),b>=4?.41:.255,f*(j%2?2:1)*rnd(.986,1.014),.055,answer?670:490,1260,rnd(-9,15))
  }
  for(const [key,f] of [['longHorn',69]]){
    const d=empty(key,4.65)
    add(d,0,4.6,t=>{
      const p=f*t+2.1*Math.exp(-5*t)+.11*sin(3.4*t)
      return sin(t/9.2)*(.34*sin(p)+.21*sin(2*p)+.13*sin(3*p)+.08*sin(5*p)+.05*sin(7*p))
    },.41)
    dust(d,.15,3.9,f*3,.51,.14,.6)
  }
  const drum=empty('damaru',2.74)
  for(let i=0;i<19;i++){
    const s=i*.132+.014*sin(i*.25)
    knock(drum,s,i%2?267:195,.36)
    dust(drum,s,.1,1460,.5,.24,27)
  }
  const cheer=empty('cheer',3.2)
  for(let i=0;i<68;i++)vowel(cheer,rnd(0,1.6),rnd(.52,1.54),rnd(143,357),.03,625,1290,38)
  festivalSounds({empty,add,dust})
  title(empty,add,dust)
  if(full)Object.assign(clips,driveAndFight())
  return clips
}

function title(empty,add,dust){
  const hz=n=>146.83*2**(Math.floor(n/5)+[0,2,4,7,9][n%5]/12)
  function pluck(d,s,n,a){
    const f=hz(n)
    add(d,s,.67,t=>a*Math.exp(-6*t)*(sin(f*t+.105*sin(2*f*t))+.36*sin(2.003*f*t)+.16*sin(3.01*f*t)))
    dust(d,s,.05,2500,.8,a,65)
  }
  for(const [key,notes] of [['pickup',[5,8]],['done',[3,5,6,8,9,10]]]){
    const d=empty(key,1.4)
    notes.forEach((n,i)=>pluck(d,i*.109,n,.56))
  }
  // A slower bowed call and flute response over alternating madal heads.
  const menu=empty('menu',24)
  const line='3--5-6 8---76 5--4-3 1----- 3-45-6 9--8-6 5-43-1 3---.. 6--8-9 8-65-4 3--1-3 5---.. 8--6-5 4-31-3 1--4-3 0-----'.replaceAll(' ','')
  for(let i=0;i<96;i++){
    const s=i/4,b=i%6
    if(b===0||b===3&&i%12!==9||b===5&&i%24===23){
      const f=b===0?101:220
      add(menu,s,.39,t=>.28*Math.exp(-12*t)*(sin(f*t+.37*(1-Math.exp(-80*t)))+.31*sin(1.62*f*t)))
      dust(menu,s,.08,1950,.8,.19,55)
    }
    if(b===2&&i%18!==8)pluck(menu,s,[0,3,1,0][Math.floor(i/6)%4],.29)
    if(!Number.isInteger(+line[i]))continue
    let j=i+1
    while(line[j]==='-')j++
    const l=(j-i)*.25,f=hz(+line[i]+2),bow=i<48
    add(menu,s,l,t=>{
      const p=f*t+.64*Math.exp(-21*t)+.087*sin((5+.23*sin(s))*t)*Math.min(1,t*4)+.014*sin(12*t)
      return .29*Math.min(1,(l-t)*9)*(sin(p)+(bow?.48:.14)*sin(2*p)+
        (bow?.31:.06)*sin(3*p)+(bow?.16:0)*sin(5*p))
    },.064)
    dust(menu,s,l,bow?1300:2600,.66,.073,3)
  }
}

// The normal worker builds these only when Play starts the audio device.
// A single call to bank() still prepares everything for offline rendering.
export function driveAndFight(){
  const {clips,make,add,noise,empty,dust,knock}=generators()
  const spool=empty('spool',1.8),wheel=empty('freewheel',1.3)
  for(let j=0;j<32;j++)dust(spool,j*.056,.23,rnd(850,1250),.23,.22,6)
  make('mesh',1,t=>.26*sin(780*t+.17*sin(4*t))+.14*sin(1560*t+.32*sin(3*t))+.16*noise())
  for(let j=0;j<72;j++)dust(wheel,j*1.3/72,.014,rnd(1900,2700),.45,rnd(.32,.6),176)
  const ratchet=empty('ratchet',.33),spring=empty('spring',.39),stop=empty('stop',.47)
  for(let i=0;i<5;i++)dust(ratchet,.027*i,.054,1450-i*94,.46,.6,76)
  knock(ratchet,.14,206,.39)
  for(const t of [0,.102]){
    dust(spring,t,.25,113,.45,1.1,21)
    dust(spring,t,.145,612,.75,.29,34)
  }
  for(let i=0;i<5;i++){
    const t=.023*i+.012*i*i
    dust(stop,t,.142,135-i*14,.39,1.24-.18*i,29)
    dust(stop,t,.067,514-i*23,.65,.52-.08*i,37)
  }
  const coil=empty('coil',1.7)
  for(let i=0;i<48;i++){
    dust(coil,i*1.7/48,.21,rnd(260,385),.19,.22,8)
    dust(coil,i*1.7/48,.17,rnd(470,590),.22,.12,11)
  }
  add(coil,0,1.7,t=>.082*sin(314*t+.44*sin(3.2*t))+.051*sin(628*t+.28*sin(6.3*t)))
  contacts(empty,rate,rnd)
  buildPipes(clips,rnd)
  return clips
}
