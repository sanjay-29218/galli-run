import {precinct} from './golden-temple.js'
import {withStatues} from '../statues.js'
import {statue,lean,rafter} from './lean.js'
export const stone=0xd5cec2,ash=0xbdb5a7,gold=0xc8943e,goldBright=0xdaa54a,wood=0xd7b499,lightWood=0xf7dcba,
  brick=0xf2cfbb,tile=0xe4c0a2,signs=[-1,1]
export const court=(x,z,a=0)=>precinct(x,z,a)
export function place(name,ne,at,radius,ids,sites,stops,draw,far=490){
  return {name,ne,at,radius,ids,solids:sites.flatMap(s=>s.solids),floor(x,z){
    let h=null
    for(const s of sites){const y=s.floor(x,z);if(y!==null)h=Math.max(h,y)}
    return h
  },stops,draw:withStatues(lean(draw),25000),far}
}
// Each stair flight ends flush against the next platform. Only the narrow
// treads need extra floor rectangles. The caps share their collision height.
export function terraces(s,w,n,inset,rise,count,width,rock=false){
  const run=inset/count
  for(let i=0;i<n;i++){
    const d=w-2*i*inset,y=.08+rise*i
    s.steps.push([0,0,d,d,y+rise,rock?stone:brick,rock?53:59])
    for(let j=0;j<count-1;j++)s.steps.push([0,d/2+(count-1.5-j)*run,width,run+.002,y+(j+1)*rise/count,stone,54])
  }
  return (b,near)=>{
    const t=s.tools(b,near)
    for(let i=0;i<n;i++){
      const d=w-2*i*inset,y=.08+rise*(i+1)
      t.masonry(0,0,d+.1,d+.1,y-.14,.14,stone,54)
      if(near){
        t.masonry(0,0,d+.055,d+.055,y-.24,.09,ash,53)
        for(const k of signs)b.beam(s.p(k*width/2,d/2+inset),s.p(k*width/2,d/2),y-rise+.22,y+.22,.22,ash,53)
      }
    }
    return t
  }
}
// A gilded roof: embossed panels, brass mouldings and raised ribs on the
// same swept curve as the tiled ones.
export function gildedRoof(b,near,s,u,v,w,d,y,rise,neck,o={}){
  const {id=32,col=gold,panels=8,rows=3,ribs=2}=o
  const f0=s.frame(u,v),n=near?panels:2,m=near?rows:1
  for(let j=0;j<4;j++){
    const f=s.frame(u,v,j*Math.PI/2),W=(j%2?d:w)/2,D=(j%2?w:d)/2,slope=Math.min(W,D)-neck
    const pt=(t,r)=>[f(t*(W-slope*r),D-slope*r),y+rise*(.37*r+.63*r*r)+Math.pow(t,6)*(1-r)*Math.min(.39,D*.09)]
    for(let i=0;i<n;i++){
      const t=i*2/n-1,T=(i+1)*2/n-1,[l,h]=pt(t,0),[q,H]=pt(T,0)
      if(near){
        b.quad([[l,h-.17],[q,H-.17],[q,H],[l,h]],gold,28)
        b.beam(l,q,h-.16,H-.16,.14,gold,56)
      }
      for(let k=0;k<m;k++)b.quad([pt(t,k/m),pt(T,k/m),pt(T,(k+1)/m),pt(t,(k+1)/m)],col,id,2*W/n,slope/m/2,i*2*W/n,-k*slope/m/2)
    }
    if(near)for(let i=0;i<=ribs+1;i++){
      const t=-1+2*i/(ribs+1),a=pt(t,.03),c=pt(t,.95)
      b.beam(a[0],c[0],a[1]+.02,c[1]+.02,.075,gold,56)
    }
  }
  const X=(w-Math.min(w,d))/2+neck,Z=(d-Math.min(w,d))/2+neck
  b.flat([f0(-X,-Z),f0(X,-Z),f0(X,Z),f0(-X,Z)],y+rise,col,id,undefined,1)
  if(near&&Math.abs(w-d)>1)b.box(...s.p(u,v),2*X+.08,2*Z+.08,y+rise-.05,.15,gold,s.p.a,56,56)
}
// Gilded lotus-base pinnacle: bell, vase, umbrella, bead and pointed tip.
export function pinnacle(b,near,s,y,k,u=0,v=0){
  const prof=[[.5,0],[.62,.1],[.42,.2],[.28,.31],[.4,.45],[.32,.6],[.17,.7],[.24,.8],[.16,.92],[.1,1.06],
    [.2,1.15],[.22,1.32],[.1,1.52],[.05,1.78],[.1,1.9],[.03,2.12],[0,2.26]]
  b.lathe(...s.p(u,v),prof.map(([r,h])=>[r*k,y+h*k]),0xf0b64a,56,near?10:5)
}
// Carved wooden torana: projecting lintel, flared openwork arch, gilt border.
export function torana(b,f,x,y,v,w,{gilt=false,steps=4}={}){
  const c=gilt?gold:wood,id=gilt?32:27,edge=gilt?goldBright:0xf5cb6c,eid=gilt?56:28
  const put=(u,z,sw,sd,sy,sh,col,tid,top=tid,k=1)=>b.box(...f(u,z),sw,sd,sy,sh,col,f.a,tid,top,k)
  put(x,v,w*1.22,.3,y-.2,.25,c,id===27?30:32)
  put(x,v+.02,w*1.26,.36,y+.03,.075,edge,eid)
  const R=w*.5,rise=w*.58
  for(let i=0;i<steps;i++){
    const a0=Math.PI*i/steps,a1=Math.PI*(i+1)/steps
    const P=a=>[x+R*Math.cos(a),y+rise*Math.sin(a)]
    const Q=a=>[x+R*.68*Math.cos(a),y+rise*.68*Math.sin(a)]
    const p0=P(a0),p1=P(a1),q0=Q(a0),q1=Q(a1)
    b.quad([[f(p0[0],v+.02),p0[1]],[f(p1[0],v+.02),p1[1]],[f(q1[0],v+.02),q1[1]],[f(q0[0],v+.02),q0[1]]],c,id,.5,.35)
    b.beam(f(p0[0],v+.05),f(p1[0],v+.05),p0[1]-.06,p1[1]-.06,.13,edge,eid)
    b.beam(f(q0[0],v+.06),f(q1[0],v+.06),q0[1]-.04,q1[1]-.04,.08,gilt?goldBright:gold,gilt?56:28)
  }
  for(const side of signs)b.blob(...f(x+side*R,v+.1),y+.02,.14,.19,.15,gilt?gold:ash,gilt?32:53,6,f.a)
  b.blob(...f(x,v+.11),y+rise+.03,.17,.22,.1,c,id,6,f.a)
  b.blob(...f(x,v+.17),y+rise+.11,.075,.09,.05,edge,gilt?56:32,5,f.a)
}
// Swept tile hips, freestanding gallery, carved tympana, diagonal tunal
// struts, hanging bells and gilded ridge finials. Widths exclude ridge length.
export function* tower(b,near,s,t,base,tiers,stretch=0,walk=1.1){
  const {box,masonry,roof}=t
  for(const [i,[w,W,y,h,r]] of tiers.entries()){
    masonry(0,0,w+stretch,w,base,y-base+.19,brick,59)
    roof(0,0,W+stretch,W,y,h,r,0,58,i%2?0xd6b498:tile)
    if(near)for(let j=0;j<4;j++){
      const f=s.frame(0,0,j*Math.PI/2),L=w+(j%2?0:stretch),D=(w+(j%2?stretch:0))/2
      const l=L+(i?0:2*walk),d=D+(i?0:walk),E=D+(W-w)/2,A=L/2+(W-w)/2
      for(const Y of [base+.03,y-.54,y-.25])box(f,0,d,l+.26,.29,Y,.19,wood,30)
      box(f,0,d,l+.31,.32,y-.36,.08,gold,28)
      const n=2*Math.ceil(l/3.4)+1
      for(let k=0;k<=n;k++){
        const u=k*2/n-1,x=u*(l/2-.11)
        box(f,x,d,.21,.23,base,y-base-.33,wood,27)
        box(f,x,d,.35,.36,y-.84,.31,wood,30,30,1.46)
        rafter(b,f(x,d),f(u*(A-.32),E-.3),y-1.55,y+.03+.29*u**6,.21,lightWood,30)
        if(!i)box(f,x,d,.32,.32,base,.29,stone,53)
        if(k<n){
          const x0=x+.11,x1=x+(l-.22)/n-.11,mid=(x0+x1)/2
          const y0=base+(i?.28:.7),y1=i?y-.9:base+2.15
          if(y1>y0+.3&&(i||(Math.abs(mid)>1.15&&Math.abs(mid-L*.31)>1.12)))
            b.wall(f(x0,D+.095),f(x1,D+.095),y0,y1,i?wood:0xe8cdb0,29,
              Math.max(1,Math.round((x1-x0)/1.05)),Math.max(1,Math.round((y1-y0)/1.05)))
        }
      }
      // One gilded bell finial on each physical corner of the roof.
      const rw=W+stretch,rd=W,RW=(j%2?rd:rw)/2,RD=(j%2?rw:rd)/2
      const corner=f(RW,RD),ey=y+Math.pow(1,6)*Math.min(.39,RD*.09)+.04
      b.lathe(corner[0],corner[1],[[.11,ey],[.17,ey+.07],[.08,ey+.25],[0,ey+.5]],gold,56,4)
      if(!i){
        const rich=j===0&&near
        for(let k=-1;k<=1;k++){
          const x=k*L*.31
          box(f,x,D,1.72,.23,base,2.6,wood,31)
          for(const a of signs)box(f,x+a*.91,D+.03,.18,.2,base,2.56,wood,27)
          box(f,x,D+.12,1.96,.24,base+2.54,.2,wood,28)
          if(rich)torana(b,f,x,base+2.76,D+.13,1.95)
          else b.blob(...f(x,D+.13),base+2.72,.81,.59,.12,wood,27,6,f.a)
        }
        const sub=16
        for(let k=0;k<sub;k++){
          const t0=k/sub*2-1,t1=(k+1)/sub*2-1
          const x0=t0*A*.98,x1=t1*A*.98,y0=y-.38+.36*t0**6,y1=y-.38+.36*t1**6
          b.quad([[f(x0,E-.05),y0],[f(x1,E-.05),y1],[f(x1,E-.05),y1+.23],[f(x0,E-.05),y0+.23]],0xb7533e,50)
        }
      }
    }
    base=y+h-.045
    if(near)yield
  }
  if(stretch){
    pinnacle(b,near,s,base,.94)
    for(const k of signs)pinnacle(b,near,s,base,.57,k*stretch*.45)
  }else pinnacle(b,near,s,base,1.03)
}
// Kneeling stone wrestlers and the lion-faced goddesses on the top plinth.
export function guardian(b,f,y,k,side,deity=false){
  const p=(x,z)=>f(side*x*k,z*k)
  const oval=(x,h,z,a,c,d,col=ash,n=7,id=53)=>b.blob(...p(x,z),y+h*k,a*k,c*k,d*k,col,id,n,f.a)
  if(deity){
    oval(0,.22,0,.42,.23,.31,ash,8)
    oval(0,.6,0,.32,.36,.24,stone,8)
    oval(0,.93,0,.31,.26,.22,ash,7)
    for(const s of signs){
      oval(.33*s,1.03,.04,.12,.22,.13,ash,6)
      oval(.31*s,.82,.15,.1,.19,.11,stone,6)
      oval(.24*s,.84,.2,.07,.1,.08,stone,5)
      oval(.22*s,.14,.2,.2,.13,.25,ash,6)
    }
    const hy=y+1.62*k,hz=-.03*k,r=.86*k
    for(let i=0;i<12;i++){
      const a0=Math.PI*2*i/12,a1=Math.PI*2*(i+1)/12
      b.beam(f(side*(r*Math.cos(a0))*k,hz),f(side*(r*Math.cos(a1))*k,hz),hy+r*Math.sin(a0)+.06,hy+r*Math.sin(a1)+.06,.13*k,0xf4c65e,28)
    }
    statue(b,'mask',p(0,.05),y+.35*k,f.a,.72*k,side>0?ash:stone,53,2)
  }else{
    oval(0,.06,0,.48,.1,.42,stone,8)
    oval(0,.23,0,.34,.2,.3,ash,8)
    oval(-.2,.32,.13,.2,.23,.25,ash,7)
    oval(-.28,.43,.3,.15,.15,.17,stone,7)
    oval(-.31,.22,.31,.11,.2,.14,ash,6)
    oval(-.33,.06,.35,.13,.07,.2,stone,6)
    oval(.28,.22,.08,.22,.17,.27,ash,7)
    oval(.42,.09,.12,.16,.08,.23,stone,6)
    oval(0,.72,0,.34,.38,.25,ash,8)
    oval(0,.94,.1,.29,.22,.19,stone,7)
    oval(0,.58,.12,.25,.2,.18,ash,6)
    oval(0,1.32,.06,.23,.27,.22,ash,8)
    oval(0,1.23,.14,.19,.17,.16,stone,7)
    oval(0,1.45,.02,.25,.12,.22,ash,7)
    oval(0,1.56,-.02,.13,.13,.13,stone,6)
    for(const s of signs){
      oval(.23*s,1.32,.02,.05,.09,.06,stone,5)
      oval(.078*s,1.3,.255,.07,.028,.024,0x5e4e43,5)
      oval(.065*s,1.24,.265,.062,.038,.034,0x7a6452,5)
      oval(.34*s,1.02,.02,.12,.22,.13,ash,6)
    }
    oval(0,1.38,.26,.045,.075,.06,stone,5)
    // Club rising across the lap from the outer knee to the inner side.
    b.beam(p(.44,.36),p(-.3,.42),y+.14*k,y+.56*k,.15*k,stone,53)
    b.blob(...p(-.32,.42),y+.55*k,.12*k,.1*k,.12*k,stone,53,6,f.a)
    oval(-.1,.47,.39,.09,.08,.09,stone,5)
    oval(.2,.47,.35,.09,.08,.09,stone,5)
  }
}
export function column(b,near,s,x,z,h,king){
  const q=s.p(x,z),f=s.frame(x,z)
  const shaft=[[.9,.06],[.88,.4],[.6,.56],[.42,.94],[.34,h-1.15],[.45,h-1.02],[.7,h-.9],[.92,h-.62],
    [.88,h-.36],[.63,h-.18],[.48,h-.06],[.44,h]]
  b.lathe(...q,shaft,stone,53,near?12:7)
  if(!near)return
  b.lathe(...q,[[.62,h],[.64,h+.08],[.5,h+.16],[.42,h+.26],[0,h+.26]],gold,56,14)
  const seat=h+.26
  if(king){
    b.lathe(...q,[[.4,seat],[.4,seat+.1],[.32,seat+.15],[0,seat+.15]],0xc99952,56,10)
    statue(b,'king',q,seat+.12,f.a+Math.PI,.62,0xd9a84a,56,1)
    const pp=f(.56,0)
    b.drum(pp[0],pp[1],seat,.035,2.15,0xc99952,56,.03,6)
    b.lathe(pp[0],pp[1],[[.52,seat+2.1],[.47,seat+2.16],[.38,seat+2.24],[.37,seat+2.32],[.26,seat+2.4],
      [.2,seat+2.48],[.1,seat+2.56],[.08,seat+2.7],[0,seat+2.86]],0xe0ac4e,56,12)
  }else{
    statue(b,'garuda',q,seat,f.a+Math.PI,.86,0xd6a44c,56,1)
  }
}
