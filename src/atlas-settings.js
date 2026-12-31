import {migrate} from './characters/profile.js'
import {bought,panel} from './characters/panel.js'
import {heroes} from './people.js'
import {Q,unfinished} from './quality.js'
const $=id=>document.getElementById(id)
const key='galli-settings'
export function preferences(world,audio,setMute,picture){
  let stored
  try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  // The welcome controls are already live. Keep changes made during loading.
  const {look}=stored??{},{character,avatars}=migrate(stored)
  if(!$('soundOn').checked)setMute()
  let requested=character
  let style=['natural','warm','mono'].includes(look)?look:'natural'
  function save(){
    const values={quality:$('quality').value,sound:!audio.muted,steering:+$('steering').value,character:requested,avatars,look:style}
    values.talkBack=$('talkBack').checked
    values.blood=$('blood').checked
    values.turnMap=$('turnMap').checked
    values.signs=$('placeSigns').checked
    values.mouse=$('mouseLook').checked;values.mouseSpeed=+$('mouseSpeed').value
    try{localStorage.setItem(key,JSON.stringify(values))}catch{}
  }
  for(const id of ['quality','steering','talkBack','blood','turnMap','placeSigns','mouseLook','mouseSpeed'])$(id).addEventListener('change',save)
  // Both sensitivities say how much; 100% is the game's own feel.
  for(const id of ['steering','mouseSpeed']){
    const dial=$(id),say=()=>dial.previousElementSibling.lastElementChild.textContent=dial.value+'%'
    dial.addEventListener('input',say);say()
  }
  // Automatic says which level it has settled on.
  const level=()=>$('levelNow').textContent=[$('quality').value==='auto'&&Q.turn&&'Now '+Q.name,unfinished()&&'Reload for the closest detail'].filter(Boolean).join(' · ')
  $('quality').addEventListener('change',level);addEventListener('galli-level',level);level()
  const buttons=[]
  function mark(id){
    requested=id
    $('outfit').classList.remove('error')
    $('outfit').textContent=heroes.find(h=>h.id===id).name
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.hero===id))
  }
  function unavailable(){
    $('outfit').classList.add('error')
    $('outfit').textContent='Could not load. Try again.'
  }
  // The clothes bought in the shops go on with the free ones, before the first picture.
  function clothe(id){
    const kit=world.courier,paid=bought()
    kit.customise(avatars[id])
    if(paid&&kit.tailored==null)kit.wear(paid)
  }
  function ready(){
    if(!world||world.character===requested&&world.courier)return
    const id=requested
    if(!world.hasHero(id))return world.ensureHero(id).then(ready)
    mark(id)
    world.setHero(id)
    clothe(id)
  }
  function select(id){
    mark(id);save()
    ready()?.catch(unavailable)
  }
  if(world){
    for(const h of heroes){
      const btn=document.createElement('button'),pic=document.createElement('canvas')
      btn.dataset.hero=h.id;btn.title=h.name;btn.setAttribute('aria-label',h.name)
      pic.width=pic.height=192
      btn.append(pic);$('portraits').append(btn);buttons.push(btn)
      btn.onclick=()=>select(h.id)
    }
    mark(character)
    if(world.courier)clothe(character)
    if(stored?.character&&!stored.avatars)save()
    panel(world,avatars,save,ready,picture,unavailable)
  }else $('chooser').hidden=true
  let next=0
  function portraits(){
    if(next>=buttons.length)return
    // The lobby photos move into Pause with their buttons. Only build a
    // 3D fallback for a missing photo or a start without the lobby.
    while(next<buttons.length&&buttons[next].querySelector('img')?.naturalWidth)next++
    if(next>=buttons.length)return
    const b=buttons[next++],id=b.dataset.hero
    const paint=async()=>{
      const pic=await world.portrait(id)
      b.firstChild.getContext('2d').putImageData(pic,0,0)
      if(next<buttons.length)requestAnimationFrame(portraits)
    }
    if(world.hasHero&&!world.hasHero(id))world.ensureHero(id).then(()=>requestAnimationFrame(paint))
    else paint()
  }
  function controls(open){
    $('controlsBtn').setAttribute('aria-expanded',String(open))
    $('pauseSettings').hidden=open;$('controls').hidden=!open
  }
  // The settings themselves are the lobby's own list, moved here; the button brings them into view.
  const settings=$('options'),settingsBtn=$('settingsBtn')
  settings.addEventListener('toggle',()=>settingsBtn.setAttribute('aria-expanded',String(settings.open)))
  settingsBtn.onclick=()=>{
    if(!$('controls').hidden)controls(false)
    settings.open=!settings.open
    if(settings.open)requestAnimationFrame(()=>settings.scrollIntoView({block:'start'}))
    else $('guide').scrollTop=0
  }
  $('controlsBtn').onclick=()=>{
    const open=$('controls').hidden,guide=$('guide')
    controls(open)
    // Keep the toggle below the sticky Close button, with the first few
    // controls visible even in a landscape phone's short pause sheet.
    if(open&&$('controls').querySelector('tbody tr').getBoundingClientRect().bottom>=guide.getBoundingClientRect().bottom){
      const top=$('pauseTools')
      guide.scrollTop+=Math.max(0,top.getBoundingClientRect().top-guide.getBoundingClientRect().top-38-$('dismiss').offsetHeight)
    }else if(!open)guide.scrollTop=0
  }
  function pause(){
    controls(false);$('options').open=false
    $('pauseSettings').append($('chooser'),$('options'))
    $('guide').scrollTop=0
    if(!next)requestAnimationFrame(portraits)
  }
  return {pause,save,ready,unavailable,get look(){return style},set look(value){style=value;save()}}
}
