// The eight festivals as scenes. Every place and way here is a real one (scripts/events-check.mjs
// walks them); a scene is open while the player is in its part of town.
import {triple} from './triple.js'
export const PATHS={
  // Basantapur, past Gaddi Baithak and Maju Dega, to the mouth of Yatkha.
  indra:[[-196,254],[-212,250],[-226,241],[-242,234],[-250,222],[-250,206],[-249,196]],
  // Gabahal Marg, from Pulchowk Road towards Mahapal.
  rato:[[1183,3517],[1214,3531],[1250,3543],[1264,3548],[1300,3557],[1350,3567],[1364,3568],[1404,3575]],
  // Taumadhi: to and fro before Bhairavnath and Nyatapola.
  bisket:[[1848,3848.5],[1862,3847],[1877,3848.5]].map(([x,z])=>[x+10000,z]),
  // The way of the pilgrims to the west gate of Pashupati.
  queue:[[3792,-508],[3800,-535],[3817,-530],[3843,-523],[3859,-518.6]],
  buddha:[[-1508,-922],[-1529,-924],[-1538,-926],[-1544,-932],[-1548,-935]]
}
export const FIRES=[[3806,-498],[3822,-486],[3794,-480],[3812,-466],[3778,-470]]
export const SWINGS={tundikhel:[[640,410],[668,436],[612,440]],swayambhu:[[-1536,-905]]}
export const RINGS={holi:[-203,246],losar:[5224,-1671],lakhe:[-263,209.5],pole:[-244,186],tika:[-196,262]}
// A line of street corners as a way with even steps.
export function way(points){
  const legs=[];let length=0
  for(let i=1;i<points.length;i++){const [a,b]=[points[i-1],points[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);legs.push([length,l,a,(b[0]-a[0])/l,(b[1]-a[1])/l]);length+=l}
  const at=(s,off=0)=>{let i=legs.length-1;while(i&&s<legs[i][0])i--;const [from,,a,dx,dz]=legs[i],t=s-from;return triple(a[0]+dx*t-dz*off,a[1]+dz*t+dx*off,Math.atan2(dx,-dz))}
  // The way a long carriage points: from where its rear axle runs to where its front one does.
  const heading=(s,half)=>{const a=at(Math.max(0,s-half)),b=at(Math.min(length,s+half));return Math.atan2(b[0]-a[0],-(b[1]-a[1]))}
  return {length,at,heading}
}
export function scenes(api){
  const {index,n,near,strands,dots,world,TAU,small,ground}=api
  const pick=(list,i)=>list[i%list.length]
  const free=(x,z,r=.32)=>!index.inside(x,z,r)&&!index.wet(x,z)
  // Onlookers on both sides of a way, their backs to the houses, never on the way itself.
  function crowd(t,w,roles,count,{from=0,to=w.length,room=2.1,deep=2.4,pose=null}={}){
    let made=0
    for(let k=0;k<count*4&&made<count;k++){
      const s=from+(to-from)*((k*.61803)%1),side=k%2?1:-1,off=side*(room+deep*((k*.7549)%1)),[x,z]=w.at(s,off)
      if(!free(x,z)||t.actors.some(a=>(a.hx-x)**2+(a.hz-z)**2<.42)||t.things.some(o=>o.spec.solid.some(q=>{const [u,v]=world(o,q[0],q[1]);return Math.hypot(u-x,v-z)<q[2]+.4}))||t.keep?.(x,z))continue
      const [cx,cz]=w.at(s),role=pick(roles,made),a=t.person(role,x,z,Math.atan2(cx-x,-(cz-z)),pose??pick(['stand','clap','talk','stand','pray'],made),{watch:true});a.look+=(a.seed-.5)*.7;made++
    }
  }
  // The crowd round a chariot: dense beside it and ahead of it, some behind; whoever it has left
  // behind hurries along the edge to a place further on.
  function throng(t,c,roles,count,{room,deep=2.6,ahead=30}){
    const w=c.w,edge=(a,q)=>{let off=a.off;for(let i=0;i<4;i++){const p=w.at(q,off*a.beside);if(free(p[0],p[1]))return p;off=Math.max(room*.8,off-.7)}return null}
    let made=0
    for(let k=0;k<count*5&&made<count;k++){
      const q=c.s-9+(ahead+9)*((k*.61803)%1);if(q<.5||q>w.length-.5)continue
      const spot={off:room+deep*((k*.7549)%1)**1.5,beside:k%2?1:-1},p=edge(spot,q);if(!p||t.actors.some(a=>(a.hx-p[0])**2+(a.hz-p[1])**2<.3))continue
      const [x,z]=p,a=t.person(pick(roles,made),x,z,0,pick(['stand','clap','talk','clap','pray'],made),{poses:['talk','clap']});made++
      Object.assign(a,spot,{q,goal:q,rests:a.pose});const [cx,cz]=w.at(q);a.yaw=a.look=Math.atan2(cx-x,-(cz-z))+(a.seed-.5)*.6
      t.every(dt=>{
        if(t.leaving)return
        if(a.q===a.goal){if(a.q<c.s-12-6*a.seed&&c.s+8<w.length-1)a.goal=Math.min(w.length-.5,c.s+6+(ahead-8)*((a.seed*7.3+c.s*.13)%1));return}
        a.q=Math.min(a.goal,a.q+1.75*dt);const p=edge(a,a.q);if(!p)return
        a.look=p[2];a.hx+=(p[0]-a.hx)*Math.min(1,dt*3);a.hz+=(p[1]-a.hz)*Math.min(1,dt*3);a.pose='walk';a.speed=1.75
        if(a.q===a.goal){a.pose=a.rests;const [cx,cz]=w.at(a.q);a.look=Math.atan2(cx-a.hx,-(cz-a.hz))+(a.seed-.5)*.6}
      })
    }
  }
  function chariot(t,name,path,{pullers,roles,speed=.5,start=0,end,back=false,room}){
    const w=way(path),spec=api.shop.get(name),half=spec.half[0]*.62,o=t.thing(name,0,0,0),lead=spec.half[0]+2.4
    const s0=half+.4+start,s1=(end??w.length)-lead-2;let s=s0,v=0,wait=6,dir=1,rest=0,gone=0
    const team=[]
    const put=()=>{const [x,z]=w.at(s);o.x=x;o.z=z;o.yaw=w.heading(s,half)}
    put()
    const lines=back?[1,-1]:[1]
    for(const d of lines)for(let i=0;i<pullers;i++){
      const a=t.person(pick(roles,i+(d>0?0:3)),o.x,o.z,o.yaw,'pull',{poses:['clap'],fixed:false});a.row=Math.floor(i/2)*1.02+lead+.7;a.side0=i%2?.52:-.52;a.d=d;team.push(a)
    }
    const spot=(a)=>{const q=s+a.d*a.row,over=q>w.length?q-w.length:q<0?q:0,[x,z,h]=w.at(Math.max(0,Math.min(w.length,q)),a.side0);return triple(x+Math.sin(h)*over,z-Math.cos(h)*over,h)}
    t.keep=(x,z)=>{for(let q=0;q<=w.length;q+=2){const [u,v2]=w.at(q);if(Math.hypot(u-x,v2-z)<room)return true}return false}
    t.every(dt=>{
      wait-=dt
      // It moves in heaves: everyone together, then a breath and a shout.
      if(t.leaving||wait<0){rest=rest?0:1;wait=rest?6+4*Math.random():11+8*Math.random();if(back)dir=Math.random()<.5?1:-1;if(s>s1-.5&&!back)gone=1}
      const [ax,az]=[Math.sin(o.yaw)*dir,-Math.cos(o.yaw)*dir],front=spec.half[0]
      let clear=!t.leaving&&!rest&&!gone
      // Nobody is run over by a god's chariot: it waits for whoever stands before it.
      const px=api.player[0]-o.x,pz=api.player[1]-o.z,along=px*ax+pz*az,across=Math.abs(px*az-pz*ax);if(along>0&&along<front+4.4&&across<spec.half[1]+.7)clear=false
      for(const c of api.cars){const a=(c.x-o.x)*ax+(c.z-o.z)*az;if(a>0&&a<front+7&&Math.abs((c.x-o.x)*az-(c.z-o.z)*ax)<spec.half[1]+1.4)clear=false}
      v+=((clear?speed*dir:0)-v)*(1-Math.exp(-dt*1.3));s=Math.max(s0,Math.min(s1,s+v*dt))
      if(s===s0||s===s1)v=0
      o.turn+=v*dt/(spec.wheels[0][3]??spec.wheels[0][1]);o.lean=.012*Math.sin(api.clock*1.7)*Math.min(1,Math.abs(v)*3)
      put()
      // At the end of its day it stays; when nobody is looking it is back at the start.
      if(gone&&!near(o.x,o.z,150)){s=s0;gone=0;put()}
      if(!t.leaving)for(const a of team){
        const [x,z,h]=spot(a);a.hx=x;a.hz=z;a.look=a.d>0?h:h+Math.PI;const moving=Math.abs(v)>.06;a.pose=moving||!rest?'pull':a.seed>.6?'clap':'stand';a.speed=moving?v*a.d:.02
      }
      const [bx,by,bz]=spec.rope
      for(const d of lines)for(const side of small?[1]:[-1,1]){
        let [x,z]=world(o,side*.35,d>0?bz:-bz*.62),y=o.y+by,last=null
        for(let i=(side>0?0:1);i<pullers;i+=2){const a=team[(d>0?0:pullers)+i];if(!a)break;const u=a.x,q=a.z,h=a.y+.99;strands.line(x,y,z,u,h,q,.026,0xc7a873);x=u;y=h;z=q}
      }
    })
    return {o,w,team,get s(){return s},get v(){return v}}
  }
  // Musicians walk before the ropes and mark time when the chariot stands.
  function band(t,c,roles,ahead){
    roles.forEach((r,i)=>{
      const pose=/dhime/.test(r)?'drum':'cymbal',a=t.person(r,c.o.x,c.o.z,0,pose)
      t.every(()=>{if(t.leaving)return;const [x,z,h]=c.w.at(Math.min(c.w.length,c.s+ahead+Math.floor(i/2)*1.3),i%2?.75:-.75);a.hx=x;a.hz=z;a.look=h;a.speed=Math.max(.45,Math.abs(c.v))})
    })
  }
  const circle=(t,[x,z],r,roles,count,pose,turn=.16)=>{
    const list=[];for(let i=0;i<count;i++){const a=t.person(pick(roles,i),x,z,0,pose);list.push(a);const b=TAU*i/count;t.every(()=>{if(t.leaving)return;const q=b+api.clock*turn;a.hx=x+r*Math.sin(q);a.hz=z-r*Math.cos(q);a.look=q+Math.PI/2*Math.sign(turn)+.5})}
    return list
  }
  const ring=(t,[x,z],r,roles,count,pose)=>{
    for(let i=0;i<count;i++){const q=TAU*(i+.3)/count,u=x+(r+.5*(i%3))*Math.sin(q),v=z-(r+.5*(i%3))*Math.cos(q);if(free(u,v)&&!t.keep?.(u,v))t.person(pick(roles,i),u,v,q+Math.PI,pose??pick(['stand','clap','clap','talk'],i))}
  }
  const locals=['newar','patasi','sari','man','uncle','patasi','woman','boy','shawl','girl','man2','sari2']
  const open={
    indra(t){
      t.thing('yosin',...RINGS.pole,0)
      const c=chariot(t,'kumari',PATHS.indra,{pullers:n(14),roles:['puller','puller2','newar','puller3'],speed:.42,room:2.3})
      band(t,c,['dhime','bhusya','dhime','bhusya'],n(14)/2*1.02+6.4)
      // Majipa Lakhe with his own drums, in a ring of people.
      const [x,z]=RINGS.lakhe,l=t.person('lakhe',x,z,1,'lakhe',{poses:['dance']})
      t.every(dt=>{if(t.leaving)return;const q=api.clock*.35;l.hx=x+1.3*Math.sin(q);l.hz=z+1.1*Math.cos(q*1.4);l.look=q*1.7+.6*Math.sin(api.clock)})
      ring(t,[x,z],3.6,['dhime','patasi','man','girl','bhusya','newar','boy','sari','uncle','woman','boy2'],n(15))
      for(const a of t.actors)if(a.role.with?.includes('dhime')&&a.pose!=='drum')a.pose='stand'
      throng(t,c,locals,n(52),{room:2.5})
      t.sound('dhime',.5,l,1.06).sound('dhime',.42,c.o)
    },
    rato(t){
      const c=chariot(t,'machhindra',PATHS.rato,{pullers:n(26),roles:['puller','puller3','puller2','man','newar'],speed:.38,room:2.7})
      band(t,c,['dhime','bhusya','dhime','bhusya'],n(26)/2*1.02+8)
      throng(t,c,locals,n(56),{room:2.9,deep:1.8,ahead:40});t.sound('dhime',.55,c.o)
    },
    bisket(t){
      const c=chariot(t,'bhairav',PATHS.bisket,{pullers:n(16,6),roles:['puller2','puller','puller3','newar'],speed:.55,start:4.6,end:23.5,back:true,room:3})
      crowd(t,c.w,locals,n(36),{room:4.4,deep:5});t.sound('dhime',.55,c.o,1.1)
    },
    holi(t){
      const [x,z]=RINGS.holi,colours=[[.92,.2,.5],[.98,.78,.12],[.2,.68,.36],[.24,.45,.9],[.96,.42,.1],[.6,.28,.8]];t.thing('chir',x,z,0)
      const list=circle(t,[x,z],5.2,['player1','player2','player3','player4'],n(16),'throw',.05)
      ring(t,[x,z],8.6,['player3','player1','boy','player4','player2','girl'],n(12),'dance')
      const puffs=Array.from({length:small?14:34},()=>({t:9}));let next=0
      t.every(dt=>{
        for(const q of puffs){
          if(q.t>1.9){if(t.leaving||(next-=dt)>0)continue;next=.07;const a=list[Math.floor(Math.random()*list.length)];if(!a)continue;Object.assign(q,{t:0,x:a.x,y:a.y+1.7,z:a.z,h:a.yaw+(Math.random()-.5)*1.6,c:colours[Math.floor(Math.random()*6)],v:1.3+Math.random()*2})}
          q.t+=dt;const k=1-Math.exp(-q.t*2.2);dots.put(q.x+Math.sin(q.h)*q.v*k,q.y+.7*k-.42*q.t*q.t,q.z-Math.cos(q.h)*q.v*k,.35+1.3*k,...q.c,.62*Math.max(0,1-q.t/1.9))
        }
      })
      t.sound('dhime',.4,[x,z],.94).sound('cheer',.12,[x,z])
    },
    dashain(t,at){
      const list=Object.values(SWINGS).flat().filter(q=>Math.hypot(q[0]-at[0],q[1]-at[1])<60)
      list.forEach((q,i)=>{
        const o=t.thing('ping',q[0],q[1],i*1.3+.3),a=t.person(pick(['girl2','man','young','boy'],i),q[0],q[1],o.yaw,'ride',{fixed:true,poses:['ride']})
        t.every(()=>{const s=Math.sin(api.clock*1.02+i)*.72,l=6.78*(1-Math.cos(s));o.swing=s;const [x,z]=world(o,0,-Math.sin(s)*6.78);a.hx=x;a.hz=z;a.look=o.yaw;a.y=o.y+.67+l;a.lx=a.hx+a.sx;a.lz=a.hz+a.sz})
        a.stays=true
        ring(t,q,5.4,['tikawoman','boy2','tikaman','girl','boy','tikaman','girl2','sari3'],n(9))
      })
      // Tika and jamara: the elders sit, the family comes forward one by one, youngest last.
      const u=at[0]-13,v=at[1]+4
      if(free(u,v,2.4)){
        const o=t.thing('throne',u,v,Math.PI/2),spot=(x,z)=>world(o,x,z)
        t.person('tikaelder',...spot(.42,-.02),o.yaw,'bless',{fixed:true});t.person('tikawoman',...spot(-.42,-.02),o.yaw,'sit',{fixed:true})
        const line=['tikaman','sari2','tikaman','girl','boy','girl'].map((r,i)=>t.person(r,...spot(.4,.98+i*.85),o.yaw+Math.PI,i?'stand':'pray',{poses:['pray','walk','talk'],fixed:true}));let turn=0,wait=8
        t.every(dt=>{
          if(t.leaving)return;if((wait-=dt)<0){wait=9;turn++}
          line.forEach((a,i)=>{
            const k=((i-turn)%line.length+line.length)%line.length;if(a.place!==k){a.leg=a.place===0?1:0;a.place=k}
            // Blessed: aside with the tika on, and round to the end of the line.
            const [x,z]=a.leg===1?spot(1.5,1.2):a.leg===2?spot(1.5,.98+k*.85):spot(.4,.98+k*.85),dx=x-a.hx,dz=z-a.hz,d=Math.hypot(dx,dz)
            if(d<.06){if(a.leg)a.leg=(a.leg+1)%3;else{a.look=o.yaw+Math.PI;a.pose=k?(a.seed>.7?'talk':'stand'):'pray'}return}
            const s=Math.min(d,.9*dt)/d;a.hx+=dx*s;a.hz+=dz*s;a.pose='walk';a.speed=.9;a.look=Math.atan2(dx,-dz)
          })
        })
      }
      for(let i=0;i<n(6);i++){const [x,z]=[at[0]-22+i*8,at[1]+21+3*(i%2)];if(free(x,z,1))t.person(i%3?'kiteflyer':'boy2',x,z,i,'kite')}
    },
    losar(t){
      const c=RINGS.losar;circle(t,c,3.3,['bakhuwoman','bakhuman','bakhugirl','bakhuman'],n(12),'dance',.13)
      t.thing('lamps',5203,-1665,2.6);t.person('monk',5204.6,-1663.2,.4,'pray')
      for(const [i,q] of [[5232.6,-1670.1],[5233.2,-1671.7]].entries()){t.person('hornmonk',...q,-1.75,'horn',{fixed:true});t.person('monk',q[0]+1.2,q[1]+1.1,-1.75,'clap')}
      ring(t,c,5,['bakhuman','bakhuwoman','boy','bakhugirl','monk','woman','flagman2','man'],n(16))
      t.sound('dhime',.2,c,.8).sound('longHorn',()=>(api.clock%26<4.6?.3:0),[5233,-1671])
    },
    shivaratri(t){
      FIRES.slice(0,small?3:5).forEach((q,i)=>{t.thing('fire',...q,i);const m=small?3:5;for(let k=0;k<m;k++){const a=TAU*(k+.2)/m+i;t.person(pick(['sadhu','sadhu','sadhu2','pilgrim2'],k+i),q[0]+1.65*Math.sin(a),q[1]-1.65*Math.cos(a),a+Math.PI,k%5===3?'pray':'ground',{fixed:true})}})
      // The queue for darshan keeps to one side of the way, shuffling forward now and then.
      const w=way(PATHS.queue),count=n(46);let s=0
      for(let i=0;i<count;i++){const a=t.person(pick(['pilgrim','pilgrim2','sari','uncle','woman','pilgrim','man','sari3','shawl'],i),0,0,0,'stand',{poses:['carry']});const q=w.length-1-i*.98;if(q<0){a.gone=true;continue}
        const put=()=>{const [x,z,h]=w.at(q+s%.98,-.85);a.hx=x;a.hz=z;a.look=h};put();a.x=a.hx;a.z=a.hz;t.every(()=>{if(!t.leaving)put()})}
      t.every(dt=>{const go=api.clock%9<1.6;if(go)s+=dt*.61;for(const a of t.actors)if(!t.leaving&&!a.fixed){a.pose=go?'walk':a.role.with?.includes('thali')?'carry':'stand';a.speed=go?.6:.02}})
      t.sound('damaru',.12,[3806,-498]).sound('bhajan',.2,[3859,-519])
    },
    buddha(t){
      const w=way(PATHS.buddha),line=['flagman','flagman','monk','monk','pilgrim','flagman2','bakhuwoman','sari2','flagman','woman','monk','pilgrim','girl','man','flagman2','sari3'],m=n(28)
      for(let i=0;i<m;i++){const r=pick(line,i),a=t.person(r,0,0,0,'walk',{poses:['lift','carry','pray']}),pose=/flag/.test(r)?'lift':r==='pilgrim'?'carry':'walk'
        t.every(dt=>{if(t.leaving)return;const loop=2*w.length+6;let q=(api.clock*.62+i*2*(w.length+3)/m)%loop,b=q>w.length+3;q=b?loop-q-3:q;const [x,z,h]=w.at(Math.max(0,Math.min(w.length,q)),b?1.05:-1.05);a.hx=x;a.hz=z;a.look=b?h+Math.PI:h;a.pose=pose;a.speed=.62});a.hx=w.at(0)[0];a.hz=w.at(0)[1]}
      t.thing('lamps',-1553.5,-943,.9);crowd(t,w,['sari','pilgrim','man','monk','shawl','boy'],n(12),{room:2.4,pose:'pray'});t.sound('chant',.2,[-1546,-934])
    }
  }
  // Kites over the roofs in Dashain, wherever the player is.
  let amount=0
  const kites=Array.from({length:small?5:13},(_,i)=>({a:i*2.39,r:34+i*8.5,h:26+(i*17)%34,c:[0xe04a5a,0xf2c230,0x3c9ad0,0x46a35a,0xf0f0ea,0xb455c0][i%6],s:.6+.07*(i%5),x:null,z:0}))
  function sky(dt,id){
    const day=api.hour>7&&api.hour<17.8&&api.uniforms.wet.value<.2;amount+=((id==='dashain'&&day?1:0)-amount)*Math.min(1,dt*.7)
    if(amount<.03)return
    for(const k of kites){
      // Each stays over its own roof; one left behind takes off again ahead.
      if(k.x==null||Math.hypot(k.x-api.player[0],k.z-api.player[1])>170){const a=k.a+api.clock*.01;k.x=api.player[0]+k.r*Math.sin(a);k.z=api.player[1]-k.r*Math.cos(a)}
      const c=api.clock*k.s,x=k.x+5*Math.sin(c+k.a)+2*Math.sin(c*2.7),z=k.z+4*Math.cos(c*.8+k.a),y=(k.h+4*Math.sin(c*1.3+k.a))*amount,e=.5,l=Math.sin(c*2)*.3
      const ax=x+e*Math.sin(l),az=z,ay=y+e*Math.cos(l),bx=x-e*Math.sin(l),by=y-e*Math.cos(l),p=.42*Math.cos(l),q=.42*Math.sin(l)
      // The paper: a few overlapping strips across the diagonal, then the two sticks and the string.
      for(let i=-3;i<=3;i++){const f=i/3.6,w=1-Math.abs(f);strands.line(x+(ax-x)*f-p*w,y+(ay-y)*f+q*w,z,x+(ax-x)*f+p*w,y+(ay-y)*f-q*w,z+.01,.075,k.c)}
      strands.line(ax,ay,az,bx,by,z,.014,0x6b5636);strands.line(x,y-.1,z,x-9*Math.sin(k.a),y-13*amount,z+9*Math.cos(k.a),.006,0xe8e8e4)
    }
  }
  return {
    sky,ambient(){},
    centre(id,p){
      if(id==='dashain'){const all=Object.values(SWINGS).map(l=>l[0]);return all.reduce((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])<Math.hypot(b[0]-p[0],b[1]-p[1])?a:b)}
      return {indra:[-245,222],rato:[1285,3553],bisket:PATHS.bisket[1],holi:RINGS.holi,losar:RINGS.losar,shivaratri:[3808,-490],buddha:[-1538,-928]}[id]??null
    },
    open:(id,t,at)=>open[id](t,at),
    zones:id=>[{indra:[-240,222,62],rato:[1290,3555,120],bisket:[11862,3848,42],holi:[-203,246,32],dashain:[640,425,60],losar:[5222,-1670,36],shivaratri:[3815,-498,70],buddha:[-1530,-928,40]}[id]].filter(Boolean).map(([x,z,r])=>({x,z,r}))
  }
}
