// Five against five on the lawn: chalk lines, two goals, bibs over everyday clothes.
import {W,L,GOAL,BAR,R,levels,newMatch,step,result,better} from './football-rules.js'
import {frame} from './ground.js'
import {ease,clock} from './kit.js'

const NAMES=['You','Bibek','Sunita','Raju','Hari dai','Kiran','Manish','Asha','Dipesh','Goli']
export function football(env){
  const {ui,session,world,actor,shape,put,show,hide,decal,person,dismiss,act,T,V}=env
  const place=env.spots.find(p=>p.id==='football'),F=frame(place.at,place.heading),q=[0,0],own=[0,0],e=[0,0,0],at=[0,0,0]
  let m=null,men=[],set=null,power=null,wantPass=false,wantTackle=false,wait=0,eyeU=0,eyeV=-14,kick=9,sky=null
  const hits=Array.from({length:14},()=>[0,0,.3]),axis=V(),turn=new T.Quaternion()
  function net(w,h,u,v,y,heading,rx=0){
    const g=decal(w,h,Math.round(w*50),(c,a,b)=>{c.strokeStyle='#f4f1e6';c.lineWidth=2;for(let x=0;x<=a;x+=9){c.beginPath();c.moveTo(x,0);c.lineTo(x,b);c.stroke()}for(let y=0;y<=b;y+=9){c.beginPath();c.moveTo(0,y);c.lineTo(a,y);c.stroke()}},{side:T.DoubleSide})
    F.out(u,v,q);put(g,q[0],y,q[1],heading,rx);return g
  }
  function build(){
    const chalk=decal(W+.3,L+.3,1024,(c,w,h)=>{
      const k=w/(W+.3),x=u=>(u+W/2+.15)*k,y=v=>(L/2+.15-v)*k
      c.strokeStyle='#f2efe2';c.lineWidth=.13*k;c.globalAlpha=.82
      c.strokeRect(x(-W/2),y(L/2),W*k,L*k);c.beginPath();c.moveTo(x(-W/2),y(0));c.lineTo(x(W/2),y(0));c.stroke()
      c.beginPath();c.arc(x(0),y(0),3.2*k,0,7);c.stroke();c.beginPath();c.arc(x(0),y(0),.14*k,0,7);c.fillStyle='#f2efe2';c.fill()
      for(const s of [-1,1]){c.beginPath();c.arc(x(0),y(s*L/2),6*k,s>0?0:Math.PI,s>0?Math.PI:Math.PI*2);c.stroke()}
      // Chalk wears off where everybody runs.
      c.globalCompositeOperation='destination-out';c.globalAlpha=.35;for(let i=0;i<900;i++){c.beginPath();c.arc(Math.random()*w,Math.random()*h,Math.random()*5,0,7);c.fill()}
    })
    put(chalk,F.at[0],.035,F.at[1],F.heading);set=[chalk]
    const g=shape()
    for(const s of [-1,1]){
      const b=(p,o)=>g.bar(p,o,.045,0xf3f0e6,8),z=-s*L/2,k=-s*(L/2+1.35)
      b([-GOAL,0,z],[-GOAL,BAR,z]);b([GOAL,0,z],[GOAL,BAR,z]);b([-GOAL,BAR,z],[GOAL,BAR,z])
      for(const u of [-GOAL,GOAL]){g.bar([u,BAR,z],[u,0,k],.02,0xd8d4c6);g.bar([u,0,z],[u,0,k],.02,0xd8d4c6)}
      g.bar([-GOAL,0,k],[GOAL,0,k],.02,0xd8d4c6)
      const slope=Math.hypot(BAR,1.35)
      set.push(net(GOAL*2,slope,0,s*(L/2+.675),BAR/2,F.heading+Math.PI,-s*Math.atan2(BAR,1.35)))
    }
    const goals=g.mesh();put(goals,F.at[0],0,F.at[1],F.heading+Math.PI);set.push(goals)
    ball=new T.Mesh(new T.SphereGeometry(R*1.12,20,14),env.light(new T.MeshStandardMaterial({map:leather(),roughness:.6})))
    ball.castShadow=true;ball.frustumCulled=false;ball.matrixAutoUpdate=false
    ring=decal(1.5,1.5,128,(c,w)=>{c.strokeStyle='#f7b71d';c.lineWidth=11;c.beginPath();c.arc(w/2,w/2,w*.4,0,7);c.stroke()},{emissive:0x5a3c00})
    aim=decal(1.1,2.2,96,(c,w,h)=>{c.fillStyle='#f7b71d';c.beginPath();c.moveTo(w/2,0);c.lineTo(w*.95,h*.4);c.lineTo(w*.62,h*.34);c.lineTo(w*.62,h);c.lineTo(w*.38,h);c.lineTo(w*.38,h*.34);c.lineTo(w*.05,h*.4);c.fill()},{emissive:0x5a3c00,opacity:.8})
  }
  let ball=null,ring=null,aim=null
  function leather(){
    const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d')
    g.fillStyle='#f3f0e8';g.fillRect(0,0,128,64);g.fillStyle='#1b1b1d'
    for(const [x,y] of [[0,18],[26,18],[51,18],[77,18],[102,18],[128,18],[13,46],[38,46],[64,46],[90,46],[115,46],[64,0],[20,0],[108,0],[64,64],[20,64],[108,64]]){g.beginPath();g.arc(x,y,6.5,0,7);g.fill()}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
  }
  let bibs=[],shownNow=false
  function bib(i,colour){
    const g=new T.CylinderGeometry(.205,.225,.43,16,1,true);g.scale(1,1,.74)
    const b=new T.Mesh(g,env.material({color:colour,side:T.DoubleSide,roughness:.8}));b.matrixAutoUpdate=false;b.frustumCulled=false;b.castShadow=true;return b
  }
  function lineUp(){const p=m.men[0];F.out(p.u,p.v,q);session.visit([q[0],q[1]],F.heading);world.recenter(F.heading)}
  const kickPose=(p,t)=>l=>{
    const w=ease(t,0,.1)*(1-ease(t,.26,.45)),f=ease(t,.06,.2)
    l.legs[1].reach(axis.set(-.1,.2+.34*f,-.42+1.0*f),w,.1);l.left.reach(axis.set(.55,1.15,.15),w*.7);l.right.reach(axis.set(-.5,1.1,-.25),w*.7)
  }
  const divePose=(p,t,side)=>l=>{const w=ease(t,0,.14)*(1-ease(t,.6,.9));l.left.reach(axis.set(.2+side*-.5,1.75,.35),w);l.right.reach(axis.set(-.2+side*-.5,1.75,.35),w)}
  const ready=l=>{l.left.reach(axis.set(.34,1.02,.34),.8);l.right.reach(axis.set(-.34,1.02,.34),.8)}
  return {
    levels,better,text:'Five against five, three minutes. Pass when they come at you, call for the ball when a mate has it, and shoot low.',
    keys:[['W A S D','run'],['Shift','sprint'],['J or click','pass, or call for the ball'],['K or right click','hold and let go to shoot'],['L','tackle'],['R','start again'],['Esc','leave']],
    touch:[['Stick','run'],['Pass','pass, or call for it'],['Shoot','hold and let go'],['Tackle','take it back']],
    buttons:[['tackle','Tackle'],['pass','Pass'],['shoot','Shoot',true]],
    ready:()=>env.city.ready(),
    tell:r=>r.us+' : '+r.them,
    start({level,seed}){
      if(!set)build()
      if(!men.length){
        if(session.state().ride)env.leaveBehind()
        const kinds=['','M02','F02','M08','M17','M07','M03','F08','M15','M07']
        for(let i=1;i<10;i++){men[i]=person(kinds[i],i);bibs[i]=bib(i,i===4||i===9?(i===4?0x2c8f6a:0x35323a):i<5?0xf2b51d:0x2f6fc0)}
        bibs[0]=bib(0,0xf2b51d)
        show(...set,ball,ring,aim,...bibs)
      }
      sky=env.daylight(16.4,sky)
      m=newMatch({level,seed});power=null;wantPass=wantTackle=false;kick=9;lineUp()
      actor.near=(x,z,out)=>{
        F.in(x,z,q);if(Math.abs(q[0])>W||Math.abs(q[1])>L)return
        let n=0;const add=(u,v,r)=>{const h=hits[n++];F.out(u,v,h);h[2]=r;out.push(h)}
        for(let i=1;i<10;i++)if(Math.hypot(m.men[i].u-q[0],m.men[i].v-q[1])<2)add(m.men[i].u,m.men[i].v,.24)
        for(const s of [-1,1])for(const u of [-GOAL,GOAL])if(Math.abs(q[1]-s*L/2)<3)add(u,s*L/2,.07)
      }
      actor.hero=root=>{
        const l=env.hero(root),body=root.children[0];if(!l)return
        if(kick<.45){
          const w=ease(kick,0,.08)*(1-ease(kick,.26,.45)),f=ease(kick,.05,.19)
          l.legs[1].reach(env.inBody(body,-.1,.2+.36*f,-.4+1.02*f),w,.1);l.left.reach(env.inBody(body,.55,1.15,.15),w*.7)
        }
        root.updateMatrixWorld(true);wear(bibs[0],root.getObjectByName('Bip01_Spine1'),session.state().heading,null)
      }
      eyeV=m.men[0].v-12
      return env.touch()?'':'You play in yellow, towards the far goal.'
    },
    press(id){if(id==='pass')wantPass=true;if(id==='tackle')wantTackle=true;if(id==='shoot')power=0},
    lift(id){if(id==='shoot'&&power!=null)power=-Math.max(.12,power)},
    key(c){if(c==='KeyJ'||c==='Space')wantPass=true;if(c==='KeyL')wantTackle=true;if(c==='KeyK')power=0},
    up(c){if(c==='KeyK'&&power!=null&&power>=0)power=-Math.max(.12,power)},
    pointer(what,ev){
      if(ev.pointerType==='touch')return
      if(what==='down'){if(ev.button===2)power=0;else if(ev.button===0)wantPass=true}
      if(what==='up'&&ev.button===2&&power>=0&&power!=null)power=-Math.max(.12,power)
    },
    tick(dt,s,dir,bars,ended){
      F.in(s.pos[0],s.pos[1],own)
      const h=s.heading-F.heading,mine=m.owner===m.men[0],act={pass:wantPass,tackle:wantTackle,shoot:null}
      if(power!=null&&power>=0)power=Math.min(1,power+dt*1.35)
      if(power<0&&power!=null){act.shoot=-power;power=null}
      if(!ended)step(m,dt,{u:own[0],v:own[1],du:Math.sin(h)*s.speed,dv:Math.cos(h)*s.speed,face:Math.atan2(Math.sin(h),Math.cos(h))},act)
      wantPass=wantTackle=false;kick+=dt
      for(const [what,a,b] of m.events.splice(0)){
        const mineToo=a===m.men[0]
        if(what==='line')lineUp()
        if(what==='whistle')ui.play('goWhistle',{gain:.8})
        if(what==='pass'||what==='shot'){if(mineToo)kick=0;ui.play(what==='shot'?'kickHit':'punch',{gain:what==='shot'?.7:.35})}
        if(what==='tackle'){if(mineToo){kick=0;ui.call('Yours!','',.7)}ui.play('bump',{gain:.3})}
        if(what==='missed')kick=0
        if(what==='save'||what==='parry'){ui.play('block',{gain:.6});ui.call('Saved!',a.them?'Goli has long arms':'Hari dai, of course',.9)}
        if(what==='post'){ui.play('bump',{gain:.8});ui.call('The post!','',.9)}
        if(what==='goal'){ui.play(a?'missionDone':'missionFail',{gain:.6});ui.call(a?'गोल!':'Goal for them',b?NAMES[b.i]+(a===!b.them?'':', into their own net'):'',1.9)}
        if(what==='extra')ui.call('One more minute','Next goal wins',1.6)
        if(what==='bounce'&&a>3)ui.play('punch',{gain:.12})
        if(what==='over')ui.play('stopWhistle',{gain:.6})
      }
      draw(dt,s,h)
      ui.power(power!=null&&power>=0?power:null)
      if(!ended)ui.bar(['You','yellow'],[m.score[0]+' : '+m.score[1],m.extra?'next goal wins':'',m.score[0]>m.score[1]?'gold':''],['They',m.level.name],[clock(m.left),'left',m.left<20?'hot':''])
      if(m.state==='kickoff'||m.state==='goal'&&m.hold<1||ended)return undefined
      if(!dir)return dir
      // Nobody dribbles at a full sprint, and nobody runs home to Asan in the middle of a match.
      dir[2]=Math.min(dir[2]??4.2,mine?power!=null?3.4:5:6.3)
      return env.fence(dir,F,own,[-W/2-1.5,W/2+1.5,-L/2-1,L/2+1])
    },
    over:()=>m.state==='over'&&(wait+=1/60)>.9,
    result(){wait=0;const r=result(m);return {...r,title:r.won?'Yellow wins':r.us===r.them?'Honours even':'Same time tomorrow?',big:r.us+' : '+r.them,line:r.won?'They want a rematch. After dal bhat.':'Hari dai says the lawn was uneven.'}},
    stop(again){
      if(again)return
      for(const p of men)dismiss(p);men=[];hide(...set,ball,ring,aim,...bibs);show(...set);bibs=[];actor.near=actor.hero=null;world.fly(null);sky=env.daylight(null,sky);shownNow=true
    },
    // The chalk and the goals are there for anybody who walks past.
    idle(s,near){
      if(near&&!set)build()
      if(!set||near===shownNow)return
      shownNow=near;near?show(...set):hide(...set)
    }
  }
  function wear(b,bone,heading,root){
    axis.setFromMatrixPosition(bone.matrixWorld);if(root)axis.applyMatrix4(root.matrixWorld)
    put(b,axis.x,axis.y+.16,axis.z,heading)
  }
  function draw(dt,s,h){
    for(let i=1;i<10;i++){
      const p=m.men[i],a=men[i];if(!a)continue
      F.out(p.u,p.v,q)
      const move=p.act==='dive'?divePose(p,p.t,p.side??1):p.act?kickPose(p,p.t):p.keeper?ready:null
      act(a,q[0],p.act==='dive'?.28*ease(p.t,0,.2)*(1-ease(p.t,.35,.7)):0,q[1],F.heading+p.face,p.run,dt,move)
      wear(bibs[i],a.bones.Bip01_Spine1,F.heading+p.face,a.root)
    }
    const b=m.ball;F.out(b.u,b.v,q)
    const c=Math.cos(F.heading),k=Math.sin(F.heading),dx=c*b.du+k*b.dv,dz=k*b.du-c*b.dv,v=Math.hypot(dx,dz)
    if(v>.05){turn.setFromAxisAngle(axis.set(dz/v,0,-dx/v),v*dt/R);ball.quaternion.premultiply(turn)}
    ball.position.set(q[0],b.h+.02,q[1]);ball.updateMatrix();ball.matrixWorld.copy(ball.matrix)
    put(ring,s.pos[0],.05,s.pos[1],0)
    const mine=m.owner===m.men[0];aim.visible=mine
    if(mine){const f=s.heading;put(aim,s.pos[0]+Math.sin(f)*1.9,.055,s.pos[1]-Math.cos(f)*1.9,f+Math.PI)}
    // Behind your own side, a little nearer to whoever has the ball.
    const me=m.men[0],go=1-Math.exp(-dt*3.2),wantV=Math.max(-L/2-9,Math.min(me.v*.6+b.v*.4-11.5,L/2-17))
    eyeU+=((me.u*.6+b.u*.4)*.72-eyeU)*go;eyeV+=(wantV-eyeV)*go
    F.out(eyeU,eyeV,q);e[0]=q[0];e[1]=6.6;e[2]=q[1]
    F.out(eyeU*1.02+(b.u-eyeU)*.25,eyeV+13.5,q);at[0]=q[0];at[1]=.6;at[2]=q[1]
    world.recenter(F.heading);world.fly(e,at,true)
  }
}
