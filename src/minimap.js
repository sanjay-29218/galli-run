// The round map in the corner. It turns with the view, shows further the faster you go, keeps
// the goal and your friends on its rim when they are out of reach, and carries two thin arcs:
// health on the left, how far the job has come on the right. The page's CSS cuts the circle.
import {length} from './navigation.js'
import {night} from './map-print.js'
import {stampSymbol,chosen,tint,jobSymbol} from './symbols.js'

const still=matchMedia('(prefers-reduced-motion:reduce)'),TAU=Math.PI*2,gold='#f7b71d',lac='#17110e',rim=8
export const SCALE=132 // metres across the map while standing

export function minimap(canvas,{data,tiles,places,aircraft,jobs,friends,cars,stamps}){
  const c=canvas.getContext('2d')
  let w=0,h=0,d=1,k=0,turn=true,last=0,health=100
  function resize(ratio){
    w=canvas.clientWidth||w||208;h=canvas.clientHeight||h||208;d=ratio
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);k=0
  }
  // The way ahead, along the streets, no further than the map shows.
  function route(s,project,reach){
    if(s.routing||s.airTarget||s.front==null)return
    c.beginPath();c.moveTo(...project(s.pos));c.lineTo(...project(s.rail))
    let i=s.front
    while(i!==-1){
      const p=data.nodes[i];c.lineTo(...project(p))
      if(length(s.pos,p)>reach)break
      i=s.field.next[i]
    }
    if(s.waypoint&&i===-1)c.lineTo(...project(s.waypoint))
    c.lineJoin=c.lineCap='round'
    c.strokeStyle='#17110ed0';c.lineWidth=8;c.stroke()
    c.strokeStyle=gold;c.lineWidth=5;c.stroke()
  }
  function arc(r,from,to,share,colour,wide=3.5){
    c.lineCap='round'
    c.beginPath();c.arc(w/2,h/2,r,from,to,to<from);c.strokeStyle=lac;c.lineWidth=wide+3;c.stroke()
    c.lineWidth=wide;c.strokeStyle='#f4ead233';c.stroke()
    if(share<=.004)return
    c.beginPath();c.arc(w/2,h/2,r,from,from+(to-from)*Math.min(1,share),to<from);c.strokeStyle=colour;c.stroke()
  }
  function draw(s,world,extra={}){
    const now=performance.now(),dt=Math.min(.2,(now-last)/1000);last=now
    const air=s.ride?.type==='air'?s.ride.agl??0:0
    const want=w/(SCALE+Math.min(620,Math.abs(s.speed)*8)+Math.min(1100,air*6))
    // Ease the scale, or it would pump with every tap on the brake.
    k=k?k*(want/k)**(1-Math.exp(-dt*1.8)):want
    const a=turn?-(world?.yaw??s.heading):0,co=Math.cos(a),si=Math.sin(a)
    const cx=w/2,cy=turn?h*.6:h/2,R=w/2-rim,far=Math.hypot(cx,cy)
    const project=([x,z])=>[cx+((x-s.pos[0])*co-(z-s.pos[1])*si)*k,cy+((z-s.pos[1])*co+(x-s.pos[0])*si)*k]
    // Always the dark print: it keeps its edge on a pale street, whatever the hour.
    tiles.ink=night;c.setTransform(d,0,0,d,0,0)
    c.fillStyle=tiles.ink.beyond;c.fillRect(0,0,w,h)
    c.save();c.translate(cx,cy);c.rotate(a);tiles.paint(c,0,0,s.pos,k,far,far,d,true);c.restore()
    route(s,project,far/k+35)
    // Everything below keeps clear of what is already there, the most useful first.
    const taken=[[cx,cy]],size=w<150?16:19
    const put=(id,at,{colour,edge=false,big=size,gap=big*.92,lift}={})=>{
      let [x,y]=project(at),dx=x-w/2,dy=y-h/2,r=Math.hypot(dx,dy),out=r>R-big*.45
      if(out){
        if(!edge||r>R*edge)return false
        const q=(R-big*.45)/r;x=w/2+dx*q;y=h/2+dy*q
      }
      if(gap&&taken.some(t=>Math.hypot(t[0]-x,t[1]-y)<gap))return false
      taken.push([x,y]);id==='target'?chosen(c,s.goalSymbol??'goal',x,y,big,d):stampSymbol(c,id,x,y,big,d,colour,1.7)
      if(lift){
        const up=lift>0?-1:1
        c.beginPath();c.moveTo(x-4,y+up*(big*.62+2));c.lineTo(x+4,y+up*(big*.62+2));c.lineTo(x,y+up*(big*.62+7));c.closePath()
        c.fillStyle=tint.goal;c.strokeStyle=lac;c.lineWidth=2;c.stroke();c.fill()
      }
      return true
    }
    const goal=s.waypoint??data.nodes[s.goal]
    if(goal){
      const [gx,,gh]=s.airTarget?s.waypoint:[0,0]
      const above=air&&gh!=null&&gx?gh-(s.ride.agl??0):0
      put('target',goal,{edge:Infinity,big:size+3,gap:0,lift:Math.abs(above)>12?above:0})
    }
    friends?.()?.each?.(at=>put('friend',at,{edge:Infinity,big:size-2,gap:0}))
    for(const p of jobs?.()??[])if(!p.locked)put(jobSymbol[p.job]??'story',p.at,{edge:1.12})
    for(const p of aircraft)put(p.group==='game'?p.icon:p.icon==='heli'?'heli':'plane',p.at,p.group==='game'?{edge:1,gap:size}:{edge:1.25})
    for(const p of places)put(p.icon,p.at,{gap:size*1.35})
    for(const id of s.stamps??[])put('wonders',data.nodes[id],{big:size-4,colour:gold})
    for(const v of cars?.()??[])put(v.id,v.at,{big:v.id==='bicycle'?size+3:size,gap:size*.8})
    // You, always on top: a white arrow with the way you look.
    c.save();c.translate(cx,cy);c.rotate(s.heading+a)
    const beam=c.createRadialGradient(0,0,4,0,0,w*.24)
    beam.addColorStop(0,'#ffffff55');beam.addColorStop(1,'#ffffff00')
    c.beginPath();c.moveTo(0,0);c.arc(0,0,w*.24,-Math.PI/2-.42,-Math.PI/2+.42);c.closePath();c.fillStyle=beam;c.fill()
    stampSymbol(c,'player',0,-1,w<150?17:20,d,'#fff',2.2);c.restore()
    // North on the rim.
    const nx=w/2+si*(R-6),ny=h/2-co*(R-6)
    c.beginPath();c.arc(nx,ny,8.5,0,TAU);c.fillStyle='#17110eee';c.fill()
    c.font='800 12px Barlow,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText('N',nx,ny+.5)
    // The dark edge that holds the circle on a bright street, then the two arcs in it.
    c.beginPath();c.arc(w/2,h/2,w/2-2.2,0,TAU);c.strokeStyle=lac;c.lineWidth=4.4;c.stroke()
    const r=w/2-4,hp=extra.health??health,low=hp<=30
    if(low){
      // Short of health nobody may miss it: thick, red, beating, with the cross beside it.
      const beat=still.matches?1:.5+.5*Math.sin(now*.0075),g=c.createLinearGradient(w*.34,0,0,0)
      g.addColorStop(0,'#ff2d1400');g.addColorStop(1,'#ff2d14')
      c.save();c.globalAlpha=.35+.5*beat;c.fillStyle=g;c.fillRect(0,0,w*.36,h);c.restore()
    }
    arc(r-(low?1.5:0),TAU*.36,TAU*.64,hp/100,low?'#ff3b20':'#7fd79c',low?6.5:3.5)
    if(low)stampSymbol(c,'health',w*.17,h/2,w<150?15:19,d,'#fff',2.4,'#c9301c')
    if(extra.progress!=null)arc(r,TAU*.14,-TAU*.14,extra.progress,gold)
  }
  return {draw,resize,set turn(on){turn=on},get turn(){return turn},set health(v){health=v},
    warm(at){const far=w*.8;tiles.ink=night;tiles.paint(c,w/2,h/2,at,w/SCALE,far,far,d,true)}}
}
