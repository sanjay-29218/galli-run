// Loads the online folder the way the internet delivers it: one line of limited speed for all
// requests, with the delay of a phone network, packs that fail or stall, no line at all.
//   GALLI_SITE_DIR=dist/site node scripts/site-check.mjs speed|faults [old.html]
// speed: times and bytes at each step (RATES=40,12 or 4g); with old.html also for a single file.
process.env.GALLI_GPU??='metal'
import {createServer} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
const {openBrowser}=await import('./headless.mjs')
const dir=process.env.GALLI_SITE_DIR||'dist/site',mode=process.argv[2]??'faults',old=process.argv[3]
const index=gzipSync(readFileSync(dir+'/index.html')),single=old&&gzipSync(readFileSync(old),{level:6})
const visits=new Map(),sleep=ms=>new Promise(r=>setTimeout(r,ms))
// Every visit has an address of its own: /<visit>/index.html.
const server=createServer(async(q,r)=>{
  const [,id,...rest]=new URL(q.url,'http://x').pathname.split('/'),v=visits.get(id),path=rest.join('/')
  const end=code=>{r.writeHead(code);r.end()}
  if(!v||!/^[\w./-]*$/.test(path)||path.includes('..'))return end(404)
  // With `mixed` every pack takes its own time, the same for the same seed.
  let h=v.mixed??0;if(v.mixed)for(const c of path)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0
  await sleep(v.delay+(v.mixed&&path.startsWith('packs')?h%1500:0))
  v.asked.push(path)
  if(v.offline){q.socket.destroy();return}
  const fault=v.faults.find(f=>path.includes(f.name)&&(f.times===undefined||f.times-->0))
  if(fault?.kind==='404')return end(404)
  let body,head={'cache-control':'max-age=600'}
  if(!path||path==='index.html'){body=v.old?single:v.next&&v.pages++?v.next:index;Object.assign(head,{'content-type':'text/html; charset=utf-8','content-encoding':'gzip'})}
  else if(existsSync(dir+'/'+path)){body=readFileSync(dir+'/'+path);head['content-type']='application/octet-stream'}
  else return end(404)
  const from=+/bytes=(\d+)-/.exec(q.headers.range??'')?.[1]||0
  if(from){head['content-range']=`bytes ${from}-${body.length-1}/${body.length}`;v.resumed++}
  r.writeHead(from?206:200,{...head,'content-length':body.length-from})
  for(let i=from;i<body.length&&!r.destroyed;i+=16384){
    if(fault?.kind==='stall'&&i>=from+body.length/3){r.on('close',()=>{});return}
    // The whole visit shares one line.
    const part=body.subarray(i,i+16384),now=performance.now()
    v.free=Math.max(now,v.free)+part.length/v.rate/1000
    if(v.free-now>4)await sleep(v.free-now)
    if(v.offline){r.destroy();return}
    r.write(part);v.sent+=part.length
  }
  r.end()
})
server.keepAliveTimeout=60000
await new Promise(f=>server.listen(0,'127.0.0.1',f))
const b=await openBrowser(),root=`http://127.0.0.1:${server.address().port}/`
let bad=0,serial=0
const visit=(rate,o={})=>{const id='v'+serial++,v={id,rate,delay:o.delay??15,old:!!o.old,faults:o.faults??[],sent:0,free:0,asked:[],resumed:0,mixed:o.mixed,next:o.next,pages:0};visits.set(id,v);return v}
async function enter(v,{phone=false,context,init,wait=false}={}){
  const c=context??await b.newContext({viewport:phone?{width:390,height:844}:{width:1200,height:750},hasTouch:phone,isMobile:phone}),p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message+' '+(e.stack||'').split('\n')[1]))
  p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/favicon|Failed to load resource|KHR_parallel_shader_compile extension not/.test(m.text()))errors.push(m.text().slice(0,300))})
  if(phone)await(await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:4})
  if(init)await p.addInitScript(init)
  await p.addInitScript(wait=>{
    const t=window.siteTimes={frames:[]}
    let last,start
    const look=now=>{
      requestAnimationFrame(look)
      const d=document.getElementById('welcome'),g=window.__probe
      if(!t.title&&d?.open&&performance.getEntriesByName('first-contentful-paint').length)t.title=performance.now()
      if(!t.play&&(wait==='early'?d?.open:g&&!wait)){t.play=performance.now();document.getElementById('play').click()}
      if(t.play&&g&&!t.playable&&!d.open){
        const at=g.pose().pos
        if(!start){start=[...at];window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'w'}))}
        else if(Math.hypot(at[0]-start[0],at[1]-start[1])>.001){t.playable=performance.now();window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW',key:'w'}))}
      }
      if(t.playable&&last)t.frames.push([now-last,now])
      last=now
    }
    requestAnimationFrame(look)
  },wait)
  v.t0=performance.now()
  await p.goto(root+v.id+'/?welcome#qa',{waitUntil:'commit'})
  return {p,c,errors,close:()=>c.close()}
}
const until=async(p,what,ms=60000,arg)=>{await p.waitForFunction(what,arg,{timeout:ms,polling:50});}
const street=p=>p.evaluate(()=>({people:window.__probe.people().length,cars:window.__probe.cars().length,parts:performance.getEntriesByType('mark').filter(m=>m.name.startsWith('part:')).map(m=>m.name.slice(5)),state:document.getElementById('mapBtn').disabled}))
// Nothing more on the line for a second and a half.
async function quiet(v,limit=80000){const end=Date.now()+limit;let seen=-1,same=0;while(Date.now()<end&&same<5){same=v.sent===seen?same+1:0;seen=v.sent;await sleep(300)}}
async function speed(name,rate,o){
  const v=visit(rate,o),{p,errors,close}=await enter(v,o),mb=n=>(n/1e6).toFixed(1)
  try{
    await until(p,()=>window.siteTimes.title);const a=v.sent
    await until(p,()=>window.siteTimes.play);const c=v.sent
    await until(p,()=>window.siteTimes.playable);const d=v.sent
    await until(p,()=>window.__probe.people().length&&window.__probe.cars().length)
    const full=await p.evaluate(()=>performance.now())
    await quiet(v)
    if(!o.old)await until(p,small=>performance.getEntriesByName(small?'part:rain':'part:outfits').length,40000,!!o.phone).catch(()=>errors.push('not all parts'))
    const t=await p.evaluate(()=>{const {frames,...t}=window.siteTimes,ms=frames.map(f=>f[0]).sort((a,b)=>b-a);return {...t,worst:ms.slice(0,3).map(Math.round),over50:ms.filter(x=>x>50).length,n:ms.length}})
    console.log([errors.length?'BAD':'ok ',name.padEnd(9),o.old?'old':'new','title',Math.round(t.title),'ms',mb(a),'MB | Play',Math.round(t.play),mb(c),'| playable',Math.round(t.playable),mb(d),'| people+cars',Math.round(full),'| all',mb(v.sent),'MB | longest frames',t.worst.join(' '),'>50ms',t.over50+'/'+t.n].join(' '),errors.slice(0,2).join(' | '))
    if(errors.length)bad++
  }catch(e){bad++;console.log('BAD',name,o.old?'old':'new',e.message.split('\n')[0],errors.slice(0,3).join(' | '))}
  await close()
}
const say=(ok,name,more='')=>{console.log(ok?'ok  ':'FAIL',name,more);if(!ok)bad++}
async function test(name,work){try{await work()}catch(e){say(false,name,e.message.split('\n')[0])}}
// Independent cold starts otherwise compete for the same CPU, GPU and cache.
// TOGETHER=1 still runs the multi-tab stress case.
async function run(jobs){
  if(process.env.TOGETHER)await Promise.all(jobs.map(job=>job()))
  else for(const job of jobs)await job()
}
try{
  if(mode==='speed'){
    const lines=(process.env.RATES||'40,12,4,1.5,4g').split(',')
    const jobs=lines.flatMap(l=>[true,false].filter(o=>!o||single).map(o=>()=>l==='4g'?speed('4G phone',1.2,{phone:true,delay:80,old:o}):speed(l+' MB/s',+l,{old:o})))
    await run(jobs)
  }else{
    const only=process.env.ONLY?.split(','),list={
      async second(){
        const v=visit(40),one=await enter(v);await until(one.p,()=>performance.getEntriesByName('part:outfits').length)
        await quiet(v);const all=v.sent;v.sent=0
        await one.p.close();const again=await enter(v,{context:one.c});await until(again.p,()=>performance.getEntriesByName('part:outfits').length);await sleep(500)
        const s=await street(again.p),t=await again.p.evaluate(()=>window.siteTimes.playable)
        say(v.sent<400000&&s.people&&s.cars&&!again.errors.length,'second visit comes from the store',`${all} bytes, then ${v.sent}; playable after ${Math.round(t)} ms ${again.errors[0]??''}`)
        await again.close()
      },
      async missing(){
        const v=visit(40,{faults:[{name:'M05.',kind:'404'},{name:'fleet-bus',kind:'404',times:2},{name:'F02HD',kind:'404'}]}),{p,errors,close}=await enter(v)
        await until(p,()=>window.__probe?.cars().length&&performance.getEntriesByName('part:places').length)
        await sleep(1500);const s=await street(p)
        say(!s.people&&s.cars&&s.parts.includes('trees')&&s.parts.includes('animals'),'packs that are not there hold back only their part',s.parts.join())
        v.faults=v.faults.filter(f=>f.name!=='M05.');await until(p,()=>window.__probe.people().length,70000)
        say(!errors.length,'and it comes when the pack does, without its finer version',errors.slice(0,2).join(' | '));await close()
      },
      async stalled(){
        const v=visit(40,{faults:[{name:'tree-leaves',kind:'stall',times:2},{name:'city.',kind:'stall',times:1}]}),{p,errors,close}=await enter(v)
        await until(p,()=>window.siteTimes.playable)
        const t=await p.evaluate(()=>window.siteTimes.playable);await until(p,()=>window.__probe.people().length&&window.__probe.cars().length)
        const before=(await street(p)).parts;await until(p,()=>performance.getEntriesByName('part:trees').length)
        say(!before.includes('trees')&&v.resumed===3&&t<20000&&!errors.length,'a stalled pack goes on where it stopped',`map stalled: playable after ${Math.round(t)} ms; ${v.resumed} resumed ${errors[0]??''}`);await close()
      },
      async offline(){
        const v=visit(6),{p,errors,close}=await enter(v);await until(p,()=>window.siteTimes.playable);v.offline=true
        await sleep(6000);const from=await p.evaluate(()=>[...window.__probe.pose().pos]);await p.keyboard.down('w');await sleep(1500);await p.keyboard.up('w')
        const to=await p.evaluate(()=>window.__probe.pose().pos),s=await street(p)
        say(Math.hypot(to[0]-from[0],to[1]-from[1])>2&&!s.state&&!errors.length,'offline after Play the game goes on','parts: '+s.parts.join()+' '+(errors[0]??''))
        v.offline=false;v.rate=40;await p.evaluate(()=>window.dispatchEvent(new Event('online')))
        await until(p,()=>window.__probe.people().length&&window.__probe.cars().length,45000);say(!errors.length,'back online the street fills up',errors[0]??'');await close()
      },
      async wants(){
        const v=visit(40),{p,errors,close}=await enter(v,{init:()=>{window.galliWants=n=>!/HD\.glb|^bikes-|^cars-|materials-hd|courtyards|instruments|animal-/.test(n)}})
        await until(p,()=>performance.getEntriesByName('part:outfits').length);const s=await street(p),wrong=v.asked.filter(n=>/HD\.|bikes-|cars-|materials-hd|courtyards|instruments|animal-/.test(n))
        say(!wrong.length&&s.people&&s.cars&&!errors.length,'what a quality level leaves out is never asked for',wrong.join()+' '+errors.slice(0,2).join(' | '));await close()
      },
      async phone(){
        const v=visit(40),{p,errors,close}=await enter(v,{phone:true});await until(p,()=>performance.getEntriesByName('part:rain').length&&window.__probe.people().length&&window.__probe.cars().length);await quiet(v)
        const wrong=v.asked.filter(n=>/HD\.|bikes-|cars-|materials-hd|courtyards|instruments|fleet-(city|bus)|packs\/hero(Hood|Denim)|place-/.test(n))
        say(!wrong.length&&!errors.length,'a phone asks for nothing it does not use',`${v.sent} bytes ${wrong.join()} ${errors[0]??''}`);await close()
      },
      async mixed(){
        await run([7,1234,99].map(seed=>async()=>{
          const v=visit(40,{mixed:seed}),{p,errors,close}=await enter(v);let late=''
          await until(p,()=>performance.getEntriesByName('part:outfits').length&&window.__probe.people().length&&window.__probe.cars().length).catch(()=>{late='late'})
          if(late)errors.push(await p.evaluate(()=>'after '+Math.round(performance.now())+' ms '+JSON.stringify({title:window.siteTimes.title,play:window.siteTimes.play,playable:window.siteTimes.playable,frames:window.siteTimes.frames.length,cars:window.__probe?.cars().length,waiting:window.galliPacks.names(/./).filter(n=>['waiting','loading'].includes(window.galliPacks.state(n)))})))
          await sleep(500);const s=await street(p);say(!errors.length,'packs in any order, '+seed,s.parts.join()+' '+errors.slice(0,2).join(' | '));await close()
        }))
      },
      async newer(){
        // Published anew while someone is on the title, and while someone plays.
        const next=gzipSync(gunzipSync(index).toString().replaceAll('"M05.glb":["M05.','"M05.glb":["M05-new.'))
        for(const playing of [false,true]){
          const v=visit(40,{faults:[{name:'M05',kind:'404'}],next}),{p,errors,close}=await enter(v,{wait:playing?'early':true})
          const seen=playing?()=>/new version/.test(document.getElementById('toast').textContent):()=>document.documentElement.innerHTML.includes('"M05-new.')
          const right=await until(p,seen).then(()=>true,()=>false);await sleep(5000)
          const same=await p.evaluate(()=>performance.getEntriesByType('navigation')[0].type)
          say(right&&!errors.length&&same===(playing?'navigate':'reload'),playing?'a newer page is announced in play':'a newer page takes over on the title, once',v.asked.filter(n=>!n||n==='index.html').length+' pages, '+same+' '+(errors[0]??''));await close()
        }
      },
      async replaced(){
        const v=visit(40,{faults:[{name:'app.',kind:'404',times:1}]}),{p,errors,close}=await enter(v);await until(p,()=>window.siteTimes?.playable)
        say(v.asked.filter(n=>!n||n==='index.html').length>=2,'a page older than its packs is fetched afresh',errors[0]??'');await close()
      }
    }
    await run(Object.entries(list).filter(([n])=>!only||only.includes(n)).map(([n,f])=>()=>test(n,f)))
  }
}finally{await b.close();server.closeAllConnections();server.close()}
process.exitCode=bad?1:0
