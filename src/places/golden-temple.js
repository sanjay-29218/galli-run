import {statue as carve,withStatues} from '../statues.js'
// Local +z points out through the lion gate. Shared Newar roof and masonry
// geometry for the two neighbouring Patan courts.
const gold=0xeab74e,bronze=0xbd8951,wood=0xd6b59b,stone=0xccc7bc,brick=0xeebea5
const signs=[-1,1]
export function precinct(x,z,a){
  const c=Math.cos(a),s=Math.sin(a),solids=[],steps=[]
  function frame(u,v,r=0){
    const t=a+r,C=Math.cos(t),S=Math.sin(t),X=x+c*u-s*v,Z=z+s*u+c*v
    return Object.assign((i,j)=>[X+C*i-S*j,Z+S*i+C*j],{a:t})
  }
  const p=frame(0,0)
  const rect=(u,v,w,d)=>[p(u-w/2,v-d/2),p(u+w/2,v-d/2),p(u+w/2,v+d/2),p(u-w/2,v+d/2)]
  const block=(...args)=>solids.push(rect(...args))
  function floor(X,Z){
    const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s
    let h=null
    for(const [i,j,w,d,y] of steps)if(Math.abs(u-i)<=w/2&&Math.abs(v-j)<=d/2)h=Math.max(h,y)
    return h
  }
  function tools(b,detail){
    function box(f,u,v,w,d,y,h,col,id,top=id,k=1){
      b.box(...f(u,v),w,d,y,h,col,f.a,id,top,k)
    }
    function masonry(u,v,w,d,y,h,col,id,top=id){
      const ring=rect(u,v,w,d)
      for(let i=0;i<4;i++)b.wall(ring[i],ring[(i+1)%4],y,y+h,col,id,(i%2?d:w)/2,h/2)
      b.flat(ring,y+h,col,top,undefined,2)
    }
    for(const [u,v,w,d,y,col,id] of steps)if(detail||y>.4)masonry(u,v,w,d,.01,y-.01,col,id)
    function crown(u,v,y,k){
      const profile=detail?[[.5,0],[.55,.12],[.35,.17],[.24,.38],[.41,.56],[.38,.78],[.16,1],[.35,1.12],[.12,1.21],[.06,1.65],[.15,1.75],[0,2.1]]:[[.46,0],[.3,.84],[0,2.1]]
      b.lathe(...p(u,v),profile.map(([r,h])=>[r*k,y+h*k]),gold,56,detail?12:6)
    }
    // Hip rafters sweep down to a shallow lip, with the four corners lifted.
    function roof(u,v,w,d,y,rise,neck,wall,id,col,panels=10){
      const gilded=id===56, n=detail?panels:2, m=detail?4:2
      for(let j=0;j<4;j++){
        const f=frame(u,v,j*Math.PI/2),W=(j%2?d:w)/2,D=(j%2?w:d)/2
        function pt(t,r){
          const inset=(Math.min(W,D)-neck)*r
          return [f(t*(W-inset),D-inset),y+rise*(.37*r+.63*r*r)+Math.pow(t,6)*(1-r)*Math.min(.39,D*.09)]
        }
        for(let i=0;i<n;i++){
          const t=i*2/n-1,T=(i+1)*2/n-1
          const [l,h]=pt(t,0),[q,H]=pt(T,0)
          b.quad([[l,h-.17],[q,H-.17],[q,H],[l,h]],gilded?gold:wood,28)
          for(let k=0;k<m;k++){
            const r=k/m,R=(k+1)/m,L=pt(t,r),U=pt(t,R)
            b.quad([L,pt(T,r),pt(T,R),U],col,id,2*W/n/(gilded?1:2),(Math.min(W,D)-neck)/m/2,i*2*W/n/(gilded?1:2),-k*(Math.min(W,D)-neck)/m/2)
            if(detail&&(i===0||gilded))b.beam(L[0],U[0],L[1]+.065,U[1]+.065,i===0?.14:.06,gilded?gold:bronze,56)
          }
          if(detail){
            b.beam(l,q,h-.16,H-.16,.11,wood,30)
            if(gilded){
              b.drum(...l,h-.42,.075,.19,bronze,56,.025,5)
              b.drum(...l,h-.25,.014,.14,bronze,56,.014,4)
            }
          }
        }
        if(detail&&wall){
          const count=Math.ceil(wall*2/.69)
          for(let i=0;i<=count;i++){
            const t=i*2/count-1
            b.beam(f(t*wall,wall-.05),f(t*(W-.32),D-.33),y-Math.min(1.65,D*.46),y+.07,.19,wood,27)
          }
        }
      }
      b.flat(rect(u,v,w-.22,d-.22),y-.12,wood,30,undefined,1.4)
      const inset=Math.min(w,d)-2*neck
      b.flat(rect(u,v,w-inset,d-inset),y+rise,col,id,undefined,1)
    }
    function lamp(u,v,y){
      b.lathe(...p(u,v),[[.22,y],[.18,y+.12],[.05,y+.22],[.05,y+.8],[.14,y+.88],[.09,y+.98],[.26,y+1.04],[.29,y+1.11],[0,y+1.11]],bronze,56,9)
      b.drum(...p(u,v),y+1.11,.054,.16,0xffcb65,89,0,6)
    }
    return {box,masonry,roof,crown,lamp}
  }
  return {p,frame,block,steps,solids,floor,tools}
}

const site=precinct(1538.79,3410.47,-.961),{p,frame,block,steps,solids,floor}=site
const wings=[]
function wing(x,z,w,d,h){
  wings.push([x,z,w,d,h])
}
for(const s of signs){
  wing(s*10,0,5.6,25,7.3)
  wing(s*4.2,9.65,6,5.7,7.2)
  wing(s*6,-9.65,2.4,5.7,7.2)
  block(s*6.2,0,.34,11.32)
  block(s*1.93,13.46,1.06,1.86)
  block(s*2.25,-5.99,1.05,1.28)
  steps.push([s*6.2,0,2,13.6,.52,stone,54],[s*5.1,0,.36,13.6,.3,stone,54])
}
// The mapped circumambulation passes under all four upper galleries.
// Leave a second opening in the north wall at the side street.
const walls=[[-5.55,-11.2,9.3,2.6],[7.05,-11.2,6.3,2.6]]
for(const s of signs){
  walls.push([s*11.5,0,2.6,25],[s*5.7,11.25,9,2.5])
  for(const v of [-6.85,-3.4,0,3.4,6.85])walls.push([s*7.25,v,.32,.32])
}
for(const wall of walls)block(...wall)
block(0,.52,3.44,3.44)
steps.push([0,1.5,25.6,28,.093,0xe0d5c9,54],[0,10.75,3,8,.255,stone,54],[0,11.1,2.6,6.5,.39,stone,54],[0,11.18,2.2,5.54,.52,stone,54],
  [0,.52,4.5,4.5,.31,stone,54],[0,.52,4.04,4.04,.53,bronze,56],
  [0,-6,9.8,2,.31,stone,54],[0,-6.2,9.8,1.64,.53,stone,54])
function* draw(b,detail){
  const {box,masonry,roof,crown,lamp}=site.tools(b,detail)
  for(const [x,z,w,d] of walls){
    masonry(x,z,w,d,.09,3.45,w<1?wood:brick,w<1?27:59)
    if(!detail)continue
    if(w<1)box(p,x,z,.56,.56,3.21,.33,wood,28)
    else{
      // Carved lattice bays and a stone dado facing the passage.
      const long=d>w,f=frame(x,z,long?Math.sign(x)*Math.PI/2:z>0?Math.PI:0)
      const span=long?d:w,depth=(long?w:d)/2,n=Math.round(span/2.6)
      box(f,0,depth,span,.13,.1,.45,stone,53)
      box(f,0,depth,span,.17,3.1,.23,wood,28)
      for(let i=0;i<n;i++){
        const u=span*((i+.5)/n-.5)
        box(f,u,depth+.03,1.47,.12,1.17,1.31,wood,29)
        for(const y of [1.05,2.48])box(f,u,depth+.1,1.77,.24,y,.14,wood,27)
      }
    }
  }
  if(detail){
    // Continue the carved brick bays around the street side. The two
    // sections of the north facade stop at the mapped side entrance.
    function frontage(f,w){
      b.wall(f(-w/2,.035),f(w/2,.035),.48,3.54,0xe1c3ac,0,Math.round(w/3.5),1)
      box(f,0,0,w,.15,.1,.38,stone,53)
      box(f,0,.04,w,.19,3.28,.18,wood,27)
    }
    for(const s of signs){
      frontage(frame(s*7,12.5),11.6)
      frontage(frame(s*12.8,0,-s*Math.PI/2),25)
      // Panel only the returns beyond the crossing inside the gallery.
      for(const [x,z,d] of [[s*1.2,11.25,2.5],[1.5+s*2.4,-11.2,2.6]]){
        const f=frame(x,z,s*Math.PI/2)
        b.wall(f(-d/2,.026),f(d/2,.026),.49,3.5,0xd8b09a,4,1,1)
        for(const h of [.54,3.18])box(f,0,.03,d,.13,h,.18,wood,27)
        for(const u of [-1,1])box(f,u*(d/2-.09),.03,.16,.15,.5,2.8,wood,27)
      }
    }
    frontage(frame(-6.85,-12.5,Math.PI),11.9)
    frontage(frame(8.35,-12.5,Math.PI),8.9)
  }
  for(const [x,z,w,d,h] of wings){
    b.flat([p(x-w/2,z-d/2),p(x+w/2,z-d/2),p(x+w/2,z+d/2),p(x-w/2,z+d/2)],3.53,wood,30)
    masonry(x,z,w,d,3.54,h-3.54,brick,59,58)
    roof(x,z,w+1.36,d+1.36,h,1.5,.13,0,58,0xc7b8ae)
    if(detail)for(let j=0;j<4;j++){
      const f=frame(x,z,j*Math.PI/2),W=j%2?d:w,D=(j%2?w:d)/2
      b.wall(f(-W/2,D+.025),f(W/2,D+.025),3.54,h,0xe1c3ac,0,Math.ceil(W/3.6),1)
      for(const y of [3.54,6.97])box(f,0,D,W+.16,.36,y,.23,wood,30)
    }
  }
  // Open tunnel, with an upper chamber spanning it.
  masonry(0,9.65,2.4,5.7,3.52,3.74,brick,59)
  roof(0,9.65,3.6,7,7.27,1.07,.15,0,58,brick)
  for(const s of signs)masonry(1.94*s,12.62,1.5,.58,.1,3.81,0x898786,53)
  masonry(0,12.62,5.4,.58,3.51,.68,0x999697,53)
  roof(0,12.56,6,2.1,4.18,.75,.08,0,54,0xa7a6a1)
  crown(0,12.56,4.88,.42)
  b.flat([p(-4.8,-12.5),p(4.8,-12.5),p(4.8,-6.8),p(-4.8,-6.8)],3.49,wood,30)
  for(const [i,w,y,h,r] of [[0,12.7,4.53,2.55,3.9],[1,9.5,8.01,2.1,2.68],[2,7.2,10.98,1.92,.32]]){
    const half=[4.8,3.8,2.6][i],d=i?half*2:5.7
    masonry(0,-9.65,half*2,d,i?[0,6.82,9.84][i]:3.5,i?1.34:1.09,wood,29)
    roof(0,-9.65,w,i?w:9.8,y,h,r,Math.min(half,d/2),56,gold,7)
  }
  crown(0,-9.65,12.9,1.05)
  masonry(0,.52,3.44,3.44,.53,2.4,wood,31)
  roof(0,.52,5,5,2.99,1.04,1,1.7,56,gold,6)
  roof(0,.52,2.26,2.26,4.1,.82,.28,0,56,bronze,6)
  crown(0,.52,4.9,.79)
  if(!detail)return
  b.flat([p(-1.2,6.8),p(1.2,6.8),p(1.2,12.5),p(-1.2,12.5)],3.51,wood,30)
  yield
  // Stone archivolts. Each fillet returns into the passage. The inner
  // arch faces the court, with its relief on the opposite side.
  for(const side of signs){
    const g=side>0?frame(0,13):frame(0,6.66,Math.PI)
    const ash=0x9c9992,shadow=0x514c47
    const arc=(i,r,z)=>[g((1.28+r)*Math.cos(i*Math.PI/28),z),2.58+(1.09+r)*Math.sin(i*Math.PI/28)]
    const profile=[[-.14,-.16],[-.14,.14],[-.1,.19],[-.065,.19],[-.04,.13],[.27,.13],[.3,.18],[.34,.18],[.36,-.15]]
    for(let i=0;i<28;i++)for(let k=1;k<profile.length;k++){
      const a=profile[k-1],c=profile[k]
      b.quad([arc(i,...a),arc(i+1,...a),arc(i+1,...c),arc(i,...c)],k===5?shadow:ash,54,.15,.18)
    }
    for(const s of signs){
      const x=s*1.36
      box(g,x,0,.38,.34,.25,2.33,ash,54)
      for(const u of [-.125,0,.125])box(g,x+u,.175,.058,.055,.64,1.79,stone,54)
      for(const [y,w,h] of [[.26,.52,.26],[.52,.46,.13],[1.46,.4,.06],[2.38,.44,.09],[2.47,.53,.14]])box(g,x,0,w,w,y,h,ash,54)
      box(g,s*1.94,.012,.62,.09,2.69,.92,shadow,54)
      box(g,s*1.94,.09,.67,.38,2.61,.1,ash,54)
      carve(b,'buddha',g(s*1.94,.12),2.71,g.a,.37,stone,54,2,true)
    }
    for(let i=2;i<=26;i+=4){
      const [q,h]=arc(i,.098,.165),mask=i===14
      carve(b,mask?'mask':'buddha',q,h-(mask?.55:.176),g.a,mask?.34:.207,stone,54,2,true)
    }
  }
  yield
  for(let j=0;j<4;j++){
    const f=frame(0,.52,j*Math.PI/2)
    for(let i=-2;i<=2;i++){
      box(f,i*.81,1.74,.135,.14,.56,2.23,bronze,27)
      box(f,i*.81,1.75,.19,.19,.61,.29,gold,56)
    }
    for(const y of [.57,.85,2.48,2.69])box(f,0,1.76,3.62,.14,y,.14,gold,28)
    box(f,0,1.74,1.36,.06,1,1.36,gold,32)
  }
  b.wall(p(-4.8,-6.74),p(4.8,-6.74),.53,4.38,gold,32,6,3)
  for(const i of [-3,0,3]){
    for(let j=0;j<12;j++){
      const a=j*Math.PI/12,A=(j+1)*Math.PI/12
      b.beam(p(i+1.01*Math.cos(a),-6.26),p(i+1.01*Math.cos(A),-6.26),3.26+.72*Math.sin(a),3.26+.72*Math.sin(A),.134,gold,56)
    }
    box(p,i,-6.6,1.74,.2,.54,2.49,wood,31)
    for(const s of signs)box(p,i+s*.91,-6.45,.18,.27,.53,2.59,gold,27)
    box(p,i,-6.45,2.23,.32,3,.28,gold,28)
  }
  for(const s of signs){
    // Pataka pass over the three eaves, ending in separate leaf tips.
    for(const dx of [-.12,.12]){
      const x=s*1.55+dx
      for(const [z,y,Z,Y] of [[-6,11.1,-4.77,8.05],[-4.77,8.05,-4.55,4.52],[-4.55,4.52,-4.55,2.64]])
        b.wall(p(x-.095,z),p(x+.095,z),y,Y,gold,28,1,4,p(x-.095,Z),p(x+.095,Z))
      b.drum(...p(x,-4.55),2.36,.014,.28,gold,56,.14,6)
    }
    for(const y of [.7,1.34,3.44,6.82])box(p,s*6.2,0,.13,13.6,y,.12,bronze,56)
    for(let i=-5;i<=5;i++){
      const z=i*1.11
      box(p,s*6.2,z,.18,.18,.53,6.64,wood,27)
      box(p,s*6.2,z,.29,.29,3.15,.25,bronze,28)
      b.beam(p(s*6.21,z),p(s*5.58,z),5.91,6.99,.12,wood,27)
      if(i===5)continue
      for(const t of [.29,.82]){
        const q=p(s*6.2,z+t)
        b.drum(...q,.84,.192,.39,gold,32,.192,9)
        for(const y of [.82,.99,1.22])b.drum(...q,y,.207,.04,gold,28,.207,8)
        b.drum(...q,.8,.03,.55,wood,56,.03,3)
      }
    }
    box(p,s*6.66,0,1.28,13.6,3.37,.18,wood,30)
    roof(s*6.86,0,2.7,14,6.9,.62,.1,0,58,brick)
    for(const z of [-4.8,-3.6,-2.4,-1.2,0,1.2,2.4,3.79,5.15])lamp(s*4.69,z,.1)
    // Carved gate lions and paired brass elephants at the cella.
    for(const lion of [true,false]){
      const x=s*(lion?1.93:2.25),z=lion?13.46:-6.04,col=lion?0xbbb9ab:bronze,id=lion?54:56
      box(p,x,z,1.06,1.85,.1,.52,stone,53)
      box(p,x,z,1.12,1.89,.62,.12,stone,54)
      carve(b,lion?(s<0?'singha':'singhini'):'elephant',p(x,z),.74,p.a,.78,col,lion?53:id,1)
    }
    for(const z of [-1.94,2.98]){
      const x=s*2.46
      b.drum(...p(x,z),3.35,.021,.05,bronze,56,.021,5)
      b.blob(...p(x,z),3.43,.088,.091,.17,bronze,56,7,p.a)
      b.blob(...p(x,z+.12),3.54,.068,.076,.073,gold,56,7)
      b.beam(p(x,z+.14),p(x,z+.27),3.55,3.52,.035,gold,56)
    }
  }
}
export const goldenTemple={name:'Golden Temple',ne:'हिरण्यवर्ण महाविहार',at:p(0,0),radius:23,ids:[4624856,330027020],
  stops:[[...p(0,18.8),'Lion gate'],[...p(3.87,5.36),'Golden courtyard']],solids,floor,draw:withStatues(draw),
  trees:signs.flatMap(s=>[[...p(s*3.26,13.32),'shrub',.85,.09],[...p(s*3.73,-5.7),'marigold',1,.53]])}
