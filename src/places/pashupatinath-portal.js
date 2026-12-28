// The painted west entrance, looking along the axis of the sanctum.
// The picture planes sit just proud of their lime and timber surrounds.
export function portal(b,P,y){
  const cream=0xfff6d7,ink=0x351d20,blue=0x388bb2,saffron=0xf5ad32,red=0xb73533
  // Project the upper shrine beyond the roof drip, onto the central gable.
  const face=(x,d)=>P(-41-d-projection,1.5+x)
  let projection=0
  const point=(x,h,d)=>[face(x,d),y+h]
  function panel(x,h,w,l,d,c,id=50,u=1,v=1){
    b.wall(face(x-w/2,d),face(x+w/2,d),y+h,y+h+l,c,id,u,v)
  }
  function stroke(x,h,r,t,w,d,c,id=50){
    const len=Math.hypot(t-h,r-x),a=w*(t-h)/len/2,k=w*(x-r)/len/2
    b.quad([point(x-a,h-k,d),point(r-a,t-k,d),point(r+a,t+k,d),point(x+a,h+k,d)],c,id)
  }
  function oval(x,h,w,l,d,c,n=10){
    const pt=j=>point(x+w*Math.cos(j*2*Math.PI/n),h+l*Math.sin(j*2*Math.PI/n),d)
    for(let j=1;j<n-1;j+=2)b.quad([pt(0),pt(j),pt(j+1),pt(j+2)],c,50)
  }
  function figure(x,h,k,robe){
    // Halo, headdress, crossed sash and lotus pedestal inside each niche.
    const dot=(a,z,w,l,d,c)=>oval(x+k*a,h+k*z,w*k,l*k,d,c)
    const line=(a,z,r,t,w,d,c)=>stroke(x+k*a,h+k*z,x+k*r,h+k*t,k*w,d,c)
    dot(0,1.42,.5,.5,.428,saffron)
    dot(0,1.42,.43,.43,.433,0x7ccaca)
    dot(0,1.33,.31,.44,.44,ink)
    dot(0,.19,.68,.18,.443,red)
    dot(0,.23,.55,.11,.449,saffron)
    for(const s of [-1,1]){
      line(.16*s,1.04,.43*s,.71,.16,.453,ink)
      line(.42*s,.71,.57*s,.99,.11,.46,cream)
      line(.11*s,.67,.1*s,.24,.14,.46,0x9ad0dc)
      line(.17*s,.28,.06*s,.28,.1,.465,cream)
    }
    dot(0,.93,.29,.33,.467,robe)
    dot(0,.63,.35,.23,.47,saffron)
    line(-.22,1.17,.23,.59,.086,.475,cream)
    dot(0,1.4,.19,.24,.48,0xc0e4db)
    for(const s of [-1,1]){
      dot(s*.222,1.36,.04,.077,.481,saffron)
      line(0,1.83,s*.16,1.57,.09,.484,saffron)
      line(s*.03,1.06,s*.17,1.16,.052,.491,saffron)
      dot(.34*s,.24,.12,.047,.486,red)
      dot(.57*s,.99,.065,.082,.469,cream)
    }
    dot(0,1.74,.066,.16,.484,saffron)
    dot(0,1.27,.068,.024,.495,red)
    line(-.2,1.57,.2,1.57,.08,.489,saffron)
    for(const s of [-1,1])dot(.085*s,1.42,.048,.026,.495,ink)
    line(0,1.45,0,1.55,.038,.5,red)
  }
  for(const s of [-1,1]){
    const x=s*4.2
    panel(x,2.87,3.13,3.23,.21,cream,51)
    panel(s<0?x+.39:x,0,s<0?2.28:3.13,2.87,.21,cream,51)
    panel(x,2.99,2.26,.13,.33,ink)
    panel(x,3.13,2.09,2.76,.34,cream,51)
    oval(x,4.24,1.01,1.11,.35,ink,20)
    oval(x,4.24,.94,1.05,.36,blue,20)
    panel(x,5.44,1.13,.47,.361,blue)
    oval(x,5.68,.18,.19,.369,saffron)
    figure(x,3.2,1.1,s<0?red:0x314a8d)
    panel(x,.16,1.45,1.9,.353,ink)
    oval(x,2.04,.73,.7,.355,ink,16)
    panel(x,.16,1.16,1.88,.36,cream)
    oval(x,2.03,.58,.52,.365,cream,16)
    panel(s*2.7,6.03,.6,1.14,.365,cream,51)
    panel(s*4.13,6.19,2.24,.6,.37,0xd4b77b,28,4)
    projection=1.03
    panel(s*1.86,7.06,.66,3.94,.41,cream,51)
    for(let j=0;j<6;j++){
      const h=7.3+j*.57,a=s*1.86
      oval(a,h,.105,.115,.42,j%2?blue:red)
      for(const k of [-1,1])stroke(a,h+.12,a+.2*k,h+.29,.09,.44,0x266557)
    }
    projection=0
  }
  // Hollow, pointed, dark carved arch with a thin brass inner moulding.
  for(let j=0;j<24;j++){
    const a=j/12-1,t=a+1/12
    const arch=x=>4.02+1.91*Math.sqrt(1-Math.abs(x)**1.52)
    b.quad([point(2.26*a,arch(a),.31),point(2.26*t,arch(t),.31),point(2.26*t,6.22,.31),point(2.26*a,6.22,.31)],ink,27)
    stroke(2.24*a,arch(a),2.24*t,arch(t),.106,.355,0xe6c481,56)
    stroke(2.24*a,arch(a)+.18,2.24*t,arch(t)+.18,.21,.35,0xb9a58b,28)
  }
  projection=1.03
  panel(0,7.09,3.12,3.88,.364,ink)
  panel(0,7.22,2.9,3.66,.37,blue)
  oval(0,7.81,1.38,.52,.39,0x408768)
  oval(0,7.72,1.24,.34,.4,0x9fcfc3)
  figure(-.12,7.41,1.68,0x294260)
  stroke(.94,7.43,.94,10.26,.071,.508,saffron)
  for(const s of [-1,1])stroke(.94,9.74,.94+s*.3,10.12,.061,.512,saffron)
  for(let j=0;j<10;j++){
    const a=j*Math.PI/5
    oval(1.18*Math.cos(a),8.99+1.48*Math.sin(a),.066,.07,.52,cream,6)
  }
  projection=0
  for(const s of [-1,1])for(let j=0;j<8;j++){
    const arch=t=>point(s*2.64*t,10.81+1.35*(1-t)**1.65,1.48)
    const a=j/8,t=a+.125,p=arch(a),q=arch(t)
    b.quad([p,q,[q[0],y+10.43],[p[0],y+10.43]],j%2?0x4186a2:0x5792a3,50)
    b.quad([p,q,point(s*2.64*t,12.58,-1.48),point(s*2.64*a,12.58,-1.48)],0xd7b473,56)
    b.beam(p[0],q[0],p[1]+.14,q[1]+.14,.15,0xbc5540,50)
    b.beam(p[0],q[0],p[1]+.24,q[1]+.24,.12,cream,56)
  }
}
