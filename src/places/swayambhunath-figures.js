// Monumental gilded figures in Amideva Buddha Park. Local coordinates in
// metres on the central lotus, +Z towards the road. The side figures are
// smaller and share the seated posture, with different gestures and dress.
const tau=2*Math.PI,brass=0xb27737,gold=0xedb950,edge=0xffdc80,robe=0xe3aa43
const ink=0x271f24,lapis=0x1e2943,ruby=0x952931,jade=0x168582
const sides=[-1,1]
function unit(x,y,z){
  const k=1/(Math.hypot(x,y,z)||1)
  return [x*k,y*k,z*k]
}
const cross=([x,y,z],[u,v,w])=>unit(y*w-z*v,z*u-x*w,x*v-y*u)

export function* figure(b,which,at,angle,base){
  const amit=which===1,guru=which===2,k=amit?1:.84
  const C=Math.cos(angle),S=Math.sin(angle),point=(x,z)=>at(x*k,z*k)
  // A slight inclination towards the court keeps the gaze lowered.
  let nod=0
  function place(x,y,z){
    return [point(x,z+(y-6.6)*nod),base+(y-z*nod)*k]
  }
  function normal(x,y,z){
    const d=z+y*nod
    return [C*x-S*d,y-z*nod,S*x+C*d]
  }
  function bead(x,y,z,w,h,d,c=gold,n=8,id=56){
    const [q,t]=place(x,y,z)
    b.blob(...q,t,w*k,h*k,d*k,c,id,n,angle)
  }
  function lathe(x,z,rows,c=gold,id=56){
    if(nod)sweep(rows.map(([h,r])=>[x,h,z,r||.001]),c,24,[0,0,1],id)
    else b.lathe(...point(x,z),rows.map(([h,r])=>[r*k,base+h*k]),c,id,24)
  }
  function strip(ring,next,n){
    for(let j=0;j<n;j++){
      b.vert(...ring[j]);b.vert(...ring[j+1]);b.vert(...next[j+1])
      b.vert(...next[j+1]);b.vert(...next[j]);b.vert(...ring[j])
    }
  }
  // Sweep a changing oval along a centre line. A fixed axis gives all
  // cross-sections the same roll, including through bent elbows and knees.
  function sweep(path,c=gold,n=12,axis=[0,0,1],id=56){
    let prev
    for(let i=0;i<path.length;i++){
      const [x,y,z,w,d=w]=path[i],p=path[i-1]||path[i],q=path[i+1]||path[i]
      const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2]
      const t=unit(dx,dy,dz),u=cross(t,axis),v=cross(u,t)
      const slope=(p[3]-q[3])/(Math.hypot(dx,dy,dz)||1)
      const row=[]
      for(let j=0;j<=n;j++){
        const a=tau*j/n,l=Math.cos(a),m=Math.sin(a)
        const nx=l*u[0]+m*v[0]*w/d+slope*t[0],ny=l*u[1]+m*v[1]*w/d+slope*t[1],nz=l*u[2]+m*v[2]*w/d+slope*t[2]
        row.push([...place(x+w*l*u[0]+d*m*v[0],y+w*l*u[1]+d*m*v[1],z+w*l*u[2]+d*m*v[2]),c,id,
          j/n*3,i*.5,normal(nx,ny,nz)])
      }
      if(prev)strip(prev,row,n)
      prev=row
    }
  }
  const mirror=(s,rows)=>rows.map(([x,...rest])=>[x*s,...rest])
  // Two crossed shins, with the cuff of the upper leg resting over the
  // lower ankle. Broad knees and the backs of the thighs sit on the lotus.
  for(const s of sides){
    if(s===1)yield
    const upper=s===1
    sweep(mirror(s,[[.1,.65,-.47,.68,1.09],[1.82,.66,-.52,.68,1.08],[2.74,.614,-.21,.63,.81],
      [3,.59,.37,.63,.62],[2.68,.62,.96,.64,.74],[1.89,.63,1.34,.71,.82],
      [.82,.66,1.65,.59,.69],[.09,upper?.88:.45,upper?1.78:2.05,.4,.46],
      [-.78,upper?1.19:.38,1.72,.33,.35],[-1.24,upper?1.23:.36,1.57,.17,.21]]),robe,22,[0,1,0])
    for(let j=0;j<3;j++){
      const x=1.44+j*.38,z=2.28-j*.13
      sweep(mirror(s,[[x+.13,1.29,z-.66,.01],[x,1.216,z-.36,.053],[x-.11,.9,z-.12,.047],
        [x-.15,.53,z-.07,.039],[x-.19,.17,z-.23,.009]]),j===1?brass:edge,6)
    }
  }
  yield
  // Body, throat and the wide flaring mantle over the two shoulders.
  sweep([[0,.08,0,1.94,1.48],[0,.77,-.06,1.87,1.35],[0,1.64,-.21,1.44,1.23],
    [0,2.63,-.27,1.32,1.13],[0,3.33,-.25,1.39,1.14],[0,4.21,-.14,1.74,1.13],[0,4.79,-.09,1.89,1.02],
    [0,5.08,-.04,1.73,.94],[0,5.32,0,.84,.73],[0,5.47,.01,.63,.66],[0,6.09,.02,.67,.67]],gold,28)
  for(const s of sides){
    sweep(mirror(s,[[1.74,1.1,.51,.43,.75],[1.83,2.93,.18,.59,.79],[1.77,4.18,.13,.614,.85],[1.69,4.62,.13,.59,.86],
      [1.55,4.91,.11,.53,.78],[1.34,5.085,.1,.48,.75],[1.18,5.16,.09,.43,.72],[.64,5.24,.02,.23,.5]]),robe,16)
    for(const j of [0,1]){
      const t=j*.28
      sweep(mirror(s,[[.67+t,5.29,.44,.017],[.91+t,5.04,.86,.076],[1.02+t,4.51,.98,.088],
        [.97+t,3.96,.98,.092],[.79+t,3.1,.86,.09],[.34+t,2.01,.97,.061],[.13,1.17,1.21,.021]]),j?brass:edge,8)
    }
  }
  yield

  // The wrapped robe overlaps diagonally on the left. Turn the seam
  // across the chest and bring the loose end down over the raised knee.
  if(amit||guru){
    for(const j of [0,1]){
      const d=j*.273
      sweep([[-1.33,2.59-d,.54,.02],[-.77,2.78-d,.875,.05],[-.1,3.07-d,.934,.064],
        [.7,3.52-d,.909,.062],[1.43,4.26-d,.98,.08],[1.78,4.92-d,.819,.069],[2.11,4.72-d,.69,.04]],edge,8)
    }
    for(const s of sides){
      sweep(mirror(s,[[1.7,3.86,.95,.036],[1.995,3.67,.962,.047],[2.22,3.41,.9,.041],
        [2.43,3.09,.693,.006]]),gold,6)
      sweep(mirror(s,[[2.19,1.6,1.57,.02],[2.05,1.96,1.32,.075],[2.16,2.47,1.17,.052],[2.36,2.82,.836,.018]]),edge,6)
    }
  }else{
    // Strings of gilt beads on the outer robe.
    for(const s of sides)for(let i=0;i<13;i++){
      const t=i/12
      bead(s*(1.06+.24*Math.sin(t*3.1)),4.96-2.94*t,1.019+.14*t,.085,.11,.074,i%4?edge:ruby,6)
    }
    lathe(0,-.19,[[1.68,1.54],[1.84,1.563],[1.97,1.52]],gold,32)
    bead(0,1.853,1.377,.263,.25,.123,jade,10)
  }
  yield
  // Jaw, cheeks, forehead and temples. Set out the eyes on the curved
  // surface itself, with separate lids, brow arches and a raised nose ridge.
  nod=guru?.142:.196
  const head=[[5.52,.13,.23,.7],[5.63,.52,.65,.46],[5.91,.85,.89,.27],[6.31,1.04,1.08,.14],
    [6.62,1.14,1.12,.11],[6.94,1.15,1.11,.09],[7.32,1.16,1.14,.1],[7.67,1.11,1.08,.09],
    [8.01,.91,.87,.12],[8.22,.48,.47,.14],[8.26,.02,.02,.15]]
  let prev
  for(let i=0;i<head.length;i++){
    const [h,r,d,z]=head[i],l=head[i-1]||head[i],q=head[i+1]||head[i],row=[]
    for(let j=0;j<=32;j++){
      const t=j*tau/32,x=Math.sin(t),v=Math.cos(t)
      const ny=(l[1]-q[1]+(l[3]-q[3])*v)/(q[0]-l[0])
      row.push([...place(x*r,h,z+v*d),0xf8c866,56,j/4,i*.36,normal(x,ny,v)])
    }
    if(prev)strip(prev,row,32)
    prev=row
  }
  sweep([[0,6.24,1.12,.032,.04],[0,6.32,1.29,.129,.127],[0,6.38,1.33,.186,.18],[0,6.48,1.323,.143,.168],
    [0,6.75,1.225,.107,.156],[0,7.09,1.159,.118,.09],[0,7.21,1.13,.19,.054]],0xf9cc6b,16)
  bead(0,7.15,1.258,.079,.082,.042,ruby,10,50)
  yield
  for(const s of sides){
    const stroke=(path,c,n=8,id=50)=>sweep(mirror(s,path),c,n,[0,0,1],id)
    // Long earlobe with curled helix, a pierced lower loop.
    bead(1.145*s,6.64,.09,.216,.412,.184,gold,12)
    stroke([[1.03,6.73,.24,.073],[1.16,6.97,.28,.091],[1.29,6.89,.25,.077],
      [1.28,6.57,.24,.07],[1.15,6.13,.252,.061],[1.14,5.77,.26,.057],[1.02,5.71,.25,.068],[.997,6.27,.24,.064]],edge,8,56)
    bead(.16*s,6.38,1.296,.115,.088,.105,gold,10)
    bead(.137*s,6.343,1.382,.045,.018,.019,0x743a22,8,50)
    stroke([[.103,6.936,1.235,.013],[.278,7.053,1.212,.056],[.49,7.084,1.148,.07],
      [.68,7.045,1.047,.058],[.88,6.917,.854,.012]],ink)
    stroke([[.144,6.682,1.21,.01],[.34,6.751,1.21,.089],[.5,6.756,1.146,.098],
      [.67,6.732,1.04,.059],[.831,6.765,.897,.008]],edge,10,56)
    stroke([[.145,6.654,1.215,.011],[.326,6.618,1.214,.028],[.48,6.613,1.16,.032],
      [.651,6.648,1.065,.027],[.822,6.738,.92,.01]],ink)
    if(!guru){
      stroke([[.204,6.667,1.213,.009],[.344,6.662,1.219,.026],[.49,6.673,1.175,.026],[.716,6.708,1.021,.008]],0xffebcc)
      bead(.436*s,6.655,1.201,.063,.032,.02,ink,8,50)
    }else{
      bead(s*.464,6.66,1.145,.21,.116,.078,0xffeed5,10,50)
      bead(s*.45,6.66,1.227,.074,.085,.023,ink,8,50)
      stroke([[.215,6.71,1.215,.012],[.404,6.771,1.218,.032],[.6,6.75,1.129,.024],[.732,6.707,1.018,.01]],ink)
    }
    stroke([[0,6.035,1.245,.057],[.13,6.067,1.243,.061],[.26,6.066,1.186,.028],[.395,6.119,1.132,.006]],ruby)
    stroke([[0,5.98,1.227,.065],[.16,5.99,1.208,.053],[.266,6.042,1.171,.009]],0xc4513e)
    if(guru)stroke([[0,6.206,1.26,.035],[.21,6.19,1.228,.059],[.407,6.126,1.134,.058],[.56,6.23,1.114,.01]],ink)
  }
  yield

  nod=0
  // Amitabha cradles a dark alms bowl. Padmasambhava holds the kapala
  // in his left hand and raises the vajra in his right.
  for(const s of sides){
    const arm=(rows,c=gold,n=12)=>sweep(mirror(s,rows),c,n)
    const sleeve=[[1.65,4.83,0,.37,.51],[1.96,4.34,.09,.47,.62],[2.11,3.36,.29,.42,.57],
      [2.14,2.46,.54,.417,.53],[2.09,1.976,.78,.45,.56],[2.04,1.827,.966,.46,.56]]
    if(amit||guru&&s>0){
      arm([...sleeve,[1.9,1.62,1.15,.48,.49],[1.76,1.57,1.26,.48,.49],[1.12,1.51,1.62,.41,.49],[.77,1.49,1.75,.32,.46]],robe,16)
      for(let j=0;j<3;j++)arm([[1.04+.35*j,1.94,1.39-.21*j,.018],[1.27+.34*j,1.7,2-.21*j,.058],
        [1.53+.28*j,1.29,1.98-.2*j,.031],[1.51+.31*j,1.06,1.67-.18*j,.013]],edge,6)
      arm([[1,1.56,1.72,.23,.31],[.62,1.53,1.86,.211,.38],[.24,1.52,1.92,.18,.33],[0,1.53,1.93,.131,.29]],gold,12)
      for(let j=0;j<3;j++)arm([[.69,1.55-.085*j,2.12,.066],[.33,1.52-.071*j,2.24,.059],[.004,1.52-.071*j,2.25,.052],[-.039,1.52-.071*j,2.223,.022]],edge,6)
    }else if(guru){
      arm([...sleeve,[2.15,1.75,1.53,.44,.47],[2.31,2,2.08,.31,.36]],robe,16)
      arm([[2.31,2,2.06,.23],[2.44,2.16,2.34,.27],[2.53,2.33,2.42,.21]],gold)
      bead(-2.46,2.22,2.33,.25,.231,.24,gold,12)
      arm([[2.219,2.22,2.39,.092],[2.223,2.38,2.49,.101],[2.37,2.47,2.53,.048]],edge,8)
      for(let j=0;j<4;j++)arm([[2.43+j*.06,2.21,2.41-j*.1,.077],[2.56+j*.07,2.43,2.59-j*.08,.08],
        [2.63+j*.1,2.68-j*.075,2.56-j*.08,.041]],edge,6)
      // Two opposed sets of curved prongs.
      for(const sign of sides){
        for(let i=0;i<4;i++){
          const t=i*tau/4,L=(d,r,w)=>[2.44+.61*sign*d+r*.78*Math.cos(t),2.33+.78*sign*d-r*.61*Math.cos(t),2.46+r*Math.sin(t),w]
          arm([L(.04,.08,.076),L(.31,.11,.067),L(.57,.23,.055),L(.77,.17,.044),L(.91,0,.032)],edge,6)
        }
      }
    }else{
      // Chenrezig's inner hands meet in anjali. His outer hands carry
      // the lotus and mala on opposite sides.
      arm([[1.57,4.52,.45,.39],[1.93,3.74,.77,.39],[2.12,2.96,1.03,.352],[2.1,2.695,1.19,.36],
        [1.98,2.52,1.33,.37],[1.79,2.5,1.46,.37],[1.51,2.62,1.55,.33],[.76,3.03,1.75,.29],[.209,3.49,1.8,.212]],gold,16)
      bead(.208*s,3.49,1.8,.238,.235,.253,gold,12)
      arm([[.14,3.621,2.011,.076],[.109,3.876,2.088,.075],[.063,4.125,2.078,.039]],edge,8)
      arm([[.22,3.47,1.8,.21,.24],[.157,3.8,1.8,.158,.29],[.116,4.04,1.8,.118,.26]],gold)
      for(let j=0;j<4;j++)arm([[.089,3.925,1.604+.134*j,.082],[.073,4.355,1.58+.127*j,.071],
        [.049,4.65-.06*Math.abs(j-1),1.59+.127*j,.037]],edge,6)
      arm([[1.68,4.66,-.22,.36],[2.03,3.91,-.26,.34],[2.42,3.11,-.23,.33],[2.61,2.973,-.14,.29],[2.74,2.99,-.08,.285],[2.879,3.1,.03,.275],
        [2.99,3.4,.18,.253],[3.18,4.43,.43,.21],[3.14,4.76,.41,.169]],gold)
      arm([[3.14,4.68,.41,.17],[3.04,4.93,.56,.24],[3.05,5.14,.51,.19],[3.24,5.37,.41,.061]],gold)
      for(const [x,y,z] of [[.6,3.18,1.73],[3.16,4.47,.44]])bead(s*x,y,z,.313,.147,.327,brass,10,32)
      for(let j=0;j<3;j++)arm([[3.047+j*.06,4.94,.68,.08],[3.04+j*.068,5.09,.724,.07],[3.02+j*.082,5.168,.59,.043]],edge,6)
      if(s>0){
        arm([[3.04,4.85,.62,.075],[2.81,5.38,.56,.043],[2.63,5.8,.28,.068]],jade,6)
        for(let j=-2;j<=2;j++)arm([[2.63,5.78,.35,.089],[2.63+j*.16,5.96,.38,.146],[2.63+j*.24,6.33-.093*Math.abs(j),.33,.018]],ruby,6)
      }else for(let j=0;j<18;j++)bead(s*(3.19+.186*Math.cos(tau*j/18)),4.57+.57*Math.sin(tau*j/18),.646,.074,.119,.074,brass,8)
    }
    if(s<0)yield
  }
  yield
  if(amit){
    lathe(0,1.85,[[1.64,.43],[1.83,.61],[2.17,.757],[2.48,.72],[2.58,.67],[2.6,0]],lapis,56)
    lathe(0,1.85,[[2.55,.68],[2.64,.69],[2.87,.13],[2.96,0]],edge,32)
    nod=.196
    lathe(0,.064,[[7.25,1.18],[7.65,1.23],[7.93,1.11],[8.29,.78],[8.43,.48],[8.61,.471],[8.87,.35],[8.99,0]],lapis,50)
    yield
    for(let i=0;i<3;i++)for(let j=0;j<22;j++){
      const t=(j+i*.5)*tau/22,r=[1.169,1.161,1.045][i]
      bead(r*Math.sin(t),7.41+i*.29,.06+r*Math.cos(t),.18,.181,.18,lapis,6,50)
    }
    bead(0,9,.06,.16,.126,.16,edge,8)
  }else{
    nod=guru?.142:.196
    lathe(0,.09,[[7.22,1.19],[7.41,1.27],[7.6,1.19],[7.97,1.11],[8.43,.55],[8.57,.02]],gold,32)
    if(guru){
      // The lotus cap has a dark rolled brim and two upturned lappets.
      lathe(0,.09,[[7.16,1.21],[7.32,1.265],[7.42,1.224]],lapis,50)
      lathe(0,.09,[[7.41,1.22],[7.86,1.26],[8.37,.84],[8.71,.27],[8.78,.12]],gold,32)
      for(const s of sides){
        const A=(x,y,z)=>place(s*x,y,z)
        b.quad([A(.89,7.54,.94),A(1.18,7.12,.52),A(1.389,8.19,.32),A(1.412,9.11,.68)],edge,32)
        b.quad([A(.89,7.54,.94),A(1.412,9.11,.68),A(1.34,8.34,.08),A(.49,8.37,.25)],gold,56)
        b.quad([A(.94,7.54,.99),A(1.348,8.14,.628),A(1.383,8.93,.691),A(1.18,8.12,.997)],brass,32)
        for(let j=0;j<4;j++){
          const t=(j+.42)*.224
          bead(s*1.266*Math.sin(t),7.72+.12*Math.cos(t*3.1),.09+1.266*Math.cos(t),.109,.087,.108,edge,8)
        }
        sweep(mirror(s,[[.89,7.54,.94,.044],[1.207,8.27,.85,.068],[1.422,9.11,.68,.027]]),brass,8)
        sweep(mirror(s,[[0,8.94,.04,.041],[.151,9.093,.04,.085],[.22,9.33,.04,.021]]),edge,8)
      }
      lathe(0,.09,[[8.61,.17],[8.82,.25],[9.06,0]],gold)
      bead(0,7.85,1.35,.189,.242,.131,ruby,10,32)
    }else for(let i=-2;i<=2;i++){
      const t=i*.58,F=(x,h,z)=>place(Math.sin(t)*z+x*Math.cos(t),h,Math.cos(t)*z-x*Math.sin(t)+.09)
      const tip=9.05-.29*Math.abs(i)
      const baseRing=[[-.25,7.34],[-.47,7.76],[-.42,tip-.49],[0,tip],[.42,tip-.49],[.47,7.76],[.25,7.34],[0,7.29]]
      for(let j=0;j<8;j++){
        const [x,y]=baseRing[j],[u,v]=baseRing[(j+1)%8]
        b.vert(...F(0,7.91,1.5),gold,32,.5,.5)
        b.vert(...F(x,y,1.24),gold,32,x+.5,y-7.3)
        b.vert(...F(u,v,1.24),gold,32,u+.5,v-7.3)
        const A=F(x,y,1.26),B=F(u,v,1.26)
        b.beam(A[0],B[0],A[1],B[1],.051,edge,56)
      }
      bead(1.418*Math.sin(t),7.92,1.418*Math.cos(t)+.09,.178,.225,.174,i%2?jade:ruby,10)
      for(const s of sides)for(let j=0;j<3;j++){
        const b=t+s*(.19-.045*j)
        bead(1.38*Math.sin(b),8.06+j*.141,1.38*Math.cos(b)+.09,.069,.081,.072,edge,6)
      }
    }
    yield
    nod=0
    for(const s of sides){
      sweep(mirror(s,[[.63,5.36,.56,.07],[1.12,4.93,.95,.094],[.57,4.55,1.111,.082],[0,4.39,1.13,.084]]),brass,8)
      bead(s*1.16,5.71,.25,.136,.22,.15,ruby,8)
    }
    bead(0,4.41,1.21,.21,.21,.1,jade)
    for(let j=-4;j<=4;j++){
      const t=j*.24
      bead(t,4.41+.42*t*t,1.14-.19*t*t,.092,.128,.11,j%2?edge:brass,8)
    }
    if(guru){
      for(const s of sides){
        sweep(mirror(s,[[1.17,6.92,-.25,.18],[1.19,6.04,-.26,.19],[1.35,5.62,.13,.136],
          [1.58,5.48,.51,.134],[1.28,5.2,.82,.131],[1.71,4.81,1.03,.107],[1.49,4.46,1.07,.041]]),ink,8)
      }
      lathe(0,1.85,[[1.41,.158],[1.69,.4],[1.91,.49],[2.03,.48],[2.09,.216]],0xffedba,52)
      lathe(0,1.85,[[2.01,.491],[2.13,.496],[2.28,.251],[2.51,.187],[2.64,.237],[2.89,0]],gold,32)
      lathe(0,-.19,[[2.35,1.45],[2.5,1.46],[2.9,1.47],[3,1.46]],brass,32)
      const q=point(2.54,-.33)
      b.drum(...q,base+.68,.078,k*7.55,brass,56,.084,12)
      lathe(2.54,-.33,[[8.09,.13],[8.39,.34],[8.53,.17],[8.79,.25],[9.09,.17],[9.96,0]],gold)
      for(const s of sides)sweep([[2.54,8.99,-.33,.088],[2.54+s*.36,9.18,-.33,.094],
        [2.54+s*.32,9.53,-.33,.08],[2.54+s*.16,9.82,-.33,.02]],edge,6)
    }
  }
}

