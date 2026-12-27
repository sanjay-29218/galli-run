import {length,lerp,pathTo} from './navigation.js'
const ink='#142f39', gold='#ffc73d', cream='#fff7da', orange='#e74d21'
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
function mark(c,x,y,r,angle){
  c.save();c.translate(x,y);c.rotate(angle)
  dot(c,0,0,r+3,ink);dot(c,0,0,r+1,cream);dot(c,0,0,r-1,orange)
  poly(c,[[0,-r*.8],[r*.57,r*.52],[0,r*.24],[-r*.57,r*.52]],true)
  c.fillStyle=cream;c.fill();c.restore()
}
function stamp(c,x,y,r){
  dot(c,x,y,r+2,'#7d4322');dot(c,x,y,r,gold);dot(c,x,y,r*.77,'#ec8d18')
  poly(c,Array.from({length:10},(_,i)=>{
    const a=i*.62831853,radius=r*(i%2?.28:.67)
    return [x+radius*Math.sin(a),y-radius*Math.cos(a)]
  }),true);c.fillStyle=cream;c.fill()
}
function tag(c,x,y,text,active=false){
  c.font='800 12px DM, sans-serif';c.textAlign='center'
  const w=c.measureText(text).width+19
  c.fillStyle=active?gold:ink
  c.beginPath();c.roundRect(x-w/2,y-13,w,25,7);c.fill()
  c.fillStyle=active?ink:cream;c.fillText(text,x,y+4)
}
function prepare(data) {
  const raster=document.createElement('canvas')
  const scale=1.45
  raster.width=raster.height=Math.round(1440*scale)
  const g=raster.getContext('2d',{alpha:false})
  g.scale(scale,scale);g.translate(604,780)
  g.fillStyle='#203d47';g.fillRect(-604,-780,1440,1440)
  const polygon=(r,fill)=>{
    g.beginPath()
    for(let j=0;j<r.length;j+=2)g.lineTo(r[j]*.1,r[j+1]*.1)
    g.closePath();g.fillStyle=fill;g.fill()
  }
  for(const [isWater,r] of data.shapes)polygon(r,isWater?'#1f657f':'#2a6151')
  for(const [ring,,,type,source] of data.buildings)polygon(ring,source&&!type?'#6ed9bf':'#526d74')
  for(const [w,,kind,ids,open] of data.roads){
    poly(g,ids.map(i=>data.nodes[i]));stroke(g,open?['#839391','#a1a89e','#bbc0ae'][kind]:'#485f61',Math.max(1.6,w*.89))
  }
  return {raster,scale}
}
export function atlas(canvas,mini,data){
  const c=canvas.getContext('2d'), m=mini.getContext('2d')
  const {raster,scale}=prepare(data)
  let width,height,sz,zoom=1,mid=[7,34],offset=[0,0],base=1,targets=[]
  const mapPt=p=>[(p[0]-mid[0])*base*zoom+offset[0],(p[1]-mid[1])*base*zoom+offset[1]]
  const point=(x,y)=>[(x-offset[0])/base/zoom+mid[0],(y-offset[1])/base/zoom+mid[1]]
  function resize(w,h){
    const d=Math.min(devicePixelRatio,1.65)
    width=w;height=h
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);c.setTransform(d,0,0,d,0,0)
    sz=mini.getBoundingClientRect().width||120
    mini.width=mini.height=Math.round(sz*d);m.setTransform(d,0,0,d,0,0)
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
  function drawMap(s,path){
    c.fillStyle='#183640';c.fillRect(0,0,width,height)
    baseMap(c,offset,mid,base*zoom)
    c.fillStyle='#07212b22';c.fillRect(0,0,width,height)
    poly(c,data.route.map(i=>mapPt(data.nodes[i])));stroke(c,'#182c35',6);stroke(c,'#c05b33',3.5)
    poly(c,path.map(mapPt));stroke(c,ink,6.5);stroke(c,gold,3.8)
    targets=[]
    const locs=['Kasthamandap','Indra Chowk','Asan']
    data.stops.forEach((id,i)=>{
      const [x,y]=mapPt(data.nodes[id]),active=s.goal===id
      const tx=Math.max(66,Math.min(width-66,x)),ty=y+(i===0?28:-27)
      tag(c,tx,ty,locs[i],active)
      targets.push([tx,ty,id])
      dot(c,x,y,8,ink);dot(c,x,y,5,active?gold:cream)
    })
    for(const id of s.stamps){const [x,y]=mapPt(data.nodes[id]);stamp(c,x,y,9)}
    mark(c,...mapPt(s.pos),10,s.heading)
    if(height>530&&width>560){
      c.font='bold 11px DM, sans-serif';c.textAlign='left';c.fillStyle=cream
      c.fillText('100 m',22,height-52)
      poly(c,[[22,height-45],[22,height-41],[22+100*base*zoom,height-41],[22+100*base*zoom,height-45]]);stroke(c,cream,2)
    }
  }
  function miniMap(s,path){
    const r=sz/2,k=sz/157
    const map=p=>[r+(p[0]-s.pos[0])*k,r+(p[1]-s.pos[1])*k]
    m.fillStyle=ink;m.fillRect(0,0,sz,sz)
    baseMap(m,[r,r],s.pos,k)
    poly(m,path.map(map));stroke(m,'#172c34',5.5);stroke(m,gold,3.5)
    for(const id of s.stamps){const [x,y]=map(data.nodes[id]);if(x>0&&y>0&&x<sz&&y<sz)stamp(m,x,y,5)}
    mark(m,r,r,8.5,s.heading)
    m.font='800 10px DM, sans-serif';m.textAlign='center';m.fillStyle=cream;m.fillText('N',r,13)
    const [x,y]=map(data.nodes[s.goal])
    const a=Math.atan2(y-r,x-r),d=Math.min(r-9,Math.hypot(y-r,x-r))
    if(d>15){dot(m,r+Math.cos(a)*d,r+Math.sin(a)*d,5,ink);dot(m,r+Math.cos(a)*d,r+Math.sin(a)*d,3.5,gold)}
  }
  function draw(s,world){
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
      if(pt&&pt[0]>58&&pt[0]<width-58&&pt[1]>55&&pt[1]<height-120)tag(c,pt[0],pt[1],s.label,true)
    }
  }
  return {draw,resize,point,mapPt,reset(){zoom=1;mid=[7,34];refit()},
    pan(dx,dy){mid=[Math.min(720,Math.max(-510,mid[0]-dx/(base*zoom))),Math.min(595,Math.max(-720,mid[1]-dy/(base*zoom)))]},
    zoom(delta,x=width/2,y=height/2){const before=point(x,y);zoom=Math.max(.68,Math.min(5,zoom*delta));const after=point(x,y);mid=[mid[0]+before[0]-after[0],mid[1]+before[1]-after[1]]},
    hit(x,y){return targets.find(([u,v])=>Math.abs(u-x)<48&&Math.abs(v-y)<15)?.[2]}}
}
