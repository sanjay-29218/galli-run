// Opens the game the way the internet delivers it, a piece at a time and at several speeds,
// and checks that the 3D city starts. GALLI_OUT=build.html node scripts/stream-check.mjs
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {once} from 'node:events'
process.env.GALLI_GPU??='metal'
const {openBrowser}=await import('./headless.mjs')
const body=gzipSync(readFileSync(process.env.GALLI_OUT||'dist/Galli-Run.html'),{level:6})
// Megabytes a second.
const speeds=process.argv[2]?.split(",").map(Number)??[1.5,4,12,40]
const server=createServer(async(q,r)=>{
  if(!q.url.startsWith('/play')){r.writeHead(404);r.end();return}
  const rate=Number(new URL(q.url,'http://x').searchParams.get('rate'))*1e6,piece=65536,t0=performance.now()
  r.setMaxListeners(0)
  r.writeHead(200,{'content-type':'text/html; charset=utf-8','content-encoding':'gzip','content-length':body.length})
  for(let i=0;i<body.length&&!r.destroyed;i+=piece){
    if(!r.write(body.subarray(i,i+piece)))await Promise.race([once(r,'drain'),once(r,'close')])
    const early=(i+piece)/rate*1000-(performance.now()-t0);if(early>4)await new Promise(f=>setTimeout(f,early))
  }
  r.end()
}).listen(0,'127.0.0.1');await new Promise(f=>server.once('listening',f))
const b=await openBrowser();let bad=0
try{
  await Promise.all(speeds.map(async rate=>{
    const errors=[],c=await b.newContext({viewport:{width:1200,height:750}}),p=await c.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/favicon|404|KHR_parallel_shader_compile extension not/.test(m.text()))errors.push(m.text().slice(0,900))})
    // Names a shader that does not link; the game itself does not wait for the driver to ask.
    if(process.env.LINKS)await p.addInitScript(()=>{
      const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram
      gl.linkProgram=function(program){
        link.call(this,program)
        if(this.getProgramParameter(program,this.LINK_STATUS))return
        const src=this.getAttachedShaders(program).map(s=>this.getShaderSource(s)+(this.getShaderInfoLog(s)||'')).join('\n')
        console.error('LINK '+this.isContextLost()+' '+this.getProgramInfoLog(program)+' '+(src.match(/#define SHADER_(?:NAME|TYPE)[ \t]+\S+/g)||[]).join()+' '+(src.match(/ERROR:.*/g)||[]).slice(0,3).join(' ; ')+' samplers '+[...new Set(src.match(/uniform [^;]*sampler[^;]*/g))].map(x=>x.split(' ').pop()).join())
      }
    })
    const t0=Date.now()
    await p.goto(`http://127.0.0.1:${server.address().port}/play?rate=${rate}&welcome#qa`,{waitUntil:'commit'})
    await p.waitForFunction(()=>window.__probe&&!document.getElementById('welcome').matches(':not([open])'),null,{timeout:60000}).catch(()=>errors.push('never ready'))
    const ready=Date.now()-t0
    if(rate<=1.5){
      const changed=await p.evaluate(()=>{
        return [...document.querySelectorAll('#scenes img')].some(img=>
          img.dataset.scene!=='first'&&img.complete&&img.naturalWidth>=1440)
      })
      if(!changed)errors.push('no complete second picture during the slow download')
    }
    await p.evaluate(()=>document.getElementById('play').click())
    await p.waitForFunction(()=>document.readyState==='complete',null,{timeout:60000});const full=Date.now()
    await p.waitForFunction(()=>window.__probe.people().length&&window.__probe.cars().length,null,{timeout:20000}).catch(()=>{})
    const crowd=Date.now()-full
    const seen=await p.evaluate(()=>[window.__probe.people().length,window.__probe.cars().length])
    if(!seen[0]||!seen[1])errors.push('empty street')
    const flat=await p.evaluate(()=>document.getElementById('mapBtn').disabled)
    if(flat||errors.length)bad++
    console.log(flat||errors.length?'BAD':'ok ',rate,'MB/s, ready after',ready,'ms',flat?'NO 3D':'3D','crowd '+crowd+' ms after the last piece: people, vehicles',seen.join(' '),[...new Set(errors)].slice(0,3).join(' | '))
    await c.close()
  }))
}finally{await b.close();server.close()}
process.exitCode=bad?1:0
