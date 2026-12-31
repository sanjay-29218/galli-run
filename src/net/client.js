import {fromWire,toWire,wireRig} from '../characters/profile.js'
import {VERSION,encode,decode,legacyFrame,/*city*/shoreFrame,/*end*/validRoom,validName,validLook,validSay,validSky,validWear} from './wire.js'

const delay=150,lead=250,beat=10000
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y)

function track(info){
  const frames=[]
  let received
  function push(p,now){
    const last=frames.at(-1)
    let time=now
    if(last){
      const steps=(p.seq-last.seq)&65535
      if(!steps||steps>32767)return
      // On a moving stream the sequence is a better clock than individual
      // arrivals. Follow long-term changes in cadence, filtering short jitter.
      const expected=last.time+100*steps
      if(Math.abs(now-expected)<=70)time=expected+.15*(now-expected)
      if(distance(last,p)>30)frames.length=0
      else if(time-last.time>400){
        // No new samples during a rest. Hold the last pose until movement resumes.
        frames.length=0
        frames.push({...last,time:time-100})
      }
    }
    received=now
    frames.push({...p,time})
    if(frames.length>8)frames.shift()
  }
  function at(now){
    if(!frames.length)return null
    const time=now-delay
    let i=0
    while(i<frames.length-1&&frames[i].time<time)i++
    const b=frames[i],a=frames[i-1]??b
    const dt=b.time-a.time,extra=Math.max(0,time-b.time)
    const f=dt>0?Math.min(1,Math.max(0,(time-a.time)/dt)):1
    const mix=k=>a[k]+(b[k]-a[k])*f
    // Extrapolate position only. Never keep sliding after a stop packet.
    const ahead=dt>0&&Math.abs(b.speed)>.01?Math.min(extra,lead)/dt:0
    const pos=k=>mix(k)+(b[k]-a[k])*ahead
    const pose=f<.5?a:b
    return {x:pos('x'),z:pos('z'),y:pos('y'),heading:a.heading+delta(a.heading,b.heading)*f,
      speed:mix('speed'),pitch:mix('pitch'),roll:mix('roll'),action:pose.action,ride:pose.ride,
      stale:now-received>(Math.abs(b.speed)>.01?delay+lead:beat+2000)}
  }
  return {...info,at,push}
}

// 'status' carries the status string, 'in' and 'out' the player, 'say' and
// 'sky' the corresponding event. A join settles true on 'you', false on exit.
export function createNet({server,name,look,now=()=>performance.now()}){
  const players=new Map(),listeners=new Map()
  let status='off',socket,room,retry,deadline,attempt=0,finish,disposed=false
  let lastSent=-Infinity,previous,seq=0,fleet=false,swim=false,/*city*/boats=false,/*end*/styles=false,shared,clothes=false,worn=0,shown=0

  function on(event,fn){
    if(!listeners.has(event))listeners.set(event,new Set())
    const set=listeners.get(event)
    set.add(fn)
    return ()=>set.delete(fn)
  }
  function emit(event,data){
    for(const fn of listeners.get(event)??[])fn(data)
  }
  function state(value){
    if(status===value)return
    status=value
    emit('status',value)
  }
  function settle(value){
    finish?.(value)
    finish=null
  }
  function add({id,name,look,wear,style}){
    const p=track({id,name,look,style:fromWire(style),wear:validWear(wear)?wear:0})
    players.set(id,p)
    emit('in',p)
  }
  function remove(id){
    const p=players.get(id)
    if(players.delete(id))emit('out',p)
  }
  function clear(){
    for(const id of players.keys())remove(id)
    previous=null
    lastSent=-Infinity
    seq=0
  }
  function receive(data){
    if(typeof data!=='string'){
      const p=decode(data,true)
      if(p)players.get(p.id)?.push(p,now())
      return
    }
    let e
    try{e=JSON.parse(data)}catch{return}
    if(e?.t==='you'&&status!=='on'&&Array.isArray(e.players)){
      clearTimeout(deadline)
      styles=e.style===1;shared=undefined
      fleet=e.fleet===1;swim=fleet&&e.swim===1;clothes=e.wear===1;shown=0
/*city*/      boats=swim&&e.boats===1
/*end*/      attempt=0
      for(const p of e.players)add(p)
      if(e.sky)emit('sky',e.sky)
      settle(true)
      state('on')
    }else if(status==='on'){
      if(e?.t==='in')add(e)
      else if(e?.t==='out')remove(e.id)
      else if(e?.t==='style'){const p=players.get(e.id),n=fromWire(e.n);if(p&&n!==undefined){p.style=n;p.look=wireRig(e.n)}}
      else if(e?.t==='wear'){const p=players.get(e.id);if(p&&validWear(e.n))p.wear=e.n}
      else if(e?.t==='say'||e?.t==='sky')emit(e.t,e)
    }
  }
  function connect(){
    let ws
    try{ws=new WebSocket(server.replace(/\/$/,'')+'/room/'+room+'?fleet=1&swim=1&wear=1&style=1'/*city*/+(room.startsWith('pkr')?'&boats=1':'')/*end*/)}
    catch{settle(false);state('failed');return}
    socket=ws
    ws.binaryType='arraybuffer'
    deadline=setTimeout(()=>ws.close(),12000)
    ws.onopen=()=>{
      if(socket===ws)ws.send(JSON.stringify({t:'hi',v:VERSION,name,look}))
    }
    ws.onmessage=e=>{if(socket===ws)receive(e.data)}
    ws.onclose=({code})=>{
      if(socket!==ws)return
      socket=null
      clearTimeout(deadline)
      clear()
      if(code===4001||code===4002||code===4003){
        settle(false)
        state(code===4001?'full':'failed')
      }else{
        retry=setTimeout(connect,Math.min(15000,500*2**attempt++))
        state('retrying')
      }
    }
  }
  function leave(){
    clearTimeout(retry)
    clearTimeout(deadline)
    const ws=socket
    socket=null
    ws?.close()
    settle(false)
    clear()
    state('off')
  }
  function join(key){
    leave()
    if(disposed||!server||!validRoom(key)||!validName(name)||!validLook(look)){
      state('failed')
      return Promise.resolve(false)
    }
    room=key
    attempt=0
    return new Promise(resolve=>{
      finish=resolve
      state('joining')
      connect()
    })
  }
  function ready(){return status==='on'&&socket?.readyState===1}
  function send(p){
    if(!ready())return false
    const time=now(),elapsed=time-lastSent
    if(elapsed<100||socket.bufferedAmount>4096)return false
    const frame=encode(p,seq)
    if(!frame)return false
    const bytes=new Uint8Array(frame)
    if(elapsed<beat&&previous&&bytes.every((v,i)=>i<2||v===previous[i]))return false
    socket.send(swim?/*city*/!boats?shoreFrame(frame):/*end*/frame:legacyFrame(frame,fleet))
    previous=bytes
    seq=(seq+1)&65535
    lastSent=time
    return true
  }
  function event(e){
    if(!ready())return false
    socket.send(JSON.stringify(e))
    return true
  }
  return {join,leave,send,on,players,get status(){return status},
    // What one wears, sent when it changes. A room of before does not know the word.
    style(code,id=look){
      if(!styles||shared===code&&look===id)return
      const n=toWire(code,id)
      if(n&&event({t:'style',n})){shared=code;look=id}
    },
    wear(n){worn=n;if(clothes&&worn!==shown&&validWear(n)&&event({t:'wear',n}))shown=n},
    say:n=>validSay(n)&&event({t:'say',n}),
    sky:({hour,weather})=>validSky({hour,weather})&&event({t:'sky',hour,weather}),
    dispose(){disposed=true;leave();listeners.clear()}}
}
