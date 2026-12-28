import {instruments} from './music.js'
// A small sample bank, synthesised in the load worker. All times are in seconds.
export const rate=24000
const tau=2*Math.PI
export const rnd=(a,b)=>a+Math.random()*(b-a)
const sin=x=>Math.sin(tau*x)
export const clamp=x=>Math.max(0,Math.min(1,x))
// Returns every sound as raw samples, so a worker can prepare them off the main thread.
export function bank(){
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
  make('air',2,noise)
  // A resonant noise burst, with independent grain and body.
  function dust(d,s,l,f,q,a,decay){
    let x=0,y=0
    const w=2*Math.sin(Math.PI*f/rate)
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
  for(const [key,f,a] of [['tap',520,.35],['stamp',116,1],['mount',190,.65],['dismount',132,.6],['kick',80,.9],['shutter',220,.5]]){
    const d=empty(key,.86)
    knock(d,0,f,a)
    if(key==='tap')continue
    dust(d,.01,.32,1300,.7,.38,12)
    if(key==='mount'||key==='dismount')knock(d,.14,f*1.6,.5)
    if(key==='kick'||key==='shutter')for(let j=1;j<9;j++)knock(d,.112*j-.005*j*j,f+j*6,.48)
  }
  const skid=empty('skid',.64)
  dust(skid,0,.62,1650,.5,.58,3)
  add(skid,0,.58,t=>.26*sin(890*t-205*t*t+.7*sin(29*t))*Math.exp(-4*t),.045)
  for(const [key,f,len] of [['bell',1250,1.5],['metal',810,.43],['temple',284,4],['chime',760,2.6]]){
    const d=empty(key,len)
    for(const s of key==='bell'?[0,.13]:[0]){
      dust(d,s,.06,3100,.55,.24,64)
      ;[1,1.004,1.51,2.39,3.17,4.63,5.41].forEach((r,i)=>{
        add(d,s,len-s,t=>.42*sin(f*r*t)*Math.exp(-(4+i)*t/len)/(1+.24*i))
      })
    }
  }
  for(const [key,notes] of [['horn',[343,430]],['scoot',[470,592]],['traffic',[312,389]],['tune',[392,494,587,494]]]){
    const d=empty(key,1)
    notes.forEach((f,i)=>{
      const melodic=key==='tune',l=melodic?.21:key==='traffic'?.58:.32
      add(d,i*(melodic?.16:.019),l,t=>{
        const p=t*f-.34*(1-Math.exp(-110*t))+.024*sin(14*t)
        return Math.min(1,(l-t)*18)*(.31*sin(p)+.19*sin(2*p)+.09*sin(3*p+.12*sin(p)))
      },.018)
    })
  }
  // Voiced harmonics concentrated around two vowel formants.
  function vowel(d,s,l,f,a,F,G,bend){
    for(let h=1;h<18;h++){
      const k=a*(.32/h+Math.exp(-(((h*f-F)/160)**2))+.46*Math.exp(-(((h*f-G)/230)**2)))
      if(k<.009)continue
      add(d,s,l,t=>k*sin(.5*t/l)*sin(h*(f*t+bend*t*(1-t/l)+.026*sin(5*t))),.03)
    }
  }
  for(const key of ['left','right']){
    const d=empty(key,4)
    for(let i=0;i<96;i++)vowel(d,rnd(0,4),rnd(.13,.45),rnd(97,262),.046,rnd(350,800),rnd(980,2100),rnd(-27,34))
    dust(d,0,4,760,.8,.18,0)
  }
  const call=empty('call',1.46)
  vowel(call,0,.64,210,.26,630,1220,48)
  vowel(call,.52,.83,184,.22,440,1650,23)
  // Single warning, higher double yap and a lower, rougher answering bark.
  for(const [i,f,l] of [[0,164,.26],[1,211,.19],[2,124,.32]]){
    const d=empty('bark'+i,.62)
    for(const s of i===1?[0,.25]:[0]){
      vowel(d,s,l,f,.24,610,1180,76)
      dust(d,s,l,780,.39,.64,12)
      add(d,s,l,t=>.22*sin(t/(2*l))*sin(f*t+5*sin(2*t)+.12*sin(46*t)))
    }
  }
  const moo=empty('moo',1.96)
  // Phase-continuous nasal harmonics, opening then falling back into a hum.
  let phase=0
  add(moo,0,1.9,t=>{
    const open=sin(t/3.8)
    phase+=(91+32*open-10*t+2*sin(4.5*t))/rate
    return open*(.33*sin(phase)+.21*sin(2*phase)+.19*sin(3*phase)+
      open*(.16*sin(5*phase)+.095*sin(8*phase)+.06*sin(9*phase)))
  },.09)
  dust(moo,.1,1.7,310,.6,.12,1)
  const screech=empty('screech',.95)
  for(const s of [0,.39,.61]){
    const l=s?.2:.35
    add(screech,s,l,t=>{
      const p=710*t+21*sin(.55*t/l)+.15*sin(44*t)
      return sin(.5*t/l)*(.29*sin(p)+.19*sin(2*p)+.12*sin(3*p))
    })
    dust(screech,s,l,2190,.48,.27,6)
  }
  const flutter=empty('flutter',1.38)
  for(let bird=0;bird<5;bird++){
    const start=rnd(0,.22),period=rnd(.105,.14)
    for(let i=0;i<8;i++){
      const s=start+i*period,a=.52*(1-i/10)
      dust(flutter,s,.081,410,.65,a,31)
      dust(flutter,s+.019,.052,rnd(1730,3450),.83,a*.64,60)
      dust(flutter,s+.067,.044,1020,.7,a*.47,53)
    }
  }
  const dog=empty('dog',.86),crow=empty('crow',1.2),coo=empty('coo',1.5)
  for(const s of [0,.36]){
    vowel(dog,s,.24,145,.22,580,1040,61)
    dust(dog,s,.22,530,.32,.55,11)
    add(crow,s*1.6,.49,t=>.4*sin(420*t-134*t*t+.38*sin(81*t))*(1+.34*sin(46*t))*sin(t),.04)
    dust(crow,s*1.6,.45,1360,.4,.23,3)
    add(coo,s*1.9,.61,t=>.5*sin(.82*t)*sin(340*t+7*sin(1.57*t)+.11*sin(24*t)),.05)
  }
  const insects=empty('insects',7.9)
  for(let i=0;i<26;i++){
    const f=rnd(3680,4450),pulse=rnd(18,32),l=rnd(.21,.63)
    add(insects,rnd(0,7.9),l,t=>.123*sin(f*t+.09*sin(9*t))*Math.max(0,sin(pulse*t))*sin(.5*t/l))
  }
  const wheel=empty('ratchet',.2)
  for(let i=0;i<6;i++){
    dust(wheel,i/30,.02,3400,.36,.52,210)
    knock(wheel,i/30,740,.09)
  }
  // A fixed number of complete combustion cycles per loop. Cylinder imbalance
  // repeats at camshaft speed. Valve transients sit on a separate fader.
  for(const [key,f,cyl,body,rattle] of [
    ['moto',40,1,.24,.65],['scooter',40,1,.13,.29],['taxi',60,3,.43,.73],
    ['petrol',80,4,.42,.29],['jeep',64,4,.51,.55],['micro',64,4,.57,.84],
    ['truck',72,6,.68,1],['plane',80,4,.54,.46]
  ]){
    const length=12*cyl/f
    for(const parts of [false,true]){
      const d=make(key+(parts?'Mech':''),length,t=>{
        const p=f*t+.013*sin(t/length*3),u=p%1
        const wobble=1+.12*sin(p/cyl)+.05*sin(t/length*5)
        if(parts)return wobble*(.21*sin(5*p)+.12*sin(8*p)+rattle*Math.exp(-9*u)*(.53*sin(17*u)+.29*sin(29*u)))
        return wobble*(body*sin(p)+.39*sin(2*p)+.26*sin(3*p)+.16*sin(5*p)+
          .53*Math.exp(-7*u)*(sin(7*u)+.62*sin(13*u)))
      })
      for(let i=0;i<12*cyl;i++)dust(d,(i+.05)/f,.013,parts?2050:420,.6,parts?rattle:.41,190)
    }
    const bodyTrack=clips[key],valves=clips[key+'Mech']
    clips[key+'Pass']=bodyTrack.map((x,i)=>x+.47*valves[i])
  }
  make('electric',1,t=>.28*sin(395*t+.13*sin(50*t))+.14*sin(790*t)+.07*sin(1590*t))
  make('turbo',1,t=>.32*sin(1380*t+.24*sin(7*t))+.07*sin(2763*t))
  const blades=empty('heli',1.5)
  for(let i=0;i<30;i++){
    const a=rnd(.75,1)*(i%3?1:1.22)
    add(blades,i/20,.09,t=>a*Math.exp(-31*t)*(sin(60*t)+.61*sin(97*t)+.4*sin(183*t)))
    dust(blades,i/20,.08,490,.55,a,48)
  }
  make('prop',1,t=>.54*sin(78*t)+.26*sin(156*t)+.13*sin(312*t+.47*sin(39*t)))
  make('turbine',2,t=>.19*sin(720*t+.11*sin(6*t))+.09*sin(1451*t)+.054*sin(2840*t)+.26*noise())
  // Overlapping, staggered bursts keep the noise floor continuous at wrap.
  function wash(key,len,f,q,a){
    const d=empty(key,len)
    for(let i=0;i<20;i++)dust(d,len*i/20,len*.23,f*rnd(.89,1.11),q,a,5/len)
    return d
  }
  const jet=wash('jet',3,148,.48,.82)
  for(let i=0;i<9;i++)dust(jet,i/3,1,780,.76,.25,2)
  add(jet,0,3,t=>.11*sin(390*t+.6*sin(3*t)))
  const water=wash('river',5,650,.93,.28),tin=wash('tin',6,2700,.91,.12)
  for(let i=0;i<310;i++){
    const f=rnd(340,1400)
    add(water,rnd(0,5),.09,t=>.081*sin(f*t*(1+2.2*t))*Math.exp(-49*t))
    const s=rnd(0,6)
    dust(tin,s,.034,3400,.68,.29,92)
    add(tin,s,.12,t=>.094*sin(f*1.7*t)*Math.exp(-42*t),.001)
  }
  const drone=empty('drone',9)
  for(const f of [73.42,110.16,146.36]){
    add(drone,0,9,t=>.16*sin(t/18)*(.78+.22*sin(t/3))*(sin(f*t)+.51*sin(2*f*t)+.26*sin(4*f*t+.12*sin(3*t))),.6)
    vowel(drone,rnd(0,8),5,f,.052,410,890,2)
  }
  const wheelBell=empty('wheel',1.85),monkey=empty('monkey',1.24),myna=empty('myna',1.66)
  for(let i=0;i<5;i++){
    knock(wheelBell,.28*i,462,.18)
    add(wheelBell,.28*i,.68,t=>.15*sin(1683*t)*Math.exp(-8*t))
    vowel(monkey,.18*i,.16,380+i*32,.22,820,1750,140)
    const f=rnd(1010,1740)
    add(myna,i*.29,.215,t=>.32*sin(t/.43)*sin(f*t+19*sin(3*t)+.18*sin(35*t)))
  }
  const cooker=empty('cooker',2.4),school=empty('school',3.5)
  dust(cooker,0,2.3,3100,.7,.3,.64)
  add(cooker,.04,1.83,t=>.21*sin(t/3.66)*sin(1690*t-59*(1-Math.exp(-6*t))+.18*sin(21*t)),.16)
  for(let i=0;i<32;i++)vowel(school,rnd(.1,2.6),rnd(.2,.8),rnd(290,465),.08,720,1740,93)
  for(const key of ['thunder','distant']){
    const d=empty(key,6)
    if(key==='thunder')dust(d,0,.57,1280,.6,.55,10)
    for(let i=0;i<15;i++)dust(d,i*i*.017,2.1,rnd(49,key==='thunder'?245:112),.34,1.55/(1+i*.17),2)
  }
  for(const [key,f] of [['doorOpen',212],['doorClose',81],['heliDoor',117],['camera',510],['passengerIn',105],['passengerOut',183]]){
    const d=empty(key,.79),s=key==='camera'?.072:key==='heliDoor'?.57:.19
    knock(d,0,f*2,.47);knock(d,s,f,.91)
    dust(d,.01,s,950,.85,.29,2)
    if(key==='doorClose')dust(d,s,.43,150,.43,1.34,9)
  }
  for(const key of ['startCar','startTruck']){
    const d=empty(key,1.65),truck=key==='startTruck'
    for(let i=0;i<12;i++)knock(d,(truck?.142:.106)*i-.003*i*i,73+4*i,.71)
    add(d,0,1,t=>.16*sin(287*t+74*t*t+.36*sin(9*t)),.06)
    dust(d,truck?1:.72,.6,176,.46,1.13,4)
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
  // Three nonverbal calls, answered by a hand on the metal door skin.
  for(let i=0;i<3;i++){
    const d=empty('board'+i,1.34)
    for(let j=0;j<=i;j++)vowel(d,.19*j,.21,212+23*i-18*j,.19,680,1370,53)
    const s=.31+.19*i
    knock(d,s,133,.75);knock(d,s+.088,236,.46)
    dust(d,s,.36,530,.29,.57,13)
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
  for(const [key,f] of [['conch',263],['longHorn',69]]){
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
  instruments(empty,add,dust)
  title(empty,add,dust)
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
    if(b===0||b===3||b===5){
      const f=b===0?101:220
      add(menu,s,.39,t=>.28*Math.exp(-12*t)*(sin(f*t+.37*(1-Math.exp(-80*t)))+.31*sin(1.62*f*t)))
      dust(menu,s,.08,1950,.8,.19,55)
    }
    if(b===2)pluck(menu,s,[0,3,1,0][Math.floor(i/6)%4],.29)
    if(!Number.isInteger(+line[i]))continue
    let j=i+1
    while(line[j]==='-')j++
    const l=(j-i)*.25,f=hz(+line[i]+2),bow=i<48
    add(menu,s,l,t=>{
      const p=f*t+.58*Math.exp(-24*t)+.079*sin(5.1*t)
      return .29*Math.min(1,(l-t)*9)*(sin(p)+(bow?.48:.14)*sin(2*p)+
        (bow?.31:.06)*sin(3*p)+(bow?.16:0)*sin(5*p))
    },.064)
    dust(menu,s,l,bow?1300:2600,.66,.073,3)
  }
}
