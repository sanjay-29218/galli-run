import {DurableObject} from 'cloudflare:workers'
import {CAPACITY,MAX_BYTES,VERSION,decode,legacyFrame,validRoom,validName,validLook,validSay,validSky} from '../../src/net/wire.js'

const silence=40000, utf8=new TextEncoder()
function allowed(origin){
  if(origin==='null'||origin==='https://sanjay-29218.github.io'||origin==='https://gallirun.pages.dev')return true
  const match=/^http:\/\/(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/.exec(origin)
  return !!match&&(!match[1]||Number(match[1])<=65535)
}

export default {
  async fetch(request,env){
    const {pathname}=new URL(request.url)
    if(request.method!=='GET')return new Response(null,{status:405})
    if(pathname==='/health')return Response.json({ok:true})
    const room=pathname.slice(6)
    if(!pathname.startsWith('/room/')||!validRoom(room))return new Response(null,{status:404})
    if(!allowed(request.headers.get('Origin')))return new Response(null,{status:403})
    if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response(null,{status:426})
    // Cloudflare can fail to reach a room for a moment, mostly a new one. A fresh stub gets another way in.
    for(let i=0;;i++){
      try{return await env.ROOMS.getByName(room).fetch(request)}
      catch(error){
        if(i===4)return new Response(null,{status:503})
        await scheduler.wait(150*2**i)
      }
    }
  }
}

export class Room extends DurableObject{
  constructor(ctx,env){
    super(ctx,env)
    this.members=new Map()
    this.sky=null
    for(const ws of ctx.getWebSockets()){
      const member=ws.deserializeAttachment()
      if(!member)continue
      this.members.set(ws,member)
      if(member.sky)this.sky=member.sky
    }
  }

  fetch(request){
    const [client,ws]=Object.values(new WebSocketPair())
    if(this.members.size>=CAPACITY){
      ws.accept()
      ws.close(4001,'Room full')
    }else{
      this.ctx.acceptWebSocket(ws)
      const used=new Set([...this.members.values()].map(m=>m.id))
      let id=1
      while(used.has(id))id++
      const params=new URL(request.url).searchParams,fleet=params.get('fleet')==='1'
      const member={id,fleet,swim:fleet&&params.get('swim')==='1',last:Date.now(),times:[],player:null,frame:null,sky:this.sky}
      this.members.set(ws,member)
      ws.serializeAttachment(member)
      if(this.members.size===1)this.ctx.storage.setAlarm(member.last+silence)
    }
    return new Response(null,{status:101,webSocket:client})
  }

  broadcast(except,data){
    let legacy,gestures
    for(const [ws,m] of this.members)if(ws!==except&&m.player){
      // A socket that is just closing throws; its own close event removes it.
      try{ws.send(m.swim?data:m.fleet?gestures??=legacyFrame(data,true):legacy??=legacyFrame(data))}catch{}
    }
  }

  remove(ws,code){
    const m=this.members.get(ws)
    if(!m)return
    this.members.delete(ws)
    ws.serializeAttachment(null)
    if(code)ws.close(code)
    if(m.player)this.broadcast(ws,JSON.stringify({t:'out',id:m.id}))
    if(!this.members.size){
      this.sky=null
      this.ctx.storage.deleteAlarm()
    }
  }
  webSocketClose(ws){this.remove(ws,1000)}
  webSocketError(ws){this.remove(ws)}

  // One durable wake-up for the room, never a JS timer or a write per frame.
  alarm(){
    const now=Date.now()
    let next=Infinity
    for(const [ws,m] of this.members){
      if(m.last+silence<=now)this.remove(ws,4000)
      else next=Math.min(next,m.last+silence)
    }
    if(next!==Infinity)this.ctx.storage.setAlarm(next)
  }

  webSocketMessage(ws,data){
    const m=this.members.get(ws)
    if(!m)return
    const now=Date.now(),id=m.id,bad=()=>this.remove(ws,4002)
    if(now-m.last>=silence)return this.remove(ws,4000)
    m.times=m.times.filter(time=>now-time<1000)
    m.times.push(now)
    if(m.times.length>=40)return bad()
    const drop=m.times.length>15
    let message
    if(typeof data!=='string'){
      if(!m.player||!decode(data))return bad()
      if(!drop){
        const bytes=new Uint8Array(data.byteLength+1)
        bytes[0]=id
        bytes.set(new Uint8Array(data),1)
        m.frame=message=bytes.buffer
      }
    }else{
      if(data.length>MAX_BYTES||utf8.encode(data).length>MAX_BYTES)return bad()
      let event
      try{event=JSON.parse(data)}catch{return bad()}
      if(!event||typeof event!=='object')return bad()
      const {t,v,name,look,n,hour,weather}=event,keys=Object.keys(event).length
      if(!m.player){
        if(t!=='hi'||keys!==4||!Number.isInteger(v)||!validName(name)||!validLook(look))return bad()
        if(v!==VERSION)return this.remove(ws,4003)
        const others=[...this.members.values()].filter(p=>p.player)
        ws.send(JSON.stringify({t:'you',id,...m.fleet&&{fleet:1},...m.swim&&{swim:1},players:others.map(p=>p.player),sky:this.sky}))
        for(const p of others)if(p.frame)ws.send(m.swim?p.frame:legacyFrame(p.frame,m.fleet))
        m.player={id,name,look}
        message=JSON.stringify({t:'in',...m.player})
      }else if(t==='say'&&keys===2&&validSay(n)){
        message=JSON.stringify({t,id,n})
      }else if(t==='sky'&&keys===3&&validSky(event)){
        if(!drop){
          this.sky={hour,weather}
          for(const [peer,p] of this.members){
            p.sky=this.sky
            if(peer!==ws)peer.serializeAttachment(p)
          }
          message=JSON.stringify({t,id,hour,weather})
        }
      }else return bad()
    }
    if(!drop)m.last=now
    ws.serializeAttachment(m)
    if(!drop)this.broadcast(ws,message)
  }
}
