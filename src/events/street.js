// The small events of the city, one function each: (t, e) fills the group `t` for the plan `e`
// (place, direction dx/dz, free metres, seed, path). Nothing here blocks a street for good: what
// stands keeps to the kerb, what walks steps aside, and planner.js ends it.
import {way} from './festivals.js'
import {pair} from './triple.js'
export function small(api){
  const {index,near,n,world,strands,dots,TAU,yawTo}=api
  const pick=(list,i)=>list[i%list.length],free=(x,z,r=.3)=>!index.inside(x,z,r)&&!index.wet(x,z)
  // From the event's own metres (u along the street, v to the right of it) to the map.
  const at=(e,u,v)=>pair(e.x+e.dx*u-e.dz*v,e.z+e.dz*u+e.dx*v)
  // Walks to a place; true once there.
  function go(a,x,z,speed,dt,pose='walk'){
    const dx=x-a.hx,dz=z-a.hz,d=Math.hypot(dx,dz);if(d<.05){a.hx=x;a.hz=z;return true}
    const k=Math.min(d,speed*dt)/d;a.hx+=dx*k;a.hz+=dz*k;a.pose=pose;a.speed=speed;a.look=yawTo(dx,dz);return false
  }
  const along=e=>yawTo(e.dx,e.dz)
  // People who walk one behind the other: [role, pose, metres behind the first, metres to the side].
  function parade(t,e,list,speed,{stop=null}={}){
    const w=way(e.path.filter((_,i)=>i%3===0||i===e.path.length-1)),tail=Math.max(...list.map(q=>q[2]));let s=0
    for(const [role,pose,back,side] of list){
      const a=t.person(role,e.x,e.z,0,pose);a.back=back
      t.every(()=>{
        if(t.leaving)return
        const q=s-back,[x,z,h]=w.at(Math.max(0,Math.min(w.length,q)),side),over=Math.min(0,q)
        a.hx=x+Math.sin(h)*over;a.hz=z-Math.cos(h)*over;a.look=h;a.speed=t.held?.05:speed
        if(!free(a.hx,a.hz)){a.hx=x-Math.cos(h)*-side*.6;a.hz=z-Math.sin(h)*side*.6}
      })
    }
    t.every(dt=>{
      if(t.leaving)return
      t.held=stop?.()??false;if(!t.held)s+=speed*dt
      const m=w.at(Math.max(0,Math.min(w.length,s-tail/2)));e.x=m[0];e.z=m[1];t.at[0]=m[0];t.at[1]=m[1]
      if(s>w.length+.5)e.over=true
    })
    return w
  }
  const brass=(back=0)=>[['bandcymbals','cymbal',back,-.7],['snare','drum',back,.7],['trumpet','horn',back+1.5,-.75],['trumpet','horn',back+1.5,.75],['tuba','tuba',back+3,-.7],['trumpet','horn',back+3,.7],['bassdrum','drum',back+4.5,.1]]
  const drive=(e,kind,x,z,h)=>{const t=api.traffic();if(!t?.park)return null;try{return t.park(kind,x,z,h)}catch{return null}}
  const gone=c=>!c||!(api.traffic()?.inspect()??[]).includes(c)
  // A parked lorry or bus of an event drives off out of sight, unless the player took it.
  function collect(t,c){t.onKill=()=>{const list=api.traffic()?.inspect();const i=list?list.indexOf(c):-1;if(i>=0&&c.owned&&!c.taking)list.splice(i,1)}}
  return {
    // Janti: the groom's people walk to the bride's house behind a brass band.
    wedding(t,e){
      e.say='A janti is coming down the street: the groom, his whole family, and a brass band.'
      const list=[...brass(),['groom','walk',7.4,-.2],['carrier','lift',7.7,.55],['uncle','walk',8.9,-.7],['sari','carry',9.1,.4],['sari2','walk',10.3,-.5],['sari3','dance',10.6,.7],['girl','walk',11.6,0],['man','clap',11.9,.9],['patasi','walk',12.6,-.8],['boy','walk',13.1,.4],['shawl','walk',14,-.4],['uncle','walk',14.4,.6]]
      parade(t,e,api.small?list.slice(0,13):list,.72);t.sound('janti',.42,t.at)
    },
    band(t,e){
      const list=[...brass(),...brass(6).slice(1,5),['flagman2','lift',-1.8,0]].map(q=>[q[0],q[1],q[2]+1.8,q[3]])
      parade(t,e,api.small?list.slice(0,8):list,.95);t.sound('janti',.42,t.at,1.08)
    },
    cricket(t,e){
      e.say=null
      const [wx,wz]=at(e,8,0),h=along(e);t.thing('wicket',wx,wz,h)
      const bat=t.person('batsman',...at(e,6.9,-.5),h+Math.PI,'bat'),bowler=t.person('bowler',...at(e,-7,.25),h,'stand',{poses:['bowl','run']}),ball=t.thing('ball',e.x,e.z,0)
      t.person('boy2',...at(e,9.6,.1),h+Math.PI,'keeper');const men=[t.person('fielder',...at(e,-2,-Math.min(2,e.left-.5)),h,'stand',{poses:['run']}),t.person('boy',...at(e,2.5,Math.min(2,e.right-.5)),h+3,'stand',{poses:['run']}),t.person('man2',...at(e,-10.2,-.6),h,'clap',{poses:['run','stand']})]
      t.person('girl',...at(e,4,-Math.min(2.3,e.left-.4)),h+1.6,'clap')
      const home=men.map(a=>[a.hx,a.hz]);let c=0,out=[0,0],six=0,side=.4
      t.every(dt=>{
        if(t.leaving){ball.up=-9;return}
        // Tyre on the road: the game waits for whoever drives through it.
        const busy=api.cars.some(o=>Math.hypot(o.x-e.x,o.z-e.z)<17)||api.ride&&Math.hypot(api.player[0]-e.x,api.player[1]-e.z)<12;t.held=busy
        if(busy&&c<.2){for(const [i,a] of [bowler,bat].entries()){const [x,z]=at(e,i?6.9:-7,-Math.max(1.1,e.left-.55));a.hx=x;a.hz=z;a.pose='stand'}ball.up=-9;return}
        if(c===0){[bowler.hx,bowler.hz]=at(e,-7,.25);[bat.hx,bat.hz]=at(e,6.9,-.5);bat.pose='bat'}
        c+=dt
        if(c<2.2){bowler.pose='stand';ball.up=1.1;ball.x=bowler.x;ball.z=bowler.z;bat.phase=.2}
        else if(c<3.1){bowler.pose='run';bowler.speed=3;const [x,z]=at(e,-7+2.2*(c-2.2),.25);bowler.hx=x;bowler.hz=z}
        else if(c<4.15){
          bowler.pose='bowl';const k=(c-3.1)/1.05,[x,z]=at(e,-4.8+11.4*k,.15-.3*k);ball.x=x;ball.z=z;ball.up=k<.68?1.75-1.75*(k/.68)**1.7:1.1*Math.sin((k-.68)*4.6);bat.phase=.45+.15*k
          side=(e.seed*(1+six)%7)/3.5-1;out=at(e,-2-9*Math.abs(Math.sin(e.seed+six*2.1)),side*(side<0?e.left:e.right)*.7)
        }else if(c<6.4){
          const k=(c-4.15)/2.25,[x,z]=at(e,6.6,-.15);ball.x=x+(out[0]-x)*k;ball.z=z+(out[1]-z)*k;ball.up=.05+2.2*Math.abs(Math.sin(k*Math.PI*1.5))*(1-k);bat.phase=Math.min(.8,.6+.3*k)
          let best=0;men.forEach((a,i)=>{if(Math.hypot(a.hx-out[0],a.hz-out[1])<Math.hypot(men[best].hx-out[0],men[best].hz-out[1]))best=i})
          const a=men[best],d=Math.hypot(out[0]-a.hx,out[1]-a.hz);if(d>.6){a.pose='run';a.speed=3.2;a.look=yawTo(out[0]-a.hx,out[1]-a.hz);a.hx+=(out[0]-a.hx)/d*3.2*dt;a.hz+=(out[1]-a.hz)/d*3.2*dt}else a.pose='stand'
        }else if(c<9){
          ball.up=-9;[bowler.hx,bowler.hz]=at(e,-7,.25);bowler.pose='walk';bowler.look=h;men.forEach((a,i)=>{if(go(a,...home[i],1.7,dt)){a.pose=i===2?'clap':'stand';a.look=h}})
        }else{c=0;six++}
        ball.lx=1e9
      })
      t.sound('cheer',()=>c>4.2&&c<6?.16:0,t.at)
    },
    // Batti gayo: the lamps of the quarter go out, and every other shop finds its candle.
    powercut(t,e){
      e.say='Batti gayo! The power is gone in this part of town. Out come the candles.'
      let made=0
      for(const s of api.ground.lanes(e.x,e.z,85)){
        if(made>=n(26,10))break
        const side=(s.x*7+s.z*3|0)%2?1:-1,off=(side>0?s.right:s.left)-.12,x=s.x-s.dz*off*side,z=s.z+s.dx*off*side
        if(off<.5||!free(x,z,.1)||t.things.some(o=>Math.hypot(o.x-x,o.z-z)<4))continue
        t.thing('candle',x,z,0);made++
        if(made%4===1&&free(x-(-s.dz*side)*.7,z-s.dx*side*.7))t.person(pick(['uncle','shawl','man','sari2'],made),x+s.dz*side*.65,z-s.dx*side*.65,yawTo(s.dz*side,-s.dx*side),made%8===1?'talk':'stand')
      }
      t.every(()=>api.dark(!e.over));t.onKill=()=>api.dark(false)
    },
    // The tanker fills what people brought: gallons, gagris, a bucket that is too small.
    tanker(t,e){
      e.say='The water tanker is here. So is the whole tole, with every pot it owns.'
      const h=along(e),o=t.thing('tanker',e.x,e.z,h);t.thing('jars',...at(e,-6.4,-.75),h)
      const line=['potwoman','jarwoman','boy2','sari2','jarwoman','uncle','potwoman','girl','shawl','man'].slice(0,n(7,5))
      const list=line.map((r,i)=>t.person(r,...at(e,-5-i*.95,.1),h,i?'stand':'bend',{poses:['bend','carry','stand','talk']}));let c=0
      t.person('mate',...at(e,-4.3,-.55),h+2,'bend')
      t.every(dt=>{
        if(t.leaving)return;c+=dt
        // Whoever is full walks round to the back of the queue: the tank lasts longer than the patience.
        const turn=Math.floor(c/9)
        list.forEach((a,i)=>{
          const k=((i-turn)%list.length+list.length)%list.length
          if(a.place!==k){a.leg=a.place===0&&k?1:0;a.place=k}
          // Round the outside of the others: a step to the side, along, and in again.
          if(a.leg===1){const [x,z]=at(e,-5,.95);if(go(a,x,z,1,dt,'carry'))a.leg=2;return}
          if(a.leg===2){const [x,z]=at(e,-5-k*.95,.95);if(go(a,x,z,1.2,dt,'carry'))a.leg=0;return}
          const [x,z]=at(e,-5-k*.95,.1);if(go(a,x,z,.8,dt)){a.look=h;a.pose=k?(a.seed>.7?'talk':'stand'):'bend'}
        })
        if(near(e.x,e.z,45)){const [x,z]=world(o,.38,-4.55);strands.line(x,o.y+.55,z,x+.02,o.y+.12,z,.012,0xbfe0f0)}
      })
      t.sound('spout',.3,o)
    },
    // Dhakka: three passengers and the conductor push, the driver tries second gear.
    pushbus(t,e){
      e.say='The micro will not start. The passengers push, the conductor gives advice.'
      const h=along(e),c=drive(e,'micro',e.x,e.z,h);collect(t,c);if(!c)throw Error('No microbus')
      c.colour??=0xe8e8e0;const w=way(e.path.filter((_,i)=>i%2===0)),off=-(e.left-1.35);let s=0,v=0,wait=3,started=0
      const list=['man','mate','man2','uncle'].slice(0,n(4,3)).map((r,i)=>t.person(r,...at(e,-3.3,(i-1.5)*.5),h,'push',{poses:['clap','stand']}))
      t.every(dt=>{
        if(gone(c)){e.over=true;return}
        const fx=Math.sin(c.heading),fz=-Math.cos(c.heading),dx=api.player[0]-c.x,dz=api.player[1]-c.z,ahead=dx*fx+dz*fz
        const stop=t.leaving||ahead>0&&ahead<6.5&&Math.abs(dx*fz-dz*fx)<1.6||api.cars.some(o=>{const a=(o.x-c.x)*fx+(o.z-c.z)*fz;return a>0&&a<8&&Math.abs((o.x-c.x)*fz-(o.z-c.z)*fx)<2})
        wait-=dt;if(wait<-8){wait=4}
        v+=((!stop&&wait<0&&!started?.75:0)-v)*(1-Math.exp(-dt*1.2))
        const [x,z,q]=w.at(Math.min(w.length,s+v*dt),off)
        if(!index.inside(x+Math.sin(q)*2.4,z-Math.cos(q)*2.4,.95)&&!index.inside(x,z,.95)){s+=v*dt;c.x=x;c.z=z;let d=q-c.heading;d=Math.atan2(Math.sin(d),Math.cos(d));c.heading+=d*Math.min(1,v*dt);c.turn=Math.PI-c.heading;c.fx=Math.sin(c.heading);c.fz=-Math.cos(c.heading);c.spin=(c.spin??0)+v*dt/.33}
        else started=1
        if(s>w.length-6||e.t>e.life-14)started=1
        if(started)e.over=true
        if(!t.leaving)list.forEach((a,i)=>{const b=(c.hull?.l??2.4)+.62,k=(i-(list.length-1)/2)*.52;a.hx=c.x-c.fx*b-c.fz*k;a.hz=c.z-c.fz*b+c.fx*k;a.look=c.heading;a.pose=v>.08?'push':started?'clap':'stand';a.speed=Math.max(.05,v)})
      })
      t.sound('startBike',()=>wait>2.6&&wait<3?.2:0,t.at,.6)
    },
    // After ten at night the street belongs to them.
    dogs(t,e){
      const w=way(e.path.filter((_,i)=>i%3===0||i===e.path.length-1)),pack=[],wild=api.animals();let s=0
      if(!wild?.guest){e.over=true;return}
      for(let i=0;i<n(6,4);i++)pack.push(Object.assign(wild.guest('dog',e.x,e.z,e.seed+i*17),{back:i*1.15,side:.75*Math.sin(i*2.3+e.seed)}))
      t.pack=pack;t.onKill=()=>{for(const d of pack)wild.leave(d)}
      t.every(dt=>{
        const stop=Math.hypot(api.player[0]-e.x,api.player[1]-e.z)<3.4;if(!stop)s+=1.45*dt
        const m=w.at(Math.min(w.length,s));e.x=t.at[0]=m[0];e.z=t.at[1]=m[1]
        for(const d of pack){const q=s-d.back,[x,z,h]=w.at(Math.max(0,Math.min(w.length,q)),d.side+.3*Math.sin(s*.4+d.back));d.x=x;d.z=z;d.yaw=Math.PI-h;d.y=index.level(x,z);d.move+=((stop?0:1)-d.move)*Math.min(1,dt*5);d.phase=(d.phase+(stop?0:1.45)*dt/(d.scale*.89))%1;d.d2=(x-api.player[0])**2+(z-api.player[1])**2}
        if(s>w.length+6)e.over=true
      })
      t.sound('dogs',()=>e.t%23<4?.3:0,t.at)
    },
    // Before breakfast: water, rice, vermilion and a lamp at the threshold.
    puja(t,e){
      const h=along(e)-Math.PI/2,o=t.thing('offering',...at(e,0,-.2),h);t.person('pujawoman',...at(e,0,.68),h,'pray',{poses:['carry','bend']});if(e.seed%2)t.person('girl',...at(e,.8,.75),h-.3,'pray')
      t.every(dt=>{const a=t.actors[0];if(t.leaving||!a)return;const c=api.clock%24;a.pose=c<11?'carry':c<17?'bend':'pray'
        if(near(e.x,e.z,30))for(let i=0;i<5;i++){const k=(api.clock*.21+i/5)%1;dots.put(o.x+.2+.12*Math.sin(k*7+i),o.y+.26+1.1*k,o.z+.1*Math.sin(k*5+i*2),.1+.3*k,.72,.72,.74,.16*(1-k))}})
      t.sound('ghanta',()=>api.clock%24<6?.15:0,o)
    },
    // Four o'clock: the gate opens and the lane is full of ties and water bottles.
    school(t,e){
      const list=[],m=n(18,8);for(let i=0;i<m;i++)list.push([pick(['boy','girl','girl2','boy2','boy','girl'],i),i%5===4?'talk':'walk',Math.floor(i/3)*1.35+.4*Math.sin(i*3),(i%3-1)*.85+.2*Math.sin(i*5)])
      list.push(['woman','walk',m/3*1.35+.8,.4]);parade(t,e,list,.95);t.sound('school',.3,t.at)
    },
    // Ten minutes of monsoon out of a clear sky, and everybody under the nearest roof.
    shower(t,e){
      e.say='Pani paryo! Everybody under the nearest roof.'
      const was={...api.sky.now()};t.weather=was;api.sky.set({rain:.78,cloud:.94,fog:.08});let made=0
      for(const s of api.ground.lanes(e.x,e.z,55)){
        if(made>=n(14,6))break
        const side=made%2?1:-1,wall=side>0?s.right:s.left,x=s.x-s.dz*side*(wall-.32),z=s.z+s.dx*side*(wall-.32);if(wall<.9||!free(x,z,.24))continue
        const a=t.person(pick(['man','shawl','sari2','uncle','boy','woman','man2'],made),s.x,s.z,yawTo(-s.dz*side,s.dx*side),'hurry',{poses:['stand','talk']});a.speed=2.6;a.goal=[x,z];made++
        t.every(dt=>{if(!a.goal||t.leaving)return;if(go(a,x,z,2.6,dt,'hurry')){a.goal=null;a.pose=a.seed>.6?'talk':'stand';a.look=yawTo(s.dz*side,-s.dx*side)}})
      }
      const back=()=>{if(t.weather){api.sky.set(t.weather);t.weather=null}}
      t.every(()=>{if(e.over)back()});t.onKill=back
    },
    // Bricks by hand from the lorry to the heap, four at a time.
    bricks(t,e){
      const h=along(e),c=drive(e,'tipper',e.x,e.z,h);collect(t,c)
      if(!c)throw Error('No lorry')
      const back=(c.hull?.l??3.2)+.7,heap=[-back-3.4,-.35];t.thing('bricks',...at(e,...heap),h);const men=['mason','mason','mate','mason'].slice(0,n(4,3)).map((r,i)=>t.person(r,...at(e,-back,.2),h,'carry',{poses:['bend','walk']}))
      men.forEach((a,i)=>{const o=i/men.length*8.4;t.every(()=>{
        if(t.leaving)return
        const q=(api.clock+o)%8.4,go=q<2.6,drop=q>=2.6&&q<4.2,ret=q>=4.2&&q<6.8,k=go?q/2.6:drop?1:ret?1-(q-4.2)/2.6:0,[x,z]=at(e,-back-2.35*k,ret?.75*Math.sin(k*Math.PI)+.1:-.15);a.hx=x;a.hz=z;a.look=go||drop?h+Math.PI:h;a.pose=go?'carry':drop?'bend':ret?'walk':'bend';a.speed=.95
      })})
      t.every(()=>{if(gone(c))e.over=true})
      t.sound('hammer',()=>api.clock%4.2<.3?.12:0,t.at)
    }
  }
}
