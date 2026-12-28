// The nine-storey tower abuts Gaddi Baithak on the southwest corner of
// the brick palace. OSM 910121098 includes the first length of the east wing.
import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
const site=precinct(-189.04,229.05,.154),{p,frame,block,solids}=site
const wood=0x977460,brick=0xeebda3,stone=0xd7bfa5
block(5.08,0,22.24,11.26)
const roofs=[[12.14,11.34,16.34,15.52,10.45,1.91,5.18],
  [11.06,10.41,16.3,15.95,15.87,2.14,4.43],
  [9.93,8.93,14.14,13.14,21.36,1.93,3.74],
  [8.57,7.61,12.53,11.57,26.21,1.75,.12]]
export function palaceWindow(b,f,x,z,y,w,h,d,project=false){
  const box=(u,v,a,r,t,l,c,id)=>b.box(...f(u,v),a,r,t,l,c,f.a,id,id)
  const depth=project?.68:.17
  box(x,z+depth*.41,w,depth,y,h,wood,29)
  if(!d)return
  for(const s of [-1,1]){
    box(x+s*(w*.5-.08),z+depth,.164,.18,y,h,wood,27)
    if(project)b.beam(f(x+s*w*.35,z),f(x+s*w*.44,z+depth+.11),y-.54,y,.15,wood,27)
  }
  if(project&&w>2){
    for(let i=0;i<3;i++){
      const X=x+w*(i-1)*.312
      box(X,z+depth+.05,.262*w,.075,y+.37,h-.69,0x745641,29)
      for(const s of [-1,1])box(X+s*w*.13,z+depth+.124,.084,.13,y+.26,h-.37,0xb79376,27)
    }
  }
  const n=Math.max(1,Math.round(w/1.07))
  for(let i=1;i<n;i++)box(x+w*(i/n-.5),z+depth,.124,.135,y,h,wood,27)
  box(x,z+depth*.64,w+.38,depth+.29,y-.05,.154,wood,30)
  box(x,z+depth*.68,w+.45,depth+.31,y+h-.13,.195,wood,27)
  if(project)box(x,z+depth,w+.21,.2,y+.24,.08,stone,28)
}
function* draw(b,d){
  const {box,masonry,roof}=site.tools(b,d)
  masonry(11.09,0,10.22,11.2,.03,10.49,brick,37)
  roof(11.45,0,12.5,14.28,10.51,1.79,.2,0,58,0xd3b498)
  for(let j=0;j<4;j++){
    const [w,D,W,L,y,rise,neck]=roofs[j]
    const base=j?roofs[j-1][4]+roofs[j-1][5]-.08:.03
    masonry(0,0,w,D,base,y-base+.2,brick,37)
    roof(0,0,W,L,y,rise,neck,0,58,0xd1b699,12)
    yield
    for(let k=0;k<4;k++){
      const f=frame(0,0,k*Math.PI/2),l=k%2?D:w,r=(k%2?w:D)/2,edge=(k%2?W:L)/2
      if(j===0&&k===3)continue
      if(j===0){
        for(const h of [.12,3.09,5.71,6.49])box(f,0,r,l+.22,.25,h,.18,stone,53)
        for(const x of [-.33,0,.33]){
          palaceWindow(b,f,x*l,r,3.74,1.46,1.53,d)
          palaceWindow(b,f,x*l,r,7.03,x?2.12:4.46,2.42,d,!x)
        }
        if(d)for(const s of [-1,1])palaceWindow(b,f,s*l*.335,r,1.7,.95,.66,d)
        if(k===2)palaceWindow(b,f,0,r,.11,2.92,2.66,d)
      }else{
        palaceWindow(b,f,0,r,base+.44,j===1?1.64:l*.48,y-base-1.05,d,j>1)
        for(const s of [-1,1])palaceWindow(b,f,s*l*.369,r,base+.53,1.05,y-base-1.27,d)
      }
      box(f,0,r+.11,l+.59,.51,y-.47,.32,wood,27)
      if(!d)continue
      for(let i=-8;i<=8;i++){
        const t=i/8,X=t*(l/2+1.89)
        b.beam(f(t*l/2,r-.16),f(X,edge-.15),y-.17,y-.13+.36*t**6,.127,wood,30)
        if(i%2===0){
          b.beam(f(t*l/2,r-.02),f(X*.94,edge-.48),y-1.82,y-.12+.29*t**6,.23,wood,27)
          box(f,t*l/2,r+.13,.34,.29,y-2.1,.46,wood,27)
        }
      }
    }
    yield
  }
  for(const s of [-1,1]){
    const f=frame(11.09,0,s===1?0:Math.PI)
    for(const x of [-3.3,0,3.3])for(const y of [3.54,7.1])palaceWindow(b,f,x,5.63,y,y>6?2.83:1.47,y>6?2.4:1.69,d,y>6)
    if(d)for(const x of [-3.3,0,3.3])palaceWindow(b,f,x,5.63,1.7,.95,.66,d)
    for(const y of [.26,3.12,5.72,9.89])box(f,0,5.65,10.16,.22,y,.19,wood,27)
  }
  box(p,0,0,3.27,.53,27.38,.61,wood,58)
  for(let i=-2;i<=2;i++)b.lathe(...p(i*.69,0),[[.18,27.78],[.22,28.09],[.09,28.22],[.14,28.34],[0,i===0?29.18:28.73]],0xdcb057,56,d?24:8)
}
export const basantapurTower={name:'Basantapur Tower',ne:'नौतले दरबार',at:p(0,0),radius:21,far:660,ids:[910121098],solids,
  stops:[[...p(1,14),'Nine-storey tower']],draw:withStatues(draw,20000)}
