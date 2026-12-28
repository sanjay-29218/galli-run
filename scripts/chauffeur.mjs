// Drives a real route through the running page with the keys, as a careful
// person would: node scripts/chauffeur.mjs outDir [taxi|moto|bus…] [x,z x,z heading] [hour] [seconds]
process.env.GALLI_GPU??='metal'
const [out='checks/drive',kind='taxi',from='-2712,1423',to='-2550,-2300',hour='10',seconds='60',rain='0']=process.argv.slice(2)
process.env.GALLI_LIMIT??=String(+seconds+60)
const {openBrowser,capturePage}=await import('./headless.mjs')
const {mkdirSync}=await import('node:fs');mkdirSync(out,{recursive:true})
const pair=s=>s.split(',').map(Number),b=await openBrowser()
try{
  const p=await capturePage(b,1280,800);p.on('pageerror',e=>console.log('PAGE ERROR',e.message))
  await p.evaluate(([kind,from,to,hour,rain])=>{const g=window.__probe;g.setTime(hour,'paused',true);if(rain)g.setWeather({rain,cloud:1,fog:0},true);g.goto(from,0);g.way(to,'Test')},[kind,pair(from),pair(to),+hour,+rain])
  await p.waitForTimeout(1200)
  await p.evaluate(kind=>{
    const g=window.__probe,held={},press=(code,on)=>{if(!!held[code]===on)return;held[code]=on;window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code==='KeyW'?'w':code==='KeyS'?'s':code==='KeyA'?'a':'d',bubbles:true}))}
    const first=g.ahead(6)?.at,here=g.pose().pos;g.mount(kind,here,first?Math.atan2(first[0]-here[0],here[1]-first[1]):0)
    const log=window.__log={start:performance.now(),frames:[],slow:[],stuck:0,back:0,far:0,top:0,places:[],begin:g.ahead(0)?.distance};let last,lost=0,reverse=0,swing=0,side=1
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
    const tick=now=>{
      if(last&&!log.shot){log.frames.push(now-last);if(now-last>34)log.slow.push([Math.round(now-last),+((now-log.start)/1000).toFixed(1),...g.pose().pos.map(Math.round)])};const dt=last?(now-last)/1000:0;last=now
      const s=g.pose(),look=4.5+s.speed*.7,to=g.ahead(look),far=g.ahead(look+14+s.speed)
      if(!to||to.distance<14){for(const k of ['KeyW','KeyA','KeyD','KeyS'])press(k,false);log.done=!!to;return}
      // Left-hand traffic: aim a little left of the middle.
      const dir=Math.atan2(to.at[0]-s.pos[0],s.pos[1]-to.at[1])+(swing>0&&reverse<=0?side*.55:0),off=wrap(dir-s.heading),bend=Math.abs(wrap(Math.atan2(far.at[0]-to.at[0],to.at[1]-far.at[1])-dir))
      const want=Math.max(4,17-bend*13-Math.abs(off)*12)
      log.top=Math.max(log.top,s.speed);if(s.speed<.6)lost+=dt;else lost=0
      if(lost>2.5&&reverse<=0){reverse=1.5;swing=2.6;side=-side;log.back++;log.places.push(s.pos.map(Math.round));lost=0}
      if(s.speed<.6)log.stuck+=dt
      reverse-=dt;swing-=dt
      press('KeyW',reverse<=0&&s.speed<want);press('KeyS',reverse>0||s.speed>want+3)
      press('KeyD',reverse>0?off<0:off>.05);press('KeyA',reverse>0?off>0:off<-.05)
      requestAnimationFrame(tick)
    };requestAnimationFrame(tick)
  },kind)
  const n=6;for(let i=0;i<n;i++){await p.waitForTimeout(+seconds*1000/n);/* Taking a picture stops the page for a moment. */await p.evaluate(()=>{window.__log.shot=true});await p.screenshot({path:`${out}/${kind}-${i}.png`});await p.evaluate(()=>new Promise(r=>setTimeout(()=>{window.__log.shot=false;r()},120)));if(await p.evaluate(()=>window.__log.done))break}
  const r=await p.evaluate(()=>({...window.__log,end:window.__probe.ahead(0)?.distance,info:window.__probe.info().stats}))
  const f=r.frames.sort((a,b)=>a-b),mean=f.reduce((a,b)=>a+b,0)/f.length
  console.log(`${kind}: ${Math.round(r.begin)} m to go → ${Math.round(r.end??0)} m${r.done?' ARRIVED':''}, top ${(r.top*3.6).toFixed(0)} km/h, standing ${r.stuck.toFixed(1)} s, reversed ${r.back}× at ${JSON.stringify(r.places)}; ${(1000/mean).toFixed(0)} fps, p95 ${f[Math.floor(f.length*.95)].toFixed(1)}, p99 ${f[Math.floor(f.length*.99)].toFixed(1)}, worst ${f.at(-1).toFixed(0)} ms, slow [ms,s,x,z] ${JSON.stringify(r.slow.slice(0,12))}; ${r.info.calls} draws ${r.info.tris} tris`)
}finally{await b.close()}
