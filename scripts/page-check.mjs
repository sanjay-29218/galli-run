// Rules of the real page that the plain checks cannot see: the welcome dialog, even
// motion, restarting in the air, a hung plane, and losing the graphics chip.
//   node scripts/page-check.mjs outDir
import {checkedBrowser} from './webgl-check.mjs'
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage,waitForCity,gameURL}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs')
const out=process.argv[2]??'checks/page';mkdirSync(out,{recursive:true})
const b=checkedBrowser(await openBrowser()),bad=[],errors=[]
const say=(name,ok,more='')=>{console.log(ok?'ok  ':'FAIL',name,more);if(!ok)bad.push(name)}
const pose=p=>p.evaluate(()=>{const q=window.__probe.pose();return {pos:[...q.pos],y:q.y,speed:q.speed,ride:q.ride?.kind??null,heading:q.heading}})
// Compile the street, gallery, festival and weather variants in one context.
// The gallery used to bind a seventeenth texture for the prayer wheels.
async function shaderTour(){
  const page=await b.newPage({viewport:{width:960,height:600}})
  page.on('pageerror',e=>errors.push(e.message))
  // Only instrument this test page. Force link status before Three releases
  // the shader objects, so even a driver with an empty log names the variant.
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,link=gl.linkProgram
    const seen=window.shaderFamilies=new Set()
    gl.linkProgram=function(program){
      link.call(this,program)
      const src=this.getAttachedShaders(program).map(s=>this.getShaderSource(s)).join('\n')
      if(this.getProgramParameter(program,this.LINK_STATUS)){
        // Match the actual linked variants, including the instanced Lambert
        // prop material. Visiting an area alone doesn't prove it rendered.
        if(/crowdTex|portraitMix|clothDye/.test(src))seen.add('people')
        if(/sampler2D fibre;/.test(src))seen.add('animals')
        else if(src.includes('cityIrradiance')&&src.includes('#define USE_INSTANCING')&&src.includes('MeshLambertMaterial'))seen.add('props')
        if(/controls,outfit|lensData/.test(src))seen.add('vehicles')
        if(src.includes('sampler2D leaves,bark'))seen.add('trees')
        if(src.includes('drumPose'))seen.add('places')
        return
      }
      const defines=[...new Set(src.match(/^\s*#define .+$/gm))]
      const name=src.match(/#define SHADER_NAME[ \t]+(\S+)/)?.[1]||src.match(/#define SHADER_TYPE (\S+)/)?.[1]||'unnamed'
      const gallery=src.match(/uniform [^;]+ drumPose[^;]*;/)?.[0]||''
      console.error('Shader link failed '+name+' '+gallery+' '+this.getProgramInfoLog(program)+'\n'+defines.join('\n'))
    }
  })
  try{
    if(process.env.GALLI_GPU==='software')await page.addInitScript(waitForCity)
    await page.goto(gameURL+'#qa')
    await page.waitForFunction(()=>window.__probe)
    await page.evaluate(async()=>{
      const g=window.__probe,frames=async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)}
      g.setTime(12,'paused',true)
      g.goto([680,600],1)
      await frames()
      g.look([-1819.6,79,-987.1],[-1821.9,79,-987.3])
      await frames()
      const button=document.getElementById('tihar')
      if(button.getAttribute('aria-pressed')!=='true')button.click()
      g.setTime(21,'paused',true)
      g.look([5219,22,-1675],[5224,24,-1715])
      await frames()
      g.setWeather({rain:1,cloud:1,fog:.2},true)
      g.look([625,2,-134],[624,3,-200])
      await frames()
      g.look(null)
      g.mount('heli',[-183,256],.3,80)
      await frames()
      if(g.pose().ride?.kind!=='heli'||button.getAttribute('aria-pressed')!=='true')throw Error('Incomplete shader tour')
    })
    await page.waitForTimeout(200)
    b.assertClean()
    const seen=await page.evaluate(()=>[...window.shaderFamilies])
    say('street, prayer wheels, Tihar, rain and helicopter shaders link within the texture budget',seen.length===6,seen.join(', '))
  }finally{await page.close()}
}
try{
  await shaderTour()
  let p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>errors.push(e.message))
  await p.goto(gameURL.replace('.html','.html?welcome')+'#qa');await p.waitForFunction(()=>window.__probe);await p.waitForTimeout(900)
  await p.screenshot({path:out+'/welcome.png'})
  // Once it is closed, Escape is the pause key again.
  for(let i=0;i<3&&await p.evaluate(()=>document.getElementById('welcome').open);i++){await p.keyboard.press('Escape');await p.waitForTimeout(150)}
  const open=await p.evaluate(()=>document.getElementById('welcome').open)
  if(open)await p.click('#play')
  await p.waitForTimeout(300)
  const from=await pose(p);await p.keyboard.down('w');await p.waitForTimeout(1500);await p.keyboard.up('w')
  const to=await pose(p);say('Escape at the welcome still lets one play',Math.hypot(to.pos[0]-from.pos[0],to.pos[1]-from.pos[1])>2,open?'(stayed open)':'(closed)')
  await p.close()
  p=await capturePage(b,1280,800);p.on('pageerror',e=>errors.push(e.message))
  // Even motion: at a steady speed the distance per picture follows the time per picture.
  await p.evaluate(()=>window.__probe.mount('taxi',[-2712,1423],0));await p.keyboard.down('w');await p.waitForTimeout(1300)
  const even=await p.evaluate(()=>new Promise(done=>{const a=[];let last;(function look(now){const q=window.__probe.pose();a.push([now,q.pos[0],q.pos[1],q.speed]);if(a.length<110)requestAnimationFrame(look);else{
    const r=[];for(let i=2;i<a.length;i++){const d=Math.hypot(a[i][1]-a[i-1][1],a[i][2]-a[i-1][2]),v=(a[i][3]+a[i-1][3])/2;if(v>4)r.push(d/v*1000/Math.max(1,a[i][0]-a[i-1][0]))}
    r.sort((x,y)=>x-y);done({n:r.length,low:r[Math.floor(r.length*.05)],high:r[Math.floor(r.length*.95)]})}})(performance.now())}))
  await p.keyboard.up('w');say('steps follow the screen',even.n>50&&even.low>.85&&even.high<1.15,JSON.stringify(even))
  const leave=async()=>{await p.keyboard.down(' ');await p.waitForTimeout(1500);await p.keyboard.up(' ');await p.keyboard.press('e');await p.waitForTimeout(300)}
  await leave()
  // Restart in the air puts the helicopter back on a pad.
  await p.evaluate(()=>window.__probe.goto([-183,256],.3));await p.waitForTimeout(500);await p.keyboard.press('e');await p.keyboard.down(' ');await p.waitForTimeout(3500);await p.keyboard.up(' ')
  const up=await pose(p);await p.keyboard.press('r');await p.waitForTimeout(500)
  await p.evaluate(()=>window.__probe.goto([-183,256],.3));await p.waitForTimeout(500);await p.keyboard.press('e');await p.waitForTimeout(300)
  const again=await pose(p);say('restart in the air returns the helicopter',up.ride==='heli'&&up.y>8&&again.ride==='heli',`height ${up.y.toFixed(1)}, then ${again.ride}`)
  // A plane hung on a roof goes back to the airport.
  await p.evaluate(()=>{const g=window.__probe;g.mount('plane',[-250,240],0,30)});await p.waitForTimeout(200)
  const roof=await p.evaluate(()=>{const g=window.__probe,q=g.pose();return q.y});let home
  for(let i=0;i<16;i++){await p.waitForTimeout(1000);home=await pose(p);if(home.pos[0]>4000)break}
  say('a stranded plane is brought home',home.pos[0]>4000||home.y<1,`from ${roof.toFixed(1)} m to ${home.pos.map(Math.round)} y ${home.y.toFixed(1)}`);await p.screenshot({path:out+'/plane-home.png'})
  // Losing the graphics chip.
  await p.evaluate(()=>window.__probe.goto([680,600],1));await p.waitForTimeout(600)
  await p.evaluate(()=>{const c=document.getElementById('world');window.__lose=c.getContext('webgl2').getExtension('WEBGL_lose_context');window.__lose.loseContext()})
  await p.waitForTimeout(700);await p.screenshot({path:out+'/lost.png'})
  const button=await p.evaluate(()=>!document.getElementById('mapBtn').disabled)
  await Promise.all([p.waitForEvent('load',{timeout:30000}),p.click('#mapBtn')]);await p.waitForFunction(()=>window.__probe);await p.waitForTimeout(500)
  const back=await pose(p);say('the 3D view comes back where one was',button&&Math.hypot(back.pos[0]-680,back.pos[1]-600)<6,back.pos.map(Math.round).join())
  await p.screenshot({path:out+'/back.png'})
}finally{await b.close()}
b.assertClean()
if(errors.length)console.log('ERRORS',errors.join('\n'))
if(bad.length||errors.length)process.exit(1)
console.log('page rules OK')
