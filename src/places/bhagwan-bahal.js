// Bikramsila Mahabihar, Thabahil. OSM 201527639 encloses the whole bahal.
// Leave the east entrance across from the existing passage on way 1159185293.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {votive} from './jana-bahal.js'
import {palaceWindow} from './basantapur-tower.js'

const site=precinct(344.15,-1059.99,.19),{p,frame,block,steps,solids,floor}=site
const pi=Math.PI,wood=0x97674d,brick=0xe4b396,red=0xac4534,soot=0x5e4e4d,stone=0xc6afa0,bronze=0xb28a52,gold=0xd7a454
const shrine=frame(-5.31,.93,-pi/2),stupa=frame(2.07,4.12,-pi/2)
steps.push([0,0,16.62,15.12,.081,0xdbc6b5,54],[-4.86,.93,6.88,6.63,.265,stone,54],[-5.04,.93,6.21,6.07,.451,stone,54])
block(-5.31,.93,5.87,5.78)
block(.01,-5.71,16.6,3.7)
block(6.59,-1.99,3.4,3.74)
block(6.59,5.18,3.4,4.75)
block(2.07,4.12,1.51,1.51)
function* draw(b,d){
  const {box,masonry,roof}=site.tools(b,d)
  masonry(.01,-5.71,16.6,3.7,.01,5.76,brick,37)
  for(const [v,h] of [[-1.99,3.74],[5.18,4.75]])masonry(6.59,v,3.4,h,.01,2.99,brick,37)
  masonry(6.59,1.85,3.4,11.42,3,2.77,brick,37)
  b.flat([p(4.89,-.12),p(8.29,-.12),p(8.29,2.805),p(4.89,2.805)],3,wood,30)
  roof(0,-5.71,18.07,5.45,5.68,1.38,.13,0,58,0xe2b99b)
  roof(6.59,1.24,5.24,14.28,5.68,1.36,.13,0,58,0xd7b397)
  yield
  // Five arched, screened bays under timber shutters on the north range.
  for(const [f,L,n] of [[frame(-1.72,-3.86),13.22,5],[frame(4.89,1.85,pi/2),11.42,4]]){
    for(const y of [.29,2.91,5.34])if(n===5||y>2)box(f,0,0,L,.24,y,.19,wood,27)
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*L/n
      palaceWindow(b,f,x,0,3.49,1.41,1.52,d)
      if(n===4&&Math.abs(x)<2)continue
      b.wall(f(x-.95,.053),f(x+.95,.053),.48,1.79,wood,29,2,2)
      if(!d)continue
      for(const s of [-1,1])box(f,x+s*.97,.09,.14,.17,.46,1.34,wood,27)
      const arc=i=>[f(x+.97*Math.cos(pi*i/16),.091),1.79+.88*Math.sin(pi*i/16)]
      for(let i=0;i<16;i++){
        const [a,h]=arc(i),[q,H]=arc(i+1)
        b.quad([[a,1.78],[q,1.78],[q,H],[a,h]],wood,29,.125,1)
        b.beam(a,q,h,H,.144,wood,27)
        b.beam(f(x,.144),a,1.79,h,.047,soot,30)
      }
    }
    if(d)for(let i=-7;i<=7;i++)b.beam(f(i*L/15,0),f(i*L/15,.86),4.53,5.59,.115,wood,27)
    yield
  }
  for(const s of [-1,1]){
    box(p,6.59,1.34+s*1.53,3.56,.29,.081,2.92,wood,27)
    for(const x of [4.88,8.29]){
      box(p,x,1.34+s*1.48,.43,.28,.081,3.05,wood,27)
      if(s===1)box(p,x,1.34,.42,3.55,2.82,.31,wood,27)
    }
    palaceWindow(b,frame(8.29,1.34,-pi/2),s*3.46,0,3.35,1.78,1.71,d)
  }
  palaceWindow(b,frame(8.29,1.34,-pi/2),0,0,3.35,2.34,1.71,d,true)
  yield
  // Broad clay-tiled skirt and a vermilion upper sanctuary.
  for(const [w,W,y,Y,h,r] of [[5.78,8.47,.451,3.88,1.68,1.94],[3.86,6.47,5.47,7.41,1.47,.94],[1.96,4.12,8.77,10.06,1.11,.096]]){
    masonry(-5.31,.93,w,w,y,Y-y+.13,w>5?brick:red,w>5?37:50)
    masonry(-5.31,.93,w+.22,w+.22,Y-.44,.26,wood,27)
    roof(-5.31,.93,W,W,Y,h,r,w/2,58,0xceb097,12)
    yield
    if(!d)continue
    for(let i=0;i<4;i++){
      const f=frame(-5.31,.93,i*pi/2),z=w/2
      for(let k=-6;k<=6;k++){
        const t=k/6
        b.beam(f(t*z,z),f(t*W/2,W/2),Y-.28,Y-.1+.36*t**6,.12,wood,30)
        if(k%2===0)box(f,t*z,z+.08,.16,.18,y,Y-y-.22,wood,27)
      }
      if(w<5)palaceWindow(b,f,0,z,y+.19,w*.48,Y-y-.61,d)
      else if(i!==3)for(const x of [-1.49,1.49])palaceWindow(b,f,x,z,1.11,1.55,1.86,d)
      yield
    }
  }
  b.lathe(...shrine(0,0),[[.28,11.13],[.35,11.26],[.15,11.39],[.21,11.61],[.13,11.8],[.18,11.84],[0,12.32]],gold,56,d?24:8)
  box(shrine,0,2.99,3.53,.18,.46,2.69,wood,30)
  for(const s of [-1,1]){
    box(shrine,s*1.36,3.14,.27,.34,.45,2.51,gold,32)
    box(shrine,s*.59,3.12,1.13,.13,.54,2.31,0x955d43,29)
    if(d){
      const x=s*.568
      box(shrine,x,3.204,.97,.084,.57,2.23,0x6f4d39,27)
      box(shrine,x,3.26,.71,.072,.77,1.84,0x9b644b,29)
      for(const h of [.63,1.47,2.57])box(shrine,x,3.31,1.14,.067,h,.111,wood,27)
      b.blob(...shrine(s*.218,3.375),1.59,.078,.088,.062,gold,56,12)
      for(let j=0;j<6;j++)box(shrine,s*1.36,3.33,.26,.075,.6+.38*j,.205,bronze,28)
    }
    if(d)statue(b,'singha',shrine(s*1.67,3.39),.451,shrine.a,.42,soot,53,1,true)
  }
  box(shrine,0,3.21,3.42,.38,2.87,.23,gold,28)
  if(d)statue(b,'mask',shrine(0,3.42),2.73,shrine.a,.39,gold,56,1,true)
  yield
  votive(b,stupa,.97,d)
}
export const bhagwanBahal={name:'Bhagwan Bahal',ne:'विक्रमशील महाविहार',at:p(0,0),radius:15,ids:[201527639],solids,floor,
  stops:[[...p(24.43,2.68),'Bahal passage']],draw:withStatues(draw,21000)}
