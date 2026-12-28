import {lineFor,voiceFor,pitchFor} from './bump.js'

export function speech(world,audio){
  const stage=document.getElementById('stage'),enabled=document.getElementById('talkBack')
  let last,clock=0,nextShout=0
  const slots=Array.from({length:2},()=>{
    const el=document.createElement('div'),ne=document.createElement('span'),en=document.createElement('small')
    el.className='scold';el.hidden=true;el.setAttribute('aria-hidden','true')
    ne.lang='ne';el.append(ne,en);stage.append(el)
    return {el,ne,en}
  })
  function reset(){
    for(const s of slots){s.el.hidden=true;s.w=null}
    audio.silence();nextShout=0
  }
  enabled.addEventListener('change',reset)
  function say(w,mood,p){
    if(!enabled.checked||w.dead)return
    let slot=slots.find(s=>s.w===w)??slots.find(s=>!s.w)
    if(!slot){
      if(mood==='crowd')return
      slot=slots.find(s=>s.crowd)??(slots[0].until<slots[1].until?slots[0]:slots[1])
    }
    const line=lineFor(w,mood,last)
    if(!line||mood==='crowd'&&line.id===last)return
    last=w.lastLine=line.id
    slot.ne.textContent=line.ne;slot.en.textContent=line.en
    slot.w=w;slot.until=clock+2.15;slot.crowd=mood==='crowd'
    slot.width=0
    audio.speak(w,voiceFor(w,last),pitchFor(w),p)
  }
  function vehicle(w,p){
    if(clock<nextShout)return
    nextShout=clock+3
    say(w,'hard',p)
  }
  function tick(dt){clock+=dt}
  function draw(){
    let first
    for(const s of slots){
      const {w,el}=s
      if(!w)continue
      if(clock>=s.until||!w.live||w.dead){el.hidden=true;s.w=null;continue}
      const down=w.reaction?.down?w.reaction:w.fight?.action==='down'?w.fight:null
      const lie=down?Math.min(1,down.t/.48,Math.max(0,(down.end-down.t)/.78)):0
      const h=w.child?1.56:w.job?.seat?1.7:1.96-1.16*lie
      const p=w.root.visible&&world.project(w.at,w.root.position.y+h,true)
      if(!p||p[0]<0||p[0]>innerWidth||p[1]<0||p[1]>innerHeight){el.hidden=true;continue}
      el.hidden=false
      if(!s.width){s.width=el.offsetWidth;s.height=el.offsetHeight}
      const x=Math.round(Math.max(5,Math.min(innerWidth-s.width-5,p[0]-s.width/2)))
      let y=Math.max(6,Math.round(p[1]-s.height-11))
      if(first&&x<first.x+first.width+4&&first.x<x+s.width+4&&Math.abs(first.y-y)<s.height+35){
        if(first.y<s.height+19||s.crowd){el.hidden=true;continue}
        y=first.y-s.height-13
      }
      el.style.transform='translate('+x+'px,'+y+'px)'
      el.style.setProperty('--tip',Math.round(Math.max(14,Math.min(s.width-14,p[0]-x)))+'px')
      s.x=x;s.y=y;first=s
    }
  }
  function hush(w){
    for(const s of slots)if(s.w===w){s.el.hidden=true;s.w=null}
    audio.silence(w)
  }
  return {say,tick,draw,reset,vehicle,hush}
}
