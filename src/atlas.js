import {jobGroups,jobIcon} from './atlas-jobs.js'
import {prints} from './atlas-tiles.js'
import {perimeter,margin} from './survey.js'
import {areas,junctions,highlights,historic,metres} from './atlas-places.js'
import {waypoints} from './atlas-route.js'
import {length} from './navigation.js'
// The map is a woodblock print on lokta paper: ink lines, brick blocks, pale lanes.
const ink='#17110e', paper='#e9dcbc', lane='#fbf4df', gold='#f7b71d', cream='#f4ead2', red='#c9301c', blue='#10467a'
const sign="Yatra, 'Kohinoor Devanagari', 'Noto Sans Devanagari', Barlow, serif"
function poly(c,points,close=false){
  c.beginPath();let started=false
  for(const p of points){
    if(!p){started=false;continue}
    if(!started){c.moveTo(p[0],p[1]);started=true}else c.lineTo(p[0],p[1])
  }
  if(close)c.closePath()
}
function stroke(c,col,width){c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.lineWidth=width;c.stroke()}
function dot(c,x,y,r,col){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()
}
function fill(c,points,col){poly(c,points,true);c.fillStyle=col;c.fill()}
// The runner: a blue arrowhead, readable over paper, brick and the gold route.
function mark(c,x,y,r,angle){
  c.save();c.translate(x,y);c.rotate(angle)
  poly(c,[[0,-r*1.35],[r,r*.95],[0,r*.4],[-r,r*.95]],true)
  stroke(c,ink,6);stroke(c,lane,3.2);c.fillStyle=blue;c.fill()
  c.restore()
}
// A brass seal with a vermilion heart.
function stamp(c,x,y,r){
  const teeth=Array.from({length:24},(_,i)=>{
    const a=i*Math.PI/12,q=r*(i%2?1.04:1.26)
    return [x+q*Math.sin(a),y-q*Math.cos(a)]
  })
  poly(c,teeth,true);stroke(c,ink,Math.max(2,r*.3));c.fillStyle=gold;c.fill()
  dot(c,x,y,r*.74,red)
  fill(c,Array.from({length:10},(_,i)=>{
    const a=i*Math.PI/5,q=r*(i%2?.25:.62)
    return [x+q*Math.sin(a),y-q*Math.cos(a)]
  }),cream)
}
// A tiered roof for a temple, a striped awning for the bazaar.
function temple(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  const roof=(top,a,b,h)=>[[-a,top],[a,top],[b,top+h],[-b,top+h]]
  for(const shape of [[[-1,-12],[1,-12],[1,-8],[-1,-8]],roof(-8,2.5,8,4),roof(-3,4,11,5),[[-6,2],[6,2],[6,7],[-6,7]],[[-10,7],[10,7],[10,10],[-10,10]]]){
    poly(c,shape,true);stroke(c,lane,3.5)
  }
  for(const [shape,col] of [[[[-1,-12],[1,-12],[1,-8],[-1,-8]],ink],[roof(-8,2.5,8,4),red],[roof(-3,4,11,5),red],[[[-6,2],[6,2],[6,7],[-6,7]],ink],[[[-10,7],[10,7],[10,10],[-10,10]],ink]])fill(c,shape,col)
  c.restore()
}
function halo(c,text,x,y,col=ink,width=4){
  c.lineJoin='round';c.strokeStyle=paper;c.lineWidth=width;c.strokeText(text,x,y)
  c.fillStyle=col;c.fillText(text,x,y)
}
function tag(c,x,y,text,active=false,size=14){
  c.font=`${size}px ${sign}`;c.textAlign='center';c.textBaseline='middle'
  const w=c.measureText(text).width+20,h=size+13
  const box=(i)=>{c.beginPath();c.rect(x-w/2+i,y-h/2+i,w-i*2,h-i*2)}
  c.fillStyle=ink;c.fillRect(x-w/2+3,y-h/2+3,w,h)
  box(0);c.fillStyle=active?red:ink;c.fill();stroke(c,ink,2)
  box(3);c.strokeStyle=gold;c.lineWidth=1.3;c.stroke()
  c.fillStyle=cream;c.fillText(text,x,y+1.5)
  c.textBaseline='alphabetic'
  return w
}
// Only announce a change of place. The small street strip can update
// independently as often as a lane changes.
function announcer(){
  const stage=$('stage'),moment=$('streetMoment')
  let last=-Infinity,timer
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
// Two passes of the same cut: a pale keyline and then the black plate.
const blocks={
  garden:['M-10 11V8H-2V4C-14 7-14-4-8-6C-6-16 6-16 8-6C14-4 14 7 2 4V8H10V11Z','M-1 6V0L-6-5L-1-3V-9H1V-3L6-5L1 0V6Z','M-8 8H8V10H-8Z'],
  mandala:['M-10-10H10V10H-10Z','M0-9Q4-6 3-3Q6-4 9 0Q6 4 3 3Q4 6 0 9Q-4 6-3 3Q-6 4-9 0Q-6-4-3-3Q-4-6 0-9Z','M0-5L5 0L0 5L-5 0Z'],
  heli:['M-13-2L-11-6L-9-2L-5-1L-3-5H0V-7H-10V-9H11V-7H2V-5H7L12 0V4L8 6H6V8H10V10H-6V8H-3V5L-6 2L-13 0Z','M2-3H6L9 1H2ZM-1 6H4V8H-1Z','M-5 0H0V3H-3Z'],
  stupa:['M-12 10H12V7H10Q10 0 4-2V-6H2L0-14L-2-6H-4V-2Q-10 0-10 7H-12Z','M-8 6Q-7-1 0-1Q7-1 8 6Z','M-3-5H3V-2H-3Z'],
  clock:['M-8 11H8V8H5V-5H7L0-13L-7-5H-5V8H-8Z','M-3 0A3 3 0 1 1 3 0A3 3 0 1 1-3 0','M0-12L6-6H-6ZM-1-2H0V0H2V1H-1Z'],
  tower:['M-7 11H7V8H5L4-6H6V-8H4L0-14L-4-8H-6V-6H-4L-5 8H-7Z','M-3 8L-2-6H2L3 8Z','M-3-7H3V-5H-3ZM-3 1H3V3H-3Z'],
  stadium:['M-13-2C-13-11 13-11 13-2L10 6Q0 12-10 6Z','M-11-2C-11-8 11-8 11-2C11 4-11 4-11-2','M-7-1Q0-6 7-1Q0 2-7-1'],
  palace:['M-13 10H13V7H11V-3H13L0-11L-13-3H-11V7H-13Z','M-9-2H-6V7H-9ZM-4-2H-1V7H-4ZM1-2H4V7H1ZM6-2H9V7H6Z','M-9-4L0-9L9-4Z'],
  plane:['M-2-12Q0-16 2-12L3-4L12 2V5L2 2L1 8L5 11V13L0 12L-5 13V11L-1 8L-2 2L-12 5V2L-3-4Z','M-1-9H1V5H-1Z','M-5 11L0 8L5 11Z']
}
for(const k in blocks)blocks[k]=blocks[k].map(d=>new Path2D(d))
blocks.airplane=blocks.plane
function symbol(c,type,x,y,s){
  if(!blocks[type])return temple(c,x,y,s)
  c.save();c.translate(x,y);c.scale(s,s)
  if(type==='plane'||type==='airplane')c.rotate(.38)
  const [body,light,accent]=blocks[type]
  c.lineJoin='round';c.lineWidth=3.5;c.strokeStyle=lane;c.stroke(body)
  c.fillStyle=type==='heli'||type==='airplane'?blue:ink;c.fill(body);c.fillStyle=lane;c.fill(light);c.fillStyle=red;c.fill(accent)
  c.restore()
}
const $=id=>document.getElementById(id)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const icons=[...highlights,...historic]
export function atlas(canvas,mini,data,index,session,{invalidate,notify,travel}){
  const c=canvas.getContext('2d'),m=mini.getContext('2d')
  const tiles=prints(data,invalidate),way=waypoints(index,session,invalidate,notify)
  const [west,north,east,south]=data.bounds
  let width,height,mw,mh,d,scale,minimum,mid,targets=[],rotates=false,selected=null
  let miniMs=0,draws=0,miniMax=0,miniOver=0,zone,streetAt,small=false
  const announce=announcer()
  let jobs,groups=[],badges=[],origin,friends
  function setJobs(value){
    jobs=value;groups=jobGroups(value.list());badges=groups.flatMap(([,list])=>list)
  }
  // Keep the parked markers in sync with boarding and landing.
  const aircraft=[]
  function park(kind,x,z){
    const heli=kind==='heli'
    aircraft.push({name:heli?'Helicopter':'Plane',ne:heli?'हेलिकप्टर':'हवाईजहाज',at:[x,z],stop:[x-2,z],
      icon:heli?'heli':'airplane',fact:'Board here to fly. Use Space to climb and Shift to descend.'})
  }
  function depart(item){
    const i=aircraft.findIndex(p=>p.at[0]===item.x&&p.at[1]===item.z)
    if(i>=0)aircraft.splice(i,1)
  }
  park('heli',-180,256);park('heli',680,650);park('heli',4955,505);park('plane',4935,555)
  const mapPt=([x,z])=>[(x-mid[0])*scale+width/2,(z-mid[1])*scale+height/2]
  const point=(x,y)=>[(x-width/2)/scale+mid[0],(y-height/2)/scale+mid[1]]
  const constrain=([x,z])=>[clamp(x,west,east),clamp(z,north,south)]
  function resize(w,h){
    const fitted=scale===minimum
    width=w;height=h;d=Math.min(devicePixelRatio,2);small=w<741||h<510
    minimum=Math.min((w-34)/(east-west),(h-(small?112:96))/(south-north))
    scale=fitted?minimum:Math.max(scale,minimum)
    mid??=session.state().pos.slice()
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0)
    resizeMini()
  }
  function resizeMini(){
    mw=mini.clientWidth||mw||150;mh=mini.clientHeight||mh||168
    mini.width=Math.round(mw*d);mini.height=Math.round(mh*d);m.setTransform(d,0,0,d,0,0)
  }
  function zoom(delta,x=width/2,y=height/2){
    const before=point(x,y)
    scale=clamp(scale*delta,minimum,9/d)
    const after=point(x,y)
    mid=constrain([mid[0]+before[0]-after[0],mid[1]+before[1]-after[1]])
    invalidate()
  }
  function pan(dx,dy){mid=constrain([mid[0]-dx/scale,mid[1]-dy/scale]);invalidate()}
  function reset(){
    mid=session.state().pos.slice()
    if(jobs)setJobs(jobs)
    scale=Math.max(minimum,Math.min(width,height)/11200)
    close()
  }
  function close(){
    selected=null
    $('placeCard').hidden=$('placeList').hidden=true
    for(const id of ['placesBtn','jobsBtn'])$(id).setAttribute('aria-expanded','false')
    invalidate()
  }
  function card(p,focus=false){
    close();selected=p
    if(focus){mid=p.at.slice();scale=Math.max(scale,.55)}
    $('placeName').textContent=p.name;$('placeNe').textContent=p.ne
    $('travel').textContent=p.friend?'Go to friend':'Go there'
    $('placeNe').lang=p.job?'en':'ne'
    if(p.job)$('placeFact').textContent=[p.detail,p.fact,p.record].filter(Boolean).join(' · ')
    else if(p.fact)$('placeFact').textContent=p.fact
    else{
      const near=highlights.reduce((a,b)=>length(a.at,p.at)<length(b.at,p.at)?a:b)
      $('placeFact').textContent=near.name+' is '+metres(length(near.at,p.at))+' from here as the crow flies.'
    }
    $('placeDistance').textContent=metres(length(session.state().pos,p.at))+' away'
    $('placeCard').hidden=false;$('travel').focus({preventScroll:true})
    invalidate()
  }
  function list(entries){
    const pos=session.state().pos,box=$('placeList')
    box.replaceChildren()
    for(const [title,group] of entries){
      const head=document.createElement('h3');head.textContent=title;box.append(head)
      for(const p of [...group].sort((a,b)=>length(a.at,pos)-length(b.at,pos))){
        const btn=document.createElement('button'),name=document.createElement('span'),distance=document.createElement('small')
        if(p.icon||p.job){
          const art=document.createElement('canvas');art.width=art.height=56
          if(p.job)jobIcon(art.getContext('2d'),p,28,28,24)
          else symbol(art.getContext('2d'),p.icon,28,28,1.7)
          btn.append(art)
        }
        name.textContent=p.name;distance.textContent=metres(length(pos,p.at))
        if(p.job){
          const sub=document.createElement('small')
          sub.textContent=(p.record?p.record+' · ':'')+p.ne
          name.append(sub)
        }
        btn.append(name,distance);btn.onclick=()=>card(p,true);box.append(btn)
      }
    }
  }
  function toggle(id,entries){
    const open=$('placeList').hidden||origin!==id
    close();origin=id
    if(open){
      list(entries);$('placeList').hidden=false;$('placeList').scrollTop=0
      $(id).setAttribute('aria-expanded','true')
    }
  }
  $('placesBtn').onclick=()=>{
    const album=jobs?.list().find(m=>m.id==='wonders')
    const pages=highlights.map(p=>{
      const page=album?.steps.find(t=>t.name===p.name)
      return page?{...p,name:(page.done?'✓ ':'')+p.name,fact:page.fact}:p
    })
    toggle('placesBtn',[['Place album · '+(album?.score??0)+' / '+pages.length,pages],['Aircraft',aircraft],['Ring Road',junctions],['Old city & clock tower',historic],['Neighbourhoods',areas]])
  }
  $('jobsBtn').onclick=()=>toggle('jobsBtn',groups)
  $('travel').onclick=()=>{
    const {at,stop=way.stop(at),name}=selected
    close();travel(stop,Math.atan2(at[0]-stop[0],stop[1]-at[1]),name)
  }
  $('mark').onclick=()=>{way.mark(selected.stop??selected.at,selected.name);close();canvas.focus()}
  $('closeCard').onclick=()=>{close();$(origin??'placesBtn').focus()}
  $('zoomIn').onclick=()=>zoom(2);$('zoomOut').onclick=()=>zoom(.5)
  $('me').onclick=()=>{mid=session.state().pos.slice();scale=1.15;close()}
  $('valley').onclick=()=>{mid=[(west+east)/2,(north+south)/2];scale=minimum;close()}
  $('rotateMap').onclick=()=>{rotates=!rotates;$('rotateMap').setAttribute('aria-pressed',String(rotates));invalidate()}
  $('unmark').onclick=()=>{way.clear();canvas.focus()}
  function tap(x,y){
    if(selected||!$('placeList').hidden){close();return}
    const hit=targets.find(([u,v,w,h])=>Math.abs(u-x)<=w&&Math.abs(v-y)<=h)
    if(hit){card(hit[4]);return}
    const [u,v]=point(x,y)
    if(margin(data,u,v)>=30)way.mark([u,v])
  }
  function compass(x,y,r){
    dot(c,x,y,r+5,paper);c.beginPath();c.arc(x,y,r,0,Math.PI*2);stroke(c,ink,1.4)
    c.beginPath();c.arc(x,y,r+4,0,Math.PI*2);stroke(c,ink,.8)
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,long=i%2?r*.55:r*.95
      const p=(q,t)=>[x+Math.sin(t)*q,y-Math.cos(t)*q]
      fill(c,[p(long,a),p(r*.2,a+.8),[x,y]],i?ink:red)
      fill(c,[p(long,a),p(r*.2,a-.8),[x,y]],i?lane:red)
      poly(c,[p(long,a),p(r*.2,a+.8),[x,y],p(r*.2,a-.8)],true);stroke(c,ink,.8)
    }
    c.font=`14px ${sign}`;c.textAlign='center';halo(c,'उ · N',x,y-r-10)
  }
  function frame(){
    const rule=(i,w)=>{c.strokeStyle=ink;c.lineWidth=w;c.strokeRect(i,i,width-i*2,height-i*2)}
    c.strokeStyle=paper;c.lineWidth=10;c.strokeRect(5,5,width-10,height-10)
    rule(3,1);rule(8,2.5)
  }
  const measured=new Map()
  function measure(name,size){
    const key=size+name
    if(!measured.has(key)){c.font=size+'px '+sign;measured.set(key,c.measureText(name).width)}
    return measured.get(key)
  }
  function labels(s){
    targets=[]
    const taken=[],named=new Set(),size=small?12:14
    const free=(x,y,w,h)=>x>w+12&&x<width-12-w&&y>h+12&&y<height-12-h&&
      !taken.some(b=>Math.abs(b[0]-x)<w+b[2]+3&&Math.abs(b[1]-y)<h+b[3]+3)
    const reserve=(x,y,w,h,p)=>{
      taken.push([x,y,w,h])
      if(p)targets.push([x,y,w,h,p])
    }
    reserve(161,36,161,43);reserve(width-64,55,64,55)
    reserve(width-46,height-115,46,115);reserve(70,height-108,70,108)
    reserve(width/2,height-35,Math.min(155,width/2),35)
    reserve(...mapPt(s.pos),12,12)
    if(s.waypoint)reserve(...mapPt(s.waypoint),10,10)
    for(const id of s.stamps){
      const [x,y]=mapPt(data.nodes[id])
      if(scale>.35&&free(x,y,9,9)){reserve(x,y,9,9);stamp(c,x,y,7)}
    }
    c.textAlign='center';c.textBaseline='middle'
    const shown=[]
    const text=(p,x,y,gap,color)=>{
      const name=p.short??p.name,dual=scale>.17
      const w=Math.max(measure(name,size),dual?measure(p.ne,size-1):0)/2+4,h=dual?size+3:size*.6
      for(const [u,v] of [[x,y+gap+h],[x+w+gap,y],[x-w-gap,y],[x,y-gap-h]]){
        if(!free(u,v,w,h))continue
        reserve(u,v,w,h,p)
        c.font=size+'px '+sign;halo(c,name,u,v-(dual?size*.5:0)+1,color)
        if(dual){c.font=(size-1)+'px '+sign;halo(c,p.ne,u,v+size*.55+1)}
        named.add(name);break
      }
    }
    const r=scale<.075?9:scale<.35?12:15
    for(const p of scale>=.12?[...aircraft,...icons]:icons){
      const [x,y]=mapPt(p.at)
      if(!free(x,y,r,r))continue
      reserve(x,y,r,r,p);shown.push([p,x,y])
      symbol(c,p.icon,x,y,r/12)
    }
    for(const [p,x,y] of shown)text(p,x,y,r+4,aircraft.includes(p)?blue:'#8f1f14')
    // A job often starts at a landmark. Offset its badge with a short
    // leader when the foot of the building is already occupied.
    for(const p of badges){
      const [x,y]=mapPt(p.at),r=scale<.12?8:11
      if(x<0||x>width||y<0||y>height)continue
      for(const [dx,dy] of [[0,0],[24,-19],[-24,19],[23,23],[-23,-23]]){
        const u=x+dx,v=y+dy
        if(!free(u,v,r,r))continue
        if(dx&&scale<.18)break
        if(dx){poly(c,[[x,y],[u,v]]);stroke(c,'#145844',1.4)}
        reserve(u,v,r,r,p);jobIcon(c,p,u,v,r)
        if(scale>.52)text(p,u,v,r+4,'#145844')
        break
      }
    }
    for(const p of [...junctions,...areas]){
      if(named.has(p.short??p.name)&&(!p.short&&scale<.4))continue
      const [x,y]=mapPt(p.at)
      if(!free(x,y,5,5))continue
      if(p.junction){dot(c,x,y,5,ink);dot(c,x,y,3,gold)}
      else {dot(c,x,y,3.7,lane);dot(c,x,y,2.5,red)}
      reserve(x,y,6,6,p)
      text(p,x,y,9,ink)
    }
    // Letter straight runs of a road. No O(n²) scan across a long way.
    if(scale<.115)return
    const box=[...point(0,0),...point(width,height)]
    let quota=scale<.5?95:180
    const roadSize=small?11:12
    for(const group of scale>.55?['major','named']:['major']){
      for(const road of tiles.nearby(group,...box)){
        if(!road.name||!road.open||named.has(road.name)||road.extent*scale<46)continue
        if(--quota<0)return
        const w=measure(road.name,roadSize)/2
        if(w>118||w*2>road.extent*scale)continue
        const ids=road.ids
        let a=mapPt(data.nodes[ids[0]]),angle
        for(let i=1;i<ids.length;i++){
          const b=mapPt(data.nodes[ids[i]]),dx=b[0]-a[0],dy=b[1]-a[1],dir=Math.atan2(dy,dx)
          if(angle!=null&&Math.abs(Math.sin(dir-angle))*Math.hypot(dx,dy)>6){
            a=mapPt(data.nodes[ids[i-1]]);angle=null;continue
          }
          angle??=dir
          if(Math.hypot(dx,dy)<w*2)continue
          const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5,u=Math.abs(Math.cos(dir))*w+7,v=Math.abs(Math.sin(dir))*w+7
          if(free(x,y,u,v)){
            reserve(x,y,u,v);named.add(road.name)
            c.save();c.translate(x,y);c.rotate(dx<0?dir+Math.PI:dir)
            c.font=roadSize+'px '+sign;halo(c,road.name,0,1,ink,3);c.restore();break
          }
          a=b;angle=null
        }
      }
    }
  }
  function path(ctx,s,project,limit=Infinity){
    if(s.routing||s.airTarget)return
    ctx.beginPath();ctx.moveTo(...project(s.pos));ctx.lineTo(...project(s.rail))
    let i=s.front
    while(i!==-1){
      const p=data.nodes[i]
      ctx.lineTo(...project(p))
      if(length(s.pos,p)>limit)break
      i=s.field.next[i]
    }
    if(s.waypoint&&i===-1)ctx.lineTo(...project(s.waypoint))
    stroke(ctx,ink,ctx===m?6:8);stroke(ctx,gold,ctx===m?3.5:5)
  }
  function drawMap(s){
    c.fillStyle='#d9c79f';c.fillRect(0,0,width,height)
    const [x,y]=mapPt([west,north])
    const outline=new Path2D()
    for(const p of perimeter(data))outline.lineTo(...mapPt(p))
    outline.closePath()
    c.fillStyle=paper;c.fill(outline)
    tiles.paint(c,width/2,height/2,mid,scale,width/2,height/2,d)
    c.strokeStyle='#73593f';c.lineWidth=1;c.stroke(outline)
    // A printer's title and key in the margin of the full valley plate.
    const [join,top]=mapPt(data.wing)
    const inset=width-join>330&&join>0&&top>315&&scale===minimum
    if((inset||x>258&&width>740||y>198)&&!selected){
      c.save()
      const side=x>258&&width>740
      const u=inset?(join+width-68)/2:side?Math.min(x/2,192):width/2,v=inset?top*.36:side?height*.39:y*.64
      c.translate(u,v);c.textAlign='center';c.textBaseline='middle'
      c.fillStyle='#902917';c.font='24px '+sign;c.fillText('काठमाडौँ उपत्यका',0,-18)
      c.fillStyle=ink;c.font='22px '+sign;c.fillText('Kathmandu Valley',0,12)
      c.fillRect(-91,33,182,1);c.fillRect(-73,37,146,1)
      if(inset||side&&height>560){
        const row=(label,y)=>{c.textAlign='left';c.font='15px '+sign;c.fillStyle=ink;c.fillText(label,-35,y)}
        symbol(c,'pagoda',-62,70,.9);row('Landmark',70)
        dot(c,-62,101,6,ink);dot(c,-62,101,4,gold);row('Ring Road junction',101)
        poly(c,[[-74,132],[-50,132]]);stroke(c,ink,7);stroke(c,gold,4);row('Your route',132)
        mark(c,-62,165,7,.35);row('You',165)
      }
      c.restore()
    }
    path(c,s,mapPt)
    labels(s)
    if(s.waypoint){const pt=mapPt(s.waypoint);dot(c,...pt,10,ink);dot(c,...pt,8,gold);dot(c,...pt,5,red)}
    mark(c,...mapPt(s.pos),10,s.heading)
    friends?.markers(c,mapPt,width,height,targets)
    if(selected?.friend&&!friends?.has(selected))close()
    c.textBaseline='alphabetic'
    const lift=width<520?48:0
    if(height>510)compass(54,height-107-lift,small?17:22)
    c.save();c.translate(0,-lift)
    const unit=[2000,1000,500,200,100,50,20,10,5].find(v=>v*scale<=105)
    for(let i=0;i<4;i++){c.fillStyle=i%2?lane:ink;c.fillRect(26+unit*scale*i/4,height-41,unit*scale/4,5)}
    c.strokeStyle=ink;c.lineWidth=1;c.strokeRect(26,height-41,unit*scale,5)
    c.font='13px '+sign;c.textAlign='left';halo(c,metres(unit),26,height-48);c.restore()
    frame()
    const clearable=!!s.waypoint&&!s.taskTarget
    if($('unmark').hidden===clearable)$('unmark').hidden=!clearable
    const copy=s.waypoint?s.label+' · '+(s.routing?'Routing…':metres(s.distance)):'Tap a street to mark a route'
    if($('mapReadout').textContent!==copy)$('mapReadout').textContent=copy
  }
  // The prop store exposes a short-range pickup query. Sweep a few samples
  // each frame and retain only vehicles still at the same spot.
  const rides=new Set()
  const sweep=Array.from({length:361},(_,i)=>[i%19-9,Math.floor(i/19)-9])
    .sort(([x,y],[u,v])=>x*x+y*y-u*u-v*v)
  let cursor=0
  function vehicles(world,s,project){
    if(!world?.bike||s.ride)return
    for(let n=0;n<6;n++){
      const [x,z]=sweep[cursor++%sweep.length]
      const v=world.bike(s.pos[0]+x*2.6,s.pos[1]+z*2.6)
      if(v&&v.name!=='heli'&&v.name!=='plane')rides.add(v)
    }
    const taken=[]
    for(const v of rides){
      const current=world.bike(v.x,v.z)
      if(Math.hypot(v.x-s.pos[0],v.z-s.pos[1])>35||current!==v){rides.delete(v);continue}
      const [x,y]=project([v.x,v.z])
      if(taken.some(p=>Math.hypot(p[0]-x,p[1]-y)<14))continue
      taken.push([x,y])
      dot(m,x,y,8,lane);dot(m,x,y,7,blue);m.strokeStyle=lane;m.lineWidth=1.4
      if(v.kind){
        poly(m,[[x-5,y+2],[x-5,y-1],[x-3,y-1],[x-2,y-3],[x+2,y-3],[x+3,y-1],[x+5,y-1],[x+5,y+2]],true)
        stroke(m,lane,1.2)
        for(const u of [-3,3])dot(m,x+u,y+2,1.4,lane)
      }else{
        for(const u of [-3,3]){m.beginPath();m.arc(x+u,y+1,1.7,0,Math.PI*2);m.stroke()}
        poly(m,[[x-3,y+1],[x-1,y-2],[x+2,y-2],[x+3,y+1]]);stroke(m,lane,1.2)
      }
    }
  }
  function miniMap(s,world){
    const cx=mw/2,cy=mh/2,k=mw/(134+Math.min(700,Math.abs(s.speed)*9)),a=rotates?-s.heading:0
    const co=Math.cos(a),si=Math.sin(a)
    const project=([x,z])=>[cx+((x-s.pos[0])*co-(z-s.pos[1])*si)*k,cy+((z-s.pos[1])*co+(x-s.pos[0])*si)*k]
    m.fillStyle=paper;m.fillRect(0,0,mw,mh)
    m.save();m.translate(cx,cy);m.rotate(a)
    const r=Math.hypot(cx,cy)
    tiles.paint(m,0,0,s.pos,k,r,r,d,true);m.restore()
    path(m,s,project,r/k+35)
    for(const p of icons)if(length(p.at,s.pos)*k<r+8)symbol(m,p.icon,...project(p.at),.72)
    for(const p of aircraft)if(length(p.at,s.pos)*k<r+10)symbol(m,p.icon,...project(p.at),.84)
    for(const id of s.stamps)if(length(data.nodes[id],s.pos)*k<r+5)stamp(m,...project(data.nodes[id]),5)
    if(!jobs?.state())for(const p of badges)if(length(p.at,s.pos)*k<r+7)jobIcon(m,p,...project(p.at),7)
    vehicles(world,s,project)
    m.save();m.translate(cx,cy);m.rotate(s.heading+a)
    m.beginPath();m.moveTo(0,0);m.arc(0,0,34,-Math.PI/2-.5,-Math.PI/2+.5);m.closePath()
    m.fillStyle='#10467a30';m.fill();m.restore()
    mark(m,cx,cy,7,s.heading+a)
    friends?.markers(m,project,mw,mh)
    const [x,y]=project(s.waypoint??data.nodes[s.goal])
    const dx=x-cx,dy=y-cy,reach=Math.min(1,1/Math.hypot(dx/(cx-9),dy/(cy-9)))
    const gx=cx+dx*reach,gy=cy+dy*reach
    fill(m,[[gx,gy-6],[gx+6,gy],[gx,gy+6],[gx-6,gy]],red);stroke(m,ink,3.5);stroke(m,gold,1.6)
    const nx=cx+si*(cx-11),ny=cy-co*(cy-11)
    dot(m,nx,ny,8,ink)
    poly(m,[[nx-2.5,ny+3.5],[nx-2.5,ny-3.5],[nx+2.5,ny+3.5],[nx+2.5,ny-3.5]]);stroke(m,cream,1.6)
  }
  function location(s){
    if(!streetAt||length(s.pos,streetAt)>8){
      streetAt=s.pos.slice()
      const nearest=group=>group.reduce((p,q)=>length(p.at,s.pos)<length(q.at,s.pos)?p:q)
      const p=nearest(icons),area=nearest(areas)
      const [x,z]=s.pos,airport=highlights.find(h=>h.icon==='plane')
      const runway=z>-380&&z<2720&&Math.abs(x-5519.31+(z+366.99)*.4053)<145
      const next=airport&&(runway||length(airport.at,s.pos)<295)?airport:length(p.at,s.pos)<96||p.stop&&length(p.stop,s.pos)<65?p:area
      if(zone!==next){zone=next;announce(zone)}
    }
    const high=s.ride?.type==='air'&&s.ride.agl>15
    return high||!s.street||s.street==='Old Kathmandu'||s.street===zone.name?zone.name:s.street+' · '+zone.name
  }
  function draw(s,world){
    if(s.map){drawMap(s);return}
    c.clearRect(0,0,width,height)
    const t=performance.now()
    miniMap(s,world)
    const ms=performance.now()-t
    miniMs+=ms;draws++;miniMax=Math.max(ms,miniMax);if(ms>=1)miniOver++
    for(const id of s.stamps){
      const p=data.nodes[id],dist=length(p,s.pos)
      if(dist>42)continue
      const pt=world.project(p,1.5)
      if(pt)stamp(c,pt[0],pt[1],Math.max(7,18-dist*.25))
    }
    const goal=s.waypoint??data.nodes[s.goal]
    if(length(goal,s.pos)<65){
      const pt=world.project(goal,4)
      if(pt&&pt[0]>64&&pt[0]<width-64&&pt[1]>55&&pt[1]<height-120)tag(c,pt[0],pt[1],s.label,true,16)
    }
  }
  function warm(){
    const r=Math.hypot(mw,mh)/2
    tiles.paint(m,mw/2,mh/2,session.state().pos,mw/134,r,r,d,true)
  }
  return {draw,resize,resizeMini,point,mapPt,setJobs,reset,pan,zoom,tap,close,way,location,warm,park,depart,
    setFriends(view){friends=view;invalidate()},
    get panel(){return !!selected||!$('placeList').hidden},
    stats:()=>({...tiles.stats(),scale,mid,miniMs:miniMs/(draws||1),miniMax,miniOver,draws,targets:targets.map(([x,y,,,p])=>[p.name,x,y])})}
}
