// Jagan Nath, way 169429518. The roof projects well beyond the brick cella.
// Painted blind arches flank the working door on all four elevations.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
const site=precinct(-175.56,149.975,.191),{p,frame,block,steps,floor,solids}=site
const wood=0x976c53,brick=0xe3b19a,dark=0x724c40,red=0xe44939,gold=0xd9aa54,stone=0xcfc3b4,pi=Math.PI
steps.push([0,1.1,15.7,16.9,.076,0xddbcaa,36])
for(let j=0;j<4;j++)steps.push([0,0,14.34-j*.82,14.34-j*.82,.245+.182*j,j%2?stone:0xc5b7a1,54])
block(0,0,8.81,8.81)

function* draw(b,d){
  const {masonry,box,roof}=site.tools(b,d)
  for(const [w,y,h,id,c] of [[8.76,.791,4.97,37,brick],[9.07,.82,.27,53,stone],[8.96,4.28,.26,27,wood],
    [9.38,4.56,.22,30,dark],[9.67,4.8,.34,29,wood],[4.26,7.24,2.78,37,brick],[4.53,7.61,.17,27,wood],[4.69,9.41,.34,29,wood]])
    masonry(0,0,w,w,y,h,c,id)
  const tiers=[[7.32,4.38,5.79,1.84,2.1],[4.39,2.13,9.93,1.46,.16]]
  for(const [w,a,y,h,r] of tiers){
    roof(0,0,w*2,w*2,y,h,r,0,58,0xc6ad99,14)
    yield
    for(let i=0;i<4;i++){
      const f=frame(0,0,i*pi/2)
      const n=d?Math.round(w*6):6
      const lip=t=>y+.39*t**6
      for(let j=0;j<n;j++){
        const t=j*2/n-1,u=t+2/n
        const point=(t,v,k)=>[f(w*t,w+v),lip(t)-k]
        b.quad([point(t,.042,.49),point(u,.042,.49),point(u,.042,.04),point(t,.042,.04)],j%3?red:0x973532,50)
        if(!d)continue
        b.quad([point(t,.044,.49),point(t+1/n,.062,.57),point(u,.044,.49),point(t+1/n,.051,.4)],0xe2a971,28)
        b.beam(f(t*a,a-.04),f(t*w,w-.02),y-.23,lip(t)-.135,.1,wood,30)
      }
      if(!d)continue
      const count=w>5?8:4
      for(let j=0;j<=count;j++){
        const t=j*2/count-1
        b.beam(f(t*a,a-.04),f(t*(w-.54),w-.54),y-1.19,lip(t)-.03,.235,wood,27)
        b.beam(f(t*a,a+.02),f(t*(w-.72),w-.72),y-1.38,lip(t)-.23,.11,dark,27)
        box(f,t*a,a+.11,.29,.26,y-1.61,.29,wood,27)
        if(j%2===1)statue(b,'mask',f(t*(a+.52),a+.56),y-1.31,f.a,.24,0xc49771,30,2,true)
      }
      // A thick terracotta roll caps each hip, following the sweep beneath.
      for(let j=0;j<4;j++){
        const corner=u=>[f(w-(w-r)*u,w-(w-r)*u),y+h*(.37*u+.63*u*u)+.39*(1-u)+.088]
        const [a,H]=corner(j/4),[q,Y]=corner((j+1)/4)
        b.beam(a,q,H,Y,.145,0xc49176,58)
      }
      yield
    }
  }
  b.lathe(...p(0,0),[[.47,11.34],[.46,11.54],[.27,11.6],[.16,11.9],[.25,12.07],[.12,12.22],[.1,12.45],[.19,12.5],[0,12.88]],gold,56,d?24:8)
  if(!d)return
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    for(const s of [-1,1]){
      const x=s*2.13
      box(f,x,4.39,1.48,.19,1.18,2.49,0xc88a76,51)
      box(f,x,4.48,1.8,.27,1.06,.21,wood,27)
      box(f,x,4.48,1.78,.29,3.57,.24,wood,27)
      for(const t of [-1,1]){
        box(f,x+t*.77,4.47,.18,.25,1.2,2.37,wood,27)
        box(f,x+t*.64,4.5,.084,.2,1.2,1.8,0xe4bda0,51)
      }
      for(let i=0;i<10;i++){
        const pt=t=>[f(x+.72*Math.cos(t*pi/10),4.53),2.81+.68*Math.sin(t*pi/10)]
        const [a,h]=pt(i),[q,H]=pt(i+1)
        b.beam(a,q,h,H,.13,wood,27)
      }
      for(const h of [1.62,2.76]){
        box(f,s*3.76,4.42,.48,.23,h,.51,dark,29)
        box(f,s*3.76,4.49,.73,.38,h+.48,.14,wood,27)
      }
      box(f,s*1.03,4.47,.26,.38,.791,2.98,wood,27)
      box(f,s*.43,4.43,.83,.21,.791,2.79,dark,30)
      for(const h of [1.13,2.03,3.12])box(f,s*.43,4.59,.87,.12,h,.115,wood,27)
      box(f,s*.095,4.59,.048,.14,1.98,.29,gold,56)
      for(const x of [.52,1.83])box(f,x*s,2.16,.17,.21,7.71,1.73,wood,27)
    }
    for(const s of [-1,1]){
      box(f,s*2.13,4.52,.106,.05,2.13,.25,0xb33422,50)
      for(const y of [1.21,1.44,3.49])box(f,s*2.13,4.61,1.87,.19,y,.068,0xc19b75,27)
      for(let i=0;i<5;i++)box(f,s*(1.54+i*.32),4.58,.131,.16,3.24,.26,wood,27)
    }
    box(f,0,2.19,.86,.18,7.88,1.27,wood,29)
    box(f,0,4.52,2.54,.4,3.5,.26,wood,27)
    for(let k=0;k<14;k++){
      const curve=t=>[f(1.22*Math.cos(pi*t/14),4.69),3.68+.76*Math.sin(pi*t/14)]
      const [a,h]=curve(k),[q,H]=curve(k+1)
      b.beam(a,q,h,H,.192,wood,27)
    }
    statue(b,'mask',f(0,4.63),3.29,f.a,.47,0xb3855e,30,1,true)
    for(let k=0;k<28;k++)box(f,(k-13.5)*.326,4.62,.166,.39,4.39,.18,wood,27)
    yield
  }
}
export const jagannath={name:'Jagannath Temple',ne:'जगन्नाथ मन्दिर',at:p(0,0),radius:13,ids:[169429518],solids,floor,
  stops:[[...p(0,10.66),'Jagannath steps']],draw:withStatues(draw,26000)}
