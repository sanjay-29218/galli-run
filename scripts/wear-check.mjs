// Clothes between friends: the real room (server/src/index.js) and the real client, joined by
// stand-in sockets inside this process. No server is started; net-check.mjs has the same over a line.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {toWire,combinations} from '../src/characters/profile.js'
registerHooks({resolve:(name,context,next)=>name==='cloudflare:workers'?
  {url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env}}',shortCircuit:true}:next(name,context)})
const {Room}=await import('../server/src/index.js')
const {createNet}=await import('../src/net/client.js')

const make=async()=>{
  const waiting=[]
  // The room's end of a line; what is attached to it must survive as plain data, as in the cloud.
  class End{
    constructor(){this.out=[]}
    send(d){this.closed||this.peer.heard(d)}
    close(code){this.closed=code??1000;this.peer.gone?.(this.closed)}
    accept(){}
    serializeAttachment(m){this.kept=JSON.stringify(m,(k,v)=>v instanceof ArrayBuffer?null:v)}
    deserializeAttachment(){return this.kept?JSON.parse(this.kept):null}
  }
  const sockets=[]
  globalThis.WebSocketPair=class{constructor(){const end=new End();end.peer={};waiting.push(end);this[0]=end.peer;this[1]=end}}
  globalThis.Response=class{}
  const ctx={getWebSockets:()=>sockets.filter(s=>!s.closed),acceptWebSocket:s=>sockets.push(s),storage:{setAlarm(){},deleteAlarm(){}}}
  let room=new Room(ctx,{})
  return {ctx,sleep(){room=new Room(ctx,{})},room:()=>room,
    dial(query){room.fetch({url:'http://x/room/abcdefghij'+query});const end=waiting.pop();return end}}
}
const place=await make()
function raw(query,name){
  const end=place.dial(query),heard=[]
  end.peer.heard=d=>typeof d==='string'&&heard.push(JSON.parse(d))
  const say=o=>place.room().webSocketMessage(end,JSON.stringify(o))
  say({t:'hi',v:1,name,look:'hero'})
  return {end,heard,say,last:t=>heard.findLast(e=>e.t===t)}
}
const old=raw('?fleet=1','Asha'),a=raw('?fleet=1&wear=1','Bina')
assert.equal(old.last('you').wear,undefined);assert.equal(a.last('you').wear,1)
a.say({t:'wear',n:37})
assert.deepEqual(old.last('wear'),{t:'wear',id:a.last('you').id,n:37})
// Whoever comes later is told at the door, also after the room has slept.
place.sleep()
const late=raw('?fleet=1&wear=1','Chandra')
assert.equal(late.last('you').players.find(p=>p.name==='Bina').wear,37)
for(const n of [-1,512,1.5,'3',null]){const bad=raw('?wear=1','Dil');bad.say({t:'wear',n});assert.equal(bad.end.closed,4002,'refuses '+n)}
const extra=raw('?wear=1','Dil');extra.say({t:'wear',n:1,x:2});assert.equal(extra.end.closed,4002)

// Style needs explicit negotiation. The move and clothing protocols stay intact.
const custom=raw('?style=1&wear=1','Nima'),last=toWire(combinations-1)
assert.equal(old.last('you').style,undefined)
assert.equal(custom.last('you').style,1)
custom.say({t:'style',n:last})
assert.equal(old.last('style').n,last)
place.sleep()
const visitor=raw('?style=1','Rana')
assert.equal(visitor.last('you').players.find(p=>p.name==='Nima').style,last)
assert.equal(visitor.last('you').players.find(p=>p.name==='Nima').look,'hero')
const switched=toWire(combinations-1,'heroHood')
assert.equal(switched.length,5)
custom.say({t:'style',n:switched})
assert.equal(visitor.last('style').n,switched)
place.sleep()
const next=raw('?style=1','Rekha')
assert.equal(next.last('you').players.find(p=>p.name==='Nima').look,'heroHood')
for(const n of ['0000','-----',42,'xxyy!']){
  const bad=raw('?style=1','Test');bad.say({t:'style',n});assert.equal(bad.end.closed,4002)
}

// The client of the game on both kinds of room.
for(const knows of [true,false]){
  const sent=[]
  let socket
  globalThis.location??={hash:'',search:''}
  globalThis.WebSocket=class{
    static OPEN=1
    constructor(url){this.url=url;this.readyState=1;socket=this;setTimeout(()=>this.onopen?.())}
    send(d){if(typeof d!=='string')return;const e=JSON.parse(d);sent.push(e)
      if(e.t==='hi')setTimeout(()=>this.onmessage({data:JSON.stringify({t:'you',id:2,fleet:1,...knows&&{wear:1,style:1},players:[{id:1,name:'Asha',look:'hero',wear:9},{id:3,name:'Old',look:'hero'}],sky:null})}))}
    close(){this.readyState=3}
  }
  const net=createNet({server:'ws://nowhere',name:'Luna',look:'hero',now:()=>performance.now()})
  assert.ok(await net.join('abcdefghij'));assert.match(socket.url,/wear=1/)
  assert.equal(net.players.get(1).wear,9);assert.equal(net.players.get(3).wear,0)
  net.wear(5);net.wear(5);net.wear(6)
  assert.deepEqual(sent.filter(e=>e.t==='wear').map(e=>e.n),knows?[5,6]:[],'an old room never hears the word')
  socket.onmessage({data:JSON.stringify({t:'wear',id:1,n:12})});assert.equal(net.players.get(1).wear,12)
  socket.onmessage({data:JSON.stringify({t:'wear',id:1,n:9999})});assert.equal(net.players.get(1).wear,12)
  net.style(0);net.style(0);net.style(combinations-1)
  assert.deepEqual(sent.filter(e=>e.t==='style').map(e=>e.n),knows?['00000',last]:[])
  socket.onmessage({data:JSON.stringify({t:'style',id:1,n:last})})
  assert.equal(net.players.get(1).style,combinations-1)
  net.style(combinations-1,'heroHood')
  assert.deepEqual(sent.filter(e=>e.t==='style').map(e=>e.n),knows?['00000',last,switched]:[])
  socket.onmessage({data:JSON.stringify({t:'style',id:1,n:switched})})
  assert.equal(net.players.get(1).look,'heroHood')
  assert.equal(net.players.get(1).style,combinations-1)
  net.dispose()
}
console.log('Wear check passed: relay, late friends, a room that slept, wrong numbers, old rooms and pages')
process.exit(0)
