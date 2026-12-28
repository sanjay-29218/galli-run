// Opens the built file without workers, without DecompressionStream and in Safari's engine, presses
// Play at once and checks that the city, crowd and traffic arrive. node scripts/fallback-check.mjs outDir
import {mkdirSync} from 'node:fs'
process.env.GALLI_GPU??='metal'
const {gameURL,openBrowser}=await import('./headless.mjs')
const {webkit}=await import('playwright')
const out=process.argv[2]??'checks/fallback';mkdirSync(out,{recursive:true})
let bad=0
const cases=[
  ['no-worker',openBrowser,()=>{delete window.Worker}],
  ['worker-throws',openBrowser,()=>{window.Worker=class{constructor(){throw new Error('blocked')}}}],
  ['no-inflate',openBrowser,()=>{delete window.DecompressionStream}],
  ['webkit',()=>webkit.launch(process.env.WEBKIT?{executablePath:process.env.WEBKIT}:{}),null],
]
const only=process.env.ONLY
await Promise.all(cases.filter(c=>!only||c[0]===only).map(async([name,open,init])=>{
  let b;const errors=[]
  try{
    b=await open()
    const c=await b.newContext({viewport:{width:1000,height:640}}),p=await c.newPage()
    p.on('pageerror',e=>errors.push(e.message+' '+(e.stack||'').split('\n')[1]))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    if(init)await p.addInitScript(init)
    await p.goto(gameURL+'?welcome#qa',{waitUntil:'commit'})
    await p.waitForFunction(()=>document.getElementById('welcome')?.open,null,{timeout:60000})
    const t=Date.now()
    await p.evaluate(()=>document.getElementById('play').click())
    await p.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').open,null,{timeout:60000})
    const playable=Date.now()-t
    await p.waitForTimeout(9000)
    const got=await p.evaluate(()=>{const q=window.__probe,i=q.info();return {people:q.people().length,cars:q.cars().length,draws:i.stats.draws??i.stats.calls,programs:i.stats.programs}})
    await p.screenshot({path:`${out}/${name}.png`,timeout:60000})
    if(!got.people||!got.cars)errors.push('crowd or traffic missing')
    console.log((errors.length?'BAD ':'ok  ')+name,'playable',playable,'ms',JSON.stringify(got),[...new Set(errors)].slice(0,3).join(' | '))
  }catch(e){errors.push(e.message);console.log('BAD ',name,e.message.slice(0,400),errors.slice(0,3).join(' | '))}
  finally{await b?.close()}
  if(errors.length)bad++
}))
process.exitCode=bad?1:0
