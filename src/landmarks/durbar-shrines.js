// Surveyed edge pointing along local +x, with the public facade at +z.
// See research/landmarks/durbar-shrines for photos and interpretation.
const sites={
  64725:[-247.4,175.9,1,0],26350:[-188.1,141.3,3,0],
  39325:[-227.2,158.4,2,0],19610:[-262.4,192.3,7,6],
  9538:[-268.1,171.6,0,1],57729:[-167,134.1,2,1],
  44121:[-261.7,203.7,0,17],35091:[-261.7,203.7],35065:[-261.7,203.7]
}
const white=0xffffff,wood=0xbe9680,dark=0x895e50,gold=0xffc557,stone=0xe7dacf,
  black=0x392a2c,red=0xc03722,ivory=0xfff5dc,pi=Math.PI

export function durbarShrines(batch,b,detail){
  const seed=b[5],site=sites[seed]
  if(!site)return false
  const ring=b[0],pts=Array.from({length:ring.length/2},(_,i)=>[ring[2*i]/10,ring[2*i+1]/10])
  const mid=k=>(Math.min(...pts.map(p=>p[k]))+Math.max(...pts.map(p=>p[k])))/2
  if(Math.hypot(mid(0)-site[0],mid(1)-site[1])>1.6)return false
  if(seed===35091||seed===35065)return true
  const l=pts[site[2]],r=pts[site[3]],a=Math.atan2(r[1]-l[1],r[0]-l[0])
  const cos=Math.cos(a),sin=Math.sin(a)
  const projected=pts.map(([x,z])=>[(x-l[0])*cos+(z-l[1])*sin,(z-l[1])*cos-(x-l[0])*sin])
  const span=k=>Math.max(...projected.map(p=>p[k]))-Math.min(...projected.map(p=>p[k]))
  const W=span(0),D=span(1)
  let cx=mid(0),cz=mid(1)
  function at(x,z){return [cx+cos*x-sin*z,cz+sin*x+cos*z]}
  if(seed===39325){
    cx=l[0]+W*.5*cos+D*.5*sin
    cz=l[1]+W*.5*sin-D*.5*cos
  }
  if(seed===19610){
    cx=l[0]+1.88*cos+2.15*sin
    cz=l[1]+1.88*sin-2.15*cos
  }
  const box=(x,z,w,d,y,h,c,id=40,k=1)=>batch.box(...at(x,z),w,d,y,h,c,a,id,id,k)
  const wall=(x1,x2,z,y,t,c,id=40,n=1)=>batch.wall(at(x1,z),at(x2,z),y,t,c,id,n)
  const beam=(x,z,y,u,v,t,w,c,id=40)=>batch.beam(at(x,z),at(u,v),y,t,w,c,id)
  const drum=(x,z,y,r,h,c,s=r,n=detail?12:6,id=40)=>batch.drum(...at(x,z),y,r,h,c,id,s,n)
  // Sweep elliptical sections in horizontal planes, including shifted centres for bent limbs.
  // A little baked-in modelling keeps painted sculpture legible in deep shade.
  function glaze(c,f){
    const channel=v=>Math.min(255,Math.round((v&255)*f))
    return channel(c>>16)<<16|channel(c>>8)<<8|channel(c)
  }
  function sweep(rows,c,n=8,id=40){
    let last
    for(const [x,y,z,w,d] of rows){
      const next=Array.from({length:n},(_,j)=>at(x+w*Math.cos(2*pi*j/n),z+d*Math.sin(2*pi*j/n)))
      if(last)for(let j=0;j<n;j++){
        const k=(j+1)%n
        const f=.83+.21*Math.cos((j+.5)*2*pi/n-1.11)+.21*(last.w-w)/Math.max(.01,y-last.y)
        batch.wall(last.r[j],last.r[k],last.y,y,glaze(c,Math.max(.54,Math.min(1.32,f))),id===40?42:id,1,1,next[j],next[k])
      }
      last={r:next,y,w}
    }
  }
  function oval(x,y,z,w,h,d,c,n=7){
    // Large rounded forms get more sections so limbs and faces don't look cut.
    const big=detail&&w>.17
    if(big)n=Math.max(n,w>.5?20:13)
    sweep((big?[-1,-.93,-.76,-.5,-.17,.17,.5,.76,.93,1]:detail?[-1,-.55,.22,.78,1]:[-1,0,1]).map(t=>{
      const f=Math.sqrt(1-t*t)
      return [x,y+t*h,z,w*f,d*f]
    }),c,detail?n:5)
  }
  // Extruded round mouldings, arms and sloping jewellery in the facade plane.
  function rod(x,y,u,v,z,w,c,end=w){
    const t=Math.atan2(v-y,u-x)
    const m=detail&&w>.15?14:6
    const section=(p,h,r)=>Array.from({length:m},(_,j)=>{
      const s=r*Math.cos(j*2*pi/m)
      return [at(p-s*Math.sin(t),z+r*Math.sin(j*2*pi/m)),h+s*Math.cos(t)]
    })
    const f=section(x,y,w),g=section(u,v,end)
    for(let j=0;j<m;j++){const k=(j+1)%m;batch.quad([f[j],f[k],g[k],g[j]],glaze(c,.89+.29*Math.cos((j+.5)*2*pi/m)),42)}
  }
  function arch(x,y,z,w,h,r,c,n=12){
    for(let j=0;j<n;j++){
      const p=j*pi/n,q=(j+1)*pi/n
      rod(x+w*Math.cos(p),y+h*Math.sin(p),x+w*Math.cos(q),y+h*Math.sin(q),z,r,c)
    }
  }
  function course(w,d,y,h,c,id,top=id){
    const ring=[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)]
    ring.forEach((p,i)=>batch.wall(p,ring[(i+1)%4],y,y+h,c,id,(i%2?d:w)/2,h/2))
    batch.flat(ring,y+h,c,top,undefined,2)
  }
  function pinnacle(x,y,s){
    drum(x,0,y,.31*s,.18*s,gold,.24*s)
    drum(x,0,y+.18*s,.19*s,.67*s,gold,.025*s)
    if(detail)for(const k of [.29,.46,.62])drum(x,0,y+k*s,(.29-k*.24)*s,.07*s,gold,(.26-k*.24)*s)
  }
  // Shallow, swept corners, flared hip tiles, timber soffit and a pleated valance.
  function roof(w,d,y,h,ridge,cap=.04){
    const perimeter=(u,v,t,lift)=>{
      const out=[]
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const steps=detail?[0,.13,.87]:[0]
        for(const k of steps)out.push([at(i*u*(i===j?1-2*k:1),j*v*(i===j?1:1-2*k)),t+(k?0:lift)])
      }
      return out
    }
    const e=perimeter(w/2,d/2,y,.13),top=perimeter(ridge/2,cap/2,y+h,0)
    const lower=(p,v)=>[p[0],p[1]-v]
    const dist=(p,q)=>Math.hypot(p[0][0]-q[0][0],p[0][1]-q[0][1])
    const middle=e.map(([p,t],i)=>[p.map((v,j)=>v*.67+top[i][0][j]*.33),t*.67+(y+h)*.33-h*.1])
    for(let i=0;i<e.length;i++){
      const j=(i+1)%e.length,p=e[i],q=e[j],len=dist(p,q)
      const strip=(f,g,v)=>batch.quad([f[i],f[j],g[j],g[i]],white,39,len/2.5,v)
      if(detail){
        strip(e,middle,d/15);strip(middle,top,d/7.5)
        batch.quad([lower(p,.32),lower(q,.32),lower(q,.12),lower(p,.12)],0xa62b21,42,len*2)
        if(i%3===0)for(const [f,g] of [[e,middle],[middle,top]])
          batch.beam(f[i][0],g[i][0],f[i][1]+.09,g[i][1]+.09,.14,0x9f7665,35)
      }else strip(e,top,d/5)
      batch.quad([lower(p,.14),lower(q,.14),q,p],dark,30,len)
      batch.quad([lower(p,.14),lower(q,.14),lower(top[j],.14),lower(top[i],.14)],wood,30,len/2,2)
    }
    box(0,0,ridge+.09,cap+.12,y+h-.09,.19,wood,35)
  }
  function platform(h,count){
    const n=detail?count:3
    for(let i=0;i<n;i++){
      const k=.976-.29*i/n,y=h*i/n
      course(W*k,D*k,y,h/n,white,37,36)
      if(detail)course(W*k+.045,D*k+.045,y+h/n-.07,.075,stone,33)
    }
  }
  function couple(){
    for(const s of [-1,1]){
      const x=.385*s,robe=s<0?0xe3b770:red
      oval(x,6.08,3.64,.385,.49,.31,ivory)
      oval(x,6.62,3.8,.32,.43,.32,black)
      oval(x,6.59,3.91,.268,.327,.25,ivory)
      drum(x,3.8,6.86,.22,.27,s<0?black:gold,.065,8)
      if(!detail)continue
      oval(x,7.09,3.8,.11,.105,.11,gold)
      for(const j of [-1,1]){
        const u=x+j*.103
        oval(u,6.61,4.145,.061,.028,.025,black,5)
        rod(u-.06,6.68,u+.06,6.685,4.13,.014,black)
        oval(x+j*.26,6.48,4,.054,.1,.055,gold,5)
        const elbow=x+j*.312
        rod(x+j*.238,6.28,elbow,5.93,3.88,.115,ivory,.09)
        rod(elbow,5.93,x+j*.16,5.91,3.95,.092,ivory,.075)
        oval(x+j*.15,5.9,4.01,.093,.084,.13,ivory)
        rod(x+j*.156,6.32,x,6.04,3.96,.032,gold)
      }
      oval(x,6.72,4.135,.023,.044,.02,red,5)
      oval(x,6.54,4.16,.04,.07,.045,ivory,5)
      oval(x,6.46,4.14,.065,.021,.019,red,5)
      rod(x+.22,6.31,x-.18,5.87,3.947,.061,robe)
      drum(x,3.8,6.83,.275,.067,gold,.25)
    }
  }
  function lion(x){
    const grey=0x8c8377
    box(x,4.63,1.21,1.43,0,.98,stone,33)
    box(x,4.63,1.31,1.53,.95,.16,white,33)
    oval(x,1.68,4.42,.51,.725,.62,grey)
    oval(x,2.32,4.78,.53,.55,.5,grey)
    oval(x,2.18,5.15,.39,.235,.28,0xaaa093)
    if(!detail)return
    for(const s of [-1,1]){
      drum(x+s*.29,4.98,1.16,.146,.84,stone,.18,8,33)
      oval(x+s*.29,1.2,5.07,.181,.131,.26,grey)
      oval(x+s*.41,1.54,4.31,.218,.438,.454,grey)
      oval(x+s*.38,2.69,4.8,.15,.19,.106,grey)
      oval(x+s*.19,2.42,5.19,.094,.069,.059,black)
      rod(x+s*.067,2.485,x+s*.317,2.574,5.188,.059,grey)
      for(let j=0;j<4;j++)oval(x+s*(.45-.028*j),2.45-.17*j,4.91,.122,.134,.15,0x746b60,5)
    }
    oval(x,2.26,5.361,.163,.097,.097,black)
    oval(x,2.087,5.38,.234,.045,.034,black)
  }
  function house(){
    platform(1.52,6)
    course(12.45,6.5,1.52,3.57,white,37)
    course(13,6.99,5.09,2.45,wood,29)
    for(const s of [-1,1]){
      wall(-6.14,6.14,3.29*s,1.58,4.12,wood,29,10)
      for(let i=-2;i<=2;i++){
        const x=i*2.04
        wall(x-.88,x+.88,3.35*s,1.6,4.01,white,i?29:12,i?2:1)
        if(detail){
          for(const j of [-1,1])box(x+j*.925,3.39*s,.19,.245,1.54,2.65,white,27)
          box(x,3.43*s,2.03,.29,3.97,.19,wood,28)
          box(x,3.4*s,.071,.13,1.61,2.37,wood,27)
          if(s>0){
            arch(x,4.11,3.38,.865,.76,.103,0x553126,10)
            for(let j=-3;j<=3;j++){
              const h=.67*Math.sqrt(1-j*j/12)
              wall(x+j*.21-.11,x+j*.21+.11,3.31,4.13,4.13+h,wood,27)
            }
            oval(x,4.82,3.42,.131,.156,.075,0x704531)
          }
        }
      }
      for(let j=-3;j<=3;j++){
        const x=j*1.8
        wall(x-.833,x+.833,s*3.544,5.65,7.28,j?wood:0x160e0d,j?29:40,2)
        if(detail){
          for(const k of [-1,1])box(x+.844*k,s*3.61,.13,.25,5.5,1.85,white,27)
          if(j)box(x,s*3.59,.09,.15,5.58,1.63,white,27)
          beam(x+.85,s*3.64,6.78,x+.97,s*4.65,7.72,.135,wood,27)
        }
      }
      lion(s*2.42)
      if(detail){
        batch.wall(at(s*6.27,-2.52),at(s*6.27,2.52),1.56,4.05,white,29,4)
        for(let j=-2;j<=2;j++)beam(s*6.49,j*1.48,6.71,s*7.54,j*1.56,7.62,.15,wood,27)
      }
    }
    for(const [y,w,d,h,id] of [[1.53,12.78,6.85,.16,33],[4.99,12.88,6.86,.18,30],[5.21,13.35,7.21,.24,28],[5.53,13.46,7.36,.14,30],[7.24,13.48,7.4,.26,28]])
      course(w,d,y,h,white,id)
    box(0,3.75,2.03,.56,5.59,.235,white,28)
    couple()
    roof(15.68,10.2,7.57,1.89,6.51)
    for(const i of [-1,0,1])pinnacle(i*.83,9.54,i?1:1.32)
  }

  function bhairav(){
    course(5.53,5.46,0,.35,stone,33)
    course(5.19,4.87,.35,.24,white,33)
    box(0,-.56,5.25,1.04,.59,3.28,0x79716d,33)
    const segments=detail?14:8
    for(let j=0;j<segments;j++){
      const t=j*pi/segments,u=(j+1)*pi/segments
      const p=2.58*Math.cos(t),q=2.58*Math.cos(u),h=3.85+2.31*Math.sin(t),v=3.85+2.31*Math.sin(u)
      for(const z of [0,-1.08])batch.quad([[at(p,z),3.83],[at(q,z),3.83],[at(q,z),v],[at(p,z),h]],z?stone:0x69adad,z?33:42)
      batch.quad([[at(p,0),h],[at(q,0),v],[at(q,-1.08),v],[at(p,-1.08),h]],stone,33)
    }
    arch(0,3.83,.05,2.43,2.2,.194,black,detail?18:8)
    if(detail)arch(0,3.83,.14,2.19,1.96,.088,0xe49945,16)
    wall(-2.19,2.19,.045,.61,3.85,0x608f94,42)
    if(detail){
      for(let i=1;i<20;i++){
        const t=i*pi/20
        oval(2.43*Math.cos(t),3.83+2.2*Math.sin(t),.196,.103,.108,.064,0x86604a,5)
      }
      for(const s of [-1,1]){
        for(let j=0;j<8;j++)box(2.41*s,.29,.29,.095,.93+j*.34,.16,wood,28)
        for(let i=0;i<6;i++)oval(s*(.78+.092*Math.sin(i)),4.64-.211*i,.86,.146,.189,.161,0x6c4332,6)
      }
    }
    oval(0,3.01,.43,.94,1.18,.53,black,12)
    oval(0,2.08,.45,.77,.59,.49,red)
    for(const s of [-1,1]){
      box(2.415*s,.055,.4,.42,.57,3.37,0x756865,33)
      box(2.415*s,.055,.56,.56,3.71,.21,stone,33)
      rod(s*.3,2.13,s*.97,1.6+s*.18,.51,.42,black,.303)
      rod(s*.97,1.65+s*.18,s*.68,.96+s*.14,.51,.31,black,.2)
      oval(s*.81,.881+s*.14,.61,.331,.182,.26,black)
      for(const [j,h,t,u] of [[1.37,3.62,1.65,4.58],[1.47,3.06,1.92,3.26],[1.17,2.55,.67,2.98]]){
        const z=j===1.17?.99:.4
        rod(.58*s,3.42,j*s,h,z,.296,black,.214)
        if(detail)oval(j*s,h,z,.238,.232,.212,black)
        rod(j*s,h,t*s,u,z,.234,black,.146)
        rod((.24*j+.76*t)*s,.24*h+.76*u,t*s,u,z,.196,gold,.165)
        oval(t*s,u,z,.19,.23,.2,black)
      }
      if(detail){
        for(let j=0;j<5;j++){
          const x=s*(.19+j*.119),y=2.34+j*.265,z=1.043
          oval(x,y,z,.141,.154,.124,0xf3d7a0)
          for(const k of [-1,1])oval(x+k*.057,y+.025,z+.105,.031,.044,.026,black,5)
          box(x,z,.147,.15,y-.17,.094,ivory)
        }
        rod(s*1.65,4.48,s*1.83,5.05,.565,.053,gold)
      }
    }
    if(detail){
      for(const s of [-1,1]){
        rod(s*.69,2.88,s*1.12,2.544,1.176,.108,0x574238,.071)
        rod(s*.725,2.934,s*.838,2.839,1.207,.133,gold)
        oval(.653*s,3.008,1.173,.151,.192,.116,0x533d37)
      }
    }
    oval(0,4.21,.77,.8,.783,.574,black,12)
    oval(0,4.91,.61,.93,.676,.505,0xdf9338,12)
    for(const s of [-1,1]){
      oval(s*.736,4.022,.92,.154,.258,.11,gold)
      if(detail)oval(s*.281,4.314,1.26,.236,.159,.091,red)
      oval(s*.281,4.314,1.32,.177,.117,.069,ivory)
      oval(s*.281,4.313,1.378,.076,.086,.041,black)
      rod(s*.066,4.445,s*.554,4.604,1.257,.059,black,.106)
    }
    oval(0,4.136,1.32,.13,.171,.121,0x503938)
    oval(0,3.922,1.268,.396,.148,.099,red)
    oval(0,3.929,1.349,.275,.055,.032,ivory)
    if(detail){
      for(let i=-2;i<=2;i++){
        const y=5.02-.072*i*i,x=.337*i
        oval(x,y,1.057,.173,.421,.13,gold)
        rod(x-.125,y+.12,x,y+.437,1.158,.032,0x914d24)
        rod(x+.125,y+.12,x,y+.437,1.158,.032,0x914d24)
        oval(x,y,1.177,.094,.157,.054,i%2?0x247cb4:red)
        oval(x,y-.244,1.182,.106,.101,.071,ivory)
        for(const s of [-1,1])oval(x+s*.039,y-.23,1.247,.026,.03,.019,black,5)
      }
      for(const s of [-1,1])rod(.264*s,3.89,.318*s,4.068,1.358,.054,ivory,.009)
      oval(0,4.575,1.296,.047,.103,.042,ivory)
      for(let i=-8;i<=8;i++)drum(i*.27,1.64,.585,.093,.126,gold,.124,6)
    }
    for(let i=-10;i<=10;i+=detail?1:5)drum(i*.247,2.28,.58,.035,1.03,0x473127,.035,6)
    for(const y of [.81,1.57])box(0,2.28,5.07,.095,y,.079,0x473127)
  }

  function bell(){
    course(W*.956,D*.946,0,.77,white,33)
    course(W*.971,D*.963,.77,.21,ivory,34)
    for(const s of [-1,1]){
      box(1.91*s,0,.77,1.01,.98,3.11,stone,33)
      box(1.91*s,0,.96,1.23,3.59,.49,white,33,1.21)
      if(detail)for(let i=0;i<5;i++)oval(s*(.21+i*.115),3.39+i*.13,0,.102,.144,.086,black)
    }
    box(0,0,5.7,1.28,4.04,.39,wood,30)
    box(0,0,6.44,2.92,4.43,.18,wood,28)
    roof(7.57,4.54,4.68,1.06,4.11)
    const bronze=0x97744a
    const profile=detail?[[1.33,1.056],[1.44,1.066],[1.55,.946],[1.712,.835],[2.28,.68],[2.65,.636],[2.72,.717],[2.82,.693],[2.88,.56],[3.06,.428],[3.17,.192]]:[[1.33,1.06],[1.68,.84],[2.81,.66],[3.17,.19]]
    sweep(profile.map(([y,r])=>[0,y,0,r,r]),bronze,detail?28:10,42)
    drum(0,0,1.32,1.04,.018,black,1.04,20)
    drum(0,0,3.16,.192,.9,0x62462c,.29)
    if(detail){
      for(const [y,r] of [[1.46,1.062],[1.74,.848],[2.52,.68],[2.76,.733],[3.08,.414]])
        drum(0,0,y,r,.045,0xd4a455,r,24)
      // Shallow cast ornament around the waist and shoulder.
      for(let j=0;j<24;j++){
        const t=j*pi/12
        const p=(r,offset)=>at(r*Math.cos(t+offset),r*Math.sin(t+offset))
        batch.wall(p(.836,-.137),p(.836,.137),1.79,1.915,0xbb915b,28,1,1,p(.794,-.137),p(.794,.137))
        batch.wall(p(.698,-.137),p(.698,.137),2.31,2.47,0xc4965f,32,1,1,p(.68,-.137),p(.68,.137))
      }
      oval(0,1.32,0,.121,.191,.121,black)
    }
  }
  function tower(){
    const profile=detail?[[3.33,1.69],[3.71,1.64],[4.73,1.54],[5.76,1.34],[6.61,1.09],[7.26,.77],[7.6,.49]]:[[3.33,1.69],[5.76,1.34],[7.6,.49]]
    for(let j=0;j<3;j++)course(3.75-.16*j,3.86-.16*j,.18*j,.18,stone,33)
    course(3.23,3.27,.54,2.79,0xf5f1e6,42)
    for(const s of [-1,1]){
      if(detail)for(const x of [-1.39,-1.06,1.06,1.39])box(x,s*1.65,.224,.181,.54,2.64,0xf5f1e6,42)
      if(detail)for(const z of [-1.28,0,1.28])box(1.63*s,z,.174,.31,.54,2.64,0xf5f1e6,42)
    }
    for(const [y,w,h] of [[1.71,3.43,.115],[2.87,3.49,.18],[3.05,3.69,.19],[3.24,3.55,.131]])course(w,w,y,h,0xf5f1e6,42)
    wall(-.807,.807,1.79,.54,2.89,wood,12)
    for(const s of [-1,1])box(.823*s,1.82,.206,.382,.54,2.39,white,27)
    box(0,1.83,2.15,.44,2.81,.252,white,28)
    // Quadrangular rekha profile with clustered projecting ribs on each face.
    for(let i=1;i<profile.length;i++){
      const [y,r]=profile[i-1],[t,q]=profile[i]
      const n=detail?16:6
      for(let j=0;j<4;j++){
        function p(k,R){
          const f=2*k/n-1,u=f*.847,v=1-.153*f*f+(k%2?.061:0)
          return at(...[[u*R,v*R],[-v*R,u*R],[-u*R,-v*R],[v*R,-u*R]][j])
        }
        for(let k=0;k<n;k++)batch.wall(p(k,r),p(k+1,r),y,t,k%2?0xfdfaf2:0xddd8d0,42,.22,.56,p(k,q),p(k+1,q))
      }
    }
    if(detail)for(const s of [-1,1]){
      for(let j=0;j<3;j++)box(s*(.69-j*.105),1.76-j*.065,.126,.17,3.26+j*.38,.4,white,42)
    }
    box(0,1.49,1.69,.62,3.26,1.86,0xf5f1e6,42,.66)
    box(0,1.53,1.43,.76,4.32,.22,white,42)
    if(detail)arch(0,4.49,1.821,.523,.721,.109,ivory)
    for(const [y,r,t,q] of [[7.51,.71,.19,.73],[7.7,.66,.24,.43],[7.94,.452,.21,.56],[8.15,.561,.19,.33],[8.34,.33,.55,.041]])
      drum(0,0,y,r,t,0xf5f1e6,q,detail?20:8,42)
    drum(0,0,8.88,.085,.25,gold,.01)
  }
  function pagoda(){
    const big=seed===9538,base=big?3.25:1.79
    platform(base,big?8:5)
    let y=base
    for(let i=0;i<3;i++){
      const k=[.96,.683,.408][i],w=W*k,d=D*k,h=[3.19,2.12,1.66][i],rise=[1.73,1.49,1.46][i]
      const cw=w*.546,cd=d*.546
      course(cw,cd,y,h,big?ivory:white,big?34:37)
      for(let j=0;j<4;j++){
        const [len,r]=j%2?[cd,cw/2]:[cw,cd/2]
        const side=(u,v)=>at(...[[u,v],[-v,u],[-u,-v],[v,-u]][j])
        const wallY=y+h
        batch.wall(side(-len*.41,r+.026),side(len*.41,r+.026),y+.13,wallY-.27,white,i?29:12,i?3:2)
        if(detail){
          const n=[6,4,3][i]
          for(let m=0;m<=n;m++){
            const x=(m/n-.5)*len*1.19
            batch.beam(side(x*.84,r),side(x*1.38,r*1.69),wallY-h*.44,wallY+.07,.157,wood,27)
            if(!i){
              const p=side(x,r*1.19)
              batch.box(...p,.198,.198,y,h,white,a,27)
              batch.box(...p,.216,.216,wallY-.591,.38,wood,a,30,30,1.91)
            }
          }
        }
      }
      course(cw*1.249,cd*1.249,y+h-.27,.27,white,28)
      roof(w,d,y+h,rise,i===2?.2:w*.365,i===2?.2:d*.365)
      y+=h+rise+.08
    }
    pinnacle(0,y,1.33)
  }
  function chaitya(){
    course(1.57,1.57,0,.23,stone,33)
    course(1.31,1.31,.23,.21,white,33)
    drum(0,0,.44,.64,.17,white,.54,10,33)
    oval(0,.738,0,.51,.422,.51,0xcabfa9,10)
    box(0,0,.413,.413,1.049,.246,white,33)
    drum(0,0,1.29,.235,.624,0xba893f,.049)
    if(detail)for(let j=0;j<6;j++)drum(0,0,1.32+j*.087,.243-j*.024,.045,gold,.23-j*.024)
    drum(0,0,1.891,.167,.151,gold,0)
  }
  switch(seed){
    case 64725:house();break
    case 26350:bhairav();break
    case 39325:bell();break
    case 19610:tower();break
    case 44121:chaitya();break
    default:pagoda()
  }
  return true
}
