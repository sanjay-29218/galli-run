// Annapurna Ajima temple, Asan Tole. OSM has only a point, so the ring is the game's own
// square (index.js extras, seed -1). Photos and notes: research/landmarks/annapurna.
// The front faces outward from the ring's first edge, so turning the ring turns the temple.
export function annapurna(batch,b,detail){
  const ring=b[0]
  if(b[5]!==-1 || ring.length!==8) return false
  const corner=i=>[ring[2*i]/10,ring[2*i+1]/10]
  const corners=[0,1,2,3].map(corner)
  const cx=corners.reduce((s,p)=>s+p[0]/4,0), cz=corners.reduce((s,p)=>s+p[1]/4,0)
  if(Math.hypot(cx-318,cz+151.4)>3) return false
  const fx=(corners[0][0]+corners[1][0])/2-cx, fz=(corners[0][1]+corners[1][1])/2-cz
  const half=Math.hypot(fx,fz), f=[fx/half,fz/half], right=[f[1],-f[0]]
  const k=half/2.5, angle=Math.atan2(right[1],right[0])
  // Local frame: u to the viewer's right, v out of the front, y up.
  const P=(u,v)=>[cx+(right[0]*u+f[0]*v)*k, cz+(right[1]*u+f[1]*v)*k]

  // Texture 32 is embossed gilt copper; the tints stand for polish and tarnish.
  const GILT=0xfff0b8, BRIGHT=0xfffbe0, AGED=0xdcb56c, DULL=0xa8834a, SHADE=0x6e5430
  const STUD=0xf6d27a, SILVER=0xaab0b8, TARNISH=0x666c74, RED=0xb52a20, DEEPRED=0x5e1a14
  const DARK=0x1d120e, BRONZE=0x6b4526, MARIGOLD=0xf7940f, YELLOW=0xffc414

  const box=(u,v,w,d,y,h,c,id=40,top=id,s=1)=>batch.box(...P(u,v),w*k,d*k,y,h,c,angle,id,top,s)
  const quad=(a,c,id=40,U=1,V=1,ox=0,oy=0)=>batch.quad(a.map(([u,v,y])=>[P(u,v),y]),c,id,U,V,ox,oy)
  const tri=(a,c,id=40,uv=[[0,0],[1,0],[.5,1]])=>a.forEach(([u,v,y],i)=>batch.vert(P(u,v),y,c,id,...uv[i]))
  const bar=(a,b,w,c,id=40)=>batch.beam(P(a[0],a[1]),P(b[0],b[1]),a[2],b[2],w*k,c,id)
  const post=(u,v,y,h,r,c,id=40,n=6,rt=r)=>batch.drum(...P(u,v),y,r*k,h,c,id,rt*k,n)
  // Sides of a tapered drum only: the next ring of a turned shape hides the cap.
  const tube=(u,v,y,h,r,c,id,n,rt)=>{
    const [x,z]=P(u,v)
    const at=(i,q)=>[x+q*k*Math.cos(i*2*Math.PI/n),z+q*k*Math.sin(i*2*Math.PI/n)]
    for(let i=0;i<n;i++)batch.wall(at(i,r),at(i+1,r),y,y+h,c,id,1,1,at(i,rt),at(i+1,rt))
  }
  // A turned profile: [height, radius] pairs from the bottom up.
  const lathe=(u,v,profile,c,id=32,n=8)=>{
    if(n<9)n=Math.max(4,n-2)
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[t,s]=profile[i]
      tube(u,v,y,t-y,r,typeof c==='function'?c(i):c,id,n,s)
    }
  }
  // Bipyramid, for flower heads, studs and small finials.
  const bead=(u,v,y,r,c,id=40,h=r)=>{
    // Three-sided: six triangles, round enough for anything this small.
    const q=[[u-r,v-r*.5,y],[u,v+r,y],[u+r,v-r*.5,y]]
    for(let i=0;i<3;i++){
      tri([q[i],q[(i+1)%3],[u,v,y+h]],c,id)
      tri([q[i],q[(i+1)%3],[u,v,y-h]],c,id)
    }
  }
  // Faces run 0 front, 1 right, 2 back, 3 left. F(u,r): along the face, out from the middle.
  const face=i=>[(u,r)=>[u,r],(u,r)=>[r,-u],(u,r)=>[-u,-r],(u,r)=>[-r,u]][i]
  const faces=[0,1,2,3].map(i=>{
    const F=face(i), at=(u,r,y)=>[...F(u,r),y]
    return {
      at,
      box:(u,r,w,d,y,h,c,id,top)=>box(...F(u,r),i%2?d:w,i%2?w:d,y,h,c,id,top),
      wall:(l,h,r,y,t,c,id=40,U=1,V=1,ox=0,oy=0)=>quad([at(l,r,y),at(h,r,y),at(h,r,t),at(l,r,t)],c,id,U,V,ox,oy),
      bar:(u,r,y,U,R,Y,w,c,id)=>bar(at(u,r,y),at(U,R,Y),w,c,id),
      // Flat strip and stud on the face plane: two triangles each.
      line:(u,y,U,Y,r,w,c,id=40)=>{
        const m=Math.hypot(U-u,Y-y)||1, a=-(Y-y)/m*w/2, b=(U-u)/m*w/2
        quad([at(u-a,r,y-b),at(U-a,r,Y-b),at(U+a,r,Y+b),at(u+a,r,y+b)],c,id,Math.max(.2,m*2),.25,u,y)
      },
      stud:(u,r,y,w,c,id=32,h=w)=>quad([at(u-w,r,y),at(u,r,y-h),at(u+w,r,y),at(u,r,y+h)],c,id,.2,.2,.4,.4),
      post:(u,r,...rest)=>post(...F(u,r),...rest),
      tube:(u,r,...rest)=>tube(...F(u,r),...rest),
      lathe:(u,r,...rest)=>lathe(...F(u,r),...rest),
      bead:(u,r,...rest)=>bead(...F(u,r),...rest)
    }
  })

  const CORE=1.42, POST=1.7
  // Lower, middle and top roofs: eave radius, neck radius, eave height, neck height.
  const roofs=[[3.05,1.18,3.22,4.32],[2.18,.78,5.38,6.18],[1.42,.24,7.02,7.92]]

  // ---- roofs ----
  function roof([E,N,h,ridge],level){
    const point=(F,s,t,dy=0)=>{
      const r=E+(N-E)*t
      return F.at(s*r,r,h+(ridge-h)*t*(.62+.38*t)+.2*Math.pow(Math.abs(s),9)*(1-t)+dy)
    }
    const cuts=detail?[-1,-.88,-.62,-.22,.22,.62,.88,1]:[-1,-.75,0,.75,1]
    const rows=detail?(level?2:3):1
    for(const F of faces){
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],c=cuts[i]
        for(let j=0;j<rows;j++){
          const t=j/rows,s=(j+1)/rows
          // Each gilt sheet takes its own patch of the photo and its own tarnish.
          const n=(i*7+j*3+level*5)%5
          quad([point(F,a,t),point(F,c,t),point(F,c,s),point(F,a,s)],
            [0xf2dca0,0xd9be82,0xfbe8b4,0xc6aa74,0xe6cf94][(n+j*2)%5],32,.014,.018,.49+((i+n)%3)*.006,.47+((i+j)%3)*.004)
          // One underside sheet per panel is enough to stop the light.
          if(j<2)quad([point(F,a,j/2,-.09),point(F,c,j/2,-.09),point(F,c,(j+1)/2,-.09),point(F,a,(j+1)/2,-.09)],DEEPRED,30,.6,.7)
        }
      }
      // Standing seams with a gilt knob at the foot of each.
      const seams=detail?[7,5,3][level]:3
      for(let i=0;i<seams;i++){
        const s=(i+.5)/seams*1.7-.85
        for(let j=0;j<rows;j++)
          for(const d of [-.022,.022])
            quad([point(F,s+d*2.4,j/rows,.012),point(F,s,j/rows,.085),point(F,s,(j+1)/rows,.085),point(F,s+d*2.4,(j+1)/rows,.012)],d<0?SHADE:BRIGHT,32,.15,.6,.3,.2)
        if(detail){
          const p=point(F,s,.02,.1)
          tri([[p[0]-.06,p[1],p[2]],[p[0]+.06,p[1],p[2]],[p[0],p[1],p[2]+.1]],STUD,32)
        }
      }
      for(let j=0;j<rows;j++)bar(point(F,1,j/rows,.09),point(F,1,(j+1)/rows,.09),.11,GILT,32)
      fringe(F,E,h,level,F===faces[2])
    }
    // Upturned corners: a tapering gilt horn that carries a bird.
    for(const su of [-1,1])for(const sv of [-1,1]){
      const at=(out,y)=>[su*(E+out),sv*(E+out),h+y]
      const horn=detail?[[-.12,.19],[.12,.27],[.23,.48],[.17,.68]]:[[-.1,.2],[.2,.5]]
      for(let i=1;i<horn.length;i++)bar(at(...horn[i-1]),at(...horn[i]),.14-i*.025,i%2?GILT:AGED,32)
      if(!detail)continue
      bird(su*(E+.16),sv*(E+.16),h+.76,su,sv,GILT,32,1)
      // Guardian mask and a long leaf drop under the corner.
      bead(su*(E-.2),sv*(E-.2),h+.32,.09,BRIGHT,32,.11)
      post(su*E,sv*E,h-.31,.2,.008,BRONZE,40,4)
      lathe(su*E,sv*E,[[h-.55,.012],[h-.44,.085],[h-.3,.015]],GILT,32,6)
    }
  }
  function bird(u,v,y,du,dv,c,id,s){
    const m=Math.hypot(du,dv),a=du/m,b=dv/m
    const q=(along,across,up)=>[u+(a*along-b*across)*s,v+(b*along+a*across)*s,y+up*s]
    const head=q(.15,0,.07),tail=q(-.2,0,.05),back=q(0,0,.07),belly=q(0,0,-.07)
    for(const side of [-.07,.07]){
      const w=q(0,side,0)
      tri([head,w,back],c,id);tri([head,w,belly],c,id);tri([tail,w,back],c,id);tri([tail,w,belly],c,id)
    }
    bead(...q(.15,0,.1),.036*s,c,id)
    tri([q(.18,0,.11),q(.24,0,.09),q(.18,0,.08)],DARK)
  }
  // Eave edge: beaded inscription band, leaf valance and a row of little bells.
  function fringe(F,E,h,level,plain){
    const lift=u=>.2*Math.pow(Math.abs(u/E),9)
    const spans=detail?[-1,-.82,-.55,0,.55,.82,1]:[-1,-.7,.7,1]
    for(let i=1;i<spans.length;i++){
      const a=spans[i-1]*E,c=spans[i]*E
      const strip=(lo,hi,r,col,id)=>quad([F.at(a,r,h+lift(a)+lo),F.at(c,r,h+lift(c)+lo),
        F.at(c,r,h+lift(c)+hi),F.at(a,r,h+lift(a)+hi)],col,id,(c-a)/.5,(hi-lo)/.4)
      strip(-.075,.045,E+.012,0x8a4a2a,30)
      strip(-.175,-.075,E-.008,AGED,32)
      F.line(a,h+lift(a)+.047,c,h+lift(c)+.047,E+.028,.045,GILT,32)
      F.line(a,h+lift(a)-.09,c,h+lift(c)-.09,E+.028,.028,STUD,32)
    }
    if(!detail){
      F.wall(-E,E,E,h-.34,h-.17,DULL,32,E*4,.5)
      return
    }
    // Raised lettering of the dedication, as short gilt ticks.
    const letters=plain?0:Math.round(E*7)
    for(let i=0;i<letters;i++){
      const u=((i+.5)/letters*2-1)*E*.97, y=h+lift(u)-.045, w=.012+.01*((i*5)%3)
      F.wall(u-w,u+w,E+.02,y+.005,y+.045+.012*(i%2),DULL,32)
    }
    const leaves=Math.round(E*2/(plain?.4:.245))
    const width=2*E/leaves
    for(let i=0;i<leaves;i++){
      const u=-E+(i+.5)*width, y=h+lift(u)-.165, w=width*.49, r=E+.018
      const a=F.at(u-w,r,y),c=F.at(u+w,r,y),d=F.at(u+w*.8,r+.012,y-.11),e=F.at(u-w*.8,r+.012,y-.11),
        tip=F.at(u,r+.025,y-.23)
      quad([e,d,c,a],i%2?GILT:AGED,32,.34,.34,(i%3)*.31,.33)
      tri([e,d,tip],i%2?AGED:GILT,32,[[.1,.4],[.4,.4],[.25,.1]])
      F.stud(u,r+.03,y-.08,.033,BRIGHT,32,.048)
      if(i%2===0&&!plain)F.tube(u,r,y-.4,.19,.042,level?AGED:GILT,32,3,.004)
    }
  }
  for(let i=0;i<3;i++)roof(roofs[i],i)

  // ---- plinth ----
  for(const F of faces){
    F.wall(-2.45,2.45,2.45,0,.16,0xc2bbb0,33,3,.14)
    F.wall(-2.02,2.02,2.02,.16,.34,0xd5cec4,33,2.5,.16)
  }
  const slab=(r,y,c,id,n)=>quad([[-r,r,y],[r,r,y],[r,-r,y],[-r,-r,y]],c,id,n,n)
  slab(2.45,.16,0xb7b3ad,33,3);slab(2.02,.34,0xd9d2c8,36,2.5)

  // ---- upper storeys: dark red timber, lattice windows and carved struts ----
  const storeys=[[.98,4.18,5.45,0],[.62,6.02,7.1,1]]
  for(const [r,y,t,upper] of storeys){
    const [E,,h]=roofs[upper+1]
    for(const F of faces){
      F.wall(-r,r,r,y,t,0x9c4a36,30,r*1.3,.8)
      F.wall(-r*.78,r*.78,r+.022,y+.3,h-.2,0xc99a7c,29,detail?3:1,1)
      F.wall(-r-.02,r+.02,r+.045,y+.1,y+.28,0xd9a36a,28,r*2.6,1)
      F.wall(-r,r,r+.045,h-.16,h+.04,0xc08f60,28,r*2.6,1)
      if(!detail||F===faces[2])continue
      for(const s of [-r*.82,0,r*.82])F.box(s,r+.05,.11,.09,y+.2,h-y-.3,0xc89a80,27)
      // Struts lean out to the eave, each carrying a small gilt deity.
      const n=upper?3:4
      for(let i=0;i<n;i++){
        const u=(i/(n-1)*2-1)*r*.86, U=(i/(n-1)*2-1)*(E-.5)
        const low=y+.3, high=h-.02, R=E-.42
        const at=(q,dy=0,w=0)=>F.at(u+(U-u)*q+w,r+.04+(R-r)*q,low+(high-low)*q+dy)
        quad([at(0,0,-.075),at(0,0,.075),at(1,0,.075),at(1,0,-.075)],0xe0b090,27,1,1.4)
        for(const w of [-.085,.085])quad([at(0,.02,w-.016),at(0,.02,w+.016),at(1,.02,w+.016),at(1,.02,w-.016)],GILT,32,.2,2,.3,0)
        const p=at(.46,.02)
        F.lathe(u+(U-u)*.46,r+.1+(R-r)*.46,[[p[2]-.17,.02],[p[2]-.04,.075],[p[2]+.11,.04]],AGED,32,4)
        F.bead(u+(U-u)*.46,r+.1+(R-r)*.46,p[2]+.15,.05,GILT,32,.06)
      }
      F.bar(r,r,y+.35,E-.4,E-.4,h+.03,.13,AGED,27)
      for(let i=0;i<7;i++){
        const s=(i/6)*1.8-.9
        quad([F.at(s*r-.028,r,h-.02),F.at(s*r+.028,r,h-.02),F.at(s*(E-.12)+.028,E-.12,h-.06),F.at(s*(E-.12)-.028,E-.12,h-.06)],0xb0705a,30,.1,2)
      }
    }
    if(detail)for(const s of [-.34,.34])for(const F of [faces[0]])
      F.lathe(s*r*1.6,r+.09,[[y+.02,.09],[y+.12,.11],[y+.4,.02]],GILT,32,5)
  }
  // Rafters under the big lower roof.
  if(detail)for(const F of faces)for(let i=0;i<9;i++){
    const s=(i/8)*1.84-.92
    quad([F.at(s*CORE-.035,CORE,3.2),F.at(s*CORE+.035,CORE,3.2),F.at(s*2.9+.035,2.9,3.13),F.at(s*2.9-.035,2.9,3.13)],0xa86a52,30,.1,2)
  }

  // ---- shrine walls ----
  function lattice(F,l,h,r,y,t,step){
    for(const dir of [-1,1])for(let c=l-(t-y)+step;c<h;c+=step){
      // A 45 degree bar clipped to the panel.
      const from=Math.max(0,l-c), to=Math.min(t-y,h-c)
      if(to-from<.04)continue
      F.line(c+from,dir>0?y+from:t-from,c+to,dir>0?y+to:t-to,r+dir*.004,.026,RED)
    }
  }
  function lamp(F,u,r,y,s=1){
    F.tube(u,r,y,.11*s,.022*s,GILT,32,4,.062*s)
    F.stud(u,r,y+.165*s,.02*s,0xffd45a,40,.055*s)
  }
  function redFrame(F,l,h,r,y,t){
    for(const at of [y,t])F.bar(l,r,at,h,r,at,.055,RED)
    for(const u of [l+.028,h-.028])F.box(u,r-.02,.055,.04,y,t-y,RED)
  }
  for(const [i,F] of faces.entries()){
    const front=i===0, door=.66
    const spans=front?[[-CORE,-door],[door,CORE]]:[[-CORE,CORE]]
    for(const [l,h] of spans){
      F.wall(l,h,CORE,.34,1.12,DULL,32,(h-l)/.62,1.25)
      F.wall(l,h,CORE,1.12,2.62,DARK)
      F.wall(l,h,CORE,2.62,3.3,0x8c5a34,28,(h-l)/.8,1)
      F.bar(l,CORE+.03,1.14,h,CORE+.03,1.14,.085,GILT,32)
      F.bar(l,CORE+.03,.43,h,CORE+.03,.43,.07,AGED,32)
      F.bar(l,CORE+.03,2.68,h,CORE+.03,2.68,.085,GILT,32)
      if(!detail||i===2)continue
      lattice(F,l+.05,h-.05,CORE+.05,1.55,2.55,front?.2:.4)
      redFrame(F,l,h,CORE+.085,1.52,2.6)
      // Shelf of small gilt vessels and lamps.
      F.box((l+h)/2,CORE+.13,h-l,.22,1.27,.05,AGED,32)
      const n=Math.floor((h-l)/.21)
      for(let j=0;j<n;j++){
        const u=l+(j+.5)*(h-l)/n
        if(front)F.lathe(u,CORE+.14,[[1.32,.02],[1.43,.07],[1.53,.035]],j%2?GILT:AGED,32,5)
        else if(j%2===0)lamp(F,u,CORE+.14,1.32)
      }
      for(let j=0;j<n*2;j++)F.stud(l+(j+.5)*(h-l)/n/2,CORE+.035,.78,.036,STUD,32,.055)
    }
    // Corner colonnettes of the shrine.
    for(const s of [-1,1])F.box(s*(CORE-.05),CORE,.17,.17,.34,2.96,AGED,32)
  }

  // ---- the doorway: stacked gilt jambs, silver frame, kalash and toran ----
  const F=faces[0], back=CORE-.55
  F.wall(-.66,.66,back,.34,2.62,0xc9a35e,32,2,3.4)
  for(const s of [-1,1])quad([[s*.66,back,.34],[s*.66,CORE,.34],[s*.66,CORE,2.62],[s*.66,back,2.62]],0x80603a,32,1,3)
  quad([[-.66,back,2.62],[.66,back,2.62],[.66,CORE,2.62],[-.66,CORE,2.62]],DARK)
  F.wall(-.66,.66,CORE,2.58,3.3,DULL,32,2,1)
  F.box(0,CORE+.28,1.5,.5,.34,.07,0xd8b878,32,32)
  if(detail){
    const ringed=[[.34,.13],[.5,.13],[.55,.085],[.68,.12],[.82,.07],[1.38,.07],[1.48,.115],[1.6,.075],[2.02,.065],[2.12,.11],[2.24,.07],[2.4,.14],[2.5,.15]]
    for(const s of [-1,1]){
      F.lathe(s*.57,CORE+.14,ringed,n=>n%3?GILT:AGED,32,7)
      F.lathe(s*.79,CORE+.09,ringed,n=>n%3?AGED:DULL,32,5)
      // Gilt kalash on the wings of the sill.
      F.lathe(s*1.02,CORE+.19,[[1.34,.09],[1.42,.05],[1.56,.125],[1.66,.06],[1.72,.09],[1.8,.02]],BRIGHT,32,8)
      // Silver jambs.
      F.box(s*.41,CORE+.03,.1,.11,.82,1.36,TARNISH,42)
      F.line(s*.37,.84,s*.37,2.18,CORE+.09,.016,SILVER,42)
      F.line(s*.45,.84,s*.45,2.18,CORE+.09,.016,SILVER,42)
      for(let j=0;j<10;j++)F.stud(s*.41,CORE+.095,.92+j*.13,.03,SILVER,42,.05)
    }
    // Black iron door leaves folded into the frame.
    for(const s of [-1,1])F.box(s*.485,CORE+.06,.05,.06,.42,2.06,0x17161a)
    F.box(0,CORE+.04,.94,.13,2.18,.16,TARNISH,42)
    for(const y of [2.19,2.33])F.line(-.47,y,.47,y,CORE+.112,.018,SILVER,42)
    for(let j=0;j<9;j++)F.stud((j-4)*.095,CORE+.115,2.26,.035,SILVER,42,.045)
    F.box(0,CORE+.1,1.62,.17,2.5,.07,GILT,32)
    F.box(0,CORE+.08,1.8,.14,2.57,.06,AGED,32)
    for(const s of [-1,1])F.box(s*.86,CORE+.12,.16,.2,2.42,.16,GILT,32)
    // Silver arch behind the sacred vessel.
    const arc=(i,rx,ry)=>[rx*Math.cos(i*Math.PI/10),ry*Math.sin(i*Math.PI/10)]
    for(let i=0;i<10;i++){
      const [a,b]=arc(i,.34,.36),[c,d]=arc(i+1,.34,.36),[e,g]=arc(i,.22,.23),[h,j]=arc(i+1,.22,.23)
      quad([F.at(e,back+.2,1.62+g),F.at(a,back+.2,1.62+b),F.at(c,back+.2,1.62+d),F.at(h,back+.2,1.62+j)],i%2?0xa4abb3:0x737a83,42)
      F.bead((a+e)/2,back+.23,1.62+(b+g)/2,.038,SILVER,42,.045)
    }
    for(const s of [-1,1])F.box(s*.28,back+.19,.11,.08,.98,.62,SILVER,42)
    // Apron of openwork gilt scrolls below the silver kalash.
    F.box(0,back+.28,.96,.5,.41,.61,AGED,32,32)
    F.wall(-.48,.48,back+.545,.44,.96,DARK)
    for(let j=-5;j<=5;j++){
      const u=j*.083
      F.bar(u,back+.565,.79,u*.82,back+.565,.5+Math.abs(j)*.028,.022,BRIGHT,32)
      F.bead(u*.86,back+.575,.72+(j&1)*.12,.036,GILT,32)
    }
    F.bar(.48*-1,back+.57,.99,.48,back+.57,.99,.045,BRIGHT,32)
    // The silver purna kalash of Annapurna.
    F.lathe(0,back+.3,[[1.02,.13],[1.06,.095],[1.11,.19],[1.2,.26],[1.32,.24],[1.42,.13],[1.47,.1],[1.52,.15],[1.56,.11],[1.63,.075],[1.72,.015]],n=>n%3?0xbfc5cd:0x808790,42,10)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      F.bead(.25*Math.sin(a),back+.3+.25*Math.cos(a),1.36-.17*Math.cos(a)*Math.cos(a),.056,i%5?MARIGOLD:RED,42)
      if(i%2===0)F.bead(.13*Math.sin(a),back+.3+.13*Math.cos(a),1.55,.052,i%4?0xe8487a:RED,42)
    }
    for(let i=0;i<26;i++){
      const u=Math.sin(i*12.9)*.37, v=back+.45+.13*Math.abs(Math.sin(i*7.3)), y=1.028+(i%5)*.006
      const w=.07,d=.03,turn=Math.sin(i*3.1)*.04
      quad([F.at(u-w,v-d,y),F.at(u+w,v-d+turn,y+.012),F.at(u+w,v+d+turn,y+.018),F.at(u-w,v+d,y)],[0xd97f8c,0x8fae8a,0xcdbfa6,MARIGOLD,0xb24a55][i%5],42)
    }
    // Gilt canopy fringe inside the niche.
    F.box(0,back+.32,1.04,.34,2.02,.07,AGED,32)
    for(let j=-6;j<=6;j++)tri([F.at(j*.078-.038,back+.5,2.03),F.at(j*.078+.038,back+.5,2.03),F.at(j*.078,back+.51,1.91)],j%2?GILT:AGED,32)
  }else{
    F.wall(-.36,.36,back+.02,.4,1.0,AGED,32)
    F.lathe(0,back+.25,[[1,.16],[1.15,.22],[1.35,.09],[1.5,.02]],SILVER,42,6)
    for(const s of [-1,1])F.box(s*.66,CORE+.08,.22,.2,.34,2.22,GILT,32)
  }

  // Toran: a repousse half-disc over the door with a mask at the crown.
  {
    const n=detail?14:6, y=2.63, r=CORE+.2
    const edge=(i,w,h,dr=0)=>F.at(w*Math.cos(i*Math.PI/n),r+dr,y+h*Math.sin(i*Math.PI/n))
    for(let i=0;i<n;i++){
      const a=edge(i,.98,.68),c=edge(i+1,.98,.68),d=edge(i,.7,.47,.03),e=edge(i+1,.7,.47,.03)
      quad([d,a,c,e],i%2?GILT:AGED,32,.5,.6,i*.29,.1)
      tri([F.at(0,r+.005,y+.02),d,e],DULL,32)
      if(detail){
        bar(edge(i,.99,.69,.035),edge(i+1,.99,.69,.035),.065,BRIGHT,32)
        bar(d,e,.04,STUD,32)
        const tip=edge(i+.5,1.11,.8,.02)
        tri([a,c,tip],i%2?AGED:GILT,32)
      }
    }
    F.bar(-1.02,r+.04,y,1.02,r+.04,y,.075,GILT,32)
    if(detail){
      const figure=(u,y,s)=>{
        F.lathe(u,r+.06,[[y,.11*s],[y+.05*s,.095*s],[y+.07*s,.045*s],[y+.17*s,.066*s],[y+.2*s,.02*s]],BRIGHT,32,6)
        F.bead(u,r+.07,y+.245*s,.04*s,BRIGHT,32,.048*s)
        for(let i=0;i<=4;i++){
          const a=i*Math.PI/4
          F.bead(u+.13*s*Math.cos(a),r+.05,y+.14*s+.15*s*Math.sin(a),.022*s,STUD,32)
        }
      }
      figure(0,y+.08,1.25);figure(-.47,y+.08,.82);figure(.47,y+.08,.82)
      // Mask of Chepu, with serpents running down from the jaws.
      F.bead(0,r+.1,3.34,.14,GILT,32,.11)
      for(const s of [-1,1]){
        F.bead(s*.055,r+.21,3.37,.028,BRIGHT,32)
        const snake=[[.1,3.3],[.3,3.27],[.42,3.14],[.62,3.11],[.72,2.96],[.9,2.85],[.93,2.7]]
        for(let i=1;i<snake.length;i++)
          F.bar(s*snake[i-1][0],r+.09,snake[i-1][1],s*snake[i][0],r+.09,snake[i][1],.04,AGED,32)
      }
    }
  }

  // ---- corner posts, gilt wing brackets and the red iron cage ----
  for(const s of [-1,1])for(const t of [-1,1]){
    post(s*POST,t*POST,.34,2.86,.062,0x3a1c16,40,6)
    if(detail){
      lathe(s*POST,t*POST,[[.34,.11],[.52,.1],[.6,.065]],AGED,32,6)
      lathe(s*POST,t*POST,[[2.75,.066],[2.86,.11],[2.95,.08],[3.07,.14],[3.14,.14]],GILT,32,6)
    }else box(s*POST,t*POST,.22,.22,2.8,.34,AGED,32)
  }
  // The flaring gilt wings below each corner of the lower roof.
  const wing=[[0,2.98],[.22,2.95],[.47,2.93],[.72,3.02],[.83,3.08]]
  const under=[[0,2.05],[.22,2.38],[.47,2.42],[.72,2.74],[.83,3.08]]
  for(const F of [faces[0],faces[1],faces[3]])for(const s of [-1,1]){
    for(let i=1;i<wing.length;i++){
      const [a,y]=under[i-1],[c,t]=under[i],[,Y]=wing[i-1],[,T]=wing[i]
      quad([F.at(s*(POST+a),POST,y),F.at(s*(POST+c),POST,t),F.at(s*(POST+c),POST,T),F.at(s*(POST+a),POST,Y)],GILT,32,.4,1,i*.4,0)
      if(detail){
        F.line(s*(POST+a),y+.04,s*(POST+c),t+.04,POST+.025,.045,BRIGHT,32)
        F.stud(s*(POST+a+.05),POST+.03,(y+Y)/2,.045,STUD)
      }
    }
  }
  if(detail)for(const [i,F] of faces.entries()){
    if(i===2)continue
    // Upper band of red grille hung between the posts.
    redFrame(F,-POST,-.98,POST,2.55,3.08);redFrame(F,.98,POST,POST,2.55,3.08)
    lattice(F,-POST+.05,-1.03,POST,2.57,3.06,.17);lattice(F,1.03,POST-.05,POST,2.57,3.06,.17)
    redFrame(F,-.98,.98,POST,3.0,3.14)
    // Bells on short chains.
    for(const u of i?[-1.1,-.37,.37,1.1]:[-1.34,1.34]){
      F.line(u,2.55,u,3.1,POST+.12,.016,0x2a241e)
      F.lathe(u,POST+.12,[[2.29,.13],[2.33,.1],[2.49,.07],[2.56,.012]],n=>n%2?0x8b6a3a:0xb59250,42,6)
      F.stud(u,POST+.12,2.25,.028,DARK,40,.05)
    }
  }

  // ---- forecourt: railing, lions, stelae, lamps ----
  const RAIL=2.22
  for(const s of [-1,1]){
    for(const u of [.72,1.58]){
      post(s*u,RAIL,.16,.98,.038,RED,40,6)
      if(detail){bead(s*u,RAIL,1.2,.06,STUD,32,.075);post(s*u,RAIL,1.02,.06,.058,GILT,32,6)}
    }
    F.bar(s*.72,RAIL,1.04,s*1.58,RAIL,1.04,.045,GILT,32)
    F.bar(s*1.58,RAIL,1.04,s*1.58,CORE,1.04,.045,GILT,32)
    F.bar(s*1.58,RAIL,.62,s*1.58,CORE,.62,.035,RED)
    post(s*1.58,CORE+.12,.34,.74,.03,RED,40,5)
    if(detail){
      lattice(F,s>0?.74:-1.56,s>0?1.56:-.74,RAIL,.4,.98,.2)
      // Red cloth tied to the gate posts.
      for(const [du,dy] of [[-.035,0],[.04,-.13]])
        quad([[s*.72+du-.025,RAIL+.07,.5+dy],[s*.72+du+.04,RAIL+.08,.55+dy],[s*.72+du*.4+.025,RAIL+.055,1.13],[s*.72+du*.4-.025,RAIL+.055,1.13]],s>0?0xd8323a:0xe0526a,42)
      // Kneeling gilt attendants holding lamps on the outer posts.
      const u=s*1.58
      lathe(u,RAIL,[[1.2,.04],[1.24,.095],[1.3,.075],[1.33,.045],[1.45,.07],[1.49,.025]],GILT,32,7)
      bead(u,RAIL+.01,1.545,.045,BRIGHT,32,.055)
      for(const a of [-1,1])bar([u+a*.07,RAIL,1.42],[u+a*.02,RAIL+.15,1.36],.028,GILT,32)
      lamp(F,u,RAIL+.16,1.33,.75)
    }
  }
  // Gate: an arched brass bar over low red grille.
  F.bar(-.7,RAIL,.34,.7,RAIL,.34,.04,RED);F.bar(-.7,RAIL,.72,.7,RAIL,.72,.04,RED)
  const arch=i=>[(i/8)*1.4-.7,.82+.15*Math.sin(i*Math.PI/8)]
  for(let i=0;i<8;i++){
    const [a,y]=arch(i),[c,t]=arch(i+1)
    F.bar(a,RAIL,y,c,RAIL,t,.045,BRIGHT,32)
  }
  if(detail){
    lattice(F,-.68,.68,RAIL,.36,.7,.21)
    for(let i=1;i<8;i++){const [u,y]=arch(i);post(u,RAIL,.72,y-.74,.012,RED,40,4)}
    // Name board in red letters above the gate.
    F.wall(-.55,.55,RAIL+.012,.73,.87,0x9c1f1a,42)
    F.line(-.47,.838,.47,.838,RAIL+.03,.012,0xd9cbbb)
    for(let i=0;i<13;i++)F.wall((i-6.5)*.072+.012,(i-6.5)*.072+.028+.02*(i%3),RAIL+.028,.766+.012*(i%2),.838,0xd9cbbb)
  }

  // Seated gilt lions, facing out.
  for(const s of [-1,1]){
    const u=s*1.12, v=2.43
    box(u,v,.54,.6,0,.3,0xcfc8bd,33,33)
    box(u,v,.6,.66,.3,.07,0xe2dbd0,33,33)
    if(!detail){box(u,v,.34,.36,.37,.66,AGED,32);continue}
    const q=(a,b,y)=>[u+a,v+b,y+.37]
    const ringAt=(b,y,rx,ry)=>Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4
      return q(rx*Math.cos(a),b+ry*Math.sin(a),y)
    })
    // Haunches up through the chest to the shoulders.
    const body=[ringAt(-.08,0,.2,.2),ringAt(-.08,.18,.19,.18),ringAt(.0,.34,.15,.14),ringAt(.07,.5,.17,.13),ringAt(.08,.62,.09,.09)]
    for(let j=1;j<body.length;j++)for(let i=0;i<8;i++)
      quad([body[j-1][i],body[j-1][(i+1)%8],body[j][(i+1)%8],body[j][i]],j%2?GILT:AGED,32,.5,.6,i*.3,j*.2)
    for(const a of [-1,1]){
      bar(q(a*.12,.14,.45),q(a*.13,.22,.07),.09,GILT,32)
      box(u+a*.13,v+.25,.12,.16,.37,.08,BRIGHT,32)
      box(u+a*.19,v+.04,.11,.3,.37,.1,AGED,32)
      bead(u+a*.13,v+.11,1.2,.045,GILT,32,.08)
      bead(u+a*.065,v+.262,1.105,.022,0xd8c9a0)
      bead(u+a*.065,v+.29,1.105,.013,DARK)
    }
    lathe(u,v+.09,[[.9,.11],[.98,.175],[1.1,.16],[1.19,.09],[1.22,.02]],n=>n%2?AGED:DULL,32,9)
    bead(u,v+.2,1.06,.115,GILT,32,.095)
    box(u,v+.28,.14,.08,.985,.028,DEEPRED)
    box(u,v+.29,.12,.075,.945,.035,AGED,32)
    bead(u,v+.31,1.045,.035,BRIGHT,32,.028)
    for(let i=0;i<9;i++){
      const a=i*Math.PI/8
      bead(u+.16*Math.cos(a),v+.19,1.04+.15*Math.sin(a),.035,STUD,32,.045)
    }
    bar(q(0,-.26,.06),q(0,-.29,.42),.06,AGED,32)
    bead(u,v-.29,.84,.06,GILT,32,.11)
  }
  // Inscribed stone stelae at the front corners.
  for(const s of [-1,1]){
    const u=s*2.12, v=2.16
    box(u,v,.56,.34,0,.12,0x97938d,33,33)
    box(u,v,.48,.16,.12,.74,0x817f7c,33,33)
    for(const [a,y,c,t] of [[-.24,.86,-.13,1.0],[-.13,1.0,0,1.08],[0,1.08,.13,1.0],[.13,1.0,.24,.86]]){
      for(const d of [-.08,.08])quad([[u+a,v+d,.86],[u+c,v+d,.86],[u+c,v+d,t],[u+a,v+d,y]],0x76746f,33,.3,.3)
      bar([u+a,v,y+.012],[u+c,v,t+.012],.17,0x9a9791,33)
    }
    if(!detail)continue
    for(let j=0;j<7;j++)F.line(u-.18,.24+j*.075,u+.18-(j%3)*.04,.24+j*.075,v+.085,.012,0xa29e97)
    bead(u,v+.09,.91,.06,0xb6b2a9,33,.07)
    // Low stone offering posts.
    lathe(s*1.72,2.38,[[0,.14],[.1,.14],[.13,.09],[.3,.1],[.38,.03]],0x9b9791,33,7)
  }
  if(detail){
    // Iron racks of butter lamps on both flanks.
    for(const F of [faces[1],faces[3]]){
      for(const [j,y] of [.62,.84,1.06].entries()){
        const r=2.22-j*.14
        F.box(0,r,1.5,.13,y,.035,0x3b332c)
        for(let i=0;i<7;i++)lamp(F,(i-3)*.21+(j%2)*.05,r,y+.035,.95)
      }
      for(const u of [-.73,.73]){
        F.box(u,2.22,.05,.05,.16,.5,0x2c2622)
        F.bar(u,2.24,.66,u,1.9,1.09,.045,0x2c2622)
      }
    }
    // Marigold garlands swagged over the door and across the front posts.
    const swag=(l,h,r,y,drop,n,size)=>{
      for(let i=0;i<=n;i++){
        const t=i/n
        F.bead(l+(h-l)*t,r,y-drop*4*t*(1-t),size,i%7===3?RED:i%2?MARIGOLD:YELLOW,42)
      }
    }
    swag(-.66,0,CORE+.3,2.52,.2,10,.048);swag(0,.66,CORE+.3,2.52,.2,10,.048)
    swag(-POST,-.6,POST+.08,2.55,.24,14,.052);swag(.6,POST,POST+.08,2.55,.24,14,.052)
    for(const u of [-.68,.68])for(let i=0;i<9;i++)F.bead(u,CORE+.33,2.46-i*.075,.042,i%2?MARIGOLD:YELLOW,42)
    for(const u of [-1.58,1.58])for(let i=0;i<7;i++)bead(u,RAIL+.07,1.05-i*.07,.044,i%2?MARIGOLD:YELLOW,42)
    // Yellow name board on the right post.
    F.box(2.02,POST+.1,.62,.04,2.32,.3,0xf2c544,42)
    for(let j=0;j<3;j++)for(let i=0;i<8-j*2;i++)
      F.wall(1.76+j*.065+i*.065,1.81+j*.065+i*.065,POST+.13,2.53-j*.075,2.57-j*.075,0x7a1c18)
    // Pigeons resting on the lower roof.
    for(const [i,[n,s,t]] of [[0,-.62,.3],[0,-.45,.62],[0,.38,.2],[0,.55,.5],[0,.72,.14],[1,-.2,.4],[1,.5,.25],[1,.28,.66],[2,0,.35],[3,-.4,.22],[3,.33,.55]].entries()){
      const [E,N,h,ridge]=roofs[0], r=E+(N-E)*t
      const p=faces[n].at(s*r,r,h+(ridge-h)*t*(.62+.38*t)+.12)
      bird(...p,Math.cos(i*2.4),Math.sin(i*2.4),i%3?0x434853:0x6a707c,42,.82)
    }
  }

  // ---- gajur: gilt finial inside its pointed openwork frame ----
  lathe(0,0,[[7.86,.36],[7.98,.34],[8.02,.24],[8.1,.3],[8.3,.27],[8.46,.13],[8.54,.19],[8.6,.1],[8.82,.085],[8.9,.15],[8.96,.07],[9.12,.13],[9.18,.1],[9.3,.055],[9.38,.085],[9.52,.012]],
    n=>n%3?GILT:AGED,32,detail?10:5)
  for(const F of faces){
    F.bar(.5,.5,7.82,.07,.07,9.02,.055,GILT,32)
    if(!detail)continue
    // Leaf plaque on each side of the finial.
    const leaf=[[-.26,8.08],[-.34,8.35],[-.14,8.55],[0,8.82],[.14,8.55],[.34,8.35],[.26,8.08]]
    for(let i=1;i<leaf.length;i++){
      tri([F.at(0,.4,8.28),F.at(leaf[i-1][0],.37,leaf[i-1][1]),F.at(leaf[i][0],.37,leaf[i][1])],i%2?GILT:AGED,32)
      F.bead(leaf[i][0],.39,leaf[i][1],.04,STUD,32,.055)
    }
    F.bead(0,.42,8.3,.09,BRIGHT,32)
  }

  // ---- pataka: the two long gilt ribbons from the pinnacle down the front ----
  {
    const path=[[.14,9.02],[.52,8.2],[1.47,7.13],[2.24,5.47],[3.12,3.34],[3.15,2.78]]
    for(const [u,w,studs] of [[-.17,.11,false],[.07,.18,true]]){
      for(let i=1;i<path.length;i++){
        const [v,y]=path[i-1],[V,Y]=path[i]
        // The ribbons fan apart a little on the way down.
        const spread=q=>u*(.4+.6*Math.min(1,q/3))
        const a=spread(v),c=spread(V)
        quad([[a-w/2,v,y],[a+w/2,v,y],[c+w/2,V,Y],[c-w/2,V,Y]],studs?AGED:BRIGHT,32,.25,Math.hypot(V-v,Y-y)/.35,.38,0)
        if(!detail)continue
        for(const s of [-1,1])bar([a+s*w/2,v+.012,y],[c+s*w/2,V+.012,Y],.022,STUD,32)
        if(studs){
          const n=Math.round(Math.hypot(V-v,Y-y)/.19)
          for(let j=0;j<n;j++){
            const t=(j+.5)/n
            bead(a+(c-a)*t,v+(V-v)*t+.018,y+(Y-y)*t,.028,j%2?TARNISH:BRIGHT,j%2?42:32,.042)
          }
        }
      }
    }
    // Leaf-shaped weight plate where the ribbons end.
    const v=3.16
    for(const [a,b] of [[[-.24,2.9],[0,3.0]],[[0,3.0],[.24,2.9]],[[.24,2.9],[.18,2.68]],[[.18,2.68],[0,2.5]],[[0,2.5],[-.18,2.68]],[[-.18,2.68],[-.24,2.9]]])
      tri([[0,v+.03,2.76],[a[0],v,a[1]],[b[0],v,b[1]]],GILT,32)
    bead(0,v+.04,2.76,.07,STUD,32,.09)
    if(detail)lathe(0,v,[[2.33,.015],[2.4,.06],[2.47,.035],[2.52,.01]],AGED,32,6)
  }
  return true
}
