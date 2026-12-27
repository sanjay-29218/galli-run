// Indra Chowk. See research/landmarks/akash-bhairav for the two exterior views.
export function akashBhairav(batch,b,detail){
  const r=b[0]
  if(b[5]!==46237 || r.length!==8)return false
  const corners=Array.from({length:4},(_,i)=>[r[2*i]/10,r[2*i+1]/10])
  const [cx,cz]=corners.reduce(([x,z],[u,v])=>[x+u/4,z+v/4],[0,0])
  if(Math.hypot(cx-42.1,cz+.4)>1)return false
  // Looking in from the square, corner 3 to 2 runs left to right.
  const [L,R]=[corners[3],corners[2]]
  const a=Math.atan2(R[1]-L[1],R[0]-L[0]), c=Math.cos(a),s=Math.sin(a)
  const p=(x,z)=>[cx+c*x-s*z,cz+s*x+c*z]
  const ivory=0xfff3db, gold=0xca9248, light=0xefbe6b, bronze=0x99602d
  const black=0x211817, wood=0x452d26, white=0xffffff
  const box=(x,z,w,d,y,h,col,id=40)=>batch.box(...p(x,z),w,d,y,h,col,a,id)
  const face=(x,z,w,y,h,col,id=40,n=1,v=1)=>batch.wall(p(x-w/2,z),p(x+w/2,z),y,y+h,col,id,n,v)
  const drum=(x,z,y,r,h,t,col,n=7)=>batch.drum(...p(x,z),y,r,h,col,40,t,n)
  const bar=(x,z,y,X,Z,Y,w,col,id)=>batch.beam(p(x,z),p(X,Z),y,Y,w,col,id)
  const slab=(x,z,w,d,y,col)=>batch.flat([p(x-w/2,z-d/2),p(x+w/2,z-d/2),p(x+w/2,z+d/2),p(x-w/2,z+d/2)],y,col)
  const sides=[-1,1]
  for(let i=0;i<4;i++){
    const q=corners[i],t=corners[(i+1)%4]
    batch.wall(q,t,0,5.48,0xffe7dc,37,i%2?3:8,2.6)
  }
  box(0,0,17,6.02,0,.24,ivory,33)
  box(0,0,17.08,6.07,2.75,.15,wood)
  box(0,0,17.12,6.1,3.05,.08,0xac7255)
  for(let j=-3;j<=3;j++){
    const x=j*2.09
    face(x,3.07,2.03,.23,2.49,ivory,[13,12,10,12,12,16,12][j+3])
    if(detail){
      box(x-1.01,3.13,.14,.24,.2,2.55,0x987867,27)
      box(x,3.24,2,.61,.1,.15,ivory,33)
    }
  }
  for(const k of sides){
    for(let j=-1;j<=1;j++){
      batch.wall(p(k*8.51,j*1.83-.88),p(k*8.51,j*1.83+.88),.24,2.72,ivory,12)
      batch.wall(p(k*8.51,j*1.83-.71),p(k*8.51,j*1.83+.71),3.55,5.02,ivory,29)
    }
    box(6.25*k,3.06,1.84,.22,3.41,1.82,ivory,29)
    face(6.25*k,3.2,1.5,3.7,1.27,black)
    box(6.25*k,3.2,2,.35,3.41,.17,wood)
  }

  if(detail)for(let j=-3;j<=3;j++){
    face(j*2.15,-3.06,1.38,3.54,1.45,ivory,29)
    box(j*2.15,-3.08,1.56,.28,3.43,.12,wood)
  }

  // Raised gallery, brick parapet and the folded brass shop canopy.
  slab(0,3.56,12.25,1.5,2.94,wood)
  box(0,3.56,12.25,1.5,2.94,.41,0xc57959)
  face(0,4.33,12.25,2.95,.4,ivory,37,7,.28)
  box(0,3.6,12.46,1.54,3.33,.09,0xd59b75)
  box(0,4.29,12.42,.1,3.78,.08,wood)
  batch.quad([[p(-6.98,4.67),2.6],[p(6.98,4.67),2.6],[p(6.46,3),3.04],[p(-6.46,3),3.04]],0xc2965c,42,7,1)
  box(0,4.66,14,.1,2.51,.1,bronze)
  if(detail){
    for(let i=-10;i<=10;i++)bar(i*.63,3,3.08,i*.67,4.68,2.65,.048,gold)
    for(let j=-10;j<=10;j++)box(.61*j,4.29,.057,.068,3.41,.38,wood)
    for(const k of sides){
      bar(6.1*k,3,3.86,6.1*k,4.3,3.86,.08,wood)
      bar(6.96*k,4.66,2.65,7.15*k,4.66,2.87,.07,gold)
    }
  }

  // Gilt door surrounds with arched repoussé tympana.
  function arch(x,z,y,w,h){
    box(x,z,w,.19,y,h,white,32)
    face(x,z+.115,w*.74,y+.08,h-.24,0x120f10)
    if(!detail)return
    for(const k of sides)box(x+k*w*.43,z+.15,w*.11,.14,y,h,white,28)
    box(x,z+.12,w+.13,.26,y+h-.08,.12,white,28)
    const edge=i=>[x+w*.53*Math.cos(i*Math.PI/12),y+h+.37*w*Math.sin(i*Math.PI/12)]
    for(let i=0;i<12;i++){
      const [u,v]=edge(i),[U,V]=edge(i+1)
      batch.quad([[p(U,z+.14),y+h-.04],[p(u,z+.14),y+h-.04],[p(u,z+.14),v],[p(U,z+.14),V]],ivory,32,.25,.7)
      bar(u,z+.19,v+.04,U,z+.19,V+.04,.064,light)
    }
    drum(x,z+.15,y+h+.36*w,.092,.2,0,gold)
  }
  arch(7.15,3.24,.24,1.39,2.48)
  arch(0,3.22,3.4,1.64,1.64)
  for(const k of sides){
    arch(k*1.32,3.18,3.41,1.03,1.41)
    arch(k*3.32,3.12,3.53,1.23,1.24)
    face(k*3.32,3.26,.92,3.62,1.02,white,28,3,2)
    if(detail){
      box(k*.83,3.67,.047,.047,3.43,2.53,gold)
      for(const h of [5.06,5.41]){
        const q=p(.84*k,3.67),t=p(1.41*k,3.67)
        batch.quad([[q,h],[t,h+.23],[t,h+.35],[q,h+.31]],gold)
      }
    }
  }
  if(detail){
    drum(0,3.45,3.4,.27,.48,.2,0x51403a)
    drum(0,3.45,3.88,.22,.47,.34,0x722428)
    drum(0,3.45,4.35,.34,.18,.31,0x241925)
    drum(0,3.45,4.53,.36,.21,.19,0xdf9231)
    for(const k of sides){
      bar(.06*k,3.78,4.36,.23*k,3.71,4.43,.044,black)
      drum(.14*k,3.754,4.274,.048,.061,.059,ivory)
      drum(.31*k,3.64,4.02,.067,.16,.042,light)
      box(.14*k,3.8,.043,.028,4.29,.05,black)
      box(.34*k,3.54,.068,.08,4.04,.52,0x203571)
    }
    drum(0,3.75,4.16,.075,.15,.021,0x8b2622)
    drum(0,3.716,4.031,.106,.05,.143,gold)
    for(let i=-5;i<=5;i++){
      const x=i*.066,y=4.5+.145*Math.cos(i*.3)
      drum(x,3.66,y,.054,.087,.044,i%2?0xe96814:light)
      drum(x,3.61,y+.06,.048,.13,.012,0xc6b4a2)
    }
  }

  // The top storey flares out on carved brackets below the hip roof.
  for(const [w,d,y,h,col] of [[17.4,6.47,5.35,.19,wood],[17.65,6.73,5.54,.59,black],[18,7.09,6.13,.16,wood],[18.1,7.22,6.29,1.07,black]]){
    box(0,0,w,d,y,h,col)
    for(const k of sides)batch.wall(p(-w/2,k*(d/2+.024)),p(w/2,k*(d/2+.024)),y,y+h,ivory,29,11,1)
  }
  if(detail){
    for(let i=-5;i<=5;i++){
      const x=i*1.59
      face(x,3.65,1.23,6.51,.67,0x120f12)
      box(x,3.69,1.43,.18,6.43,.085,wood)
      for(const k of sides)bar(x+k*.56,3.03,5.07,x+k*.65,4.09,7.39,.16,0xb29b90,27)
      box(x,3.45,.13,.29,5.47,.69,ivory,27)
    }
  }
  for(const k of sides){
    for(const [x,d,y,h] of [[8.86,6.7,5.54,.59],[9.09,7.2,6.29,1.04]]){
      batch.wall(p(k*x,-d/2),p(k*x,d/2),y,y+h,ivory,29,5,1)
    }
    if(detail)for(let j=-2;j<=2;j++){
      bar(k*8.46,j*1.21,5.03,k*9.5,j*1.46,7.33,.16,ivory,27)
      if(j<2)batch.wall(p(k*9.12,j*1.46+.14),p(k*9.12,(j+1)*1.46-.14),6.48,7.16,black)
    }
    batch.wall(p(k*9.66,-4.15),p(k*9.66,4.15),7.25,7.47,white,28,8)
  }
  box(0,0,19.25,8.3,7.25,.22,wood)
  slab(0,0,19.25,8.3,7.25,black)
  for(const k of sides)face(0,k*4.18,19.25,7.23,.23,white,28,19)
  // Slight concavity and lifted corners, with two raised hip seams.
  for(const k of sides){
    const slope=(i,j,side=k)=>{
      const t=[0,.35,1][j], lift=Math.abs(i)===10 ? .19*(1-t) : 0
      return [p(i*(.97-.37*t),side*4.24*(1-t)),7.47+.61*t*t+2.61*t+lift]
    }
    for(let j=0;j<2;j++){
      for(let i=-10;i<10;i++){
        const strip=[slope(i,j),slope(i+1,j),slope(i+1,j+1),slope(i,j+1)]
        batch.quad(strip,0x8a8985,39,.4,j?1.2:.68,i*.4,j?0:1.2)
      }
      const e=10*k
      batch.quad([slope(e,j,-k),slope(e,j),slope(e,j+1),slope(e,j+1,-k)],0x8a8985,39,3,1)
      for(const i of [-10,10,0]){
        const [q,y]=slope(i,j),[t,Y]=slope(i,j+1)
        batch.beam(q,t,y+.11,Y+.11,i ? .145:.2,i?0x795341:gold)
      }
    }
  }
  box(0,0,12.21,.3,10.65,.21,0x765445)
  box(0,0,1.15,.66,10.63,.4,white,28)
  slab(0,0,1.15,.66,10.63,bronze)
  for(const i of [-1,0,1])drum(i*.39,0,11.03,.135,i ? .39:.85,.015,light)
  if(detail){
    for(const k of sides){
      bar(k*.32,0,11.04,0,0,11.83,.053,bronze)
      bar(k*9.56,4.24,7.62,k*9.85,4.26,7.89,.096,wood)
      box(k*3.31,3.33,1.56,.36,3.53,.11,white,28)
      for(let i=-4;i<=4;i++)box(k*3.32+i*.1,3.3,.028,.06,3.64,1.04,gold)
      for(let i=0;i<3;i++)drum(k*(.09+i*.078),4.28,6.04+i*.066,.055,.143,.084,light)
    }
    for(let i=-10;i<=10;i++){
      const x=i*.61
      drum(x,4.29,3.54,.048,.09,.075,bronze,5)
    }
    face(7.15,3.38,1.015,.33,2.2,ivory,31)
  }
  box(0,4.29,.185,.08,6.12,1.47,gold)
  drum(0,4.29,5.88,.035,.32,.238,light)
  if(detail){
    for(let i=-47;i<=47;i++){
      const x=i*.2
      face(x,4.12,.197,7.034,.19,i%4?0xa1261e:0x681524)
      if(i%2===0){
        box(x,4.12,.023,.023,6.95,.16,bronze)
        drum(x,4.12,6.88,.063,.09,.028,gold,5)
      }
    }
  }

  // A pair looking into the square and a pair facing along the balcony.
  function guardian(x,dir,outer){
    const f=outer ? .94:.25,g=Math.sqrt(1-f*f)
    const pos=(u,v)=>p(x+dir*(f*u-g*v),3.94+g*u+f*v)
    box(x,3.94,.82,.79,3.38,.45,0xb58062)
    if(detail){
      face(x,4.36,.53,3.43,.35,0xe5bbaa,32)
      box(x,3.94,.87,.84,3.77,.065,0x986449)
    }
    box(x,3.94,.92,.86,3.83,.08,wood)
    const cast=(u,v,y,r,h,t,col=gold,n=7)=>batch.drum(...pos(u,v),3.91+y,r,h,col,40,t,n)
    const limb=(u,v,y,U,V,Y,w,col=gold)=>batch.beam(pos(u,v),pos(U,V),3.91+y,3.91+Y,w,col)
    if(detail){
      // Loft the belly and shoulders on pitched elliptical cross sections.
      const ring=(i,j)=>{
        const [u,h,r]=[[-.45,.57,.04],[-.33,.58,.17],[-.18,.59,.19],[0,.64,.16],[.2,.7,.22],[.34,.75,.09]][i]
        const angle=j*Math.PI/4
        return [pos(u,r*Math.cos(angle)),3.91+h+r*Math.sin(angle)]
      }
      for(let i=0;i<5;i++)for(let j=0;j<8;j++){
        batch.quad([ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j)],gold)
      }
    }else{
      limb(-.35,0,.68,.24,0,.85,.33)
      cast(-.26,0,0,.11,.54,.16)
    }
    cast(.23,0,.63,.22,.49,.16)
    cast(.35,0,1.02,.25,.27,.18,light)
    cast(.55,0,1.04,.14,.13,.1)
    if(!detail)return
    cast(-.29,0,.43,.12,.24,.18)
    cast(.24,0,.76,.24,.29,.25,bronze)
    cast(.23,0,.93,.26,.08,.25,light)
    cast(.54,0,.98,.116,.05,.138,bronze)
    cast(.64,0,1.12,.06,.045,.05,wood)
    for(const k of sides){
      const v=k*.145
      cast(.22,v,1.21,.079,.21,.013)
      cast(.48,v,1.16,.043,.066,.047,black)
      cast(.54,k*.078,1.01,.006,.074,.025,ivory)
      for(let j=0;j<4;j++)cast(.15+j*.045,v*1.35,.79+j*.104,.042,.16,.094,j%2?gold:light)
      limb(-.22,v,.63,-.38,v,.31,.11)
      limb(-.38,v,.32,-.28+k*.12,v,.064,.078)
      cast(-.26+k*.12,v,0,.096,.095,.081)
      cast(-.24,v,.39,.091,.21,.111)
      cast(.185,v,.6,.101,.16,.117)
      if(outer || k===1){
        limb(.18,v,.73,.47,v,.86+k*.054,.117)
        limb(.47,v,.86+k*.054,.57+k*.055,v,.69+k*.054,.088)
        cast(.59+k*.055,v,.57+k*.054,.073,.101,.058,light)
      }else{
        limb(.17,v,.66,.26,v,.074,.106)
        cast(.29,v,0,.089,.09,.071)
      }
    }
    const tail=[[-.38,.58],[-.6,.86],[-.51,1.02],[-.14,1.13],[-.08,1.26],[-.17,1.32]]
    for(let i=1;i<tail.length;i++){
      const [u,y]=tail[i-1],[U,Y]=tail[i]
      limb(u,0,y,U,0,Y,.042,light)
    }
    cast(-.18,0,1.23,.018,.13,.066)
  }
  for(const k of sides){
    guardian(2.35*k,k,false)
    guardian(5.84*k,k,true)
  }
  return true
}
