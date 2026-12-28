import {heroes} from './people.js'
const $=id=>document.getElementById(id)
const key='galli-settings'
export function preferences(world,audio,setMute){
  let stored
  try{stored=JSON.parse(localStorage.getItem(key))}catch{}
  // The welcome controls are already live. Keep changes made during loading.
  const {character,look}=stored??{}
  if(!$('soundOn').checked)setMute()
  let style=['natural','warm','mono'].includes(look)?look:'natural'
  function save(){
    const values={quality:$('quality').value,sound:!audio.muted,ease:+$('ease').value,character:world?.character??character,look:style}
    values.talkBack=$('talkBack').checked
    values.blood=$('blood').checked
    values.mouse=$('mouseLook').checked;values.mouseSpeed=+$('mouseSpeed').value
    try{localStorage.setItem(key,JSON.stringify(values))}catch{}
  }
  for(const id of ['quality','ease','talkBack','blood','mouseLook','mouseSpeed'])$(id).addEventListener('change',save)
  const buttons=[]
  function select(id){
    if(world.hasHero&&!world.hasHero(id)){
      world.ensureHero(id).then(()=>select(id))
      return
    }
    world.setHero(id)
    $('outfit').textContent=heroes.find(h=>h.id===world.character).name
    for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.hero===world.character))
  }
  if(world){
    for(const h of heroes){
      const btn=document.createElement('button'),pic=document.createElement('canvas')
      btn.dataset.hero=h.id;btn.title=h.name;btn.setAttribute('aria-label',h.name)
      pic.width=pic.height=192
      btn.append(pic);$('portraits').append(btn);buttons.push(btn)
      btn.onclick=()=>{select(h.id);save()}
    }
    select(character??world.character)
  }else $('chooser').hidden=true
  let next=0
  function portraits(){
    if(next>=buttons.length)return
    const b=buttons[next++],id=b.dataset.hero
    const paint=()=>{
      b.firstChild.getContext('2d').putImageData(world.portrait(id),0,0)
      if(next<buttons.length)requestAnimationFrame(portraits)
    }
    if(world.hasHero&&!world.hasHero(id))world.ensureHero(id).then(()=>requestAnimationFrame(paint))
    else paint()
  }
  function controls(open){
    $('controlsBtn').setAttribute('aria-expanded',String(open))
    $('pauseSettings').hidden=open;$('controls').hidden=!open
  }
  $('controlsBtn').onclick=()=>controls($('controls').hidden)
  function pause(){
    controls(false);$('options').open=false
    $('pauseSettings').append($('chooser'),$('options'))
    $('guide').scrollTop=0
    if(!next)requestAnimationFrame(portraits)
  }
  return {pause,portraits,save,get look(){return style},set look(value){style=value;save()}}
}
