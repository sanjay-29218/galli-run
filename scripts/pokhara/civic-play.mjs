// Plays through the large city places of Pokhara in the built page, with the game's own steps and keys.
//   GALLI_OUT=game.html scripts/pokhara/run scripts/pokhara/civic-play.mjs <folder> [walk ferry zip plane heli drive]
import {gzipSync} from 'node:zlib'
import {readFileSync,mkdirSync} from 'node:fs'
import {openBrowser,gameURL} from '../headless.mjs'
globalThis.POKHARA=true;globalThis.TERRAIN=gzipSync(readFileSync('data/pokhara/terrain.bin')).toString('base64')
const {rise}=await import('../../src/terrain.js'),all=await import('../../src/pokhara/places/index.js')
const {landings}=await import('../../src/pokhara/activities.js')
const [out,...parts]=process.argv.slice(2),wants=k=>!parts.length||parts.includes(k)
mkdirSync(out,{recursive:true})
const keys=['airport','basundhara','bhadrakali','bus','campus','chowk','fishtail','gumba','hemja','hospital','international','memorial','mountain','stadium','zip']
const {index}=await import('./real.mjs')
// A way round walls and up stairs on a half metre grid; walking it is the game's own work.
const cell=.5,height=(p,x,z)=>rise(x,z)+(p.floor?.(x,z)??0),r1=v=>Math.round(v*10)/10
// A riser of 42 cm is the most the legs manage.
const stair=(p,a,b)=>{let y=height(p,...a);for(let i=1;i<5;i++){const h=height(p,a[0]+(b[0]-a[0])*i/4,a[1]+(b[1]-a[1])*i/4);if(Math.abs(h-y)>.42)return false;y=h}return true}
function route(p,a,b){
  const pad=95,x0=Math.min(a[0],b[0])-pad,z0=Math.min(a[1],b[1])-pad,w=Math.ceil((Math.abs(a[0]-b[0])+pad*2)/cell)+1,h=Math.ceil((Math.abs(a[1]-b[1])+pad*2)/cell)+1,id=(x,z)=>Math.round((x-x0)/cell)+Math.round((z-z0)/cell)*w
  const at=n=>[x0+n%w*cell,z0+(n/w|0)*cell],open=new Int8Array(w*h),high=new Float32Array(w*h)
  const ok=n=>{if(!open[n]){const [x,z]=at(n);open[n]=index.inside(x,z,.46)||(p.trees??[]).some(t=>Math.abs(t[0]-x)<.8&&Math.abs(t[1]-z)<.8&&!['rose','marigold'].includes(t[2]))||index.wet(x,z)&&!p.floor?.(x,z)?-1:1;high[n]=height(p,x,z)}return open[n]>0}
  const from=new Int32Array(w*h).fill(-1),s=id(...a),g=id(...b);let front=[s];from[s]=s;ok(s)
  while(front.length&&from[g]<0){const next=[];for(const n of front){const x=n%w,z=n/w|0;for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=x+i,v=z+j,m=u+v*w;if(u<0||v<0||u>=w||v>=h||from[m]>=0||!ok(m)||!stair(p,at(n),at(m)))continue;from[m]=n;next.push(m)}}front=next}
  if(from[g]<0)return null
  const all=[];for(let n=g;n!==s;n=from[n])all.push(at(n));return all.reverse().filter((_,i,q)=>i%3===2||i===q.length-1)
}
// Every stop and up to ten of the people: whoever stands there got there on foot.
const tours=Object.fromEntries((wants('walk')?keys:[]).map(k=>{
  const p=all[k],open=([x,z])=>{for(let r=0;r<2.6;r+=.3)for(let t=0;t<6.28;t+=.7){const q=[x+r*Math.cos(t),z+r*Math.sin(t)];if(!index.inside(...q,.46)&&!(index.wet(...q)&&!p.floor?.(...q)))return q}}
  const pick=(p.visitors??[]).filter((_,i,a)=>a.length<11||i%Math.ceil(a.length/10)===0).map(v=>[v.x,v.z]),left=[...p.stops.map(s=>s.slice(0,2)),...pick].map(q=>open(q)??q),ways=[]
  let at=left.shift();const start=at
  while(left.length){left.sort((a,b)=>Math.hypot(a[0]-at[0],a[1]-at[1])-Math.hypot(b[0]-at[0],b[1]-at[1]));const to=left.shift(),way=route(p,at,to);ways.push([to,way]);if(way)at=to}
  return [k,[start,ways]]
}))
const browser=await openBrowser();let bad=0
const fail=(...a)=>{bad++;console.log('FAIL',...a)}
try{
  const page=await browser.newPage({viewport:{width:960,height:600}});page.setDefaultTimeout(200000)
  page.on('pageerror',e=>fail(String(e.stack??e).slice(0,500)));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
  await page.addInitScript(q=>{localStorage.setItem('galli-settings',JSON.stringify({quality:q}));window.__stepViews=true},process.env.GALLI_QUALITY||'medium')
  await page.goto(gameURL+'#qa');await page.waitForFunction(()=>window.__probe,null,{polling:300})
  await page.evaluate(()=>{document.getElementById('loading')?.remove();__probe.setTime(10,'paused',true);__probe.manualFrames(true)})
  await page.waitForFunction(()=>__probe.cars().length&&__probe.people().length,null,{polling:300,timeout:60000}).catch(()=>console.log('no traffic yet'))
  const shot=async n=>{await page.evaluate(()=>{for(let i=0;i<10;i++)__probe.tripDraw()});await page.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:86})}
  if(wants('walk'))for(const [k,[start,ways]] of Object.entries(tours)){
    const r=await page.evaluate(([start,ways])=>{
      const q=__probe,miss=[];let walked=0
      q.look(null);q.goto(start,0);let s=q.pose()
      for(const [to,way] of ways){
        if(!way){miss.push(['no way to',...to.map(Math.round)]);continue}
        let stuck=0
        for(const p of way){let n=0;for(;n<60;n++){const dx=p[0]-s.pos[0],dz=p[1]-s.pos[1];if(Math.hypot(dx,dz)<.5)break;const o=s.pos;q.step(3,[dx,dz,2.4]);s=q.pose();walked+=Math.hypot(s.pos[0]-o[0],s.pos[1]-o[1])}if(n===60&&++stuck>2){miss.push(['stuck at',...s.pos.map(v=>+v.toFixed(1)),'on the way to',...to.map(Math.round)]);q.goto(to,0);s=q.pose();break}}
      }
      return {walked:Math.round(walked),miss}
    },[start,ways])
    console.log('walk',k,ways.length+1,'spots',r.walked,'m',JSON.stringify(r.miss));if(r.miss.length)bad++
  }
  if(wants('ferry'))for(const from of [0,1]){
    await page.evaluate(p=>{__probe.look(null);__probe.goto(p,0);__probe.tripDraw();__probe.tripStep(1)},landings[from].ashore)
    await page.keyboard.press('e');let s=await page.evaluate(()=>__probe.tripStep(60,{throttle:1}))
    if(s.trip?.kind!=='raft'){fail('ferry did not start at',landings[from].name);continue}
    s=await page.evaluate(()=>__probe.tripStep(60*8,{throttle:1}));await shot('ferry-'+from)
    s=await page.evaluate(()=>{let s,n=0;do s=__probe.tripStep(60,{throttle:1});while(s.trip&&++n<120);return {...s,n,pose:__probe.pose().pos}})
    const d=Math.hypot(s.pose[0]-landings[1-from].ashore[0],s.pose[1]-landings[1-from].ashore[1])
    console.log('ferry from',landings[from].name,'arrived after',s.n+9,'s,',d.toFixed(2),'m from the landing');if(s.trip||d>1)fail('ferry')
    await shot('ferry-end-'+from)
  }
  if(wants('zip')){
    await page.evaluate(p=>{__probe.look(null);__probe.goto(p,0);__probe.tripDraw();__probe.tripStep(1)},all.zip.stops[0].slice(0,2))
    await page.keyboard.press('e');let s=await page.evaluate(()=>__probe.tripStep(60*4))
    if(s.trip?.kind!=='zip'&&s.trip?.kind!=='zipline')fail('zip did not start',s.trip?.kind)
    await shot('zip-start');await page.evaluate(()=>__probe.tripStep(60*18));await shot('zip-mid')
    s=await page.evaluate(()=>{let s,n=0;do s=__probe.tripStep(60);while(s.trip&&++n<200);return {...s,n}})
    const h=all.hemja.at,d=Math.hypot(s.pos[0]-h[0],s.pos[1]-h[1]);console.log('zip done after',s.n+22,'s,',d.toFixed(1),'m from the middle of the Hemja deck');if(s.trip||d>30)fail('zip')
    await shot('zip-end')
  }
  // Flying: the pilot steers for points and runways with the same inputs as a player.
  await page.evaluate(()=>{
    const q=__probe,clamp=(v,a=-1,b=1)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),ride=()=>q.pose().ride
    window.__pilot={
      ground(way,pace=9){for(const p of way)for(let i=0;i<900;i++){const s=q.pose(),dx=p[0]-s.pos[0],dz=p[1]-s.pos[1];if(Math.hypot(dx,dz)<9)break;q.step(6,null,{throttle:s.ride.v<pace?1:-.3,steer:clamp(wrap(Math.atan2(dx,-dz)-s.heading)*2),climb:0})}return q.pose()},
      up(a,b){let run=0,o=q.pose().pos,crash=0;for(let i=0;i<900;i++){const s=q.pose(),h=Math.atan2(b[0]-a[0],a[1]-b[1]),c=(s.pos[0]-a[0])*Math.cos(h)+(s.pos[1]-a[1])*Math.sin(h);q.step(4,null,{throttle:1,climb:1,steer:clamp(wrap(h-clamp(c*.03,-.5,.5)-s.heading)*2)});const n=q.pose();if(n.ride.agl<.1)run=Math.hypot(n.pos[0]-o[0],n.pos[1]-o[1]);if(n.ride.agl>90)return {run:Math.round(run),pos:n.pos.map(Math.round)}}return {failed:q.pose()}},
      to(p,near=160,H=170){let least=1e9;for(let i=0;i<4000;i++){const s=q.pose(),dx=p[0]-s.pos[0],dz=p[1]-s.pos[1];least=Math.min(least,s.ride.agl);if(Math.hypot(dx,dz)<near)return {least:Math.round(least),y:Math.round(s.y)};q.step(4,null,{throttle:s.ride.v<62?1:0,climb:clamp((H-s.ride.agl)*.05),steer:clamp(wrap(Math.atan2(dx,-dz)-s.heading)*1.4)})}return {failed:q.pose()}},
      land(a,b){ // touches down 220 m behind `a`, rolling to `b`
        const h=Math.atan2(b[0]-a[0],a[1]-b[1]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);let touch=null
        for(let i=0;i<6000;i++){
          const s=q.pose(),x=s.pos[0]-a[0],z=s.pos[1]-a[1],along=x*Math.sin(h)-z*Math.cos(h),c=x*Math.cos(h)+z*Math.sin(h),left=220-along,want=Math.max(0,left*.075),down=s.ride.landed
          if(down&&!touch)touch={along:Math.round(along),off:+c.toFixed(1),v:+s.ride.v.toFixed(0)}
          if(down&&s.ride.v<1.5)return {touch,stop:Math.round(along),length:Math.round(L),off:+c.toFixed(1),pos:s.pos.map(Math.round)}
          const e=(want-s.ride.agl)/14
          q.step(3,null,{throttle:down?-1:s.ride.agl<4&&along>0?-.4:s.ride.v<37?1:s.ride.v>43?-1:.2,climb:down?0:clamp(e-.36*(left>0?37/43:1),-1,1),steer:clamp(wrap(h-clamp(c*.012,-.8,.8)-s.heading)*(down?2:1.5))})
        }
        return {failed:q.pose(),touch}
      },
      heli(p,H=60){
        for(let i=0;i<200&&ride().agl<H*.7;i++)q.step(6,null,{climb:1})
        for(let i=0;i<6000;i++){
          const s=q.pose(),dx=p[0]-s.pos[0],dz=p[1]-s.pos[1],d=Math.hypot(dx,dz),off=wrap(Math.atan2(dx,-dz)-s.heading),want=Math.min(50,d*.22),low=d<3&&s.ride.v<2
          if(s.ride.landed&&d<6)return {d:+d.toFixed(1),y:+s.y.toFixed(1),seconds:Math.round(i/15)}
          q.step(4,null,{throttle:d<2?clamp(-s.ride.v*.3):Math.abs(off)>.8?0:clamp((want-s.ride.v)*.3),steer:d<2?0:clamp(off*2),climb:low?-.7:clamp((H-s.ride.agl)*.08)})
        }
        return {failed:q.pose()}
      }
    }
  })
  const board=async(p,kind)=>{
    // `null`: back in from where the pilot got out.
    await page.evaluate(p=>{__probe.look(null);if(p)__probe.goto(p,0);for(let i=0;i<4;i++)__probe.tripDraw()},p)
    await page.evaluate(()=>__probe.combatStep(8));await page.keyboard.press('e');await page.evaluate(()=>__probe.combatStep(2))
    const r=await page.evaluate(()=>__probe.pose().ride?.kind);if(r!==kind)fail('no',kind,'to board at',p,r);return r===kind
  }
  const off=async what=>{await page.keyboard.press('e');const r=await page.evaluate(()=>{__probe.combatStep(2);return __probe.pose()});if(r.ride)fail('cannot get out',what);else console.log(' got out,',what,r.pos.map(Math.round))}
  const fly=(f,...a)=>page.evaluate(([f,a])=>__pilot[f](...a),[f,a]),tell=(n,r)=>{console.log(n,JSON.stringify(r));if(r.failed)fail(n)}
  const old=[[1743.7,399.4],[816.5,1509.9]],intl=[[3425.3,2322.9],[5520.7,3321.2]],along=(a,b,d)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l]}
  if(wants('plane')){
    if(!await board([4522.4,2517.6],'plane'))await page.evaluate(()=>__probe.mount('plane',[4520,2520],2))
    await shot('plane-board')
    tell('taxi to the runway',await page.evaluate(w=>{const s=__pilot.ground(w);return {pos:s.pos.map(Math.round),y:+s.y.toFixed(1)}},[[4475,2620],[4436,2700],along(...intl,1110),along(...intl,1040)]))
    await shot('plane-runway');tell('take off, international',await fly('up',along(...intl,1000),intl[0]));await shot('plane-climb')
    tell('fly',await fly('to',along(...old,-1900)));tell('approach old',await fly('to',along(...old,-1100),120,85));await shot('plane-final')
    tell('land, old airport',await fly('land',...old));await shot('plane-old');await off('plane at the old airport')
    await page.evaluate(([p,h])=>__probe.mount('plane',p,h),[along(old[1],old[0],60),Math.atan2(old[0][0]-old[1][0],old[1][1]-old[0][1])])
    tell('take off, old airport',await fly('up',old[1],old[0]));await shot('plane-old-climb')
    tell('fly back',await fly('to',along(...intl,-1900)));tell('approach international',await fly('to',along(...intl,-1100),120,85));await shot('plane-final-intl')
    tell('land, international',await fly('land',...intl));await shot('plane-intl');await off('plane at the new airport')
  }
  if(wants('heli')){
    if(!await board([751.4,1364.6],'heli'))await page.evaluate(()=>__probe.mount('heli',[749,1367],0))
    await shot('heli-board')
    const spot=await page.evaluate(()=>{for(let r=0;r<120;r+=6)for(let a=0;a<6.28;a+=.4){const p=[4555+r*Math.cos(a),2600+r*Math.sin(a)];if(__probe.clearAt(...p,10))return p}})
    tell('helicopter to the new airport',await fly('heli',spot));await shot('heli-intl');await off('helicopter at the new airport')
    if(!await board(null,'heli'))await page.evaluate(p=>__probe.mount('heli',p,0),spot)
    tell('helicopter back',await fly('heli',[749,1367]));await shot('heli-old');await off('helicopter at the old airport')
  }
  if(wants('drive')){
    await page.evaluate(()=>__probe.manualFrames(false))
    // By hand along the left of the road: right round the circle clockwise and out by the next arm; through the bus park's lanes.
    const left=(way,o)=>way.map((p,i)=>{const a=way[Math.max(0,i-1)],b=way[Math.min(way.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [p[0]+(b[1]-a[1])/l*o,p[1]-(b[0]-a[0])/l*o]})
    const round=(from,to,r=15.6)=>Array.from({length:Math.ceil((to-from)/.2)+1},(_,i)=>{const t=Math.min(to,from+i*.2);return [1672.4+r*Math.cos(t),1+r*Math.sin(t)]})
    const loop=[...left([[1738,-90],[1722,-67],[1704,-42]],3),...round(-.75,2*Math.PI+1.95),...left([[1651,36],[1638,54],[1623,77]],3)]
    const park=[...left([[432,1074],[405,1059],[381,1044]],3),[370,1037],[365,1028.5],[363.4,1022],[386,982],[405,959],[426,933],[416,925],[402,918],[386,944],[369,972],[358,967],[344,985],[330,1006]]
    for(const [name,kind,from,goals,path] of [['chowk','taxi',loop[0],[loop.at(-1)],loop],['chowk bus','bus',loop[0],[loop.at(-1)],loop],['bus park','micro',park[0],[park.at(-1)],park],['bus gate','bus',[386,982],[[362,1026],[263,972]]]]){
      await page.evaluate(([kind,from,to])=>{const q=__probe;q.look(null);q.goto(from,0);q.way(to,'Test')},[kind,from,goals[0]]);await page.waitForTimeout(700)
      const run=page.evaluate(([kind,goals,path])=>new Promise(done=>{
        const g=__probe,held={},press=(code,on)=>{if(!!held[code]===on)return;held[code]=on;window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,key:code.slice(3).toLowerCase(),bubbles:true}))},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
        // Along a given line: `leg` moves on as the car passes each point, and the aim runs `m` metres ahead of it.
        let leg0=0;const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
        const ahead=!path?m=>g.ahead(m):m=>{const at=g.pose().pos;while(leg0<path.length-1&&(dist(at,path[leg0+1])<dist(path[leg0],path[leg0+1])||dist(at,path[leg0])<2.5))leg0++
          let i=leg0,o=at,left=m;while(i<path.length-1&&dist(o,path[i])<left){left-=dist(o,path[i]);o=path[i++]}
          const l=dist(o,path[i])||1,k=Math.min(1,left/l);return {at:[o[0]+(path[i][0]-o[0])*k,o[1]+(path[i][1]-o[1])*k],distance:leg0>=path.length-2?dist(at,path.at(-1)):99}}
        const first=ahead(6)?.at,here=g.pose().pos;g.mount(kind,here,first?Math.atan2(first[0]-here[0],here[1]-first[1]):0)
        const log={reached:0,reversed:[],metres:0,cars:0,slow:0,frames:0};let last,lost=0,reverse=0,swing=0,side=1,leg=0,o=here,start=performance.now()
        const tick=now=>{
          const dt=last?Math.min(.1,(now-last)/1000):0;if(last){log.frames++;if(now-last>34)log.slow++}last=now
          const s=g.pose(),look=4.5+s.speed*(path?.35:.7),to=ahead(look),far=ahead(look+(path?6:14)+s.speed);log.metres+=Math.hypot(s.pos[0]-o[0],s.pos[1]-o[1]);o=s.pos
          if(log.frames%30===0)log.cars=Math.max(log.cars,g.cars().filter(c=>Math.hypot(c.x-s.pos[0],c.z-s.pos[1])<60&&!c.parked).length)
          if(to&&to.distance<14&&now-leg>1500){log.reached++;leg=now;if(log.reached<goals.length)g.way(goals[log.reached],'Test')}
          if(log.reached===goals.length||now-start>90000){for(const k of ['KeyW','KeyA','KeyD','KeyS'])press(k,false);done({...log,metres:Math.round(log.metres),seconds:Math.round((now-start)/1000),end:s.pos.map(Math.round)});return}
          if(to){
            const dir=Math.atan2(to.at[0]-s.pos[0],s.pos[1]-to.at[1])+(swing>0&&reverse<=0?side*.55:0),off=wrap(dir-s.heading),bend=Math.abs(wrap(Math.atan2(far.at[0]-to.at[0],to.at[1]-far.at[1])-dir)),want=Math.max(3.5,(path?8:14)-bend*(path?4:12)-Math.abs(off)*(path?5:11))
            if(s.speed<.6)lost+=dt;else lost=0
            if(lost>2.5&&reverse<=0){reverse=1.5;swing=2.6;side=-side;log.reversed.push(s.pos.map(Math.round));lost=0}
            reverse-=dt;swing-=dt
            press('KeyW',reverse<=0&&s.speed<want);press('KeyS',reverse>0||s.speed>want+3);press('KeyD',reverse>0?off<0:off>.05);press('KeyA',reverse>0?off>0:off<-.05)
          }
          requestAnimationFrame(tick)
        };requestAnimationFrame(tick)
      }),[kind,goals,path])
      for(let i=0;i<2;i++){await page.waitForTimeout(5500);await page.screenshot({path:`${out}/drive-${name.replace(' ','-')}-${i}.jpg`,type:'jpeg',quality:86})}
      const r=await run;console.log('drive',name,kind,JSON.stringify(r));if(r.reached<goals.length)fail('drive',name)
    }
  }
}finally{await browser.close()}
console.log(bad,'failures')
if(bad)process.exitCode=1
