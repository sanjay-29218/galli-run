// The place guide beside the map: pictured places by group, search over places
// and every mapped street, and the card for the one you pick.
import {areas,junctions,metres} from './atlas-places.js'
import {pictured,byName,famous,best,COLUMNS} from './atlas-facts.js'
import {facts} from './map-facts.js'
/*city*/import * as lake from './atlas-facts.js'
const services=lake.services??[]
/*end*/import {shops,title,base} from './shop-data.js'
import {length} from './navigation.js'

const $=id=>document.getElementById(id)
const el=(tag,cls,text)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text!=null)n.textContent=text
  return n
}
// Group key, English, Nepali.
const TABS=[['all','All','सबै'],['temple','Temples','मन्दिर'],['square','Squares','चोक'],['market','Markets','बजार'],
  ['sight','Sights','हेर्ने'],['food','Food','खाना'],['jobs','Jobs','काम'],['rides','Rides','सवारी']]
/*city*/if(globalThis.POKHARA)TABS.splice(6,0,['service','Services','सेवा'])
/*end*/
const GROUP={temple:'Temple',square:'Square',market:'Market',sight:'Sight',food:'Food',ride:'Ride',street:'Street',area:'Neighbourhood',job:'Job'/*city*/,service:'Service'/*end*/}
// "Chowk" and "Chok", "Marg" and "marg": what people type and what the map says.
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/chowk|chauk/g,'chok').replace(/galli/g,'gali').replace(/[^a-z0-9\u0900-\u097f]+/g,' ').trim()
function rank(hay,q){
  if(hay.startsWith(q))return 0
  if(hay.includes(' '+q))return 1
  const bare=q.replace(/ /g,'')
  return hay.includes(q)||hay.replace(/ /g,'').includes(bare)?2:-1
}

export function placeGuide({data,session,rides,jobs,visited,paint,choose,go,mark,changed}){
  const box=$('placeList'),card=$('placeCard'),ui=$('atlasUI'),stage=$('stage')
  const search=$('mapSearch'),rows=$('placeRows'),chips=$('placeGroups'),photo=$('placePhoto')
  let tab='all',open=false,expanded=false,selected=null,streets=null,food=null,foodAt=null,pictures=false
  const narrow=()=>stage.clientWidth<741&&stage.clientHeight>=stage.clientWidth
  const wide=()=>stage.clientWidth>=741&&stage.clientHeight>=511

  // The pictures ride at the end of the file, so the map opens without them.
  async function load(){
/*city*/    if(globalThis.POKHARA)return
/*end*/    if(pictures)return
    pictures=true
    for(const size of ['small','large']){
      try{
        const bytes=await window.galliBlob?.('place-'+size+'.webp')
        if(!bytes){pictures=false;continue}
        const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
        const image=new Image();image.src=url
        await image.decode().catch(()=>{})
        ui.style.setProperty('--'+size,`url("${url}")`)
        ui.classList.add('has-'+size)
        if(size==='small'&&open&&!selected)render()
      }catch{pictures=false}
    }
  }
  function picture(node,list,size,name){
    const i=list.findIndex(p=>p.name===name)
    if(i<0)return false
    const columns=COLUMNS[size],total=Math.ceil(list.length/columns)
    node.style.backgroundImage=`var(--${size})`
    node.style.backgroundSize=`${columns*100}% ${total*100}%`
    node.style.backgroundPosition=`${i%columns/(columns-1)*100}% ${total>1?Math.floor(i/columns)/(total-1)*100:0}%`
    return true
  }
  function thumb(p){
    const node=el('i','thumb')
    const known=!p.job&&byName.get(p.name)&&picture(node,pictured,'small',p.name)
    if(!known||!ui.classList.contains('has-small')){
      const art=el('canvas');art.width=art.height=80
      paint(art.getContext('2d'),known?byName.get(p.name):p,40,40)
      node.classList.add('drawn');node.append(art)
    }
    if(visited.has(p.name))node.append(el('b','seen','✓'))
    return node
  }
  function row(p,pos){
    const btn=el('button','place'),words=el('span','words')
    btn.type='button'
    words.append(el('span','en',p.name))
    const under=el('span','ne',p.ne??'')
    if(p.sub)under.textContent=p.sub
    words.append(under)
    const far=el('span','far',p.at?metres(length(pos,p.at)):'')
    if(visited.has(p.name))far.append(el('small','',' been'))
    btn.append(thumb(p),words,far)
    btn.onclick=()=>choose(p)
    return btn
  }
  function section(head,list,pos,note){
    if(!list.length&&!note)return
    const h=el('h3','',head)
    rows.append(h)
    if(note)rows.append(el('p','none',note))
    for(const p of list)rows.append(row(p,pos))
  }
  const near=(list,pos)=>[...list].sort((a,b)=>length(a.at,pos)-length(b.at,pos))
  // Named cafés and eating houses from the shop names on the street.
  function eating(pos){
    if(food&&length(foodAt,pos)<60)return food
    const found=[]
    for(const [n,list] of shops){
      if(n>=base||n>=data.count)continue
      const r=list.find(r=>r.k===4||r.k===5)
      if(!r)continue
      const a=data.start[n]*2,dx=data.xy[a]/10-pos[0],dz=data.xy[a+1]/10-pos[1]
      found.push([dx*dx+dz*dz,n,r])
    }
    found.sort((a,b)=>a[0]-b[0])
    const seen=new Set()
    food=[];foodAt=pos.slice()
    for(const [,n,r] of found){
      const names=title(r).split('|').map(s=>s.trim()),name=names.at(-1),ne=names.find(s=>/[\u0900-\u097f]/.test(s)&&s!==name)
      if(seen.has(name))continue
      seen.add(name)
      let x=0,z=0
      const from=data.start[n],to=data.start[n+1]
      for(let i=from;i<to;i++){x+=data.xy[i*2]/10;z+=data.xy[i*2+1]/10}
      food.push({name,ne:ne??'',sub:ne||(r.k===5?'Café or bakery':'Restaurant'),at:[x/(to-from),z/(to-from)],group:'food',
        fact:(r.k===5?'A café or bakery':'A place to eat')+' nearby.'})
      if(food.length===40)break
    }
    return food
  }
  // Streets by name. The same name in two quarters is two streets.
  function index(){
    if(streets)return streets
    const names=new Map()
    for(const [,name,,ids] of data.roads){
      if(!name)continue
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,m=0,last
      for(const id of ids){
        const [x,z]=data.nodes[id]
        x0=Math.min(x0,x);z0=Math.min(z0,z);x1=Math.max(x1,x);z1=Math.max(z1,z)
        if(last)m+=Math.hypot(x-last[0],z-last[1])
        last=[x,z]
      }
      const part={x0,z0,x1,z1,m,ways:[ids]}
      let list=names.get(name)
      if(!list)names.set(name,list=[])
      for(let i=list.length-1;i>=0;i--){
        const o=list[i]
        if(part.x0>o.x1+350||part.x1<o.x0-350||part.z0>o.z1+350||part.z1<o.z0-350)continue
        part.x0=Math.min(part.x0,o.x0);part.z0=Math.min(part.z0,o.z0);part.x1=Math.max(part.x1,o.x1);part.z1=Math.max(part.z1,o.z1)
        part.m+=o.m;part.ways.push(...o.ways);list.splice(i,1)
      }
      list.push(part)
    }
    streets=[]
    for(const [name,list] of names)for(const s of list){
      // The node of the street nearest to its middle: somewhere to arrive.
      const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2
      let at,d=Infinity
      for(const ids of s.ways)for(const id of ids){
        const [x,z]=data.nodes[id],q=(x-cx)**2+(z-cz)**2
        if(q<d){d=q;at=[x,z]}
      }
      const where=areas.reduce((a,b)=>length(a.at,at)<length(b.at,at)?a:b)
      streets.push({name,ne:'',key:plain(name),at,stop:at,group:'street',sub:'Street near '+where.name,
        box:[s.x0,s.z0,s.x1,s.z1],ways:s.ways,fact:'A street near '+where.name+', '+metres(Math.max(10,s.m))+' of it on the map.'})
    }
    return streets
  }
  let named=null
  function results(query,pos){
    const q=plain(query)
    named??=[...pictured,/*city*/...services,/*end*/...rides,...areas.filter(a=>!byName.has(a.name)).map(a=>({...a,group:'area',sub:a.ne})),...junctions.map(a=>({...a,group:'area',sub:a.ne}))]
      .map(p=>({p,keys:[plain(p.name),plain(p.ne??'')/*city*/,plain(p.also??'')/*end*/]}))
    const hits=(list,keys)=>{
      const out=[]
      for(const item of list){
        let r=-1
        for(const k of keys(item)){const v=rank(k,q);if(v>=0&&(r<0||v<r))r=v}
        if(r>=0)out.push([r,length((item.p??item).at,pos),item.p??item])
      }
      return out.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])
    }
    return {places:hits(named,i=>i.keys).slice(0,12),streets:q?hits(index(),i=>[i.key]).slice(0,40):[]}
  }
  function render(){
    const pos=session.state().pos
    rows.replaceChildren()
    for(const b of chips.children)b.setAttribute('aria-pressed',String(b.dataset.tab===tab&&!search.value.trim()))
    const query=search.value.trim()
    if(query){
      const found=results(query,pos)
      section('Places',found.places,pos)
      section('Streets',found.streets,pos)
      if(!found.places.length&&!found.streets.length)rows.append(el('p','none','Nothing by that name. Try part of it, or a street name.'))
      return
    }
    const list=jobs()
    const album=list?.find(m=>m.id==='wonders')
    const count=pictured.filter(p=>visited.has(p.name)).length
    if(tab==='all'){
      section(`Place album · ${album?.score??0} / ${album?.steps?.length??67}`,near(pictured,pos).slice(0,4),pos)
      section('Do not miss',near(famous.map(n=>byName.get(n)),pos),pos)
      section(`Everywhere else · ${count} of ${pictured.length} seen`,near(pictured.filter(p=>!famous.includes(p.name)),pos),pos)
      section('Neighbourhoods',near(areas.filter(a=>!byName.has(a.name)),pos).map(a=>({...a,group:'area',sub:a.ne})),pos)
      section('Ring Road junctions',near(junctions,pos).map(a=>({...a,group:'area',sub:a.ne})),pos)
    }else if(tab==='jobs'){
      for(const [head,group] of list?.groups??[])section(head,near(group,pos),pos)
    }else if(tab==='rides'){
      // games: src/games/spots.js stands in the same list
      const air=rides.filter(p=>p.group!=='game')
      section('Helicopters and the plane',near(air,pos),pos,air.length?null:'All are in the air.')
      section('Things to play',near(rides.filter(p=>p.group==='game'),pos),pos)
    }
    else if(tab==='food'){
      const found=eating(pos)
      section('Eat and drink nearby',near(found,pos),pos,found.length?null:'No mapped eating places.')
    }else{
      const group=/*city*/tab==='service'?services:/*end*/pictured.filter(p=>p.group===tab)
      section(TABS.find(t=>t[0]===tab)[1],near(group,pos),pos)
    }
  }
  function layout(){
    box.hidden=!open||!!selected
    ui.dataset.guide=open?(narrow()&&!expanded?'peek':'open'):'closed'
    stage.classList.toggle('guideOpen',open)
    card.hidden=!selected
    stage.classList.toggle('carded',!!selected)
    $('placesBtn').setAttribute('aria-expanded',String(open&&(!narrow()||expanded)&&tab!=='jobs'))
    $('jobsBtn').setAttribute('aria-expanded',String(open&&(!narrow()||expanded)&&tab==='jobs'))
    changed()
  }
  function show(next,grow=true){
    if(next)tab=next
    open=true;expanded||=grow;selected=null
    load();render();layout();rows.scrollTop=0
  }
  function hide(){open=false;expanded=false;selected=null;layout()}
  function toggle(next){
    const same=next==='jobs'?tab==='jobs':tab!=='jobs'
    if(open&&!selected&&same&&(!narrow()||expanded)){narrow()?rest():hide();return}
    search.value=''
    show(next==='jobs'?'jobs':tab==='jobs'?'all':tab)
  }
  // The resting state: a drawer on a big screen, a strip at the foot of a phone.
  function rest(){
    selected=null;expanded=false;search.value='';search.blur()
    open=wide()||narrow()
    if(open){load();render()}
    layout()
  }
  // What lies along a chosen street, or round a neighbourhood.
  function nearby(p,pos){
    const box=$('placeNear')
    box.replaceChildren()
    if(p.group!=='street'&&p.group!=='area'&&!p.junction)return
    const from=p.ways?p.ways.flatMap(ids=>ids.map(id=>data.nodes[id])):[p.at]
    const off=q=>from.reduce((d,[x,z])=>Math.min(d,(q.at[0]-x)**2+(q.at[1]-z)**2),Infinity)
    const list=pictured.map(q=>[off(q),q]).filter(q=>q[0]<600**2).sort((a,b)=>a[0]-b[0]).slice(0,6)
    if(!list.length)return
    box.append(el('h3','',p.ways?'Along this street':'Round here'))
    for(const [,q] of list)box.append(row(q,pos))
  }
  function detail(p){
    selected=p;load()
    const pos=session.state().pos
    $('placeName').textContent=p.name
    $('placeNe').textContent=p.ne??'';$('placeNe').lang=p.job?'en':'ne'
    $('placeKind').textContent=p.job?'Job':GROUP[p.group]??(p.friend?'Friend':p.junction?'Junction':'Place')
    $('placeSeen').hidden=!visited.has(p.name)
    $('travel').textContent=p.friend?'Go to friend':'Go there'
    $('mark').textContent=narrow()?'Mark route':'Mark a route'
    let fact=p.job?[p.detail,p.fact,p.record].filter(Boolean).join(' · '):p.fact??facts[p.name]
    if(!fact){
      const by=pictured/*city*/.filter(q=>!globalThis.POKHARA||q.name!==p.name)/*end*/.reduce((a,b)=>length(a.at,p.at)<length(b.at,p.at)?a:b)
      fact=by.name+' is '+metres(length(by.at,p.at))+' from here as the crow flies.'
    }
    $('placeFact').textContent=fact
    $('placeDistance').textContent=metres(length(pos,p.at))+' away'
    photo.className='';photo.replaceChildren();photo.removeAttribute('style')
    const known=!p.job&&byName.get(p.name)
    if(known&&!picture(photo,best,'large',p.name))picture(photo,pictured,'small',p.name)
    photo.hidden=!known
    nearby(p,pos)
    layout();$('travel').focus({preventScroll:true})
  }
  for(const [key,en,ne] of TABS){
    const b=el('button','chip');b.type='button';b.dataset.tab=key
    b.append(el('span','ne',ne),el('span','',en));b.firstChild.lang='ne'
    b.onclick=()=>{search.value='';show(key)}
    chips.append(b)
  }
  search.addEventListener('focus',()=>{if(narrow()&&!expanded)show()})
  search.addEventListener('input',()=>{expanded=true;render();layout();rows.scrollTop=0})
  search.addEventListener('keydown',e=>{
    // Letters belong to the box. Escape empties it and closes the map.
    if(e.isComposing){e.stopPropagation();return}
    if(e.key==='Escape'){
      if(search.value){search.value='';render();layout()}
      search.blur();return
    }else if(e.key==='Enter')rows.querySelector('button')?.click()
    else if(e.key==='ArrowDown')rows.querySelector('button')?.focus()
    else {e.stopPropagation();return} // Keep native editing, selection and Tab.
    e.stopPropagation();e.preventDefault()
  })
  $('foldList').onclick=()=>{narrow()?expanded?rest():show():hide()}
  $('travel').onclick=()=>go(selected)
  $('mark').onclick=()=>mark(selected)
  $('closeCard').onclick=()=>{selected=null;layout();(open?search:$('placesBtn')).focus({preventScroll:true})}
  return {show,hide,toggle,rest,detail,layout,load,
    close(){selected=null;layout()},
    refresh(){if(open&&!selected)render()},
    has:name=>visited.has(name),
    get selected(){return selected},
    // Something is over the map that a tap should put away first.
    get blocking(){return !!selected||open&&narrow()&&expanded||open&&!!search.value},
    get open(){return open}}
}
