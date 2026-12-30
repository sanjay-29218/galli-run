// Rules of the sports in the hills, as pure steps on a plain state: same numbers in the game and in Node
// (scripts/pokhara/hills-check.mjs). Heights are metres above the lake, headings clockwise from north.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),relax=(v,to,k,dt)=>v+(to-v)*(-Math.expm1(-k*dt))
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),dist=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
export const bearing=(p,q)=>Math.atan2(q[0]-p[0],p[1]-q[1])
function advance(dt,step){
  if(!Number.isFinite(dt)||dt<0)throw RangeError('Invalid elapsed time')
  const n=Math.ceil(dt*60)
  for(let i=0;i<n;i++)step(dt/n)
}

// ---- Bungee. A cord of rubber: free fall to its length, then a spring with loss. The crew picks a cord
// for the jumper's weight: without air and loss the hands would come within `SPARE` metres of the water.
const G=9.81,SPARE=2.6,REACH=2.1,BACK=2.7 // REACH: from the ankles to the finger tips
export const STRAPS=[[0,'Ankle cuffs on. Left… right.'],[1.5,'Chest harness, buckle, second buckle.'],[3,'Cord clipped. Pulled twice. Looks good!']],STRAPPED=4.6
export function cordFor(drop,mass){
  const length=drop*.42,fall=drop-SPARE-REACH,stretch=fall-length
  return {length,k:2*mass*G*fall/(stretch*stretch)}
}
export function bungee({at,heading,top,water},mass=72){
  const drop=top-water
  // Strapped in at the back of the platform, then three metres to the lip. There, `home`, the crew also lets go.
  const pos=[at[0]-Math.sin(heading)*BACK,at[1]+Math.cos(heading)*BACK]
  return {kind:'bungee',phase:'harness',prep:0,at:at.slice(),pos,home:pos.slice(),top,y:top,water,drop,heading,v:0,vy:0,out:0,vo:0,mass,cord:cordFor(drop,mass),
    count:0,clock:0,low:top,turns:0,fastest:0,score:0,pitch:0}
}
// Three, two, one: the count takes three seconds. Leaping on "Bungee!" is worth more than stumbling early.
export const back=r=>{if(['harness','walk','count'].includes(r.phase)){r.phase='done';r.chicken=true;r.v=0;return true}return false}
export function leap(r){
  if(r.phase!=='count')return false
  const off=Math.abs(r.count-3)
  r.timing=off<.25?'perfect':off<.7?'good':r.count<3?'early':'late'
  r.phase='fall';r.vo=off<.25?2.6:off<.7?2.1:1.4;r.vy=off<.7?1.2:.4
  return true
}
export function jump(r,dt,input={}){
  advance(dt,t=>{
    if(r.phase==='done')return
    if(r.phase==='harness'){r.prep+=t;if(r.prep>=STRAPPED)r.phase='walk';return}
    if(r.phase==='walk'){
      // Nobody walks fast with tied feet.
      const d=dist(r.pos,r.at),step=Math.min(d,.95*t);r.v=.95;r.stride=(r.stride??0)+step
      if(d<.02){r.pos=r.at.slice();r.v=0;r.phase='count';return}
      r.pos=[r.pos[0]+Math.sin(r.heading)*step,r.pos[1]-Math.cos(r.heading)*step]
      return
    }
    if(r.phase==='count'){
      r.count+=t
      // Nobody is pushed. After a while the crew simply counts again.
      if(r.count>6){r.count=0;r.again=(r.again??0)+1}
      if(input.go&&!r.held&&r.count>.4)leap(r)
      r.held=!!input.go
      return
    }
    if(r.phase==='winch'){
      r.vy=relax(r.vy,4.2,1.5,t);r.y=Math.min(r.top,r.y+r.vy*t);r.out=relax(r.out,0,.6,t);r.pitch=relax(r.pitch,0,2,t)
    }else{
      const slack=r.top-r.y-r.cord.length,pull=slack>0?r.cord.k*slack/r.mass:0,was=r.vy
      // Rubber gives back about two thirds; the air takes its share.
      const loss=slack>0?.05*r.vy:0,air=.0019*r.vy*Math.abs(r.vy)
      r.vy+=(pull-G-loss-air)*t;r.y+=r.vy*t
      r.vo+=(-r.out*G/Math.max(8,r.top-r.y)-.12*r.vo+(input.steer??0)*.8)*t
      r.out=clamp(r.out+r.vo*t,-3.4,5.2)
      r.fastest=Math.max(r.fastest,-r.vy);r.low=Math.min(r.low,r.y)
      if(was<0&&r.vy>=0)r.turns++
      r.pitch=relax(r.pitch,slack>0||r.vy<-3?2.9:1.2,2.6,t);r.clock+=t
      if(r.clock>25&&Math.abs(r.vy)<2.2||r.clock>34){r.phase='winch';r.vy=0}
    }
    r.v=r.vy;r.pos=[r.at[0]+Math.sin(r.heading)*r.out,r.at[1]-Math.cos(r.heading)*r.out]
    if(r.phase==='winch'&&r.y>=r.top-.02){
      r.phase='done';r.v=0
      r.score={perfect:100,good:70,early:35,late:35}[r.timing]+Math.min(40,5*r.turns)
    }
  })
  return r
}

// ---- White water. `river` is baked: x, z, room to the left and to the right in decimetres, a station
// every twelve metres. The raft keeps its own place across the river and its own heading.
export const STATION=12
export function rapids(river,ground){
  const n=river.length/4,st=[]
  for(let i=0;i<n;i++)st.push({x:river[i*4]*.1,z:river[i*4+1]*.1,l:river[i*4+2]*.1,r:river[i*4+3]*.1})
  for(let i=0;i<n;i++){const a=st[Math.max(0,i-1)],b=st[Math.min(n-1,i+1)],l=dist([a.x,a.z],[b.x,b.z])||1;st[i].u=(b.x-a.x)/l;st[i].v=(b.z-a.z)/l;st[i].y=ground(st[i].x,st[i].z)}
  // Narrow and steep places run fast and white, wide ones are calm.
  for(let i=0;i<n;i++){
    const s=st[i],w=clamp(s.l+s.r,5,60),drop=Math.max(0,(st[Math.max(0,i-2)].y-st[Math.min(n-1,i+2)].y)/(4*STATION))
    // Rapids of eighty metres with quiet water after them, more where the bed is steep or narrow.
    s.white=clamp(.4*Math.max(0,1-(w-8)/30)+drop*3+(i%17>9?.5:0));s.flow=2.6+3.6*s.white
    // The current swings to the outside of every bend.
    const a=st[Math.max(0,i-3)],b=st[Math.min(n-1,i+3)];s.swing=clamp(-(a.u*b.v-a.v*b.u)*1.6,-1.1,1.1)
  }
  const rocks=[]
  for(let i=9;i<n-6;i++){
    const s=st[i],h=Math.abs(Math.sin(i*91.7)*43758.5)%1,k=Math.abs(Math.sin(i*37.1)*24634.6)%1
    if(s.white<.3||h>.8)continue
    // Never so that the way past is narrower than the raft.
    const room=s.l+s.r,o=-s.l+room*(.2+.6*k),r=.7+.8*h
    if(Math.max(o-r+s.l,s.r-o-r)<3.8)continue
    if(rocks.length&&i-rocks.at(-1).i<2)continue
    rocks.push({i,s:i*STATION,o,r,x:s.x-s.v*o,z:s.z+s.u*o})
  }
  return {st,rocks,length:(n-1)*STATION}
}
export function place(w,s,o=0){
  const f=clamp(s/STATION,0,w.st.length-1.001),i=Math.floor(f),t=f-i,a=w.st[i],b=w.st[i+1],q=k=>a[k]+(b[k]-a[k])*t
  return {x:q('x')-q('v')*o,z:q('z')+q('u')*o,l:q('l'),r:q('r'),u:q('u'),v:q('v'),white:q('white'),flow:q('flow'),swing:q('swing')}
}
export function raft(w){
  const p=place(w,6)
  return {kind:'whitewater',phase:'moving',s:6,o:0,pos:[p.x,p.z],y:0,heading:Math.atan2(p.u,-p.v),v:0,spin:0,pull:0,stroke:0,roll:0,pitch:0,
    time:0,bumps:0,swims:0,wet:0,white:0,bow:0}
}
export function paddle(r,dt,input,w,ground){
  advance(dt,t=>{
    if(r.phase==='done')return
    r.time+=t
    const p=place(w,r.s,r.o),down=Math.atan2(p.u,-p.v)
    r.white=p.white
    if(r.phase==='swim'){
      // Everybody holds the line round the boat; half a minute is lost, not more.
      r.wet-=t;r.s+=p.flow*.55*t;r.o=relax(r.o,(p.r-p.l)/2,.5,t);r.v=p.flow*.55;r.roll=relax(r.roll,r.wet>1.6?2.9:0,3,t)
      if(r.wet<=0){r.phase='moving';r.roll=0;r.spin=0}
    }else{
      const pull=clamp(input.pull??0,-1,1),steer=clamp(input.steer??0,-1,1)
      r.pull=relax(r.pull,pull,4,t);r.stroke=(r.stroke+t*4.6*Math.max(Math.abs(r.pull),Math.abs(steer)))%(2*Math.PI)
      const rough=p.white*(Math.sin(r.s*.31+r.time*1.7)+.6*Math.sin(r.s*.83))
      r.spin=relax(r.spin,steer*1.15+rough*.42-.22*turn(r.heading-down),2.4,t);r.heading+=r.spin*t
      r.v=relax(r.v,r.pull*(r.pull>0?2.3:1.3),1.6,t)
      const a=r.heading-down
      r.s+=(p.flow*(1-.35*(2*Math.abs(r.o-(p.r-p.l)/2)/Math.max(4,p.l+p.r))**2)+r.v*Math.cos(a))*t
      r.o+=(r.v*Math.sin(a)+rough*.35+p.swing*p.flow*.3)*t
      // The banks push back softly.
      const L=-Math.max(.4,p.l-1.7),R=Math.max(.4,p.r-1.7)
      if(r.o<L){r.o=L;r.v*=1-t}else if(r.o>R){r.o=R;r.v*=1-t}
      for(const q of w.rocks){
        const ds=r.s-q.s,da=r.o-q.o,d=Math.hypot(ds,da),R=q.r+1.55
        if(Math.abs(ds)>4||d>=R)continue
        const side=da<0?-1:1,hit=p.flow+Math.abs(r.v),across=Math.abs(Math.sin(a))
        r.o+=side*(R-d)*.5+side*.02;r.s-=ds<0?Math.min(.5,(R-d)*.4):0;r.v*=.5
        if(r.hit!==q.i){
          r.hit=q.i;r.bumps++;r.spin+=side*1.4
          // Broadside on a rock in fast water: over she goes, unless the crew paddles hard.
          if(across>.72&&hit>4&&Math.abs(r.pull)<.55){r.phase='swim';r.wet=6;r.swims++}
        }
      }
      r.roll=relax(r.roll,clamp(rough*.13-r.spin*.06,-.3,.3),4,t)
      r.pitch=relax(r.pitch,p.white*.16*Math.sin(r.s*.55+r.time*2.1),5,t)
    }
    r.s=Math.max(2,r.s)
    const q=place(w,r.s,r.o)
    r.pos=[q.x,q.z]
    r.y=ground(...r.pos)+.1+.12*p.white*Math.sin(r.s*.9+r.time*2.6)
    if(r.s>=w.length-8){r.phase='done';r.v=0;r.stars=r.swims?1:r.bumps<=2?3:2}
  })
  return r
}

// ---- Ultralight. A flex-wing trike: the bar turns and pitches, the engine climbs. With the guide it
// follows the tour, lets go for as long as somebody else steers, and lands itself.
export function trike({strip,from,tour}){
  const heading=bearing(strip[0],strip[1])
  return {kind:'ultralight',phase:'ready',pos:strip[0].slice(),y:from,heading,v:0,vy:0,roll:0,pitch:0,agl:0,run:0,leg:0,told:-1,time:0,power:0,strip,tour,home:false}
}
export function fly(r,dt,input,ground){
  advance(dt,t=>{
    if(r.phase==='landed'||r.phase==='wreck')return
    r.time+=t
    const end=r.strip,course=bearing(end[0],end[1]),long=dist(...end)
    if(r.phase==='ready'||r.phase==='rolling'){
      r.phase='rolling';r.power=relax(r.power,1,1.2,t);r.v=relax(r.v,25*r.power,.42,t);r.run+=r.v*t
      const e=clamp(turn(bearing(r.pos,end[1])-r.heading),-.3,.3);if(r.run<long-40)r.heading+=e*t
      r.pos=[r.pos[0]+Math.sin(r.heading)*r.v*t,r.pos[1]-Math.cos(r.heading)*r.v*t]
      r.y=ground(...r.pos)
      if(r.v>17.5){r.phase='flying';r.vy=1.5}
      return
    }
    // The tour, then a long final along the runway.
    const gate=[end[0][0]-Math.sin(course)*1150,end[0][1]+Math.cos(course)*1150],before=[gate[0]-Math.sin(course)*500+Math.cos(course)*650,gate[1]+Math.cos(course)*500+Math.sin(course)*650]
    const list=[...r.tour.map(p=>[p.at[0],p.at[1],p.y]),[...before,ground(...end[0])+190],[...gate,ground(...end[0])+105]]
    const aim=list[r.leg]
    if(aim&&dist(r.pos,aim)<(r.leg<r.tour.length?230:190)){if(r.leg<r.tour.length)r.told=r.leg;r.leg++}
    r.home=r.leg>=list.length
    let want,height,down=false
    if(r.home){
      const ax=Math.sin(course),az=-Math.cos(course),u=(r.pos[0]-end[0][0])*ax+(r.pos[1]-end[0][1])*az,o=(r.pos[0]-end[0][0])*-az+(r.pos[1]-end[0][1])*ax
      want=course-clamp(o*.012,-.7,.7);down=u>-1400
      // The runway falls twenty metres to its far end: past the first marks follow it down.
      height=ground(...end[0])+(ground(...end[1])-ground(...end[0]))*clamp(u/long)+clamp(-(u-long*.12)*.092,-1.5,140)
    }else{want=bearing(r.pos,aim);height=aim[2]}
    r.agl=r.y-ground(...r.pos)
    // Look ahead: never into a hill while the guide holds the bar.
    let ridge=-1e9
    if(!r.home)for(const d of [150,350,650,1000])ridge=Math.max(ridge,ground(r.pos[0]+Math.sin(r.heading)*d,r.pos[1]-Math.cos(r.heading)*d)+75)
    const guide=input.guide!==false,hands=Math.abs(input.steer??0)>.05||Math.abs(input.climb??0)>.05
    const roll=guide&&!hands?clamp(turn(want-r.heading)*1.5,-.62,.62):(input.steer??0)*.8
    const to=Math.max(height,ridge),rate=guide&&!hands?clamp((to-r.y)*.28,down?-4.4:-3.6,5.2):(input.climb??0)*(input.climb>0?5:4.4)
    const flare=down&&r.agl<4.5&&guide&&!hands
    const speed=flare?17:input.fast?37:input.slow?20:r.home?23:34
    r.power=relax(r.power,clamp(.55+rate*.09),2,t)
    r.v=relax(r.v,speed-Math.max(0,rate)*.45,.7,t);r.roll=relax(r.roll,r.agl<3?roll*.2:roll,2,t)
    r.heading+=9.81*Math.tan(r.roll)/Math.max(12,r.v)*t
    r.vy=relax(r.vy,flare?-.55-r.agl*.35:rate,1.7,t);r.pitch=relax(r.pitch,clamp(r.vy*.045+(flare?.1:0),-.25,.3),3,t)
    r.pos=[r.pos[0]+Math.sin(r.heading)*r.v*t,r.pos[1]-Math.cos(r.heading)*r.v*t];r.y+=r.vy*t
    const g=ground(...r.pos);r.agl=r.y-g
    if(r.agl<=0){
      const soft=r.vy>-3.2&&Math.abs(r.roll)<.45&&r.v<34
      r.phase=soft?'landed':'wreck';r.y=g;r.agl=0;r.v=r.vy=r.roll=r.pitch=0
      const ax=Math.sin(course),az=-Math.cos(course),u=(r.pos[0]-end[0][0])*ax+(r.pos[1]-end[0][1])*az,o=Math.abs((r.pos[0]-end[0][0])*-az+(r.pos[1]-end[0][1])*ax)
      r.onStrip=u>-60&&u<long+60&&o<24
    }
  })
  return r
}

// ---- Down from Sarangkot by bicycle. The bicycle itself is the game's own; this only keeps the time.
export const RACE={near:9,far:220,limit:1500,gold:480,silver:620,bronze:840}
export function race(checks,best=null){return {phase:'riding',checks,next:0,time:0,splits:[],best,off:0}}
export function ride(r,dt,s){
  if(r.phase!=='riding')return r
  r.time+=dt
  if(s.kind!=='bicycle'){r.off+=dt;if(r.off>20){r.phase='off';r.why='You left the bicycle'}}else r.off=0
  if(r.time>RACE.limit){r.phase='off';r.why='The jeep came to look for you'}
  while(r.next<r.checks.length&&s.kind==='bicycle'&&dist(s.pos,r.checks[r.next])<RACE.near){
    r.splits.push(r.time);r.next++
    if(r.next===r.checks.length){r.phase='done';r.record=r.best===null||r.time<r.best;r.medal=r.time<=RACE.gold?'gold':r.time<=RACE.silver?'silver':r.time<=RACE.bronze?'bronze':null}
  }
  return r
}
export const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t*10%10)

// ---- Viewpoints. Where on a board a summit belongs, seen from the board's own place.
export const toward=(at,heading,[x,z])=>turn(bearing(at,[x,z])-heading)
// The photo counts from beside the board, with the middle summit near the middle of the picture.
export const framed=(view,s)=>dist(s.pos,view.at)<14&&Math.abs(turn(s.yaw-view.heading))<.5
