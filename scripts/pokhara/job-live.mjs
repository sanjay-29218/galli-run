// Plays Pokhara's jobs in the real page with real keys or a real thumb, traffic and people on.
// The page's own frame() is stepped, so a job takes less time than it does for a player; the
// times it prints are the player's. Every new line on the screen is logged and photographed.
//   GALLI_OUT=… node scripts/pokhara/job-live.mjs outDir id[:keys|touch|auto][:late|quit|down] …
// late: waits until the clock has run out first. quit: drops the job half way and takes it again.
// down: is knocked out half way and takes it again. Give each run one or two jobs: about a minute.
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='400'
const {player}=await import('./player.mjs')
const {openBrowser,gameURL}=await import('../headless.mjs')
const {mkdirSync,readdirSync,unlinkSync}=await import('node:fs'),{default:sharp}=await import('sharp')
const [out,...plan]=process.argv.slice(2),TICKS=+(process.env.TICKS??4),EVERY=+(process.env.EVERY??30)
mkdirSync(out,{recursive:true})
const browser=await openBrowser(),pages={};let bad=0
async function open(touch){
  const p=await browser.newPage({viewport:touch?{width:844,height:390}:{width:960,height:540},hasTouch:touch,isMobile:touch})
  p.on('pageerror',e=>{bad++;console.log('ERROR',e.stack?.slice(0,500))})
  p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,300))})
  await p.addInitScript(q=>localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings',JSON.stringify({quality:q})),process.env.GALLI_QUALITY??'medium')
  await p.goto(gameURL.replace(/\.html$/,'-pokhara.html')+'#qa')
  await p.waitForFunction(()=>window.__probe?.jobs.list().some(m=>m.chapter),null,{timeout:90000})
  await p.evaluate(player)
  await p.evaluate(n=>window.TICKS=n,TICKS)
  return p
}
try{
  for(const task of plan){
    const [id,way='keys',then]=task.split(':'),plain=/^(late|quit|down)$/.test(way),how=plain?'keys':way,twist=plain?way:then,touch=how==='touch',p=pages[touch]??=await open(touch),screen=touch?p.cdp??=await p.context().newCDPSession(p):null
    const tag=id+(how!=='keys'?'-'+how:'')+(twist?'-'+twist:'')
    for(const f of readdirSync(out))if(f.startsWith(tag+'~'))unlinkSync(out+'/'+f)
    let n=0,thumb=false;const down=new Set(),wall=Date.now()
    const shot=async name=>{const f=out+'/'+tag+'~'+String(++n).padStart(2,'0')+'-'+name+'.jpg';await sharp(await p.screenshot()).jpeg({quality:72}).toFile(f)}
    const hold=async keys=>{
      const want=new Set(keys.filter(Boolean))
      for(const k of [...down])if(!want.has(k)){down.delete(k);await p.keyboard.up(k)}
      for(const k of want)if(!down.has(k)){down.add(k);await p.keyboard.down(k)}
    }
    const stick=async(x,y)=>{
      if(!x&&!y){if(thumb)await screen.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});thumb=false;return}
      if(!thumb)await screen.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:100,y:280}]})
      thumb=true;await screen.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:100+Math.max(-1,Math.min(1,x))*56,y:280-y*56}]})
    }
    const start=await p.evaluate(id=>{const g=__probe,m=g.jobs.list().find(m=>m.id===id);if(g.jobs.state())g.jobs.quit();document.getElementById('jobFinish').hidden=true;g.look(null);g.goto(m.at.slice(0,2),m.heading??0);g.combatStep(30);player.reset();player.stops=[];return {money:g.jobs.money,title:m.title,gold:m.gold,deadline:m.deadline,bronze:m.bronze}},id)
    let s=await p.evaluate(()=>player.go(20))
    console.log('\n== '+tag+' · '+start.title+(start.gold?' · gold '+start.gold+' bronze '+start.bronze:start.deadline?' · deadline '+start.deadline:''));console.log('offer:',s.offer||'NONE')
    await shot('offer')
    if(touch)await p.locator('#jobOffer').tap({timeout:8000});else await p.keyboard.press('f')
    s=await p.evaluate(()=>player.go(20))
    if(!s.on){bad++;console.log('DID NOT START');continue}
    if(twist==='late')s=await p.evaluate(()=>{for(let i=0;i<60&&!__probe.jobs.state()?.late;i++)player.go(600);return player.go(1)})
    let told=false,step=0,text='',due=[],last=-99,twisted=twist==='late',limit=1100,marks=[],base=0
    for(;;){
      for(const l of s.news)console.log('  '+s.t.toFixed(0).padStart(4)+' s  '+l)
      if(!s.on)break
      const plain=(s.text+' | '+s.ride).replace(/\d+/g,'n')
      if(plain!==text){text=plain;console.log('  '+s.t.toFixed(0).padStart(4)+' s  ['+s.task+']'+(s.trip?' {'+s.trip+'}':'')+' '+s.ride+' '+s.dist+' m')}
      if(process.env.TRACE&&s.t-(marks.traced??-99)>+process.env.TRACE){marks.traced=s.t;console.log('   .',s.t.toFixed(0),s.dist+' m',await p.evaluate(()=>__probe.pose().pos.map(n=>+n.toFixed(1)).join()+' aim '+window.aimed))}
      if(s.step!==step){marks.push(Math.round(s.t-base));base=s.t;step=s.step;due.push([s.t+1,'step'+step])}
      if(due[0]&&s.t>=due[0][0]){await shot(due.shift()[1]);last=s.t}
      else if(s.t-last>EVERY){await shot('at'+s.t.toFixed(0));last=s.t}
      if(s.stood>25&&!told&&!s.look.quiet){told=true;console.log('  '+s.t.toFixed(0)+' s  STANDS '+await p.evaluate(()=>player.report()));await shot('stands');if(process.env.FIRST)break}else if(s.stood<5)told=false
      if(s.t>limit||s.jams>40||s.stood>75&&!/tandem/.test(s.ride)&&!twist){console.log('  GAVE UP');break}
      if(!twisted&&twist==='quit'&&s.step>=Math.min(2,s.of)&&s.t>base+6){
        twisted=true;await hold([]);await shot('before-quit');await p.locator('#dropJob').click({timeout:5000}).catch(e=>console.log('no drop button',e.message.slice(0,100)))
        s=await p.evaluate(()=>player.go(60));await shot('after-quit');console.log('  quit:',s.on?'STILL ON':'off',s.news.join(' / '),'trip',s.trip,'ride',s.ride)
        s=await p.evaluate(id=>{const m=__probe.jobs.list().find(m=>m.id===id);if(__probe.trip()||__probe.pose().ride)console.log('still riding');__probe.goto(m.at.slice(0,2),m.heading??0);return player.go(30)},id)
        console.log('  offer again:',s.offer||'NONE');await p.keyboard.press('f');s=await p.evaluate(()=>player.go(20));console.log('  again:',s.task);step=0;text='';continue
      }
      if(!twisted&&twist==='down'&&s.t>base+6){
        twisted=true;await hold([]);const r=await p.evaluate(()=>{const m=__probe.jobs.money;__probe.jobs.knockout();return [m,__probe.jobs.money]});s=await p.evaluate(()=>player.go(60))
        console.log('  knocked out',r,s.on?'STILL ON':'job over',s.news.join(' / '));await shot('down')
        s=await p.evaluate(id=>{const m=__probe.jobs.list().find(m=>m.id===id);__probe.goto(m.at.slice(0,2),m.heading??0);return player.go(30)},id)
        console.log('  offer again:',s.offer||'NONE');await p.keyboard.press('f');s=await p.evaluate(()=>player.go(20));console.log('  again:',s.task);step=0;text='';continue
      }
      if(how==='auto'){if(!/AUTO/.test(s.task)&&!s.trip.includes('lift')){await p.keyboard.press('t')}s=await p.evaluate(n=>player.go(n),TICKS*2);continue}
      const k=s.look
      if(touch){
        await stick(k.steer??0,k.push??0)
        if(k.tap){await stick();const b=await p.evaluate(()=>['excursions','ride','leaveTaskVehicle','action'].map(i=>i==='excursions'?'#excursions button':'#'+i).find(q=>{const e=document.querySelector(q);return e&&e.offsetParent!==null&&!e.closest('[hidden]')}));if(b)await p.locator(b).first().tap({timeout:4000}).catch(e=>console.log('  tap failed',b,e.message.split('\n')[0]));s=await p.evaluate(()=>player.go(20));continue}
      }else{
        await hold(k.keys)
        if(k.tap){await p.keyboard.press(k.tap);s=await p.evaluate(()=>player.go(20));continue}
      }
      s=await p.evaluate(([n,b])=>{const r=player.go(b?2:n);return r},[TICKS,k.brief]);if(k.brief){await hold([]);if(touch)await stick();s=await p.evaluate(()=>player.go(8))}
    }
    await hold([]);if(touch)await stick()
    const m=await p.evaluate(id=>{const m=__probe.jobs.list().find(m=>m.id===id);return {money:__probe.jobs.money,best:m.best,medal:m.medal,stalls:player.stalls,stops:player.stops}},id)
    await p.waitForTimeout(800);await shot('end')
    const done=!s.on&&m.money>start.money;if(!done)bad++
    console.log('RESULT',tag,done?'done':'NOT DONE at step '+s.step+'/'+s.of+' '+s.text,Math.round(s.t)+' s · steps '+marks.slice(1).concat(Math.round(s.t-base)).join('/'),m.medal??'','Rs +'+(m.money-start.money),'stalls '+m.stalls,m.stops.slice(0,6).join(' '),'· '+s.finish,'· wall '+Math.round((Date.now()-wall)/1000)+' s')
    // One sheet of all pictures.
    const files=readdirSync(out).filter(f=>f.startsWith(tag+'~')).slice(0,20),W=480,H=touch?222:270,C=4
    await sharp({create:{width:W*C,height:H*Math.ceil(files.length/C),channels:3,background:'#000'}}).composite(await Promise.all(files.map(async(f,i)=>({input:await sharp(out+'/'+f).resize(W,H).toBuffer(),left:i%C*W,top:Math.floor(i/C)*H})))).jpeg({quality:78}).toFile(out+'/sheet-'+tag+'.jpg')
  }
}finally{await browser.close()}
process.exit(bad?1:0)
