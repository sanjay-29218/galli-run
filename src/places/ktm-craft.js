// Measurements in the frame of each facade, with +Z pointing at the viewer.
// The pack receives the city's Batch and carving library after Play.
export const pi=Math.PI,signs=[-1,1],brass=0xd4a354,copper=0xa06c42,iron=0x454347,wood=0x986c54,red=0xb23226
export function frame(x,z,a=0){
  const c=Math.cos(a),s=Math.sin(a)
  return Object.assign((u,v)=>[x+u*c-v*s,z+u*s+v*c],{a})
}
export function craft(b,f){
  const box=(x,z,w,d,y,h,c,id=30,k=1)=>b.box(...f(x,z),w,d,y,h,c,f.a,id,id,k)
  const panel=(x,z,w,y,h,c,id=50,n=1,m=1)=>b.wall(f(x-w/2,z),f(x+w/2,z),y,y+h,c,id,n,m)
  const line=(x,z,y,u,v,h,r,c,id=56)=>b.beam(f(x,z),f(u,v),y,h,r,c,id)
  const ball=(x,z,y,w,h,d,c,id=50,n=6)=>b.blob(...f(x,z),y,w,h,d,c,id,n,f.a)
  const pot=(x,z,y,r,h,c,id=56,n=12)=>b.drum(...f(x,z),y,r,h,c,id,r*1.22,n)
  // Stone lips are separate slabs. A patched face can be lighter than the
  // adjacent blocks, while damp stains taper off into the mortar below.
  function wear(x,z,w,y,h,n=8){
    // Broken horizontal seams and small, sparse patches at joints. Keep
    // runoff close to the substrate in both brightness and scale.
    for(let i=0;i<n;i++){
      const a=.5+.5*Math.sin(21*i+y*42+x),u=x+w*((i+.28+.4*a)/n-.5)
      const r=w/n*(.17+.36*a),t=y+h*(.07+.14*a)
      if(a<.27)continue
      b.quad([[f(u-r,z),y],[f(u+r,z),y],[f(u+r*.71,z),t],[f(u-r*.85,z),t-h*.075]],i%3?0xb0a392:0xb7aa8d,53,r,h)
      if(a>.71)panel(u+.16*r,z+.009,.019+.017*a,t-.012,h*.157,0xc7b49b,51)
    }
  }
  function stones(x,z,w,y,n){
    for(let j=0;j<n;j++){
      const t=j/n,l=x-w/2+w*t,k=w/n,g=.059+.009*Math.cos(j+y)
      const c=j%4===0?0xbbac9a:0xe0d3bf
      panel(l+k/2,z+.043,k-.016,y-g,g+.006,c,54)
      b.quad([[f(l,z-.041),y+.006],[f(l+k-.016,z-.041),y+.006],[f(l+k-.016,z+.043),y+.006],[f(l,z+.043),y+.006]],c,54)
    }
  }
  // Fabric ribbons with a second border and alternating forward folds.
  function fringe(x,z,w,y,drop,lift=.2,n=Math.round(w*5)){
    const pt=(i,h)=>[f(x+w*(i/n-.5),z+.044*(i%2)),y+lift*(2*i/n-1)**6-h]
    for(let i=0;i<n;i++){
      const h=drop*(.92+.08*Math.sin(i*.69))
      b.quad([pt(i,h),pt(i+1,h),pt(i+1,0),pt(i,0)],i%2?red:0x852929,50)
      b.quad([pt(i,h+.028),pt(i+1,h+.028),pt(i+1,h-.014),pt(i,h-.014)],brass,28)
      if(i%2)b.quad([pt(i,h),pt(i+.5,h+.11),pt(i+1,h),pt(i+.5,h-.01)],i%4===1?0xf7ce7d:0xc8873e,56)
    }
  }
  function swag(x,z,w,y,h,n=23){
    const pt=(t,dy)=>[f(x+w*(t-.5),z+.055*Math.sin(t*pi)),y-h*4*t*(1-t)+dy]
    for(let i=0;i<n;i++){
      const t=i/n,u=(i+1)/n,r=.045+.014*Math.sin(51*i)
      b.quad([pt(t,-r),pt(u,-r),pt(u,r),pt(t,r)],i%7?i%2?0xffb537:0xed8422:red,50)
    }
    for(const s of signs){
      box(x+s*w/2,z,.088,.106,y-.32,.34,red,50)
      for(let i=0;i<3;i++)pot(x+s*w/2,z,y-.35-i*.09,.06,.096,i%2?0xc54025:0xf29b24,50,6)
    }
  }
  function bell(x,z,y,l){
    const q=f(x,z),t=y-l
    box(x,z,.025,.025,t+.22,l-.2,iron,56)
    b.lathe(...q,[[.157,t],[.16,t+.043],[.12,t+.065],[.092,t+.22],[.035,t+.261],[0,t+.265]],brass,56,16)
    pot(x,z,t-.061,.033,.087,copper,56,8)
  }
  function lamps(x,z,y,n){
    for(let j=0;j<n;j++){
      const u=x+.265*(j-(n-1)/2)
      pot(u,z,y,.079,.065,j%3?copper:brass,56,8)
      pot(u,z,y+.066,.084,.009,0x482f1e,56,8)
      b.drum(...f(u,z),y+.075,.029,.117+.018*Math.sin(j),0xffc650,89,0,6)
    }
  }
  function arch(x,z,y,w,h,c=brass){
    const at=(i,d)=>[f(x+(w+d)*Math.cos(i*pi/24),z),y+(h+d)*Math.sin(i*pi/24)]
    for(let i=0;i<24;i++){
      b.quad([at(i,0),at(i+1,0),at(i+1,.157),at(i,.157)],i%2?c:copper,32)
      b.quad([at(i,.15),at(i+1,.15),at(i+1,.2),at(i,.2)],red,50)
      if(i%2)b.quad([at(i-.46,.18),at(i,.31),at(i+.46,.18),at(i,.16)],brass,56)
    }
  }
  function chest(x,z,y){
    box(x,z,.49,.43,y,.68,0x863732,50)
    box(x,z,.54,.47,y+.66,.1,copper,56)
    box(x,z,.3,.052,y+.757,.014,iron,56)
    panel(x,z+.225,.35,y+.18,.23,brass,28)
    box(x,z+.236,.067,.046,y+.52,.18,brass,56)
    ball(x,z+.271,y+.54,.044,.053,.019,iron)
  }
  function plaque(x,z,y,w=1.28){
    for(const s of signs)box(x+s*w*.37,z,.061,.061,y,1.55,iron,56)
    box(x,z,w,.069,y+.69,.83,0x593d30,30)
    panel(x,z+.042,w-.087,y+.741,.68,0x813526)
    panel(x,z+.057,w*.89,y+1.27,.092,brass,28,4)
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const l=w*(.17+.093*Math.abs(Math.sin(i*70+j)))
      panel(x+w*(j*.283-.412)+l/2,z+.06,l,y+.823+i*.052,.015,0xe4d2ae)
    }
  }
  function grille(x,z,y,w,h){
    for(const s of signs)for(let i=-5;i<=5;i++){
      const X=i*w/6,L=Math.max(-h/2,-w/2-X),H=Math.min(h/2,w/2-X)
      if(H>L)line(x+X+L,z,y+h/2+s*L,x+X+H,z,y+h/2+s*H,.033,wood,30)
    }
  }
  function perch(x,z,y,i){
    const shade=[0x686675,0x585564,0x95918b,0x444654][i%4]
    ball(x,z,y+.11,.084,.095,.163,shade)
    ball(x,z+.085,y+.192,.061,.098,.054,0x404748)
    ball(x,z+.098,y+.27,.053,.056,.054,shade)
    line(x,z+.095,y+.275,x,z+.198,y+.254,.024,0x393632)
    line(x,z-.057,y+.145,x,z-.255,y+.11,.069,0x353544)
    for(const s of signs)box(x+s*.03,z,.015,.026,y,.066,0x924639,50)
  }
  return {box,panel,line,ball,pot,wear,stones,fringe,swag,bell,lamps,arch,chest,plaque,grille,perch}
}
