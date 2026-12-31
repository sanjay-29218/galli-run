// Local only. Install the isolated test tools with npm ci --prefix server.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import WS from '../server/node_modules/ws/wrapper.mjs'
import {createNet} from '../src/net/client.js'
import {ACTIONS,BOATS,legacyFrame,encode,decode,RIDES,validRoom} from '../src/net/wire.js'
import {BIKES} from '../src/ride.js'
import {CARS} from '../src/car.js'
import {CRAFT} from '../src/flight.js'

const start=performance.now()
const listener=createServer().listen(0,'127.0.0.1')
await once(listener,'listening')
const {port}=listener.address()
await new Promise(resolve=>listener.close(resolve))
const local='http://127.0.0.1:'+port,server=local.replace('http:','ws:')
const home=await mkdtemp(join(tmpdir(),'galli-net-'))
const cwd=fileURLToPath(new URL('../server/',import.meta.url))
const dev=spawn(process.execPath,['node_modules/wrangler/bin/wrangler.js','dev','--local','--ip','127.0.0.1',
  '--port',String(port),'--inspector-port','0','--persist-to',home,'--log-level','error'],{
  cwd,detached:true,stdio:['ignore','pipe','pipe'],
  env:{PATH:process.env.PATH,HOME:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home,TMPDIR:home,CI:'true',
    WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_ERROR_REPORTS:'false',
    CLOUDFLARE_CF_FETCH_ENABLED:'false',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false',WRANGLER_NO_SKILLS_UPDATE_PROMPTS:'true'}
})
let log=''
for(const pipe of [dev.stdout,dev.stderr])pipe.on('data',chunk=>log=(log+chunk).slice(-2500))
function kill(signal){
  try{process.kill(-dev.pid,signal)}catch(e){if(e.code!=='ESRCH')throw e}
}
process.on('exit',()=>kill('SIGKILL'))
for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>process.exit(1))
const watchdog=setTimeout(()=>{console.error('Network check timed out');process.exit(1)},57000)

async function until(condition,label,ms=3000){
  const end=performance.now()+ms
  for(;;){
    const result=await condition()
    if(result)return result
    if(dev.exitCode!==null||performance.now()>end)throw Error('Waiting for '+label)
    await wait(10)
  }
}

const hi={t:'hi',v:1,name:'सञ्जय २',look:'hero'}
const pose={x:5,z:6,y:7,heading:-.1,speed:10,pitch:-.2,roll:.3,action:'run',ride:'plane'}
const sockets=new Set()
class Local extends WS{
  constructor(url,origin=local){
    super(url,{origin,handshakeTimeout:2000})
    sockets.add(this)
    this.on('error',()=>{})
    this.on('close',code=>{sockets.delete(this);this.code=code})
  }
}
globalThis.WebSocket=Local
async function open(room,origin){
  const ws=new Local(server+'/room/'+room,origin),messages=[]
  ws.binaryType='arraybuffer'
  ws.on('message',(data,binary)=>messages.push(binary?decode(data,true):JSON.parse(data)))
  ws.sendJSON=data=>ws.send(JSON.stringify(data))
  ws.next=async t=>{
    await until(()=>messages.length,'message '+t)
    const e=messages.shift()
    assert.equal(e?.t,t)
    return e
  }
  ws.closed=async(code,ms)=>assert.equal(await until(()=>ws.code,'close '+code,ms),code)
  await once(ws,'open')
  return ws
}
async function enter(room,origin){
  const ws=await open(room,origin)
  ws.sendJSON(hi)
  ws.you=await ws.next('you')
  return ws
}

async function silent(){
  const ws=await enter('quiet22222')
  const t=performance.now(),sky={hour:18,weather:'fog'}
  ws.sendJSON({t:'sky',...sky})
  ws.send(encode(pose,7))
  // Leave the entire room quiet long enough to be eligible for hibernation.
  await wait(15000)
  const observer=await enter('quiet22222')
  assert.deepEqual(observer.you.sky,sky)
  assert.equal(observer.you.players[0].name,hi.name)
  assert.equal((await observer.next()).seq,7)
  await ws.closed(4000,31000)
  assert.equal((await observer.next('out')).id,ws.you.id)
  observer.close()
  const seconds=(performance.now()-t)/1000
  assert.ok(seconds>=39.8)
  console.log('Silent socket expired in',seconds.toFixed(2),'s')
}

async function rules(){
  assert.deepEqual(RIDES.slice(1,18),['cycle','scooter','cargo','moto','taxi','hatch','jeep','micro','bus',
    'private','tempo','tipper','pickup','van','police','heli','plane'])
  assert.deepEqual(RIDES.slice(1,38).sort(),Object.keys({...BIKES,...CARS,...CRAFT}).sort())
  assert.deepEqual(RIDES.slice(38),BOATS)
  // Rooms of before know the first fifteen actions and close the line on any other.
  for(const a of ACTIONS){const f=decode(legacyFrame(encode({...pose,action:a,ride:'classic'})));assert.equal(f.action,ACTIONS.indexOf(a)<15?a:'idle');assert.equal(f.ride,'moto')}
  const hd=await enter('freer22222?fleet=1'),old=await enter('freer22222')
  await hd.next('in')
  assert.equal(hd.you.fleet,1)
  const bike=encode({...pose,ride:'classic'})
  assert.equal(bike.byteLength,22)
  hd.send(bike)
  assert.equal((await old.next()).ride,'moto')
  hd.send(encode({...pose,action:'dance',ride:null}))
  assert.equal((await old.next()).action,'idle')
  const modern=await enter('freer22222?fleet=1'),late=await enter('freer22222')
  assert.equal((await modern.next()).action,'dance')
  assert.equal((await late.next()).action,'idle')
  const swimmer=await enter('freer22222?fleet=1&swim=1')
  assert.equal(swimmer.you.swim,1)
  assert.equal((await swimmer.next()).action,'dance')
  for(let i=0;i<2;i++)await modern.next('in')
  for(let i=0;i<3;i++)await old.next('in')
  swimmer.send(encode({...pose,action:'crawl',ride:null}))
  assert.equal((await modern.next()).action,'idle')
  assert.equal((await old.next()).action,'idle')
  const peer=await enter('freer22222?fleet=1&swim=1')
  assert.equal((await peer.next()).action,'dance')
  assert.equal((await peer.next()).action,'crawl')
  swimmer.send(encode({...pose,action:'dive',ride:null}))
  assert.equal((await peer.next()).action,'dive')
  for(const ws of [hd,old,modern,late,swimmer,peer])ws.close()
  assert.equal(validRoom('abcdefghij'),true)
  assert.equal(validRoom('abcdefghil'),false)
  const deployed='wss://galli-run-rooms.kurakani.workers.dev'
  for(const [hash,net,expected] of [['#qa',server,server],['#qa','ws://127.0.0.1:99999',deployed],
    ['#room=abcdefghij',server,deployed],['#qa','ws://example.test:1234',deployed]]){
    globalThis.location={hash,search:'?net='+encodeURIComponent(net)}
    assert.equal((await import('../src/net/config.js?'+hash.slice(1)+net)).NET_SERVER,expected)
  }
  delete globalThis.location
  const path='/room/abcdefghij'
  for(const origin of [null,'https://localhost:80','http://localhost.example','http://127.0.0.1:8888.attacker','https://sanjay-29218.github.io.example','https://x.gallirun.pages.dev','https://gallirun.pages.dev.example',
    'https://gallirun.com.example','https://other.gallirun.com','http://gallirun.com']){
    const ws=new WS(server+path,{origin:origin??undefined})
    ws.on('error',()=>{})
    const [,response]=await once(ws,'unexpected-response')
    response.resume()
    ws.terminate()
    assert.equal(response.statusCode,403)
  }
  for(const room of ['short','abcdefghi1','abcdefghiO','abcdefghio','abcdefghil','abcdefghij/x']){
    assert.equal((await fetch(local+'/room/'+room,{headers:{Origin:local}})).status,404)
  }
  for(const origin of ['https://gallirun.com','https://www.gallirun.com','https://gallirun.pages.dev']){
    const guest=await enter('sites22222',origin)
    guest.close()
  }
  const room='friends222'
  const a=await enter(room,'null')
  assert.deepEqual(a.you.players,[])
  assert.equal(a.you.sky,null)
  const sky={hour:9.25,weather:'haze'}
  a.sendJSON({t:'sky',...sky})
  a.send(encode(pose,65535))
  const b=await enter(room,'https://sanjay-29218.github.io')
  const first={id:a.you.id,name:hi.name,look:hi.look}
  assert.deepEqual(b.you.players,[first])
  assert.deepEqual(b.you.sky,sky)
  const frame=await b.next()
  assert.equal(frame.id,a.you.id)
  assert.equal(frame.seq,65535)
  for(const k of ['x','z','y','speed','action','ride'])assert.equal(frame[k],pose[k])
  assert.ok(Math.abs(frame.heading-2*Math.PI+.1)<.001&&Math.abs(frame.roll-.3)<.01&&Math.abs(frame.pitch+.2)<.01)
  assert.equal((await a.next('in')).id,b.you.id)
  b.sendJSON({t:'say',n:11})
  assert.deepEqual(await a.next('say'),{t:'say',id:b.you.id,n:11})
  b.sendJSON({t:'sky',...sky})
  assert.deepEqual(await a.next('sky'),{t:'sky',id:b.you.id,...sky})
  // Bought clothes (scripts/wear-check.mjs has the rest).
  b.sendJSON({t:'wear',n:37})
  assert.deepEqual(await a.next('wear'),{t:'wear',id:b.you.id,n:37})
  const crowd=[a,b]
  while(crowd.length<8){
    const p=await enter(room,'http://localhost:9000')
    assert.equal(p.you.players.length,crowd.length)
    crowd.push(p)
  }
  assert.equal(new Set(crowd.map(ws=>ws.you.id)).size,8)
  const ninth=await open(room)
  await ninth.closed(4001)
  for(let i=2;i<8;i++)await a.next('in')
  b.close()
  assert.equal((await a.next('out')).id,b.you.id)
  for(const ws of crowd.slice(2))ws.close()
  for(let i=2;i<8;i++)await a.next('out')
  a.close()
  await until(()=>a.code,'last departure')
  const fresh=await enter(room)
  assert.deepEqual(fresh.you.players,[])
  assert.equal(fresh.you.sky,null)
  fresh.close()
  console.log('Origins, room grammar, join, replay, chat, sky, 8 seats, refused ninth, leave and empty-room reset passed')
}

async function malformed(){
  const room='check22222'
  for(const change of [{v:2},{look:99},{look:{}},{name:''},{name:'   '},{name:'a'.repeat(17)},{name:'A🚗'},{name:'A\nB'},{extra:'no'}]){
    const ws=await open(room)
    ws.sendJSON({...hi,...change})
    await ws.closed(change.v?4003:4002)
  }
  const early=await open(room)
  early.send(encode(pose))
  await early.closed(4002)
  const outside=encode(pose),wing=encode(pose),unknown=encode(pose),ride=encode(pose)
  new DataView(outside).setInt32(2,2000000,true)
  new DataView(wing).setInt32(2,1000000,true)
  new Uint8Array(unknown)[20]=250
  new Uint8Array(ride)[21]=255
  const invalid=['{','null',JSON.stringify({t:'say',n:3})+' '.repeat(256),
    new Uint8Array(21),new Uint8Array(23),new Uint8Array(257),outside,wing,unknown,ride,
    hi,{t:'say',n:-1},{t:'say',n:12},{t:'say',n:1.5},{t:'say',n:0,text:'x'},{t:'wear',n:512},
    {t:'sky',weather:'fog',hour:24},{t:'sky',weather:'constructor',hour:5},
    '{"t":"sky","weather":"rain","hour":1e999}',{t:'chat',n:2}]
  for(const msg of invalid){
    const ws=await enter(room)
    if(typeof msg==='string'||ArrayBuffer.isView(msg)||msg instanceof ArrayBuffer)ws.send(msg)
    else ws.sendJSON(msg)
    await ws.closed(4002)
  }
  const a=await enter(room),b=await enter(room)
  await a.next('in')
  for(let i=1;i<40;i++)b.sendJSON({t:'say',n:i%12})
  await b.closed(4002)
  for(let i=1;i<15;i++)assert.equal((await a.next('say')).n,i%12)
  await a.next('out')
  a.close()
  console.log('Names, version, message types, bounds, sizes and flood passed (hi + 14 relayed, closed at 40)')
}

async function boats(){
  const room='pkrjetty22222',swim='?fleet=1&swim=1',all=swim+'&boats=1'
  const viewer=await enter(room+all),earlier=await enter(room+swim),original=await enter(room)
  assert.equal(viewer.you.boats,1);assert.equal(earlier.you.boats,undefined)
  let time=0
  const net=createNet({server,name:'Maya',look:1,now:()=>time})
  assert.ok(await net.join(room))
  for(const [i,peer] of [viewer,earlier,original].entries())for(let j=i;j<3;j++)await peer.next('in')
  for(const ride of BOATS){
    time+=150
    assert.ok(net.send({...pose,action:'idle',ride}))
    assert.equal((await viewer.next()).ride,ride)
    for(const [peer,action] of [[earlier,'sit'],[original,'idle']]){
      const seen=await peer.next()
      assert.equal(seen.ride,null);assert.equal(seen.action,action)
      assert.equal(seen.x,pose.x);assert.equal(seen.pitch,0);assert.equal(seen.roll,0)
    }
  }
  // Sending a downgraded copy must never alter the room's saved movement.
  const old=await enter(room+swim),late=await enter(room+all)
  assert.equal((await old.next()).ride,null)
  assert.equal((await late.next()).ride,BOATS.at(-1))
  net.dispose()
  for(const p of [viewer,earlier,original,old,late])p.close()
  // A room that doesn't acknowledge boats still accepts a new player's movement.
  const town='pkrwater22222',friend=await enter(town+all)
  globalThis.WebSocket=class extends Local{constructor(url){super(url.replace('&boats=1',''))}}
  const fresh=createNet({server,name:'Maya',look:1})
  try{
    assert.ok(await fresh.join(town));await friend.next('in')
    assert.ok(fresh.send({...pose,ride:'kayak'}))
    assert.equal((await friend.next()).ride,null)
  }finally{fresh.dispose();friend.close();globalThis.WebSocket=Local}
  console.log('Phewa boats, mixed rooms, old-server fallback and unchanged join replay passed')
}

async function connection(){
  const room='resume2222',a=await enter(room)
  let ws,time=0,count=0,measure=false
  globalThis.WebSocket=class extends Local{
    constructor(url){super(url);ws=this}
    send(data){
      // Measure a full simulated minute without flooding a real peer.
      if(measure&&data instanceof ArrayBuffer){count++;return}
      super.send(data)
    }
  }
  const net=createNet({server,name:'Asha',look:1,now:()=>time})
  const statuses=[]
  net.on('status',s=>statuses.push(s))
  try{
    assert.ok(await net.join(room))
    await a.next('in')
    assert.ok(net.players.has(a.you.id))
    ws.terminate()
    await a.next('out')
    await a.next('in')
    await until(()=>net.status==='on','automatic rejoin')
    assert.deepEqual(statuses,['joining','on','retrying','on'])
    assert.equal(net.players.size,1)
    assert.ok(net.send(pose))
    assert.equal((await a.next()).ride,pose.ride)
    assert.ok(net.say(0))
    assert.equal((await a.next('say')).n,0)
    assert.ok(net.sky({hour:12,weather:'sun'}))
    await a.next('sky')
    assert.equal(net.say(12),false)
    assert.equal(net.sky({hour:24,weather:'sun'}),false)
    measure=true
    for(time=100;time<60100;time+=10)net.send({...pose,x:time/100})
    const moving=count
    count=0
    for(;time<120100;time+=10)net.send({...pose,speed:0,action:'idle'})
    const idle=count
    assert.equal(moving,600)
    assert.equal(idle,6)
    console.log('Reconnect passed. Per player/minute:',moving,'moving,',idle,'idle =',moving/20,'or',idle/20,
      'requests. At 100k/day:',Math.floor(100000/(moving/20)),'moving player-minutes before joins, chat and alarms.')
    console.log('13k GB-s/day at 128 MB:',Math.floor(13000/.125/60),'active room-minutes. Actual billable duration unmeasured.')
    net.leave()
    await a.next('out')
    assert.equal(net.status,'off')
    assert.equal(net.players.size,0)
  }finally{net.dispose();a.close();globalThis.WebSocket=Local}
}

async function smooth(){
  // Real relay, virtual receive clock. Buffer binary arrivals, then replay
  // through WebSocket.onmessage at 60 fps for repeatable jitter and loss.
  const room='stream2222'
  const a=await enter(room),frames=[]
  let time=0
  globalThis.WebSocket=class extends Local{
    emit(type,...args){
      if(type==='message'&&args[1]){
        frames.push(()=>super.emit(type,...args))
        return true
      }
      return super.emit(type,...args)
    }
  }
  const net=createNet({server,name:'Luna',look:0,now:()=>time})
  try{
    assert.ok(await net.join(room))
    const p=net.players.get(a.you.id)
    assert.equal(p.at(0),null)
    for(let i=0;i<100;i++){
      a.send(encode({...pose,x:i,heading:i===0?-.1:.1},(65535+i)&65535))
      await wait(101)
    }
    await until(()=>frames.length===100,'100 movement frames')
    const arrivals=frames.map((deliver,i)=>({deliver,t:i*100+80+30*Math.sin(i*2.3)})).filter((_,i)=>i!==22&&i!==77)
    let max=0,worstStep=0,prev
    for(let i=0;i<600;i++){
      const now=i*1000/60
      while(arrivals.length&&arrivals[0].t<=now){
        time=arrivals[0].t
        arrivals.shift().deliver()
      }
      const state=p.at(now)
      if(i===17)assert.ok(Math.cos(state.heading)>.999)
      if(now<300)continue
      assert.ok(!state.stale)
      max=Math.max(max,Math.abs(state.x-(now-230)/100))
      if(prev)worstStep=Math.max(worstStep,Math.abs(state.x-prev.x-1/6))
      prev=state
    }
    assert.ok(max<.2&&worstStep<.15,JSON.stringify({max,worstStep}))
    assert.equal(p.at(11000).stale,true)
    assert.equal(p.at(11000).x,p.at(20000).x)
    assert.ok(p.at(20000).x<=101.8)
    a.send(encode({...pose,x:200},99))
    await until(()=>frames.length===101,'teleport')
    time=10100
    frames.at(-1)()
    assert.equal(p.at(time).x,200)
    console.log('10 m/s, 80 ms ±30 ms, 2% loss:',max.toFixed(3),'m max error,',worstStep.toFixed(3),'m max frame-step error. Wrap, stale, cap and jump passed.')
  }finally{net.dispose();a.close();globalThis.WebSocket=Local}
}

try{
  await until(async()=>{
    try{return (await fetch(local+'/health')).ok}catch{return false}
  },'local Wrangler',12000)
  await Promise.all([silent(),(async()=>{await rules();await malformed();await boats();await connection();await smooth()})()])
  console.log('Network checks passed in',((performance.now()-start)/1000).toFixed(1),'s')
}catch(e){
  if(log)console.error(log)
  throw e
}finally{
  for(const ws of sockets)ws.terminate()
  kill('SIGTERM')
  if(dev.exitCode===null&&!dev.signalCode)await Promise.race([once(dev,'exit'),wait(800)])
  kill('SIGKILL')
  clearTimeout(watchdog)
  await rm(home,{recursive:true,force:true})
}
