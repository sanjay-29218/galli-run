// The online folder over a slow line: what a player presses while the city is still coming in
// must open at once. node scripts/menus-online.mjs [megabytes a second] [folder for pictures]
import {createServer} from 'node:http'
import {readFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {join,normalize} from 'node:path'
import {once} from 'node:events'
process.env.GALLI_GPU??='metal'
const {openBrowser}=await import('./headless.mjs')
const rate=(Number(process.argv[2])||1)*1e6,out=process.argv[3]??'checks/menus',root=process.env.GALLI_SITE_DIR||'dist/site'
await mkdir(out,{recursive:true})
// One line for all files together, as at home.
let free=0
// One file's first answer goes quiet after a few pieces, as happens on a bad connection.
const quiet=[]
const server=createServer(async(q,r)=>{
  const path=normalize(decodeURIComponent(new URL(q.url,'http://x').pathname)).replace(/^\/+/,'')||'index.html'
  let body
  try{body=await readFile(join(root,path))}catch{r.writeHead(404).end();return}
  const html=path.endsWith('.html');if(html)body=gzipSync(body)
  r.setMaxListeners(0)
  r.writeHead(200,{'content-type':html?'text/html':'application/octet-stream','content-length':body.length,...html&&{'content-encoding':'gzip'}})
  const stuck=/heritage/.test(path)&&quiet.push(performance.now())===1
  for(let i=0;i<body.length&&!r.destroyed;i+=32768){
    if(stuck&&i>65536)return
    free=Math.max(free,performance.now())+32768/rate*1000
    const pause=free-performance.now();if(pause>4)await new Promise(f=>setTimeout(f,pause))
    if(!r.write(body.subarray(i,i+32768)))await Promise.race([once(r,'drain'),once(r,'close')])
  }
  r.end()
}).listen(0,'127.0.0.1');await once(server,'listening')
const b=await openBrowser();let bad=0
const say=(ok,words,more='')=>{if(!ok)bad++;console.log(ok?'ok ':'BAD',words,more)}
try{
  const p=await(await b.newContext({viewport:{width:1100,height:800}})).newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    const steps=window.loadingSteps=[],views=window.loadingViews=new Set()
    const timer=setInterval(()=>{
      if(!document.querySelector('#welcome.wait[open]'))return
      const img=document.querySelector('#scenes img:last-child')
      if(img.complete&&img.naturalWidth)views.add(img.dataset.scene)
      const value=+document.getElementById('lamps').getAttribute('aria-valuenow')
      const label=document.getElementById('loadPercent').textContent
      if(steps.at(-1)?.value!==value)steps.push({value,t:performance.now(),match:label===value+'%'&&document.getElementById('play').innerText.includes(label)})
    },100)
    addEventListener('pagehide',()=>clearInterval(timer))
  })
  await p.goto(`http://127.0.0.1:${server.address().port}/?welcome#qa`,{waitUntil:'commit'})
  await p.waitForFunction(()=>window.__probe&&document.getElementById('welcome')?.open,null,{timeout:90000})
  const {steps,views,ready}=await p.evaluate(()=>({steps:window.loadingSteps,views:[...window.loadingViews],
    ready:document.getElementById('playReady').textContent&&document.getElementById('lamps').getAttribute('aria-valuenow')==='100'}))
  const gap=Math.max(0,...steps.slice(1).map(({t},i)=>t-steps[i].t))
  say(ready&&steps.every(({value,match},i)=>match&&(!i||value>steps[i-1].value)),'progress agrees with the button, increases and announces readiness',steps.length+' updates, longest gap '+Math.round(gap)+' ms')
  if(rate<=1e6)say(steps.length>20&&views.length>=3,'a slow untouched welcome advances through scenes',views.join(', '))
  await p.evaluate(()=>document.getElementById('play').click())
  await p.waitForFunction(()=>!document.getElementById('welcome').open,null,{timeout:60000})
  await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForSelector('#guide[open]')
  const left=await p.evaluate(()=>{const {done,total}=window.galliPacks.bytes;return total-done})
  say(quiet.length===2&&quiet[1]-quiet[0]<12000,'a file that went quiet is asked for again',((quiet[1]-quiet[0])/1000).toFixed(1)+' s later')
  say(left>5e6,'the city is still coming in',(left/1e6).toFixed(1)+' MB to go')
  const t0=Date.now();await p.click('#pauseFeedback')
  const opened=await p.waitForSelector('#feedback[open]',{timeout:15000}).then(()=>true,()=>false),took=Date.now()-t0
  say(opened&&took<3000,'Send feedback opens',took+' ms')
  if(opened){await p.screenshot({path:out+'/feedback.png'});await p.click('#feedbackBack')}
  say(await p.textContent('#pauseFeedback')==='Send feedback or an idea','the button has its own words again')
  await p.click('#pauseFriends');await p.waitForSelector('#friends[open]')
  say(await p.isVisible('#connectRoom')&&await p.isVisible('#connectCode'),'one can create a room and join one')
  await p.screenshot({path:out+'/friends.png'})
  await p.fill('#friendName','Maya');await p.fill('#friendCode','hello');await p.click('#connectCode')
  say((await p.textContent('#netStatus')).includes('not a room code'),'a wrong code is explained')
  // The code first and the name afterwards: Enter in the name still joins that room.
  await p.fill('#friendName','');await p.fill('#friendCode','ABCDE-FGHJK')
  await p.evaluate(()=>{document.getElementById('friendName').required=false});await p.click('#connectCode')
  say(await p.textContent('#connectRoom')==='Join room','a code waits for the name')
  await p.fill('#friendCode','');await p.type('#friendCode','x')
  say(await p.textContent('#connectRoom')==='Create a new room','and is forgotten when it is changed')
  await p.click('#friendsBack')
  await p.evaluate(()=>{location.hash='#room=abcdefghjk'})
  say(await p.waitForSelector('#friends[open]',{timeout:5000}).then(()=>true,()=>false)&&await p.textContent('#connectRoom')==='Join room','a link pasted into the open page leads into the room')
  await p.click('#friendsBack');await p.evaluate(()=>document.getElementById('pauseFriends').click())
  say(await p.isVisible('#connectCode')&&await p.isVisible('#leaveRoom'),'an invitation put off still leaves the code and a room of one’s own')
  await p.click('#leaveRoom')
  say(await p.textContent('#connectRoom')==='Create a new room'&&!await p.evaluate(()=>location.hash.includes('room')),'and can be declined')
  say(!errors.length,'no page faults',errors.slice(0,3).join(' | '))
}catch(e){say(false,'stopped:',e.message)}finally{await b.close();server.close()}
process.exitCode=bad?1:0
