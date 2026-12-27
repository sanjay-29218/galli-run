// Hanuman Dhoka, way 247501389. References and sight lines in research/landmarks/gaddi-baithak.
export function gaddiBaithak(batch,b,detail){
  const ring=b[0]
  if(b[5]!==28572 || ring.length!==44)return false
  const corners=Array.from({length:22},(_,i)=>[ring[i*2]/10,ring[i*2+1]/10])
  const [cx,cz]=corners.reduce(([x,z],[u,v])=>[x+u/22,z+v/22],[0,0])
  if(Math.hypot(cx+221.2,cz-216.8)>1)return false

  const white=0xfffef9, lime=0xf6f4ee, shade=0xd1cfc9, stone=0xb5ae9f
  const glass=0x17232b, paint=0x506169, rail=0x34454c, iron=0x302e2a
  const sides=[-1,1], floor=4.1, ceiling=12.56, roof=14.15
  const distance=([x,z],[X,Z])=>Math.hypot(x-X,z-Z)
  const wall=(p,q,y,h,col=white,id=42)=>batch.wall(p,q,y,y+h,col,id,distance(p,q)/3,h/3)
  const edge=(i,y,h,col,id)=>wall(corners[i],corners[(i+1)%22],y,h,col,id)

  // Each elevation runs left to right as viewed from outside, depth positive
  // towards the observer. Use the surveyed corners for the two different axes.
  function elevation(start,end,offset=0){
    const [ox,oz]=corners[start],[ex,ez]=corners[end]
    const a=Math.atan2(ez-oz,ex-ox),c=Math.cos(a),s=Math.sin(a)
    const p=(x,d)=>[ox+c*(x+offset)-s*d,oz+s*(x+offset)+c*d]
    const box=(x,d,w,t,y,h,col=white,id=40)=>batch.box(...p(x,d),w,t,y,h,col,a,id)
    const face=(x,d,w,y,h,col,id=40,u=1,v=1)=>batch.wall(p(x-w/2,d),p(x+w/2,d),y,y+h,col,id,u,v)
    const quad=(pts,col,id=40,u=1,v=1)=>batch.quad(pts.map(([x,d,y])=>[p(x,d),y]),col,id,u,v)
    const triangle=(pts,col)=>{for(const [x,d,y] of pts)batch.vert(p(x,d),y,col,40,0,0)}
    const line=(x,d,y,X,Y,w,col)=>batch.beam(p(x,d),p(X,d),y,Y,w,col)
    const drum=(x,d,y,r,h,t,col=white,n=8)=>batch.drum(...p(x,d),y,r,h,col,40,t,n)
    // Extruded lintels, sills and bands. Expose the underside over the gallery.
    function slab(x,d,w,t,y,h,col=white,id=40){
      box(x,d,w,t,y,h,col,id)
      if(detail)batch.flat([p(x-w/2,d-t/2),p(x+w/2,d-t/2),p(x+w/2,d+t/2),p(x-w/2,d+t/2)],y,shade)
    }

    function pediment(x,d,y,w,rise){
      triangle([[x-w/2,d,y],[x+w/2,d,y],[x,d,y+rise]],lime)
      const t=w>4 ? .24:.105
      slab(x,d,w+.18,.36,y-.13,.14)
      for(const k of sides){
        line(x,d+.085,y+rise+t*.6,x+k*w/2,y+t*.6,t,white)
        if(detail)line(x,d+.054,y+rise*.74,x+k*w*.38,y+.035,t*.42,shade)
      }
    }

    // The curved soffit runs the full depth of the opening. A second, open
    // version spans the west loggia in front of the three glazed fanlights.
    function arch(x,d,y,r,t,depth,open=false){
      const n=detail ? 12:6, back=d-depth
      const arc=(i,radius,z)=>[x+radius*Math.cos(i*Math.PI/n),z,y+radius*Math.sin(i*Math.PI/n)]
      for(let i=0;i<n;i++){
        const l=arc(i,r,d),q=arc(i+1,r,d),u=arc(i,r+t,d),v=arc(i+1,r+t,d)
        quad([l,q,v,u],white)
        quad([l,q,arc(i+1,r,back),arc(i,r,back)],shade)
        if(open){
          quad([u,v,[v[0],d,ceiling],[u[0],d,ceiling]],lime,42)
        }else{
          triangle([[x,back,y],arc(i,r,back),arc(i+1,r,back)],glass)
          if(detail){
            quad([u,v,arc(i+1,r+t,back),arc(i,r+t,back)],shade)
            quad([arc(i,r*.53,back+.042),arc(i+1,r*.53,back+.042),
              arc(i+1,r*.62,back+.042),arc(i,r*.62,back+.042)],paint)
            if(i%2===1)quad([arc(i-.12,r*.59,back+.065),arc(i+.12,r*.59,back+.065),
              arc(i+.12,r,back+.065),arc(i-.12,r,back+.065)],rail)
          }
        }
      }
      if(detail){
        quad([[x-.09,d+.03,y+r-.07],[x+.09,d+.03,y+r-.07],
          [x+.17,d+.03,y+r+t+.17],[x-.17,d+.03,y+r+t+.17]],lime)
        for(const k of sides)box(x+k*(r+t/2),d,t+.13,.21,y-.09,.14)
      }
    }

    // Blue-grey joinery recessed behind the jambs. The west doors have
    // separate triangular hoods, panelled leaves and louvred upper lights.
    function window(x,d,y,spring,r,hood=false){
      const h=spring-y,back=d-.36,t=.16
      face(x,back,2*r,y,h,glass)
      arch(x,d,spring,r,t,.36)
      if(detail){
        for(const k of sides){
          box(x+k*(r+t/2),d-.18,t,.36,y,h,lime)
          face(x+k*r*.92,back+.025,r*.14,y,h,paint)
          face(x+k*r*.57,back+.025,.065,y,h,rail)
        }
      }
      face(x,back+.05,.1,y,h,paint)
      face(x,back+.06,2*r,spring-.12,.12,paint)
      if(hood)pediment(x,d+.08,y+3.73,2*r+.58,.52)
      if(!detail)return
      slab(x,d-.09,2*r+.52,.63,y-.09,.13)
      if(hood){
        for(const k of sides){
          face(x+k*r*.47,back+.078,r*.77,y+.1,2.97,rail)
          for(const [dy,height] of [[.31,.77],[1.28,1.58]])face(x+k*r*.47,back+.106,r*.55,y+dy,height,paint)
        }
        for(let j=0;j<10;j++)face(x,back+.09,1.68*r,spring-.235-.106*j,.055,paint)
        for(const dy of [3.08,3.43])box(x,d-.1,r*2+.4,.51,y+dy,.13)
      }else{
        for(let j=1;j<6;j++)face(x,back+.08,r*2,y+j*h/6,.085,j===3 ? paint:rail)
      }
    }

    function column(x,d,r=.46){
      const w=2*r+.29
      box(x,d,w,w,floor,detail ? 1.2:1.31,lime,42)
      if(detail)box(x,d,w+.07,w+.07,5.25,.16)
      const n=detail ? 36:8
      // Slight taper with twelve shallow channels cut into each drum.
      const shaft=(i,radius)=>{
        const radiusAt=radius*(detail && i%3===1 ? .952:1)
        return p(x+radiusAt*Math.cos(i*2*Math.PI/n),d+radiusAt*Math.sin(i*2*Math.PI/n))
      }
      for(let i=0;i<n;i++){
        // Occlusion across the flutes remains legible in the square's shade.
        const side=Math.cos((i+.5)*2*Math.PI/n)
        const value=Math.round(253-28*side*side-12*side-(detail && i%3===1 ? 20:0))
        const tint=(value<<16)|(value<<8)|(value-2)
        batch.wall(shaft(i,r),shaft(i+1,r),5.41,12.04,tint,40,1,1,shaft(i,r*.88),shaft(i+1,r*.88))
      }
      if(!detail){
        box(x,d,w,w,12,.56)
        return
      }
      box(x,d,w,w,12.34,.22)
      // Open rings join the shaft to the square plinth and capital.
      for(let i=0;i<10;i++){
        const at=(j,R)=>p(x+R*Math.cos(j*Math.PI/5),d+R*Math.sin(j*Math.PI/5))
        batch.wall(at(i,r+.09),at(i+1,r+.09),5.39,5.54,white,40,1,1,at(i,r),at(i+1,r))
        batch.wall(at(i,r*.9),at(i+1,r*.9),11.93,12.35,shade,40,1,1,at(i,r+.105),at(i+1,r+.105))
      }
      box(x,d,w+.045,w+.045,floor+.2,.105)
      // Splayed leaves and projecting volutes at the corners of the abacus.
      for(let i=0;i<8;i++){
        const leaf=(j,R,h)=>[x+R*Math.cos(j*Math.PI/4),d+R*Math.sin(j*Math.PI/4),h]
        quad([leaf(i-.36,r*.97,12.03),leaf(i+.36,r*.97,12.03),
          leaf(i+.18,r+.15,12.27),leaf(i-.18,r+.15,12.27)],white)
      }
      for(const k of sides){
        const X=x+k*(w/2-.11)
        const scroll=(j,z)=>[X+.133*Math.cos(j*Math.PI/3),z,12.345+.133*Math.sin(j*Math.PI/3)]
        for(let j=0;j<6;j++)triangle([[X,d+w/2+.12,12.345],scroll(j,d+w/2+.03),scroll(j+1,d+w/2+.03)],j<3 ? white:shade)
        face(X,d+w/2+.139,.084,12.31,.077,stone)
      }
    }

    function cornice(x,d,w,depth){
      slab(x,d-depth/2,w,depth,ceiling,1.12,0xe7e4dc,42)
      slab(x,d-depth/2+.14,w+.64,depth+.36,13.68,.47,white)
      if(!detail)return
      for(const [h,projection,t] of [[12.57,.08,.14],[12.84,.13,.08],[13.38,.12,.12],[13.98,.42,.12]]){
        slab(x,d+projection-.28,w+2*projection,.56,h,t)
      }
      face(x,d+.03,w,13.46,.22,0xb0aba1)
      const n=Math.floor(w/.56)
      for(let j=0;j<n;j++){
        const X=x+w*((j+.5)/n-.5)
        face(X,d+.315,.245,13.49,.2,white)
        for(const k of sides)wall(p(X+.123*k,d),p(X+.123*k,d+.315),13.49,.2,shade,40)
        quad([[X-.123,d,13.49],[X+.123,d,13.49],[X+.123,d+.315,13.49],[X-.123,d+.315,13.49]],shade)
      }
    }
    function balustrade(x,d,y,w,parapet=false){
      const n=Math.round(w/(parapet ? .41:.345))
      box(x,d,w,.39,y,.165,lime)
      slab(x,d,w,.43,y+.88,.16)
      if(!detail){
        face(x,d,w,y+.16,.72,shade,41,w/5)
        return
      }
      // Turned spindle profiles with a narrow neck below the handrail.
      for(let i=0;i<n;i++){
        const u=x+w*((i+.5)/n-.5)
        for(const k of sides){
          // A folded profile catches the light on the shoulder of each spindle.
          const section=(sign,width,h)=>[u+sign*width,d+(sign===0 ? .135:-.09),y+h]
          quad([section(0,.13,.16),section(k,.13,.16),section(k,.062,.63),section(0,.062,.63)],k>0 ? lime:shade)
          quad([section(0,.062,.63),section(k,.062,.63),section(k,.125,.885),section(0,.125,.885)],white)
        }
      }
    }
    return {p,box,face,quad,triangle,line,drum,slab,pediment,arch,window,column,cornice,balustrade}
  }

  const west=elevation(4,3,distance(corners[3],corners[4])/2)
  const south=elevation(3,0),northWing=elevation(7,5),rear=elevation(17,13)
  const east=elevation(20,17),end=elevation(21,20)
  // The lower wing branches off at corners 5 and 12. Split the roof at
  // that junction, preserving the jogs around the courtyard and east end.
  const main=[3,4,5,3,5,12,3,12,13,3,13,0,0,13,14,0,14,15,0,15,16,0,16,17,
    0,17,18,0,18,19,0,19,20,0,20,21]
  const wing=[5,6,8,6,7,8,5,8,11,8,9,10,8,10,11,5,11,12]
  batch.flat(corners,floor,0xd3c9b9,42,b[1])
  batch.flat(corners,ceiling-.025,shade,40,main)
  batch.flat(corners,roof,0xb3aaa1,42,main)
  batch.flat(corners,11.32,0xb3aba0,42,wing)
  for(let i=0;i<22;i++){
    if(i>=5 && i<12)edge(i,0,11.32)
    else if((i>=12 && i<=19) || i===4 || i===21)edge(i,0,roof)
    else edge(i,0,floor,i===3 ? white:0xaca8a1)
  }
  wall(corners[5],corners[12],11.32,roof-11.32)
  // Return around the west portico and the two south pavilions.
  const {box,face,slab,quad,drum}=west
  for(const k of sides){
    // Leave the southwest corner clear of the south pavilion's window.
    const outer=k>0 ? 6.98:8.81
    box(k*(5.14+outer)/2,-2.72,outer-5.14,3.02,floor,ceiling-floor,0xd6d2cb,42)
    box(k*8.19,-.77,1.25,1.28,floor,ceiling-floor,white,42)
    if(detail)for(let j=0;j<13;j++)face(k*8.19,-.1,1.25,5.59+j*.51,.028,stone)
  }
  wall(west.p(-5.2,-3.97),west.p(5.2,-3.97),floor,ceiling-floor,0xb9b6b3)
  // A three-bay arcade midway between the colonnade and the recessed doors.
  for(const i of [-1,0,1]){
    const x=3.3*i
    west.window(x,-3.57,floor+.04,9.73,1.085,true)
    west.arch(x,-2.43,10.29,1.36,.26,.46,true)
  }
  for(const x of [-4.95,-1.65,1.65,4.95]){
    box(x,-2.665,.58,.47,floor,6.19,lime)
    box(x,-2.665,.75,.63,10.19,.16)
    box(x,-2.665,.56,.47,10.45,ceiling-10.45,lime)
    if(detail)box(x,-2.34,.42,.21,floor,6.1,white)
  }
  for(const k of sides){
    for(const x of [1.65,4.95])west.column(k*x,-1.39,.465)
    for(const x of [6.05,7.13])west.column(k*x,-.55,.49)
  }
  west.cornice(0,-.72,17.64,3.6)
  box(0,-1.03,10.46,.47,roof,1.06,lime,42)
  if(detail){
    slab(0,-.75,10.52,.17,14.46,.11)
    slab(0,-.75,10.52,.17,14.98,.1)
    for(const k of sides)for(const x of [1.65,4.95])box(x*k,-.77,.59,.24,roof,1.19)
  }
  slab(0,-1.01,10.62,.67,15.16,.15)
  for(const k of sides){
    const x=6.59*k
    west.cornice(x,.16,2.54,1.16)
    box(x,-.41,2.58,1.13,roof,1.42,lime)
    slab(x,-.41,2.82,1.34,15.52,.16)
    for(const u of [1.65,4.95,6.05,7.13]){
      const d=u>5 ? .32:-.61,y=u>5 ? 14.43:14.15
      box(k*u,d-.19,.57,.55,y,.47)
      if(detail){
        drum(k*u,d,y+.39,.19,.44,.39,white)
        drum(k*u,d,y+.83,.39,.2,.2,lime)
        drum(k*u,d,y+1.03,.105,.24,.02)
      }
    }
  }

  // Crossed masonry panels, runoff from the scuppers and two iron standards.
  slab(0,.02,17.74,.37,.16,.25,shade)
  slab(0,.025,17.71,.36,3.91,.19)
  slab(0,.04,16.33,.34,4.94,.16)
  if(detail){
    // Broad, irregular changes of limewash near the plinth, fading upward.
    const wash=(i,j)=>{
      const point=west.p((i-24)*.32,.024)
      const y=[.38,.83+.25*Math.sin(i*5.2),3.49+.24*Math.cos(i*2.7),3.93][j]
      const c=[0xc0b7a6,0xeeeae1,0xf0efe9,0xc6bfac][j]-(Math.floor(7+7*Math.sin(i*11.9+j))*0x010101)
      batch.vert(point,y,c,42,i/5,j/3)
    }
    for(let i=0;i<48;i++)for(let j=0;j<3;j++){
      wash(i,j);wash(i+1,j);wash(i+1,j+1)
      wash(i+1,j+1);wash(i,j+1);wash(i,j)
    }
  }
  for(let i=-6;i<=6;i++){
    const x=i*1.21
    box(x-.605,.02,i%3 ? .105:.32,.24,floor,.84)
    if(detail){
      for(const k of sides)west.line(x-.59,.04,4.59-.4*k,x+.59,4.59+.4*k,.115,white)
      box(x,.06,.087,.15,4.1,.84)
      box(x,.06,1.2,.15,4.48,.087)
      if(i%2===0){
        face(x,.229,.1,3.95,.095,iron)
        const h=2.36+.86*Math.sin(7.31*i+.42)
        for(let j=0;j<3;j++){
          const streak=(i,k)=>{
            const dx=.043*Math.sin(i*4+j*5+x)+k*(.018+.017*i)*(.6+.4*Math.cos(i*5+j))
            const y=3.91-h*(1-i/7)*(1-j*.27)
            return [x+dx+(j-1)*.093,.05+.022*j,y]
          }
          for(let i=0;i<7;i++)quad([streak(i,-1),streak(i,1),streak(i+1,1),streak(i+1,-1)],
            j===0 ? 0xb8b39a:0xd5d1c0,42)
        }
      }
    }else face(x,.04,1.15,4.1,.84,lime,41)
  }
  for(const k of sides){
    const x=k*8.01
    box(x,.02,1.47,1.19,0,5.24,white,42)
    slab(x,.02,1.67,1.42,5.18,.23)
    if(!detail)continue
    box(x,.02,1.62,1.35,0,1.75,lime,42)
    for(let j=0;j<6;j++)box(x,.02,1.55,1.29,1.81+j*.55,.485,lime)
    drum(x,.04,5.41,.191,.24,.13,iron)
    drum(x,.04,5.65,.105,1.49,.066,rail)
    for(const i of [-1,0,1]){
      const u=x+.53*i, y=i ? 6.85:7.19
      if(i)west.line(x,.04,6.55,u,6.7,.07,iron)
      drum(u,.04,y-.18,.065,.18,.12,iron,6)
      drum(u,.04,y,.107,.19,.19,0xeedbb0)
      drum(u,.04,y+.19,.19,.15,.067,0xfff9dc)
      drum(u,.04,y+.34,.111,.12,.02,iron,6)
    }
  }

  // South front. The long wall is set well behind the projecting paired
  // columns. The last pavilion steps forward again on edge 21–20.
  const start=8.24,span=37.05-start,bay=span/7
  wall(south.p(start,-2.23),south.p(37.05,-2.23),floor,ceiling-floor,0xc1bfb7)
  for(let j=0;j<7;j++){
    const x=start+bay*(j+.5)
    south.window(x,-1.83,4.45,9.29,1.18)
    const left=j===0 ? 0:1.11, right=j===6 ? 0:1.11
    south.balustrade(x+(left-right)/2,-.24,floor,bay-left-right)
    if(j===6)break
    const pair=x+bay/2
    for(const k of sides)south.column(pair+k*.527,-.48,.445)
    south.box(pair,-.39,2.3,1.17,floor,.98,lime)
    if(detail)south.box(pair,-2.12,.59,.52,floor,8.39,lime)
  }
  south.cornice(start+span/2,-.02,span,2.65)
  for(let i=0;i<7;i++){
    const x=start+bay*(i+.5)
    south.balustrade(x,-.29,roof,bay-.35,true)
    south.box(x-bay/2,-.29,.43,.48,roof,1.08,lime)
  }
  south.box(start+span,-.29,.43,.48,roof,1.08,lime)
  for(const [side,w] of [[south,start],[end,8.64]]){
    const x=w/2
    const cut=side===south ? 1.48:0
    side.box(x+cut/2,-2.58,w-cut,3.56,floor,ceiling-floor,0xd6d2cd,42)
    for(const k of sides){
      const width=k<0 ? 2.13-cut*.5:2.13
      const u=x+k*(x-2.13+width/2)
      side.box(u,-.54,width,1.09,floor,ceiling-floor,lime)
      if(detail)for(let i=0;i<15;i++)side.face(u,.033,width,4.61+i*.505,.032,stone)
      side.column(x+k*1.415,-.55,.37)
    }
    side.window(x,-.396,4.31,7.28,.824)
    side.face(x,-.757,1.48,8.98,2.36,glass)
    if(detail){
      for(const k of sides)side.box(x+k*.8,-.565,.13,.45,8.95,2.47,lime)
      side.slab(x,-.55,1.94,.61,11.33,.17)
    }
    side.slab(x,-.55,2.1,.71,8.78,.2)
    if(detail)for(let i=0;i<12;i++)side.face(x,-.71,1.34,9.07+i*.19,.081,paint)
    side.balustrade(x,-.16,floor,1.9)
    side.cornice(x+cut/2,.05,w-cut,3.72)
    side.pediment(x,.17,roof,w+.41,2.21)
    side.box(x,-.72,w,1.1,roof,.62,lime)
  }

  // Rusticated basement. Alternate paired slit lights with the three
  // entrance surrounds. Run the rustication up to each recessed jamb.
  function basement(side,x,w,door){
    const holes=door ? [[x,1.48,.33,2.59]]:[[x-.57,.68,1.09,1.62],[x+.57,.68,1.09,1.62]]
    side.slab(x,.075,w,.51,3.74,.39)
    side.box(x,.11,w,.5,0,.4,shade,42)
    for(const [u,width,y,h] of holes){
      side.face(u,.033,width,y,h,door ? rail:glass)
      if(!detail)continue
      for(const k of sides){
        const X=u+k*(width/2+.062)
        side.box(X,.19,.125,.38,y,h,shade)
        side.face(u+k*width*.21,.06,.045,y,h,door ? paint:iron)
      }
      side.slab(u,.15,width+.23,.46,y-.09,.12,shade)
      side.slab(u,.18,width+.28,.51,y+h,.11)
      if(!door){
        side.face(u,.28,width,y-.32,.24,lime)
        side.face(u,.28,width,y+h+.11,.18,lime)
      }
      if(door){
        side.pediment(u,.37,y+h+.21,2.14,.45)
        for(const k of sides)side.face(u+k*.345,.086,.554,.6,2.06,paint)
      }
    }
    if(!detail){
      side.face(x,.01,w,.4,3.34,lime,42)
      return
    }
    // The opening surrounds close the sides of the dressed stone courses.
    function course(left,right,y){
      side.face((left+right)/2,.298,right-left,y,.337,lime)
      if(left===0)wall(side.p(left,0),side.p(left,.298),y,.337,lime,40)
      if(side===end && right===x+w/2)wall(side.p(right,0),side.p(right,.298),y,.337,lime,40)
      side.quad([[left,0,y+.337],[right,0,y+.337],[right,.298,y+.337],[left,.298,y+.337]],shade)
    }
    for(let j=0;j<9;j++){
      const y=.4+j*.372
      let left=x-w/2
      for(const [u,width,lo,h] of holes){
        if(y+.34<=lo || y>=lo+h)continue
        const right=u-width/2
        course(left,right,y)
        left=u+width/2
      }
      const right=x+w/2
      course(left,right,y)
    }
  }
  basement(south,start/2,start,false)
  for(let j=0;j<7;j++)basement(south,start+bay*(j+.5),bay,j%2===1)
  basement(end,4.32,8.64,false)

  // North annex – a mix of timber latticework and plaster around the gate.
  const n=northWing
  n.slab(9.2,.03,18.41,.54,10.94,.38)
  n.balustrade(9.2,-.14,11.32,18.4,true)
  n.box(9.2,.03,18.4,.31,0,.31,shade)
  for(const x of [4.02,12.28]){
    n.arch(x,.52,3.06,1.58,.23,.435)
    n.face(x,.085,3.16,0,3.06,0xbab9b5,31)
    for(const k of sides)n.box(x+k*1.704,.26,.25,.55,0,3.06,lime)
    if(detail)for(let i=-7;i<=7;i++)n.face(x+.202*i,.139,.041,0,3.06,rail)
  }
  for(const x of [1.22,8.13,16.33]){
    const carved=x!==16.33
    n.box(x,.14,carved ? 2.35:1.72,.39,.79,1.52,rail)
    n.face(x,.37,carved ? 2.28:1.64,.84,1.41,white,carved ? 29:31)
    for(const y of [4.07,6.58]){
      const w=carved ? 2.13:1.64
      n.box(x,.21,w,.48,y,1.63,carved ? iron:rail)
      n.face(x,.477,w-.12,y+.06,1.51,carved ? white:paint,carved ? 29:41)
      n.slab(x,.25,w+.33,.63,y-.12,.15,carved ? iron:lime)
      if(detail)for(const k of sides)n.box(x+k*(w/2-.057),.49,.123,.1,y,1.65,carved ? white:lime,carved ? 27:40)
    }
    if(!carved)n.pediment(x,.475,8.33,2.45,.57)
  }
  n.box(8.13,.37,5.46,.84,7.23,2.27,iron)
  n.face(8.13,.823,5.42,7.26,2.21,white,29,3)
  n.slab(8.13,.39,6.09,1.22,9.47,.23,white,30)
  if(detail)for(let j=0;j<4;j++)n.box(5.46+1.78*j,.84,.17,.19,7.18,2.42,white,27)
  for(const [side,w] of [[rear,37.28],[east,16.74],[elevation(12,10),17.5]]){
    const h=side===rear || side===east ? roof:11.32
    side.slab(w/2,.04,w,.54,h-.31,.31)
    side.box(w/2,.02,w,.38,3.8,.21,lime)
    if(!detail)continue
    const count=Math.floor(w/3.5)
    for(let j=0;j<count;j++){
      const x=(j+.5)*w/count
      for(const y of [1.13,5.03,h-3.25]){
        side.face(x,.042,1.25,y+.05,1.59,rail,41)
        for(const k of sides)wall(side.p(x+k*.625,.042),side.p(x+k*.625,.38),y,1.7,shade,40)
        side.face(x,.07,.075,y,1.7,paint)
        side.face(x,.37,1.37,y-.09,.15,lime)
      }
    }
  }
  // The long red roof is largely hidden by the attic from street level.
  for(const k of sides){
    const ridge=-7.54, eave=ridge+6.34*k
    south.quad([[1.6,eave,roof],[44.89,eave,roof],[44.89,ridge,16.17],[1.6,ridge,16.17]],0xb88e81,39,17,2.65)
    for(const x of [1.6,44.89]){
      south.triangle([[x,eave,roof],[x,ridge,roof],[x,ridge,16.17]],lime)
      if(detail)batch.beam(south.p(x,eave),south.p(x,ridge),roof+.08,16.26,.15,white)
    }
  }
  south.box(23.245,-7.54,43.5,.27,16.08,.18,0x7c4434)
  return true
}
