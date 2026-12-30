// Shared parts of the large modern places of Pokhara: level ground on the
// real terrain, painted signs, parked aircraft and coaches, stalls and railings.
import {ShapeUtils,Vector2} from 'three'
import {facets,rise} from '../../terrain.js'
import {frame,length,mix,edges,white,steel} from './site.js'
import {words} from './words.js'
export const ink=0x2a2e31,cream=0xf0e6cc,brick=0xb4573f,glass=0x9dbcc8,slate=0x59646c,stone=0xc9c3b6
export const {PI,cos,sin,abs,max,min,hypot,atan2,round,floor}=Math

// The batch adds the terrain to every vertex. A hall or a court is flat, so its
// heights are measured from one point and the slope below is taken out again.
export const level=(at,draw,lift=0)=>(b,near)=>{
  const base=rise(...at)+lift,put=b.vert
  b.vert=function(p,y,...rest){put.call(this,p,y+base-rise(p[0],p[1]),...rest)}
  try{draw(b,near)}finally{delete b.vert}
}
export const levelFloor=(at,h)=>(x,z)=>{
  const y=h(x,z)
  return y===null||y===undefined?null:y+rise(...at)-rise(x,z)
}
export const levelTrees=(at,list)=>list.map(t=>{const c=t.slice();Object.defineProperty(c,4,{enumerable:true,get:()=>(t[4]??0)+rise(...at)-rise(t[0],t[1])});return c})
export const ears=pts=>ShapeUtils.triangulateShape(pts.map(p=>new Vector2(...p)),[]).flat()
// Paving that follows the ground, cut where the terrain folds.
export function lay(b,pts,y,c,id,scale=3,tris=ears(pts)){
  const put=b.vert
  for(let j=0;j<tris.length;j+=3)facets([0,1,2].map(k=>[...pts[tris[j+k]]]),poly=>{
    for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]])put.call(b,p,y,c,id,p[0]/scale,p[1]/scale)
  })
}
export const oblong=(P,u,v,w,d)=>[P(u-w/2,v-d/2),P(u+w/2,v-d/2),P(u+w/2,v+d/2),P(u-w/2,v+d/2)]
export const strip=(b,p,q,w,y,c,id=50,scale=3)=>{
  const l=length(p,q),P=frame(p,atan2(q[1]-p[1],q[0]-p[0]))
  lay(b,oblong(P,l/2,0,l,w),y,c,id,scale,[0,1,2,0,2,3])
}
// A box in the axes of a place: u, v, width, depth, bottom, height.
export const boxes=(b,P,a)=>(u,v,w,d,y,h,c,id=50,top=id,shrink=1)=>b.box(...P(u,v),w,d,y,h,c,a,id,top,shrink)
export const wallRuns=(points,skip=()=>false,w=.3)=>{
  const out=[]
  edges(points,(p,q,i)=>{if(!skip(i)){const l=length(p,q),P=frame(p,atan2(q[1]-p[1],q[0]-p[0]));out.push(oblong(P,l/2,0,l,w))}})
  return out
}
// Words on a wall. `put(along,up)` gives [[x,z],height]; along runs left to right for the reader.
export function sign(b,text,put,height,c,id=50){
  const [W,H,v,t]=words[text],k=height/H
  for(const i of t){const l=(v[2*i]-W/2)*k,u=v[2*i+1]*k,[p,y]=put(l,u);b.vert(p,y,c,id,l,u)}
}
export const signWidth=(text,height)=>words[text][0]/words[text][1]*height
// A board that stands or hangs at P(u,v) facing +v (side=1) or -v (side=-1), lettered on the face.
export function board(b,P,a,u,v,y,w,h,back,lines,side=1,near=true){
  b.box(...P(u,v),w,.1,y,h,back,a,50,50)
  if(!near)return
  const each=h/lines.length
  lines.forEach(([text,c,size=.62],i)=>{
    let s=each*size;s=min(s,s*w*.92/signWidth(text,s))
    const base=y+h-each*(i+.5)-s/2
    sign(b,text,(l,up)=>[P(u+side*l,v+side*.075),base+up],s,c)
  })
}
export function fence(b,p,q,h,c,near,gap=2,id=56){
  const l=length(p,q),n=max(1,round(l/gap))
  for(const y of near?[.35*h,.68*h,h]:[h])b.beam(p,q,y,y,.05,c,id)
  if(near)for(let i=0;i<=n;i++)b.box(...mix(p,q,i/n),.07,.07,0,h+.06,c,0,id,id)
}
// Prayer flags on a sagging line, in the fixed order blue, white, red, green, yellow.
export const silk=[0x2f63b5,0xf4f1e8,0xc8372e,0x3d9152,0xf0bd2e]
export function flags(b,p,y0,q,y1,sag=1,near=true,size=.3){
  const l=length(p,q),n=max(2,round(l/(size*1.25))),Y=t=>y0+(y1-y0)*t-4*sag*t*(1-t)
  const d=[(q[0]-p[0])/l,(q[1]-p[1])/l]
  if(!near){for(let i=0;i<6;i++)b.quad([[mix(p,q,i/6),Y(i/6)-size],[mix(p,q,(i+1)/6),Y((i+1)/6)-size],[mix(p,q,(i+1)/6),Y((i+1)/6)],[mix(p,q,i/6),Y(i/6)]],silk[i%5],50);return}
  for(let i=0;i<n;i++){
    const t=i/n,u=(i+.82)/n,s=mix(p,q,t),e=mix(p,q,u),w=.09*sin(i*2.1)
    b.quad([[[s[0]-d[1]*w,s[1]+d[0]*w],Y(t)-size*1.1],[[e[0]-d[1]*w,e[1]+d[0]*w],Y(u)-size*1.1],[e,Y(u)],[s,Y(t)]],silk[i%5],50)
  }
  for(let i=0;i<8;i++)b.beam(mix(p,q,i/8),mix(p,q,(i+1)/8),Y(i/8)+.01,Y((i+1)/8)+.01,.012,0x75675a,50)
}
// Hipped or pyramid roof: eave rectangle at y, ridge of length `ridge` at y+h.
export function hip(b,P,u,v,w,d,y,h,ridge,c,id=57,along='u'){
  const L=along==='u',W=L?w:d,D=L?d:w,at=(s,t)=>L?P(u+s,v+t):P(u+t,v+s),r=ridge/2
  const e=[[-W/2,-D/2],[W/2,-D/2],[W/2,D/2],[-W/2,D/2]],m=hypot(D/2,h)/2
  for(const s of [-1,1])b.quad([[at(-W/2,s*D/2),y],[at(W/2,s*D/2),y],[at(r,0),y+h],[at(-r,0),y+h]],c,id,W/2,m)
  for(const s of [-1,1])b.quad([[at(s*W/2,-D/2),y],[at(s*W/2,D/2),y],[at(s*r,0),y+h],[at(s*r,0),y+h]],c,id,D/2,m)
  return e
}
export function gable(b,P,u,v,w,d,y,h,c,end,id=57,over=.4,endId=50){
  for(const s of [-1,1]){
    b.quad([[P(u-w/2-over,v+s*(d/2+over)),y-over*h/(d/2)],[P(u+w/2+over,v+s*(d/2+over)),y-over*h/(d/2)],[P(u+w/2+over,v),y+h],[P(u-w/2-over,v),y+h]],c,id,w/2,hypot(d/2,h)/2)
    const p=P(u+s*w/2,v-d/2),q=P(u+s*w/2,v+d/2),m=P(u+s*w/2,v)
    b.wall(p,q,y,y+h,end,endId,d/3,h/3,m,m)
  }
}
// Rows of framed windows on one wall. `f(along)` gives the point just outside the wall.
export function windows(b,p,q,y,h,n,w,near,frameC=white,pane=glass,sill=true){
  const l=length(p,q),a=atan2(q[1]-p[1],q[0]-p[0]),P=frame(p,a)
  for(let i=0;i<n;i++){
    const u=(i+.5)*l/n
    b.box(...P(u,0),w,.12,y,h,pane,a,64,50)
    if(!near)continue
    for(const s of [-1,1])b.box(...P(u+s*w/2,0),.09,.24,y-.05,h+.1,frameC,a,50,50)
    b.box(...P(u,0),w+.2,.26,y+h,.1,frameC,a,50,50)
    if(sill)b.box(...P(u,0),w+.3,.36,y-.13,.1,frameC,a,49,49)
  }
}

// Tourist coach, 10.8 m, nose towards -v of its own frame.
export const coachColours=[[0xf2f2ec,0x2a6fa8],[0x2f77ad,0xf0c93f],[0xf4f1ea,0xb8322d],[0x2e8a72,0xf4efe0],[0xefe9dc,0x5a3a86],[0x255391,0xf2f2ec],[0xe9e6df,0xe08a28],[0x8c2c34,0xf0dca8]]
export function coach(b,at,a,near,k=0){
  const P=frame(at,a),B=boxes(b,P,a),[body,trim]=coachColours[k%coachColours.length],w=2.5,l=10.8
  B(0,0,w,l,.42,1.02,body)
  B(0,0,w-.05,l-.05,1.44,1.12,0x6f8f9c,64,50)
  B(0,0,w,l,2.56,.5,body)
  B(0,0,w*.96,l*.985,3.06,.16,body,50,50,.94)
  for(const s of [-1,1])b.quad([[P(s*1.262,-5.1),.62],[P(s*1.262,5.3),.62],[P(s*1.262,5.3),1.36],[P(s*1.262,-1.2),1.02]],trim,50,3,1)
  if(!near)return
  // Pillars, screens, wheel arches and tyres.
  for(const s of [-1,1]){
    for(let i=0;i<=6;i++)B(s*1.235,-5.2+i*1.74,.05,.13,1.44,1.12,body)
    for(const v of [-3.3,3.1]){
      const n=14,tyre=(i,r,o)=>[P(s*(1.27+o),v+r*cos(i*2*PI/n)),.49+r*sin(i*2*PI/n)]
      for(let i=0;i<n;i++){
        b.quad([tyre(i,.49,0),tyre(i+1,.49,0),tyre(0,0,0),tyre(0,0,0)],0x24262a,50)
        b.quad([tyre(i,.27,.02),tyre(i+1,.27,.02),tyre(0,0,.05),tyre(0,0,.05)],0xaeb4b8,56)
      }
      for(let i=0;i<6;i++)b.quad([tyre(i*7/6,.58,.005),tyre((i+1)*7/6,.58,.005),tyre((i+1)*7/6,.5,.005),tyre(i*7/6,.5,.005)],ink,50)
    }
    B(s*.92,-5.41,.42,.06,.7,.24,0xf4f1dc,89)
    B(s*1.02,5.42,.2,.05,.9,.5,0xa82a24)
    B(s*1.42,-5.35,.16,.1,1.9,.5,ink)
    b.beam(P(s*1.2,-5.3),P(s*1.42,-5.35),2.5,2.46,.05,ink)
  }
  B(0,-5.4,2.34,.06,1.34,1.32,0x41545e,64,50);B(0,-5.44,.05,.04,1.34,1.32,body)
  B(0,-5.43,2.5,.1,.42,.24,ink);B(0,-5.44,1.3,.04,.74,.18,0x33383b)
  B(0,-5.43,1.7,.05,2.68,.3,trim)
  B(0,5.41,2.1,.04,1.6,.85,0x41545e,64,50)
  B(-1.262,-4.35,.03,.86,.6,1.9,0x55707c,64,50)
  // Roof rack with luggage under a net, ladder at the back.
  for(const s of [-1,1])b.beam(P(s*.95,-1),P(s*.95,4.9),3.42,3.42,.04,steel,56)
  for(let i=0;i<4;i++)if((k*3+i)%4)B((i%2-.5)*.9,.2+i*1.15,.95,.9,3.24,.34+.13*((k+i)%3),[0x8a3130,0x35506d,0x6b6243,0x2f5d49][(k+i)%4])
  for(const s of [-1,1])b.beam(P(.9+s*.17,5.47),P(.9+s*.17,5.47),.8,3.4,.035,steel,56)
  for(const s of [-1,1])B(.9+s*.17,5.47,.035,.035,.8,2.5,steel,56)
  for(let i=0;i<7;i++)B(.9,5.47,.36,.03,1+i*.34,.03,steel,56)
}
export const coachSolid=(at,a)=>oblong(frame(at,a),0,0,2.6,11)

// High-wing turboprops as they stand on both aprons. Nose towards -v.
// kind 'atr' (27 m, T-tail) or 'otter' (15.8 m, fixed wheels). Liveries are invented.
export function plane(b,at,a,near,kind='atr',c=0x2b5c94,c2=0xe2b33a){
  const P=frame(at,a),B=boxes(b,P,a),big=kind==='atr',metal=0xc3c9ce,body=0xf5f4ef
  const L=big?27.2:15.8,R=big?1.4:.86,H=big?2.35:1.85,n=near?18:8
  const S=big?[[-13.6,0,-.45],[-13.3,.36,-.42],[-12.6,.82,-.28],[-11.5,1.2,-.1],[-10.2,1.4,0],[4.6,1.4,0],[8.6,1.08,.33],[11.8,.55,.82],[13.6,.12,1.05]]
    :[[-7.9,0,-.38],[-7.7,.24,-.36],[-6.9,.55,-.24],[-5.7,.78,-.04],[-5,.86,0],[1.8,.86,0],[4.8,.6,.28],[7.4,.26,.62],[7.9,.1,.68]]
  const ring=S.map(([v,r,dy],j)=>{
    const [v0,r0]=S[max(0,j-1)],[v1,r1]=S[min(S.length-1,j+1)],lean=(r0-r1)/(v1-v0)
    return Array.from({length:n+1},(_,i)=>{
      const t=i*2*PI/n,x=cos(t),y=sin(t),k=frame([0,0],a)(x,lean)
      return [P(x*r,v),H+dy+y*r,v,i,[k[0],y,k[1]]]
    })
  })
  for(let j=1;j<ring.length;j++)for(let i=0;i<n;i++){
    const y=sin((i+.5)*2*PI/n),paint=y<-.55?c:j>=ring.length-2?c:body
    for(const p of [ring[j-1][i],ring[j-1][i+1],ring[j][i+1],ring[j][i+1],ring[j][i],ring[j-1][i]])b.vert(p[0],p[1],paint,50,p[2]/3,p[3]/6,p[4])
  }
  const plate=(pts,c,t=.14)=>{
    const top=pts.map(([u,v,y])=>[P(u,v),y]),low=pts.map(([u,v,y])=>[P(u,v),y-t])
    b.quad(top,c,50);b.quad(low,metal,50)
    if(near)for(let i=0;i<4;i++){const j=(i+1)%4;b.quad([low[i],low[j],top[j],top[i]],metal,50)}
  }
  const wing=H+R+(big?.1:.08),span=big?13.5:9.9,chord=big?2.5:2,lead=big?-2:-2.2
  for(const s of [-1,1]){
    plate([[0,lead,wing],[s*(big?5:span),lead,wing],[s*(big?5:span),lead+chord,wing],[0,lead+chord,wing]],body,.26)
    if(big)plate([[s*5,lead,wing],[s*span,lead+.7,wing+.22],[s*span,lead+2.1,wing+.22],[s*5,lead+chord,wing]],body,.22)
    const e=big?4.05:2.8,y=big?wing-.42:wing-.28,r=big?.62:.4,v0=lead-(big?2.5:1.5)
    for(let i=0;i<(near?12:6);i++){
      const m=near?12:6,A=k=>[P(s*e+r*cos(k*2*PI/m),v0+.4),y+r*sin(k*2*PI/m)],Z=k=>[P(s*e+r*.7*cos(k*2*PI/m),lead+chord+.6),y+.15+r*.5*sin(k*2*PI/m)],N=[P(s*e,v0),y]
      b.quad([A(i),A(i+1),Z(i+1),Z(i)],c,50);b.quad([A(i),A(i+1),N,N],metal,56)
    }
    if(near){
      const blades=big?6:3,pr=big?1.96:1.3
      for(let k=0;k<blades;k++){
        const t=k*2*PI/blades+e,x=cos(t),z=sin(t)
        b.quad([[P(s*e+x*.15-z*.1,v0+.12),y+z*.15+x*.1],[P(s*e+x*.15+z*.1,v0+.02),y+z*.15-x*.1],[P(s*e+x*pr+z*.09,v0+.02),y+z*pr-x*.09],[P(s*e+x*pr-z*.09,v0+.12),y+z*pr+x*.09]],0x3a3e42,50)
      }
      // Cabin windows, stripe, doors and landing gear.
      const from=big?-9.6:-4.2,to=big?4.4:1.8,step=big?.79:.78
      for(let v=from;v<to;v+=step)b.quad([[P(s*R*1.006,v),H+.12],[P(s*R*1.006,v+.3),H+.12],[P(s*R*.965,v+.3),H+.5],[P(s*R*.965,v),H+.5]],0x33434d,50)
      b.quad([[P(s*R*1.004,from-1),H-.18],[P(s*R*1.004,to+.6),H-.18],[P(s*R*1.012,to+.6),H-.05],[P(s*R*1.012,from-1),H-.05]],c2,50)
      const wv=big?.5:-.2,wu=big?2.05:1.6
      B(s*wu,wv,.32,.8,0,.8,ink,50);B(s*(wu+.17),wv,.03,.36,.22,.36,metal,56)
      if(big)B(s*1.5,wv,.9,3,H-R-.05,.85,body);else b.beam(P(s*.6,wv),P(s*wu,wv),H-.7,.5,.13,metal,56)
      const nose=big?-11.9:-6.6
      B(s*.16,nose,.13,.5,0,.5,ink);B(0,nose,.12,.12,.4,H-R,metal,56)
      const cv=big?-12.35:-6.3
      b.quad([[P(s*.06,cv-.12),H+.34],[P(s*(big?.86:.62),cv+.62),H+.4],[P(s*(big?.74:.5),cv+.95),H+(big?.92:.66)],[P(s*.06,cv+.42),H+(big?.92:.7)]],0x25333c,50)
    }
  }
  const tail=big?[8.4,12.6,H+7.65-2.35,11.2,13.4]:[4.9,7.6,H+4.1,6.5,7.9],[f0,f1,ty,t0,t1]=tail,y0=H+(big?1.2:.8)
  for(const s of near?[-1,1]:[0])b.quad([[P(s*.13,f0),y0],[P(s*.13,f1),y0],[P(s*.07,t1),ty],[P(s*.07,t0),ty]],c,50)
  if(near)b.quad([[P(-.13,f0),y0],[P(.13,f0),y0],[P(.07,t0),ty],[P(-.07,t0),ty]],c2,50)
  for(const s of [-1,1]){
    b.quad([[P(s*.145,f0+1.6),y0+1.2],[P(s*.145,f1-.2),y0+1.2],[P(s*.12,f1+.05),y0+1.9],[P(s*.12,f0+2.1),y0+1.9]],c2,50)
    const hy=big?ty:H+1.3
    plate([[0,big?t0-.1:6.2,hy],[s*(big?3.7:3),big?t0+.5:6.5,hy],[s*(big?3.7:3),big?t1-.4:7.6,hy],[0,big?t1+.1:7.8,hy]],big?body:c,.12)
  }
  if(near){
    // Chocks, cones and boarding steps at the rear left door.
    for(const [u,v] of [[-span,lead],[span,lead],[0,-L/2-1.6],[-4,L/2]]){b.drum(...P(u,v),0,.2,.06,ink,50,.2,8);b.drum(...P(u,v),.06,.15,.5,0xe2622b,50,.04,8)}
  }
}
export const planeSolid=(at,a,kind='atr')=>{const P=frame(at,a);return kind==='atr'?[oblong(P,0,0,3,27),oblong(P,-4.05,-2,1.4,6),oblong(P,4.05,-2,1.4,6)]:[oblong(P,0,0,1.9,15.6)]}

// Open-fronted tin shed with a counter, shelves of goods and a lettered board.
export function stall(b,P,a,u,v,w,d,near,{wall=0xc2503c,roof=0x9aa3a6,text=['चिया',white],goods=true,side=1}={}){
  const Q=frame(P(u,v),a+(side<0?PI:0)),A=a+(side<0?PI:0),B=boxes(b,Q,A)
  B(0,-d/2+.06,w,.12,0,2.4,wall,57);for(const s of [-1,1])B(s*(w/2-.06),-.2,.12,d-.4,0,2.35,wall,57)
  b.quad([[Q(-w/2-.4,d/2+.9),2.28],[Q(w/2+.4,d/2+.9),2.28],[Q(w/2+.4,-d/2-.25),2.86],[Q(-w/2-.4,-d/2-.25),2.86]],roof,57,w/2,d/2)
  B(0,d/2-.35,w-.5,.6,0,.92,0x7c5a40,30);B(0,d/2-.35,w-.3,.75,.92,.05,0xb9b5aa,48)
  if(!near)return
  for(const s of [-1,1])B(s*(w/2+.2),d/2+.75,.09,.09,0,2.32,0x6e5b46,30)
  if(goods)for(let j=0;j<3;j++){
    B(0,-d/2+.3,w-.4,.35,.75+j*.5,.04,0x8a6c4c,30)
    for(let i=0;i<w*3.2;i++)B(-w/2+.36+i*.29,-d/2+.3,.16+.07*((i*5+j)%3)/2,.2,.79+j*.5,.18+.05*((i*7+j*3)%4),[0xd94a35,0xefc33c,0x3f8f5a,0xeae3d2,0x3a6fae,0xd97f2c][(i*5+j*7)%6])
  }
  b.drum(...Q(-w/4,d/2-.35),.97,.17,.2,0xb8bcc0,56,.13,12);b.drum(...Q(-w/4,d/2-.35),1.17,.13,.05,0x8f9498,56,.02,12)
  for(let i=0;i<4;i++)b.drum(...Q(w/8+i*.16,d/2-.24),.97,.035,.09,0xc98a4b,50,.042,8)
  board(b,Q,A,0,d/2+.93,2.22,min(w*.8,2.6),.46,wall===0xc2503c?0x9c2d24:0x24507e,[text])
}
// Bench of concrete legs and planks, and its people's spot in front.
export function bench(b,P,a,u,v,near,turn=0,c=0x8a6446){
  const Q=frame(P(u,v),a+turn),B=boxes(b,Q,a+turn)
  B(0,0,1.8,.42,.4,.06,c,30)
  if(near){for(const s of [-1,1])B(s*.68,0,.14,.38,0,.4,stone,49);B(0,-.23,1.8,.05,.62,.3,c,30);for(const s of [-1,1])B(s*.68,-.22,.07,.05,.4,.5,ink)}
}
export const person=(p,yaw,type='talk',kind,night=false)=>({x:p[0],z:p[1],yaw,type,kind,night})
// Lamp post with a lit head.
export function lamp(b,p,h,near,a=0,c=0x59636a){
  b.drum(...p,0,.09,h,c,56,.05,near?8:4)
  const P=frame(p,a);b.beam(p,P(1.1,0),h,h+.12,.06,c,56)
  b.box(...P(1.2,0),.62,.24,h+.04,.09,c,a,50,50);b.box(...P(1.2,0),.5,.18,h,.04,0xfff3cf,a,89,89)
}
