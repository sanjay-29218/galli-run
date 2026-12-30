// The scenes: black bars, a camera that cuts to whoever speaks, and people borrowed from the
// crowd (src/people.js, `role`). Also those who walk along, run away or drive ahead in a goal.
import {sample} from '../emotes.js'
import {people} from './chapters.js'
import {places} from './spots.js'
const $=id=>document.getElementById(id)
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),bearing=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const css=`
#story{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;color:var(--chuna);overflow:hidden;cursor:pointer;outline:none}
#story::backdrop{background:none}
#story:before,#story:after{content:"";position:absolute;left:0;right:0;height:clamp(46px,12vh,120px);background:#0b0806;animation:bar .5s cubic-bezier(.2,.8,.2,1)}
#story:before{top:0}#story:after{bottom:0}@keyframes bar{from{height:0}}
#story>*{z-index:1}
#story header{position:absolute;left:0;right:0;top:clamp(10px,3.6vh,38px);text-align:center;font:400 clamp(16px,2.6vh,24px)/1.2 var(--sign);color:var(--haldi)}
#story header span{color:var(--soft);margin-left:10px}
#story .say{position:absolute;left:50%;translate:-50% 0;bottom:calc(clamp(46px,12vh,120px) + 14px);width:min(680px,calc(100vw - 32px));box-sizing:border-box;text-align:center;padding:14px 22px 16px;border-radius:4px;background:#17110ed9}
#story .say b{display:block;font:400 22px/1.3 var(--sign);color:var(--haldi)}
#story .say p{margin:0;font-size:clamp(17px,2.4vh,21px);font-weight:600;line-height:1.42;text-wrap:balance}
#story .pick{display:grid;gap:9px;margin-top:14px}
#story .pick button{min-height:50px;padding:9px 16px;border:2px solid var(--brass);border-radius:4px;background:var(--plate-2);color:var(--chuna);font:600 17px/1.3 DM,sans-serif;text-align:left}
#story .pick button:hover,#story .pick button:focus-visible{border-color:var(--haldi);background:var(--sindoor);outline:none}
#story footer{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:clamp(4px,3.4vh,36px);display:flex;gap:18px;align-items:center;font:600 14px/1 DM,sans-serif;color:var(--soft)}
#story footer button{min-height:44px;padding:0 12px;color:inherit;background:none;border:0;font:inherit}
#stage.scene>:not(canvas){visibility:hidden!important}
@media(prefers-reduced-motion:reduce){#story:before,#story:after{animation:none}}`

export function stage({world,session,index,gesture,audio,release}){
  const dialog=document.createElement('dialog'),style=document.createElement('style')
  dialog.id='story';dialog.setAttribute('aria-label','Scene');style.textContent=css
  dialog.innerHTML='<header></header><div class="say" role="status"><b></b><p></p><div class="pick"></div></div><footer><span></span><button>Skip</button></footer>'
  document.head.append(style);document.body.append(dialog)
  const [head,plate,foot]=dialog.children,[name,words,picks]=plate.children
  const cars=[],both=[],roles=new Map(),leaving=[]
  let play=null,clock=0,lead=null,mouse=false
  // ---- people
  const spare=w=>!w.inTalk&&!w.job?.fixed&&!w.role&&!w.fight&&!w.dead&&!w.entry&&!w.child&&w.kind!=='M05'&&w.kind!=='M14'
  function cast(who,at,yaw){
    const crowd=world?.crowd?.all?.()??[],want=people[who]?.kind
    let w=roles.get(who)
    if(!w){
      const old=leaving.findIndex(r=>r.who===who)
      if(old>=0)w=leaving.splice(old,1)[0].w
      w??=crowd.find(w=>w.kind===want&&spare(w))??crowd.find(w=>w.kind[0]===want?.[0]&&spare(w))
      if(!w)return null
      roles.set(who,w)
      Object.assign(w,{sleep:false,job:null,reaction:null,shove:null,social:null,still:true,waiting:false,cross:null,companion:null,hop:0,twist:0,jump:0})
      w.role={who,move:null,clip:'idle',born:clock}
      world.crowd.play(w,'idle')
    }
    w.live=true;w.at=[at[0],at[1]];w.pos=w.at;w.yaw=yaw
    return w
  }
  function clip(w,key,rate=1){
    const r=w.role
    if(r.clip!==key){r.clip=key;w.player.crossFade(key,.22,rate)}else if(key!=='idle')w.player.stride?.(key,rate)
  }
  function free(w){w.role=null;w.live=w.root.visible=false;w.still=false;w.newPose=true}
  // They stay where they stood until the player has gone some way.
  function dismiss(all=false){
    for(const [who,w] of roles){if(all)free(w);else{w.role.move=null;clip(w,'idle');leaving.push({who,w,t:0})}}
    roles.clear()
  }
  function tidy(dt,pos){
    for(let i=leaving.length-1;i>=0;i--){
      const l=leaving[i];l.t+=dt
      if(l.w.role&&(far(l.w.at,pos)>22||l.t>50&&far(l.w.at,pos)>9)){free(l.w);leaving.splice(i,1)}
      else if(!l.w.role)leaving.splice(i,1)
    }
  }
  const clear=(a,b)=>{const n=Math.ceil(far(a,b)/.4);for(let i=0;i<=n;i++)if(index.inside(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,.12))return false;return true}
  // From beside the shoulder of the one who listens to the face of the one who speaks.
  function shot(to,from,kind){
    const h=bearing(from,to),out=[]
    for(const [side,back,up] of kind==='wide'?[[2.6,2.2,1.9],[-2.6,2.2,1.9],[1.7,2.4,1.8],[-1.7,2.4,1.8],[.9,2.2,2]]:[[.62,.85,1.68],[-.62,.85,1.68],[1.15,.3,1.62],[-1.15,.3,1.62],[.5,.1,1.7]]){
      const x=from[0]+Math.cos(h)*side-Math.sin(h)*back,z=from[1]+Math.sin(h)*side+Math.cos(h)*back
      out.push([x,z,up])
      if(!index.inside(x,z,.22)&&clear([x,z],to))return aim([x,z,up],to,kind)
    }
    return aim([from[0]+Math.sin(h)*.2,from[1]-Math.cos(h)*.2,2.05],to,kind)
  }
  const aim=([x,z,up],to,kind)=>({eye:[x,index.level(x,z)+up,z],at:[to[0],index.level(...to)+(kind==='wide'?1.15:1.47),to[1]],t:0})
  let view=null
  function look(v){view=v;world?.inspect?.(v.eye,v.at)}
  // ---- the running of a scene
  function show(beat,picksMade,title,done){
    const text=v=>typeof v==='function'?v(picksMade):v
    const lines=(beat.lines??[]).filter(l=>text(l[0])&&text(l[1])).map(l=>[text(l[0]),text(l[1]),l[2]])
    const names=[...(beat.cast??[]),...(beat.extra?text(beat.extra):[])],s=session.state()
    release();session.stop()
    if(s.ride)s.ride.v=0
    const set=places(session,index,s.pos,names.length,s.heading,s.ride?.type==='car'?2.75:s.ride?1.95:1.65)
    dismiss(true)
    for(const l of leaving)free(l.w)
    leaving.length=0
    // Nobody else stands in the picture.
    for(const w of world?.crowd?.all?.()??[])if(w.live&&w.at&&spare(w)&&!w.job&&far(w.at,s.pos)<4.5){w.live=w.root.visible=false}
    names.forEach((n,i)=>{const at=set.spots[i];if(at)cast(n,at,bearing(at,s.pos))})
    if(!s.ride)session.nudge(0,0,set.heading)
    play={beat,lines,done,at:s.pos.slice(),title,i:-1,pick:beat.pick,picksMade}
    $('stage').classList.add('scene');api.scene=true
    head.textContent=title;const ne=document.createElement('span');ne.textContent=beat.scene??'';head.append(ne)
    if(!dialog.open)dialog.showModal()
    // A choice needs the cursor. The mouse goes back to looking around when the scene is over.
    if(document.pointerLockElement){mouse=true;document.exitPointerLock()}
    foot.lastChild.hidden=lines.length<2;foot.firstChild.textContent=matchMedia('(pointer:coarse)').matches?'Tap to go on':'Space · go on'
    next()
  }
  function next(){
    if(!play||play.asking)return
    if(++play.i>=play.lines.length){play.pick?ask():end();return}
    const [who,line,move]=play.lines[play.i],me=who==='You',w=roles.get(who)
    name.textContent=me?'You':people[who]?.name??who;words.textContent=line;picks.textContent=''
    audio?.play?.('tap',{gain:.16})
    for(const [n,o] of roles){
      const speaks=n===who
      o.role.move=speaks&&move?{name:move,t:0,from:clock}:null
      clip(o,speaks&&!move?'talk':'idle')
      // Everybody looks at whoever speaks; the speaker at the player.
      o.role.face=speaks||me||!w?bearing(o.at,play.at):bearing(o.at,w.at)
    }
    if(me&&move&&!session.state().ride)gesture?.(move)
    const other=w?.at??[...roles.values()][0]?.at
    if(!other){look(shot(play.at,[play.at[0]-Math.sin(session.state().heading)*2.4,play.at[1]+Math.cos(session.state().heading)*2.4],'wide'));return}
    look(play.i===0?shot([(play.at[0]+other[0])/2,(play.at[1]+other[1])/2],play.at,'wide'):me?shot(play.at,other):shot(other,play.at))
  }
  function ask(){
    const {ask:question,options}=play.pick
    play.asking=true;name.textContent='';words.textContent=question;picks.textContent=''
    foot.firstChild.textContent='';foot.lastChild.hidden=true
    for(const [value,label,reply] of options){
      const b=document.createElement('button');b.textContent=label
      b.onclick=e=>{
        e.stopPropagation()
        if(!play?.asking)return
        play.answer=value;play.pick=null;play.asking=false
        foot.firstChild.textContent=matchMedia('(pointer:coarse)').matches?'Tap to go on':'Space · go on'
        const who=[...play.lines].reverse().find(l=>l[0]!=='You')?.[0]
        if(reply&&who){play.lines=[[who,reply]];play.i=-1;next()}else end()
      }
      picks.append(b)
    }
    picks.firstChild.focus({preventScroll:true})
  }
  function end(){
    const {done,answer}=play
    close();done(answer)
  }
  function close(){
    play=null;view=null;api.scene=false
    if(dialog.open)dialog.close()
    $('stage').classList.remove('scene')
    world?.inspect?.(null);world?.recenter?.(session.state().heading)
    dismiss()
    const overlay=$('overlay');overlay?.focus({preventScroll:true})
    if(mouse){mouse=false;try{overlay.requestPointerLock()?.catch?.(()=>{})}catch{}}
  }
  // Skipping goes to the choice, never past it.
  function skip(){if(!play||play.asking)return;play.i=play.lines.length-1;next()}
  dialog.onclick=e=>{if(!e.target.closest('button'))next()}
  foot.lastChild.onclick=skip
  dialog.oncancel=e=>{e.preventDefault();skip()}
  // Some browsers close a dialog at the second Escape whatever the page says.
  dialog.onclose=()=>{if(play){dialog.showModal();if(play.asking)picks.firstChild?.focus()}}
  window.addEventListener('keydown',e=>{
    if(!play||e.key==='Tab')return
    e.stopImmediatePropagation()
    if(e.key==='Escape')return
    if(play.asking){
      const list=[...picks.children],step={ArrowDown:1,ArrowUp:-1,KeyS:1,KeyW:-1}[e.code],n=+e.key
      if(step){e.preventDefault();list[(list.indexOf(document.activeElement)+step+list.length)%list.length].focus()}
      else if(list[n-1]&&!e.repeat)list[n-1].click()
      return
    }
    if(!e.repeat&&['Space','Enter','KeyE','KeyF'].includes(e.code)){e.preventDefault();next()}
  },true)
  // ---- somebody ahead, beside or running away
  const look0={scooter:{colour:0x17181e,shirt:0xd9a514,helmet:0x181b21,load:3},van:{colour:0xf6f6f6}}
  function leader(kind,p,speed,dt){
    if(!p){lead=null;cars.length=0;return}
    if(!lead||lead.kind!==kind){
      lead=world?.vehicle?.(kind,p[0],p[1],p[2])
      if(!lead)return
      Object.assign(lead,look0[kind],{id:-7});cars[0]=lead
    }
    const turn=wrap(p[2]-lead.heading),h=lead.heading+turn*(1-Math.exp(-dt*5)),lane=index.nearest(p[0],p[1])?.lane
    // On the left, where there is a left.
    const side=lane&&lane.w>5.4?lane.w*.22:0,k=1-Math.exp(-dt*3)
    lead.side=(lead.side??side)+(side-(lead.side??side))*k
    lead.x=p[0]+Math.sin(h-Math.PI/2)*lead.side;lead.z=p[1]-Math.cos(h-Math.PI/2)*lead.side
    lead.heading=h;lead.turn=Math.PI-h;lead.fx=Math.sin(h);lead.fz=-Math.cos(h)
    lead.y=index.level(lead.x,lead.z);lead.speed=speed;lead.spin+=speed*dt/(lead.k?.wheel??.3);lead.steer=Math.max(-.5,Math.min(.5,turn*2))
  }
  function runner(who,p,speed){
    const w=cast(who,p,p[2]);if(!w)return
    w.role.face=null
    clip(w,speed>2.6?'run':speed>.4?'walk':'idle',speed>2.6?speed/3.9:Math.max(.6,speed/w.natural))
  }
  function beside(who,s,dt){
    const h=s.heading,to=[s.pos[0]+Math.cos(h)*.95-Math.sin(h)*.25,s.pos[1]+Math.sin(h)*.95+Math.cos(h)*.25]
    let w=roles.get(who)
    if(!w||far(w.at,s.pos)>14){const at=index.push(...to,.35)??s.pos;w=cast(who,at,h);if(!w)return}
    const d=far(w.at,to),v=Math.min(d*2.4,Math.max(s.speed*1.25,1.5)),step=Math.min(d,v*dt)
    if(d>.3){
      const q=index.push(w.at[0]+(to[0]-w.at[0])*step/d,w.at[1]+(to[1]-w.at[1])*step/d,.3)
      if(q){w.at[0]=q[0];w.at[1]=q[1]}
      w.role.face=bearing(w.at,to);clip(w,v>2.6?'run':'walk',v>2.6?v/3.9:Math.max(.5,v/w.natural))
    }else{w.role.face=h;clip(w,'idle')}
  }
  function update(dt){
    clock+=dt
    for(const {w} of leaving)turn(w,dt)
    for(const w of roles.values())turn(w,dt)
    tidy(dt,session.state().pos)
    if(view&&world){
      // A slow push in, so that the picture lives.
      view.t+=dt;const k=Math.min(.09,view.t*.011)
      world.fly(view.eye.map((v,i)=>v+(view.at[i]-v)*k),view.at)
    }
  }
  function turn(w,dt){
    const r=w.role;if(!r)return
    if(r.face!=null)w.yaw+=wrap(r.face-w.yaw)*(1-Math.exp(-dt*6))
    if(r.move){r.gesture=sample(r.move.name,clock-r.move.from);if(!r.gesture)r.move=null}else r.gesture=null
  }
  const api={get lead(){return lead},show,update,close,leader,runner,beside,dismiss,cars,scene:false,
    // The one ahead together with the friends' vehicles, in one list that is used again.
    with(others){both.length=1;both[0]=lead;if(others)for(const c of others)both.push(c);return both},
    get playing(){return !!play},
    // For walking and driving: the one ahead is solid like any other vehicle.
    near(x,z,hits){
      if(!lead)return
      const l=lead.l-.35
      for(const u of lead.bike?[-.5,.4]:[-l,-l*.3,l*.4,l])if(Math.abs(lead.x+lead.fx*u-x)<3&&Math.abs(lead.z+lead.fz*u-z)<3)hits.push([lead.x+lead.fx*u,lead.z+lead.fz*u,lead.bike?.38:lead.w])
    }}
  if(world)world.troupe=api
  return api
}
