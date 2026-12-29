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
  globalThis.setTimeout=soon;console.log('online packs OK')
}
