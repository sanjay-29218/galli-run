import {spots} from './games/spots.js'
import {jobGroups} from './atlas-jobs.js'
import {gunzipSync} from 'fflate'
import {placeSigns} from './place-signs.js'
import {pictured,byName,famous,best,COLUMNS} from './atlas-facts.js'
/*city*/import * as lake from './atlas-facts.js'
const services=lake.services??[]
/*end*/import {prints,night,day} from './map-print.js'
import {minimap} from './minimap.js'
import {stampSymbol,chosen,tint,dayTint,kindOf,symbolOf,paintSymbol} from './symbols.js'
import {shops,title,base} from './shop-data.js'
import {margin} from './survey.js'
import {areas,junctions,highlights,historic,metres} from './atlas-places.js'
import {waypoints} from './atlas-route.js'
import {length} from './navigation.js'
const sign="Yatra, 'Kohinoor Devanagari', 'Noto Sans Devanagari', Barlow, serif"
// Only announce a change of place. The small street strip can update
// independently as often as a lane changes.
function announcer(){
  const stage=$('stage'),moment=$('streetMoment')
  let last=-Infinity,timer
  moment.onanimationend=()=>moment.classList.remove('play')
  return place=>{
    clearTimeout(timer)
    moment.classList.remove('play')
    timer=setTimeout(()=>{
      if(stage.classList.contains('welcoming')||stage.classList.contains('atlas')||performance.now()-last<20000)return
      last=performance.now()
      moment.querySelector('i').textContent=place.ne
      moment.querySelector('b').textContent=place.name
      moment.classList.add('play')
    },450)
  }
}
const $=id=>document.getElementById(id)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const art=new Map([...historic,...highlights].map(p=>[p.name,p]))
const brief={'Siddhi Lakshmi and Vatsala Durga':'Siddhi Lakshmi','Yaksheshwor and Chyasilin Mandap':'Chyasilin Mandap'}
const order=p=>{const i=famous.indexOf(p.name);return i<0?99:i}
const icons=/*city*/globalThis.POKHARA?[...pictured,...services].map(p=>({...p,icon:symbolOf(p),famous:order(p)<99})).sort((a,b)=>order(a)-order(b)):/*end*/pictured.map(p=>({...p,icon:symbolOf(p),short:brief[p.name]??art.get(p.name)?.short,famous:order(p)<99})).sort((a,b)=>order(a)-order(b))
// What stands about to be ridden: the machine, or the shape it comes closest to.
function rideSymbol(v){
  const n=String(v.kind??v.name)
  return /taxi/.test(n)?'taxi':/bus|micro/.test(n)?'bus':/truck|tipper|tanker/.test(n)?'truck':/rickshaw/.test(n)?'rickshaw':
    /cycle|mountain|roadster|vendor/.test(n)?'bicycle':v.kind?'car':'bike'
}
// The list, the cards and the names come in a script of their own (src/map-book.js), which finds
// here what it shares with the game.
const shared={areas,junctions,metres,pictured,byName,famous,best,COLUMNS,night,day,stampSymbol,chosen,tint,dayTint,kindOf,symbolOf,shops,title,base/*city*/,services/*end*/}
async function openBook(){
  const packed=await window.galliBlob('map-book')
  const code=window.DecompressionStream?await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():gunzipSync(packed)
  globalThis.galliMap=shared
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  try{return await import(url)}finally{URL.revokeObjectURL(url)}
}
const SEEN='galli-visited'
export function atlas(canvas,mini,data,index,session,{invalidate,notify,travel,tap:click}){
  const c=canvas.getContext('2d')
  const tiles=prints(data,invalidate,night),way=waypoints(index,session,invalidate,notify)
  const [west,north,east,south]=data.bounds
  let width,height,d,scale,minimum,cover,mid,flight=0
  let miniMs=0,draws=0,miniMax=0,miniOver=0,zone,streetAt,small=false
  const announce=announcer()
  let jobs,groups=[],badges=[],friends
  function setJobs(value){
    jobs=value;groups=jobGroups(value.list());badges=groups.flatMap(([,list])=>list)
  }
  // Keep the parked markers in sync with boarding and landing.
  const aircraft=[]
  function park(kind,x,z,door,roofY){
    const heli=kind==='heli'
    aircraft.push({group:'ride',name:heli?'Helicopter':'Plane',ne:heli?'हेलिकप्टर':'हवाईजहाज',at:[x,z],stop:door??[x-2,z],roofY,
      icon:heli?'heli':'airplane',fact:heli?'Climb with Space or ↑ on the touch screen. Descend with Shift or ↓.':
        'Hold W and Space down the runway to lift off. On touch, push the stick forward and hold ↑.'})
  }
  function depart(item){
    const i=aircraft.findIndex(p=>p.at[0]===item.x&&p.at[1]===item.z)
    if(i>=0)aircraft.splice(i,1)
  }
  /*city*/if(globalThis.POKHARA)for(const [kind,x,z] of [['heli',202,620],['heli',749,1367],['heli',2985,-317],['plane',4520,2520]])park(kind,x,z);else{/*end*/
  aircraft.push(...spots) // games: they stand among the rides on the maps
  park('heli',-180,256);park('heli',680,650);park('heli',4955,505);park('plane',4935,555)/*city*/}/*end*/
  // Places you have been to. Kept here, for one collects them long before opening the map.
  let visited=new Set()
  try{visited=new Set(JSON.parse(localStorage.getItem(SEEN))??[])}catch{}
  function visit(pos){
    let news=false
    for(const p of pictured){
      if(visited.has(p.name))continue
      const reach=Math.max(28,Math.min(75,p.radius??16))
      if(Math.abs(p.at[0]-pos[0])>reach||Math.abs(p.at[1]-pos[1])>reach||length(p.at,pos)>reach)continue
      visited.add(p.name);news=true
    }
    if(news)try{localStorage.setItem(SEEN,JSON.stringify([...visited]))}catch{}
  }
  // Until the book is here the map shows the ground, the way and you.
  let sheet=null,opening=null,wanted=null,again=0
  let guide={selected:null,blocking:false,open:false,rest(){},close(){},layout(){},toggle(tab){wanted=tab;book()}}
  const book=()=>performance.now()<again?null:opening??=openBook().then(({placeGuide,mapSheet,filters})=>{
    guide=placeGuide({data,session,rides:aircraft,visited,
      jobs:()=>jobs&&Object.assign([...jobs.list()],{groups}),
      paint:(g,p,x,y)=>paintSymbol(g,p,x,y,54),
      choose:p=>card(p,true),
      go(p){
        const {at,name}=p,stop=p.stop??way.stop(at)
        guide.rest();travel(stop,Math.atan2(at[0]-stop[0],stop[1]-at[1]),name,p.roofY)
      },
      mark(p){way.mark(p.stop??p.at,p.name);guide.rest();canvas.focus()},
      changed(){covered=null;invalidate()}})
    const shows=filters($('mapFilters'),()=>invalidate())
    sheet=mapSheet(c,{data,tiles,guide,shows,controls:['atlasNav','modes','mapZoom','mapFooter','mapFilters','placeList','placeCard','money']})
    if(!$('stage').classList.contains('atlas'))return
    reset()
    if(wanted)guide.toggle(wanted)
  }).catch(error=>{opening=null;again=performance.now()+8000;console.warn('Map list unavailable',error)})
  document.fonts.ready.then(()=>signs.repaint())
  const signs=placeSigns({data,session,places:icons/*city*/.filter(p=>p.group!=='service')/*end*/,sign,enabled:()=>$('placeSigns').checked})
  const round=minimap(mini,{data,tiles,places:icons,aircraft,jobs:()=>jobs?.state()?[]:badges,friends:()=>friends,cars:()=>near})
  const mapPt=([x,z])=>[(x-mid[0])*scale+width/2,(z-mid[1])*scale+height/2]
  const point=(x,y)=>[(x-width/2)/scale+mid[0],(y-height/2)/scale+mid[1]]
  const constrain=([x,z])=>[clamp(x,west,east),clamp(z,north,south)]
  // How much of the right and the foot of the screen the guide or card hides.
  let covered=null
  function cover_(){
    if(covered)return covered
    let r=0,b=0
    for(const id of ['placeList','placeCard']){
      const q=$(id).getBoundingClientRect()
      if(!q.width)continue
      if(q.width<width*.8)r=Math.max(r,width-q.left)
      else b=Math.max(b,height-q.top)
    }
    return covered={r,b}
  }
  // Fill the screen with the valley; a margin of hills shows only when pulled out further.
  function settle([x,z]){
    const {r,b}=cover_(),hw=width/2/scale,hh=height/2/scale
    const inside=(v,lo,hi)=>lo>hi?(lo+hi)/2:clamp(v,lo,hi)
    return [inside(x+r/2/scale,west+hw,east-hw+r/scale),inside(z+b/2/scale,north+hh,south-hh+b/scale)]
  }
  function glide(at,to){
    cancelAnimationFrame(flight)
    const {r,b}=cover_(),end=[at[0]+r/2/to,at[1]+b/2/to],from=mid.slice(),was=scale
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){scale=to;mid=end;invalidate();return}
    const start=performance.now()
    const step=now=>{
      const t=clamp((now-start)/550,0,1),e=t*t*(3-2*t)
      scale=was*(to/was)**e
      mid=[from[0]+(end[0]-from[0])*e,from[1]+(end[1]-from[1])*e]
      invalidate()
      if(t<1)flight=requestAnimationFrame(step)
    }
    flight=requestAnimationFrame(step)
  }
  function resize(w,h){
    const fitted=scale===minimum
    width=w;height=h;d=Math.min(devicePixelRatio,2);small=w<741||h<510
    minimum=Math.min((w-34)/(east-west),(h-(small?112:96))/(south-north))
    cover=Math.max(w/(east-west),h/(south-north));covered=null
    scale=fitted?minimum:Math.max(scale,minimum)
    mid??=session.state().pos.slice()
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0)
    resizeMini();signs.resize(w,h)
    if($('stage').classList.contains('atlas')){guide.selected?guide.layout():guide.rest();covered=null}
  }
  const resizeMini=()=>{miniAt=-Infinity;round.resize(d)}
  function zoom(delta,x=width/2,y=height/2){
    cancelAnimationFrame(flight)
    const before=point(x,y)
    scale=clamp(scale*delta,Math.min(scale,minimum),9/d)
    const after=point(x,y)
    mid=constrain([mid[0]+before[0]-after[0],mid[1]+before[1]-after[1]])
    invalidate()
  }
  function pan(dx,dy){cancelAnimationFrame(flight);mid=constrain([mid[0]-dx/scale,mid[1]-dy/scale]);invalidate()}
  function reset(){
    cancelAnimationFrame(flight)
    if(jobs)setJobs(jobs)
    guide.rest();covered=null
    scale=Math.max(minimum,cover,Math.min(width,height)/6500)
    mid=settle(session.state().pos)
    invalidate()
  }
  function close(){
    if(guide.selected)guide.close()
    else if($('stage').classList.contains('atlas'))guide.rest()
    invalidate()
  }
  function card(p,focus=false){
    guide.detail(p);covered=null
    if(focus){
      let to=Math.max(scale,p.group==='area'?.2:.55)
      if(p.box){
        const [x0,z0,x1,z1]=p.box,{r,b}=cover_()
        to=clamp(Math.min((width-r)*.7/Math.max(1,x1-x0),(height-b)*.55/Math.max(1,z1-z0)),cover,2.2)
      }
      glide(p.box?[(p.box[0]+p.box[2])/2,(p.box[1]+p.box[3])/2]:p.at,Math.min(to,9/d))
    }
    invalidate()
  }
  $('placesBtn').onclick=()=>guide.toggle('places')
  $('jobsBtn').onclick=()=>guide.toggle('jobs')
  $('zoomIn').onclick=()=>zoom(2);$('zoomOut').onclick=()=>zoom(.5)
  $('me').onclick=()=>{guide.rest();covered=null;glide(session.state().pos,1.15)}
  $('valley').onclick=()=>{
    guide.rest();covered=null
    const {r,b}=cover_(),to=Math.min((width-r-24)/(east-west),(height-b-110)/(south-north))
    glide([(west+east)/2,(north+south)/2],Math.max(minimum*.5,to))
  }
  round.turn=$('turnMap').checked
  $('turnMap').onchange=()=>{round.turn=$('turnMap').checked;invalidate()}
  // The name of whatever the mouse rests on.
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!e.buttons&&$('stage').classList.contains('atlas')&&sheet?.point(e.offsetX,e.offsetY))invalidate()})
  $('unmark').onclick=()=>{way.clear();canvas.focus()}
  function tap(x,y){
    if(guide.blocking){close();return}
    const hit=sheet?.targets.find(([u,v,w,h])=>Math.abs(u-x)<=w&&Math.abs(v-y)<=h)
    click?.()
    if(hit){card(hit[4],true);return}
    const [u,v]=point(x,y)
    if(margin(data,u,v)>=30)way.mark([u,v])
  }
  function drawMap(s,world){
    const hour=world?.clock().hour??12,light=hour>5.8&&hour<18.3
    s.goalSymbol=goalSymbol(s)
    if(sheet)sheet.draw(s,{width,height,d,scale,mid,small,light},{places:icons,jobs:badges,rides:aircraft,friends})
    else{
      book()
      tiles.ink=light?day:night
      c.fillStyle=tiles.ink.beyond;c.fillRect(0,0,width,height)
      tiles.paint(c,width/2,height/2,mid,scale,width/2,height/2,d)
      stampSymbol(c,'marker',...mapPt(s.pos),27,d,light?'#17110e':'#fff',2.5)
    }
    const clearable=!!s.waypoint&&!s.taskTarget
    if($('unmark').hidden===clearable)$('unmark').hidden=!clearable
    const copy=s.waypoint?s.label+', '+(s.routing?'finding the way':metres(s.distance)):'Tap a street to mark a route'
    if($('mapReadout').textContent!==copy)$('mapReadout').textContent=copy
  }
  // The prop store exposes a short-range pickup query. Sweep a few samples
  // each frame and retain only vehicles still at the same spot.
  const rides=new Map(),near=[]
  const sweep=Array.from({length:361},(_,i)=>[i%19-9,Math.floor(i/19)-9])
    .sort(([x,y],[u,v])=>x*x+y*y-u*u-v*v)
  let cursor=0,round4=0
  function vehicles(world,s){
    near.length=0
    if(!world?.bike||s.ride)return
    for(let n=0;n<6;n++){
      const [x,z]=sweep[cursor++%sweep.length]
      const v=world.bike(s.pos[0]+x*2.6,s.pos[1]+z*2.6)
      if(v&&v.name!=='heli'&&v.name!=='plane'&&!rides.has(v))rides.set(v,{id:rideSymbol(v),at:[v.x,v.z]})
    }
    // Four of them are asked for again in each picture; the question walks all cars and stands.
    const groups=Math.ceil(rides.size/4),group=round4++%(groups||1)
    let i=0
    for(const [v,mark] of rides){
      const ask=i++%groups===group
      if(Math.hypot(v.x-s.pos[0],v.z-s.pos[1])>35||ask&&world.bike(v.x,v.z)!==v){rides.delete(v);continue}
      mark.at[0]=v.x;mark.at[1]=v.z
      near.push(mark)
    }
  }
  // The job on hand decides the symbol of the goal and fills the right-hand arc.
  const extra={health:100,progress:null},vital=$('vital')
  function goalSymbol(s){
    const job=jobs?.state()
    return job?symbolOf({job:job.kind}):s.waypoint?'marker':'delivery'
  }
  // Phones draw the round map thirty times a second at most; it keeps its picture in between.
  const thumbs=matchMedia('(pointer:coarse)').matches
  let miniAt=-Infinity,inked=true
  function miniMap(s,world){
    const now=performance.now()
    if(thumbs&&now-miniAt<28)return
    miniAt=now
    vehicles(world,s)
    const job=jobs?.state()
    s.goalSymbol=goalSymbol(s)
    extra.health=+vital.getAttribute('aria-valuenow')
    extra.progress=job?job.hold||(s.taskTarget&&job.total===1&&!s.routing?s.progress:job.progress)||0:s.waypoint?null:s.progress
    round.draw(s,world,extra)
  }
  function location(s){
    const high=s.ride?.type==='air'&&s.ride.agl>15
    if(!streetAt||length(s.pos,streetAt)>8){
      streetAt=s.pos.slice()
      if(!high)visit(s.pos)
      const nearest=group=>group.reduce((p,q)=>length(p.at,s.pos)<length(q.at,s.pos)?p:q)
      const p=nearest(icons/*city*/.filter(p=>p.group!=='service')/*end*/),area=nearest(areas)
      const [x,z]=s.pos,airport=highlights.find(h=>h.icon==='plane')
      const runway=z>-380&&z<2720&&Math.abs(x-5519.31+(z+366.99)*.4053)<145
      const next=airport&&(runway||length(airport.at,s.pos)<295)?airport:length(p.at,s.pos)<96||p.stop&&length(p.stop,s.pos)<65?p:area
      if(zone!==next){zone=next;announce(zone)}
    }
    /*city*/if(s.excursion?.phase==='rowing')return 'Phewa Lake'+(/Barahi/.test(zone.name)?' · '+zone.name:'')
    /*end*/return high||!s.street||s.street==='Old Kathmandu'||/*city*/globalThis.POKHARA&&!/[^\d\s]/.test(s.street.replace('Pokhara',''))||/*end*/s.street===zone.name?zone.name:s.street+' · '+zone.name
  }
  function draw(s,world){
    if(s.map){inked=true;drawMap(s,world);return}
    // An empty overlay stays untouched: wiping it sends a whole screen to the chip again.
    if(inked)c.clearRect(0,0,width,height)
    // In first person the dials of the machine are painted here after this (src/main.js).
    inked=!!s.ride&&world?.mode===3
    // Fetched quietly once the game is running, so the map opens complete.
    if(!opening&&draws>90&&!$('stage').classList.contains('welcoming'))book()
    const t=performance.now()
    miniMap(s,world)
    const ms=performance.now()-t
    miniMs+=ms;draws++;miniMax=Math.max(ms,miniMax);if(ms>=1)miniOver++
    for(const id of s.stamps){
      const p=data.nodes[id],dist=length(p,s.pos)
      if(dist>42)continue
      const pt=world.project(p,1.5)
      if(pt)inked=true
      if(pt)stampSymbol(c,'wonders',pt[0],pt[1],Math.round(Math.max(16,40-dist*.6)),d,'#f7b71d',2)
    }
    const goal=s.waypoint??data.nodes[s.goal]
    const named=signs.draw(c,s,world,goal)
    if(signs.count)inked=true
    if(!named&&goal&&length(goal,s.pos)<65){
      const pt=world.project(goal,4)
      if(pt&&pt[0]>64&&pt[0]<width-64&&pt[1]>55&&pt[1]<height-120){inked=true;signs.name(c,s.label,pt[0],pt[1])}
    }
  }
  function warm(){
    round.warm(session.state().pos)
  }
  return {draw,resize,resizeMini,point,mapPt,setJobs,reset,pan,zoom,tap,close,way,location,warm,book,park,depart,
    // Another view has the screen: leave nothing behind on the overlay.
    clear(){c.clearRect(0,0,width,height)},
    setFriends(view){friends=view;invalidate()},
    get panel(){return guide.blocking},
    signStats:signs.stats,
    stats:()=>({...tiles.stats(),signs:signs.stats(),lettered:sheet?.lettered??[],chosen:guide.selected?.name??null,guide:guide.open,scale,mid,miniMs:miniMs/(draws||1),miniMax,miniOver,draws,targets:(sheet?.targets??[]).map(([x,y,,,p])=>[p.name,x,y])})}
}
