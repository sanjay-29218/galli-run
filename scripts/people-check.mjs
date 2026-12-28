// Walks, jogs and stands in real crowds: nobody may pass through the player, a wall or each other.
//   GALLI_OUT=build.html node scripts/people-check.mjs [outDir]
process.env.GALLI_GPU??='metal'
const {openBrowser,capturePage}=await import('./headless.mjs')
const out=process.argv[2],b=await openBrowser();let bad=0
const spots=[['New Road',[455,668]],['Asan',[300,-160]],['Patan',[1590,3600]],['Thamel',[197,-997]],['Boudha',[5228,-1625]],['Bhaktapur',[11773,3765]]].filter(s=>!process.argv[3]||process.argv[3].split(',').includes(s[0]))
try{
  const p=await capturePage(b,1000,640)
  const device=await p.context().newCDPSession(p)
  await device.send('Emulation.setTouchEmulationEnabled',{enabled:true})
  const touch=(type,y)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:284,y}]:[]})
  for(const [name,at] of spots){
    await p.evaluate(at=>{window.__probe.setTime(11,'paused',true);window.__probe.goto(at,0)},at);await p.waitForTimeout(900)
    for(const way of ['stand','walk','jog','sprint']){
      // Step in front of the closest walker, or walk straight at whoever is closest.
      const found=await p.evaluate(way=>{
        const q=window.__probe,me=q.pose().pos,d=w=>Math.hypot(w.at[0]-me[0],w.at[1]-me[1])
        const w=q.people().filter(w=>!w.seat&&d(w)>3.2&&(way!=='stand'||!w.still&&!w.job)).sort((a,b)=>d(a)-d(b))[0];if(!w)return null
        return new Promise(done=>setTimeout(()=>{
          const v=q.people().find(o=>o.id===w.id)??w,u=v.at[0]-w.at[0],s=v.at[1]-w.at[1],l=Math.hypot(u,s)
          if(way==='stand'&&l>.1){q.goto([v.at[0]+u/l*2.4,v.at[1]+s/l*2.4],Math.atan2(-u,s))}
          else{const a=me[0]-v.at[0],b=me[1]-v.at[1],k=Math.hypot(a,b);q.goto([v.at[0]+a/k*3,v.at[1]+b/k*3],Math.atan2(-a,b))}
          done({who:v.kind+(v.job?' '+v.job:''),d:+d(w).toFixed(1)})
        },300))
      },way)
      if(way==='walk'){await touch('touchStart',410);await touch('touchMove',388)}
      if(way==='jog'||way==='sprint')await p.keyboard.down('w')
      if(way==='sprint')await p.keyboard.down('Shift')
      const r=await p.evaluate(async()=>{
        const q=window.__probe,frame=()=>new Promise(requestAnimationFrame),was=new Map(),t0=performance.now()
        let near=9,clutter=0,inside=0,pairs=0,wall=0,n=0,seen=0,jump=0,then=t0,who=null,by=null,twins,stuck
        while(performance.now()-t0<2600){
          const now=await frame(),dt=Math.max(.008,(now-then)/1000);then=now
          const me=q.pose().pos,all=q.people();n++;seen+=all.length
          for(const w of all){
            const d=Math.hypot(w.at[0]-me[0],w.at[1]-me[1]);if(d<near){near=d;who=w.kind+(w.job?' '+w.job:'')}if(d<.5)inside++
            if(w.wall){wall++;stuck=[w.kind,w.job,w.still,w.seat,'shove',w.shove,'held',w.held,'from',...w.from.map(v=>+v.toFixed(2)),'at',...w.at.map(v=>+v.toFixed(2))]}
            if(!w.job&&!w.still&&w.clutter)clutter++
            const o=was.get(w.id);if(o?.n===n-1&&n>4&&d<12){const v=Math.min(99,Math.hypot(w.at[0]-o.at[0],w.at[1]-o.at[1])/dt);if(v>jump){jump=v;by=[w.kind,o.job+'>'+w.job,+d.toFixed(1)]}}
            w.n=n;was.set(w.id,w)
            for(const v of all)if(v.id<w.id&&Math.hypot(w.at[0]-v.at[0],w.at[1]-v.at[1])<.3){pairs++;twins=[w.kind,v.kind,w.job,v.job,w.still,v.still,+d.toFixed(1)]}
          }
        }
        return {near:+near.toFixed(2),who,inside,clutter,pairs,wall,frames:n,people:Math.round(seen/n),fastest:+jump.toFixed(1),by,twins,stuck}
      })
      if(out)await p.screenshot({path:`${out}/${name}-${way}.png`})
      if(way==='walk')await touch('touchEnd')
      await p.keyboard.up('w');await p.keyboard.up('Shift')
      if(r.inside||r.pairs>r.frames*.1||r.wall>r.frames*.1)bad++
      console.log(name.padEnd(10),way.padEnd(6),found?.who??'nobody',JSON.stringify(r))
    }
  }
}finally{await b.close()}
if(bad)process.exitCode=1
