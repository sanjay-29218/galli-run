// The festival chooser under the sky button. What is chosen stays chosen; "by date" follows the
// calendar of Kathmandu.
import {festivals,festivalOf,festivalOn,nepalDay} from './calendar.js'
const KEY='galli-festival'
export function feastMenu({menu,world,pos,busy,way,notify}){
  // These places are in the Kathmandu valley. Another city has the small street events only.
  if(globalThis.POKHARA){menu.hidden=menu.previousElementSibling.hidden=true;return ()=>{}}
  const today=festivalOn(nepalDay(Date.now()))
  const option=(value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;menu.append(o)}
  option('date','By date'+(today?' · today: '+today.name:''));option('none','No festival')
  for(const f of festivals)option(f.id,f.ne+' / '+f.name)
  function set(id){menu.value=id;world()?.setFestival(id==='date'?today?.id??null:festivalOf(id)?.id??null)}
  function choose(id){
    set(id);try{localStorage.setItem(KEY,id)}catch{}
    const f=festivalOf(id);if(!f)return
    const w=world(),hour=w?.clock().hour??12
    // At its own time of day, unless it is about that already. A job keeps its own light and way.
    if(!busy()){
      if(w&&Math.abs(hour-f.hour)>2.5)w.setTime(f.hour,w.clock().mode==='cycle'?'cycle':'paused')
      const p=pos();if(f.at&&Math.hypot(p[0]-f.at[0],p[1]-f.at[1])>120)way.mark(f.at,f.name)
    }
    notify(f.name+': '+f.where+'.',4200)
  }
  let first='date';try{first=localStorage.getItem(KEY)??'date'}catch{}
  set(first==='none'||festivalOf(first)?first:'date')
  menu.onchange=()=>choose(menu.value)
  // Letters typed on the list are not steps in the street.
  menu.onkeydown=e=>e.stopPropagation()
  return choose
}
