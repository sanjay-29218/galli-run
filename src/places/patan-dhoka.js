// The photographed gateway straddles 124177631, just south of Madan
// Marga and next to the ticket counter. The neighbourhood label is at
// the science campus, not on the street.
import {court,signs} from './bhaktapur-craft.js'
import {withStatues} from '../statues.js'
import {lean} from './lean.js'
import {life,layers,someone} from './bhaktapur-life.js'
const site=court(1207.2,3091.5,-.34),{p,block,frame,floor,steps,solids}=site
const lime=0xf4eeda,grey=0xb2aba1,red=0xb52c21,blue=0x317995,black=0x372d32,ochre=0xe1aa44,green=0x42715c
for(const s of signs){
  block(s*4.26,0,1.99,1.88)
  block(s*8.19,0,.94,1.62)
  steps.push([s*6.38,-.37,5.56,11.1,.104,0xd3cbbd,60])
  block(s*8.38,-3.34,.55,2.84)
}
steps.push([8.93,-6.95,9.5,8.2,.087,0xe1cfc1,54],[9.89,3.93,5.9,8.9,.088,0xdfcec0,60])
// Painted bands, lotus roundels and the eight Matrikas on each face.
// All brushwork is in the vertical plane of the pier.
function painter(b,f,v){
  function pen(x,y,X,Y,w,c,z=0){
    const k=w*.5/(Math.hypot(X-x,Y-y)||1),a=(Y-y)*k,d=(x-X)*k
    b.quad([[f(x-a,v+z),y-d],[f(X-a,v+z),Y-d],[f(X+a,v+z),Y+d],[f(x+a,v+z),y+d]],c,50)
  }
  function disc(x,y,rx,ry,c,z,n=10){
    const q=i=>[f(x+rx*Math.cos(i*2*Math.PI/n),v+z),y+ry*Math.sin(i*2*Math.PI/n)]
    for(let i=0;i<n;i++)for(const [pt,h] of [[f(x,v+z),y],q(i),q(i+1)])b.vert(pt,h,c,50,.5,.5)
  }
  function deity(x,y,h,i){
    const skin=[lime,ochre,0xcb5451,blue,0xe0aa7a,green,0xba6650,0x5f728b][i]
    const o=(u,t,r,R,c,z,n)=>disc(x+u*h,y+t*h,r*h,R*h,c,z,n)
    const l=(u,t,U,T,w,c,z)=>pen(x+u*h,y+t*h,x+U*h,y+T*h,w*h,c,z)
    for(const [r,c,z] of [[.425,red,.01],[.39,ochre,.015],[.364,green,.02],[.325,blue,.025],[.296,black,.03]]){
      l(0,.018,0,.568,2*r,c,z)
      o(0,.568,r,r,c,z,20)
    }
    o(0,.61,.204,.232,red,.035,18)
    o(0,.62,.138,.165,ochre,.04,14)
    o(0,.42,.085,.16,skin,.05)
    for(const s of signs){
      for(let j=0;j<3;j++){
        const t=.33+j*.095,T=.27+j*.18
        l(s*.045,.49,s*.165,t,.031,skin,.054)
        l(s*.165,t,s*.239,T,.026,skin,.055)
        o(s*.239,T,.024,.028,ochre,.06,7)
        l(s*.239,T,s*.254,T+.078,.012,ochre,.054)
      }
      l(0,.31,s*.147,.25,.078,red,.057)
      l(s*.147,.25,s*.076,.095,.053,skin,.058)
      l(s*.076,.095,s*.136,.094,.039,ochre,.06)
      l(0,.36,s*.079,.47,.016,ochre,.065)
      for(let j=1;j<=4;j++)o(s*j*.068,.055,.041,.032,j%2?red:ochre,.07,7)
      o(s*.083,.582,.019,.032,ochre,.071,7)
    }
    o(0,.614,.083,.092,skin,.069,14)
    for(const s of signs){
      o(s*.038,.627,.019,.009,black,.073,6)
      for(let j=1;j<=3;j++)o(s*j*.033,.69,.018,.092-.017*j,ochre,.075,7)
    }
    o(0,.738,.028,.094,ochre,.08,8)
    o(0,.584,.023,.009,red,.077,7)
    o(0,.653,.012,.018,red,.079,6)
  }
  return {pen,disc,deity}
}
function* draw(b,near){
  const {box,masonry}=site.tools(b,near)
  for(const s of signs){
    masonry(s*4.26,0,1.99,1.88,.018,8.58,lime,51)
    masonry(s*8.19,0,.94,1.62,.018,4.98,lime,51)
    for(const [x,w] of [[4.26,2.13],[8.19,1.06]]){
      box(p,s*x,0,w,1.98,.06,.36,grey,53)
      box(p,s*x,0,w,1.97,.42,.125,lime,51)
      box(p,s*x,0,w,2,3.03,.19,grey,51)
    }
    box(p,s*6.94,0,3.76,1.82,4.87,.21,grey,51)
    box(p,s*6.94,0,3.68,1.78,5.08,.82,lime,51)
    box(p,s*6.94,0,3.82,1.9,5.9,.16,grey,51)
  }
  for(const [x,r,y,h,v] of [[0,3.267,4.21,8.59,.93],[-6.49,1.236,2.74,4.91,.78],[6.49,1.236,2.74,4.91,.78]]){
    const n=near?44:12
    for(let j=0;j<n;j++){
      const pt=(i,d,z)=>[p(x+(r+d)*Math.cos(i*Math.PI/n),z),y+(r+d)*Math.sin(i*Math.PI/n)]
      b.quad([pt(j,0,-v),pt(j+1,0,-v),pt(j+1,0,v),pt(j,0,v)],grey,51,.12,.63)
      for(const s of signs){
        const a=pt(j,0,s*v),c=pt(j+1,0,s*v)
        b.quad([a,c,[c[0],h],[a[0],h]],lime,51,.11,1.45)
        for(const [l,u,col,z] of [[0,.09,red,.04],[.09,.21,ochre,.05],[.21,.32,green,.055],[.32,.48,lime,.066],[.48,.56,grey,.081]]){
          if(!near&&l)continue
          const q=(k,d)=>pt(k,d,s*(v+z))
          b.quad([q(j,l),q(j+1,l),q(j+1,u),q(j,u)],col,50)
        }
        if(near){
          const [t,H]=pt(j+.5,.39,s*(v+.09))
          b.beam(a[0],c[0],a[1]+.066,c[1]+.066,.092,grey,51)
          b.blob(...t,H,.068,.067,.052,j%2?red:ochre,50,6,p.a)
        }
      }
      if(near&&j%6===5)yield
    }
  }
  for(const [w,d,y,h,c] of [[10.82,2.15,8.31,.18,grey],[11.1,2.46,8.49,.19,lime],[11.27,2.54,8.68,.11,grey],[8.68,1.81,8.79,.95,lime],[8.94,1.96,9.74,.17,grey]]){
    masonry(0,0,w,d,y,h,c,51)
  }
  b.lathe(...p(0,0),[[.63,9.88],[.58,10.1],[.41,10.32],[.22,10.44],[0,10.48]],lime,51,near?32:10)
  if(!near)return
  for(const s of signs){
    for(const z of [-4.36,-2.32])box(p,s*8.38,z,.49,.29,.09,.4,grey,53)
    for(const dx of [-.18,0,.18])box(p,s*8.38+dx,-3.34,.162,2.84,.49,.085,0xcb9474,30)
    for(const y of [.77,.98])box(p,s*8.63,-3.34,.076,2.84,y,.17,0xcb9474,30)
    for(const z of [-4.36,-2.32])box(p,s*8.64,z,.06,.06,.39,.75,black,56)
    for(let i=0;i<3;i++)box(p,s*6.49,0,2.44,1.67,4.88+.12*i,.093,grey,51)
  }
  for(const face of [0,Math.PI]){
    const f=frame(0,0,face),{disc,pen,deity}=painter(b,f,1.01)
    for(const s of signs){
      const x=s*4.26
      box(f,x,0,2.1,2.08,4.36,.21,grey,51)
      for(let j=0;j<4;j++){
        const y=[.56,2.44,4.69,6.53][j]
        box(f,x,.959,1.86,.08,y,j===3?1.64:1.78,j>1?lime:red,50)
        deity(x,y+.02,j===3?1.68:1.86,(s>0?4:0)+j)
        yield
      }
      for(let i=0;i<9;i++){
        const x=s*(i+.5)*.52
        box(f,x,.98,.22,.21,8.12,.2,lime,51)
        disc(x,8.22,.059,.059,ochre,.096)
      }
      for(let j=0;j<5;j++){
        const x=s*(5.76+j*.53)
        disc(x,4.64,.18,.16,red,.012)
        disc(x,4.64,.11,.11,ochre,.021)
        disc(x,4.64,.053,.057,green,.03)
      }
    }
    disc(0,9.23,.33,.436,ochre,.01,24)
    disc(0,9.21,.253,.36,black,.02,24)
    for(const s of signs)pen(s*4.35,9.64,s*5.37,8.81,.135,grey,.02)
    // Hand-painted पाटन ढोका on the parapet.
    const text=(x,paths)=>{
      for(const path of paths)for(let j=2;j<path.length;j+=2){
        const pt=i=>[x+path[i]*.087,9.49-path[i+1]*.082]
        pen(...pt(j-2),...pt(j),.084,red,.019)
      }
    }
    text(-3.41,[[0,0,26,0],[1,0,1,4,5,4],[5,0,5,7],[8,0,8,7],[13,0,13,2,10,3,10,6,12,7,15,6],[18,4,24,4],[18,4,19,5],[24,0,24,7]])
    text(1.04,[[0,0,24,0],[5,0,5,2,1,2,1,5,4,7,7,6,6,5,4,5],[9,0,9,7],[9,0,7,-2,4,-2],[15,0,15,7],[15,3,12,2,11,4,12,6,15,5,17,3,19,4,18,6],[22,0,22,7]])
    yield
  }
}
export const patanDhoka={name:'Patan Dhoka',ne:'पाटन ढोका',at:p(0,0),radius:18,ids:[],noStreetProps:(x,z)=>Math.hypot(x-1207.2,z-3091.5)<10,
  stops:[[...p(6.36,-7.3),'Madan Marga'],[...p(-5.56,9.3),'Old town']],floor,solids,draw:withStatues(lean(draw),26000),
  trees:[[...p(10.26,-6.3),'pipal',.88,.087],[...p(10.9,4.2),'bottlebrush',.91,.088],
    ...signs.map(s=>[...p(s*8.39,-1.59),'shrub',.9,.104])]}

// ---- Around the gate: mould on the lime wash, weeds and pigeons on the
// parapet, wires, parked bikes, fruit baskets and a tea table.
function* gateSkin(b){
  for(const a of [0,Math.PI]){
    const l=life(b,frame(0,0,a));for(const s of signs){l.streaks(s*4.26,1.09,3.02,1.9,.5,7,0xb3a894,s+2);l.streaks(s*3,1.26,8.3,5,.9,16,0xaea38f,s+5);l.streaks(s*6.9,.92,5.86,3.6,.9,12,0xaea38f,s+8);l.wear(s*4.26,1.02,1.9,.1,.5,6)}
    for(let i=0;i<8;i++)l.tuft(-5+i*1.42,1.1,8.79,1.2,i);for(let i=0;i<4;i++){l.tuft(-8+i*.8,.7,6.06,1.1,i);l.tuft(5.6+i*.8,.7,6.06,1.1,i+3)}yield
  }
  const l=life(b,frame(0,0));for(let i=0;i<11;i++)l.perch(-4+i*.77+.2*Math.sin(i*4),.5,9.91,i);l.garland(0,1.2,7.1,1.6);l.cable(-9,1.4,6.6,12,1.4,7.2,.9,16);l.cable(-9,1.5,6.9,12,1.6,7.5,1.1,16);l.cable(-3.2,1,7.6,3.2,1,7.6,.5,14,1)
}
function* streetLife(b){
  const l=life(b,frame(0,0))
  for(let i=0;i<4;i++)l.motorbike(10.3,1.4+i*.95,.09,i);yield
  l.kharpan(9.2,-5.4,.09,0xe8912c);l.kharpan(11,-5.2,.09,0x7a9a3b);l.doko(12.3,-5.6,.09,1,0xb84a2a);l.box(7,-8.6,1.8,.7,.09,.76,0x3f6b7a,30);for(let i=0;i<5;i++)l.pot(6.4+i*.28,-8.5,.86,.04,.09,0xe8e4da,50,6);l.gagri(7.7,-8.6,.86,.9,0xb9bcbf);yield
  l.sign(9.4,-2.9,1.25,'WELCOME TO PATAN',{k:.04,back:0x7a2a24,legs:1.15});l.bicycle(-9.6,3.2,.02,1,3);l.planter(-7.6,1.4,.11,1.2,1);l.planter(7.6,1.4,.11,1.2,2);l.tuft(7.6,1.4,.58,2,2);l.birds(9.6,-8.2,.09,7,1.4,3);l.sack(12.9,-6.6,.09);l.sack(12.5,-6.9,.09,.9,1)
}
layers(patanDhoka,[[p(0,0),9,26,gateSkin],[p(6,-2),10,22,streetLife]])
patanDhoka.visitors=[...signs.flatMap(s=>[someone(frame(s*7.88,-3.34),0,s*.5,s>0?'read':'talk',{seat:.47,level:.104,turn:s>0?Math.PI/2:-Math.PI/2,kind:s>0?'M02':undefined})]),someone(p,9.2,-6.3,'call',{turn:Math.PI}),someone(p,11,-6.1,'sort',{turn:Math.PI}),someone(p,7,-9.4,'tea'),someone(p,8.3,-9.2,'talk',{turn:1})]
