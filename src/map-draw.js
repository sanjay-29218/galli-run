// Everything on the big map above the printed ground: the way, the symbols with their names,
// what you have chosen, and which kinds are shown. Names are laid out by importance and never
// cross each other, a symbol or a control.
import {perimeter} from './survey.js'
import {areas,junctions,metres} from './atlas-places.js'
import {length} from './navigation.js'
import {night,day} from './map-print.js'
import {stampSymbol,chosen as card,tint,dayTint,kindOf,symbolOf} from './symbols.js'

const $=id=>document.getElementById(id)
const sign="Yatra, 'Kohinoor Devanagari', 'Noto Sans Devanagari', Barlow, serif"
const read='DM, system-ui, sans-serif'
// What the row of symbols on the map switches on and off.
const KINDS=[['temple','temple','Temples'],['square','palace','Squares'],['market','market','Markets'],['sight','viewpoint','Sights'],
  ['job','delivery','Jobs'],['ride','heli','Rides'],['game','football','Games'],['friend','friend','Friends']]
/*city*/if(globalThis.POKHARA){KINDS.splice(-2,1);KINDS.splice(1,1,['service','hospital','Services'])}
/*end*/const STORE='galli-map-hidden'
export function filters(box,changed){
  let hidden=new Set()
  try{hidden=new Set(JSON.parse(localStorage.getItem(STORE))??[])}catch{}
  for(const [key,icon,name] of KINDS){
    const b=document.createElement('button');b.type='button';b.dataset.kind=key
    b.innerHTML=`<svg style="color:${tint[kindOf(icon)]}" aria-hidden="true"><use href="#s-${icon}"/></svg><span>${name}</span>`
    const state=()=>b.setAttribute('aria-pressed',String(!hidden.has(key)))
    b.onclick=()=>{
      hidden.has(key)?hidden.delete(key):hidden.add(key);state();changed()
      try{localStorage.setItem(STORE,JSON.stringify([...hidden]))}catch{}
    }
    state();box.append(b)
  }
  return p=>!hidden.has(p.job?'job':p.group)
}

export function mapSheet(c,{data,tiles,guide,shows,controls}){
  const outline=new Path2D(),[west,north]=data.bounds
  for(const p of perimeter(data))outline.lineTo(...p)
  outline.closePath()
  const measured=new Map()
  let targets=[],lettered=[],taken=[],lines=[],hover=null,view,look
  const at=([x,z])=>[(x-view.mid[0])*view.scale+view.width/2,(z-view.mid[1])*view.scale+view.height/2]
  function measure(text,font){
    const key=font+text
    let w=measured.get(key)
    if(w==null){c.font=font;measured.set(key,w=c.measureText(text).width)}
    return w
  }
  const free=(x,y,w,h)=>x>w+8&&x<view.width-8-w&&y>h+8&&y<view.height-8-h&&
    !taken.some(b=>Math.abs(b[0]-x)<w+b[2]+2&&Math.abs(b[1]-y)<h+b[3]+2)
  const clear=(x,y,w,h)=>free(x,y,w,h)&&!lines.some(q=>Math.abs(q[0]-x)<w+3&&Math.abs(q[1]-y)<h+3)
  function reserve(x,y,w,h,p){
    taken.push([x,y,w,h])
    if(p)targets.push([x,y,Math.max(w,view.small?16:w),Math.max(h,view.small?16:h),p])
  }
  function write(text,x,y,font,colour,width=4){
    c.font=font;c.lineJoin='round';c.strokeStyle=look.halo;c.lineWidth=width;c.strokeText(text,x,y)
    c.fillStyle=colour;c.fillText(text,x,y)
  }
  // A name beside its symbol, on whichever side has room; in both scripts once close enough.
  function name(p,x,y,gap,size,colour,face=sign,weight=400){
    const text=p.short??p.name,dual=view.scale>.3&&!!p.ne&&face===sign&&!p.job
    const font=`${weight} ${size}px ${face}`,second=`400 ${size-1}px ${sign}`
    const w=Math.max(measure(text,font),dual?measure(p.ne,second):0)/2+3,h=dual?size+2:size*.58
    for(const [u,v] of [[x,y+gap+h],[x+w+gap,y],[x-w-gap,y],[x,y-gap-h]]){
      if(!clear(u,v,w,h))continue
      reserve(u,v,w,h,p);lettered.push([p.name,u,v,w,h])
      if(dual)write(p.ne,u,v-size*.52,second,look.deva)
      write(text,u,v+(dual?size*.56:1),font,colour)
      return true
    }
  }
  function symbol(p,x,y,size){
    const id=symbolOf(p),colour=p.locked?look.tint.faint:look.tint[kindOf(id)]
    reserve(x,y,size*.5,size*.5,p)
    stampSymbol(c,id,x,y,size,view.d,colour,2,look.tint.night)
    // A small tika on what you have already seen.
    if(guide.has(p.name)){
      c.beginPath();c.arc(x+size*.46,y-size*.42,3.6,0,Math.PI*2);c.fillStyle='#c9301c';c.fill()
      c.strokeStyle=look.tint.night;c.lineWidth=1.3;c.stroke()
    }
  }
  function along(points){
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-y)/9)
      if(Math.max(x,u)<0||Math.min(x,u)>view.width||Math.max(y,v)<0||Math.min(y,v)>view.height)continue
      for(let k=0;k<=n;k++)lines.push([x+(u-x)*k/n,y+(v-y)*k/n])
    }
  }
  function ribbon(points){
    along(points)
    c.beginPath();points.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p))
    c.lineJoin=c.lineCap='round'
    c.strokeStyle='#17110ee0';c.lineWidth=9;c.stroke();c.strokeStyle='#f7b71d';c.lineWidth=5.5;c.stroke()
  }
  function way(s){
    if(s.routing||s.airTarget||s.front==null)return
    const points=[at(s.pos),at(s.rail)]
    for(let i=s.front;i!==-1;i=s.field.next[i])points.push(at(data.nodes[i]))
    if(s.waypoint)points.push(at(s.waypoint))
    ribbon(points)
  }
  // Names along straight runs of a road.
  function roads(named){
    const {width,height,scale,small}=view
    if(scale<.13)return
    const box=[(0-width/2)/scale+view.mid[0],(0-height/2)/scale+view.mid[1],(width/2)/scale+view.mid[0],(height/2)/scale+view.mid[1]]
    const font=`600 ${small?11:12}px ${read}`
    let quota=scale<.5?60:160
    for(const group of scale>.55?['major','named']:['major'])for(const road of tiles.nearby(group,...box)){
      if(!road.name||!road.open||named.has(road.name)||road.extent*scale<60)continue
      if(--quota<0)return
      const w=measure(road.name,font)/2,ids=road.ids
      if(w>118||w*2>road.extent*scale)continue
      let a=at(data.nodes[ids[0]]),angle=null
      for(let i=1;i<ids.length;i++){
        const b=at(data.nodes[ids[i]]),dx=b[0]-a[0],dy=b[1]-a[1],dir=Math.atan2(dy,dx)
        if(angle!=null&&Math.abs(Math.sin(dir-angle))*Math.hypot(dx,dy)>6){a=at(data.nodes[ids[i-1]]);angle=null;continue}
        angle??=dir
        if(Math.hypot(dx,dy)<w*2)continue
        const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,u=Math.abs(Math.cos(dir))*w+7,v=Math.abs(Math.sin(dir))*w+7
        if(clear(x,y,u,v)){
          reserve(x,y,u,v);named.add(road.name);lettered.push([road.name,x,y,u,v])
          c.save();c.translate(x,y);c.rotate(dx<0?dir+Math.PI:dir);write(road.name,0,.5,font,look.road,3);c.restore();break
        }
        a=b;angle=null
      }
    }
  }
  function names(s,{places,jobs,rides}){
    const {scale,small,width,height}=view,named=new Set(),size=small?14:16
    const inside=(x,y)=>x>-20&&x<width+20&&y>-20&&y<height+20
    const picked=guide.selected
    const show=p=>p!==picked&&p.name!==picked?.name&&shows(p)
    // The famous ones first, each with its name before the next takes room.
    const big=scale<.075?19:small?23:26
    for(const p of places){
      if(!p.famous||!show(p))continue
      const [x,y]=at(p.at)
      if(!inside(x,y)||!free(x,y,big*.5,big*.5))continue
      symbol(p,x,y,big);if(name(p,x,y,big*.5+4,size,look.name))named.add(p.name)
    }
    const rest=[],r=scale<.12?14:scale<.3?17:21
    if(scale>.075)for(const p of [...jobs,...rides]){
      if(!show(p))continue
      const [x,y]=at(p.at)
      if(!inside(x,y)||!free(x,y,r*.55,r*.55))continue
      symbol(p,x,y,r+2);rest.push([p,x,y,r+2])
    }
    for(const p of places){
      if(p.famous||!show(p))continue
      const [x,y]=at(p.at)
      if(!inside(x,y)||!free(x,y,r*.5,r*.5))continue
      // Pulled far out the lesser places are only dots; they open all the same.
      if(scale<.1){
        c.beginPath();c.arc(x,y,2.6,0,Math.PI*2);c.fillStyle=look.tint.place;c.fill();reserve(x,y,5,5,p);continue
      }
      symbol(p,x,y,r);rest.push([p,x,y,r])
    }
    // Quarters come before the lesser places, so the map can be read from far away.
    for(const p of [...areas,...junctions]){
      const [x,y]=at(p.at),text=p.short??p.name
      if(named.has(text)||scale<(p.junction?.12:.05)||!inside(x,y))continue
      const font=`700 ${small?12:13.5}px ${read}`,w=measure(text,font)/2+6
      if(!clear(x,y,w,9))continue
      reserve(x,y,w,9,p);named.add(text);lettered.push([text,x,y,w,9]);write(text,x,y,font,look.area,3.5)
    }
    if(scale>.24)for(const [p,x,y,k] of rest)name(p,x,y,k*.5+4,size-2,p.job||p.group==='ride'?look.tint[kindOf(symbolOf(p))]:look.name)
    roads(named)
    // Whatever the pointer rests on says its name, when the map had no room for it.
    if(hover&&!lettered.some(q=>q[0]===hover.name)){
      const [x,y]=at(hover.at),font=`400 17px ${sign}`,w=measure(hover.name,font)/2+11
      const u=Math.max(w+6,Math.min(width-w-6,x)),v=y>70?y-32:y+32
      c.beginPath();c.roundRect(u-w,v-15,w*2,30,3);c.fillStyle='#17110e';c.fill();c.strokeStyle='#c49a4a';c.lineWidth=2;c.stroke()
      c.font=font;c.fillStyle='#f4ead2';c.fillText(hover.name,u,v+1.5)
    }
  }
  function scaleBar(){
    const unit=[5000,2000,1000,500,200,100,50,20,10,5].find(v=>v*view.scale<=110)??5,w=unit*view.scale
    const q=$('mapFilters')?.getBoundingClientRect(),x=(q?.width?q.left:26)+w/2,y=(q?.width?q.top:view.height-40)-14
    write(metres(unit),x,y-9,`800 14px Barlow, ${read}`,look.name,3)
    c.fillStyle=look.halo;c.fillRect(x-w/2-1.5,y-1.5,w+3,6);c.fillStyle=look.name;c.fillRect(x-w/2,y,w,3)
  }
  function draw(s,v,things){
    view=v;tiles.ink=v.light?day:night
    look=v.light?{tint:dayTint,halo:'#fbf4e2e8',name:'#2a1912',deva:'#8f1f14',area:'#5c4730',road:'#6b533b'}
      :{tint,halo:'#1d1511e8',name:'#f4ead2',deva:'#f7b71d',area:'#c0ae93',road:'#d9c9a9'}
    targets=[];lettered=[];taken=[];lines=[]
    c.fillStyle=tiles.ink.beyond;c.fillRect(0,0,v.width,v.height)
    c.save();c.translate(v.width/2,v.height/2);c.scale(v.scale,v.scale);c.translate(-v.mid[0],-v.mid[1])
    c.fillStyle=tiles.ink.ground;c.fill(outline);c.restore()
    tiles.paint(c,v.width/2,v.height/2,v.mid,v.scale,v.width/2,v.height/2,v.d)
    c.textAlign='center';c.textBaseline='middle'
    for(const id of controls){
      const q=$(id)?.getBoundingClientRect()
      if(q?.width&&q.height)reserve(q.left+q.width/2,q.top+q.height/2,q.width/2,q.height/2)
    }
    const picked=guide.selected
    if(picked?.ways)for(const ids of picked.ways)ribbon(ids.map(id=>at(data.nodes[id])))
    way(s)
    const goal=picked&&!picked.ways?picked.at:null,mark=s.waypoint??data.nodes[s.goal]
    reserve(...at(s.pos),13,13)
    if(goal)reserve(...at(goal),22,22,picked)
    if(mark)reserve(...at(mark),17,17)
    things.friends?.markers(c,at,v.width,v.height,targets)
    names(s,things)
    if(mark&&!(goal&&length(goal,mark)*v.scale<30))card(c,s.goalSymbol??'marker',...at(mark),30,v.d)
    if(goal){card(c,symbolOf(picked),...at(goal),40,v.d);name(picked,...at(goal),25,18,look.name)}
    c.save();c.translate(...at(s.pos));c.rotate(s.heading)
    stampSymbol(c,'player',0,0,27,v.d,v.light?'#17110e':'#fff',2.5,look.tint.night);c.restore()
    scaleBar()
    c.textBaseline='alphabetic'
  }
  return {draw,
    // True when the name under the pointer has changed and the map needs drawing.
    point(x,y){
      const p=targets.find(([u,v,w,h])=>Math.abs(u-x)<=w+3&&Math.abs(v-y)<=h+3)?.[4]??null
      if(p===hover)return false
      hover=p;return true
    },
    get targets(){return targets},get lettered(){return lettered}}
}
