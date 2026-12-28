// Tri-Chandra's post-earthquake tower, aligned with the college frontage.
import {ShapeUtils,Vector2} from 'three'
import {precinct} from './golden-temple.js'
const site=precinct(771.1,-167.1,.255),{p,frame,steps,block,solids,floor}=site
const ivory=0xf7eee0,cream=0xf2d9ac,ochre=0xe6ab4c,slate=0x48494a,blue=0x24437b,pi=Math.PI
for(let i=0;i<4;i++)steps.push([0,0,10.8-i*.72,10.8-i*.72,.25+i*.22,ivory,54])
block(0,0,7.8,7.8)
function dial(b,f,d){
  const y=17.4
  function disk(r,v,c,id){
    const n=d?48:16
    for(let i=0;i<n;i++)for(const a of [i*2*pi/n,(i+1)*2*pi/n,null]){
      const x=a===null?0:r*Math.sin(a),h=a===null?0:r*Math.cos(a)
      b.vert(f(x,v),y+h,c,id,x/3,h/3)
    }
  }
  disk(1.69,3.64,ochre,50)
  disk(1.48,3.68,ivory,51)
  disk(1.37,3.72,blue,50)
  disk(1.27,3.76,0xfff4da,89)
  if(d)for(let i=0;i<60;i++){
    const a=i*pi/30,c=Math.cos(a),s=Math.sin(a),r=i%5?1.14:.88
    b.beam(f(r*s,3.8),f(1.22*s,3.8),y+r*c,y+1.22*c,i%5?.026:.089,blue)
  }
  for(const [a,r,t] of [[-1,.72,.14],[pi/3,1.03,.09]])b.beam(f(-.18*Math.sin(a),3.86),f(r*Math.sin(a),3.86),y-.18*Math.cos(a)+t/2,y+r*Math.cos(a)+t/2,t,0x192b40)
  disk(.115,3.96,ochre,56)
}
// Adjoining Tri-Chandra college wing (169444613). Its mapped ten levels
// obscure the entire belfry. Use the two-storey frontage visible from the pond.
const wing=[[781.11,-177.95],[787.97,-176.15],[791.06,-187.81],[786.35,-189.04],[788.7,-197.93],[807.89,-192.91],[805.53,-184.01],[802.96,-184.68],[800.04,-173.64],[809.29,-171.21],[802.89,-147.02],[793.62,-149.44],[790.81,-138.82],[800.06,-136.39],[793.17,-110.38],[783.17,-113],[786.59,-125.93],[770.72,-130.09],[772.9,-138.34],[777.62,-137.11],[781.6,-152.15],[774.76,-153.94]]
solids.push(wing)
const faces=ShapeUtils.triangulateShape(wing.map(q=>new Vector2(...q)),[]).flat()
function college(b,d){
  b.flat(wing,9.28,0xb9b2a2,48,faces)
  wing.forEach((a,i)=>{
    const q=wing[(i+1)%wing.length],dx=q[0]-a[0],dz=q[1]-a[1],w=Math.hypot(dx,dz)
    b.wall(a,q,.01,9.28,ivory,51,w/3,3)
    b.beam(a,q,9.38,9.38,.34,cream,51)
    if(!d)return
    const n=Math.max(1,Math.round(w/3.57)),turn=Math.atan2(dz,dx)
    const at=(t,r)=>[a[0]+dx*t+dz*r/w,a[1]+dz*t-dx*r/w]
    b.beam(a,q,4.67,4.67,.32,cream,51)
    for(let j=0;j<n;j++){
      const t=(j+.5)/n
      for(const y of [.76,5.27]){
        b.box(...at(t,.04),1.67,.17,y,2.91,slate,turn,31,30)
        b.box(...at(t,.14),1.38,.12,y+.12,2.54,0x837d73,turn,64,30)
        b.box(...at(t,.18),2.02,.47,y+2.89,.17,cream,turn,51,51)
        b.box(...at(t,.17),1.94,.42,y-.14,.16,cream,turn,51,51)
      }
      b.box(...at(j/n,.09),.36,.34,.02,9.13,cream,turn,51,51)
    }
  })
}
function draw(b,d){
  college(b,d)
  const {box,masonry,crown}=site.tools(b,d)
  masonry(0,0,7.2,7.2,.91,19.39,ivory,51)
  for(const [y,w,h,c] of [[.91,8,.42,cream],[1.33,7.9,.28,ivory],[5.24,7.6,.24,cream],[5.48,7.87,.18,ivory],[19.92,7.67,.32,cream],[20.24,7.94,.31,ivory],[20.55,8.3,.24,cream],[20.79,8.56,.33,ivory],[21.12,7.89,.85,ivory],[21.97,8.18,.22,cream]])box(p,0,0,w,w,y,h,c,51)
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    dial(b,f,d)
    for(const s of [-1,1]){
      box(f,s*3.26,3.61,.72,.46,1.61,18.31,cream,50)
      box(f,s*3.26,3.79,.47,.24,1.61,18.31,ivory,51)
      if(d)for(let i=0;i<12;i++)box(f,s*3.28,3.92,.66,.15,1.69+i*1.54,.19,ivory,51)
    }
    for(const x of [-1.08,0,1.08]){
      box(f,x,3.64,.53,.13,5.86,8.35,ochre,50)
      for(const y of [6.11,10.39])box(f,x,3.72,.51,.08,y,1.84,slate,64)
    }
    box(f,0,3.75,3.89,.36,14.37,.43,ochre,50)
    box(f,0,3.82,4.18,.43,14.8,.17,ivory,51)
    box(f,0,3.64,2.48,.17,1.61,2.53,0x746155,31)
    if(d){
      for(let i=0;i<16;i++){
        const arc=(j,r)=>[f(r*Math.cos(j*pi/16),3.82),4.14+.68*r*Math.sin(j*pi/16)]
        b.quad([arc(i,0),arc(i+1,0),arc(i+1,1.22),arc(i,1.22)],cream,51)
        const [a,y]=arc(i,1.29),[q,h]=arc(i+1,1.29)
        b.beam(a,q,y,h,.17,ivory,51)
      }
      box(f,0,3.85,2.87,.39,4.06,.15,ivory,51)
      for(let k=-4;k<=4;k++)box(f,k*.77,3.99, .45,.12,21.26,.51,cream,50)
      for(const s of [-1,1])box(f,s*1.38,3.74,.27,.33,1.61,2.53,ivory,51)
    }
  }
  b.drum(...p(0,0),22.19,1.73,2.06,slate,49,1.73,12)
  for(let i=0;i<12;i++){
    const f=frame(0,0,i*pi/6)
    box(f,0,2.87,.49,.49,22.19,2.07,ivory,51)
    box(f,0,2.87,.78,.75,23.88,.38,cream,51)
  }
  b.drum(...p(0,0),24.23,4.39,.13,slate,35,4.39,12)
  b.drum(...p(0,0),24.36,4.39,.69,0x806d5c,57,3.13,12)
  b.drum(...p(0,0),25.05,3.17,.96,ivory,51,3.17,24)
  for(let i=0;i<12;i++)box(frame(0,0,i*pi/6),0,3.16,.33,.09,25.2,.66,slate,49)
  b.lathe(...p(0,0),Array.from({length:11},(_,i)=>[3.18*Math.cos(i*pi/20),26+3.05*Math.sin(i*pi/20)]),ivory,51,d?36:16)
  if(d)for(let i=0;i<12;i++){
    const f=frame(0,0,i*pi/6)
    for(let k=0;k<10;k++){
      const a=k*pi/20,A=a+pi/20
      b.beam(f(0,3.22*Math.cos(a)),f(0,3.22*Math.cos(A)),26.08+3.05*Math.sin(a),26.08+3.05*Math.sin(A),.103,cream,51)
    }
  }
  crown(0,0,29,.81)
  if(d)for(let i=0;i<8;i++){
    const f=frame(0,0,i*pi/4)
    box(f,0,1.83,.48,.22,22.61,1.1,ivory,89)
  }
}
export const ghantaghar={name:'Ghantaghar',ne:'घण्टाघर',at:p(0,0),radius:63,far:870,ids:[194744621,169444613],solids,floor,draw,
  stops:[[747,-179,'Durbar Marg']]}
