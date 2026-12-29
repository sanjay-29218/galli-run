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
for(const pipe of [dev.stdout,dev.stderr])pipe.resume()
function kill(signal){
  try{process.kill(-dev.pid,signal)}catch(e){// macOS says EPERM for a group that has just ended.
    if(!['ESRCH','EPERM'].includes(e.code))throw e}
}
process.on('exit',()=>kill('SIGKILL'))
for(const sig of ['SIGTERM','SIGINT'])process.once(sig,()=>process.exit(1))
const watchdog=setTimeout(()=>{console.error('Network check timed out');process.exit(1)},85000)
async function until(condition,label,ms=3000){
  const end=performance.now()+ms
  for(;;){
    const result=await condition()
    if(result)return result
    if(dev.exitCode!==null||performance.now()>end)throw Error('Waiting for '+label)
    await wait(10)
  }
}

import WS from '../server/node_modules/ws/wrapper.mjs'
import {createNet} from '../src/net/client.js'
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??='metal'
process.env.GALLI_OUT??='checks/friends/game.html'
const {openBrowser,gameURL}=await import('./headless.mjs')
const out='checks/friends'
mkdirSync(out,{recursive:true})
const errors=[],bots=[]
let browser,a,b,room
const shot=(p,file)=>p.screenshot({path:out+'/'+file+'.png'})
const both=fn=>Promise.all([a,b].map(fn))
const ready=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:8000})
const inspect=p=>p.evaluate(()=>[...__probe.friends().view.list.values()].map(f=>({name:f.name,...f.state,visible:f.shown?.visible})))
async function page(phone){
  const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1120,height:720},hasTouch:phone})
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().replace(/(?:\d+\.){3}\d+/g,'local'))})
  await p.addInitScript(()=>{
    // Exercise copying without touching the system clipboard.
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.invitation=s}})
    localStorage.setItem('galli-settings',JSON.stringify({mouse:false,sound:false}))
  })
  await p.goto(gameURL+'?net='+server+(phone?'':'&welcome')+'#qa',{timeout:20000})
  await p.waitForFunction(()=>window.__probe,null,{timeout:20000})
  assert.ok(await p.evaluate(()=>!__probe.friends()&&!document.querySelector('#friends')))
  await p.evaluate(()=>{
    __probe.light(0,0)
    window.partner=()=>[...__probe.friends().view.list.values()][0]
    window.sample=()=>partner()?.state
    // Close-up taxis can span more than one batch. Match the solid body
    // at each remote driver's position, even with local traffic present.
    window.taxisVisible=count=>{
      const cars=__probe.friends().view.cars
      if(cars.length!==count||cars.some(c=>c.kind!=='taxi'))return false
      const bodies=[]
      __probe.scene().traverseVisible(mesh=>{
        if(!/^(?:taxi|cab|pro-maya)_[0-3]$/.test(mesh.name)||!mesh.isInstancedMesh)return
        const a=mesh.instanceMatrix.array
        for(let i=0;i<mesh.count*16;i+=16)bodies.push([a[i+12],a[i+14]])
      })
      return cars.every(c=>bodies.some(([x,z])=>Math.abs(x-c.x)<.01&&Math.abs(z-c.z)<.01))
    }
  })
  return p
}
async function joinPage(p,name,key,typed){
  if(typed){
    await p.click('#info');await p.click('#pauseFriends');await p.fill('#friendName',name)
    await p.fill('#friendCode',` ${key.slice(0,5).toUpperCase()} - ${key.slice(5)}`);await p.click('#connectCode')
    await ready(p,()=>__probe.friends().online)
    assert.equal(await p.textContent('#roomCode'),(key.slice(0,5)+'-'+key.slice(5)).toUpperCase())
    await p.click('#enterRoom');await ready(p,()=>!document.querySelector('dialog[open]'))
    return
  }
  if(key){
    await p.evaluate(id=>history.replaceState(null,'','#room='+id),key)
    if(!await p.locator('#guide').isVisible())await p.click('#info')
    await p.click('#pauseFriends')
  }else await p.click('#playFriends')
  await p.fill('#friendName',name)
  await p.click('#connectRoom')
  await ready(p,()=>__probe.friends().online)
  if(!key){
    await p.click('#copyRoom')
    room=await p.evaluate(()=>new URL(window.invitation).hash.slice(6))
    assert.match(room,/^[a-km-np-z2-9]{10}$/)
  }else await shot(p,'phone-room')
  await p.click('#enterRoom')
  await ready(p,()=>!document.querySelector('dialog[open]'))
}
async function play(){
  ;[a,b]=await Promise.all([page(false),page(true)])
  await ready(a,()=>__probe.people().length&&__probe.cars().length)
  await shot(a,'title')
  await joinPage(a,'सञ्जय')
  await b.click('#info')
  await b.click('[data-hero=heroHood]')
  await ready(b,()=>__probe.character()==='heroHood')
  await joinPage(b,'Maya',room)
  await both((p,i)=>p.evaluate(i=>__probe.goto([-323+i*1.5,248],Math.PI),i))
  await both(p=>ready(p,()=>partner()?.shown?.visible))
  console.log('Joined on both pages')
  await both(p=>p.evaluate(()=>__probe.look([-322.25,1.65,252.7],[-322.25,1.29,248])))
  await a.evaluate(()=>Promise.all(document.querySelector('#streetMoment').getAnimations().map(a=>a.finished.catch(()=>{}))))
  await b.tap('#chatBtn')
  await shot(b,'phone-chat')
  await b.tap('#quickChat div button:first-child')
  await a.keyboard.press('Enter')
  await a.click('#quickChat div button:nth-child(3)')
  await both(p=>ready(p,()=>!partner().bubble.hidden))
  await both(p=>p.click('#chatBtn'))
  await both(p=>p.click('#wave'))
  await both(p=>ready(p,()=>sample()?.action==='wave'&&partner().shown.visible&&partner().shown.getObjectByName('Bip01_R_Hand').matrixWorld.elements[13]>1.5))
  await shot(a,'wave')
  console.log('Quick chat and skeletal wave')
  await movement()
  await both((p,i)=>p.evaluate(i=>{
    __probe.goto([655+i*1.5,-230],Math.PI)
    __probe.look(null)
  },i))
  await both(p=>ready(p,()=>sample()?.action==='tread'&&partner().shown?.visible))
  await b.tap('#jumpBtn')
  await ready(a,()=>sample()?.action==='dive'&&sample().y< -2)
  assert(!await b.locator('#gestureBtn').isVisible())
  await shot(b,'phone-dive')
  await b.tap('#jumpBtn')
  await ready(a,()=>sample()?.action==='tread')
  await b.tap('#bankBtn')
  await ready(a,()=>sample()?.action==='idle'&&sample().y>=0)
  console.log('Phone dive, surface and bank seen by friend')
  await bench()
  await leave()
  assert.deepEqual(errors,[])
}

async function movement(){
  // A light thumb-stick pull selects walking, even with a desktop viewport.
  const touch=await both(p=>p.context().newCDPSession(p))
  const stick=(type,dy=0)=>Promise.all(touch.map((c,i)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:i?88:264,y:500+dy}]})))
  await stick('touchStart')
  await stick('touchMove',-20)
  await both(p=>ready(p,()=>sample().action==='walk'&&sample().speed>1))
  await shot(a,'walk')
  await stick('touchEnd')
  await both(p=>p.keyboard.down('w'))
  await both(p=>ready(p,()=>sample().action==='run'&&sample().speed>2))
  await shot(a,'run')
  await both(p=>p.keyboard.up('w'))
  await position()
  await both(p=>p.keyboard.press('Space'))
  await both(p=>ready(p,()=>sample().action==='jump'&&sample().y>.3))
  await shot(a,'jump')
  await both(p=>ready(p,()=>sample().action==='idle'))
  await fights()
  console.log('Walk, run, jump and nine fight moves')
  await both((p,i)=>p.evaluate(i=>{
    const x=-1742+i*2
    __probe.goto([x,-973.7+i*.29],Math.atan2(-7,1))
    __probe.look([-1736,49,-972],[-1744,48,-974])
  },i))
  await both(p=>ready(p,()=>sample().x< -1730&&sample().y>40))
  await both(p=>p.keyboard.down('w'))
  await both(p=>ready(p,()=>sample().x< -1742.5&&sample().action==='run'&&sample().y>46))
  await shot(a,'stairs')
  await both(p=>p.keyboard.up('w'))
  await a.click('#info')
  const prev=await inspect(a)
  await b.keyboard.down('w')
  await ready(a,x=>Math.abs(sample().x-x)>.5&&Math.abs(partner().shown.children[0].position.x-x)>.4,prev[0].x)
  await b.keyboard.up('w')
  await a.click('#dismiss')
  console.log('Swayambhu stairs, including movement while paused')
  await a.keyboard.press('m')
  await ready(a,()=>__probe.atlas().targets.some(([name])=>name==='Maya'))
  const [,x,y]=await a.evaluate(()=>__probe.atlas().targets.find(([name])=>name==='Maya'))
  await a.mouse.click(x,y)
  await a.waitForSelector('#travel:visible')
  assert.equal(await a.textContent('#travel'),'Go to friend')
  await shot(a,'map')
  await a.click('#travel')
  await ready(a,()=>!__probe.info().topView&&!document.querySelector('.travelling'))
  for(const kind of ['cycle','moto','taxi','heli','plane']){
    const air=kind==='plane'||kind==='heli',car=kind==='taxi'
    await both((p,i)=>p.evaluate(([i,kind,air,car])=>{
      const x=air?4929:-322,z=air?571:248,space=air?9:car?2:1,dist=air?23:car?9:6
      __probe.mount(kind,[x+(i?space:-space),z],Math.PI,air?80:undefined)
      if(kind==='plane')__probe.velocity(32)
      __probe.look([x+.7,air?85:2,z+dist],[x,air?81:1,z])
    },[i,kind,air,car]))
    await both(p=>ready(p,kind=>{
      const f=partner()
      if(f.state.ride!==kind)return false
      if(kind==='taxi')return taxisVisible(1)
      if(['plane','heli'].includes(kind))return f.models[kind]?.root.visible&&f.state.y>50
      return f.models.person?.root.visible&&f.models.person.root.getObjectByName('wheel_F')!=null
    },kind))
    await both(p=>p.keyboard.down('w'))
    await both(p=>ready(p,()=>sample().speed>.25))
    await shot(a,kind)
    await both(p=>p.keyboard.up('w'))
    console.log('Both pages saw',kind)
  }
  await both(p=>p.keyboard.press('r'))
  await both(p=>ready(p,()=>!sample().ride))
}
async function position(){
  await both((p,i)=>p.evaluate(i=>{
    __probe.goto([i?-322:-324,248],Math.PI-.68)
    __probe.look([-321.8,2.23,252.3],[-322.8,1.12,248])
  },i))
  await ready(a,()=>Math.abs(sample().x+322)<.05&&Math.abs(sample().z-248)<.05)
}
async function fights(){
  // Stop just the receiver while capturing its rendered pose at contact.
  async function capture(action,t){
    await ready(a,([action,t])=>{
      if(sample()?.action!==action||!partner().shown.visible||partner().fight.t<t)return false
      __probe.manualFrames(true)
      return true
    },[action,t])
    await shot(a,action)
    await a.evaluate(()=>__probe.manualFrames(false))
  }
  for(const [key,action,t] of [['j','punch',.16],['j','right',.21],['k','kick',.32],['q','dodge',.20]]){
    await both(p=>p.keyboard.press(key))
    if(action==='punch')await both(p=>ready(p,()=>sample().action==='punch'))
    await capture(action,t)
  }
  await ready(b,()=>!__probe.combat().hero.action)
  await position()
  await b.keyboard.down('l')
  await capture('block',.11)
  await b.keyboard.up('l')
  // Start the reactions on Maya's fighter, without needing a random collision.
  // The sender's normal game loop, live worker, interpolation and poses run throughout.
  for(const [action,end,t] of [['hit',.31,.08],['stagger',.51,.12],['down',2.15,.77],['tumble',2.15,.345]]){
    await b.keyboard.press('l')
    await b.evaluate(([action,end])=>Object.assign(__probe.fighter(),{action,t:0,end,weight:1}),[action,end])
    await capture(action,t)
    await ready(b,()=>!__probe.combat().hero.action)
  }
}
async function bench(){
  globalThis.WebSocket=class extends WS{constructor(url){super(url,{origin:local})}}
  await both((p,i)=>p.evaluate(i=>{
    __probe.goto([i?-325:-326,248],Math.PI)
    __probe.look([-322,1.65,255],[-322,1.2,248])
  },i))
  await ready(a,()=>sample().x< -324&&partner().shown?.visible)
  await b.evaluate(()=>__probe.manualFrames(true))
  const botNames=['Sita','Arun','Kiran','Nisha','Lama','Sunil']
  for(let i=0;i<6;i++){
    const bot=createNet({server,name:botNames[i],look:['heroDenim','heroHood','hero'][i%3]})
    bots.push(bot)
    if(i===0)await a.evaluate(()=>{
      const intervals=[]
      let last
      window.intervals=intervals
      requestAnimationFrame(function tick(now){
        if(last)intervals.push(now-last)
        last=now
        if(intervals.length<120)requestAnimationFrame(tick)
      })
    })
    assert.ok(await bot.join(room))
    bot.send({x:-324+i,z:248,y:0,heading:Math.PI,action:'idle'})
    if(i===0){
      await ready(a,()=>[...__probe.friends().view.list.values()][1]?.shown?.visible&&intervals.length>=20)
      console.log('First additional join, peak frame interval',await a.evaluate(()=>Math.max(...intervals).toFixed(2)),'ms')
    }
  }
  await ready(a,()=>{const all=[...__probe.friends().view.list.values()];return all.length===7&&all.every(f=>f.shown?.visible&&!f.tag.hidden)})
  await shot(a,'seven')
  const render=await a.evaluate(()=>{
    const view=__probe.friends().view,draw=view.draw,costs=[[],[]]
    const hide=()=>{for(const f of view.list.values())f.shown.visible=false}
    try{
      for(let i=0;i<10;i++)for(const visible of i%2?[1,0]:[0,1]){
        view.draw=visible?draw:hide
        const {cpuMs}=__probe.bench(4)
        if(i)costs[visible].push(cpuMs)
      }
    }finally{view.draw=draw}
    const [without,withSeven]=costs.map(row=>row.sort((a,b)=>a-b)[4])
    return {without,withSeven,delta:+(withSeven-without).toFixed(2)}
  })
  console.log('Median world CPU ms (pose and Three submission)',JSON.stringify(render))
  const cost=await a.evaluate(async()=>{
    const fn=__probe.friends(),view=fn.view,frames=[]
    let ms=0
    for(const [obj,key] of [[fn,'tick'],[view,'draw'],[view,'markers']]){
      const run=obj[key]
      obj[key]=(...args)=>{const t=performance.now();run(...args);ms+=performance.now()-t}
    }
    for(let i=0;i<100;i++){
      await new Promise(requestAnimationFrame)
      if(i>9)frames.push(ms)
      ms=0
    }
    frames.sort((a,b)=>a-b)
    return {mean:frames.reduce((a,b)=>a+b)/frames.length,p95:frames[85],max:frames.at(-1),draws:__probe.info().stats.calls}
  })
  console.log('7 visible, sync + pose + map CPU ms (excludes Three submission)',JSON.stringify(cost))
  await b.evaluate(()=>{__probe.manualFrames(false);__probe.mount('taxi',[-329,248],Math.PI)})
  for(const [i,bot] of bots.entries())assert.ok(bot.send({x:-326.7+2.3*i,z:248,y:0,heading:Math.PI,ride:'taxi'}))
  await ready(a,()=>taxisVisible(7))
  console.log('All seven taxis rendered alongside traffic')
  for(const bot of bots)bot.dispose()
  await b.keyboard.press('r')
  await ready(a,()=>__probe.friends().view.list.size===1)
}
async function leave(){
  for(const [p,other,name] of [[a,b,'सञ्जय'],[b,a,'Maya']]){
    await p.click('#info')
    await p.click('#pauseFriends')
    await p.click('#leaveRoom')
    await ready(other,()=>!partner()&&!__probe.scene().getObjectByName('friend-person'))
    await p.click('#friendsBack')
    // Back in by the code, typed the way people write it.
    if(await p.locator('#guide').isVisible())await p.keyboard.press('Escape')
    await joinPage(p,name,room,true)
    await both(p=>ready(p,()=>partner()?.shown?.visible))
  }
  // A link to another room, opened while in this one: stay, then go, then come back.
  const elsewhere='abcdefghjk',hash=()=>b.evaluate(()=>location.hash)
  const invited=async id=>{await b.evaluate(id=>{location.hash='#room='+id},id);await b.waitForSelector('#otherRoom:not([hidden])')}
  await invited(elsewhere);await b.click('#stayRoom')
  assert.equal(await hash(),'#room='+room);assert(await b.evaluate(()=>__probe.friends().online))
  await invited(elsewhere);await b.click('#goRoom')
  await ready(b,()=>__probe.friends().online&&location.hash==='#room=abcdefghjk');await ready(a,()=>!partner())
  await invited(room);await b.click('#goRoom')
  await ready(b,()=>__probe.friends().online);await b.click('#enterRoom')
  await both(p=>ready(p,()=>partner()?.shown?.visible))
  console.log('Both left and returned, and one changed rooms by a link')
}

try{
  await until(async()=>{try{return (await fetch(local+'/health')).ok}catch{return false}},'local worker',12000)
  browser=await openBrowser()
  await play()
  console.log('Two pages passed in',((performance.now()-start)/1000).toFixed(1),'s')
}catch(e){
  console.error(errors.slice(0,4))
  if(a&&b)await both(async(p,i)=>{
    await shot(p,'failure'+i).catch(()=>{})
    console.log(await inspect(p).catch(()=>null))
  })
  throw e
}finally{
  for(const bot of bots)bot.dispose()
  await browser?.close()
  kill('SIGTERM')
  if(dev.exitCode===null&&!dev.signalCode)await Promise.race([once(dev,'exit'),wait(800)])
  kill('SIGKILL')
  clearTimeout(watchdog)
  await rm(home,{recursive:true,force:true})
}
