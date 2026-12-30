// The merchants' houses of the old bazaar, Bhimsen Tole to Bindhyabasini. Every mapped
// footprint along the street and its side lanes is asked here first. By its seed and its
// distance from the street it becomes a Newar house of Pokhara, or is left to the ordinary
// builder (later concrete houses, and all houses with a mapped shop name).
// Low rooms, brick or limewash, wooden shutters and balconies, and a wide saddle roof of
// slate, tile or sheet over any outline.
import {ShapeUtils,Vector2} from 'three'
import {faces,starts} from '../houses-map.js'
import {passages} from '../houses-crossings.js'
import {mix} from '../houses-plan.js'
import {shops} from '../shop-data.js'
import {shopDoor} from '../life-shops.js'
import {ringPoints,center,tint} from '../batch.js'

export const street=[[1598,-2300],[1610,-2362],[1616,-2389],[1629,-2448],[1644,-2492],[1654,-2528],[1661,-2558],[1675,-2608],[1686,-2653],[1687,-2674],[1692,-2730],[1699,-2786],[1700,-2799],[1697,-2812],[1692,-2829],[1684,-2840],[1663,-2854],[1648,-2867],[1641,-2876],[1638,-2908],[1636,-2948],[1638,-2984],[1645,-3014],[1656,-3077]]
const lanes=[street,[[1612,-2371],[1705,-2345],[1766,-2338]],[[1610,-2362],[1580,-2379],[1515,-2405]],[[1686,-2653],[1773,-2638]],[[1603,-2700],[1687,-2674]],[[1645,-2498],[1700,-2470]]]
const away=(line,x,z)=>{
  let best=1e9
  for(let i=1;i<line.length;i++){
    const [a,b]=line[i-1],dx=line[i][0]-a,dz=line[i][1]-b,k=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    best=Math.min(best,Math.hypot(a+k*dx-x,b+k*dz-z))
  }
  return best
}
// How many of ten houses are old here.
export function share(x,z){
  if(x<1480||x>1810||z<-3110||z>-2260)return 0
  const d=away(street,x,z)
  if(d<17)return 8
  const e=Math.min(d,...lanes.slice(1).map(l=>away(l,x,z)+9))
  return e<26?7:e<60?4:e<110?2:0
}
const bricks=[0xffeadd,0xeed0c2,0xfff4ec,0xd9b8a8],limes=[0xf7f1e3,0xf1e3c8,0xe9eeea,0xf6e0cf,0xdfe6ea],ochres=[0xd9a066,0xc98a5c,0xe0b98a]
const woods=[0xc09878,0xa88064,0xd8b08c,0x967862],paints=[0x4f7f70,0x3f6c8c,0x6f4a38,0x8a4a3a,0x577a4c,0x9a7458,0x9a7458]
const rust=[0xb06a48,0x9a5c44,0xc08a68,0xa8a29a,0xb9bdbb,0x8a6a5c],slates=[0xd8d9da,0xbfc4c6,0xe6e2da],clays=[0xf2d8cc,0xd8b4a4,0xffe9de]
// Crops of the photographed sheets: [tile, u0, u1, v0 from the top, v1].
const crop={carved:[0,.02,.98,.15,.91],lattice:[4,.03,.97,.07,.95],drape:[1,.31,.69,.26,.72],glass:[2,.09,.45,.24,.72]}
const wares=[13,16,9,14,13,11,16,9,14,23,19,13]

export function choose(b){
  const pts=ringPoints(b[0]),[x,z]=center(pts),odds=share(x,z)
  if(!odds||b[3]||passages[b[6]]||shops.get(b[6]))return null
  const seed=mix(b[5]*7+b[6]*131+11)
  if(seed%10>=odds||b[4]&&b[2]>95)return null
  let area=0
  pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];area+=p[0]*q[1]-p[1]*q[0]})
  const s=area>0?1:-1
  area=Math.abs(area)/2
  if(area<17||area>330||pts.length>11)return null
  return {pts,x,z,seed,s,area,start:starts[b[6]]}
}

// Edges moved outwards by their own amounts and joined again at the corners.
function widen(pts,s,out){
  const n=pts.length,line=pts.map((p,i)=>{
    const q=pts[(i+1)%n],L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,d=[(q[0]-p[0])/L,(q[1]-p[1])/L],m=[s*d[1],-s*d[0]]
    return {p:[p[0]+m[0]*out[i],p[1]+m[1]*out[i]],d,m}
  })
  return pts.map((c,i)=>{
    const a=line[(i+n-1)%n],b=line[i],k=a.d[0]*b.d[1]-a.d[1]*b.d[0]
    if(Math.abs(k)<.2)return [c[0]+b.m[0]*out[i],c[1]+b.m[1]*out[i]]
    const t=((b.p[0]-a.p[0])*b.d[1]-(b.p[1]-a.p[1])*b.d[0])/k,x=a.p[0]+a.d[0]*t,z=a.p[1]+a.d[1]*t
    const l=Math.hypot(x-c[0],z-c[1]),most=1.5
    return l>most?[c[0]+(x-c[0])*most/l,c[1]+(z-c[1])*most/l]:[x,z]
  })
}
function half(pts,f,keep){
  const out=[]
  pts.forEach((p,i)=>{
    const q=pts[(i+1)%pts.length],a=f(p)*keep,b=f(q)*keep
    if(a>=0)out.push(p)
    if(a*b<0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
  })
  return out
}

// level 2 near, 1 across the street and beyond, 0 in the distant tiles.
export function oldHouse(batch,b,level,mask=0){
  const h=choose(b)
  if(!h)return false
  const {pts,seed,s,start}=h,n=pts.length,m=mask,r=k=>(mix(seed+k*977)%1000)/1000,pick=(l,k)=>l[mix(seed+k*977)%l.length]
  const E=pts.map((p,i)=>{
    const q=pts[(i+1)%n],L=Math.hypot(q[0]-p[0],q[1]-p[1])||.01,dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L,flags=faces[start+1+i]
    const at=(u,d=0)=>[p[0]+dx*u+s*dz*d,p[1]+dz*u-s*dx*d]
    const mx=(p[0]+q[0])/2,mz=(p[1]+q[1])/2
    return {p,q,L,dx,dz,at,a:Math.atan2(dz,dx),i,shut:!!(flags&1),road:flags&14,main:!!(flags&32),d:Math.min(away(street,mx,mz),40)}
  })
  // The street front: mapped principal face, else the long one nearest to the bazaar.
  const front=E.filter(e=>!e.shut&&e.L>2).sort((a,c)=>(c.main*30+Math.min(c.L,9)-c.d)-(a.main*30+Math.min(a.L,9)-a.d))[0]??E.reduce((a,c)=>c.L>a.L?c:a)
  const nx=s*front.dz,nz=-s*front.dx,depthOf=p=>(front.p[0]-p[0])*nx+(front.p[1]-p[1])*nz
  const deep=Math.max(...pts.map(depthOf))
  const kind=r(1)<.36?'slate':r(1)<.62?'tile':'sheet',steep=Math.tan((kind==='sheet'?.3:.44)+.07*r(2))
  const g=2.62+.2*r(3),fh=2.18+.16*r(4),floors=h.area<30&&r(5)<.6?1:r(5)<.42?1:2
  const H=g+floors*fh,ridge=Math.min(deep*.5,4.2),top=H+ridge*steep
  const rest=deep-ridge,back=rest<.5?steep:Math.min(steep,(top-Math.max(H*.72,g+.5))/rest)
  const roofAt=p=>{const d=depthOf(p);return d<ridge?H+d*steep:top-(d-ridge)*back}
  // ---- walls
  const style=r(6)<.44?'brick':r(6)<.76?'lime':'half'
  const lime=pick(limes,7),brick=pick(bricks,8),foot=pick([0xb4623f,0xa9573a,0x9a6a4a,0x8d8375],9)
  const lower=style==='brick'||style==='half'&&r(10)<.7?[brick,37]:[style==='half'?pick(ochres,11):lime,50],upper=style==='brick'?[brick,37]:[lime,51]
  const wood=pick(woods,12),paint=pick(paints,13)
  const V=(p,y,c,id,u,v)=>batch.vert(p,y,c,id+m,u,v)
  // A wall piece with a level foot and a slanting top.
  function face(p,q,y,a,c,[col,id],u0=0){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]),M=id===37?1.9:3,U=u0/M,W=(u0+L)/M
    V(p,y,col,id,U,-y/M);V(q,y,col,id,W,-y/M);V(q,c,col,id,W,-c/M)
    V(q,c,col,id,W,-c/M);V(p,a,col,id,U,-a/M);V(p,y,col,id,U,-y/M)
  }
  for(const e of E){
    const cut=[[e.p,0]],a=depthOf(e.p)-ridge,c=depthOf(e.q)-ridge
    if(a*c<0){const t=a/(a-c);cut.push([e.at(e.L*t),e.L*t])}
    cut.push([e.q,e.L])
    if(batch.walls&&e.L>1.6)batch.blocker(e.p,e.q,0,Math.min(roofAt(e.p),roofAt(e.q)))
    for(let k=1;k<cut.length;k++){
      const [p,u]=cut[k-1],[q]=cut[k],A=roofAt(p)-.03,B=roofAt(q)-.03
      if(level===0&&lower[1]===upper[1])face(p,q,-.3,A,B,upper,u)
      else{face(p,q,-.3,g,g,lower,u);face(p,q,g,A,B,upper,u)}
    }
    if(level===0&&!e.shut&&e.L>2.4){
      // Rows of windows and dark shop fronts, one strip each.
      const k=Math.max(1,Math.round(e.L/2.3)),A=e.at(0,.05),B=e.at(e.L,.05),y=g+.12,t=Math.min(roofAt(e.p),roofAt(e.q))-.25
      if(t>y+1)batch.wall(A,B,y,t,style==='brick'?0xffffff:lime,(style==='brick'?4:2)+m,k,Math.max(1,Math.round((t-y)/2.1)))
      if(e===front)batch.wall(A,B,.2,g-.2,0xffffff,(seed%3?9+seed%2*4:14)+m,k,1)
    }
  }
  // ---- roof
  const eave=kind==='sheet'?.62:.78
  const wide=widen(pts,s,E.map(e=>e.shut?.05:e===front?eave+.12:eave*.8))
  const [rc,rid,rm]=kind==='slate'?[pick(slates,14),35,1.7]:kind==='tile'?[pick(clays,14),58,2]:[pick(rust,14),57,2]
  const ox=front.p[0],oz=front.p[1]
  const slope=[Math.hypot(1,steep),Math.hypot(1,back)]
  for(const side of [0,1]){
    const poly=half(wide,p=>depthOf(p)-ridge,side?1:-1)
    if(poly.length<3)continue
    const put=(p,lift=.1)=>{const d=depthOf(p);return [p,roofAt(p)+lift,rc,rid,((p[0]-ox)*front.dx+(p[1]-oz)*front.dz)/rm,(side?-d:d)*-slope[side]/rm]}
    for(const f of ShapeUtils.triangulateShape(poly.map(p=>new Vector2(...p)),[]))for(const i of f)V(...put(poly[i]))
  }
  wide.forEach((p,i)=>{
    const q=wide[(i+1)%n],e=E[i]
    if(e.shut&&level<2)return
    // The edge of the roof, cut where it runs over the ridge.
    const a=depthOf(p)-ridge,c=depthOf(q)-ridge,P=[p]
    if(a*c<0){const t=a/(a-c);P.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}
    P.push(q)
    for(let k=1;k<P.length;k++)batch.quad([[P[k-1],roofAt(P[k-1])-.04],[P[k],roofAt(P[k])-.04],[P[k],roofAt(P[k])+.1],[P[k-1],roofAt(P[k-1])+.1]],kind==='sheet'?tint(rc,.62):wood,(kind==='sheet'?57:30)+m,e.L,.2)
  })
  if(!level)return true
  // Cap along the ridge.
  const flatRidge=half(wide,p=>depthOf(p)-ridge,1).filter(p=>Math.abs(depthOf(p)-ridge)<.02)
  if(flatRidge.length>1)batch.beam(flatRidge[0],flatRidge.at(-1),top+.19,top+.19,kind==='slate'?.24:.19,kind==='sheet'?tint(rc,.8):kind==='tile'?0xb06a50:0x8d9092,kind==='sheet'?57:53)

  const near=level===2
  for(const e of E){
    if(e.shut||e.L<1.9)continue
    const {at,L}=e,face1=e===front||!!e.road&&e.d<30&&e.L>3,yTop=Math.min(roofAt(e.p),roofAt(e.q))
    const box=(u,d,w,t,y,hh,c,id=30,k=1)=>batch.box(...at(u,d),w,t,y,hh,c,e.a,id,id,k)
    const panel=(u,v,y,t,d,c,id,x=1,z=1)=>batch.wall(at(u,d),at(v,d),y,t,c,id,x,z)
    const shot=(u,v,y,t,d,[id,u0,u1,v0,v1],c=0xffffff)=>batch.quad([[at(u,d),y],[at(v,d),y],[at(v,d),t],[at(u,d),t]],c,id,u1-u0,v1-v0,u0,v0)
    // Stone foot, or the painted red band under a white wall.
    if(lower[1]===50)panel(0,L,-.2,.82,.022,foot,50,L/3,.35)
    panel(0,L,-.3,.3,.05,0xc9c2b6,53,L/2,.3)

    // A window: photographed carving in a real frame, or painted wooden shutters thrown open.
    function window(u,y,w,hh,type){
      const a=u-w/2,c=u+w/2
      if(type==='carved'||type==='lattice'){
        if(near)box(u,.05,w,.12,y,hh,wood,30)
        shot(a,c,y,y+hh,near?.125:.05,crop[type],0xfff2e6)
        if(near){box(u,.13,w+.24,.2,y+hh,.09,wood,28);box(u,.12,w+.16,.2,y-.09,.09,wood,30)}
        return
      }
      const open=r(u*13+y*7)<.8
      if(open)shot(a,c,y,y+hh,.03,r(u*5+y)<.7?crop.drape:crop.glass,0xe8ddd0)
      if(near){
        for(const [x,t] of [[a-.035,.07],[c+.035,.07],[u,.045]])panel(x-t/2,x+t/2,y,y+hh,.095,wood,30,.2,1)
        box(u,.06,w+.3,.13,y+hh,.1,wood);box(u,.08,w+.24,.2,y-.08,.08,wood)
        if(open)for(let k=1;k<4;k++)panel(a,c,y+.06+k*.13,y+.085+k*.13,.075,tint(wood,.7),30)
      }else panel(a-.08,c+.08,y+hh,y+hh+.1,.06,wood,30)
      const leaf=w/2
      for(const k of [-1,1]){
        const x=open?u+k*(w/2+.08+leaf/2):u+k*leaf/2
        if(near){
          if(open)box(x,.085,leaf-.03,.035,y+.02,hh-.04,paint);else panel(x-leaf/2+.015,x+leaf/2-.015,y+.02,y+hh-.02,.0775,paint,30)
          for(const t of [.12,.52,.86])panel(x-leaf/2+.03,x+leaf/2-.03,y+hh*t,y+hh*t+.05,open?.108:.083,tint(paint,.72),30)
        }else panel(x-leaf/2,x+leaf/2,y,y+hh,.06,paint,30)
      }
    }

    if(face1){
      // ---- ground floor: a low door and rooms open to the street
      const trade=e.d<22&&(e===front||e.L>4.5)&&r(20+e.i)<.86,doorW=1.06,room=L-.44
      const rooms=room>doorW+1.5?Math.max(1,Math.floor((room-doorW)/2.35)):0,flip=r(21+e.i)<.5
      const w=rooms?(room-doorW)/rooms:0,step=.17,lintel=2.32
      const recess=(u,v,y,t,d,c,id,cut)=>{
        const A=at(u),B=at(v),C=at(v,-d),D=at(u,-d)
        batch.quad([[D,y],[C,y],[C,t],[D,t]],c,id,1,1-cut,0,cut)
        batch.wall(A,D,y,t,0xb39a86,30,.3,1);batch.wall(C,B,y,t,0xb39a86,30,.3,1)
        batch.quad([[A,y],[B,y],[C,y],[D,y]],0xb9ab98,46,1,.3)
        batch.quad([[A,t],[B,t],[C,t],[D,t]],0x6f5444,30,1,.3)
      }
      // The wall is one piece, so an opening is a shallow porch of timber standing before it.
      const out=.3,put=(u,v,y,t,c,id,cut=0)=>{
        const A=at(u,out),B=at(v,out),C=at(v,.035),D=at(u,.035)
        batch.quad([[D,y],[C,y],[C,t],[D,t]],c,id,1,1-cut,0,cut)
        batch.wall(A,D,y,t,wood,30,.3,1);batch.wall(C,B,y,t,wood,30,.3,1)
      }
      const doorAt=flip?room+.22-doorW:.22
      // Pindhi: the raised mud and stone sill people sit on.
      if(near){box(L/2,.29,L-.06,.62,-.25,step+.25,0xc9b59c,46);panel(.03,L-.03,-.25,step-.03,.607,0xb9b0a4,53,L/1.6,.3)}
      else batch.quad([[at(0,.6),step],[at(L,.6),step],[at(L,0),step],[at(0,0),step]],0xc9b59c,46,L/2,.3),panel(0,L,-.25,step,.6,0xb9b0a4,53,L/2,.3)
      const door=[12,25,17][mix(seed+31)%3]
      if(near){
        const u=doorAt+.09,v=doorAt+doorW-.09
        shot(u,v,step,1.92,.05,[door,door===12?.2:door===25?.17:.3,door===12?.8:door===25?.83:.73,door===12?.18:.14,door===12?.97:door===25?.88:.93],0xf3e4d6)
        for(const x of [u-.05,v+.05])box(x,.09,.13,.16,step,1.75,wood,27)
        box((u+v)/2,.11,doorW+.34,.2,1.92,.17,wood,28)
        box((u+v)/2,.24,doorW-.2,.2,step,.09,0xb7afa3,53)
      }else shot(doorAt,doorAt+doorW,step,2.02,.05,[door,.12,.88,.06,.97],0xf3e4d6)
      for(let j=0;j<rooms;j++){
        const u=(flip?.22:.22+doorW)+j*w+.1,v=u+w-.2,k=mix(seed+e.i*37+j*71),closed=!trade||k%9===0
        if(closed){
          // Folding plank shutters, or in a home just a barred window.
          if(trade||k%3===0){
            if(near)for(let q=0,c=5;q<c;q++)box(u+(v-u)*(q+.5)/c,.06,(v-u)/c-.02,.05,step,lintel-step,q%2?paint:tint(paint,.88))
            else panel(u,v,step,lintel,.05,paint,30,3,1)
          }else window((u+v)/2,1.0,Math.min(1.05,w*.5),.95,'shutter')
        }else{
          const id=wares[k%wares.length]
          if(near){
            put(u,v,step,lintel,0xfff3e4,id,.17)
            // The opening again for the goods, which are hung and set out by src/lanes-goods.js.
            batch.wall(at(u+.2,.2),at(v-.2,.2),lintel-.09,lintel-.055,0xffedc7,89)
            if(k%4)shopDoor(at(u+(v-u)*.66,.72),s*e.dz,-s*e.dx,seed)
            // Plank shutters stacked at the side of the room.
            for(let q=0;q<2;q++)box((k%2?u+.12:v-.12)+(k%2?1:-1)*q*.05,.31-q*.03,.24,.04,step,1.95,q?tint(paint,.85):paint)
          }else batch.quad([[at(u,.05),step],[at(v,.05),step],[at(v,.05),lintel],[at(u,.05),lintel]],0xf6e8d8,id,1,.83,0,.17)
        }
        if(near&&trade)for(const x of [u-.06,v+.06])box(x,.26,.15,.17,step,lintel-step,wood,27)
      }
      if(rooms&&trade){
        const a=flip?.18:.18+doorW,c=a+rooms*w+.08
        if(near){box((a+c)/2,.2,c-a,.32,lintel,.17,wood,28);box((a+c)/2,.2,c-a+.12,.42,lintel+.17,.05,wood,30)}
        else panel(a,c,lintel,lintel+.18,.3,wood,28,rooms*3)
        // Some keep a painted board, some a strip of sheet over the door.
        const q=r(40+e.i)
        if(q<.34){
          const x=a+.25,y=Math.min(c-.25,x+2.6),up=lintel+.24
          batch.quad([[at(x,.36),up],[at(y,.36),up],[at(y,.4),up+.42],[at(x,.4),up+.42]],0xf1e6d6,79,.998,1,seed%44+.001)
          if(near)panel(x-.04,y+.04,up-.03,up+.45,.33,0x4a3a30,30)
        }else if(q<.62){
          const y=lintel+.25,c1=pick(rust,41)
          batch.wall(at(a-.1,1.22),at(c+.1,1.22),y-.16,y+.28,c1,57,(c-a)/2,.6,at(a-.1,.1),at(c+.1,.1))
          if(near){panel(a-.1,c+.1,y-.22,y-.16,1.22,tint(c1,.7),57,(c-a)/2,.05);for(const x of [a,c])batch.beam(at(x,.08),at(x,1.14),y-.55,y-.16,.05,wood,30)}
        }
      }
      // ---- upper floors
      const balcony=e===front&&floors&&L>3.4&&r(24)<.46?1+(floors>1&&r(25)<.35):0
      for(let f=0;f<floors;f++){
        const y=g+f*fh,hh=f===floors-1?1.04:1.16,sill=y+.62,last=yTop-.35
        if(sill+hh>last)continue
        if(near){
          box(L/2,.055,L,.12,y-.12,.13,wood,30)
          for(let k=0,c=Math.round(L/.8);k<=c;k++)box(.12+k*(L-.24)/c,.13,.11,.14,y-.12,.12,tint(wood,.85))
        }else panel(0,L,y-.12,y+.01,.05,wood,30,L)
        const type=r(26)<.3?'carved':r(26)<.5?'lattice':'shutter',ww=type==='carved'?1.62:type==='lattice'?1.18:.94
        const k=Math.max(1,Math.floor(L/(type==='shutter'?2.05:2.25)))
        // The big window of the best room stands in the middle of a carved front.
        for(let j=0;j<k;j++)window((j+.5)*L/k,balcony===f+1?y+.3:sill,ww,balcony===f+1?1.45:hh,type==='carved'&&f===floors-1&&j%2===0?'carved':type==='carved'?'lattice':type)
        if(balcony===f+1){
          const d=.92,Y=y+.04,rail=Y+.86,head=Math.min(H+.02,Y+fh)
          box(L/2,d/2,L-.1,d,Y-.09,.09,wood,30)
          panel(.05,L-.05,Y-.22,Y,d+.01,wood,28,L*1.4)
          if(near)for(let q=0,c=Math.round(L/1.05);q<=c;q++)batch.beam(at(.15+q*(L-.3)/c,0),at(.15+q*(L-.3)/c,d-.06),Y-.7,Y-.1,.09,wood,30)
          const c=Math.max(2,Math.round(L/1.7))
          for(let q=0;q<=c;q++)box(.1+q*(L-.2)/c,d-.08,.1,.1,Y,head-Y,wood,near?27:30)
          box(L/2,d-.08,L-.1,.09,rail,.06,wood);box(L/2,d-.08,L-.1,.12,head-.13,.13,wood,near?28:30)
          if(r(27)<.45)panel(.1,L-.1,Y+.1,rail,d-.08,wood,29,L*1.6,1.3)
          else if(near)for(let q=0,c2=Math.round(L/.17);q<c2;q++)panel(.12+q*(L-.24)/c2,.17+q*(L-.24)/c2,Y,rail,d-.08,wood,30)
          else panel(.1,L-.1,Y+.12,rail-.08,d-.08,tint(wood,.8),30,L,1)
          // Washing, or maize drying in its husks.
          if(near&&r(28)<.6)for(let q=0;q<5;q++){const x=.4+q*(L-.9)/5;panel(x,x+.32+.2*r(q),rail-.42,rail+.075,d-.02,[0xb23a34,0xe6dfd0,0x2f5f7f,0xd9a13a,0x7a4a72][(q+seed)%5],50)}
        }
      }
      if(near){
        // Rafter ends, struts and what hangs drying under the eave.
        const y=roofAt(at(L/2,eave)),c=Math.round(L/.62)
        if(e===front)for(let k=0;k<=c;k++)batch.beam(at(.06+k*(L-.12)/c,-.05),at(.06+k*(L-.12)/c,eave+.02),H-.06,y+.03,.07,tint(wood,.8),30)
        if(e===front&&!balcony)for(let k=0,q=Math.max(1,Math.round(L/1.9));k<=q;k++)batch.beam(at(.12+k*(L-.24)/q,.04),at(.12+k*(L-.24)/q,eave-.12),H-.78,H-.3,.1,wood,27)
        if(r(29)<.34)for(let k=0;k<6;k++)batch.blob(...at(L*.18+k*.17,.3),H-.58,.065,.27,.065,k%2?0xe0b04a:0xd99a34,50,5)
      }
    }else{
      // ---- flanks and backs: plain, with a few small windows
      const k=Math.floor(L/3.2)
      for(let f=0;f<=floors;f++)for(let j=0;j<k;j++){
        const y=f?g+(f-1)*fh+.7:1.05
        if(r(50+e.i*7+f*3+j)<.45||y+.95>yTop-.3)continue
        window((j+.5)*L/k,y,.8,.9,'shutter')
      }
      if(e.d<40&&L>3&&r(60+e.i)<.5)shot(L*.5-.5,L*.5+.5,0,1.95,.05,[17,.28,.75,.12,.93],0xeadfd2)
      if(near&&r(61+e.i)<.3&&L>3.4){
        // Firewood stacked against the wall.
        const u=L*.78
        box(u,.17,1.15,.3,.02,.5,0xb98a5c,30);for(let c=0;c<5;c++)for(let q=0;q<5;q++)panel(u-.56+q*.225+c%2*.06,u-.38+q*.225+c%2*.06,.04+c*.095,.12+c*.095,.325+.02*((q+c)%2),[0xe0b48a,0x8a6040,0xf0cca0][(q*2+c)%3],30,.2,.2)
      }
    }
  }
  if(near&&kind==='sheet')for(let k=0;k<4;k++){
    // Stones that hold the sheets down.
    const f=.15+.17*k,p=[front.p[0]+front.dx*front.L*f-nx*(ridge*(.25+.4*r(70+k))),front.p[1]+front.dz*front.L*f-nz*(ridge*(.25+.4*r(70+k)))]
    batch.blob(...p,roofAt(p)+.17,.16,.09,.13,0xa9a59c,53,5,k)
  }
  return true
}
