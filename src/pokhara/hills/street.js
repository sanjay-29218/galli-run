// The building kit of Lakeside's street: concrete frames, balconies, awnings, shop bays, boards and
// all that stands on the roofs. Everything is given along a wall: u metres along it, o metres out of it.
import {hypot,max,min,round,floor,sin,cos,PI,hash} from './shape.js'
export const C={white:0xf0ece2,cream:0xe9dcc0,blue:0x2f86c9,sky:0x9cc4da,navy:0x1f3f8c,red:0xa8322b,brown:0x7a4636,rust:0x8a5640,grey:0xa3a39d,bare:0x9ea1a2,turq:0x5fb7ae,green:0x2c7d57,black:0x23262a,iron:0x2a2c2f,steel:0xb9bfc2,stone:0xbfb6a4,wood:0x6d4a33,leaf:0x4d7a36,glass:0x3d5563}
const PLAIN=42,CEMENT=49,RENDER=51,SHEET=57,TILE=58,METAL=56,GLASS=64,LIT=89,CLOTH=115,LEAF=61
export function edge(p,q){
  const d=hypot(q[0]-p[0],q[1]-p[1]),x=(q[0]-p[0])/d,z=(q[1]-p[1])/d
  return {p,q,d,a:Math.atan2(z,x),at:(u,o=0)=>[p[0]+x*u-z*o,p[1]+z*u+x*o]}
}
// Which triangles fill a simple ring of corners.
export function fill(ring){
  const n=ring.map((_,i)=>i),out=[],area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  let sum=0;ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length];sum+=p[0]*q[1]-q[0]*p[1]})
  const s=sum>0?1:-1
  for(let guard=0;n.length>3&&guard<200;guard++)for(let i=0;i<n.length;i++){
    const [a,b,c]=[n[(i+n.length-1)%n.length],n[i],n[(i+1)%n.length]],[A,B,D]=[ring[a],ring[b],ring[c]]
    if(area(A,B,D)*s<=1e-6)continue
    if(n.some(k=>k!==a&&k!==b&&k!==c&&area(A,B,ring[k])*s>=0&&area(B,D,ring[k])*s>=0&&area(D,A,ring[k])*s>=0))continue
    out.push(a,b,c);n.splice(i,1);break
  }
  return [...out,...n.slice(0,3)]
}
export function kit(b,near,{letters,words,flags,lite}){
  const full=near&&!lite
  const box=(F,u0,u1,o0,o1,y0,y1,c,side=PLAIN,top=side)=>b.box(...F.at((u0+u1)/2,(o0+o1)/2),max(.01,Math.abs(u1-u0)),max(.01,Math.abs(o1-o0)),y0,y1-y0,c,F.a,side,top)
  const face=(F,u0,u1,y0,y1,o,c,id=PLAIN,k=2.6)=>b.wall(F.at(u0,o),F.at(u1,o),y0,y1,c,id,(u1-u0)/k,(y1-y0)/k)
  const plate=(F,u0,u1,o0,o1,y,t,c,id=CEMENT)=>near?box(F,u0,u1,o0,o1,y-t,y,c,id):(b.flat([F.at(u0,o0),F.at(u1,o0),F.at(u1,o1),F.at(u0,o1)],y,c,id),face(F,u0,u1,y-t,y,o1,c,id))
  // A sheet that falls outwards from y by `drop`; sheet metal, tiles or shingle.
  function awning(F,u0,u1,o0,o1,y,drop,c,id=SHEET){
    const put=(u,o,h)=>[F.at(u,o),h]
    b.quad([put(u0,o1,y-drop),put(u1,o1,y-drop),put(u1,o0,y),put(u0,o0,y)],c,id,(u1-u0)/1.6,(o1-o0)/1.6)
    if(!near)return
    face(F,u0,u1,y-drop-.09,y-drop,o1,c,PLAIN)
    if(full)for(let u=u0+.1;u<u1;u+=2.4)b.beam(F.at(u,o0),F.at(u,o1),y-.5,y-drop-.03,.045,C.iron,PLAIN)
  }
  function window(F,u,y,w,h,o={}){
    const {frame=C.white,panes=2,rows=1,bars,glass=C.glass,sill=true,curtain,out=0}=o
    if(!near)return face(F,u-w/2,u+w/2,y,y+h,out+.03,glass,GLASS)
    face(F,u-w/2,u+w/2,y,y+h,out+.02,curtain??glass,curtain?PLAIN:GLASS)
    const t=.06,strip=(a,c,d,e)=>lite?face(F,a,c,d,e,out+.07,frame):box(F,a,c,out,out+.08,d,e,frame)
    strip(u-w/2-t,u+w/2+t,y+h,y+h+t);strip(u-w/2-t,u+w/2+t,y-t,y)
    for(let i=0;i<=panes;i++){const x=u-w/2+w*i/panes;strip(x-t/2,x+t/2,y,y+h)}
    if(!full)return
    for(let i=1;i<rows;i++)strip(u-w/2,u+w/2,y+h*i/rows-.025,y+h*i/rows+.025)
    if(sill)box(F,u-w/2-.12,u+w/2+.12,0,out+.16,y-.12,y-.05,o.trim??C.white,CEMENT)
    if(bars)for(let i=1;i<=floor(w/.16);i++){const x=u-w/2+i*.16;face(F,x-.011,x+.011,y,y+h,out+.1,bars)}
  }
  function door(F,u,y,w,h,c,out=0){face(F,u-w/2,u+w/2,y,y+h,out+.025,c,30,1);if(full){box(F,u-w/2-.07,u-w/2,out,out+.09,y,y+h,C.white);box(F,u+w/2,u+w/2+.07,out,out+.09,y,y+h,C.white);box(F,u-w/2-.07,u+w/2+.07,out,out+.09,y+h,y+h+.07,C.white)}}
  // Rails run between any two points; `kind` is balusters, iron, pipes or a solid parapet.
  function rail(p,q,y,kind,c,h=.95){
    const F=edge(p,q),n=max(1,round(F.d/2.2))
    if(F.d<.15)return
    if(kind==='solid'||kind==='pierced'){
      box(F,0,F.d,-.06,.06,y,y+h,c,RENDER)
      if(full&&kind==='pierced')for(let u=.3;u<F.d-.25;u+=.42)for(const s of [-1,1])face(F,u-.11,u+.11,y+.25,y+h-.22,s*.068,C.black)
      return
    }
    if(!near){
      if(kind==='bal')return face(F,0,F.d,y,y+h,0,c,PLAIN)
      face(F,0,F.d,y+h-.07,y+h,0,c);if(kind!=='pipe')face(F,0,F.d,y+.08,y+h*.55,0,c);return
    }
    const bar=(t,s=.05)=>lite?face(F,0,F.d,t-s,t,0,c):box(F,0,F.d,-s/2,s/2,t-s,t,c,PLAIN)
    bar(y+h,kind==='bal'?.11:.05)
    for(let i=0;i<=n;i++){const u=F.d*i/n,s=kind==='bal'?.09:.025;box(F,u-s,u+s,-s,s,y,y+h,c)}
    if(kind==='bal'){
      const k=round(F.d/(full?.24:.4))
      for(let i=0;i<k;i++){const [x,z]=F.at((i+.5)*F.d/k);if(full){b.drum(x,z,y+.04,.075,h-.14,c,PLAIN,.045,4)}else face(F,(i+.5)*F.d/k-.06,(i+.5)*F.d/k+.06,y,y+h-.1,0,c)}
      bar(y+.06,.06)
    }else if(kind==='iron'){
      bar(y+.14,.035);const k=round(F.d/(full?.13:.3))
      for(let i=1;i<k;i++){const u=F.d*i/k;face(F,u-.011,u+.011,y+.12,y+h-.05,0,c)}
      if(full)for(let u=.45;u<F.d-.3;u+=.9)b.quad([[F.at(u-.2),y+.5],[F.at(u),y+.3],[F.at(u+.2),y+.5],[F.at(u),y+.7]],c,PLAIN)
    }else for(const t of [.35,.65])bar(y+h*t,.04)
  }
  function balcony(F,u0,u1,y,dep,{rail:kind='bal',c=C.white,slab=C.white,ends=true,t=.2,h=.95}={}){
    plate(F,u0,u1,0,dep,y,t,slab,RENDER)
    if(ends&&near)for(const u of [u0,u1])rail(F.at(u,0),F.at(u,dep-.05),y,kind,c,h)
    rail(F.at(u0,dep-.05),F.at(u1,dep-.05),y,kind,c,h)
  }
  // Text is fitted into its board, whichever is smaller.
  function board(F,u0,u1,y0,y1,o,ground,ink,word,{edge:rim,lit}={}){
    if(near)box(F,u0,u1,o-.09,o,y0,y1,ground,PLAIN);else face(F,u0,u1,y0,y1,o,ground)
    if(rim&&near)for(const [a,c,d,e] of [[u0,u1,y0,y0+.05],[u0,u1,y1-.05,y1],[u0,u0+.05,y0,y1],[u1-.05,u1,y0,y1]])face(F,a,c,d,e,o+.008,rim)
    if(!words[word])return
    const w=u1-u0,h=y1-y0,size=min(h*.86,(w-.24)*100/words[word][0]),mid=y0+h/2-size*.35
    // Seen from the street the wall runs from left to right.
    letters(b,word,(l,t)=>[F.at((u0+u1)/2+l,o+.014),mid+t],size,ink)
  }
  // Upright signs stand out from the wall and are read from both sides, one word above the other.
  function hanging(F,u,y0,y1,out,wide,ground,ink,list){
    const p=F.at(u,out),q=F.at(u,out+wide),G=edge(p,q),n=list.length,h=(y1-y0)/n
    box(G,0,wide,-.06,.06,y0,y1,ground)
    if(near)for(const y of [y0+.25,y1-.25])b.beam(F.at(u,0),p,y,y,.04,C.iron,PLAIN)
    for(const [k,word] of list.entries())for(const s of [1,-1]){
      const w=words[word];if(!w)continue
      const size=min(h*.8,(wide-.1)*100/w[0]),y=y1-(k+.5)*h-size*.35
      letters(b,word,(l,t)=>[G.at(wide/2+s*l,s*.075),y+t],size,ink)
    }
  }
  function plant(p,y,k=1,flower){
    if(!near)return
    const n=full?7:4
    b.drum(...p,y,.12*k,.24*k,[0x9b5b3d,0x2f3437,0xd8d3c6][floor(hash(p[0]*3+p[1])*3)],PLAIN,.17*k,full?8:5)
    b.blob(p[0],p[1],y+.45*k,.27*k,.31*k,.27*k,C.leaf,LEAF,n)
    if(full)for(let i=0;i<4;i++){const a=i*1.7+p[0],r=.21*k;b.blob(p[0]+r*cos(a),p[1]+r*sin(a),y+(.42+.09*i)*k,.16*k,.17*k,.16*k,flower&&i%2?flower:0x5e8a3e,flower&&i%2?PLAIN:LEAF,5)}
  }
  function creeper(F,u0,u1,y,o,drop=.7){
    if(!near)return face(F,u0,u1,y-drop*.8,y+.3,o,C.leaf,LEAF)
    for(let u=u0,i=0;u<u1;u+=full?.32:.7,i++){const h=hash(u*7+y);b.blob(...F.at(u,o+.08*(h-.5)),y+.12-h*drop*.5,.24,.2+drop*.45*h,.17,i%3?C.leaf:0x6a9440,LEAF,full?6:4)}
  }
  function tank(p,y,c=C.black,k=1){
    const n=full?14:8
    if(!near)return b.drum(...p,y,.62*k,1.35*k,c,PLAIN,.62*k,6)
    b.lathe(...p,[[.62*k,y],[.62*k,y+1.02*k],[.55*k,y+1.16*k],[.24*k,y+1.33*k],[.24*k,y+1.42*k],[0,y+1.42*k]],c,PLAIN,n)
    if(full)for(let i=1;i<4;i++)b.drum(...p,y+i*.27*k,.65*k,.05,c,PLAIN,.65*k,n)
  }
  // Steel legs with one or more tanks on a grate.
  function stand(F,u,v,y,h,list,c){
    const w=list*1.4
    if(near)for(const s of [0,1])for(const t of [-.6,.6]){const p=F.at(u+s*w,-v+t);b.box(...p,.07,.07,y,h,C.iron,F.a,PLAIN)}
    box(F,u-.05,u+w+.05,-v-.65,-v+.65,y+h-.06,y+h,C.iron)
    for(let i=0;i<list;i++)tank(F.at(u+(i+.5)*1.4,-v),y+h,Array.isArray(c)?c[i%c.length]:c)
  }
  // Water heaters on the roof: a tilted dark panel under a long white drum.
  function heaters(F,u,v,y,n,step=1.55){
    for(let i=0;i<n;i++){
      const x=u+i*step,put=(s,o,h)=>[F.at(x+s,-v+o),y+h]
      b.quad([put(-.62,.8,.22),put(.62,.8,.22),put(.62,-.6,1.15),put(-.62,-.6,1.15)],0x27313d,GLASS,1,1)
      if(!near)continue
      const p=F.at(x-.7,-v-.68),q=F.at(x+.7,-v-.68)
      b.beam(p,q,y+1.42,y+1.42,.36,0xcfd3d3,METAL)
      if(!full)continue
      for(const s of [-.6,.6]){b.beam(...[[s,.8],[s,-.7]].map(([a,o])=>F.at(x+a,-v+o)),y+.2,y+1.1,.04,C.steel,PLAIN);b.box(...F.at(x+s,-v-.68),.04,.04,y,1.1,C.steel,F.a,PLAIN)}
      for(let k=-5;k<6;k++)b.quad([put(k*.11-.012,.8,.235),put(k*.11+.012,.8,.235),put(k*.11+.012,-.6,1.165),put(k*.11-.012,-.6,1.165)],0x4a5a69,PLAIN)
    }
  }
  // Corrugated roof on posts over a terrace, falling towards `o1`.
  function shelter(F,u0,u1,v0,v1,y,h,c,{fall=.45,posts=C.iron,stripes}={}){
    const n=stripes?max(2,round((u1-u0)/1.2)):1
    for(let i=0;i<n;i++){
      const a=u0+(u1-u0)*i/n,e=u0+(u1-u0)*(i+1)/n,k=stripes?stripes[i%stripes.length]:c
      b.quad([[F.at(a,-v0),y+h-fall],[F.at(e,-v0),y+h-fall],[F.at(e,-v1),y+h],[F.at(a,-v1),y+h]],k,SHEET,(e-a)/1.6,(v1-v0)/1.6)
    }
    if(!near)return
    face(F,u0,u1,y+h-fall-.1,y+h-fall,-v0,c,PLAIN)
    const m=max(1,round((u1-u0)/3))
    for(let i=0;i<=m;i++)for(const [v,t] of [[v0+.12,h-fall],[v1-.12,h-.04]])b.box(...F.at(u0+.1+(u1-u0-.2)*i/m,-v),.07,.07,y,t,posts,F.a,PLAIN)
    if(full)for(let v=v0+.3;v<v1;v+=1.1){const t=y+h-fall*(1-(v-v0)/(v1-v0))-.04;b.beam(F.at(u0,-v),F.at(u1,-v),t,t,.05,posts,PLAIN)}
  }
  function seats(F,u,v,y,n,c=C.wood){
    if(!full)return
    for(let i=0;i<n;i++){const x=u+i*2;box(F,x-.4,x+.4,-v-.4,-v+.4,y+.7,y+.75,c,30);b.box(...F.at(x,-v),.07,.07,y,.7,c,F.a,30);for(const s of [-.72,.72]){box(F,x+s-.2,x+s+.2,-v-.2,-v+.2,y+.4,y+.45,c,30);box(F,x+s*1.25-.02,x+s*1.25+.02,-v-.2,-v+.2,y,y+.85,c,30)}}
  }
  function room(F,u0,u1,v0,v1,y,h,c,{roof=C.grey,over=.25,win=true,id=RENDER}={}){
    box(F,u0,u1,-v1,-v0,y,y+h,c,id,CEMENT)
    box(F,u0-over,u1+over,-v1-over,-v0+over,y+h,y+h+.14,roof,CEMENT)
    if(win){const G=edge(F.at(u0,-v0),F.at(u1,-v0));window(G,(u1-u0)*.7,y+.9,min(1.1,(u1-u0)*.3),1.1);door(G,(u1-u0)*.28,y,.85,2,C.brown)}
  }

  // ---- The ground floor. Each bay is what stands open on this street today: a steel shutter, a glass
  // front, clothes on hangers, trekking goods, medicines, drinks or tables.
  const CLOTHES=[0xc23b3b,0x2e6fa8,0xe0a63a,0x3e7d4c,0x7c4a92,0xe7e0cf,0x26292e,0xd8743a,0x47a3a3,0xc9628c]
  const pick=k=>CLOTHES[floor(hash(k)*CLOTHES.length)]
  function hung(G,u0,u1,y,o,seed,len=.72){ // shirts and jackets side by side on a rail
    if(!near)return
    if(full)box(G,u0,u1,o-.015,o+.015,y+.05,y+.08,C.steel)
    const n=max(2,round((u1-u0)/(full?.17:.4)))
    for(let i=0;i<n;i++){
      const u=u0+(i+.5)*(u1-u0)/n,c=pick(seed+i*3.1),l=len*(.8+.35*hash(seed+i)),w=full?.17:.21
      b.quad([[G.at(u-w,o-.05),y-l],[G.at(u+w*.8,o+.06),y-l],[G.at(u+w*.8,o+.05),y],[G.at(u-w,o-.05),y]],c,CLOTH,.4,.6)
      if(full&&len>.75){b.quad([[G.at(u-w*1.5,o-.07),y-l*.6],[G.at(u-w*.9,o-.05),y-l*.62],[G.at(u-w*.6,o-.05),y-.02],[G.at(u-w,o-.05),y-.02]],c,CLOTH,.3,.3)}
    }
  }
  function packs(G,u0,u1,y,o,seed){ // rucksacks and bags on hooks
    if(!near)return
    for(let u=u0+.2,i=0;u<u1-.1;u+=.42,i++){const c=pick(seed+i*2.3);b.blob(...G.at(u,o),y,.17,.27,.13,c,CLOTH,full?7:5);if(full){b.blob(...G.at(u,o+.1),y-.08,.11,.12,.07,pick(seed+i),CLOTH,6);box(G,u-.13,u+.13,o-.08,o+.08,y+.22,y+.27,C.black)}}
  }
  function shelves(G,u0,u1,o,seed,kind){
    for(let r=0;r<(full?5:3);r++){
      const y=.35+r*(full?.46:.8);box(G,u0,u1,o,o+.3,y-.04,y,0xd8cdb8,30)
      if(!near)continue
      for(let u=u0+.06,i=0;u<u1-.1;i++){
        const w=(kind==='bottles'?.09:.18)+.12*hash(seed+i+r*9),h=kind==='bottles'?.26+.08*hash(i+r):.16+.16*hash(seed*2+i+r)
        ;(lite?(g,p,q,r,t,l,m,c)=>face(g,p,q,l,m,t,c):box)(G,u,min(u1,u+w*.9),o+.06,o+.27,y,y+h,kind==='pharmacy'?[0xf2f2ef,0xbfdcec,0xd9efdf,0xf0c9c4][floor(hash(i+r*5)*4)]:kind==='bottles'?[0x2f5d34,0x7d4a1d,0xd8d8d0,0xb5282a][floor(hash(i*2+r)*4)]:pick(seed+i+r*7),PLAIN);u+=w*(full?1:2.4)
      }
    }
  }
  function bay(F,u0,u1,h,kind,seed,o={}){
    const w=u1-u0,mid=(u0+u1)/2,deep=1.9,wall=o.wall??C.cream
    if(kind==='shutter'){
      face(F,u0,u1,0,h-.35,-.12,[0x3f6f95,0x7f8a8f,0x9a9d9b,0x55707a][floor(hash(seed)*4)],SHEET,1.1)
      face(F,u0,u1,h-.35,h,0,wall,RENDER)
      if(near){box(F,u0,u1,-.12,.12,h-.55,h-.3,0x8d9698,METAL);box(F,mid-.15,mid+.15,-.12,-.05,.2,.26,C.black)}
      return
    }
    if(kind==='wall'){face(F,u0,u1,0,h,0,wall,o.id??RENDER);return}
    // An open or glazed room behind the front.
    if(near){
      face(F,u0,u1,0,h,-deep,0xcfc5b0,RENDER)
      for(const u of [u0,u1])b.wall(F.at(u,0),F.at(u,-deep),0,h,0xb9ae9a,RENDER,.7,1.1)
      b.flat([F.at(u0,0),F.at(u1,0),F.at(u1,-deep),F.at(u0,-deep)],.03,0xa89e90,CEMENT);b.flat([F.at(u0,0),F.at(u1,0),F.at(u1,-deep),F.at(u0,-deep)],h-.04,0xd5cdbd,RENDER)
      if(full)box(F,mid-.55,mid+.55,-1.05,-.95,h-.13,h-.07,0xfff4d6,LIT)
    }else face(F,u0,u1,0,h,-.1,kind==='cloth'?0x5a4038:0x37373a,PLAIN)
    face(F,u0,u1,h-.4,h,0,wall,RENDER)
    const top=h-.4
    if(kind==='glass'||kind==='cafe'){
      const n=max(2,round(w/1.2)),c=kind==='cafe'?C.wood:0xd9dcdc
      for(let i=0;i<n;i++)if(i!==(n>>1))face(F,u0+w*i/n,u0+w*(i+1)/n,.35,top,-.05,0x7f98a2,GLASS)
      if(near){
        for(let i=0;i<=n;i++){const u=u0+w*i/n;box(F,u-.035,u+.035,-.09,-.01,0,top,c)}
        box(F,u0,u0+w*(n>>1)/n,-.09,-.01,0,.35,c);box(F,u0+w*((n>>1)+1)/n,u1,-.09,-.01,0,.35,c)
        if(kind==='cafe'&&full){for(let u=u0+.7;u<u1-.5;u+=1.7)seats(edge(F.at(u,0),F.at(u+1,0)),0,1.1,.03,1);for(let i=0;i<3;i++)b.drum(...F.at(u0+w*(i+.5)/3,-.9),top-.55,.17,.16,0xffe3a6,LIT,.06,8)}
        else shelves(F,u0+.15,u1-.15,-deep+.05,seed)
        if(full&&kind==='glass')for(let i=0;i<2;i++){const u=u0+w*(i?.86:.14),q=F.at(u,-.45);b.drum(...q,.05,.12,.75,0x3a4048,PLAIN,.14,7);b.blob(...q,1.12,.2,.34,.13,pick(seed+i),CLOTH,8);b.blob(...q,1.6,.09,.12,.1,0xd9b99b,PLAIN,7)}
      }
    }else if(kind==='cloth'){
      if(near){
        hung(F,u0+.1,u1-.1,top-.1,-deep+.12,seed,.8);hung(F,u0+.1,u1-.1,top-1.2,-deep+.12,seed+9,.8)
        for(const s of [0,1]){const p=F.at(s?u1-.1:u0+.1,-.15),q=F.at(s?u1-.1:u0+.1,-1.6);hung(edge(p,q),0,1.4,1.9,0,seed+4*s)}
        hung(F,u0+.12,u0+w*.38,top-.05,.12,seed+20,.95);hung(F,u1-w*.38,u1-.12,top-.05,.12,seed+31,.95)
        if(full){box(F,u0+.15,u0+w*.36,.32,.36,1.35,1.39,C.steel);for(const u of [u0+.16,u0+w*.36])box(F,u-.02,u+.02,.05,.62,0,.04,C.steel),box(F,u-.02,u+.02,.32,.36,0,1.37,C.steel);hung(F,u0+.2,u0+w*.34,1.3,.34,seed+44,.7)}
      }
    }else if(kind==='trek'){
      if(near){
        shelves(F,u0+.15,u1-.15,-deep+.05,seed);packs(F,u0+.1,u0+w*.34,top-.35,.14,seed);packs(F,u0+.1,u0+w*.34,top-1,.14,seed+5);packs(F,u1-w*.34,u1-.1,top-.35,.14,seed+8);hung(F,u1-w*.36,u1-.1,top-.85,.12,seed+3,.8)
        if(full){box(F,u0+.1,u0+w*.36,.1,.6,0,.55,0x6d4a33,30);for(let i=0;i<5;i++){const q=F.at(u0+.25+i*w*.055,.36);b.blob(...q,.62,.09,.06,.2,pick(seed+i*4),CLOTH,6,F.a)}for(let i=0;i<5;i++){const q=F.at(u1-.25-i*.07,.2);b.beam(q,F.at(u1-.25-i*.07,.1),.05,1.25,.02,pick(seed+i),PLAIN)}}
      }
    }else if(kind==='store'||kind==='pharmacy'||kind==='bar'){
      if(near){
        const goods=kind==='bar'?'bottles':kind
        shelves(F,u0+.1,u1-.1,-deep+.05,seed,goods)
        box(F,u0+.1,u0+w*.6,-.55,-.1,0,.95,kind==='pharmacy'?0xf0f0ec:C.wood,kind==='pharmacy'?PLAIN:30)
        if(full){
          for(let i=0;i<6;i++)box(F,u0+.2+i*.28,u0+.4+i*.28,-.45,-.2,.95,1.12+.1*hash(i+seed),pick(seed+i),PLAIN)
          if(kind==='store'){ // bags of crisps in strings, a drinks fridge by the door
            for(let i=0;i<7;i++)for(let j=0;j<4;j++)b.quad([[F.at(u0+.12+i*.24,.05),top-.32-j*.27],[F.at(u0+.32+i*.24,.05),top-.32-j*.27],[F.at(u0+.32+i*.24,.07),top-.09-j*.27],[F.at(u0+.12+i*.24,.07),top-.09-j*.27]],pick(seed+i*2+j*(i%3)),PLAIN)
            box(F,u1-.75,u1-.1,.05,.6,.05,1.75,0xc02a2a);face(F,u1-.68,u1-.17,.3,1.6,.612,0x8fb2c0,GLASS)
          }
        }
      }
    }else if(kind==='stairs'){
      if(near)for(let i=0;i<9;i++)box(F,u0+.08,u1-.08,-.2-i*.2,-.4-i*.2,0,.18*(i+1),0x9a948a,CEMENT)
    }
  }
  return {box,face,plate,awning,window,door,rail,balcony,board,hanging,plant,creeper,tank,stand,heaters,shelter,seats,room,bay,hung,packs,pick,full,near,
    line:(p,y0,q,y1,sag)=>flags(b,p,y0,q,y1,sag,full)}
}
