// The radio in the game: asks the worker (worker.js) for finished half seconds and puts them one
// behind the other. Two sources and two faders at most; paused means nothing is asked for.
export {stations} from './stations.js'
const AHEAD=3,SOON=2 // blocks waiting for the radio, and for music that follows the game
const LOUD={radio:.62,theme:.46}

export function receiver(ctx,clips,bus,{phone=false,worker,onClips}={}){
  const fader=ctx.createGain(),rate=phone?24000:32000,playing=new Set()
  fader.gain.value=0;fader.connect(bus)
  let box,failed=false,want='',id=0,time=0,due=0,over=false,quiet=1,until=0,near=false,sent=-1,told=0,heard='',news=[],scene={}
  let excited=0,mood='',held=0,since=0,sting=0
  async function open(){
    if(box||failed)return
    box=true
    try{
      if(worker)box=worker
      else{
        const packed=await globalThis.galliBlob?.('radio')
        if(!packed)throw Error('no pack')
        const code=await globalThis.galliInflate(packed),url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
        box=new Worker(url);URL.revokeObjectURL(url)
        globalThis.galliPacks?.forget?.('radio')
      }
      box.onmessage=take
      box.onerror=()=>{failed=true;box=null}
      if(onClips)box.postMessage({street:16000})
      if(want)tune(want)
    }catch(error){failed=true;box=null;console.warn('Radio unavailable',error)}
  }
  const ready=()=>box&&box!==true
  function hush(seconds){
    const now=ctx.currentTime
    for(const v of playing){
      v.g.gain.cancelScheduledValues(now);v.g.gain.setValueAtTime(v.g.gain.value,now)
      v.g.gain.linearRampToValueAtTime(0,now+seconds)
      v.src.stop(now+seconds+.01) // one that has not begun never will
    }
  }
  // key: 's3' a station, 'fight' and its like a theme, '' silence.
  function tune(key){
    hush(!want?.05:key?.35:want[0]==='s'?.2:1.6)
    want=key;id++;due=0;time=0;over=false;sent=-1
    if(!key){if(ready())box.postMessage({stop:true});return}
    if(!ready()){open();return}
    const seed=1+(Date.now()/6e4|0)%997+id
    box.postMessage(key[0]==='s'?{id,station:+key.slice(1),rate,seed,scene,announce:heard!==key}:{id,theme:key,rate,seed,layers:excited})
    if(key[0]==='s')heard=key
    ask()
  }
  function ask(){
    const most=want[0]==='s'?AHEAD:SOON,now=ctx.currentTime
    const wait=(time>now?(time-now)*2:0)+due
    if(!ready()||over||wait>most-.5)return
    const n=Math.ceil(most-wait)
    due+=n;box.postMessage({more:n})
  }
  function take({data}){
    if(data.clips){onClips?.(data.clips);return}
    if(data.id!==id||!data.block)return
    due--;over=data.over
    for(const n of data.news)news.push({...n,at:Math.max(time,ctx.currentTime)})
    const n=rate/2,buffer=ctx.createBuffer(2,n+1,rate),src=ctx.createBufferSource(),g=ctx.createGain(),now=ctx.currentTime
    buffer.copyToChannel(data.block[0],0);buffer.copyToChannel(data.block[1],1)
    const late=time<now+.02
    // On a whole sample of the sound card, or the seams would show.
    if(late)time=Math.ceil((now+.05)*ctx.sampleRate)/ctx.sampleRate
    src.buffer=buffer;src.connect(g).connect(fader)
    if(late){g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(1,time+.06)}
    const v={src,g,at:time}
    playing.add(v)
    src.onended=()=>{playing.delete(v);src.disconnect();g.disconnect()}
    src.start(time,0,.5)
    time+=.5
  }
  function duck(seconds){until=Math.max(until,ctx.currentTime+seconds)}
  // Fights, chases and flights have their own music; it comes when the mood lasts, and leaves slowly.
  function themeOf(s,dt){
    const now=s.fight>0?'fight':s.chase>0?'chase':s.flying?'flight':''
    const heat=now==='fight'?s.fight:now==='chase'?s.chase:now==='flight'?s.height:0
    excited+=(heat-excited)*Math.min(1,dt*(heat>excited?.9:.22))
    if(now!==mood){
      // Slow to leave: a pause in a fight is not its end.
      held+=dt
      const patience=!now?mood==='fight'?3.5:mood==='chase'?4:1.5:now==='flight'?4:now==='chase'?1.2:.25
      if(held>patience){mood=now;held=0;since=0}
    }else held=0
    since+=dt
    return mood
  }
  function update(channel,nearMusic=false,s={}){
    const dt=s.dt??0,now=ctx.currentTime
    let key=themeOf(s,dt)
    // In a car the driver's own station goes on, except in a fight or a chase.
    if(channel&&key!=='fight'&&key!=='chase')key='s'+channel
    else if(s.mute)key=''
    if(sting>0){sting-=dt;key=over&&!playing.size?(sting=0,''):'done'}
    if(key!==want)tune(key)
    if(!want){news.length=0;return}
    if(want[0]!=='s'&&Math.abs(excited-sent)>.06&&ready()){sent=excited;box.postMessage({layers:excited})}
    ask()
    quiet=want==='done'?1:now<until?.22:nearMusic?.6:1
    const level=(want[0]==='s'?LOUD.radio*(s.volume??1):LOUD.theme)*quiet
    if(level!==told){told=level;fader.gain.setTargetAtTime(level,now,quiet<1?.05:.4)}
  }
  return {
    update,duck,open,
    // A finished job gets a few bars of its own, unless the radio is playing.
    done(){
      if(!ready()||want[0]==='s'||mood==='fight')return false
      if(want==='done')tune('')
      sting=9
      return true
    },
    set scene(v){scene=v;if(want[0]==='s'&&ready())box.postMessage({scene})},
    // What has been said or announced and is due by now.
    message(){return news.length&&news[0].at<=ctx.currentTime?news.shift():null},
    get playing(){return want},get nodes(){return playing.size*2+1},get waiting(){return Math.max(0,time-ctx.currentTime)}
  }
}
