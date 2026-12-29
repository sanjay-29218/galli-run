// Kumari House, relation 2688997. The local OSM extract gives bounds but
// omits the rings of the relation. Fit the courtyard to the adjoining party walls.
import {precinct} from './golden-temple.js'
import {statue,withStatues} from '../statues.js'
import {palaceWindow} from './basantapur-tower.js'

const site=precinct(-250.35,250.44,Math.PI+.181),{p,frame,block,steps,solids,floor}=site
const brick=0xe6ad96,wood=0x85604d,stone=0xd6c8b5,gold=0xd6a349,signs=[-1,1],pi=Math.PI
steps.push([0,0,10.22,13.6,.094,0xefdfc9,54],[0,9.85,2.85,6.1,.23,stone,54])
steps.push([0,13.05,2.85,.3,.12,stone,54])
for(const s of signs){
  block(s*7.78,0,5.36,24.8)
  block(s*3.25,9.6,3.71,5.6)
  block(s*2.14,13.19,1.21,1.52)
}
block(0,-9.6,10.2,5.6)
function arch(b,f,x,z,y,w,r){
  const n=w<.8?8:14
  const pt=i=>[f(x+w*Math.cos(i*pi/n),z),y+r*Math.sin(i*pi/n)]
  for(let i=0;i<n;i++){
    const [a,h]=pt(i),[q,H]=pt(i+1)
    b.beam(a,q,h,H,.143,wood,27)
    b.quad([[a,y-.035],[q,y-.035],[q,H],[a,h]],wood,27)
  }
}
function* draw(b,d){
  const {box,masonry}=site.tools(b,d)
  for(const s of signs){
    masonry(s*7.78,0,5.36,24.8,.025,9.81,brick,37)
    masonry(s*3.25,9.6,3.71,5.6,.025,3.11,brick,37)
    masonry(s*2.14,13.19,1.21,1.52,.03,.61,stone,53)
    masonry(s*2.14,13.19,1.29,1.61,.64,.17,stone,54)
    if(d)statue(b,s>0?'singha':'singhini',p(s*2.14,13.19),.81,p.a,.85,0xede2ca,51,0)
    yield
  }
  masonry(0,-9.6,10.2,5.6,.025,9.81,brick,37)
  masonry(0,9.6,10.2,5.6,3.13,6.705,brick,37)
  b.flat([p(-1.39,6.8),p(1.39,6.8),p(1.39,12.4),p(-1.39,12.4)],3.13,wood,30)
  if(d)for(let i=0;i<6;i++)box(p,0,7.1+i*.97,2.86,.16,2.98,.16,wood,27)
  // A continuous four-sided roof around an open sky well. Adjacent wings
  // meet exactly along the hip, including the inner valley rafters.
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*pi/2)
    const w=j%2?12.4:10.46,r=j%2?10.46:12.4,u=j%2?6.8:5.1,v=j%2?5.1:6.8
    for(const s of signs){
      const edge=s>0?r+1.22:v-.83,span=s>0?w+1.22:u-.83
      const n=d?Math.round(span*2):3
      const pt=(t,k)=>[f(t*(span+((w+u)/2-span)*k),edge+((r+v)/2-edge)*k),9.78+1.56*(.63*k+.37*k*k)+.2*t**6*(1-k)]
      for(let i=0;i<n;i++){
        const t=i*2/n-1,T=(i+1)*2/n-1,[a,y]=pt(t,0),[q,Y]=pt(T,0)
        for(let k=0;k<3;k++)b.quad([pt(t,k/3),pt(T,k/3),pt(T,(k+1)/3),pt(t,(k+1)/3)],0xa58f7c,58,span/n,.73)
        b.quad([[a,y-.24],[q,Y-.24],[q,Y],[a,y]],0xa93f36,50)
        b.quad([[a,y-.23],[q,Y-.23],[f(T*(s>0?w:u),s>0?r:v),9.45],[f(t*(s>0?w:u),s>0?r:v),9.45]],wood,30,2)
        if(d){
          b.beam(f(t*(s>0?w:u),s>0?r:v),a,9.5,y-.16,.104,wood,30)
          if(i%2===0)b.beam(f(t*(s>0?w:u),s>0?r:v),a,8.17,y-.25,.17,wood,27)
          b.quad([[a,y-.21],[f((t+T)*span/2,edge),y-.44],[q,Y-.21],[q,Y-.19]],0xe4b764,28)
        }
      }
    }
    b.beam(f(-(w+u)/2,(r+v)/2),f((w+u)/2,(r+v)/2),11.44,11.44,.19,wood,58)
    yield
    for(const inner of [false,true]){
      const depth=inner?-v:r,L=inner?u:w,g=inner?frame(0,0,j*pi/2+pi):f
      const front=!j&&!inner,opening=!j
      for(const y of [3.27,6.32,9.23])box(g,0,depth,L*2+.08,.38,y,.21,wood,27)
      const n=inner?1:3
      for(let i=-n;i<=n;i++){
        const x=i*(L-.25)/(n+.42)
        const centre=i===0
        if(!centre||!opening)palaceWindow(b,g,x,depth,.7,centre?1.98:1.27,1.61,d)
        palaceWindow(b,g,x,depth,3.99,centre?2.05:1.43,1.59,d)
        if(d&&(front||inner)){
          arch(b,g,x,depth+.27,5.62,centre?1.06:.76,.61)
          const r=centre?.89:.58
          for(let k=0;k<12;k++){
            const t=k*pi/6
            b.beam(g(x+.17*Math.cos(t),depth+.29),g(x+r*Math.cos(t),depth+.29),4.87+.17*Math.sin(t),4.87+.66*Math.sin(t),.044,0xb38d67,30)
          }
          b.blob(...g(x,depth+.34),4.85,.164,.164,.059,0xb78f6e,27,8,g.a)
        }
      }
      for(const i of [-1,0,1])palaceWindow(b,g,i*L*.644,depth,6.91,i===0?L*.48:L*.41,1.94,d,true)
      if(!d)continue
      yield
      if(opening){
        for(const s of signs){
          box(g,s*1.49,depth+.13,.34,.47,.09,3.15,wood,27)
          box(g,s*1.29,depth+.28,.12,.22,.09,3.09,0xbe8e65,27)
        }
        box(g,0,depth+.34,3.94,.56,2.99,.31,wood,27)
        arch(b,g,0,depth+.48,3.28,1.39,.85)
        statue(b,'mask',g(0,depth+.54),2.95,g.a,.43,0xad7754,30,2,true)
      }
      if(front||inner)for(const i of [-1,0,1]){
        const x=i*L*.644
        for(let k=-1;k<=1;k++){
          const u=x+k*L*.135
          arch(b,g,u,depth+.64,8.47,L*.069,.46)
          box(g,u,depth+.641,L*.114,.05,7.44,1.02,0x584034,29)
        }
      }
      if(inner||front)for(const s of signs){
        for(const i of [1,2]){
          const x=s*i*L*.211
          box(g,x,depth+.17,.19,.3,6.34,2.95,wood,27)
          box(g,x,depth+.26,.34,.34,8.64,.39,wood,27)
        }
      }
      yield
    }
  }
  for(const i of [-1,0,1]){
    const q=p(i*.54,9.6)
    b.lathe(...q,[[.18,11.41],[.21,11.61],[.12,11.75],[.19,11.88],[.066,12.06],[0,i===0?12.74:12.39]],gold,56,d?24:8)
  }
  b.beam(p(0,9.6),p(0,13.7),11.58,9.93,.13,gold,56)
  box(p,0,13.72,.24,.07,8.61,1.34,gold,32)
}
export const kumariGhar={name:'Kumari Ghar',ne:'कुमारी घर',at:p(0,0),radius:20,solids,floor,ids:[2688997],
  stops:[[...p(0,15.78),'Lion gate']],draw:withStatues(draw,41000)}
