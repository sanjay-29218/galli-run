import {length,pathTo} from './navigation.js'
// The map is a woodblock print on lokta paper: ink lines, brick blocks, pale lanes.
const ink='#17110e', paper='#e9dcbc', lane='#fbf4df', gold='#f7b71d', cream='#f4ead2', red='#c9301c', blue='#10467a'
const sign="Yatra, 'Kohinoor Devanagari', 'Noto Sans Devanagari', Barlow, serif"
const STOPS=[['Kasthamandap','काष्ठमण्डप'],['Indra Chowk','इन्द्र चोक'],['Asan','असन']]
const DEVA=Object.fromEntries(STOPS)
// Footprint centres of the hand-built temples (see landmarks/index.js).
const TEMPLES=[
  {pos:[-317.7,229],name:'Kasthamandap'},
  {pos:[-278.8,192.4],name:'Maju Dega',ne:'माजु देग',label:true},
  {pos:[-102.7,121.7],name:'Taleju',ne:'तलेजु',label:true},
  {pos:[42.1,-.4],name:'Akash Bhairav',ne:'आकाश भैरव',label:true}
]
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
function bazaar(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  poly(c,[[-9,-6],[9,-6],[11,0],[9,0],[9,9],[-9,9],[-9,0],[-11,0]],true);stroke(c,lane,3.5);c.fillStyle=ink;c.fill()
  for(let i=0;i<5;i++)fill(c,[[-9+i*3.6,-6],[-5.4+i*3.6,-6],[-4.6+i*4.4-1,0],[-11+i*4.4,0]],i%2?cream:red)
  c.fillStyle=cream;c.fillRect(-3,2,6,7)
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
function random(seed){return()=>(seed=(seed*16807)%2147483647)/2147483647}
function grain(g,x,y,w,h,count){
  const r=random(41)
  for(let i=0;i<count;i++){
    g.fillStyle=i%3?'#7a5c3012':'#fff9e840'
    g.fillRect(x+r()*w,y+r()*h,.5+r()*2.4,.4+r()*.9)
  }
}
function hatch(colour,line,wave){
  const tile=document.createElement('canvas');tile.width=tile.height=12
  const g=tile.getContext('2d')
  g.fillStyle=colour;g.fillRect(0,0,12,12);g.strokeStyle=line;g.lineWidth=1.1;g.beginPath()
  if(wave){g.moveTo(0,6);g.quadraticCurveTo(3,3,6,6);g.quadraticCurveTo(9,9,12,6)}
  else{g.moveTo(-2,14);g.lineTo(14,-2);g.moveTo(-2,2);g.lineTo(2,-2);g.moveTo(10,14);g.lineTo(14,10)}
  g.stroke();return tile
}
function prepare(data) {
  const raster=document.createElement('canvas')
  const scale=2
  raster.width=raster.height=Math.round(1440*scale)
  const g=raster.getContext('2d',{alpha:false})
  g.scale(scale,scale);g.translate(604,780)
  g.fillStyle=paper;g.fillRect(-604,-780,1440,1440)
  grain(g,-604,-780,1440,1440,26000)
  const water=g.createPattern(hatch('#9dbcb4','#10467a',true),'repeat')
  const green=g.createPattern(hatch('#c3c590','#4f6b35'),'repeat')
  for(const p of [water,green])p.setTransform(new DOMMatrix().scale(.6))
  const ring=(r,dx=0,dy=0)=>{
    g.beginPath()
    for(let j=0;j<r.length;j+=2)g.lineTo(r[j]*.1+dx,r[j+1]*.1+dy)
    g.closePath()
  }
  for(const [isWater,r] of data.shapes){ring(r);g.fillStyle=isWater?water:green;g.fill();stroke(g,ink,.7)}
  // Each block is printed twice: the ink first, a hair low and right, like a slipped woodblock.
  g.fillStyle=ink
  for(const [r] of data.buildings){ring(r,.9,1.1);g.fill()}
  for(const [r,,,type,source] of data.buildings){
    ring(r);g.fillStyle=source&&!type?'#b4553a':'#cfae78';g.fill();stroke(g,ink,.55)
  }
  const lines=data.roads.map(([w,,kind,ids,open])=>({pts:ids.map(i=>data.nodes[i]),w:Math.max(2.6,w*.92),kind,open}))
  for(const l of lines)if(l.open){poly(g,l.pts);stroke(g,ink,l.w+1.7)}
  for(const l of lines)if(l.open){poly(g,l.pts);stroke(g,l.kind===0?'#fffaea':lane,l.w)}
  g.setLineDash([2.5,3.5])
  for(const l of lines)if(!l.open){poly(g,l.pts);stroke(g,'#8f1f14',1.1)}
  g.setLineDash([])
  return {raster,scale}
}
// Named lanes, longest first, so the big streets claim their space.
function streets(data){
  const named=new Map()
  for(const [,name,,ids] of data.roads){
    if(!name)continue
    const key=name.replace(/(^|\s)[a-z]/g,m=>m.toUpperCase())
    const pts=ids.map(i=>data.nodes[i])
    const s=named.get(key)??{name:key,parts:[],total:0}
    s.parts.push(pts);s.total+=pts.reduce((sum,p,i)=>i?sum+length(p,pts[i-1]):0,0)
    named.set(key,s)
  }
  return [...named.values()].sort((a,b)=>b.total-a.total)
}
// The big painted name that crosses the screen on entering a new lane.
// main.js only writes the text, so watch it from here.
function announce(){
  const where=document.getElementById('where'),loading=document.getElementById('loading')
  const moment=document.getElementById('streetMoment')
  let shown='',wait
  const play=()=>{
    const name=where.textContent.trim()
    if(!loading.hidden||name===shown||name==='Old Kathmandu')return
    shown=name
    moment.querySelector('i').textContent=DEVA[name]??''
    moment.querySelector('b').textContent=name
    moment.classList.remove('play');void moment.offsetWidth;moment.classList.add('play')
  }
  const later=()=>{clearTimeout(wait);wait=setTimeout(play,450)}
  new MutationObserver(later).observe(where,{childList:true,subtree:true,characterData:true})
  new MutationObserver(later).observe(loading,{attributes:true,attributeFilter:['hidden']})
}
export function atlas(canvas,mini,data){
  const c=canvas.getContext('2d'), m=mini.getContext('2d')
  const {raster,scale}=prepare(data)
  const named=streets(data)
  let width,height,mw,mh,zoom=1,mid=[7,34],offset=[0,0],base=1,targets=[],latest
  announce()
  document.fonts.load(`14px Yatra`,'Aअ').then(()=>latest&&draw(...latest),()=>{})
  const mapPt=p=>[(p[0]-mid[0])*base*zoom+offset[0],(p[1]-mid[1])*base*zoom+offset[1]]
  const point=(x,y)=>[(x-offset[0])/base/zoom+mid[0],(y-offset[1])/base/zoom+mid[1]]
  function resize(w,h){
    const d=Math.min(devicePixelRatio,1.65)
    width=w;height=h
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0)
    mw=mini.clientWidth||mw||150;mh=mini.clientHeight||mh||168
    mini.width=Math.round(mw*d);mini.height=Math.round(mh*d);m.setTransform(d,0,0,d,0,0)
    refit()
  }
  function refit(){
    const small=height<510
    base=Math.max(.2,Math.min((width-56)/825,(height-(small?110:230))/552))
    offset=[width/2,height/2+(small?2:4)]
  }
  function baseMap(ctx,center,coord,k){
    ctx.save();ctx.translate(...center);ctx.scale(k,k);ctx.translate(-coord[0],-coord[1])
    ctx.drawImage(raster,-604,-780,raster.width/scale,raster.height/scale);ctx.restore()
  }
  function labels(taken){
    const size=Math.round(11+Math.min(3,zoom))
    c.font=`${size}px ${sign}`;c.textAlign='center';c.textBaseline='middle'
    const free=(x,y,r)=>x>12&&x<width-12&&y>12&&y<height-12&&!taken.some(([u,v,q])=>Math.hypot(x-u,y-v)<r+q)
    for(const street of named){
      const w=c.measureText(street.name).width
      let best
      for(const part of street.parts){
        const pts=part.map(mapPt)
        for(let i=0;i<pts.length-1;i++){
          for(let j=i+1;j<pts.length;j++){
            const [ax,ay]=pts[i],[bx,by]=pts[j],d=Math.hypot(bx-ax,by-ay)
            // Stop once the lane bends too far for straight lettering.
            if(pts.slice(i+1,j).some(([x,y])=>Math.abs((bx-ax)*(ay-y)-(ax-x)*(by-ay))/d>5))break
            if(d<w*.92||best&&d<=best.d)continue
            let a=Math.atan2(by-ay,bx-ax)
            if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI
            const x=(ax+bx)/2,y=(ay+by)/2,n=Math.ceil(w/12)
            const spots=Array.from({length:n+1},(_,k)=>{const t=(k/n-.5)*w;return [x+Math.cos(a)*t,y+Math.sin(a)*t,size*.55]})
            if(spots.every(([u,v,r])=>free(u,v,r)))best={d,a,x,y,spots}
          }
        }
      }
      if(!best)continue
      taken.push(...best.spots)
      c.save();c.translate(best.x,best.y);c.rotate(best.a);halo(c,street.name,0,1,ink,3.5);c.restore()
    }
    c.textBaseline='alphabetic'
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
  function drawMap(s,path){
    c.fillStyle=paper;c.fillRect(0,0,width,height)
    baseMap(c,offset,mid,base*zoom)
    c.setLineDash([7,6])
    poly(c,data.route.map(i=>mapPt(data.nodes[i])));stroke(c,red,2.6)
    c.setLineDash([])
    poly(c,path.map(mapPt));stroke(c,ink,9);stroke(c,gold,5)
    const short=height<510,narrow=width<741
    // Keep lettering out from under the controls.
    const taken=[]
    const reserve=(x0,y0,x1,y1)=>{for(let x=x0;x<=x1;x+=28)for(let y=y0;y<=y1;y+=28)taken.push([x,y,16])}
    reserve(0,0,narrow?140:250,short?70:200);reserve(width-270,0,width,62)
    reserve(narrow?0:width-380,height-(narrow?150:170),width,height)
    const size=narrow?13:15
    const tags=data.stops.map((id,i)=>{
      const [x,y]=mapPt(data.nodes[id])
      c.font=`${size}px ${sign}`
      const half=(c.measureText(STOPS[i][0]).width+20)/2
      const tx=Math.max(half+12,Math.min(width-half-12,x))
      let ty=y+[32,-42,-32][i]
      // Flip below the stop rather than slide under the buttons in the top corner.
      if(ty<80&&tx>width-290)ty=y+32
      for(let dx=-half+10;dx<=half-10;dx+=14)taken.push([tx+dx,ty,14])
      taken.push([x,y,13])
      return {id,i,x,y,tx,ty,active:s.goal===id}
    })
    const spots=TEMPLES.map(t=>({...t,at:mapPt(t.pos)}))
    for(const t of spots)taken.push([t.at[0],t.at[1]-2,15])
    taken.push([...mapPt(s.pos),14])
    for(const id of s.stamps)taken.push([...mapPt(data.nodes[id]),11])
    const icon=Math.max(.95,Math.min(1.7,zoom*base*1.3))
    const names=[]
    for(const t of spots){
      if(!t.label)continue
      const [x,y]=t.at
      c.font=`${size}px ${sign}`
      const half=c.measureText(t.name).width/2
      // Two lines of lettering: try below the temple, then either side, then above.
      const rows=[1,size+1]
      const place=[[x,y+22*icon],[x-half-17*icon,y-6],[x+half+17*icon,y-6],[x,y-24*icon-size]]
        .find(([u,v])=>rows.every(row=>![-half,-half/2,0,half/2,half].some(dx=>taken.some(([a,b,q])=>Math.hypot(u+dx-a,v+row-b)<q+3))))
      if(!place)continue
      names.push([t,...place])
      for(const row of rows)for(let dx=-half;dx<=half;dx+=12)taken.push([place[0]+dx,place[1]+row,9])
    }
    labels(taken)
    for(const t of spots)temple(c,...t.at,icon)
    bazaar(c,...mapPt(data.nodes[data.stops[2]]),icon)
    c.textAlign='center';c.textBaseline='middle'
    for(const [t,x,y] of names){
      c.font=`${size}px ${sign}`;halo(c,t.name,x,y,'#8f1f14')
      c.font=`${size-2}px ${sign}`;halo(c,t.ne,x,y+size,ink)
    }
    c.textBaseline='alphabetic'
    targets=[]
    for(const t of tags){
      dot(c,t.x,t.y,8,ink);dot(c,t.x,t.y,5,t.active?gold:cream)
      const w=tag(c,t.tx,t.ty,STOPS[t.i][0],t.active,size)
      targets.push([t.tx,t.ty,t.id,w/2])
    }
    for(const id of s.stamps){const [x,y]=mapPt(data.nodes[id]);stamp(c,x,y,8.5)}
    mark(c,...mapPt(s.pos),10,s.heading)
    frame()
    if(!short&&width>740){
      compass(64,height-118,25)
      const x=34,y=height-44,w=100*base*zoom
      for(let i=0;i<4;i++){c.fillStyle=i%2?lane:ink;c.fillRect(x+w*i/4,y,w/4,6)}
      c.strokeStyle=ink;c.lineWidth=1.2;c.strokeRect(x,y,w,6)
      c.font=`13px ${sign}`;c.textAlign='left';halo(c,'100 m',x,y-7)
    }else if(!short)compass(width-44,narrow?128:110,19)
  }
  function miniMap(s,path){
    const cx=mw/2,cy=mh*.56,k=mw/132
    const map=p=>[cx+(p[0]-s.pos[0])*k,cy+(p[1]-s.pos[1])*k]
    m.fillStyle=paper;m.fillRect(0,0,mw,mh)
    baseMap(m,[cx,cy],s.pos,k)
    poly(m,path.map(map));stroke(m,ink,7.5);stroke(m,gold,4.2)
    for(const t of TEMPLES)temple(m,...map(t.pos),.72)
    bazaar(m,...map(data.nodes[data.stops[2]]),.72)
    for(const id of s.stamps){const [x,y]=map(data.nodes[id]);stamp(m,x,y,5)}
    // Where the runner is looking.
    m.save();m.translate(cx,cy);m.rotate(s.heading)
    m.beginPath();m.moveTo(0,0);m.arc(0,0,34,-Math.PI/2-.5,-Math.PI/2+.5);m.closePath()
    m.fillStyle='#10467a30';m.fill();m.restore()
    mark(m,cx,cy,7,s.heading)
    // The next stop, pinned to the frame when it is out of view.
    const [x,y]=map(data.nodes[s.goal])
    const dx=x-cx,dy=y-cy,rx=mw/2-11
    const reach=Math.min(1,rx/Math.abs(dx||1),(dy<0?cy-30:mh-cy-11)/Math.abs(dy||1))
    const gx=cx+dx*reach,gy=cy+dy*reach
    fill(m,[[gx,gy-7],[gx+7,gy],[gx,gy+7],[gx-7,gy]],red);stroke(m,ink,3.5);stroke(m,gold,1.6)
    m.fillStyle=red;m.fill()
    dot(m,cx,13,9,ink);m.font=`11px ${sign}`;m.textAlign='center';m.textBaseline='middle';m.fillStyle=cream;m.fillText('N',cx,14);m.textBaseline='alphabetic'
  }
  function draw(s,world){
    latest=[s,world]
    const path=[s.pos,...pathTo(s.field,s.front).map(id=>data.nodes[id])]
    c.clearRect(0,0,width,height)
    if(s.map){drawMap(s,path);return}
    miniMap(s,path)
    for(const id of s.stamps){
      const p=data.nodes[id],d=length(p,s.pos)
      if(d>42)continue
      const pt=world.project(p,1.5)
      if(pt)stamp(c,pt[0],pt[1],Math.max(7,18-d*.25))
    }
    if(length(data.nodes[s.goal],s.pos)<65){
      const pt=world.project(data.nodes[s.goal],4)
      if(pt&&pt[0]>64&&pt[0]<width-64&&pt[1]>55&&pt[1]<height-120)tag(c,pt[0],pt[1],s.label,true,16)
    }
  }
  return {draw,resize,point,mapPt,reset(){zoom=1;mid=[7,34];refit()},
    pan(dx,dy){mid=[Math.min(720,Math.max(-510,mid[0]-dx/(base*zoom))),Math.min(595,Math.max(-720,mid[1]-dy/(base*zoom)))]},
    zoom(delta,x=width/2,y=height/2){const before=point(x,y);zoom=Math.max(.68,Math.min(5,zoom*delta));const after=point(x,y);mid=[mid[0]+before[0]-after[0],mid[1]+before[1]-after[1]]},
    hit(x,y){return targets.find(([u,v,,half])=>Math.abs(u-x)<Math.max(48,half)&&Math.abs(v-y)<22)?.[2]}}
}
