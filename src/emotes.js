const choices=[
  ['namaste','Namaste',2.35],['wave','Wave',1.6],['thumb','Thumbs up',2],
  ['laugh','Laugh',2.3],['clap','Clap',2.9],['shrug','Shrug',1.8],
  ['point','Point',2.2],['facepalm','Facepalm',2.4],['dance','Dance',5],
  ['sit','Sit',Infinity],['pray','Pray',4],['selfie','Selfie',3],['angry','Shout',2]
]
const duration=new Map(choices.map(([key,,seconds])=>[key,seconds]))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
export function sample(name,t){
  const end=duration.get(name)
  if(!end||t>=end)return null
  const ramp=name==='sit'?1.1:.36
  return {name,t,weight:ease(t/ramp)*ease((end-t)/ramp)}
}
export let local=null
let serial=0,speaker
export function begin(name){
  local=sample(name,0)
  if(local)local.id=++serial
}
// Lets go of a gesture from wherever it is. False once nothing is left.
export function fade(move,dt){
  move.fade=(move.fade||0)+dt
  move.start??=move.weight
  move.weight=move.start*(1-ease(move.fade/(move.name==='sit'?.5:.24)))
  return move.weight>0
}
export function advance(dt,state,busy){
  if(!local)return
  if(busy||state.airborne||state.ride){local=null;return}
  if(state.speed>.1||state.auto||local.fade){
    if(!fade(local,dt))local=null
  }else{
    const next=sample(local.name,local.t+dt)
    if(next)Object.assign(local,next)
    else local=null
  }
}

export function expression(pose,move,face){
  if(!move||move.weight<.1)return
  const {name,t}=move
  const down=name==='pray'||name==='namaste'&&t<1.08
  const mood=down?'blink':name==='angry'?(t>.47&&t<1.48?'talk':'anger'):name==='laugh'?'smile':
    name==='facepalm'?'blink':name==='shrug'?'surprise':
    ['namaste','wave','dance','selfie','thumb','clap'].includes(name)?'smile':null
  if(mood&&(pose.lastGesture!==move||pose.lastMood!==mood)){
    pose.lastGesture=move;pose.lastMood=mood
    face(pose,mood,down?.6:name==='shrug'?.35:.92,down?1:Math.min(2.7,(duration.get(name)??2)-t))
  }
}

// Use the simulation clock for both stagger and recovery. A walker can
// leave the radius and come back without answering the same greeting twice.
export function respondToGesture(w,p,d,clock,task){
  if(w.newPose){w.social=null;w.welcomed=false;w.answer=0}
  if(d>7){w.welcomed=false;w.social=null;return}
  if(w.reaction||w.fight||w.dead||w.sleep||w.contact||clock-w.lastBump<(w.bumps>=3?30:8)){
    w.social=null
    if(local)w.answer=local.id
    return
  }
  const shop=/^(call|sort|tea)$/.test(w.job?.type)
  const greet=local?.name==='namaste'&&!local.fade&&local.t<1.1&&local.id!==w.answer
  if((greet||shop&&!w.welcomed&&d<3.4)&&d<5.4){
    const bearing=Math.atan2(p[0]-w.at[0],w.at[1]-p[1])-w.yaw
    if(Math.cos(bearing)>-.08){
      if(greet)w.answer=local.id
      if(shop)w.welcomed=true
      const slow=w.monk||w.elder||['M14','M17','F05'].includes(w.kind)
      if(!w.social?.reply)w.social={name:w.child?'wave':'namaste',reply:true,
        turn:-Math.sin(bearing)*.63,start:clock+.18+(w.id*37%17)*.057+(slow?.37:0),rate:slow?.74:1}
    }
  }
  if(!w.social&&!w.child&&!w.job?.seat){
    const slot=Math.floor((clock+w.id*3.7)/13)
    if(slot!==w.socialSlot){
      w.socialSlot=slot
      const name=task==='talk'?'laugh':task==='photo'?'point':task==='call'?'angry':
        task==='phone'?'checkPhone':w.still&&!task&&w.kind!=='M05'?'stretch':null
      if(name&&(slot+w.id)%2===0)w.social={name,start:clock,rate:1}
    }
  }
  const m=w.social
  if(!m)return
  const t=(clock-m.start)*m.rate
  if(t<0)return
  const end=duration.get(m.name)??2.65
  if(t>=end){w.social=null;return}
  if(m.reply&&!w.child&&m.t==null&&w.id%3===0&&!speaker)speaker={w,until:clock+1.6}
  m.t=t;m.weight=ease(t/.39)*ease((end-t)/.39)
  return m
}

export function wheel({canUse,release,mouse,world,notify}){
  const get=id=>document.getElementById(id)
  const dialog=get('gestures'),button=get('gestureBtn'),bubble=get('greeting')
  let timer,restore=false
  const buttons=choices.map(([name,label],i)=>{
    const el=document.createElement('button'),a=(i-1)*Math.PI/6
    el.textContent=label;if(!i)el.insertAdjacentHTML('afterbegin','<span lang="ne">नमस्ते</span>');el.style.left=50+(i?38*Math.sin(a):0)+'%';el.style.top=50-(i?40*Math.cos(a):7)+'%'
    el.onclick=()=>{dialog.close();choose(name,label)}
    dialog.append(el);return el
  })
  function choose(name,label){
    if(!canUse())return
    begin(name);notify(label,950)
  }
  function open(){
    if(!canUse()||dialog.open)return
    release();restore=mouse?.locked;mouse?.free()
    dialog.showModal();buttons[0].focus()
  }
  button.onclick=open
  get('gestureClose').onclick=()=>dialog.close()
  dialog.onclose=()=>{if(restore)mouse.capture();restore=false}
  dialog.onkeydown=e=>{
    e.stopPropagation()
    const dir={ArrowLeft:-1,ArrowUp:-1,ArrowDown:1,ArrowRight:1}[e.code]
    if(dir){e.preventDefault();buttons[(buttons.indexOf(document.activeElement)+dir+buttons.length)%buttons.length].focus()}
  }
  window.addEventListener('keyup',e=>{
    if(e.code==='KeyY'&&timer){clearTimeout(timer);timer=null;choose('namaste','Namaste')}
  })
  window.addEventListener('blur',()=>{clearTimeout(timer);timer=null})
  return {
    down(){if(!timer&&canUse())timer=setTimeout(()=>{timer=null;open()},310)},
    draw(){
      if(!speaker)return
      const {w,until}=speaker
      if(!w.live||!w.social||w.reaction||w.social.start+w.social.t/w.social.rate>=until){
        speaker=null;bubble.hidden=true;return
      }
      const at=w.root.visible&&get('talkBack').checked&&world.project(w.at,w.root.position.y+(w.job?.seat?1.62:1.94),true)
      bubble.hidden=!at
      if(at)bubble.style.transform='translate(-50%,-100%) translate('+at[0]+'px,'+at[1]+'px)'
    }
  }
}
