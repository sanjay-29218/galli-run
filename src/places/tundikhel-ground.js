// OpenStreetMap metres. The north end drops through several terrain cells.
// Cut every ground layer on the height grid. Only individual buildings are level.
import {ShapeUtils,Vector2} from 'three'
import {lettering} from './valley-signs.js'
import {rise} from '../terrain.js'
import {frame,craft,pi,signs,iron,brass} from './ktm-craft.js'
import {level} from './lean.js'

export const common=[[469.4,420.2],[722.9,428.8],[733.2,678.1],[731.9,683],[725.3,691.2],[720.6,699.4],[717.2,714.6],[708.8,719.9],[621.7,701.1],[614.2,693.4],[609.9,687.8],[604.4,683.4],[597.3,680.5],[588.4,679.1],[580.1,679.5],[573.8,681.4],[566.5,687],[562.3,688.2],[554.6,688],[508.4,676.9],[469.5,667.6],[459.4,661.7],[453.7,651.7],[453.8,641]]
export const parade=[common[0],common[1],[718.3,215.9],[712,215.7],[712.5,209.8],[712.8,204.4],[717.8,204.9],[716,178.7],[489.9,161.5],[485.9,192.6],[485,198.5],[511,199],[508.4,248.7],[481.7,250.4],[481.4,262.7],[483.6,272],[489.1,282.9],[492.4,294.3],[492.6,308.2],[489.1,320.6],[484.5,331.3],[480.1,338.3]]
export const khula=[[527.1,22.2],[524.2,48.5],[519.6,53.3],[512,64.3],[493.7,132.7],[492.3,155.1],[715.6,172.8],[701.3,86.1]]
export const park=[[612.1,-53.5],[669.2,-31.7],[689.7,-2.9],[694.6,2.5],[697.4,7.3],[700.7,45.2],khula[7],khula[0],[528.8,17.8],[526.5,6.8],[529.7,-78.9],[542.9,-94.2],[548.8,-93.3]]
export const mix=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t]
export const rect=(f,w,d,x=0,z=0)=>[f(x-w/2,z-d/2),f(x+w/2,z-d/2),f(x+w/2,z+d/2),f(x-w/2,z+d/2)]
export const ring=(x,z,r,n=20)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*pi/n),z+r*Math.sin(i*2*pi/n)])
export const faces=ps=>ShapeUtils.triangulateShape(ps.map(p=>new Vector2(...p)),[])
export function surface(b,ps,y,c,id=45){
  for(const tri of faces(ps))b.cut(tri.map(i=>[...ps[i],y,ps[i][0]/2.5,ps[i][1]/2.5]),c,id)
}
export function strip(b,p,q,w,y,c,id=60){
  const [x,z]=mix(p,q,.5),u=q[0]-p[0],v=q[1]-p[1]
  b.cut(rect(frame(x,z,Math.atan2(v,u)),Math.hypot(u,v)+.04,w).map(([a,d])=>[a,d,y,a/2,d/2]),c,id)
}
// Keep a horizontal datum through the width of a roof, stair or pool.
export function horizontal(b,p){
  const h=rise(...p),out=Object.create(b)
  out.vert=(v,y,...rest)=>b.vert(v,y+h-rise(...v),...rest)
  return out
}
export function inside(ps,x,z){
  let hit=false
  for(let i=0,j=ps.length-1;i<ps.length;j=i++){
    const [u,v]=ps[i],[a,d]=ps[j]
    if((v>z)!==(d>z)&&x<u+(z-v)*(a-u)/(d-v))hit=!hit
  }
  return hit
}
export const grounds=(x,z)=>x>=452&&x<=734&&z>=-95&&z<=720&&
  (inside(common,x,z)||inside(parade,x,z)||inside(khula,x,z)||inside(park,x,z))
export const solids=[],trees=[],visitors=[],entrances=[],runs=[]
export function tree(x,z,kind,s=1,h=.03){trees.push([x,z,kind,s,h])}
export function row(p,q,n,types=['jacaranda','camphor','pipal','silkoak']){
  for(let i=0;i<n;i++){
    const [x,z]=mix(p,q,(i+.45+.19*Math.cos(i*2))/n)
    tree(x+.92*Math.sin(i*7),z+.94*Math.cos(i*11),types[i%types.length],1.02+.18*Math.cos(x+z))
  }
}
// Leave actual openings in both geometry and collision. Portions of the OSM
// boundary sharing the kerb are inset to stay on the park side of the pavement.
export function fence(ps,gates={},kind='iron'){
  const spans=[]
  function run(p,q){
    const [x,z]=mix(p,q,.5),u=q[0]-p[0],v=q[1]-p[1],w=Math.hypot(u,v),a=Math.atan2(v,u)
    if(w<.1)return
    spans.push({x,z,w,a,kind})
    solids.push(rect(frame(x,z,a),w+.08,.34))
  }
  for(let i=1;i<ps.length;i++){
    const p=ps[i-1],q=ps[i],gate=gates[i]
    if(!gate){run(p,q);continue}
    const [t,width,closed]=gate,[x,z]=mix(p,q,t),a=Math.atan2(q[1]-p[1],q[0]-p[0]),f=frame(x,z,a)
    run(p,f(-width/2,0));run(f(width/2,0),q)
    for(const s of signs)solids.push(rect(f,.65,.65,s*width/2))
    if(closed)solids.push(rect(f,width,.19))
    else entrances.push([x,z,a,width])
    spans.push({x,z,a,w:width,kind:'gate',closed})
  }
  runs.push(...spans)
  return spans
}
export function* railings(b,spans,near){
  for(const {x,z,w,a,kind,closed} of spans){
    const f=frame(x,z,a),{box,panel}=craft(b,f)
    if(kind==='gate'){
      for(const s of signs){
        box(s*w/2,0,.68,.68,-.08,2.63,0xeee4cd,53)
        box(s*w/2,0,.87,.87,2.55,.18,0xf4eee0,54)
        box(s*w/2,0,.31,.31,2.73,.32,0xffe6ad,89)
      }
      if(!closed){
        const word=z<0?'शंखधर उद्यान':z<170?'खुलामञ्च':'टुँडिखेल'
        const tint=z<0?0x205949:0x304a58
        box(0,0,w-.54,.22,2.53,.91,tint,50)
        if(near)for(const s of signs){
          const face=s===1?f:frame(x,z,a+pi)
          lettering(b,face,word,0,.124,2.99,Math.min(3.15,w*.62),.56,0xfff5d9)
        }
        continue
      }
    }
    const park=kind==='park',metal=park?0x19664e:iron,low=kind==='divider',n=Math.ceil(w/(!near?13:low?5.5:4.35)),d=w/n
    for(let j=0;j<n;j++){
      const u=d*(j+.5)-w/2
      if(!low&&!closed){
        box(u,0,d,.32,-.09,.55,park?0xf39b98:kind==='brick'?0xe6ad94:0xe6dece,park||kind==='brick'?59:53)
        if(near)box(u,0,d,.39,.46,.085,park?0xdb8380:0xd6d3c9,54)
        if(park)box(u-d/2,0,.41,.62,0,.91,0xea9794,59)
      }
      const h=low?1.16:closed?2.28:park?2.34:2.03
      box(u-d/2,0,low?.085:.17,low?.085:.17,0,h+.12,metal,56)
      for(const y of [low?.25:closed?.14:.68,h-.11])panel(u,0,d,y,.064,metal,56)
      if(!near||low)continue
      const k=Math.ceil(d/(level()===0?.34:.208))
      for(let m=0;m<k;m++){
        const e=u-d/2+d*(m+.5)/k
        panel(e,0,.046,closed?.11:.54,h-(closed?.11:.54),metal,56)
        if(level()>0){
          for(const [r,y] of [[-.056,h],[.056,h],[0,h+.14]])b.vert(f(e+r,0),y,park?metal:brass,56,r,y)
        }
      }
      if(j%12===11)yield
    }
    if(w>30)yield
  }
}
export function lamp(b,x,z){
  b.drum(x,z,0,.126,4.1,iron,56,.064,6)
  b.drum(x,z,4.1,.16,.4,0xffedbd,89,.29,8)
  b.drum(x,z,4.5,.35,.18,iron,56,.062,8)
}
