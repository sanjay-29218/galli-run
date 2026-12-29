// Original phrases. Each digit is a pentatonic degree, "-" holds, "." rests.
// The worker builds the instruments. Only short, time-stamped events reach Web Audio.
export const stations=['Off','Himal FM','Radio Ratna','Night 98']
export function instruments(empty,add,dust){
  const sin=x=>Math.sin(2*Math.PI*x)
  for(const [name,hz,decay,attack,partials] of [
    ['flute',440,.17,.052,[.44,.088,.039]],['bow',440,.24,.062,[.36,.16,.09,.064,.046]],
    ['lute',440,4.9,.006,[.4,.19,.1,.065]],['guitar',220,3.3,.005,[.36,.13,.11,.04,.03]],
    ['reed',220,.19,.08,[.33,.14,.056,.06]],['bass',110,1.85,.012,[.48,.16,.054]],
    ['keys',220,1.5,.021,[.39,.073,.026,.019]]
  ]){
    const d=empty('fm'+name,2.3),wind=name==='flute'||name==='bow'
    add(d,0,2.3,t=>{
      // Let the pitch settle before vibrato develops, with a slower bow attack.
      const vibrato=(name==='bow'?.086:.048)*sin(5.15*t+.13*sin(.84*t))*Math.min(1,3*t)
      const p=hz*t+(wind?.56*Math.exp(-26*t)+vibrato:.015*sin(2.7*t))
      let v=0
      for(let i=0;i<partials.length;i++)v+=partials[i]*sin((i+1)*p+i*i*.011*t)
      return v*Math.exp(-decay*t)*(wind?.91+.09*sin(1.23*t):1)
    },attack)
    if(wind)dust(d,0,2.3,name==='bow'?1320:2820,.73,.022,.74)
    if(wind||name==='guitar'||name==='lute')dust(d,0,.28,wind?1760:2600,.68,wind?.065:.13,wind?7:41)
  }
  for(const [name,f] of [['dum',105],['tak',224],['rim',340],['soft',77]]){
    const d=empty('fm'+name,.49)
    add(d,0,.49,t=>.52*Math.exp(-(f>200?20:11)*t)*(sin(f*t+.54*(1-Math.exp(-60*t)))+.24*sin(f*1.54*t)))
    dust(d,0,.12,1670,.76,name==='soft'?.035:.32,40)
  }

}

const phrases=[
  ['3-5.67-5 8--76-.. 5.43-2.3 5---..3.','5-8.97-6 7-5.43.. 2-34.2-1 0----...'],
  ['3.5-76 8--.65 4-3.23 5---..','8-97.5 6-5.34 2.43-1 0---..'],
  ['5.3-45.7 6--5.3.. 4.6-87.6 5---..3.','8-7.5-68 9--.76-5 4-2.34-1 0----...'],
  ['5---.3-4 7--.6-.. 3-.2--.1 0----...','3-.5---7 8---.6-. 5--.3-1. 0----...'],
  ['6.5-3.45 7--8.65. 4--31.2. 3---....','8.6-5-34 5-43.1.. 2.4-53.1 0---....'],
  ['5-3.45 7-8.65 43.1-2 3---..','8.6-54 5-31.. 2.45-1 0---..'],
  ['7--.86-5 4-3.5-67 8.7-6.45 3---..5.','3.5-76.8 6--5.43. 2-4.31.. 0----...'],
  ['3--.5-67 6---.5.. 4-2.3--1 3----...','7---.56. 4--.3-1. 2---.1.. 0----...']
].map(pair=>pair.map(line=>line.split(' ')))
const hz=m=>440*2**((m-69)/12)
const base={bass:110,keys:220,guitar:220,reed:220,lute:440,bow:440,flute:440}

export function receiver(ctx,clips,bus){
  const fader=ctx.createGain(),active=new Set()
  fader.connect(bus)
  let channel=0,time=0,step=0,seed=1,until=0,quiet=false,variation=0
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function note(key,midi,at,duration,volume){
    const src=ctx.createBufferSource(),g=ctx.createGain()
    src.buffer=clips['fm'+key]
    const speed=base[key]?hz(midi)/base[key]:.97+.06*roll()
    src.playbackRate.value=speed
    const end=at+Math.min(duration,src.buffer.duration/speed)
    g.gain.value=volume*(.89+.19*roll())
    g.gain.setValueAtTime(g.gain.value,Math.max(at,end-.075))
    g.gain.linearRampToValueAtTime(0,end)
    src.connect(g).connect(fader)
    const voice={src,g}
    active.add(voice)
    src.onended=()=>{active.delete(voice);src.disconnect();g.disconnect()}
    src.start(at);src.stop(end)
  }
  function tick(){
    const folk=channel===1,pop=channel===2,slow=channel===3
    // Alternate eight bars of common time with eight of compound duple.
    const section=folk?step%112:step%64,six=folk&&section>=64
    const n=six?6:8,index=six?section-64:section,b=index%n,bar=Math.floor(index/n)
    const beat=six?.205:30/(folk?105:pop?111:76)
    if(index%(4*n)===0)variation=Math.floor(roll()*6)
    const answer=Math.floor(bar/4)%2,part=bar%4,root=folk?62:pop?60:57
    const degree=k=>root+12*Math.floor(k/5)+[0,2,4,7,9][k%5]
    const at=time+.011*roll()+(slow&&b%2?.042:0)
    const chord=[[0,4,7],[-3,0,4],[-7,-3,0],[-5,-1,2]][part===3&&answer?0:part]
    const hit=(key,a)=>note(key,0,at,.44,a)
    if(!b||b===(six?3:4)){
      hit(slow?'soft':b?'tak':'dum',b?.43:.63)
      if(!b||variation!==5||part!==3){
        const interval=b?[7,12,7,0,7,12][variation]:0
        note('bass',root+chord[0]-24+interval,at,beat*(slow?3.7:b?1.9:2.9),folk?.32:slow?.41:.47)
      }
    }else if(!slow&&((six?b===2||b===5:b===3||b===6)||roll()<.14))hit(roll()<.5?'rim':'tak',.15+.19*roll())
    if(slow&&(b===2||b===6))hit('rim',.14)
    if(pop||slow){
      if(!b||b===5&&slow)chord.forEach((k,j)=>note(slow?'keys':'reed',root+k,at+.014*j,beat*(slow?4:6),slow?.4:.21))
      if(pop&&(b===2||b===5||b===7&&variation>2))chord.forEach((k,j)=>note('guitar',root+k,at+.019*j,.61,.29))
    }else if(b===1||b===n-2)note('lute',root+chord[b===1?1:2]+12,at,.58,.38)
    const bridge=Math.floor(step/(folk?112:64))%2
    const pair=phrases[(six?1:folk?0:pop?2:3)+4*bridge]
    const line=pair[answer][part]
    if(line[b]>='0'&&line[b]<='9'){
      let end=b+1
      while(line[end]==='-')end++
      // Change pickup notes, octave, soloist and gaps without breaking cadences.
      let k=+line[b]
      if(part<3&&b&&variation>=3)k=Math.max(0,k+(variation===4?-1:1))
      const lead=slow?(answer?'keys':'guitar'):folk?(answer?'bow':'flute'):(answer?'flute':'lute')
      if(!b||part===3||roll()>.15){
        note(lead,degree(k)-(variation===2&&k>=5?12:0),at,(end-b)*beat*.96,b?.46:.61)
        if(part<3&&end-b>=2&&variation===1)note('lute',degree(k+1),at+beat*.74,.29,.16)
      }
    }
    time+=beat;step++
  }
  function duck(seconds){
    until=Math.max(until,ctx.currentTime+seconds)
    fader.gain.setTargetAtTime(.029,ctx.currentTime,.018);quiet=true
  }
  let local=false
  function update(next,nearMusic=false){
    const now=ctx.currentTime
    if(next!==channel){
      for(const {src,g} of active){
        // Firefox has no cancelAndHoldAtTime.
        if(g.gain.cancelAndHoldAtTime)g.gain.cancelAndHoldAtTime(now)
        else{const v=g.gain.value;g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(v,now)}
        g.gain.linearRampToValueAtTime(0,now+.055);src.stop(now+.06)
      }
      channel=next
      if(!channel)return
      seed=7141*channel;step=0;time=now+.1
      const tonic=[0,62,60,57][channel]
      ;[[0,7,14],[12,4,7],[7,2,0]][channel-1].forEach((k,i)=>note(channel===3?'keys':'lute',tonic+k,time+i*.148,.51,.53))
      time+=.74
    }
    if(!channel)return
    if(now>=until&&(quiet||local!==nearMusic)){
      quiet=false;local=nearMusic
      fader.gain.setTargetAtTime(local?.082:.128,now,.32)
    }
    if(time<now)time=now+.02
    while(time<now+.24)tick()
  }
  fader.gain.value=.128
  return {update,duck}
}
