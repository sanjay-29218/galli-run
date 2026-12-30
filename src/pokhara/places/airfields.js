// Runways, aprons and fences of both airports. © OpenStreetMap contributors, ODbL.
import {inside,length,mix,frame,white} from './site.js'
import {lay,strip,oblong,atan2,max,round,ink,ears} from './kit.js'
const cement=0xd4d5d0,yellow=0xeebb38
const dash=(b,P,u,v,w,d,c=white)=>lay(b,oblong(P,u,v,w,d),.115,c,50,3,[0,1,2,0,2,3])
// Two-stroke figures as they are painted at a threshold, 9 m by 18 m, read from +v.
function figure(b,P,n,u,v,s=1){
  const bar=(x,z,w,d)=>dash(b,P,u+x*s,v+z*s,w*s,d*s)
  const seg={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc'}[n]
  for(const k of seg)k==='a'?bar(0,-8,5,1.7):k==='d'?bar(0,8,5,1.7):k==='g'?bar(0,0,5,1.5):
    bar(/[bc]/.test(k)?2.2:-2.2,/[bf]/.test(k)?-4.4:4.4,1.3,8.6)
}
export function runway(b,p,q,w,ends,near){
  const l=length(p,q),a=atan2(q[1]-p[1],q[0]-p[0])-Math.PI/2,P=frame(p,a)
  lay(b,oblong(P,0,l/2,w+15,l+110),.04,0xb9b8a8,63,3,[0,1,2,0,2,3])
  lay(b,oblong(P,0,l/2,w,l+60),.075,cement,47,3.5,[0,1,2,0,2,3])
  if(!near)return
  for(let v=130;v<l-130;v+=60)dash(b,P,0,v,.9,30)
  for(const s of [-1,1]){
    dash(b,P,s*(w/2-1.3),l/2,.9,l)
    for(let i=0;i<(w>40?6:4);i++)for(const v of [22,l-22])dash(b,P,s*(2.6+i*3.4),v,1.7,30)
    for(const v of [310,l-310])dash(b,P,s*(w>40?9.5:6.5),v,w>40?7:4,48)
    // Rubber of many landings, and the edge lights every sixty metres.
    for(const end of [0,1])for(let i=0;i<9;i++){
      const v=170+i*31+17*Math.sin(i*5)
      lay(b,oblong(P,s*(2.6+.8*Math.cos(i*4)),end?l-v:v,.35+.2*(i%3),70),.09,i%2?0x9b9a98:0x85868a,47,3,[0,1,2,0,2,3])
    }
    for(let v=0;v<=l;v+=60){
      b.drum(...P(s*(w/2+2),v),.05,.16,.26,ink,50,.1,5)
      b.box(...P(s*(w/2+2),v),.17,.17,.31,.16,v<60?0x7fe39a:v>l-60?0xff6a55:0xfff2c0,a,89,89)
    }
  }
  const Q=frame(q,a+Math.PI)
  for(const [F,digits] of [[P,ends[0]],[Q,ends[1]]]){
    // Seen by the pilot who lands: the figures stand beyond the piano keys.
    const R=(u,v)=>F(-u,-v)
    figure(b,R,digits[0],-4.4,-60);figure(b,R,digits[1],4.4,-60)
    for(let i=-6;i<=6;i+=2)b.box(...F(i*w/14,-32),.4,.3,.05,.38,0xff6a55,a,89,89)
  }
}
export function taxi(b,path,w,near){
  for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i],l=length(p,q),P=frame(p,atan2(q[1]-p[1],q[0]-p[0]))
    lay(b,oblong(P,l/2,0,l+w*.45,w),.062,cement,47,3.5,[0,1,2,0,2,3])
  }
  if(near)for(let i=1;i<path.length;i++)strip(b,path[i-1],path[i],.32,.1,yellow)
}
export const apron=(b,poly,y=.068,c=cement,id=48)=>lay(b,poly,y,c,id,id===47?3.4:5)
// The mapped boundary crosses a few streets: leave them open. gaps: [x, z, radius].
export const opened=(runs,gaps)=>runs.flatMap(run=>{
  const out=[];let part=[run[0]]
  const end=()=>{if(part.length>1)out.push(part);part=[]}
  for(let i=1;i<run.length;i++){
    const p=run[i-1],q=run[i],l=length(p,q),dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l,cut=[]
    for(const [x,z,r] of gaps){const t=(x-p[0])*dx+(z-p[1])*dz,d=Math.hypot(x-p[0]-t*dx,z-p[1]-t*dz);if(d<r){const h=Math.sqrt(r*r-d*d);if(t+h>0&&t-h<l)cut.push([t-h,t+h])}}
    for(const [s,e] of cut.sort((a,b)=>a[0]-b[0])){if(s>0&&part.length)part.push(mix(p,q,s/l));end();if(e<l)part=[mix(p,q,e/l)]}
    if(part.length)part.push(q)
  }
  end();return out
})
// Block wall with bent posts and three strands of wire. Follows the ground bay by bay.
export function perimeter(b,runs,near,h=1.5){
  for(const run of runs)for(let i=1;i<run.length;i++){
    const p=run[i-1],q=run[i],n=max(1,round(length(p,q)/15))
    for(let j=0;j<n;j++){
      const s=mix(p,q,j/n),e=mix(p,q,(j+1)/n)
      b.wall(s,e,-.4,h,0xb4c8dc,53,7,1)
      if(near){
        b.wall(s,mix(s,e,.012),h,h+.95,0x8d8a82,49)
        for(const y of [h+.35,h+.75])b.wall(s,e,y,y+.045,0x6c7072,50)
      }
    }
  }
}
export const wallsOf=(runs,w=.4)=>runs.flatMap(run=>run.slice(1).map((q,i)=>{const p=run[i],l=length(p,q);return oblong(frame(p,atan2(q[1]-p[1],q[0]-p[0])),l/2,0,l,w)}))
export const within=(poly,x,z)=>inside(poly,x,z)
export {ears}
