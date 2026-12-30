// The hills round Pokhara: where things stand, what is solid, what one can walk, and the rules of the sports.
//   sh scripts/pokhara/run scripts/pokhara/hills-check.mjs [villages|reach0|reach1|steps|play|views|sports|trail|draw]
// Each part stands alone: run them side by side.
import assert from 'node:assert/strict'
import {boardRaft} from '../../src/pokhara/activities.js'
import {index,data,rise} from './real.mjs'
import {settled,bungeePlace,raftPlace,trailPlace,lookouts,hillPlaces,jumpSite,herd,baked,hangar,strip,span,stage} from '../../src/pokhara/hills/index.js'
import {places} from '../../src/pokhara/places.js'
import {inside} from '../../src/pokhara/places/site.js'
import {kit} from '../../src/pokhara/hills/load.js'
import {back} from '../../src/pokhara/hills/shape.js'
import * as R from '../../src/pokhara/hills/rules.js'
const only=process.argv[2],part=(name,f)=>{if(!only||only===name){const t=performance.now();f();console.log(name,'ok',Math.round(performance.now()-t)+' ms')}}
const {hypot,abs,min,max,PI,sin,cos}=Math
// The floor as the game's walker meets it, above the lake, and a walk of 5 cm paces along a line.
const level=(x,z,y=0)=>rise(x,z)+max(index.raised(x,z,y)??0,.002)
function walk(name,points,step=.42){
  let y=level(...points[0])
  for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i],n=Math.ceil(hypot(q[0]-p[0],q[1]-p[1])*20)
    for(let j=1;j<=n;j++){const x=p[0]+(q[0]-p[0])*j/n,z=p[1]+(q[1]-p[1])*j/n,h=level(x,z)
      assert.ok(abs(h-y)<=step,`${name}: step ${(h-y).toFixed(2)} at ${x.toFixed(1)},${z.toFixed(1)}`)
      assert.ok(!index.inside(x,z,.24),`${name}: blocked at ${x.toFixed(1)},${z.toFixed(1)}`);y=h}}
}
// Which of these places can one not get to on foot from here? One flood over a half-metre grid for all of
// them, every cell looked at once.
function cutOff(from,goals,size=130,near=1.2){
  const S=.5,n=Math.round(size/S),w=2*n+1,high=new Float32Array(w*w).fill(NaN),seen=new Uint8Array(w*w),left=new Set(goals)
  const at=k=>[from[0]+(k%w-n)*S,from[1]+((k/w|0)-n)*S],height=k=>{if(high[k]!==high[k])high[k]=level(...at(k));return high[k]}
  let todo=[n*w+n];seen[todo[0]]=1
  while(todo.length&&left.size){
    const next=[]
    for(const k of todo){
      const [x,z]=at(k),h=height(k),i=k%w
      for(const g of left)if(hypot(x-g[0],z-g[1])<near)left.delete(g)
      for(const q of [i?k-1:-1,i<w-1?k+1:-1,k-w,k+w]){
        if(q<0||q>=w*w||seen[q])continue
        const p=at(q);if(index.inside(...p,.3)||index.wet(...p)){seen[q]=1;continue}
        if(abs(height(q)-h)<=.55){seen[q]=1;next.push(q)}
      }
    }
    todo=next
  }
  return [...left]
}
const reachable=(from,to,size,near)=>!cutOff(from,[to],size,near).length

part('villages',()=>{
  assert.equal(settled.length,8);assert.equal(new Set(hillPlaces.map(p=>p.name)).size,hillPlaces.length)
  const names=new Set(places.filter(p=>!p.hill).map(p=>p.name));for(const p of hillPlaces)assert.ok(!names.has(p.name),p.name)
  const own=new Set(places.filter(p=>!p.hill).flatMap(p=>p.ids.map(n=>n%65521)));let houses=0
  for(const p of settled){
    const {v}=p;houses+=p.houses.length
    assert.ok(v.bar&&v.tap&&v.dhara&&v.sheds.length&&v.stacks.length&&v.fields.length&&v.stairs.length,p.name+' lacks something')
    assert.ok(p.houses.some(h=>h.kind===1)&&p.houses.some(h=>h.kind===0),p.name+' has only one kind of house')
    // Each stone house stands on a mapped one: the same middle, and that one is no longer drawn.
    const seeds=new Map();for(let i=Math.floor((v.at[0]-140)/64);i<=(v.at[0]+140)/64;i++)for(let j=Math.floor((v.at[1]-140)/64);j<=(v.at[1]+140)/64;j++)for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++)if(data.hidden(n))seeds.set(data.seed[n],n)
    p.houses.forEach((h,i)=>{
      const n=seeds.get(p.ids[i]);assert.ok(n!==undefined&&data.hidden(n),p.name+' house without a footprint')
      const ring=data.building(n)[0],poly=[];for(let k=0;k<ring.length;k+=2)poly.push([ring[k]*.1,ring[k+1]*.1])
      // The surveyor's corners are not all square: a hand's breadth or two is allowed.
      const off=([x,z])=>inside(poly,x,z)?0:min(...poly.map((a,k)=>{const b=poly[(k+1)%poly.length],u=b[0]-a[0],v=b[1]-a[1],t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v)));return hypot(a[0]+u*t-x,a[1]+v*t-z)}))
      for(const q of p.solids[i])assert.ok(off(q)<.55,p.name+' house leaves its footprint by '+off(q).toFixed(2))
      assert.ok(index.inside(h.x,h.z,.1),p.name+' house is not solid')
    })
    for(const poly of p.solids.slice(p.houses.length))for(const [x,z] of poly)assert.ok(!index.onRoad(x,z,0,true),p.name+' blocks a street at '+[x,z])
    assert.ok(!index.inside(...v.stop,.4)&&!index.wet(...v.stop),p.name+' arrival is blocked')
    // The way to the chautari and up its two steps, and every stone stair from foot to head.
    const [x,z]=v.bar,a=Math.atan2(v.stop[1]-z,v.stop[0]-x);walk(p.name+' chautari',[v.stop,[x+3.2*cos(a),z+3.2*sin(a)],[x+1.4*cos(a),z+1.4*sin(a)]],.5)
    for(const s of p.stairs)walk(p.name+' stairs',[s.P(-.6,0),s.P(s.L+.4,0)])
  }
  console.log('houses',houses,'herd',herd.length)
  for(const [k,x,z] of herd)assert.ok(!index.inside(x,z,.25)&&!index.wet(x,z),k+' in a wall')
})

// From the chautari to the tap, the spout and the sheds. Four villages a part, so the two can run side by side.
for(const half of [0,1])part('reach'+half,()=>{
  for(const p of settled.filter((_,i)=>i%2===half)){
    const {v}=p,goals=[v.tap,v.dhara,v.sheds[0]].map(t=>{const c=cos(t[2]),s=sin(t[2]);return [t[0]-s*2.3,t[1]+c*2.3]})
    assert.deepEqual(cutOff(v.stop,goals),[],p.name+' has places nobody can walk to')
  }
})

// The same ways with the game's own walker, who is wider than a line and meets walls, water and people.
const {Group,Object3D,PerspectiveCamera}=await import('three'),{Batch}=await import('../../src/batch.js')
const {newSession}=await import('../../src/session.js')
part('steps',()=>{
  const s=newSession(data,index),faults=[]
  const go=(name,points,pace)=>{
    s.visit(points[0],0);const p0=s.state().pos
    if(hypot(p0[0]-points[0][0],p0[1]-points[0][1])>1)return faults.push(name+': cannot stand at the start')
    for(const [i,q] of points.slice(1).entries()){
      let t=0
      for(;t<900;t++){const {pos:p}=s.state(),d=hypot(q[0]-p[0],q[1]-p[1]);if(d<.3)break;s.step(1/30,[(q[0]-p[0])/d,(q[1]-p[1])/d,pace]);if(s.events.some(e=>e[0]==='swept'))faults.push(name+': swept away');s.events.length=0}
      if(t===900){const {pos,y}=s.state();return faults.push(`${name}: stuck before point ${i+1} at ${pos.map(v=>v.toFixed(2))} y ${y.toFixed(2)}`)}
    }
  }
  const S=stage,up=[bungeePlace.stops[0].slice(0,2),S.at(S.t,span.w/2-.7),S.at(S.t,S.first+.5),S.at(S.t,S.lip-.55)]
  // Slowly, running, and at a sprint; up and down again.
  for(const pace of [1.4,3,6]){go('platform up '+pace,up,pace);assert.ok(faults.length||s.state().y+rise(...s.state().pos)>jumpSite().top-.1,'not on the platform');go('platform down '+pace,up.slice().reverse(),pace)}
  // Where a jump ends one stands on the platform.
  s.visit(R.bungee(jumpSite()).home,0);{const q=s.state();assert.ok(abs(q.y+rise(...q.pos)-jumpSite().top)<.05,'after the jump: '+q.y)}
  for(const p of settled){
    const {v}=p,[x,z]=v.bar,a=Math.atan2(v.stop[1]-z,v.stop[0]-x);go(p.name+' chautari',[v.stop,[x+1.5*cos(a),z+1.5*sin(a)]],2)
    for(const q of p.stairs)go(p.name+' stairs',[q.P(-.6,0),q.P(q.L+.4,0)],2)
  }
  for(const p of lookouts)go(p.name,[p.stops[0].slice(0,2),p.at],2)
  for(const p of hillPlaces)for(const [x,z] of p.stops){const q=index.push(x,z,.4);if(!q||hypot(x-q[0],z-q[1])>1.5)faults.push(p.name+' stop')}
  assert.deepEqual(faults,[])
})

// A whole visit to each sport the way src/pokhara/trips.js runs it: E at the spot, pictures, back on one's feet.
const sportsPack=(await import('../../src/pokhara/hills/draw.js')).default
part('play',()=>{
  const s=newSession(data,index),told=[],marks=[]
  kit.open(sportsPack,index)
  kit.host={session:s,release(){},notify:t=>told.push(t),world:{yaw:0,recenter(h){this.yaw=h}},way:{mark:(p,n)=>marks.push(n),clear(){marks.push(null)}},audio:{play(){}}}
  const {sports}=kit.ready
  // The lodge's rope ferry is controlled by trips.js, even once the hill pack is loaded.
  const ferry=boardRaft()
  assert.equal(sports.own(ferry),false)
  assert.equal(sports.tick(ferry,.05,{}),undefined)
  // The figures as well: every picture has whole numbers in it, and the man of the crew keeps clear of the jumper.
  const scene=new Group(),heap=[],eye=new PerspectiveCamera(60,1.6),part=(parent,make)=>{const mesh=new Object3D();parent.add(mesh);return {mesh,update(q){const b=new Batch();make(b,q);const d=b.data.buffer.subarray(0,b.data.length);assert.ok(d.length%30===0&&d.every(Number.isFinite),'a broken figure');heap.push(d.length/30)}}}
  const figures=kit.ready.rigs({part,scene,Group})
  assert.equal(figures.mine(ferry),false)
  const film=(r,n)=>{if(n%(r.kind==='bungee'?3:24))return;figures.update(r,false);if(r.kind==='bungee'){const m=scene.getObjectByName('mate'),[u,o]=back(stage.at(stage.t,0),stage.yaw,[m.position.x,m.position.z])
      assert.ok(m.visible&&abs(u)<stage.half-.3&&o>stage.first+.3&&o<stage.lip-.3,'the crew leaves the platform');if(r.phase!=='fall'&&r.phase!=='winch')closest=min(closest,hypot(m.position.x-r.pos[0],m.position.z-r.pos[1]))}
    if(figures.mine(r)){figures.chase(eye,r,r.heading,0,n%48>23||n%6===3);assert.ok(eye.position.toArray().every(Number.isFinite))}}
  const at=(p,h=0)=>{s.visit(p,h);for(let i=0;i<20;i++)s.step(1/30,null,{});return sports.offer(s.state())}
  const run=(name,p,input,limit)=>{
    const o=at(p);assert.ok(o?.make,name+' is not offered: '+o?.label)
    s.stop();const r=o.make({});let end,t=0,n=0
    for(;t<limit&&!end?.at;t+=.05){if(name!=='ultralight'||n<900)film(r,n++);end=sports.tick(r,.05,input(r,t));sports.hud(end.at?null:r,s.state(),false,.05);if(!end.at)s.step(.05,null,{excursion:r})}
    assert.ok(end?.at,name+' does not end');s.visit(end.at,end.heading??0);for(let i=0;i<40;i++)s.step(1/30,null,{})
    const q=s.state(),dry=!index.wet(...q.pos)||(index.raised(...q.pos)??0)>.3
    assert.ok(!index.inside(...q.pos,.3)&&dry&&hypot(q.pos[0]-end.at[0],q.pos[1]-end.at[1])<2&&q.y>-.5,`${name} ends in a bad place: ${end.at} ${q.pos} y ${q.y} inside ${index.inside(...q.pos,.3)} dry ${dry}`)
    console.log(name,R.clock(t),end.text);return {r,end}
  }
  let closest=9
  const none={throttle:0,steer:0}
  const lip=S0=>stage.at(stage.t,stage.lip-1.6)
  assert.equal(run('bungee',lip(),r=>r.phase==='count'&&r.count>=3?{...none,drift:true}:none,90).r.timing,'perfect')
  // The button on a telephone does the same as the keys; before the count it is the way out.
  {const {r}=run('button',lip(),r=>{if(r.phase==='count'&&r.count>=3)sports.press(r);return none},90);assert.equal(r.timing,'perfect')}
  {const {r}=run('step back',lip(),(r,t)=>{if(t>2)sports.press(r);return none},90);assert.ok(r.chicken)}
  console.log('crew keeps',closest.toFixed(2)+' m');assert.ok(closest>.45&&closest<1,'the crew stands in the jumper')
  // From the road beside the platform nothing is offered.
  assert.ok(!at(stage.at(stage.t,span.w/2-1)))
  run('raft',baked.banks[0],()=>({throttle:1,steer:0}),900)
  {const {end}=run('ultralight',hangar,()=>none,900);assert.match(end.text,/runway/)}
  for(const p of lookouts){const o=at(p.at);assert.ok(o.act,p.name);kit.host.world.yaw=p.v.turn;assert.equal(o.label==='Read the board'||o.label==='Photo of the range',true);sports.offer(s.state()).act(s.state())}
  // Down from Sarangkot: on the bicycle from gate to gate.
  const [gx,gz]=trailPlace.stops[0],o=at([gx,gz]);assert.match(o.label,/Downhill/);o.act(s.state());assert.equal(s.state().ride?.kind,'mountain')
  assert.ok(sports.run);assert.equal(marks.at(-1),'Gate 1')
  for(const c of trailPlace.v?.checks??baked.trail.checks)for(let i=0;i<20;i++)sports.hud(null,{...s.state(),pos:[c[0],c[1]]},false,.5)
  assert.equal(sports.run,null);assert.equal(marks.at(-1),null)
})

part('views',()=>{
  for(const p of lookouts){
    walk(p.name,[p.stops[0].slice(0,2),p.at])
    assert.ok(p.v.sees.length>=6)
    // On the board from left to right as the summits stand from west to east.
    const off=p.v.sees.map(k=>[baked.peaks[k][0],R.toward(p.at,p.v.turn,baked.peaks[k].slice(3,5))]);for(const [n,o] of off)assert.ok(abs(o)<.75,p.name+' '+n+' '+o)
  }
  const fish=baked.peaks.find(p=>p[0]==='Machhapuchhre');assert.ok(abs(R.bearing([0,0],fish.slice(3,5))-Math.atan2(83.9494-83.9685,28.4950-28.2096)*.886)<.03)
})

part('sports',()=>{
  // Bungee: steps up from the pavement, a closed platform, a fall that misses rock and water.
  const S=stage,site=jumpSite(),drop=site.top-site.water
  console.log('drop',drop.toFixed(1))
  assert.ok(drop>50)
  walk('platform',[S.at(S.t-3,span.w/2-.6),S.at(S.t,span.w/2-.6),S.at(S.t,S.lip-.4)])
  for(const [t,o] of [[S.t-S.half,S.lip-1],[S.t+S.half,S.lip-1],[S.t,S.lip]])assert.ok(index.inside(...S.at(t,o),.2),'platform is open')
  const run=(when,steer=0,mass=72)=>{
    const r=R.bungee(site,mass);let t=0,peak=[]
    while(r.phase!=='count'&&t<20){R.jump(r,.05);t+=.05}
    assert.equal(r.phase,'count');assert.ok(hypot(r.pos[0]-site.at[0],r.pos[1]-site.at[1])<.01)
    while(r.phase==='count'){R.jump(r,.01,{go:r.count>=when});t+=.01}
    let was=0
    while(r.phase!=='done'&&t<120){R.jump(r,1/30,{steer});t+=1/30;if(was>0&&r.vy<=0)peak.push(r.y);was=r.vy
      if(r.phase!=='done'){assert.ok(r.y-2.1>r.water+1,'head in the water');assert.ok(r.y<=r.top+.7);const o=S.lip+r.out,x=r.pos[0],z=r.pos[1];void o;void x;void z}}
    assert.equal(r.phase,'done');return {r,t,peak}
  }
  const good=run(3);console.log('jump',good.t.toFixed(0)+' s','fastest',(good.r.fastest*3.6).toFixed(0)+' km/h','closest',(good.r.low-good.r.water-2.1).toFixed(1)+' m','bounces',good.r.turns,'score',good.r.score)
  assert.equal(good.r.timing,'perfect');assert.equal(run(1).r.timing,'early');assert.equal(run(4.5).r.timing,'late')
  assert.ok(good.r.score>run(1).r.score&&good.r.turns>=3&&good.r.turns<=9&&good.t>18&&good.t<75)
  for(let i=2;i<good.peak.length;i++)assert.ok(good.peak[i]<good.peak[i-1]+.05,'the bounces grow')
  for(const m of [50,72,110])for(const s of [-1,0,1]){const {r}=run(3,s,m);assert.ok(r.low-r.water-2.1>1.5&&r.low-r.water-2.1<9,m+' kg '+(r.low-r.water-2.1))}
  // The jumper's whole range over the river: no rock within an arm's length.
  const ahead=[sin(site.heading),-cos(site.heading)]
  for(let o=.4;o<=5.6;o+=.4)for(const s of [-1.4,0,1.4]){const x=site.at[0]+ahead[0]*o-ahead[1]*s,z=site.at[1]+ahead[1]*o+ahead[0]*s;assert.ok((index.raised(x,z,-20)??0)<-40||o<.5,'rock under the jump at '+o+' '+s)}
  // Held keys do not jump by themselves; whoever steps back is not scored.
  {const r=R.bungee(site);for(let i=0;i<300;i++)R.jump(r,.05,{go:true});assert.equal(r.phase,'count');assert.ok(R.back(r)&&r.chicken&&!r.score)}
  // Same result at 20 and at 120 pictures a second.
  {const one=dt=>{const r=R.bungee(site);while(r.phase!=='count')R.jump(r,dt);r.count=3;R.leap(r);for(let t=0;t<12;t+=dt)R.jump(r,dt);return r.y};assert.ok(abs(one(1/20)-one(1/120))<1.2)}

  // Rafting: a crew that steers round the stones arrives, one that sleeps gets wet but arrives too.
  const w=R.rapids(baked.river,rise),float=mind=>{
    const r=R.raft(w);let t=0
    while(r.phase!=='done'&&t<900){
      const p=R.place(w,r.s,r.o),down=Math.atan2(p.u,-p.v),q=mind&&w.rocks.find(q=>q.s>r.s-1&&q.s<r.s+26),want=q?q.o>(p.r-p.l)/2?max(-p.l+1.8,q.o-q.r-2.6):min(p.r-1.8,q.o+q.r+2.6):(p.r-p.l)/2
      const aim=max(-.8,min(.8,(want-r.o)*.35)),e=Math.atan2(sin(down+aim-r.heading),cos(down+aim-r.heading))
      R.paddle(r,.05,mind?{pull:1,steer:max(-1,min(1,e*2.4))}:{},w,rise);t+=.05
      assert.ok(Number.isFinite(r.y)&&index.wet(...r.pos),'raft on land at '+r.pos.map(v=>v.toFixed(1))+' s '+r.s.toFixed(0)+' o '+r.o.toFixed(1))
    }
    assert.equal(r.phase,'done');return r
  }
  const crew=float(true),sleepers=float(false)
  console.log('raft',w.length,'m, rocks',w.rocks.length,'crew',R.clock(crew.time),crew.bumps,'bumps',crew.swims,'swims · asleep',R.clock(sleepers.time),sleepers.bumps,sleepers.swims)
  assert.ok(crew.time<sleepers.time&&crew.bumps<=sleepers.bumps&&crew.swims===0&&w.rocks.length>=10)
  for(const q of w.rocks){const s=w.st[q.i];assert.ok(max(q.o-q.r+s.l,s.r-q.o-q.r)>=3.7,'no way past a rock')}
  for(const b of baked.banks)assert.ok(!index.wet(...b)&&!index.inside(...b,.4))
  {const l=index.closest(...baked.banks[0]);assert.ok(reachable(baked.banks[0],[l.lane.a[0]+l.lane.dx*l.t,l.lane.a[1]+l.lane.dz*l.t],130,2),'put-in cannot be reached')}
  {const l=index.closest(...baked.banks[1]);assert.ok(reachable(baked.banks[1],[l.lane.a[0]+l.lane.dx*l.t,l.lane.a[1]+l.lane.dz*l.t],130,2),'take-out cannot be left')}

  // Ultralight: the guide flies the whole tour, clears every hill and lands on the runway.
  const G=(x,z)=>rise(x,z)+max(0,index.raised(x,z)??0),tour=kit.ready?.sports?.TOUR??null;void tour
  const flight=(TOUR,hands)=>{const r=R.trike({strip,from:rise(...strip[0]),tour:TOUR});let low=1e9,t=0;while(!['landed','wreck'].includes(r.phase)&&t<1500){R.fly(r,.05,{guide:true,...hands?.(t)},G);t+=.05;if(r.phase==='flying'&&!r.home&&r.time>45)low=min(low,r.agl);const roof=index.roof(...r.pos);if(r.phase==='flying'&&r.time>14)assert.ok(r.home&&r.agl<30||r.y>rise(...r.pos)+roof+3,'roof at '+r.pos)}return {r,low,t}}
  return import('../../src/pokhara/hills/sports.js').then(({TOUR})=>{
    const a=flight(TOUR);console.log('ultralight',R.clock(a.t),a.r.phase,'on strip',a.r.onStrip,'lowest on tour',a.low.toFixed(0)+' m','stops',a.r.told+1)
    assert.ok(a.r.phase==='landed'&&a.r.onStrip&&a.r.told===TOUR.length-1&&a.low>40)
    // Somebody pulls the bar about for a minute and lets go again.
    const b=flight(TOUR,t=>t>70&&t<130?{steer:sin(t),climb:.4*cos(t*.7)}:{});assert.ok(b.r.phase==='landed'&&b.r.onStrip,'after help: '+b.r.phase)
  })
})

part('trail',()=>{
  const {trail}=baked,line=[];for(let i=0;i<trail.line.length;i+=2)line.push([trail.line[i]*.1,trail.line[i+1]*.1])
  assert.ok(rise(...line[0])-rise(...line.at(-1))>650&&trail.length>3000)
  for(const [x,z] of line){const v=index.nearest(x,z);assert.ok(v&&v.d<.4,'the trail leaves the mapped way')}
  for(const c of trailPlace.solids)for(const [x,z] of c)assert.ok(!index.onRoad(x,z,-.05,true),'a gate stands on the way')
  const at=trail.checks.map(c=>[c[0],c[1]]),r=R.race(at)
  // On foot nothing counts, gates only in order, the clock runs on.
  R.ride(r,1,{pos:at[0],kind:null});assert.equal(r.next,0);R.ride(r,1,{pos:at[1],kind:'bicycle'});assert.equal(r.next,0)
  let k=0;for(const p of line){R.ride(r,2,{pos:p,kind:'bicycle'});k++}
  for(const p of at.slice(r.next))R.ride(r,30,{pos:p,kind:'bicycle'})
  assert.equal(r.phase,'done');assert.ok(r.record&&r.splits.length===at.length)
  const off=R.race(at,300);R.ride(off,21,{pos:at[0],kind:null});assert.equal(off.phase,'off')
})

part('draw',()=>{void 0})
if(!only||only==='draw'){
  const {Batch}=await import('../../src/batch.js'),{default:hills}=await import('../../src/pokhara/hills/draw.js')
  const api=kit.open(hills,index);let all=0
  for(const p of hillPlaces)for(const s of p.sections??[p])for(const near of [true,false]){
    const b=new Batch(),t=performance.now();let worst=0
    if(near&&s.draw.steps){let was=t;for(const _ of s.draw.steps(b,near)){const now=performance.now();worst=max(worst,now-was);was=now}}else s.draw(b,near)
    const d=b.data.buffer.subarray(0,b.data.length),n=d.length/30;all+=near?n:0
    assert.ok(d.length%30===0&&d.every(Number.isFinite),s.name+' has a broken vertex')
    let r=0,deep=0,high=0;for(let i=0;i<d.length;i+=10){r=max(r,hypot(d[i]-s.at[0],d[i+2]-s.at[1]));deep=min(deep,d[i+1]);high=max(high,d[i+1])}
    assert.ok(r<=s.radius,s.name+' reaches '+r.toFixed(1)+' of '+s.radius);assert.ok(n<=(near?p.budget:5000),s.name+' has '+n+' triangles')
    assert.ok(high<18&&deep>-9,s.name+' heights '+deep+' '+high)
    if(p.hill!=='trail'&&p.hill!=='raft'||s===p.sections[0])console.log(s.name,near?'near':'far',n,'triangles',Math.round(performance.now()-t)+' ms',worst?'longest step '+Math.round(worst)+' ms':'','from',deep.toFixed(1),'to',high.toFixed(1))
  }
  assert.ok(all>30000&&api.sports.offer)
  // The moving parts, in every phase.
  const g=await import('../../src/pokhara/hills/rigs.js'),site=jumpSite(),r=R.bungee(site),count=f=>{const b=new Batch();f(b);const d=b.data.buffer.subarray(0,b.data.length);assert.ok(d.every(Number.isFinite));return d.length/30}
  while(r.phase!=='done'){R.jump(r,.2,{go:r.phase==='count'&&r.count>2.9});count(b=>g.jumper(b,r));count(b=>g.cord(b,r,[site.at[0],site.top+2.8,site.at[1]]));count(b=>g.cord(b,r,[site.at[0],site.top+2.8,site.at[1]],[site.at[0],site.top,site.at[1]]));count(b=>g.streaks(b,r))}
  console.log('jumper',count(b=>g.jumper(b,r)),'raft',count(g.hull)+count(b=>g.crew(b,R.raft(api.water()))),'trike',count(g.wing)+count(g.pod))
  console.log('draw ok')
}
