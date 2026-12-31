// Small painted boards over famous places nearby: icon, name, distance. They are
// drawn on the overlay from ready-made sprites, so a picture costs a few
// projections and image copies and never any page layout.
import {metres} from './atlas-places.js'
import {paintSymbol} from './symbols.js'

const $=id=>document.getElementById(id)
const HUD=[/*city*/'work','excursions',/*end*/'minigroup','mission','taskHUD','modes','money','speed','actions','speech','toast','streetMoment','jumpBtn','stick','jobFinish','airCue','handBtns','gestureBtn','chatBtn','horn','radioBtn','where','stamps','perf']
// Roof lines the board has to clear; the rest sit above an ordinary doorway.
const TALL={Dharahara:34,Swayambhunath:12,Boudhanath:26,Taleju:30,'Nyatapola Temple':27,'Basantapur Tower':24,Ghantaghar:24,
  Pashupatinath:20,'Maju Dega':19,Kasthamandap:14,'Kumbheshwar':20,'Rani Pokhari':14}
const MAX=5

export function placeSigns({data,session,places,sign,enabled}){
  const sprites=new Map(),shown=new Map()
  let pool=[],poolAt,poolTime=-Infinity,hud=[],hudTime=-Infinity,width=0,height=0,ratio=1,small=false,last=0
/*city*/  let afloat=false
/*end*/  let spent=0,frames=0
  const drawn=[],taken=[],seen=new Set()

  function board(p,far){
    const key=p.name+'|'+far
    let s=sprites.get(p.name)
    if(s?.key===key)return s
    const big=small?13:15,h=small?34:40
    const el=s?.el??document.createElement('canvas'),g=el.getContext('2d')
    g.font=big+'px '+sign
    const name=p.short??p.name
    const w=Math.ceil(Math.max(g.measureText(name).width,56))+h+16,H=h
    el.width=Math.ceil((w+4)*ratio);el.height=Math.ceil((H+4)*ratio)
    g.setTransform(ratio,0,0,ratio,2*ratio,2*ratio)
    // The lobby's dark board with its fine brass edge, and the flat symbol of the map.
    g.beginPath();g.roundRect(0,0,w,h,3);g.fillStyle='#17110eeb';g.fill()
    g.strokeStyle='#c49a4a';g.lineWidth=1.5;g.stroke()
    paintSymbol(g,p,h/2+2,h/2,h*.62)
    g.textAlign='left';g.textBaseline='alphabetic'
    g.font=big+'px '+sign;g.fillStyle='#f4ead2';g.fillText(name,h+6,h*.47)
    g.font='700 '+(big-3)+'px DM,sans-serif';g.fillStyle='#f7b71d';g.fillText(far,h+6,h*.82)
    s={key,el,w,h:H}
    sprites.set(p.name,s)
    return s
  }
  function gather(pos){
    const list=[]
    for(const p of places){
      const dx=p.at[0]-pos[0],dz=p.at[1]-pos[1]
      if(Math.abs(dx)>260||Math.abs(dz)>260)continue
      const d=Math.hypot(dx,dz),reach=p.famous?250:95
      if(d<reach)list.push([d*(p.famous?.5:1),p])
    }
    pool=list.sort((a,b)=>a[0]-b[0]).slice(0,10).map(x=>x[1])
  }
  // Where the controls are, asked once a second rather than every picture.
  function controls(){
    hud=[[0,0,width,small?62:70]]
    for(const id of HUD){
      const q=$(id)?.getBoundingClientRect()
/*city*/      // The ring lives on ::before, so the stick's own box is a point.
      if(id==='stick'&&q?.left&&q.top)hud.push([q.left-62,q.top-62,q.left+62,q.top+62])
/*end*/      if(q?.width&&q.height&&q.height<height*.6)hud.push([q.left,q.top,q.right,q.bottom])
    }
  }
  const hits=(a,list)=>list.some(b=>a[0]<b[2]+4&&a[2]>b[0]-4&&a[1]<b[3]+4&&a[3]>b[1]-4)

  // Returns whether the marked goal got a board, so nothing else labels it.
  function draw(c,s,world,goal){
    drawn.length=0
    if(!world||!enabled()||s.ride?.type==='air'&&s.ride.agl>12){shown.clear();return false}
    const t0=performance.now(),dt=Math.min(100,t0-last);last=t0
    if(!poolAt||t0-poolTime>700||Math.hypot(s.pos[0]-poolAt[0],s.pos[1]-poolAt[1])>8){poolAt=s.pos.slice();poolTime=t0;gather(s.pos)}
/*city*/    // Hire taxi returns immediately when stepping ashore at the island.
    const onBoat=s.excursion?.phase==='rowing'
    if(afloat!==onBoat){afloat=onBoat;hudTime=-Infinity}
/*end*/    if(t0-hudTime>1000){hudTime=t0;controls()}
    const marked=s.waypoint&&!s.taskTarget&&s.label?s.waypoint:null
    let mine=null
    if(marked){
      let near=40
      for(const p of places){
        const d=Math.abs(p.at[0]-marked[0])+Math.abs(p.at[1]-marked[1])
        if(p.name===s.label){mine=p;break}
        if(d<near){near=d;mine=p}
      }
      if(mine?.name!==s.label)mine={name:s.label,at:marked,icon:'pin',famous:true,goal:true}
    }
    taken.length=0
    for(const box of hud)taken.push(box)
    // Nothing may cover the runner or the machine they ride.
    const foot=world.project(s.pos,.1),head=world.project(s.pos,s.ride?1.9:2)
    if(foot&&head){
      const tall=Math.abs(foot[1]-head[1]),half=Math.max(30,tall*(s.ride?.type==='car'?1.2:.42))
      taken.push([foot[0]-half,Math.min(head[1],foot[1])-8,foot[0]+half,Math.max(head[1],foot[1])+8])
    }
    const margin=small?10:22
    let count=0,done=false
    seen.clear()
    const list=mine?[mine,...pool.filter(p=>p!==mine)]:pool
    for(const p of list){
      const isGoal=p===mine
      const d=Math.hypot(p.at[0]-s.pos[0],p.at[1]-s.pos[1])
      let alpha=0,x,y,side=0,b
      if(count<(small?3:MAX)&&d>(isGoal?9:14)){
        const far=metres(d<1000?Math.max(5,Math.round(d/5)*5):d)
        b=board(p,far)
        const q=world.project(p.at,TALL[p.name]??(p.famous?10:6))
        if(q){x=q[0];y=q[1]}
        if(isGoal&&(!q||x<margin+b.w/2||x>width-margin-b.w/2)){
          // Out of view: wait at the edge it lies towards.
          let turn=Math.atan2(p.at[0]-s.pos[0],s.pos[1]-p.at[1])-(world.yaw??s.heading)
          turn=Math.atan2(Math.sin(turn),Math.cos(turn))
          side=turn<0?-1:1
          x=side<0?margin+b.w/2+10:width-margin-b.w/2-10
          y=height*.42
        }
        if(x!=null){
          // A roof above the screen still gets its board, held under the top bar.
          y=Math.max(y,(small?70:80)+b.h+14)
          if(isGoal)y=Math.min(height*.62,y)
          // Lift a clashing board once over its neighbour before giving it up.
          for(const lift of [0,b.h+8,isGoal?2*b.h+16:null]){
            if(lift==null)continue
            const r=[x-b.w/2,y-14-b.h-lift,x+b.w/2,y-14-lift]
            if(r[0]<6||r[2]>width-6||r[1]<8||r[3]>height-90||hits(r,taken))continue
            taken.push(r);count++
            const reach=p.famous?250:95
            alpha=isGoal?1:Math.min(1,(reach-d)/(reach*.3))*Math.min(1,(d-14)/8)
            drawn.push({name:p.name,rect:r.map(Math.round),goal:isGoal,side,alpha})
            b.at=[r[0],r[1],x,y,lift]
            break
          }
        }
      }
      let e=shown.get(p.name)
      if(!e&&!alpha)continue
      if(!e)shown.set(p.name,e={a:0})
      seen.add(p.name)
      // Fade in gently; a board with no room goes at once, so none ever overlap.
      e.a=alpha?Math.min(alpha,e.a+dt/220):0
      if(!e.a||!b?.at)continue
      const [left,up,u,v,lift]=b.at
      c.globalAlpha=e.a
      if(side){
        const tip=side<0?left-12:left+b.w+12,mid=up+b.h/2-3
        c.beginPath();c.moveTo(tip,mid);c.lineTo(tip-side*9,mid-9);c.lineTo(tip-side*9,mid+9);c.closePath()
        c.lineWidth=2;c.strokeStyle='#17110e';c.stroke();c.fillStyle='#f7b71d';c.fill()
      }else{
        c.beginPath();c.moveTo(u,v-14-lift);c.lineTo(u,v)
        c.lineWidth=3;c.strokeStyle='#17110eaa';c.stroke();c.lineWidth=1.2;c.strokeStyle='#f4ead2';c.stroke()
        c.beginPath();c.moveTo(u,v-4.5);c.lineTo(u+4.5,v);c.lineTo(u,v+4.5);c.lineTo(u-4.5,v);c.closePath()
        c.fillStyle=isGoal?'#f7b71d':'#c9301c';c.fill();c.lineWidth=1.2;c.strokeStyle='#f4ead2';c.stroke()
      }
      c.drawImage(b.el,left-2,up-2,b.el.width/ratio,b.el.height/ratio)
      c.globalAlpha=1
      if(isGoal)done=true
    }
    for(const name of shown.keys())if(!seen.has(name))shown.delete(name)
    spent+=performance.now()-t0;frames++
    return done
  }
  return {draw,get count(){return drawn.length},
    resize(w,h){
      width=w;height=h;ratio=Math.min(devicePixelRatio,2);small=w<741||h<511
      hudTime=-Infinity;sprites.clear()
    },
    // Fonts may arrive after the first board was painted.
    repaint(){sprites.clear()},
    // The goal's name over its spot, when it is no famous place.
    name(c,text,x,y){
      c.font='400 17px '+sign;c.textAlign='center';c.textBaseline='middle'
      const w=c.measureText(text).width/2+12
      // Never over the job's own title, which says the same.
      if(hits([x-w,y-16,x+w,y+16],hud))return
      c.beginPath();c.roundRect(x-w,y-16,w*2,32,3);c.fillStyle='#c9301c';c.fill();c.strokeStyle='#f7b71d';c.lineWidth=2;c.stroke()
      c.fillStyle='#fff';c.fillText(text,x,y+1.5);c.textBaseline='alphabetic'
    },
    stats:()=>({ms:frames?spent/frames:0,frames,drawn:drawn.slice()})}
}
