import {Group,Vector3,MathUtils} from 'three'
import {local,sample,fade} from '../emotes.js'
import {hero,heroes} from '../people.js'
import {limbs} from '../life-pose.js'
import {fighter,strikes} from '../fight.js'
import {spec,typeOf} from '../vehicles.js'
import {sprung} from '../crash.js'
import {ACTIONS,LOOKS,/*city*/BOATS,/*end*/waterAction} from './wire.js'

const smooth=MathUtils.smoothstep
export function movement(s,fight,waving){
/*city*/  const trip=s.excursion
  // Boats use the otherwise unused pitch channel for signed effort.
  if(trip?.phase==='rowing')return {x:s.pos[0],z:s.pos[1],y:s.y,heading:s.heading,
    speed:trip.v,ride:trip.kind,action:'idle',pitch:trip.pull,roll:trip.roll}
/*end*/  const r=sprung(s.ride),bike=r?.type==='bike',a=fight?.action
  const action=r?'idle':s.water?s.water.action:a==='left'?'punch':a&&ACTIONS.includes(a)?a:
    fight?.guard?'block':s.airborne?'jump':waving?'wave':local&&!local.fade?local.name:s.speed>2?'run':s.speed>.1?'walk':'idle'
  return {x:s.pos[0],z:s.pos[1],y:s.y,heading:s.heading,speed:r?.v??s.speed,action,ride:r?.kind??null,
    pitch:bike?r.lift+r.slope:r?.pitch??0,roll:bike?r.lean:r?.roll??0}
}

// The same arm solver as the prayer wheels. The hero restores the captured
// pose before every frame, so the wave never accumulates on the skeleton.
const arms=new WeakMap(),hand=new Vector3()
function wave(root,t){
  if(t<0||t>1.6)return
  let arm=arms.get(root)
  if(!arm){
    arm=limbs(n=>root.getObjectByName('Bip01_'+n),root).right
    arms.set(root,arm)
  }
  const w=smooth(t,0,.24)*(1-smooth(t,1.29,1.6)),swing=Math.sin(t*14)
  arm.reach(root.localToWorld(hand.set(-.4+.1*swing,1.71,.16)),w,.73,-.25)
  arm.aim(root.localToWorld(hand.set(-.4+.21*swing,1.89,.18)),w)
}

const durations={dodge:.43,hit:.31,stagger:.51,tumble:2.15,down:2.15}
function poseFight(f,action,t,speed){
  const move=action==='punch'?'left':action==='fall'?'dodge':action==='block'?null:action
  const timing=strikes[move]
  if(move&&!timing&&!durations[move])return null
  f.weight=1;f.action=move;f.guard=!move;f.step=Math.min(1,speed*.4)
  f.end=timing?.end??durations[move]??1;f.contact=timing?.contact
  f.clock=t;f.phase=t*6;f.t=Math.min(t,f.end)
  return f
}

function badge(name){
  const tag=document.createElement('div'),bubble=document.createElement('div')
  tag.className='friendTag';tag.dir='auto';tag.textContent=name
  bubble.className='scold friendChat'
  bubble.innerHTML='<span lang="ne"></span><small></small>'
  tag.hidden=bubble.hidden=true
  document.getElementById('stage').append(tag,bubble)
  return {tag,bubble}
}
function caption(f,env,d,h,now,dt,rows){
  const {tag,bubble}=f
  const pt=d<32&&env.project(f.at,h,true)
  const visible=pt&&pt[0]>0&&pt[0]<innerWidth&&pt[1]>0&&pt[1]<innerHeight
  f.fade+=((visible?1-smooth(d,22,32):0)-f.fade)*Math.min(1,dt*12)
  tag.hidden=f.fade<.025;bubble.hidden=tag.hidden||!(now<f.until)
  if(tag.hidden)return
  const opacity=f.fade.toFixed(2)
  tag.style.opacity=opacity
  if(!visible){bubble.style.opacity=opacity;return}
  const half=f.half??=15+[...f.name].length*4.5
  const x=Math.round(MathUtils.clamp(pt[0],half,innerWidth-half))
  let y=Math.round(pt[1])
  for(const r of rows){
    if(Math.abs(r.x-x)<half+r.half&&Math.abs(y-r.y)<30)y=r.y-30
  }
  rows.push({x,y,half})
  tag.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)'
  if(!bubble.hidden){
    const bx=Math.max(84,Math.min(innerWidth-84,x))
    bubble.style.opacity=opacity
    bubble.style.transform='translate('+bx+'px,'+(y-36)+'px) translate(-50%,-100%)'
    bubble.style.setProperty('--tip','calc(50% + '+(x-bx)+'px)')
  }
}

// Labels stay separate even when a whole room starts on the same dot.
function pins(list,c,project,w,h,targets){
  const mini=!targets,rows=[],line=mini?14:23
  const crowded=mini&&list.size>3&&h<130
  c.save();c.font='800 '+(mini?10:14)+'px DM,sans-serif';c.textAlign='center';c.textBaseline='middle'
  for(const f of list.values()){
    if(!f.state)continue
    let [x,y]=project(f.at)
    if(mini){
      const k=Math.max(1,Math.hypot((x-w/2)/(w/2-7),(y-h/2)/(h/2-7)))
      x=w/2+(x-w/2)/k;y=h/2+(y-h/2)/k
    }else if(x<0||x>w||y<0||y>h)continue
    const half=Math.min(crowded?w/4-1:w/2-3,c.measureText(f.name).width/2+6)
    const u=crowded?w*(rows.length%2?.75:.25):Math.max(half+2,Math.min(w-half-2,x))
    let v=y-line
    for(let i=0;i<=rows.length*2+2;i++){
      const candidate=y+((i%2?1:-1)*(1+(i>>1)))*line
      if(candidate>line/2&&candidate<h-line/2&&!rows.some(([a,b,r])=>Math.abs(a-u)<r+half&&Math.abs(b-candidate)<line)){
        v=candidate;break
      }
    }
    if(crowded)v=h/2+[-17,17,32,-32][rows.length>>1]
    rows.push([u,v,half,f.name])
    c.strokeStyle='#103b38';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    c.beginPath();c.arc(x,y,mini?3.6:6,0,Math.PI*2);c.fillStyle='#49ebbc';c.fill();c.stroke()
    targets?.unshift([x,y,9,9,f],[u,v,half+2,11,f])
  }
  for(const [u,v,half,name] of rows){
    c.fillStyle='#103b38';c.beginPath();c.roundRect(u-half,v-line/2+1,half*2,line-2,4);c.fill()
    c.fillStyle='#fff9e9';c.fillText(name,u,v+.5,half*2-6)
  }
  c.restore()
}

export function players(net,world,map){
  const list=new Map(),cars=[],lights=[]
  let env,localWave=-Infinity,localAction,last=0,queue=Promise.resolve()
  const me=badge('')
  const later=()=>new Promise(r=>requestAnimationFrame(r))
  // Keep construction, texture upload and linking off the visible join frame.
  function prepare(f,key){
    if(f.pending===key)return
    f.pending=key
    queue=queue.then(async()=>{
      const current=()=>list.get(f.id)===f&&f.pending===key
      if(!current())return
      const human=key==='person',choice=heroes.find(h=>h.id===f.look)??heroes[0]
      if(human)await world.ensureHero(choice.id)
      await later()
      if(!current())return
      const root=human?new Group():null
      const actor=human?{root,pose:hero(root,env.models,env.lit,choice.animation,choice.id,true)}:env.plane(key)
      if(!actor){f.pending=null;return}
      if(human&&f.player.style!=null)actor.pose.kit.customise(f.player.style)
      actor.root.name='friend-'+key
      await later()
      await env.warm(actor.root)
      if(!current()){release(actor,human);return}
      actor.root.visible=false
      env.people.add(actor.root);f.models[key]=actor;f.pending=null
      // A model that did not come is asked for again after a while, not in the very next picture.
    }).catch(e=>{console.error(e);setTimeout(()=>{if(f.pending===key)f.pending=null},4000)})
  }
  function release(actor,human){
    if(human)actor.pose.kit.undress()
    actor.root.removeFromParent()
    // Hero geometry and maps are templates shared with the player.
    const resources=new Set()
    actor.root.traverse(o=>{
      if(!o.isMesh)return
      if(human){resources.add(o.material);if(o.userData.personal)resources.add(o.geometry);if(o.skeleton)resources.add(o.skeleton)}
      else{
        resources.add(o.geometry)
        // Aircraft paint and windows are shared. Rotor and decal maps are per model.
        if(o.material.map?.isTexture){resources.add(o.material);resources.add(o.material.map)}
      }
    })
    for(const r of resources)r.dispose()
  }
  function remove(f){
/*city*/    f.boat?.dispose()
/*end*/    list.delete(f.id);f.tag.remove();f.bubble.remove()
    for(const [key,actor] of Object.entries(f.models))release(actor,key==='person')
  }
  function sync(now){
    for(const f of list.values())if(net.players.get(f.id)!==f.player)remove(f)
    for(const p of net.players.values()){
      let f=list.get(p.id)
      if(!f){
        f={...badge(p.name),id:p.id,player:p,name:p.name,look:LOOKS[p.look]??p.look,friend:true,
          ne:'साथी',fact:'Travel to the nearest street or mark a route.',at:[0,0],models:{},fight:fighter(),fade:0,spin:0}
        list.set(p.id,f)
      }
      const look=LOOKS[p.look]??p.look
      if(look!==f.look){
        // Invalidate pending warm-ups as well as the visible model. The
        // movement queue lives on the player and survives a change of rig.
        remove(f)
        continue
      }
      const s=p.at(now)
      if(f.state?.action!==s?.action)f.since=now
      f.state=s
      if(s){f.at[0]=s.x;f.at[1]=s.z}
    }
  }
  function draw(focus){
    const now=performance.now(),dt=MathUtils.clamp((now-last)/1000,.001,.15)
    last=now;cars.length=lights.length=0
    const eye=env.camera.position,rows=[]
    for(const f of list.values()){
      const s=f.state
      if(f.shown)f.shown.visible=false
/*city*/      f.boat?.hide()
/*end*/      if(!s){f.tag.hidden=f.bubble.hidden=true;continue}
      const {x,z,y,heading,ride:sent,action,pitch,roll}=s,type=typeOf(sent)
      const kind=type==='bike'&&!env.models[sent]?(spec(sent).family??(sent==='rickshaw'?'cycle':sent)):sent
      const d=Math.hypot(x-eye.x,z-eye.z),speed=s.stale?0:s.speed
      if(d>(type==='air'?640:type==='car'?216:105)){
        f.tag.hidden=f.bubble.hidden=true;continue
      }
      const t=(now-f.since)/1000,k=spec(kind)
      const height=type==='air'?3.7:type==='car'?k.height+.33:2.06
      caption(f,env,d,y+height,now,dt,rows)
      f.spin+=speed*dt
      const steer=MathUtils.clamp(roll*2,-1,1)
      if(type==='car'||type==='bike'&&kind!=='cycle'&&env.lit.night.value>.01){
        const bike=type==='bike',distance=(x-focus[0])**2+(z-focus[1])**2
        const car={kind,x,z,y,heading,speed,fx:Math.sin(heading),fz:-Math.cos(heading),bike,k,
          l:bike?.82:k.length/2,w:bike?.35:k.width/2,spin:f.spin/(k.wheel??.32),steer,pitch,roll,distance}
        if(!bike)cars.push(car)
        if(distance<48**2&&env.lit.night.value>.01)lights.push(car)
      }
      if(type==='car')continue
      const key=type==='air'?kind:'person',actor=f.models[key]
      if(!actor){prepare(f,key);continue}
      const {root}=actor
      // Bought clothes (src/economy). Only a change costs anything.
      if(key==='person'&&f.player.style!=null&&actor.pose.kit.style!==f.player.style)actor.pose.kit.customise(f.player.style)
      if(key==='person'&&actor.pose.kit.tailored!==f.player.wear)actor.pose.kit.wear(f.player.wear,true)
      f.shown=root;root.visible=true
/*city*/      if(BOATS.includes(sent)){
        f.boat??=env.boat?.()
        const excursion=f.boat?.peer(s,dt)
        if(excursion?.mount){
          actor.pose(f.at,y,heading,0,dt,null,heading,null,false,null,null,null,{excursion})
          root.updateMatrixWorld()
        }else root.visible=false
        continue
      }
/*end*/      if(type==='air'){
        root.position.set(x,y,z);root.rotation.set(-pitch,Math.PI-heading,roll,'YXZ')
        actor.spin(dt,1)
      }else{
        if(kind&&!env.models[kind]){root.visible=false;continue}
        // Idle breathing can run at half rate. Keep every moving frame.
        if(action==='idle'&&!f.gesture&&!kind&&speed===0&&now-f.poseTime<29&&f.poseX===x&&f.poseZ===z&&f.yaw===heading&&t>.3)continue
        const elapsed=Math.min(.15,(now-f.poseTime)/1000)||dt
        f.poseTime=now;f.poseX=x;f.poseZ=z;f.yaw=heading
        const ride=kind?{kind,family:k.family,wheel:k.wheel,heading,v:speed,steer,lift:pitch,lean:roll,roll:f.spin,throttle:speed>.2?1:0}:null
        // Feet sample the same turn of an interior staircase as the sender.
        const ground=(u,v)=>env.level(u,v,y)
        const wet=!ride&&waterAction(action),level=wet?y:Math.max(y,env.level(x,z))
        f.wet=wet?1:Math.max(0,(f.wet||0)-elapsed/24)
        const bath=wet?{water:{action,under:action==='dive',swimming:action!=='wade'},wet:1,below:d<7}:f.wet?{wet:f.wet}:null
        const gesture=sample(action,t)
        if(!gesture){if(f.gesture&&(ride||!fade(f.gesture,elapsed)))f.gesture=null}
        else if(f.gesture?.name===action&&!f.gesture.fade)Object.assign(f.gesture,gesture)
        else f.gesture=gesture
        actor.pose(f.at,level,heading,Math.abs(speed),elapsed,ride,heading,ground,action==='jump',ride?null:poseFight(f.fight,action,t,speed),null,f.gesture,bath)
      }
      root.updateMatrixWorld()
    }
    if(!me.bubble.hidden){
      const s=localAction,p=env.project([s.x,s.z],s.y+2.15)
      me.bubble.hidden=now>=me.until||!p
      if(!me.bubble.hidden)me.bubble.style.transform='translate('+p[0]+'px,'+p[1]+'px) translate(-50%,-100%)'
    }
  }
  function say(id,line){
    const f=id==null?me:list.get(id)
    if(!line||!f)return
    f.bubble.firstChild.textContent=line[0];f.bubble.lastChild.textContent=line[1]
    f.until=performance.now()+2900
    if(f===me)me.bubble.hidden=false
  }
  const view={cars,lights,draw,list,say,attach(e){env=e},has:f=>list.get(f.id)===f,
    markers:(...args)=>pins(list,...args),
    // For the small map: where everybody is.
    each(fn){for(const f of list.values())if(f.state)fn(f.at)},
    gesture(root){if(localAction?.action==='wave'&&performance.now()-localWave<1600)wave(root.children[0],(performance.now()-localWave)/1000)},
    wave(){localWave=performance.now()},
    tick(s,paused){
      const now=performance.now()
      localAction=movement(s,world?.combat.hero,now-localWave<1600)
      if(paused){localAction.speed=0;if(s.water?.swimming)localAction.action=s.water.under?'dive':'tread';else if(!s.water&&localAction.action!=='wave')localAction.action='idle'}
      net.style(world?.courier?.style,world?.character)
      net.wear(world?.courier?.tailored??0);net.send(localAction);sync(now)
    },
    dispose(){
      world?.setFriends(null);map.setFriends(null)
      for(const f of list.values())remove(f)
      me.tag.remove();me.bubble.remove()
    }}
  map.setFriends(view);world?.setFriends(view)
  return view
}
