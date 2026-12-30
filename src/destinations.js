// Live before the map or the game script arrives. The session reads the same
// choice object, so choices made during loading survive the handover.
import {places as sights,hours,skies} from './lobby-views.js'
import {homePlace} from './economy/start.js'
import {here,page,lastPlace,available,unavailable} from './cities.js'

const $=id=>document.getElementById(id)
const cities=[{id:'kathmandu',en:'Kathmandu',ne:'काठमाडौँ'},{id:'pokhara',en:'Pokhara',ne:'पोखरा'}]
const pick=(list,id,first)=>list.find(o=>o.id===id)??list[first]
export function destinations(opening,packs,site){
  const key=here()==='pokhara'?'galli-lobby-pokhara':'galli-lobby'
  const places=opening.places=[...sights,...homePlace()]
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  const hash=location.hash.slice(1),q=new URLSearchParams(hash)
  const requested=q.get('place')??q.get('start')??hash
  const linked=pick(places,requested==='lakeside'?'basantapur':requested)
  const choice=opening.choice={
    city:pick(cities,here()),place:linked??pick(places,saved?.place,0),
    hour:pick(hours,q.get('hour')??saved?.hour,1),sky:pick(skies,q.get('weather')??saved?.sky,0)
  }
  opening.picked=!!linked
  opening.resume=!linked&&choice.place.id!=='home'&&lastPlace(here())
  let missing=location.hash==='#city-unavailable'
  if(missing)history.replaceState(null,'',location.href.split('#')[0])
  opening.label=()=>{
    if(missing){$('playFrom').textContent=unavailable();return}
    const where=opening.picked?null:opening.returning?'Dharahara':opening.resume?'Last stop':null
    $('playFrom').textContent=[where??choice.place.en,choice.hour.en,choice.sky.en].join(' · ')
  }
  const scene=()=>opening.scene(choice.place.id===(globalThis.POKHARA?'sarangkot':'swayambhu')?'first':choice.place.picture??choice.place.id)
  async function switchCity(id,img){
    if(id===here())return
    const ok=await available(id)
    if(opening.requested||document.querySelector('#cityPick :checked')?.value!==id)return
    if(!ok){
      const current=document.querySelector('#cityPick input[value="'+here()+'"]')
      current.checked=true;current.focus({preventScroll:true})
      missing=true;opening.label()
      return
    }
    try{localStorage.setItem('galli-city',id)}catch{}
    if(document.activeElement?.matches('#cityPick :focus-visible'))try{sessionStorage.setItem('galli-city-focus',id)}catch{}
    packs.cancel?.()
    if(img.src)$('scenes').lastElementChild.src=img.src
    const qa=location.hash==='#qa'?'?welcome#qa':location.search+'#city='+id
    location.replace(page(id)+qa)
  }
  function cards(box,list,name,field,image){
    for(const item of list){
      const card=document.createElement('label'),input=document.createElement('input')
      card.className='pick'
      input.type='radio';input.name=name;input.value=item.id
      input.checked=choice[field]===item&&!(field==='place'&&opening.resume)
      input.setAttribute('aria-label',item.en+(item.note?', '+item.note:''))
      card.append(input)
      const img=new Image()
      if(image){
        img.alt='';card.append(img)
        const photo=image(item)
        // Let the browser prioritise the two small destination pictures alongside
        // the page. The rest of the lobby uses the game's pack store.
        if(site&&field==='city')img.src='packs/'+site.list['lobby-'+photo][0]
        else opening.picture(photo).then(url=>{if(url)img.src=url})
      }
      const ne=document.createElement('b'),en=document.createElement('span')
      ne.lang='ne';ne.textContent=item.ne;en.textContent=item.en;card.append(ne,en)
      input.onchange=()=>{
        if(field==='city')return switchCity(item.id,img)
        missing=false;choice[field]=item
        if(field==='place'){opening.picked=true;scene()}
        try{localStorage.setItem(key,JSON.stringify({place:choice.place.id,hour:choice.hour.id,sky:choice.sky.id}))}catch{}
        opening.label();opening.apply?.(field)
      }
      card.title=item.note??item.en;$(box).append(card)
    }
  }
  cards('cityPick',cities,'city','city',p=>'city-'+p.id)
  cards('startPick',places,'startFrom','place',p=>'card-'+(p.picture??p.id))
  cards('hourPick',hours,'hour','hour')
  cards('skyPick',skies,'sky','sky')
  if(linked||choice.place.id!=='basantapur')scene()
  opening.label()
  $('changeStart').onclick=()=>{$('options').open=false;$('startSheet').showModal()}
  $('welcome').addEventListener('cancel',e=>{if(e.target===$('welcome'))$('options').open=false})
  // Keep arrow-key navigation in the group across the page change.
  try{
    if(sessionStorage.getItem('galli-city-focus')===here()){
      sessionStorage.removeItem('galli-city-focus')
      document.querySelector('#cityPick input:checked').focus({preventScroll:true})
    }
  }catch{}
}
