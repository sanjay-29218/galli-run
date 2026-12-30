// A rally over a borrowed net in the courtyard: rackets in the hand, a shuttle one can follow,
// and a ring on the bricks where it comes down.
import {W,L,NET,WIN,levels,newRally,step,result,better} from './badminton-rules.js'
import {frame} from './ground.js'
import {ease} from './kit.js'

export function badminton(env){
  const {ui,session,world,actor,shape,put,show,hide,decal,person,dismiss,act,T,V}=env
  const place=env.spots.find(p=>p.id==='badminton'),F=frame(place.at,place.heading),q=[0,0],own=[0,0],e=[0,0,0],at=[0,0,0]
  let r=null,them=null,set=null,moving=[],want={},wait=0,eyeU=0,sky=null,shownNow=false,swing=9
  let shuttle,ring,mine,theirs
  const a=V(),b=V(),c=V(),quat=new T.Quaternion(),up=new T.Vector3(0,1,0),hits=[[0,0,.06],[0,0,.06]]
  function racket(colour){
    const s=shape();s.rod(.014,.17,0,.02,0,0x2b2622).rod(.0055,.24,0,.22,0,0xc9ccd0)
    const n=22;for(let i=0;i<n;i++){const t=i/n*6.283,w=(i+1)/n*6.283;s.bar([Math.sin(t)*.1,.46+Math.cos(t)*.125,0],[Math.sin(w)*.1,.46+Math.cos(w)*.125,0],.0065,colour,5)}
    for(let i=-4;i<=4;i++){const h=Math.sqrt(1-(i/5)**2);s.bar([i*.02,.46-h*.12,0],[i*.02,.46+h*.12,0],.0012,0xf2eee0,3).bar([-h*.095,.46+i*.025,0],[h*.095,.46+i*.025,0],.0012,0xf2eee0,3)}
    return s.mesh()
  }
  function build(){
    const chalk=decal(W+.2,L+.2,512,(g,w,h)=>{
      const k=w/(W+.2),x=u=>(u+W/2+.1)*k,y=v=>(L/2+.1-v)*k
      g.strokeStyle='#efe9d8';g.lineWidth=.055*k;g.globalAlpha=.85;g.strokeRect(x(-W/2),y(L/2),W*k,L*k)
      for(const s of [-1,1]){g.beginPath();g.moveTo(x(-W/2),y(s*1.98));g.lineTo(x(W/2),y(s*1.98));g.moveTo(x(0),y(s*1.98));g.lineTo(x(0),y(s*L/2));g.stroke()}
    })
    put(chalk,F.at[0],.03,F.at[1],F.heading)
    const s=shape()
    for(const k of [-1,1])s.rod(.035,NET+.05,k*(W/2+.12),(NET+.05)/2,0,0xb4823c,0,0,0,.03).rod(.2,.09,k*(W/2+.12),.045,0,0x7b736a,0,0,0,.18,14)
    s.box(W+.2,.05,.012,0,NET-.02,0,0xf4f0e2)
    const posts=s.mesh();put(posts,F.at[0],0,F.at[1],F.heading+Math.PI)
    const mesh=decal(W+.2,.72,1024,(g,w,h)=>{g.strokeStyle='#201a16';g.lineWidth=1.6;for(let x=0;x<=w;x+=11){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<=h;y+=11){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}},{side:T.DoubleSide})
    put(mesh,F.at[0],NET-.38,F.at[1],F.heading+Math.PI,Math.PI/2)
    set=[chalk,posts,mesh]
    const f=shape();f.ball(.022,0,0,0,0xf1e9d6,10,8);f.rod(.018,.07,0,.05,0,0xffffff,0,0,0,.05,14)
    shuttle=f.mesh({emissive:0x55534c,side:T.DoubleSide})
    ring=decal(1,1,128,(g,w)=>{g.strokeStyle='#f7b71d';g.lineWidth=12;g.beginPath();g.arc(w/2,w/2,w*.42,0,7);g.stroke();g.fillStyle='#f7b71d';g.globalAlpha=.4;g.beginPath();g.arc(w/2,w/2,w*.13,0,7);g.fill()},{emissive:0x5a3c00})
    mine=racket(0xc9301c);theirs=racket(0x2f6fc0);moving=[shuttle,ring,mine,theirs]
  }
  // Where the hand and the racket's head go through a stroke: [hand], [direction of the racket].
  const hand=[0,0,0],dir=[0,0,0],mix=(x,y,t)=>x+(y-x)*t
  function stroke(t,low,serve){
    const back=ease(t,0,.05),through=ease(t,.04,.15),home=ease(t,.24,.48),w=back*(1-home)
    if(serve){hand[0]=-.3;hand[1]=.98;hand[2]=.36;dir[0]=-.25;dir[1]=-.35;dir[2]=.9;return}
    const y=low?.8:1.95
    const x1=-.42,y1=mix(low?.9:1.72,y,through),z1=mix(-.12,.46,through)
    hand[0]=mix(-.31,x1,w);hand[1]=mix(1.13,y1,w);hand[2]=mix(.34,z1,w)
    dir[0]=mix(-.12,-.05,w);dir[1]=mix(.85,low?mix(-.7,.1,through):mix(.55,.45,through),w);dir[2]=mix(.45,mix(-.8,.9,through),w)
  }
  function hold(mesh,from){
    // `from` is the wrist in the map's metres; `b` the way the racket points.
    quat.setFromUnitVectors(up,b.normalize());mesh.position.copy(from).addScaledVector(b,.05);mesh.quaternion.copy(quat);mesh.updateMatrix();mesh.matrixWorld.copy(mesh.matrix);mesh.visible=true
  }
  const view={
    levels,better,text:'First to '+WIN+'. Stand on the gold ring and swing as the shuttle comes down. Lean left or right as you hit to place it.',
    keys:[['W A S D','move, and aim as you hit'],['J or click','high and long'],['K or right click','fast: drop, drive or smash'],['R','start again'],['Esc','leave']],
    touch:[['Stick','move, and aim as you hit'],['High','high and long'],['Fast','drop, drive or smash']],
    buttons:[['fast','Fast'],['high','High',true]],
    ready:()=>env.city.ready(),tell:x=>x.us+' : '+x.them,
    start({level,seed}){
      if(!set)build()
      if(!them){
        if(session.state().ride)env.leaveBehind()
        show(...set,...moving)
      }else dismiss(them)
      them=person(['F02','M02','F05'][level],level)
      sky=env.daylight(9,sky);r=newRally({level,seed});want={};wait=0;swing=9
      F.out(r.you.u,r.you.v,q);session.visit([q[0],q[1]],F.heading);world.recenter(F.heading)
      actor.near=(x,z,out)=>{for(const k of [0,1]){const h=hits[k];F.out((k?1:-1)*(W/2+.12),0,h);h[2]=.1;if(Math.abs(h[0]-x)<2)out.push(h)}}
      actor.hero=root=>{
        const l=env.hero(root),body=root.children[0];if(!l)return
        stroke(swing,r.low,r.state==='serve'&&!r.serve)
        l.right.reach(env.inBody(body,...hand),1,.5,-.3);root.updateMatrixWorld(true)
        a.setFromMatrixPosition(l.right.end.matrixWorld);b.set(...dir).transformDirection(body.matrixWorld)
        // Terrain is added by the shader; the bones of the player already stand on it.
        hold(mine,a)
      }
      return env.touch()?'High to serve.':'J or a click to serve.'
    },
    press(id){want[id]=true},
    key(k){if(k==='KeyJ'||k==='Space')want.high=true;if(k==='KeyK')want.fast=true},
    pointer(what,ev){if(what==='down'&&ev.pointerType!=='touch')want[ev.button===2?'fast':'high']=true},
    tick(dt,s,dir,bars,ended){
      F.in(s.pos[0],s.pos[1],own)
      // The stick says where to run and, in the moment of the stroke, where to hit.
      const h=F.heading,side=dir?dir[0]*Math.cos(h)+dir[1]*Math.sin(h):0,deep=dir?dir[0]*Math.sin(h)-dir[1]*Math.cos(h):0
      if(want.high||want.fast){swing=0;r.low=r.shuttle.h<1.25}
      if(!ended)step(r,dt,{u:own[0],v:own[1]},{high:want.high,fast:want.fast,side:Math.abs(side)>.35?Math.sign(side):0,deep:deep<-.6?-1:0});want={}
      swing+=dt
      for(const [what,x,y] of r.events.splice(0)){
        if(what==='high'||what==='drop'||what==='drive')ui.play('block',{gain:.7})
        if(what==='smash'){ui.play('kickHit',{gain:.7});ui.call('Smash!',Math.round(y*3.6)+' km/h',.7)}
        if(what==='clean'&&x>.93)ui.call('Clean!','',.45)
        if(what==='point'){ui.play(x?'missionFail':'checkpoint',{gain:.4});ui.call(x?'Their point':'Your point',{net:'into the net',in:'on the bricks',out:'out, and nobody argues'}[y],1.2)}
      }
      draw(dt,s,dir)
      if(!ended)ui.bar(['You',r.serve?'':'serve'],[r.score[0]+' : '+r.score[1],r.shots>3?r.shots+' shots':'first to '+WIN,r.score[0]>r.score[1]?'gold':''],[r.level.name.split(',')[0],r.serve?'serve':''])
      if(ended||!dir)return undefined
      dir[2]=Math.min(5.4,Math.max(dir[2]??4.2,4.4))
      return env.fence(dir,F,own,[-W/2-.7,W/2+.7,-L/2-.7,-.55])
    },
    over:()=>r.state==='over'&&(wait+=1/60)>1.1,
    result(){const x=result(r);return {...x,title:x.won?'The courtyard is yours':r.level.name.split(',')[0]+' wins',big:x.us+' : '+x.them,line:'Longest rally: '+x.rally+' shots. The pigeons counted too.'}},
    stop(again){
      if(again)return
      dismiss(them);them=null;hide(...moving);actor.near=actor.hero=null;world.fly(null);sky=env.daylight(null,sky);shownNow=true
    },
    idle(s,near){if(near&&!set)build();if(!set||near===shownNow)return;shownNow=near;near?show(...set):hide(...set)}
  }
  const reach=l=>{l.right.reach(a.set(hand[0],hand[1],hand[2]),1,.5,-.3)}
  function draw(dt,s){
    const p=r.them;F.out(p.u,p.v,q)
    if(them){
      stroke(p.swing,r.shuttle.h<1.2&&p.swing>.2,r.state==='serve'&&r.serve===1)
      // They face the net, running backwards as one does.
      act(them,q[0],0,q[1],F.heading+Math.PI,Math.hypot(p.du,p.dv),dt,reach)
      a.setFromMatrixPosition(them.arms.right.end.matrixWorld).applyMatrix4(them.root.matrixWorld)
      b.set(...dir).transformDirection(them.root.matrixWorld);hold(theirs,a)
    }
    const k=r.shuttle;F.out(k.u,k.v,q);shuttle.position.set(q[0],k.h,q[1])
    // Cork first.
    const x=Math.cos(F.heading)*k.du+Math.sin(F.heading)*k.dv,z=Math.sin(F.heading)*k.du-Math.cos(F.heading)*k.dv
    b.set(-x,-k.dh,-z);if(b.lengthSq()<.01)b.set(0,1,0)
    shuttle.quaternion.setFromUnitVectors(up,b.normalize());shuttle.scale.setScalar(1.7);shuttle.updateMatrix();shuttle.matrixWorld.copy(shuttle.matrix)
    const land=r.state==='play'&&r.by===1&&r.land;ring.visible=!!land
    if(land){F.out(land.contact[0],land.contact[1]-.25,q);const g=Math.max(.55,Math.min(1.7,.55+(land.contact[2]-r.since)*.8));ring.scale.set(g,1,g);put(ring,q[0],.045,q[1],0)}
    const me=r.you;eyeU+=(me.u*.45-eyeU)*(1-Math.exp(-dt*4))
    F.out(eyeU,-L/2-.95,q);e[0]=q[0];e[1]=3.7;e[2]=q[1];F.out(eyeU*.6,2.2,q);at[0]=q[0];at[1]=.75;at[2]=q[1]
    world.recenter(F.heading);world.fly(e,at,true)
  }
  return view
}
