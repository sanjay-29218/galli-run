import {DurableObject} from 'cloudflare:workers'
import {mediaStore,mediaType} from './media.js'
import {inboxPage,loginPage} from './page.js'

const HOUR=36e5,DAY=24*HOUR,PER_HOUR=5,PER_DAY=20,WRONG_HOUR=5,WRONG_ALL=100
const TEXT=1000,FACTS=9000,PICTURE=2e6,CLIP=4e6,SESSION=14*DAY
// The database may hold 1 GB on the free plan. Stop before that.
const FULL=9e8
const utf8=new TextEncoder()

// The game's two addresses, exactly: names that only look like them are refused.
// 'null' is the game opened as a file.
const homes=['null','https://sanjay-29218.github.io','https://gallirun.pages.dev']
function allowed(origin){
  if(homes.includes(origin))return true
  const match=/^http:\/\/(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/.exec(origin)
  return !!match&&(!match[1]||Number(match[1])<=65535)
}
const say=(status,text='',headers)=>new Response(text||null,{status,headers})

export default {
  async fetch(request,env){
    const {pathname,origin:own}=new URL(request.url),origin=request.headers.get('Origin'),post=request.method==='POST'
    if(pathname==='/health')return Response.json({ok:true})
    // Whatever can be refused without the store is refused here.
    if(pathname==='/send'){
      if(!post)return say(405)
      if(!allowed(origin))return say(403)
      const size=request.headers.get('Content-Length')
      const answer=size===null?say(411):+size>4+FACTS+CLIP?say(413):await env.INBOX.getByName('inbox').fetch(request)
      const headers=new Headers(answer.headers)
      headers.set('Access-Control-Allow-Origin',origin)
      headers.set('Vary','Origin')
      return new Response(answer.body,{status:answer.status,headers})
    }
    if(pathname!=='/inbox'&&!pathname.startsWith('/inbox/'))return say(404)
    if(post?origin!==own:request.method!=='GET')return say(post?403:405)
    if(post&&!(+(request.headers.get('Content-Length')??Infinity)<=2000))return say(413)
    return env.INBOX.getByName('inbox').fetch(request)
  }
}

const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('')
async function sign(secret,text){
  const key=await crypto.subtle.importKey('raw',utf8.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  return hex(await crypto.subtle.sign('HMAC',key,utf8.encode(text)))
}
// Both sides are hashed first, so neither time nor length tells anything.
async function same(a,b){
  const [x,y]=await Promise.all([a,b].map(v=>crypto.subtle.digest('SHA-256',utf8.encode(v))))
  return crypto.subtle.timingSafeEqual(x,y)
}
// One household has one IPv4 address, or one IPv6 network of 64 bits.
function household(address){
  if(!address?.includes(':'))return address||'unknown'
  const [head,tail]=address.toLowerCase().split('::'),front=head.split(':').filter(Boolean),back=tail?.split(':').filter(Boolean)??[]
  const all=tail===undefined?front:[...front,...Array(Math.max(0,8-front.length-back.length)).fill('0'),...back]
  return all.slice(0,4).map(p=>p.replace(/^0+(?=.)/,'')).join(':')
}
const line=(value,most)=>typeof value==='string'?value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu,' ').trim().slice(0,most):''
const metres=v=>Number.isFinite(v)&&Math.abs(v)<1e6?Math.round(v):null

function read(body){
  if(body.length<6)return null
  const size=new DataView(body.buffer).getUint32(0,true)
  if(size>FACTS||4+size>body.length)return null
  let facts
  try{facts=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body.subarray(4,4+size)))}catch{return null}
  const {kind,text}=facts??{}
  if(!['problem','idea','praise'].includes(kind)||typeof text!=='string'||!text.trim()||text.length>TEXT)return null
  return {kind,media:body.slice(4+size),
    text:text.replace(/\r\n?/g,'\n').replace(/[\0-\x08\x0b-\x1f\x7f]/g,'').trim(),
    who:line(facts.who,80),place:line(facts.place,80),level:line(facts.level,20),
    x:metres(facts.x),z:metres(facts.z)}
}

const guard="default-src 'none'; base-uri 'none'; frame-ancestors 'none'"
const shut={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin',
  'Cross-Origin-Resource-Policy':'same-origin','X-Robots-Tag':'noindex','Strict-Transport-Security':'max-age=31536000'}
function html(make,status=200){
  const nonce=hex(crypto.getRandomValues(new Uint8Array(16)))
  return new Response(make(nonce),{status,headers:{...shut,'Content-Type':'text/html; charset=utf-8',
    'Content-Security-Policy':`${guard}; form-action 'self'; img-src 'self'; media-src 'self'; style-src 'nonce-${nonce}'`}})
}
const back=(to='/inbox',cookie)=>new Response(null,{status:303,headers:{...shut,Location:to,...cookie&&{'Set-Cookie':cookie}}})
const cookie=(value,seconds)=>`__Host-inbox=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`

export class Inbox extends DurableObject{
  constructor(ctx,env){
    super(ctx,env)
    const sql=this.sql=ctx.storage.sql
    sql.exec(`
      CREATE TABLE IF NOT EXISTS message(id INTEGER PRIMARY KEY AUTOINCREMENT,ticket TEXT UNIQUE,at INTEGER,kind TEXT,text TEXT,
        who TEXT,place TEXT,x INTEGER,z INTEGER,level TEXT,browser TEXT,type TEXT,size INTEGER,done INTEGER DEFAULT 0);
      CREATE INDEX IF NOT EXISTS held ON message(id) WHERE size>0;
      CREATE TABLE IF NOT EXISTS try(who TEXT,at INTEGER,wrong INTEGER);
      CREATE TABLE IF NOT EXISTS memo(name TEXT PRIMARY KEY,value) WITHOUT ROWID;`)
    this.media=mediaStore(sql)
    // Kept in memory as well: a flood of refused messages must not use up the account's daily
    // reads, because the rooms live on the same allowance.
    this.tries=[...sql.exec('SELECT who,at,wrong FROM try')]
    const memo=Object.fromEntries([...sql.exec('SELECT name,value FROM memo')].map(m=>[m.name,m.value]))
    this.salt=memo.salt??null
    this.used=memo.used??0
    this.most=Math.min(800,+env.MEDIA_MB||500)*1e6
    this.daily=+env.DAILY||200
  }
  memo(name,value){this.sql.exec('INSERT OR REPLACE INTO memo VALUES(?,?)',name,value)}

  // The address itself is never stored: only a hash with a random salt, for one day.
  async visitor(request){
    if(!this.salt)this.memo('salt',this.salt=hex(crypto.getRandomValues(new Uint8Array(32))))
    return (await sign(this.salt,household(request.headers.get('CF-Connecting-IP')))).slice(0,32)
  }
  count(who,wrong,span){
    const since=Date.now()-span
    return this.tries.reduce((n,t)=>n+(t.wrong===wrong&&t.at>since&&(who===null||t.who===who)),0)
  }
  note(who,wrong){
    const entry={who,at:Date.now(),wrong}
    if(!this.tries.length)this.ctx.storage.setAlarm(entry.at+DAY)
    this.tries.push(entry)
    this.sql.exec('INSERT INTO try VALUES(?,?,?)',who,entry.at,wrong)
    return entry
  }
  alarm(){
    const since=Date.now()-DAY
    this.sql.exec('DELETE FROM try WHERE at<=?',since)
    this.tries=this.tries.filter(t=>t.at>since)
    if(this.tries.length)return this.ctx.storage.setAlarm(Math.min(...this.tries.map(t=>t.at))+DAY)
    this.salt=null
    this.sql.exec("DELETE FROM memo WHERE name='salt'")
  }

  async fetch(request){
    const url=new URL(request.url)
    return url.pathname==='/send'?this.take(request,url.searchParams.get('ticket')):this.owner(request,url)
  }

  async take(request,ticket){
    if(!/^[0-9a-f]{32}$/.test(ticket??''))return say(400)
    const who=await this.visitor(request)
    if(this.count(who,0,HOUR)>=PER_HOUR||this.count(who,0,DAY)>=PER_DAY)return say(429,'you')
    if(this.count(null,0,DAY)>=this.daily)return say(429,'all')
    if(this.sql.databaseSize>FULL)return say(507)
    // Counted before the body arrives, so that several at once cannot slip through.
    const entry=this.note(who,0)
    let body
    try{body=new Uint8Array(await request.arrayBuffer())}catch{
      this.tries=this.tries.filter(t=>t!==entry)
      this.sql.exec('DELETE FROM try WHERE rowid=(SELECT rowid FROM try WHERE who=? AND at=? AND wrong=0 LIMIT 1)',who,entry.at)
      return say(400)
    }
    const m=read(body)
    if(!m)return say(400)
    const type=m.media.length?mediaType(m.media):null,size=m.media.length
    if(size&&!type)return say(415)
    if(size>(type?.startsWith('video/')?CLIP:PICTURE)||size>this.most)return say(413)
    // The answer to a message can get lost. The second try of the same one is not a second message.
    if(this.sql.exec('SELECT id FROM message WHERE ticket=?',ticket).toArray().length)return say(200,'ok')
    const {id}=this.sql.exec(`INSERT INTO message(ticket,at,kind,text,who,place,x,z,level,browser,type,size)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,ticket,Date.now(),m.kind,m.text,m.who,m.place,m.x,m.z,m.level,
      line(request.headers.get('User-Agent'),300),type,size).one()
    if(size){
      try{
        await this.room(size,id)
        await this.media.put(id,m.media)
      }catch(error){
        await this.media.drop(id)
        this.sql.exec('DELETE FROM message WHERE id=?',id)
        return say(507)
      }
      this.memo('used',this.used+=size)
    }
    return say(200,'ok')
  }
  // The oldest pictures and clips go first. Their words stay.
  async room(size,except){
    while(this.used+size>this.most){
      const old=this.sql.exec('SELECT id FROM message WHERE size>0 AND id<? ORDER BY id LIMIT 1',except).toArray()[0]
      if(!old)throw Error('No room')
      await this.lose(old.id)
    }
  }
  async lose(id){
    const m=this.sql.exec('SELECT size FROM message WHERE id=?',id).toArray()[0]
    if(!m?.size)return
    this.sql.exec('UPDATE message SET size=0 WHERE id=?',id)
    this.memo('used',this.used=Math.max(0,this.used-m.size))
    await this.media.drop(id)
  }

  async signedIn(request){
    const [,until,mark]=/(?:^|;\s*)__Host-inbox=(\d{13})\.([0-9a-f]{64})(?:;|$)/.exec(request.headers.get('Cookie')??'')??[]
    return !!until&&+until>Date.now()&&await same(mark,await sign(this.env.INBOX_PASSWORD,'inbox '+until))
  }
  async owner(request,url){
    const post=request.method==='POST',path=url.pathname.slice(6)
    if((this.env.INBOX_PASSWORD??'').length<12)return html(n=>loginPage(n,'No password is set yet, or it is shorter than 12 characters.'),503)
    if(path==='/login'&&post){
      const who=await this.visitor(request)
      if(this.count(who,1,HOUR)>=WRONG_HOUR||this.count(null,1,DAY)>=WRONG_ALL)
        return html(n=>loginPage(n,'Too many wrong tries. Try again in an hour.'),429)
      // Counted first, so that many guesses at once do not slip through.
      const entry=this.note(who,1)
      const given=new URLSearchParams(await request.text()).get('password')??''
      if(!await same(given,this.env.INBOX_PASSWORD))return html(n=>loginPage(n,'That is not the password.'),403)
      this.tries=this.tries.filter(t=>t!==entry)
      this.sql.exec('DELETE FROM try WHERE who=? AND at=? AND wrong=1',who,entry.at)
      const until=Date.now()+SESSION
      return back('/inbox',cookie(until+'.'+await sign(this.env.INBOX_PASSWORD,'inbox '+until),SESSION/1000))
    }
    if(!await this.signedIn(request))return path===''&&!post?html(n=>loginPage(n)):say(401,'',shut)
    if(post){
      if(path==='/logout')return back('/inbox',cookie('',0))
      const [,id,act]=/^\/(\d{1,15})\/(done|open|delete)$/.exec(path)??[]
      if(!id)return say(404,'',shut)
      if(act==='delete'){
        await this.lose(+id)
        this.sql.exec('DELETE FROM message WHERE id=?',+id)
      }else this.sql.exec('UPDATE message SET done=? WHERE id=?',+(act==='done'),+id)
      return back(url.searchParams.get('show')==='all'?'/inbox?show=all':'/inbox')
    }
    if(path===''){
      const all=url.searchParams.get('show')==='all',before=+url.searchParams.get('before')||Number.MAX_SAFE_INTEGER
      const list=this.sql.exec(`SELECT * FROM message WHERE id<? ${all?'':'AND done=0'} ORDER BY id DESC LIMIT 31`,before).toArray()
      return html(n=>inboxPage(n,{list:list.slice(0,30),more:list.length>30,all,used:this.used,most:this.most}))
    }
    if(path==='/export.json'){
      const list=this.sql.exec('SELECT * FROM message ORDER BY id DESC').toArray().map(({ticket,at,size,done,...m})=>
        ({...m,at:new Date(at).toISOString(),done:!!done,bytes:size,media:size?`${url.origin}/inbox/media/${m.id}`:null}))
      return new Response(JSON.stringify(list,null,1),{headers:{...shut,'Content-Type':'application/json; charset=utf-8',
        'Content-Security-Policy':guard,'Content-Disposition':'attachment; filename="galli-run-feedback.json"'}})
    }
    const id=/^\/media\/(\d{1,15})$/.exec(path)?.[1]
    const m=id&&this.sql.exec('SELECT type FROM message WHERE id=? AND size>0',+id).toArray()[0],bytes=m&&await this.media.get(+id)
    if(!bytes)return say(404,'',shut)
    const headers={...shut,'Content-Type':m.type,'Content-Security-Policy':guard+'; sandbox','Accept-Ranges':'bytes','Cache-Control':'private, max-age=3600',
      'Content-Disposition':`inline; filename="feedback-${id}.${m.type.split('/')[1]}"`}
    // Safari plays a clip only from a server that can send a part of it.
    const [,a,b]=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')??'')??[]
    if(!a&&!b)return new Response(bytes,{headers})
    const from=a?+a:Math.max(0,bytes.length-b),to=a&&b?Math.min(+b,bytes.length-1):bytes.length-1
    if(from>to)return say(416,'',{...headers,'Content-Range':`bytes */${bytes.length}`})
    return new Response(bytes.slice(from,to+1),{status:206,headers:{...headers,'Content-Range':`bytes ${from}-${to}/${bytes.length}`}})
  }
}
