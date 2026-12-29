// Maju Dega, OSM 183562980. See research/landmarks/maju-dega for references.
export function majuDega(batch,b,detail){
  const ring=b[0]
  if(b[5]!==38659 || ring.length!==8) return false
  const corners=Array.from({length:4},(_,i)=>[ring[2*i]/10,ring[2*i+1]/10])
  // Bilinear coordinates preserve the slightly irregular surveyed plinth.
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
  const point=(x,z)=>mix(mix(corners[3],corners[0],.5+x/22.4),
                         mix(corners[2],corners[1],.5+x/22.4),.5+z/22.4)
  const [cx,cz]=point(0,0)
  if(Math.hypot(cx+278.8,cz-192.4)>2) return false
  const angle=Math.atan2(ring[1]-ring[7],ring[0]-ring[6])
  const white=0xffffff, timber=0xb68a75, dark=0x805c50, lime=0xfff9f0
  // Along-facade distance and outward distance, starting on the east.
  function side(i){
    const at=[(u,r)=>point(r,u),(u,r)=>point(-u,r),(u,r)=>point(-r,-u),(u,r)=>point(u,-r)][i]
    const box=(u,r,w,d,y,h,c,id=40,k=1)=>
      batch.box(...at(u,r),d,w,y,h,c,angle+i*Math.PI/2,id,id,k)
    const wall=(l,r,d,y,t,c,id=40,n=1,v=1)=>batch.wall(at(l,d),at(r,d),y,t,c,id,n,v)
    return {at,box,wall}
  }
  const sides=[0,1,2,3].map(side)
  function square(r,y,t,c,id,n=1){
    for(const {wall} of sides) wall(-r,r,r,y,t,c,id,n)
    batch.flat(sides.map(({at})=>at(-r,r)),t,c,id)
  }

  const deck=7.2, landing=4.9, halfStair=1.43
  for(let j=0;j<9;j++){
    const r=11.2-.7*j, y=.8*j, top=y+.8
    for(const sign of [-1,1]){
      const u=sign*halfStair
      batch.wall(point(r,u),point(r-.7,u),y,top,0xd9ae96,37,.35,.42)
    }
    for(const [index,{at,wall}] of sides.entries()){
      const spans=index===0 ? [[-r,-halfStair],[halfStair,r]] : [[-r,r]]
      for(const [l,h] of spans){
        wall(l,h,r,y,top,j===6?0xffe1cb:white,j===6?59:37,(h-l)/1.95,.42)
        if(detail && j) wall(l,h,r+.028,top-.095,top,0xe6c9ae,54,(h-l)/1.9,.065)
        const inner=r-.7
        batch.quad([[at(l,r),top],[at(h,r),top],[at(Math.min(h,inner),inner),top],
          [at(Math.max(l,-inner),inner),top]],0xf3cabc,36,(h-l)/2,.36)
      }
    }
  }
  batch.flat(sides.map(({at})=>at(-4.9,4.9)),deck,0xf3cabc,36,undefined,2)
  const east=sides[0], stairTop=deck
  const run=t=>11.2-(11.2-landing)*t
  const count=detail?36:9
  for(let j=0;j<count;j++){
    const r=run(j/count), end=run((j+1)/count), h=stairTop*(j+1)/count
    east.wall(-.98,.98,r,j*stairTop/count,h,0xcab7a4,33,1,.14)
    batch.quad([[east.at(-.98,r),h],[east.at(.98,r),h],[east.at(.98,end),h],[east.at(-.98,end),h]],0xffefda,33,1,.12)
  }
  // The stone cheeks stand proud of every terrace edge they pass.
  for(const s of [-1,1]){
    const p=(u,t)=>east.at(s*u,run(t))
    for(const u of [.96,halfStair-.025]){
      batch.quad([[p(u,0),0],[p(u,1),0],[p(u,1),stairTop+.88],[p(u,0),.88]],0xe1d7cb,33,4,3)
    }
    batch.quad([[p(.96,0),.88],[p(halfStair,0),.88],[p(halfStair,1),stairTop+.88],[p(.96,1),stairTop+.88]],white,34,.3,5)
    batch.wall(p(.96,1),p(halfStair,1),deck,deck+.88,white,33)
    batch.wall(p(.96,0),p(halfStair,0),0,.88,white,33)
  }

  square(3.48,deck,11.1,lime,34,3)
  square(3.52,deck,7.58,0xc49780,37,4)
  for(const {at,box,wall} of sides){
    wall(-1.07,1.07,3.54,7.25,9.98,white,12)
    if(detail){
      for(const s of [-1,1]) box(1.13*s,3.56,.17,.22,deck,2.81,white,27)
      box(0,3.58,2.62,.27,9.93,.26,white,28)
      box(0,3.73,2.45,.45,deck,.14,white,33)
    }
    const bay=1.94
    for(let j=0;j<5;j++){
      const u=(j-2.5)*bay
      box(u,4.85,.29,.29,deck,3.12,white,detail?30:27)
      if(!detail) continue
      box(u,4.85,.39,.39,deck,.24,0xebc5a5,30)
      box(u,4.85,.34,.34,7.51,.43,white,27)
      box(u,4.85,.38,.38,9.44,.27,white,27)
      box(u,4.85,.41,.41,9.92,.38,white,27,1.65)
      // Scalloped timber spandrels between capitals.
      const curve=[0,.16,.24,.38,.45,.66,.79,.97]
      const heights=[9.89,9.96,10.06,10.08,10.17,10.21,10.29,10.33]
      for(const s of [-1,1]){
        const pos=k=>at(u+bay/2+s*(bay/2-curve[k]),5.01)
        for(let k=1;k<curve.length;k++)
          batch.quad([[pos(k-1),heights[k-1]],[pos(k),heights[k]],[pos(k),10.4],[pos(k-1),10.4]],0xe3b799,30,.25,.55)
      }
    }
  }
  square(5.08,10.35,10.82,0xecbea3,30,8)

  // radius of wall, sill, cornice, roof edge, eave height, neck, ridge height, bays
  const tiers=[[4.46,10.82,11.05,7.68,12.61,3.16,14.47,10],
               [2.95,14.36,15.19,5.45,16.72,1.84,18.53,6],
               [1.62,18.43,19.09,3.53,20.53,.66,22.55,4]]
  for(const [level,[r,y,sill,e,h,neck,ridge,n]] of tiers.entries()){
    const ledge=level?r+.29:5.13
    if(level){
      square(r+.23,y,sill,lime,42,3)
      square(r+.27,y+.16,y+.24,white,42,3)
    }
    square(ledge,sill-.14,sill+.05,level?white:timber,level?42:30,5)
    square(ledge-.05,sill+.05,sill+.21,timber,28,Math.round(ledge*3))
    const f=(e-r)/(e-neck)
    const ceiling=h+(ridge-h)*f*(.66+.34*f)-.055
    square(r,sill+.21,ceiling,lime,42,n/2)
    const width=2*r/n
    for(const {at,wall,box} of sides){
      for(let j=0;j<n;j++){
        const u=-r+(j+.5)*width
        if(j%3!==0 || n===4){
          wall(u-width*.41,u+width*.41,r+.035,sill+.26,h+.95,0xb69d90,29,1,2)
          if(detail) box(u,r+.09,width*.93,.15,sill+.21,.1,dark,30)
        }
        if(detail){
          box(u-width/2,r+.065,.11,.13,sill+.21,h-sill+.78,timber,27)
          const a=at(u,ledge-.13), b=at(u*1.19,e-.52)
          batch.beam(a,b,sill+.25,h+.29,.21,0xd3b09b,27)
          const offset=.135
          batch.quad([[at(u-offset,ledge),sill+.16],[at(u+offset,ledge),sill+.16],
            [at(u*1.19+offset,e-.42),h+.12],[at(u*1.19-offset,e-.42),h+.12]],white,27,1,2)
        }
      }
      if(detail){
        const teeth=Math.round(ledge*6)
        for(let k=0;k<teeth;k++)
          box(ledge*((2*k+1)/teeth-1),ledge-.055,.105,.16,sill-.27,.15,timber,30)
        batch.beam(at(ledge-.16,ledge-.16),at(e-.44,e-.44),sill+.3,h+.31,.24,timber,27)
      }
      // Hip surfaces follow a shallow concave section. Only the ends curl up.
      const roof=(u,t,dy=0)=>{
        const radius=e+(neck-e)*t
        return [at(radius*u,radius),h+(ridge-h)*t*(.66+.34*t)+
          .19*Math.pow(Math.abs(u),12)*(1-t)+dy]
      }
      const cuts=detail?[-1,-.95,-.86,-.64,0,.64,.86,.95,1]:[-1,-.82,.82,1]
      const rows=detail?4:1
      for(let k=1;k<cuts.length;k++){
        const a=cuts[k-1], b=cuts[k], span=e*(b-a)
        for(let j=0;j<rows;j++){
          const t=j/rows,v=(j+1)/rows
          batch.quad([roof(a,t,-.15),roof(b,t,-.15),roof(b,v,-.15),roof(a,v,-.15)],dark,30,span/1.5,1)
          for(const [u,f] of [[a,t],[b,t],[b,v],[b,v],[a,v],[a,t]]){
            const [p,z]=roof(u,f)
            batch.vert(p,z,0xc19881,58,u*(e+(neck-e)*f)/2.45,(1-f)*(e-neck)/2.35)
          }
        }
        batch.quad([roof(a,0,-.15),roof(b,0,-.15),roof(b,0),roof(a,0)],timber,30,span,.25)
      }
      if(detail){
        for(let j=0;j<rows;j++){
          const [p,z]=roof(1,j/rows,.095),[q,w]=roof(1,(j+1)/rows,.095)
          batch.beam(p,q,z,w,.15,0xe6bda3,39)
        }
        for(let j=0;j<2*n;j++){
          const u=(j+.5)/n-1
          const [p,z]=roof(u,0,-.12),[q,w]=roof(u,.58,-.06)
          batch.beam(p,q,z,w,.093,timber,30)
        }
      }
      const folds=detail?Math.round(e*8)*2:6
      function hem(j,bottom){
        const u=2*j/folds-1
        const pleat=detail && j%2 ? .057 : 0
        const drop=bottom ? .46+.032*Math.sin(j*1.7) : .09
        return [at(u*e,e-.055+pleat),roof(u,0)[1]-drop]
      }
      for(let j=0;j<folds;j++)
        batch.quad([hem(j,true),hem(j+1,true),hem(j+1,false),hem(j,false)],detail&&j%2?0xd44f47:0xff7869,42)
    }
  }
  square(.7,22.46,22.65,white,34)
  const profile=detail?[[22.6,.78],[22.82,.78],[22.9,.69],[23.07,.68],[23.23,.56],
    [23.92,.29],[24.35,.16],[24.43,.2],[24.55,.09],[24.66,.13],[24.79,.08],[25,0]]:
    [[22.6,.78],[23.06,.68],[24.45,.15],[25,0]]
  for(let i=1;i<profile.length;i++){
    const [y,r]=profile[i-1],[t,s]=profile[i]
    batch.drum(cx,cz,y,r,t-y,y<24.4?white:0xffd291,y<24.4?42:32,s,detail?16:8)
  }
  return true
}
