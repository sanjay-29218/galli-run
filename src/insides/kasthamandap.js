// Kasthamandap, the timber pavilion that gave the city its name. An open hall on a brick
// plinth: posts and rails round it, four great pillars, Gorakhnath in the middle and a
// Ganesh in every corner. The outer shell is drawn by mandir() in src/houses.js.
import {inside,finish,tools,signs,pi,stone,brass,copper,red,wood} from './kit.js'
const HALL=1.33,TOP=5.52,W=21.56,D=21.9
export function kasthamandap({statue}){
  const k=inside('Kasthamandap',-317.7,228.975,.1974,16)
  k.open(0,0)
  // The six courses of the plinth, as mandir() lays them, and the boards of the hall.
  k.ground((u,v)=>{
    const m=Math.max(Math.abs(u)/(W/2),Math.abs(v)/(D/2))
    if(m>1.005)return null
    return m<=.84?HALL:1.16*Math.min(6,Math.floor((1.005-m)/.02+1e-6)+1)/6
  })
  const U=.4*W,V=.4*D
  for(let j=0;j<4;j++){
    const long=j%2?V:U,out=j%2?U:V
    for(const s of j<2?[1]:[-1])for(let r=0;r<8;r++){
      const t=(r/8-.5)*2*long,e=t+long/4
      const at=(a,b,w,d)=>j%2?k.wall(s*b,a,d,w):k.wall(a,s*b,w,d)
      at(t,out,.36,.36)
      if(r<2||r>5)at((t+e)/2,out,e-t,.12)
    }
  }
  // The iron rails in front of the eastern bays (src/places/ktm-courts.js).
  for(const s of signs)k.wall(8.76,s*4.36,.12,5.09)
  for(const u of signs)for(const v of signs){
    k.wall(u*2.7,v*2.7,.62,.62)
    k.wall(u*6.9,v*7,1.15,1.15)
    for(const [a,b] of [[2.7,6],[6,2.7]])k.wall(u*a,v*b,.34,.34)
  }
  k.wall(0,0,2.5,2.5)
  k.room(0,0,17.2,17.4,TOP)
  k.act('look',1.9,0,HALL,'Look at Gorakhnath','Gorakhnath, the yogi whose image has sat in this hall for centuries.\nThe Kanphata ascetics who followed him once lived under this roof.',2)
  k.act('look',3.2,3.2,HALL,'Look at the great pillar','Four pillars carry the whole roof. The old story says one single sal tree gave all the timber.\nThe hall fell in the 2015 earthquake and was rebuilt by hand with the old joints.',1.5)
  k.act('lamp',-2,0,HALL,'Light a butter lamp','A small flame for someone you are thinking of.',1.6).flame=[...k.f(-1.55,0),HALL+.9]
  k.act('bell',0,-6.1,HALL,'Ring the bell','One stroke, so that the god knows you have come.',1.5)
  k.act('sit',5.2,-1.3,HALL,'Sit down','The boards are cool and worn smooth. Half the square seems to rest here.',1.6)
  k.person(0,2.35,0,0,'offer',{kind:'F05'})
  k.person(-2.1,1.1,0,0,'talk')
  k.person(5.6,1.2,5.6,2.6,'talk');k.person(5.6,2.5,5.6,1.2,'listen')
  k.person(-6,-1.4,-8,-1.4,'read',{kind:'M03'})
  k.person(-4.4,4.9,0,0,'photo')
  function* steps(b){
    const t=tools(b,k),{box,beam,post,ceiling,lamps,bell,garland,tray,mat,pot}=t
    for(const u of [-4.3,4.3])ceiling(u,0,8.6,17.4,TOP,.72)
    yield
    // Girders over the great pillars, carved on their sides.
    for(const s of signs){
      box(s*2.7,0,.46,17.3,TOP-.62,.44,wood,27);box(0,s*2.7,17.1,.42,TOP-.6,.4,wood,27)
    }
    for(const u of signs)for(const v of signs){
      post(u*2.7,v*2.7,HALL,TOP-.5,.56)
      for(const [a,c] of [[2.7,6],[6,2.7]])post(u*a,v*c,HALL,TOP-.4,.27)
    }
    yield
    // Gorakhnath on his stepped stone, within a low brass rail.
    box(0,0,2.5,2.5,HALL,.2,stone,54);box(0,0,1.9,1.9,HALL+.2,.22,0xb98a70,37);box(0,0,1.5,1.5,HALL+.42,.12,stone,53)
    for(const u of signs)for(const v of signs)pot(u*1.12,v*1.12,HALL+.2,.035,.78,brass)
    for(const s of signs)for(const h of [.55,.92]){
      beam(-1.12,s*1.12,1.12,s*1.12,HALL+h,HALL+h,.035,brass,56);beam(s*1.12,-1.12,s*1.12,1.12,HALL+h,HALL+h,.035,brass,56)
    }
    statue(b,'king',k.f(0,0),HALL+.54,k.a-pi/2,1.05,0x7c7068,53,0)
    garland(0,.3,.7,HALL+1.55,.4)
    for(let j=0;j<4;j++){lamps(0,1.0,HALL+.21,6,k.turned(j),.24);tray(.62,.98,HALL+.21,k.turned(j))}
    for(const u of signs)for(const v of signs)beam(u*.95,v*.95,u*.95,v*.95+.001,HALL+.2,HALL+.2,.01,brass,56)
    yield
    // Canopy of cloth hung from the ceiling over the image.
    box(0,0,2.2,2.2,TOP-1.1,.05,red,50)
    for(let j=0;j<4;j++)garland(0,1.1,2.2,TOP-1.08,.22,k.turned(j))
    // Ganesh in each corner, facing the middle.
    for(const u of signs)for(const v of signs){
      const g=k.turned(0,u*6.9,v*7),face=Math.atan2(u,-v)+k.a
      box(u*6.9,v*7,1.15,1.15,HALL,.42,0xb98a70,37);box(u*6.9,v*7,1.22,1.22,HALL+.42,.09,stone,54)
      b.blob(...g(0,0),HALL+.83,.3,.33,.26,0x9a5a45,53,14,face)
      b.blob(...g(0,0),HALL+1.25,.2,.21,.19,0xa8472f,53,12,face)
      for(const e of signs)b.blob(...g(-v*.02+e*.2*Math.cos(face-k.a),e*.2*Math.sin(face-k.a)),HALL+1.27,.09,.13,.05,0xa8472f,53,8,face)
      b.beam(g(-u*.17,-v*.17),g(-u*.3,-v*.3),HALL+1.2,HALL+.86,.085,0xa8472f,53)
      lamps(-u*.42+u*6.9,-v*.45+v*7,HALL+.52,3)
      yield
    }
    bell(0,-6.6,TOP-.1,1.9,.2)
    mat(5.4,-1.9,2.6,1.5,HALL);mat(-6.3,-1.4,1.2,1.8,HALL,0xa84c3c);mat(-6.2,2.2,1.6,1.1,HALL)
    // Lamp stand on the side of the evening light.
    pot(-1.55,0,HALL,.16,.05,copper);pot(-1.55,0,HALL+.05,.03,.8,brass)
    for(let i=0;i<3;i++)pot(-1.55,0,HALL+.4+i*.2,.24-i*.05,.025,brass,56,.26-i*.05,14)
    lamps(-1.55,0,HALL+.86,3,k.f,.1)
  }
  return finish(k,steps)
}
