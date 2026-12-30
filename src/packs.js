// Every piece of data the game loads goes through here, whether it lies in the page itself (the
// single file) or beside it as a file of its own (the online folder, scripts/build.mjs).
//   request(name, priority)  bytes as packed, or null when this device does without it
//   has(name)                part of this build, meant for this device and not given up on
//   names(pattern)           those of them that match, so that a new file needs no new code
//   drop(name)               go on without it until the next visit
//   state(name)              'none' unknown, 'left' not asked for, 'waiting', 'loading', 'ready', 'skipped'
//   ready(name), trouble(name)  arrived; failed or stalled at least once and still being tried
//   change()                 resolves at the next arrival or failure
//   forget(name)             the bytes have been turned into something else and may go
//   ahead(names, priority)   fetch what will be needed soon (nothing to do in the single file)
//   bytes                    {done, total} of what has been asked for
//   received(name)           bytes received for an online pack, including partial downloads
// Lower numbers come first. Only priority 0, feedback and lobby pictures may arrive before open().
// A quality level leaves packs out through globalThis.galliWants?.(name): false means never.
// A file that has gone quiet is asked for again after five seconds: one stuck request must not
// hold the city back. Each further try gets more time, because not every server can go on from
// the middle, and so do a file that is mostly here and a line that is slow as a whole.
const URGENT=0,STALL=[5000,8000,15000,30000,60000],PATIENT=15000,SLOW=200,WAITS=[1,2,4,8,15,30,60]
const early=/^(lobby-|feedback$)/
const scene=/^lobby-scene-/
// What a name is worth when the caller does not say.
export function rank(name){
  if(scene.test(name))return 3
  // The first player waits for the hair, and the city for the player: later it would never come.
  if(name==='haircuts')return URGENT
  if(name==='feedback')return .5
  if(/^lobby-(card|hour|sky|face)/.test(name))return 1
  if(/^(map-book|place-small)/.test(name))return 2
  if(/^(foley|voices)/.test(name))return 5
  if(name==='sounds-town')return 4.25
  if(name==='sounds-drive')return 4.45
  if(/^materials-hd/.test(name))return 7
  return name==='field-credits'?9:6
}
const dropped=new Set()
export const wanted=name=>!dropped.has(name)&&globalThis.galliWants?.(name)!==false
function drop(name){dropped.add(name);document.getElementById('p-'+name)?.remove()}

// Code that looks for a pack by its tag finds none for what this device leaves out.
function prune(){
  for(const el of document.querySelectorAll('body>[id^="p-"]'))if(!wanted(el.id.slice(2)))drop(el.id.slice(2))
}
function board(){
  let tell,next=new Promise(r=>tell=r)
  return {change:()=>next,tell(){const old=tell;next=new Promise(r=>tell=r);old()}}
}

// The single file: everything is in the page or still on its way in with it.
export function pagePacks(take,all){
  const done=new Map(),asked=new Map(),news=board()
  const whole=()=>document.readyState!=='loading'
  // `all` names what the page holds: while it is still coming in, a pack not seen yet will follow.
  const known=new Set(all),has=name=>known.has(name)&&wanted(name)
  if(!whole())document.addEventListener('DOMContentLoaded',news.tell,{once:true})
  const ready=name=>{
    if(done.has(name))return true
    const el=document.getElementById('p-'+name)
    // Over the internet a tag can be there with only part of its text; the next one shows it is whole.
    return !!el&&(!!el.nextSibling||whole())
  }
  return {
    bytes:{done:0,total:0},change:news.change,has,ready,drop,names:pattern=>all.filter(n=>pattern.test(n)&&has(n)),
    trouble:name=>whole()&&!ready(name),
    state:name=>done.has(name)?'ready':!wanted(name)?'skipped':ready(name)?'left':whole()?'none':'waiting',
    request(name){
      if(asked.has(name))return asked.get(name)
      const job=(async()=>{
        if(!wanted(name))return null
        while(!ready(name)){
          if(whole())return null
          await Promise.race([news.change(),new Promise(r=>setTimeout(r,250))])
        }
        const data=take(name)
        done.set(name,1);news.tell()
        return data
      })()
      asked.set(name,job)
      return job
    },
    // The page hands over what comes before Play. Models and pictures can still be asked for again.
    arrived(name,data){done.set(name,1);asked.set(name,Promise.resolve(/\.(glb|webp)$/.test(name)?data:null));news.tell()},
    forget(){},ahead(){},open(){},tidy(){},prune
  }
}

// The online folder. `list` is {name: [file, bytes]}.
export function filePacks(list,{base='packs/',lanes=6,cacheName='galli-run-packs',gone}={}){
  const jobs=new Map(),news=board(),bytes={done:0,total:0}
  let stopped=false,opened=false,active=0,urgent=0,came=0,since=0,preview=false
  // Bytes a millisecond over all files together, which is kilobytes a second.
  const slow=()=>came/(performance.now()-since+1)<SLOW
  // No store in private windows or on plain http: the browser's own cache has to do then.
  const store=globalThis.caches?caches.open(cacheName).catch(()=>null):Promise.resolve(null)
  const url=name=>new URL(base+list[name][0],document.baseURI).href
  const sleep=ms=>new Promise(r=>{
    const back=()=>{clearTimeout(t);removeEventListener('online',back);r()},t=setTimeout(back,ms)
    addEventListener('online',back)
  })
  async function kept(name){
    try{
      const hit=await (await store)?.match(url(name))/*two*/??await globalThis.caches?.match(url(name))/*one*/
      const data=hit&&new Uint8Array(await hit.arrayBuffer())
      return data?.length===list[name][1]?data:null
    }catch{return null}
  }
  async function keep(name,data){
    try{await (await store)?.put(url(name),new Response(data,{headers:{'content-type':'application/octet-stream'}}))}catch{}
  }
  // Goes on where the last try stopped, if the server can.
  async function fetchInto(job){
    const {name}=job,size=list[name][1],stop=new AbortController()
    // Everything had come before the line went quiet.
    if(job.data&&job.got===size)return job.data
    since||=performance.now()
    let heard=performance.now()
    const timer=setInterval(()=>{
      const time=STALL[Math.min(job.tries,STALL.length-1)]
      if(performance.now()-heard>(job.got>size/2||slow()?Math.max(PATIENT,time):time))stop.abort()
    },500)
    try{
      const from=job.got,saves=!!await store
      if(stopped)return
      job.stop=stop
      const reply=await fetch(url(name),{signal:stop.signal,cache:saves?'no-store':'default',priority:job.priority?'low':'high',
        headers:from?{range:'bytes='+from+'-'}:{}})
      // Nothing left to send from there: begin again.
      if(reply.status===416){bytes.done-=job.got;job.got=0}
      if(!reply.ok){job.missing=reply.status===404||reply.status===410;throw Error(reply.status+' '+name)}
      job.missing=false
      if(from&&reply.status!==206){bytes.done-=job.got;job.got=0}
      job.data??=new Uint8Array(size)
      const reader=reply.body.getReader()
      for(;;){
        const {done,value}=await reader.read()
        if(done)break
        heard=performance.now();came+=value.length
        if(job.got+value.length>size){bytes.done-=job.got;job.got=0;throw Error('Too long: '+name)}
        job.data.set(value,job.got);job.got+=value.length;bytes.done+=value.length
      }
      if(job.got!==size)throw Error('Broke off: '+name)
      return job.data
    }finally{clearInterval(timer);delete job.stop}
  }
  async function run(job){
    // One low-priority photograph can travel alongside the city. It never
    // occupies a game lane, even if the connection stalls on that picture.
    const photo=scene.test(job.name)
    if(photo)preview=true
    else active++
    job.state='loading'
    if(!job.priority)urgent++
    const release=()=>{
      if(photo)preview=false
      else active--
      if(!job.priority)urgent--
      turn()
    }
    let data=job.tries?null:await kept(job.name)
    if(stopped)return // The player switched cities during the cache lookup.
    if(data){job.got=data.length;bytes.done+=data.length;job.kept=true}
    else try{data=await fetchInto(job)}catch(error){
      if(stopped)return
      if(photo){job.state='skipped';delete job.data;job.done(null);news.tell();release();return}
      job.tries++;job.state='waiting';job.pause=true;news.tell();release()
      if(job.missing)gone?.(job.name,job.priority===URGENT,job.tries)
      await sleep(1000*WAITS[Math.min(job.tries,WAITS.length)-1]*(.8+Math.random()*.4))
      job.pause=false;turn();return
    }
    if(stopped)return
    job.state='ready';delete job.data
    if(!job.kept)keep(job.name,data)
    job.done(data);news.tell();release()
  }
  function turn(){
    while(!stopped&&(active<lanes||!preview)){
      let next
      for(const job of jobs.values()){
        if(job.state!=='waiting'||job.pause)continue
        if(scene.test(job.name)){
          if(preview)continue
        }else if(active>=lanes||job.priority>URGENT&&(urgent||!opened&&!early.test(job.name)))continue
        if(!next||job.priority<next.priority)next=job
      }
      if(!next)return
      run(next)
    }
  }
  const packs={
    cancel(){stopped=true;for(const j of jobs.values())j.stop?.abort()},
    bytes,change:news.change,received:name=>jobs.get(name)?.got??0,
    has:name=>name in list&&wanted(name),drop,
    names:pattern=>Object.keys(list).filter(n=>pattern.test(n)&&packs.has(n)),
    ready:name=>jobs.get(name)?.state==='ready',
    trouble:name=>!(name in list)||!!jobs.get(name)?.tries&&jobs.get(name).state!=='ready',
    state:name=>!(name in list)?'none':!wanted(name)?'skipped':jobs.get(name)?.state??'left',
    request(name,priority=rank(name)){
      const old=jobs.get(name)
      // Given up on or not for this device: never keep the caller waiting.
      if(!packs.has(name)&&!packs.ready(name))return Promise.resolve(null)
      if(old&&!old.used){if(old.state!=='ready'&&priority<old.priority&&old.state!=='loading'){old.priority=priority;turn()}return old.promise}
      const job={name,priority,state:'waiting',tries:0,got:0}
      job.promise=new Promise(r=>job.done=r)
      jobs.set(name,job);bytes.total+=list[name][1]
      // Callers in the same breath are sorted before the first of them starts.
      queueMicrotask(turn)
      return job.promise
    },
    // Lets go of the bytes once they have been turned into something else. Asked again, the
    // pack comes back out of the browser's store.
    forget(name){
      const job=jobs.get(name)
      if(job?.state==='ready'){job.used=true;delete job.promise}
    },
    // Fetches before anyone needs them. The single file has them already.
    ahead(names,priority){for(const n of names)if(packs.has(n))packs.request(n,priority)},
    get opened(){return opened},
    open(){opened=true;turn()},
    prune,
    // Older versions of the packs go when a newer page has everything it needs.
    async tidy(){
      try{
        const box=await store,now=new Set(Object.keys(list).map(url))
        for(const q of await box?.keys()??[])if(!now.has(q.url))await box.delete(q)
      }catch{}
    }
  }
  return packs
}
