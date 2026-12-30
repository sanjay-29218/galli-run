// The board at the paati: powder, a striker that clicks, and an opponent with all the time there is.
import {HALF,MAN,STRIKER,LINE,SIDE,WIN,levels,newBoard,step,put as place,legal,shoot,points,corners,result,better} from './carrom-rules.js'
import {frame} from './ground.js'

const TOP=.72
export function carrom(env){
  const {ui,session,world,actor,shape,put,show,hide,decal,person,dismiss,T,V,act,keys,held,index}=env
  const spot=env.spots.find(p=>p.id==='carrom'),F=frame(spot.at,spot.heading),q=[0,0],e=[0,0,0],at=[0,0,0]
  let b=null,set=null,discs=[],striker=null,aim=null,rival=null,watcher=null,angle=0,power=null,drag=null,sky=null,wait=0,shownNow=false,think=0
  const ray=V(),eye=V(),posts=[[-1.75,-1.5],[1.75,-1.5],[-1.75,1.5],[1.75,1.5]].map(([u,v])=>{const p=[0,0,.12];F.out(u,v,p);p[2]=.12;return p}),body=[0,0,.42]
  F.out(0,0,body);body[2]=.42
  function build(){
    // The paati: brick floor, four carved posts, a beam and a roof of jhingati tiles.
    const floor=decal(4,3.6,512,(c,w,h)=>{
      c.fillStyle='#7d4a37';c.fillRect(0,0,w,h)
      for(let y=0,k=0;y<h;y+=13,k++)for(let x=k%2?-14:0;x<w;x+=28){const t=Math.random();c.fillStyle=`rgb(${138+t*34|0},${76+t*22|0},${56+t*16|0})`;c.fillRect(x+1,y+1,26,11)}
    });put(floor,F.at[0],.025,F.at[1],F.heading+Math.PI)
    const s=shape(),wood=0x4b2c1b
    for(const u of [-1.75,1.75])for(const v of [-1.5,1.5])s.box(.17,2.15,.17,u,1.075,v,wood).box(.27,.12,.27,u,.06,v,0x8d8478).box(.5,.1,.12,u,2.12,v,0x5c3823).box(.24,.08,.24,u,1.62,v,0x6b4129)
    for(const v of [-1.5,1.5])s.box(4.1,.17,.17,0,2.24,v,wood)
    for(const u of [-1.75,1.75])s.box(.15,.15,3.5,u,2.35,0,wood)
    const slope=Math.atan2(.85,2.1),len=Math.hypot(.85,2.1)
    for(const k of [-1,1]){
      s.box(4.7,.07,len,0,2.78,k*1.05,0x5a3322,k*slope)
      for(let i=0;i<9;i++){const f=(i+.5)/9;s.box(4.74,.035,len/9+.05,0,3.225-f*.85+.035,k*f*2.1,i%2?0x8f4a31:0x7f3f2b,k*(slope-.05))}
    }
    s.box(4.8,.12,.2,0,3.27,0,0x6e3625)
    const house=s.mesh();put(house,F.at[0],0,F.at[1],F.heading+Math.PI)
    // The board on a drum of a stool, and a stool to sit on.
    const t=shape(),w=HALF/100
    t.box(w*2+.12,.035,w*2+.12,0,TOP-.04,0,0x3a2115)
    for(const k of [-1,1])t.box(w*2+.12,.055,.06,0,TOP+.005,k*(w+.03),0x4a2817).box(.06,.055,w*2,k*(w+.03),TOP+.005,0,0x4a2817)
    t.rod(.3,TOP-.06,0,(TOP-.06)/2,0,0x6b6f72,0,0,0,.3,18).rod(.305,.03,0,.22,0,0x53575a,0,0,0,.305,18).rod(.305,.03,0,.45,0,0x53575a,0,0,0,.305,18)
    t.box(.36,.05,.3,0,.42,-1.02,0x7a5230);for(const u of [-.14,.14])for(const v of [-.11,.11])t.box(.04,.42,.04,u,.2,-1.02+v,0x5b3b22)
    const table=t.mesh({roughness:.55});put(table,F.at[0],0,F.at[1],F.heading+Math.PI)
    const face=decal(w*2,w*2,1024,(c,s)=>{
      const k=s/(HALF*2),x=a=>(a+HALF)*k
      const g=c.createLinearGradient(0,0,s,s);g.addColorStop(0,'#dcb277');g.addColorStop(.5,'#e6c088');g.addColorStop(1,'#d6a96c');c.fillStyle=g;c.fillRect(0,0,s,s)
      c.globalAlpha=.1;c.strokeStyle='#7a4a1c';for(let i=0;i<90;i++){c.lineWidth=.5+Math.random()*2;const y=Math.random()*s;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(s*.3,y+9,s*.6,y-9,s,y+5);c.stroke()}
      c.globalAlpha=1;c.fillStyle='#140d09';for(const [a,b] of corners){c.beginPath();c.arc(x(a),x(b),2.35*k,0,7);c.fill()}
      c.strokeStyle='#2a1710';c.lineWidth=.24*k
      for(let r=0;r<4;r++){
        c.save();c.translate(s/2,s/2);c.rotate(r*Math.PI/2)
        c.strokeRect(-SIDE*k,(LINE-1.65)*k,SIDE*2*k,.01);c.strokeRect(-SIDE*k,(LINE+1.65)*k,SIDE*2*k,.01)
        for(const a of [-1,1]){c.beginPath();c.arc(a*SIDE*k,LINE*k,1.65*k,0,7);c.fillStyle='#b3281a';c.fill();c.stroke()}
        c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,20*k);c.lineTo(0,38*k);c.stroke();c.beginPath();c.arc(0,20*k,3*k,-.6,3.7);c.stroke()
        c.restore()
      }
      c.beginPath();c.arc(s/2,s/2,8.5*k,0,7);c.stroke();c.beginPath();c.arc(s/2,s/2,1.75*k,0,7);c.fillStyle='#b3281a';c.fill();c.stroke()
      c.fillStyle='#b3281a';for(let i=0;i<8;i++){const a=i*Math.PI/4;c.beginPath();c.moveTo(s/2+Math.sin(a)*8*k,s/2+Math.cos(a)*8*k);c.lineTo(s/2+Math.sin(a+.24)*4.4*k,s/2+Math.cos(a+.24)*4.4*k);c.lineTo(s/2+Math.sin(a-.24)*4.4*k,s/2+Math.cos(a-.24)*4.4*k);c.fill()}
    },{roughness:.35});put(face,F.at[0],TOP,F.at[1],F.heading+Math.PI)
    set=[floor,house,table,face]
  }
  function disc(r,colour,rim){
    const s=shape(),h=.0085,R=r/100;s.rod(R,h,0,h/2,0,colour,0,0,0,R*.97,26).rod(R*.72,.0012,0,h+.0004,0,rim,0,0,0,R*.72,24).rod(R*.56,.0014,0,h+.0007,0,colour,0,0,0,R*.56,24)
    return s.mesh({roughness:.38})
  }
  const lay=(m,p,lift=0)=>{F.out(p.x/100,-p.y/100,q);put(m,q[0],TOP+.0015+lift,q[1],0)}
  // From the screen to the board.
  function touch(ev){
    const c=env.city.camera,box=env.overlay.getBoundingClientRect()
    ray.set((ev.clientX-box.left)/box.width*2-1,1-(ev.clientY-box.top)/box.height*2,.5).unproject(c);eye.copy(c.position);ray.sub(eye)
    const t=(env.rise(F.at[0],F.at[1])+TOP-eye.y)/ray.y;if(!(t>0))return null
    F.in(eye.x+ray.x*t,eye.z+ray.z*t,q);return [q[0]*100,-q[1]*100]
  }
  const mine=()=>b&&b.state==='aim'&&!b.turn
  function fire(p){if(!mine()||b.striker.out||!legal(b,b.striker.x))return;b.x=b.striker.x;shoot(b,angle,p);power=null;drag=null}
  function toward(x,y){const d=Math.atan2(x-b.striker.x,b.striker.y-y);angle=Math.max(-1.5,Math.min(1.5,d))}
  return {
    still:true,levels,better,uses:['KeyA','KeyD','ArrowLeft','ArrowRight','KeyW','KeyS'],
    text:'You are white, first to '+WIN+'. A man counts one, the red queen three if you pocket one of your own with her or right after. Pocket one and shoot again.',
    keys:[['Drag the striker back','aim and let go'],['A D','move the striker'],['Q E','aim'],['Space','hold and let go to shoot'],['Esc','leave']],
    touch:[['Drag the striker back','aim and let go'],['Drag along the line','move the striker']],
    buttons:[],
    ready:()=>env.city.ready(),tell:x=>x.us+' : '+x.them,
    start({level,seed}){
      if(!set)build()
      if(session.state().ride)env.leaveBehind()
      if(!striker){
        striker=disc(STRIKER,0xf2ead8,0x2f7fd0)
        aim=shape().box(.004,.002,1,0,0,.5,0xc9301c).mesh({transparent:true,opacity:.75,emissive:0x6a1408})
        const probe=newBoard({level:0,seed:1});discs=probe.men.map(m=>disc(MAN,{white:0xead9ae,black:0x2b211c,red:0xc02a1d}[m.kind],{white:0xb98f4c,black:0x6b5a4c,red:0xf2c14a}[m.kind]))
      }
      sky=env.daylight(10.5,sky);b=newBoard({level,seed});place(b,0,0);angle=0;power=drag=null;wait=0
      show(...set,striker,aim,...discs)
      dismiss(rival);rival=person(['M15','M17','F05'][level],level);if(rival)rival.w.job={type:'listen',seat:.44,stool:true}
      watcher??=person('M08',2)
      F.out(0,-1.02,q);session.visit([q[0],q[1]],F.heading);world.recenter(F.heading)
      actor.near=null
      return env.touch()?'Pull the striker back and let go.':'Pull the striker back with the mouse and let go. Or A D, Q E and Space.'
    },
    key(c){if(c==='Space'&&mine())power=0},
    up(c){if(c==='Space'&&power!=null){const p=power;power=null;fire(Math.max(.06,p))}},
    pointer(what,ev){
      if(what==='wheel')return
      if(what==='up'||what==='cancel'){
        if(drag?.pull&&what==='up'&&power>.05)fire(power);power=null;drag=null;return
      }
      if(!mine())return
      const p=touch(ev);if(!p)return
      const s=b.striker,far=Math.hypot(p[0]-s.x,p[1]-s.y)
      // A finger is wider than a striker.
      if(what==='down')drag={pull:far<(ev.pointerType==='touch'?6.5:4),slide:far>=4&&Math.abs(p[1]-LINE)<5}
      if(!drag)return
      if(drag.pull){
        if(far>3){toward(2*s.x-p[0],2*s.y-p[1]);power=Math.min(1,((far-3)/17)**1.25)}else power=0
        // The line runs near the edge of the board: a pull to the side moves the striker instead.
        if(Math.abs(p[1]-s.y)<2.2&&Math.abs(p[0]-s.x)>3&&!drag.far){drag={pull:false,slide:true};power=null}
        if(far>8)drag.far=true
      }else if(drag.slide)place(b,p[0],0)
      else toward(p[0],p[1])
    },
    tick(dt,state,dir,bars,ended){
      if(mine()&&!ended){
        const on=(...l)=>l.some(k=>keys.has(k)),move=(on('KeyD','ArrowRight')?1:0)-(on('KeyA','ArrowLeft')?1:0),tip=(on('KeyE')?1:0)-(on('KeyQ')?1:0)
        if(move){const x=Math.max(-SIDE,Math.min(SIDE,b.striker.x+move*dt*22));if(legal(b,x))b.striker.x=x;else place(b,x+move*2,0)}
        angle=Math.max(-1.5,Math.min(1.5,angle+tip*dt*.7))
        if(keys.has('Space')&&power!=null)power=Math.min(1,power+dt*.75)
      }
      if(!ended)step(b,Math.min(dt,.05))
      let knocks=0
      for(const [what,x,y] of b.events.splice(0)){
        if((what==='knock'||what==='edge')&&x>12&&knocks++<2)ui.play('tap',{gain:Math.min(.6,x/220)})
        if(what==='shot')ui.play('block',{gain:.5+.5*y})
        if(what==='pocket'){ui.play(x.kind==='striker'?'bump':'checkpoint',{gain:.4});if(x.kind==='red')ui.call('The queen!','Now cover her',1.1)}
        if(what==='foul')ui.call('Foul','the striker went in',1.1)
        if(what==='queen')ui.call(x?'She is theirs':'She is yours','three points',1.2)
        if(what==='turn'&&!x){angle=0;ui.tip(y?'Again, you are on a roll.':'Your turn.',2.4)}
      }
      draw(dt)
      ui.power(power)
      if(!ended)ui.bar(['You','white'+(b.turn?'':' · your turn'),b.turn?'':'gold'],[points(b,0)+' : '+points(b,1),'first to '+WIN],[b.level.name.split(' ').at(-1),'black',b.turn?'gold':''])
      return undefined
    },
    over:()=>b.state==='over'&&(wait+=1/60)>.9,
    result(){const x=result(b);return {...x,title:x.won?'The board is yours':b.level.name+' wins',big:x.us+' : '+x.them,line:x.won?'Loser buys the tea.':'You buy the tea.'}},
    stop(again){
      if(again)return
      dismiss(rival);dismiss(watcher);rival=watcher=null;hide(striker,aim,...discs);actor.near=posted;world.fly(null);sky=env.daylight(null,sky);shownNow=true;ui.power(null)
      session.visit(spot.stop,spot.heading);world.recenter(spot.heading+Math.PI)
    },
    idle(s,near){
      if(near&&!set)build();if(!set||near===shownNow)return
      shownNow=near;if(near){show(...set);actor.near=posted}else{hide(...set);if(actor.near===posted)actor.near=null}
    }
  }
  // Posts and table are as solid as they look.
  function posted(x,z,out){if(Math.abs(x-F.at[0])>5||Math.abs(z-F.at[1])>5)return;for(const p of posts)out.push(p);out.push(body)}
  function draw(dt){
    b.men.forEach((m,i)=>{discs[i].visible=!m.in;if(!m.in)lay(discs[i],m)})
    striker.visible=!b.striker.in&&!b.striker.out;if(striker.visible)lay(striker,b.striker,.0015)
    aim.visible=mine()&&striker.visible
    if(aim.visible){
      // As far as the first thing in the way.
      const s=b.striker,dx=Math.sin(angle),dy=-Math.cos(angle);let d=70
      for(const m of b.men){if(m.in)continue;const a=m.x-s.x,c=m.y-s.y,along=a*dx+c*dy,off=Math.abs(a*dy-c*dx);if(along>0&&off<MAN+STRIKER)d=Math.min(d,along-Math.sqrt((MAN+STRIKER)**2-off*off))}
      const wall=Math.min(dx?(Math.sign(dx)*(HALF-STRIKER)-s.x)/dx:1e9,dy?(Math.sign(dy)*(HALF-STRIKER)-s.y)/dy:1e9);d=Math.max(2,Math.min(d,wall))
      aim.scale.set(1+(power??0)*1.5,1,d/100);F.out(s.x/100,-s.y/100,q);put(aim,q[0],TOP+.006,q[1],F.heading+angle)
    }
    think+=dt
    if(rival){F.out(0,1.02,q);act(rival,q[0],0,q[1],F.heading+Math.PI,0,dt,b.turn&&b.state==='aim'?l=>l.right.reach(eye.set(b.striker.x/100,TOP+.05,.72),.9):null,'listen')}
    if(watcher){F.out(-1.25,.35,q);act(watcher,q[0],0,q[1],F.heading+Math.PI/2,0,dt,null,null)}
    // Over your own hands; higher where the screen is narrow.
    const tall=innerWidth/innerHeight<.9
    F.out(0,tall?-.62:-.7,q);e[0]=q[0];e[1]=TOP+(tall?1.3:.82);e[2]=q[1];F.out(0,tall?.02:.03,q);at[0]=q[0];at[1]=TOP-.02;at[2]=q[1]
    world.recenter(F.heading);world.fly(e,at,true)
  }
}
