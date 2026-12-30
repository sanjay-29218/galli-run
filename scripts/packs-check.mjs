// The packs of the single file, without a browser: what comes before Play stays reachable and
// nothing waits for ever. node scripts/packs-check.mjs
import assert from 'node:assert/strict'
const tags=new Map([['b.glb',{nextSibling:1}],['x.webp',{nextSibling:null}]])
globalThis.document={readyState:'loading',addEventListener(){},getElementById:id=>{const t=tags.get(id.slice(2));return t&&{...t,remove(){tags.delete(id.slice(2))}}},querySelectorAll:()=>[]}
const {pagePacks}=await import('../src/packs.js')
const names=['male.glb','city','b.glb','x.webp','late.glb'],p=pagePacks(n=>{tags.delete(n);return new Uint8Array([1])},names)
assert(!p.ready('male.glb'));p.arrived('male.glb',new Uint8Array([7]));p.arrived('city',new Uint8Array(9))
assert(p.ready('male.glb')&&p.has('male.glb')&&!p.trouble('male.glb')&&p.ready('city'));assert.equal((await p.request('male.glb'))[0],7);assert.equal(await p.request('city'),null)
assert(p.ready('b.glb')&&!p.ready('x.webp')&&p.has('late.glb')&&!p.trouble('late.glb'))
await p.request('b.glb');assert(p.ready('b.glb'));document.readyState='complete'
assert(p.ready('x.webp')&&p.trouble('late.glb'));assert.equal(await p.request('late.glb'),null);assert(!p.has('unknown'))
globalThis.galliWants=n=>n!=='x.webp';assert(!p.has('x.webp'));assert.equal(await p.request('x.webp'),null);console.log('page packs OK')

// The online folder: a pack whose last bytes came just before the line went quiet, one the server
// has nothing more to send of, and a level's refusal that is taken back.
{
  const {filePacks}=await import('../src/packs.js')
  globalThis.document.baseURI='http://x/';globalThis.addEventListener=globalThis.removeEventListener=()=>{};delete globalThis.galliWants
  const soon=globalThis.setTimeout;globalThis.setTimeout=(f,ms,...a)=>soon(f,ms>=15000?ms:ms/100,...a)
  const calls=[],gone=[],full=new Uint8Array([1,2,3,4])
  const body=(parts,error)=>({getReader:()=>({read:async()=>{if(parts.length)return {value:parts.shift()};if(error)throw Error('quiet');return {done:true}}})})
  globalThis.fetch=async(url,{headers})=>{
    const name=url.split('/').pop(),n=calls.filter(c=>c[0]===name).length;calls.push([name,headers.range])
    if(name==='whole')return {ok:true,status:200,body:body([full],true)}
    if(name==='past')return n===0?{ok:true,status:200,body:body([full.slice(0,2)],true)}:n===1?{ok:false,status:416}:{ok:true,status:200,body:body([full])}
    return n<2?{ok:false,status:404}:{ok:true,status:200,body:body([full])}
  }
  const p=filePacks({whole:['whole',4],past:['past',4],late:['late',4],'x-near':['x-near',4]},{gone:(...a)=>gone.push(a)});p.open()
  assert.deepEqual([...await p.request('whole')],[1,2,3,4]);assert.equal(calls.filter(c=>c[0]==='whole').length,1)
  assert.deepEqual([...await p.request('past')],[1,2,3,4]);assert.deepEqual(calls.filter(c=>c[0]==='past').map(c=>c[1]),[undefined,'bytes=2-',undefined])
  assert.equal((await p.request('late')).length,4);assert.deepEqual(gone,[['late',false,1],['late',false,2]]);assert.equal(p.bytes.done,12)
  const {inParts}=await import('../src/parts.js');performance.mark??=()=>{}
  globalThis.galliWants=n=>n!=='x-near'
  const {part,run}=inParts(async()=>{},p);let ran=0;part('cars',{extra:['x-near']},()=>ran++);await run();assert.equal(ran,1)
  delete globalThis.galliWants;assert(p.has('x-near'),'refused by a level is not given up on');assert.equal((await p.request('x-near')).length,4)
  globalThis.setTimeout=soon
  // Hold both the only game lane and the first photo. A second photo waits,
  // but the next urgent pack can run even while the first photo is stuck.
  const order=[],finish={}
  globalThis.fetch=url=>new Promise(resolve=>{
    const name=url.split('/').pop()
    order.push(name);finish[name]=()=>resolve({ok:true,status:200,body:body([full],false)})
  })
  const one='lobby-scene-a',two='lobby-scene-b'
  const q=filePacks(Object.fromEntries(['city','art',one,two].map(n=>[n,[n,4]])),{lanes:1})
  const city=q.request('city',0),art=q.request('art',0),a=q.request(one),b=q.request(two)
  const tick=()=>new Promise(resolve=>setImmediate(resolve))
  await tick();assert.deepEqual(order,['city',one])
  finish.city();await city;await tick();assert.deepEqual(order,['city',one,'art'])
  assert.equal(q.received('city'),4);assert.equal(q.received(one),0)
  finish.art();finish[one]();await Promise.all([art,a]);await tick()
  assert.equal(order.at(-1),two);finish[two]();await b
  // The player model waits for the hair before the city opens the other packs.
  const early=filePacks(Object.fromEntries(['haircuts','cars'].map(n=>[n,[n,4]])))
  early.request('haircuts');early.request('cars');await tick()
  assert(order.includes('haircuts'),'the hair comes before open()');assert(!order.includes('cars'))
  finish.haircuts();await tick();early.cancel()
  // A slow cache lookup may finish after the destination changed.
  let release,looking
  globalThis.caches={open:async()=>({match:()=>new Promise(r=>{release=r;looking=true})})}
  const stopped=filePacks({city:['old-city',4]})
  stopped.request('city',0)
  await tick();assert(looking)
  stopped.cancel();release();await tick()
  assert(!order.includes('old-city'))
  delete globalThis.caches
  console.log('online packs OK')
}

// Lines that are slow, stuck or both, on a clock that runs a hundred times faster.
{
  const {filePacks}=await import('../src/packs.js'),{setTimeout:st,setInterval:si}=globalThis,now=performance.now.bind(performance),k=100
  globalThis.setTimeout=(f,ms=0,...a)=>st(f,ms/k,...a);globalThis.setInterval=(f,ms,...a)=>si(f,ms/k,...a);performance.now=()=>now()*k
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),asked=[]
  // `send(name, n)` gives the pieces of the n-th answer: [wait before it, bytes].
  const serve=send=>{globalThis.fetch=async(url,{signal})=>{
    const name=url.split('/').pop(),n=asked.filter(a=>a[0]===name).length;asked.push([name,performance.now()])
    const pieces=send(name,n),stop=new Promise((_,no)=>signal.addEventListener('abort',()=>no(Error('aborted'))));stop.catch(()=>{})
    return {ok:true,status:200,body:{getReader:()=>({read:()=>Promise.race([stop,(async()=>{
      const p=pieces.shift();if(!p)return {done:true}
      await (typeof p[0]==='function'?p[0]():sleep(p[0]));return {value:new Uint8Array(p[1])}
    })()])})}}
  }}
  // Six files share 30 KB a second: up to seven seconds pass between two pieces of one of them.
  let free=0
  const line=()=>{free=Math.max(free,performance.now())+32768/30;return sleep(free-performance.now())}
  serve(()=>Array.from({length:6},()=>[line,32768]))
  const six=Object.fromEntries('abcdef'.split('').map(n=>[n,[n,196608]])),p=filePacks(six);p.open()
  await Promise.all(Object.keys(six).map(n=>p.request(n)))
  assert.equal(asked.length,6,'a slow line is not asked twice: '+asked.length)
  // One stuck file on a good line is asked for again soon.
  asked.length=0
  serve((name,n)=>name==='stuck'&&!n?[[0,100],[()=>new Promise(()=>{}),1]]:name==='stuck'?[[0,1000]]:Array.from({length:40},()=>[300,300000]))
  const q=filePacks({flow:['flow',12e6],stuck:['stuck',1000]});q.open();q.request('flow');await q.request('stuck')
  const again=asked.filter(a=>a[0]==='stuck').map(a=>a[1]);assert.equal(again.length,2);assert(again[1]-again[0]<9000,'asked again after '+(again[1]-again[0]))
  // A server that always begins anew, and a long gap in the middle: more patience each time.
  asked.length=0
  serve(()=>[[0,600],[20000,400]])
  await filePacks({gap:['gap',1000]}).request('gap',0);assert(asked.length<=5,'asked '+asked.length+' times')
  Object.assign(globalThis,{setTimeout:st,setInterval:si});performance.now=now;console.log('slow and stuck lines OK')
}
