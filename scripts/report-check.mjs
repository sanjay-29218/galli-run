// The tester's buttons (scripts/play-server.mjs): a picture and a recording arrive with their notes.
//   GALLI_OUT=game.html node scripts/report-check.mjs [outDir]
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
process.env.GALLI_GPU??='metal'
const {openBrowser,standIn}=await import('./headless.mjs')
const out=resolve(process.argv[2]??'checks/report-check');mkdirSync(out,{recursive:true})
const port=8791,home=mkdtempSync(join(tmpdir(),'galli-report-')),lines=[]
const server=spawn(process.execPath,[resolve(process.env.PLAY_SERVER??'scripts/play-server.mjs'),resolve(process.env.GALLI_OUT??'dist/Galli-Run.html'),port],{cwd:home,stdio:['ignore','pipe','inherit']})
server.stdout.on('data',d=>lines.push(...String(d).split('\n').filter(Boolean)))
const arrived=async n=>{for(let i=0;i<100;i++){const l=lines.filter(l=>l.startsWith('REPORT'));if(l.length>=n)return l[n-1].split(' ')[1];await new Promise(r=>setTimeout(r,100))}throw Error('report '+n+' never came')}
let b
try{
  for(let i=0;i<50&&!lines.length;i++)await new Promise(r=>setTimeout(r,100))
  const at=`http://127.0.0.1:${port}`
  // Another website must not be able to write here.
  assert.equal((await fetch(at+'/report',{method:'POST',headers:{'content-type':'image/png','x-report':'e30=',origin:'https://example.com'},body:'x'})).status,403)
  assert.equal((await fetch(at+'/../package.json')).status,404)
  b=await openBrowser()
  const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>{throw e});await p.addInitScript(standIn)
  await p.goto(at+'/Galli-Run.html');await p.click('#play',{timeout:60000});await p.waitForTimeout(4000)
  // Tab sharing needs a person to agree: here it is refused, and the 3D picture goes alone.
  const held=()=>p.evaluate(()=>!!document.pointerLockElement)
  await p.mouse.click(640,400);await p.waitForTimeout(600);const looking=await held()
  await p.keyboard.press('9');await p.waitForSelector('#repNote[open] img',{timeout:15000})
  // The cursor is free as long as the box is open, and the pause sheet stays away.
  for(let i=0;i<5;i++){await p.waitForTimeout(500);assert.equal(await held(),false,'the game holds the mouse');assert.equal(await p.evaluate(()=>document.querySelector('#guide').open),false,'paused over the box')}
  await p.keyboard.type('walls look faint w');await p.screenshot({path:out+'/note.png'});await p.click('#repNote .send')
  const first=await arrived(1),about=JSON.parse(readFileSync(first.replace(/[^/]+$/,'about.json'),'utf8'))
  assert.equal(about.note,'walls look faint w');assert.ok(about.where.pos.length===2&&about.where.level,'says where');assert.ok(statSync(first).size>200e3,'an empty picture')
  await p.waitForSelector('#repNote',{state:'detached'});await p.waitForTimeout(800)
  assert.ok(looking,'this browser never held the mouse: nothing was tested');assert.equal(await held(),true,'the view does not follow the mouse afterwards')
  await p.keyboard.press('0');await p.waitForTimeout(3500);await p.screenshot({path:out+'/recording.png'})
  await p.keyboard.press('0');await p.waitForSelector('#repNote[open] video');assert.equal(await held(),false,'the game holds the mouse');await p.click('#repNote .send')
  const clip=await arrived(2);assert.ok(statSync(clip).size>100e3,'an empty recording')
  console.log('OK: picture',Math.round(statSync(first).size/1024),'KB, recording',Math.round(statSync(clip).size/1024),'KB',JSON.stringify(about.where));console.log(first,clip)
}finally{await b?.close();server.kill()}
