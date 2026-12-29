// The Worker behind "Send feedback": what it takes, what it refuses, and the owner's page.
// Local only:  node scripts/feedback-check.mjs
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {feedbackServer,password} from './feedback-server.mjs'
import {inboxPage} from '../server/feedback/src/page.js'

const start=performance.now()
const watchdog=setTimeout(()=>{console.error('Feedback check timed out');process.exit(1)},57000)
const server=await feedbackServer({MEDIA_MB:5,DAILY:33}),{url}=server
const game='https://sanjay-29218.github.io',ticket=()=>randomBytes(16).toString('hex')
let house=0
// Each call comes from a house of its own, unless it names one.
async function send(facts,media=Buffer.alloc(0),{origin=game,from='10.0.0.'+ ++house,id=ticket(),raw}={}){
  const json=Buffer.from(JSON.stringify({kind:'idea',text:'More kites',...facts})),size=Buffer.alloc(4)
  size.writeUInt32LE(json.length)
  const answer=await fetch(url+'/send?ticket='+id,{method:'POST',body:raw??Buffer.concat([size,json,media]),
    headers:{...origin&&{Origin:origin},'CF-Connecting-IP':from,'User-Agent':'Check <b>browser</b>'}})
  answer.words=await answer.text()
  return answer
}
const file=(size,...head)=>{const b=randomBytes(size);Buffer.concat(head.map(h=>Buffer.from(h))).copy(b);return b}
const png=n=>file(n,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),jpeg=n=>file(n,[0xff,0xd8,0xff]),webp=n=>file(n,'RIFF1234WEBP')
const webm=n=>file(n,[0x1a,0x45,0xdf,0xa3],'....B..webm'),mp4=n=>file(n,[0,0,0,32],'ftypisom')
let session=''
const get=(path,headers)=>fetch(url+path,{redirect:'manual',headers:{Cookie:session,...headers}})
const post=(path,body='',{origin=url,from='10.1.0.1'}={})=>fetch(url+path,{method:'POST',redirect:'manual',body:new URLSearchParams(body),
  headers:{Cookie:session,Origin:origin,'CF-Connecting-IP':from}})
const saved=async()=>(await get('/inbox/export.json')).json()

// Text alone and each supported picture format.
const facts={kind:'problem',text:'The bus drove through me.\nTwice.',who:'राम',place:'Asan',x:318.4,z:-151.2,level:'high'}
const picture=webp(1800000)
let answer=await send(facts,picture)
assert.equal(answer.status,200,server.log)
assert.equal(answer.headers.get('Access-Control-Allow-Origin'),game)
for(const [media,origin] of [[undefined,game],[png(900),'https://gallirun.com'],[jpeg(900),'https://www.gallirun.com'],[webp(900),game]]){
  const response=await send({},media,{origin})
  assert.equal(response.status,200)
  assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin)
}
answer=await send({text:'x'.repeat(1000)},undefined,{origin:'https://gallirun.pages.dev'})
assert.equal(answer.status,200)
assert.equal(answer.headers.get('Access-Control-Allow-Origin'),'https://gallirun.pages.dev')
assert.equal((await send({text:'From a file'},undefined,{origin:'null'})).status,200)
const twice=ticket()
for(let i=0;i<2;i++)assert.equal((await send({text:'Only once'},undefined,{id:twice})).status,200)

// Refused.
for(const origin of [null,'https://example.com','https://sanjay-29218.github.io.example','https://x.gallirun.pages.dev','https://gallirun.pages.dev.example','http://gallirun.pages.dev','http://localhost.example',
  'https://gallirun.com.example','https://other.gallirun.com','http://gallirun.com'])
  assert.equal((await send({},undefined,{origin})).status,403)
for(const bad of [{text:''},{text:'  \n'},{text:'x'.repeat(1001)},{text:5},{kind:'other'}])assert.equal((await send(bad)).status,400)
for(const raw of [Buffer.from('hello'),Buffer.from([255,255,255,255,1,2,3]),Buffer.from([2,0,0,0,123])])assert.equal((await send({},undefined,{raw})).status,400)
assert.equal((await send({},undefined,{id:'short'})).status,400)
for(const wrong of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),Buffer.from('<!doctype html><script>alert(1)</script>'),file(50,'GIF89a')])
  assert.equal((await send({},wrong)).status,415)
// Older games can still try to send either video format. Refuse even small clips.
for(const video of [webm(900),mp4(900)])assert.equal((await send({},video)).status,415)
// The owner can still choose to play an old report without preloading every clip in the inbox.
const oldClip={id:7,at:0,kind:'problem',text:'Old report',x:null,z:null,type:'video/webm',size:900}
const legacy=inboxPage('test',{list:[oldClip],used:oldClip.size,most:5e6})
assert.match(legacy,/<video [^>]*src="\/inbox\/media\/7"[^>]*controls[^>]*preload="none"/)
assert.equal((await send({},png(2000001))).status,413)
assert.equal((await send({},webm(2010000))).status,413)
assert.equal((await send({},mp4(4000001))).status,413)
assert.equal((await send({},mp4(5000000))).status,413)
assert.equal((await fetch(url+'/send')).status,405)
assert.equal((await fetch(url+'/other')).status,404)
console.log('Taken and refused as they should be')

// The owner's page. Without the password nothing shows, not even how many there are.
let page=await get('/inbox')
assert.equal(page.status,200)
assert.ok(!(await page.text()).includes('Asan'))
for(const path of ['/inbox/export.json','/inbox/media/1'])assert.equal((await get(path)).status,401)
assert.equal((await post('/inbox/1/delete')).status,401)
assert.equal((await post('/inbox/login',{password},{origin:'https://example.com'})).status,403)
for(const wrong of ['','guess',password+' ',password.slice(1),'x'.repeat(900)])assert.equal((await post('/inbox/login',{password:wrong},{from:'10.2.0.1'})).status,403)
assert.equal((await post('/inbox/login',{password},{from:'10.2.0.1'})).status,429,'locked after five wrong tries')
answer=await post('/inbox/login',{password})
assert.equal(answer.status,303)
const cookie=answer.headers.get('Set-Cookie')
for(const part of ['__Host-','HttpOnly','Secure','SameSite=Strict','Path=/'])assert.ok(cookie.includes(part),part)
session=cookie.split(';')[0]
for(const forged of [session.replace(/=\d/,'=9'),session.slice(0,-1)+(session.endsWith('0')?'1':'0')])
  assert.equal((await get('/inbox/export.json',{Cookie:forged})).status,401)
let list=await saved()
assert.equal(list.length,8,'one per message, none of the refused')
const first=list.at(-1)
assert.deepEqual([first.kind,first.text,first.who,first.place,first.x,first.z,first.level,first.type,first.bytes],
  ['problem',facts.text,'राम','Asan',318,-151,'high','image/webp',picture.length])
assert.ok(!JSON.stringify(list).includes('10.0.0.'),'no address is kept')
let media=await get('/inbox/media/'+first.id)
assert.ok(Buffer.from(await media.arrayBuffer()).equals(picture),'the picture comes back as it was')
assert.equal(media.headers.get('X-Content-Type-Options'),'nosniff')
assert.equal(media.headers.get('Content-Type'),'image/webp')
assert.ok(media.headers.get('Content-Security-Policy').startsWith("default-src 'none'"))
media=await get('/inbox/media/'+first.id,{Range:'bytes=999990-1000009'})
assert.equal(media.status,206)
assert.equal(media.headers.get('Content-Range'),'bytes 999990-1000009/1800000')
assert.ok(Buffer.from(await media.arrayBuffer()).equals(picture.subarray(999990,1000010)))
console.log('The inbox opens only with the password')

// What a player writes stays text.
const nasty=`<script>alert(1)</script><img src=x onerror=alert(2)>"'&`
assert.equal((await send({text:nasty,who:nasty,place:nasty,level:'<i>'})).status,200)
page=await get('/inbox')
const html=await page.text()
assert.ok(!/<script|<img src=x|<i>|<b>browser/.test(html))
assert.ok(html.includes('&#60;script&#62;alert(1)'))
const policy=page.headers.get('Content-Security-Policy')
assert.ok(policy.startsWith("default-src 'none'")&&!policy.includes('script')&&!policy.includes('unsafe'))

// Done, open again, delete.
list=await saved()
const [a,b]=list
assert.equal((await post(`/inbox/${a.id}/done`,'',{origin:'https://example.com'})).status,403)
assert.equal((await post(`/inbox/${a.id}/done`)).status,303)
assert.equal((await saved())[0].done,true)
assert.ok(!(await (await get('/inbox')).text()).includes('alert(1)'))
assert.ok((await (await get('/inbox?show=all')).text()).includes('alert(1)'))
assert.equal((await post(`/inbox/${a.id}/open`)).status,303)
assert.equal((await saved())[0].done,false)
for(const m of [a,b])assert.equal((await post(`/inbox/${m.id}/delete`)).status,303)
assert.deepEqual((await saved()).map(m=>m.id),list.slice(2).map(m=>m.id))

// Storage: 5 MB here. The oldest picture gives way and its words stay.
const large=jpeg(2000000)
assert.equal((await send({text:'At the image limit'},large)).status,200)
assert.equal((await send({text:'A large one'},large)).status,200)
list=await saved()
assert.equal(list.at(-1).text,facts.text)
assert.equal(list.at(-1).media,null)
assert.equal((await get('/inbox/media/'+first.id)).status,404)
assert.ok((await (await get('/inbox')).text()).includes('removed to make room'))
assert.ok(Buffer.from(await (await get('/inbox/media/'+list[0].id)).arrayBuffer()).equals(large))
assert.ok(list.reduce((n,m)=>n+m.bytes,0)<=5e6)
for(const m of list.slice(0,2)){
  assert.equal((await post(`/inbox/${m.id}/delete`)).status,303)
  assert.equal((await get('/inbox/media/'+m.id)).status,404)
}
assert.ok((await (await get('/inbox')).text()).includes('Attachment storage: 0.0 of 5 MB'))
console.log('Words are escaped, deleting deletes, old pictures make room')

// A flood: five from one house (one IPv6 network is one house), then a limit for all together.
const flood=await Promise.all(Array.from({length:8},(_,i)=>send({text:'Flood '+i},undefined,{from:'2001:db8:1:2::'+(i+1)})))
assert.deepEqual(flood.map(r=>r.status).sort(),[200,200,200,200,200,429,429,429])
assert.equal(flood.find(r=>r.status===429).words,'you')
let last
for(let i=0;i<24&&last?.status!==429;i++)last=await send({text:'One of many'})
assert.equal(last.words,'all')
assert.equal((await post('/inbox/logout')).status,303)
clearTimeout(watchdog)
server.stop()
console.log('Floods stop. Feedback check passed in',((performance.now()-start)/1000).toFixed(1),'s')
process.exit(0)
