// Plays jobs in the real page at real speed, with traffic and people in the way: with keys,
// the thumb stick, or Auto. jobs-play-check.mjs plays them all, but without the crowd.
//   node scripts/jobs-page-check.mjs outDir id:keys,id:auto,id:touch,…
// Start it several times for several groups. GALLI_LIMIT is the time allowed in seconds.
process.env.GALLI_GPU??='metal';process.env.GALLI_LIMIT??='420'
const {openBrowser,waitForCity,gameURL}=await import('./headless.mjs'),{mkdirSync}=await import('node:fs')
const out=process.argv[2]??'checks/jobs-page',plan=process.argv[3].split(',').map(t=>t.split(':'))
mkdirSync(out,{recursive:true})
const b=await openBrowser(),pages={}
let bad=0
async function open(touch){
  const p=await b.newPage({viewport:touch?{width:844,height:390}:{width:960,height:540},hasTouch:touch,isMobile:touch})
  p.on('pageerror',e=>{bad++;console.log('ERROR',e.message)})
  await p.addInitScript(()=>localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings','{"quality":"medium"}'))
  if(process.env.GALLI_GPU==='software')await p.addInitScript(waitForCity)
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe?.jobs.list().some(m=>m.chapter),null,{timeout:60000})
  await p.evaluate(()=>{
    document.getElementById('loading')?.remove()
    // What a player's eyes and thumbs would do, ten times a second.
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),g=__probe
    let back=0,still=0,bumps=0
    window.driver={reset(){back=still=bumps=0},get stalls(){return bumps},look(){
      const s=g.pose(),j=g.jobs.state();if(!j)return null
      const d=Math.hypot(j.target[0]-s.pos[0],j.target[1]-s.pos[1]),v=s.ride?.v??s.speed
      let aim=g.ahead(s.ride?4+Math.abs(v)*.6:4)?.at??j.target
      if(d<12)aim=j.target
      const off=wrap(Math.atan2(aim[0]-s.pos[0],s.pos[1]-aim[1])-(s.ride?s.heading:s.yaw??s.heading)),far=g.ahead(8+Math.abs(v)*1.6)?.at??j.target
      const bend=Math.abs(wrap(Math.atan2(far[0]-s.pos[0],s.pos[1]-far[1])-s.heading))
      let want=!s.ride?4:Math.max(3,Math.min(11.5,12-9*bend)),slow=j.vehicle&&!j.gate&&j.step===j.stepCount||/Slow|Stop|Pull|Wait|Park|Load|Brake|below|hold|wait|crawl/.test(j.instruction)
      if(slow)want=Math.min(want,d<j.radius*.8?0:1.2+Math.sqrt(4*Math.max(0,d-j.radius*.6)))
      if(j.aside)want=0
      // Someone or something in front.
      if(s.ride){
        const h=s.heading,u=Math.sin(h),w=-Math.cos(h),near=(x,z,r,least=0)=>{const f=(x-s.pos[0])*u+(z-s.pos[1])*w,o=Math.abs((x-s.pos[0])*w-(z-s.pos[1])*u);if(f>0&&f<4+v*1.1&&o<r)want=Math.min(want,Math.max(least,(f-3.2)*.9))}
        for(const p of g.people())near(...p.at,.6,2.2)
        for(const c of g.cars())near(c.x,c.z,c.w/2+.55)
      }
      if(back>0){back--;return {v,off:-off,want:-3,d}}
      still=v<.4&&want>1?still+1:0
      if(still>22){(window.stops??=[]).push([...s.pos.map(Math.round),+wrap(s.heading).toFixed(1),'aim',...aim.map(Math.round),'by',...g.people().map(p=>[Math.hypot(p.at[0]-s.pos[0],p.at[1]-s.pos[1]),p.kind+(p.seat?' seated':'')]).filter(p=>p[0]<2.2).map(p=>p[1]+' '+p[0].toFixed(1)),...g.around(...s.pos).filter(o=>!o.person&&Math.hypot(o[0]-s.pos[0],o[1]-s.pos[1])<1.8).map(o=>'thing '+Math.hypot(o[0]-s.pos[0],o[1]-s.pos[1]).toFixed(1)+' r'+o[2])].join(' '));bumps++;still=0;back=9+bumps%3*5}
      // Waited long enough behind a parked car: creep on past it.
      if(want<.6&&!slow&&!j.aside){window.held=(window.held??0)+1;if(window.held>35)want=2.5;if(window.held>70)window.held=0}
      return {v,off,want,d}
    }}
  })
  return p
}
try{
  for(const [id,how] of plan){
    const touch=how==='touch',p=pages[touch]??=await open(touch),screen=touch?p.cdp??=await p.context().newCDPSession(p):null
    const down=new Set(),key=async(k,on)=>{if(down.has(k)===on)return;on?down.add(k):down.delete(k);await p.keyboard[on?'down':'up'](k)}
    let thumb=false
    const stick=async(x,y)=>{
      if(x==null){if(thumb)await screen.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});thumb=false;return}
      if(!thumb)await screen.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:100,y:280}]})
      thumb=true;await screen.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:100+x*56,y:280-y*56}]})
    }
    const began=await p.evaluate(id=>{const g=__probe,m=g.jobs.list().find(m=>m.id===id);m.unlocked=true;if(g.pose().ride)g.goto([-250,240],0);g.goto(m.at.slice(0,2),m.heading??0);driver.reset();window.stops=[];return {money:g.jobs.money,ok:g.jobs.begin(id),title:m.title,gold:m.gold,bronze:m.bronze}},id)
    if(!began.ok){bad++;console.log(id,how,'DID NOT START');continue}
    await p.waitForTimeout(700);await p.screenshot({path:out+'/'+id+'-'+how+'-1.jpg',quality:80})
    if(how==='auto')await (p.keyboard.press('t'))
    const start=Date.now(),limit=(began.bronze??150)*1000*1.2+40000,texts=new Set()
    let middle=false,state,fell=0
    for(;;){
      state=await p.evaluate(()=>{const j=__probe.jobs.state(),s=__probe.pose();return j&&{step:j.step,of:j.stepCount,text:j.instruction,fight:j.fight,thrown:!!j.vehicle&&!s.ride,auto:j.auto,time:j.time,pos:s.pos.map(Math.round),down:!!__probe.combat()?.down,foes:__probe.combat()?.foes?.map(f=>({action:f.action,t:f.t,guard:f.guard})),look:driver.look(),task:document.getElementById('taskHUD')?.innerText.replace(/\s+/g,' ')}})
      if(!state||Date.now()-start>limit)break
      texts.add(state.text.replace(/\d+/g,'n'))
      const {look}=state
      if(state.thrown&&how!=='touch'){for(const k of [...down])await key(k,false);await p.keyboard.press('e');await p.waitForTimeout(700);continue}
      if(look&&how!=='auto'){
        if(state.fight&&look.d<16){
          await key('w',false)
          // Mashing one key loses here (fight-play-check.mjs): block what comes, kick a guard open.
          const coming=state.foes?.some(f=>['left','right','kick'].includes(f.action)&&f.t<.6)
          await key('l',!!coming)
          if(!coming){await p.keyboard.press(state.foes?.[0]?.guard?'k':'j');await p.waitForTimeout(120)}
        }else if(touch)await stick(Math.max(-1,Math.min(1,look.off*2.2)),look.v<look.want-.3?1:look.v>look.want+.8?-1:0)
        else{
          await key('w',look.v<look.want-.2);await key('s',look.v>look.want+1.2||look.want<=0&&look.v>.2)
          await key('a',look.off<-.07);await key('d',look.off>.07)
        }
      }
      if(!middle&&Date.now()-start>9000){middle=true;await p.screenshot({path:out+'/'+id+'-'+how+'-2.jpg',quality:80});console.log(id,how,'HUD:',state.task)}
      await p.waitForTimeout(how==='auto'?400:70)
    }
    for(const k of [...down])await key(k,false)
    if(touch)await stick()
    await p.waitForTimeout(900);await p.screenshot({path:out+'/'+id+'-'+how+'-3.jpg',quality:80})
    const end=await p.evaluate(id=>{const m=__probe.jobs.list().find(m=>m.id===id),c=document.getElementById('jobFinish');return {money:__probe.jobs.money,best:m.best,medal:m.medal,card:c.hidden?'no card':c.innerText.replace(/\s+/g,' '),stalls:driver.stalls,stops:stops.slice(0,14),auto:__probe.pose().auto}},id)
    const done=!state&&end.money>began.money
    if(!done){bad++;await p.evaluate(()=>__probe.jobs.quit())}
    console.log(id,how,done?'done':'NOT DONE '+JSON.stringify(state&&{step:state.step,of:state.of,text:state.text,pos:state.pos}),Math.round((Date.now()-start)/1000)+' s',end.medal??'','Rs +'+(end.money-began.money),'stalls',end.stalls,'·',end.card,began.gold?'· gold '+began.gold+' bronze '+began.bronze:'');for(const t of end.stops)console.log('   stopped at',t)
    await p.waitForTimeout(4200)
  }
}finally{await b.close()}
process.exit(bad?1:0)
