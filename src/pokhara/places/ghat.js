// Barahi Ghat on the upper landing. Different parts of the shore were
// photographed in different years. See docs/lakeside-path.md for provenance.
import {inside,rect} from './site.js'
import {frame,craft,pi,signs,hash,dim,rod,text,someone} from './lakeside-kit.js'
import {seat} from './walk.js'
import {path} from '../life/places.js'

const W=pi/2,iron=0x41474d,aluminium=0xb2babc,green=0x287452,ivory=0xeae6dc
const pink=0xe2a6a2,blue=0x5c95ad,red=0xb53c2e
export const H=.64,Q=.35
// Fewa Boat Association ground (way 120289282). West and north edges
// coincide with the water. Heights are estimated. The concrete is low at
// the boats and climbs in two shallow steps to the flagstone plaza.
const ground=[[-1304.4,157.9],[-1278.7,159],[-1260.4,159.4],[-1261.1,171.9],[-1262.9,194.4],
  [-1294.1,196.5],[-1303.8,196.4],[-1304.9,187.1]]
const across=(x,i,j)=>{
  const [a,b]=ground[i],[u,v]=ground[j]
  return b+(x-a)*(v-b)/(u-a)
}
const north=x=>x< -1278.7?across(x,0,1):across(x,1,2)
const south=x=>x< -1294.1?across(x,6,5):across(x,5,4)
const shore=z=>z<187.1?-1304.4-.5*(z-157.9)/29.2:-1304.9+1.1*(z-187.1)/9.3
const lip=-1301.53,steps=[[-1300.73,Q],[-1299.94,.49]],foot=-1276.3,end=-1271.6
const level=(x,z)=>{
  if(x<lip)return .048+(Q-.048)*(x-shore(z))/(lip-shore(z))
  for(const [u,y] of steps)if(x<u)return y
  return H-(H-.075)*Math.min(1,Math.max(0,(x-foot)/(end-foot)))
}
// Two return treads on the dry sides. At the west front the landing
// itself is stepped, and the north wall beyond x=-1278.7 is in the lake.
const returns=[[north,-1,[-1278.7,foot,end]],[south,1,[steps[0][0],steps[1][0],-1294.1,foot,end]]]
const tread=(x,i)=>level(Math.max(x,steps[1][0]))*(2-i)/3
// Old turning ground, beside rather than on motor way 44789653. A rounded
// platform can be climbed from either end, including between the benches.
const islands=[[-1261.3,187.76,3.28,2.27,-.12],[-1249.3,187.44,2.94,2.26,1.44],[-1258.2,196.23,2.78,2.19,-.11]]
const ledges=[[0,.22],[.34,.43],[.67,.64]]
const benches=[[0,-1.2,-1.01,pi],[0,-1.12,1.02,0],[1,-1.26,.85,0],[2,1.48,-.86,pi]]
export function ghatLevel(x,z){
  if(Math.abs(x+1282.25)<4.85&&Math.abs(z-191.87)<2.63)return H+.18
  if(x>-1269&&z>180)for(const [u,v,l,r,a] of islands){
    const dx=x-u,dz=z-v,C=Math.cos(a),S=Math.sin(a)
    const d=Math.hypot(Math.max(0,Math.abs(dx*C+dz*S)-l),dz*C-dx*S)
    for(let i=ledges.length-1;i>=0;i--)if(d<r-ledges[i][0])return ledges[i][1]
  }
  if(inside(ground,x,z))return level(x,z)
  for(const [line,side,xs] of returns)if(x>=xs[0]&&x<end){
    const d=(z-line(x))*side
    if(d>=0&&d<.88)return tread(x,d<.44?0:1)
  }
  return null
}
function paving(b,near){
  const concrete=0xd7d4ca,floor=48.25
  // Split at each change in waterline and paving height. Keep the upper
  // plaza flat at the ticket window, then meet the motor lane at grade.
  const xs=[steps[1][0],-1294.1,-1278.7,foot,end,-1262.9]
  for(let i=1;i<xs.length;i++){
    const x=xs[i-1],u=xs[i],a=level(x),e=level(u)
    const pts=[[x,north(x)],[u,north(u)],[u,south(u)],[x,south(x)]]
    if(a===e)b.flat(pts,a,0xbbbdbb,54,undefined,1.81)
    else b.quad([[pts[0],a],[pts[1],e],[pts[2],e],[pts[3],a]],0xb7babb,43,3,14)
    for(const [p,q,h,k] of [[pts[0],pts[1],a,e],[pts[3],pts[2],a,e]])
      b.quad([[p,-.1],[q,-.1],[q,k],[p,h]],0xa29f95,53,(u-x)/1.6,.56)
  }
  b.flat([[-1262.9,north(-1262.9)],...ground.slice(2,5)],.075,0xbbbdbb,54,undefined,1.81)
  // Long worn flags in staggered courses between the queue and the red
  // lamps. Their joints meet the narrow strip down to the ferry.
  if(near&&globalThis.galliLevel===1){
    // Painted on one sheet instead (flags.js).
    b.flags=true
    b.flat([[steps[1][0],166],[-1282.8,166],[-1282.8,189],[steps[1][0],189]],H+.004,0xc6c2ba,48.4,undefined,1.43)
  }else if(near&&globalThis.galliLevel!==0)for(let i=0;i<35;i++){
    const x=steps[1][0]+i*.49
    for(let z=166;z<189;){
      const e=Math.min(189,z+(z===166&&i%2?.54:.86+.31*hash(x*3+z)))
      if(e-z>.08&&!(z>182.32&&e<183.88)){
        const c=dim(0xc6c2ba,.84+.27*hash(x-z*9))
        b.flat([[x,z],[x+.478,z],[x+.478,e-.012],[x,e-.012]],H+.004,c,floor,undefined,1.43)
      }
      z=e
    }
  }
  for(const [line,side,xs] of returns)for(let i=1;i<xs.length;i++){
    const a=xs[i-1],e=xs[i]
    const at=(x,k)=>[x,line(x)+side*k*.44]
    for(const k of [0,1]){
      const p=at(a,k+1),q=at(e,k+1),y=tread(a,k),v=tread(e,k)
      b.quad([[at(a,k),y],[at(e,k),v],[q,v],[p,y]],0xb9b4aa,43,(e-a)/1.8,.26)
      b.quad([[p,0],[q,0],[q,v],[p,y]],0x898781,49,(e-a)/1.8,.12)
      if(i===1)b.wall(at(a,k),p,0,y,0x898781,49)
    }
  }
  // The apron rises to the first level tread. Cut a shallow joint at
  // the change of pitch so the lighting break reads as a concrete edge.
  const joint=near?.016:0,top=lip-joint,rim=Q-joint*.1
  if(near)for(const s of signs){
    const side=lip+s*joint,y=s<0?rim:Q
    b.quad([[[side,north(side)],y],[[side,south(side)],y],
      [[lip,south(lip)],Q-.012],[[lip,north(lip)],Q-.012]],0x696962,43)
  }
  let x=lip+joint
  for(const [u,y] of steps){
    b.flat([[x,north(x)],[x,south(x)],[u,south(u)],[u,north(u)]],y,concrete,floor,undefined,1.73)
    b.wall([u,north(u)],[u,south(u)],y,u===steps[0][0]?.49:H,0x898781,49,20,.1)
    for(const z of [north,south])b.wall([x,z(x)],[u,z(u)],-.15,y,0xa39d96,49)
    x=u
  }
  for(const [a,e] of [[157.9,187.1],[187.1,196.4]]){
    const n=near?Math.round((e-a)/2.2):1
    for(let j=0;j<n;j++){
      const z=a+(e-a)*j/n,v=a+(e-a)*(j+1)/n
      const right=t=>[[top,t===157.9?north(top):t===196.4?south(top):t],rim]
      const left=t=>[[shore(t),t],.048]
      // The existing worn concrete floor scan, darkened at the water.
      const meet=(t,d)=>[[shore(t)+d*(top-shore(t)),t+(right(t)[0][1]-t)*d],.048+d*(rim-.048)]
      const k=.069+.041*hash(z),h=.069+.041*hash(v)
      const c=dim(concrete,.95+.08*hash(z))
      b.quad([left(z),left(v),meet(v,h),meet(z,k)],dim(c,.69),floor,(v-z)/1.73,.17)
      b.quad([meet(z,k),meet(v,h),right(v),right(z)],c,floor,(v-z)/1.73,1.6,hash(z),hash(v))
      b.wall(left(z)[0],left(v)[0],-.34,.048,0x696d67,49,(v-z)/1.7,.3)
      if(near&&j){
        const [p,h]=left(z),[q,k]=right(z)
        b.beam(p,q,h+.003,k+.003,.013,0x777970,49)
      }
    }
  }
  // The concrete crossing follows way 1237826956 all the way to the
  // ferry node. Leave the two treads themselves exposed at the water end.
  const [X,Z]=path.at(-1),[x0,z0]=path.at(-2)
  const z=x=>Z+(X-x)*(183.83-Z)/(X+1302.34)
  const east=t=>X+(x0-X)*(t-Z)/(z0-Z)
  // The final leg passes the blue office. Set the short courses in the
  // turning ground, then turn west exactly at the mapped junction.
  b.flat([[east(159)-1.17,159],[east(159)+1.17,159],[X+1.17,Z+.99],[X-1.17,Z+.99]],.079,0xb6b6ae,54,undefined,2.1)
  if(near)for(const s of signs){
    for(let v=159;v<Z-.997;v+=.4){
      const e=Math.min(Z-.99,v+.385)
      b.flat([[east(v)+s*.9,v],[east(v)+s*1.17,v],[east(e)+s*1.17,e],[east(e)+s*.9,e]],.086,dim(0xc3c0b5,.92+.16*hash(v)),43)
    }
  }
  for(const [a,e] of [[X+1.17,end],[end,foot],[foot,steps[1][0]]]){
    const n=near?Math.ceil((a-e)/1.95):1
    const row=x=>signs.map(s=>[[x,z(x)+s*.99],level(x)+.013])
    for(let j=0;j<n;j++){
      const [p,q]=row(a+(e-a)*j/n),[r,s]=row(a+(e-a)*(j+1)/n)
      // Worn cast concrete with narrow expansion joints.
      b.quad([p,q,s,r],dim(concrete,.95+.08*hash(a+j)),floor,1.14,(a-e)/(1.73*n),hash(a+j))
      if(near&&j)b.beam(p[0],q[0],p[1]+.003,q[1]+.003,.012,0x78766f,49)
    }
  }
}

const booth=frame(-1293.99,190.84,pi),porch=frame(-1282.25,191.87,pi)
const fare=frame(-1289.1,188.63,pi+.056),shade=frame(-1281.38,174.92,.02)
const tower=frame(-1291.6,164.1,W)
function ticket(b,near){
  // Barred window and side, low pink dado, corrugated eave. The dark gable
  // gives the clerk shade even at midday. Both scripts are on the fascia.
  const {box,panel,line}=craft(b,booth),D=1.46,w=1.89
  box(0,0,4.02,3.26,H,.14,0xaba395,49)
  box(0,0,3.78,D*2,H+.14,.92,pink,51)
  box(0,-1.36,3.78,.2,H+.9,1.59,pink,51)
  box(-1.81,0,.17,2.91,H+.9,1.59,pink,51)
  box(0,0,3.85,3.09,H+2.37,.12,iron,50)
  box(0,D+.09,3.92,.28,H+1,.072,0xf2d6c8,49)
  for(const s of signs){
    box(w*s,D-.01,.09,.1,H+.9,1.6,iron,56)
    const roof=(u,v)=>[booth(s*u,v),H+3.27-.33*u]
    const n=near?9:1
    for(let i=0;i<n;i++){
      const a=2.51*i/n,e=2.51*(i+1)/n
      b.quad([roof(a,2.51),roof(e,2.51),roof(e,-1.73),roof(a,-1.73)],dim(0x67757a,.87+.18*hash(i)),57,1,2.7)
    }
    line(0,2.52,H+3.3,s*2.52,2.52,H+2.47,.076,0x929999)
    line(s*w,D,H+1.92,s*2.34,2.35,H+2.45,.05,iron)
    box(s*2.46,.4,.09,4.24,H+2.37,.13,iron,56)
    const v=s>0?2.46:-1.7
    b.quad([[booth(-2.46,v),H+2.43],[booth(2.46,v),H+2.43],[booth(.05,v),H+3.27],[booth(-.05,v),H+3.27]],0x242d30,50)
  }
  box(0,2.43,4.5,.09,H+2.08,.4,0x252d31,50)
  if(!near)return
  // The inside of the booth is visible through the lattice.
  panel(0,-1.24,3.42,H+1.1,1.26,0x604a40)
  panel(-.62,-1.226,1.22,H+1.26,.93,0xf1ddba)
  box(0,-.1,1.76,.51,H+1,.09,0x76533d,30)
  box(-.42,-.1,.51,.09,H+1.15,.32,0x28363b,50)
  box(-.42,-.1,.06,.09,H+1.05,.16,iron,50)
  box(0,.45,1.45,.08,H+2.31,.05,0xffefb0,89)
  for(const [f,n,l] of [[frame(...booth(0,D),pi),18,w],[frame(...booth(w,0),W),14,D]]){
    const g=craft(b,f)
    for(let i=0;i<=n;i++){
      const u=l*(2*i/n-1)
      g.box(u,0,.027,.031,H+(n===18&&Math.abs(u)<.52?1.48:1.05),n===18&&Math.abs(u)<.52?.91:1.34,ivory,56)
    }
    for(let j=0;j<6;j++)g.box(0,0,l*2,.038,H+1.05+.26*j,j%2?.036:.05,ivory,56)
    g.box(0,0,.057,.054,H+1.46,.91,ivory,56)
  }
  panel(0,D+.015,1.85,H+.41,.4,0xe5c5aa)
  for(const s of signs)panel(.41*s,D+.026,.68,H+.58,.048,red)
  text(b,booth,'टिकट घर',0,2.49,H+2.71,1.39,ivory)
  text(b,booth,'TICKET COUNTER',0,2.51,H+2.31,3.08,ivory)
  // Twin tariff boards. Use the two header scripts and coloured rows,
  // without treating the historical fares as current.
  const g=craft(b,fare)
  for(const i of signs){
    const u=i*1.087
    g.box(u,0,2.14,.07,H+.39,2.42,ivory,50)
    for(const s of signs)g.box(u+.88*s,-.08,.057,.06,H,2.76,iron,56)
    g.panel(u,.04,2.14,H+2.42,.39,0x304779)
    text(b,fare,i<0?'फेवा डुङ्गा संघ':'Fewa Boat Association',u,.048,H+2.6,1.76,ivory)
    g.panel(u,.045,1.21,H+2.12,.136,red)
    for(let j=0;j<11;j++){
      const y=H+.49+.141*j
      g.panel(u,.04,2.07,y,.128,j%2?0xb03536:0x334c81)
      for(const s of signs)g.panel(u+.48*s,.047,.42+.38*hash(j+s),y+.045,.026,0xe9d9ba)
    }
  }
}

// Waiting veranda with an open flat roof and green-painted rail.
function waiting(b,near){
  const {box,panel}=craft(b,porch),floor=H+.18,roof=H+3.33
  box(0,0,9.7,5.26,H,.18,0xa5a49e,49)
  box(0,-1.82,9.25,1.45,floor,3.13,pink,51)
  box(0,0,9.78,5.46,roof-.2,.25,pink,51)
  box(0,0,9.88,5.56,roof+.05,.086,0xc6c3ba,49)
  for(const x of [-4.46,-1.48,1.48,4.46]){
    box(x,2.24,.35,.35,floor,1.12,blue,51)
    box(x,2.24,.35,.35,floor+1.12,1.93,pink,51)
    box(x,2.24,.45,.45,roof-.42,.22,pink,51)
    box(x,2.24,.424,.427,floor,.21,0x35688e,51)
  }
  panel(1.56,-1.076,1.85,floor,2.38,0x3b3530)
  panel(-2.19,-1.07,2.26,floor+.9,1.26,0x39464b)
  for(const s of signs){
    box(0,s*2.61,9.46,.062,roof+1.03,.055,green,56)
    box(s*4.72,0,.062,5.28,roof+1.03,.055,green,56)
    box(s*4.52,.32,.36,2.86,floor,.49,blue,51)
    box(s*4.53,.32,.5,2.86,floor+.46,.055,ivory,51)
    for(let i=0;i<=8;i++)box((i-4)*1.18,s*2.61,.053,.053,roof+.1,.93,green,56)
    for(let i=1;i<5;i++)box(s*4.72,(i-2.5)*1.08,.053,.053,roof+.1,.93,green,56)
    if(!near)continue
    box(0,s*2.61,9.46,.046,roof+.35,.04,green,56)
    for(let i=0;i<32;i++)if(i%4)box((i-16)*.295,s*2.61,.023,.023,roof+.36,.69,green,56)
    box(1.56+s*.88,-1.05,.083,.06,floor,2.36,0x67463c,30)
    box(s*2.96,2.24,2.63,.42,floor,.44,blue,51)
    box(s*2.96,2.24,2.63,.47,floor+.44,.06,0xeee7d8,49)
  }
  if(near){
    for(let i=0;i<12;i++)box(-3.28+.195*i,-1.033,.034,.034,floor+.9,1.26,ivory,56)
    box(0,.32,1.43,.085,roof-.23,.06,0xffebbc,89)
  }
}

// Rescue post at node 5040309385. The stair doubles back alongside a
// braced steel frame. A pale overhanging roof shades the glass all round.
function rescue(b,near){
  const {box,line,panel}=craft(b,tower),mint=0x8ab1ac,top=H+5.43
  for(const s of signs)for(const t of signs){
    box(1.05*s,1.15*t,.153,.153,H,5.48,iron,56)
    box(1.05*s,1.15*t,.42,.42,H,.36,0xb6b3a9,49)
    for(let i=0;i<2;i++){
      const y=H+i*2.71
      line(1.05*s,1.15*t,y,-1.05*s,1.15*t,y+2.71,.078,iron)
      line(1.05*s,1.15*t,y,1.05*s,-1.15*t,y+2.71,.065,iron)
    }
  }
  box(0,0,3.6,3.46,top-.16,.16,0x426d70,56)
  box(0,0,2.65,2.45,top,1.01,mint,50)
  box(0,0,2.61,2.41,top+1,1.16,0x2f4d55,64)
  box(0,0,2.77,2.54,top+2.15,.14,ivory,56)
  box(0,0,3.72,3.66,top+2.29,.14,0x789999,57)
  // The second flight is outside the upper deck. A short bridge
  // around the cabin, clear of the stair head, meets the door.
  box(-2.77,-3.18,.99,2.36,H+2.56,.17,iron,56)
  box(1.79,-2.38,1.02,1.47,top-.16,.16,iron,56)
  box(1.98,-1.27,.64,1.05,top-.16,.16,iron,56)
  for(const v of [-4.27,-2.1])box(-3.19,v,.087,.087,H,3.64,iron,56)
  box(-3.19,-3.18,.065,2.2,H+3.6,.065,aluminium,56)
  for(const [u,v] of [[1.37,-3.08],[2.26,-3.08],[2.26,-.85],[1.79,-.85]])box(u,v,.058,.058,top,.94,aluminium,56)
  box(1.82,-3.08,.95,.056,top+.92,.056,aluminium,56)
  box(2.26,-1.96,.056,2.26,top+.92,.056,aluminium,56)
  box(0,1.21,2.76,.07,H+3.46,1.72,ivory,50)
  box(0,1.76,3.44,.09,top+.13,.9,0xe2e6df,50)
  for(const s of signs){
    box(1.34*s,0,.065,2.52,top+1,1.19,ivory,56)
    for(const u of [-1.28,0,1.28])box(u,s*1.23,.064,.065,top+1,1.16,ivory,56)
    if(near)for(const y of [top+.43,top+.86]){
      box(s*1.76,s>0?.43:0,.045,s>0?2.56:3.4,y,.041,aluminium,56)
      box(0,s*1.7,3.55,.046,y,.042,aluminium,56)
    }
  }
  for(const [start,end,v,y] of [[1.37,-2.31,-3.81,H],[-2.31,1.37,-2.58,H+2.72]]){
    const l=start-end,n=near?15:1
    for(const s of signs){
      const z=v+.5*s
      line(start,z,y,end,z,y+2.71,.113,aluminium)
      line(start,z,y+.93,end,z,y+3.64,.052,aluminium)
      for(let i=0;i<=n;i+=near?3:1)box(start-l*i/n,z,.044,.044,y+2.71*i/n,.93,aluminium,56)
    }
    if(!near)continue
    for(let i=1;i<=n;i++)box(start-l*(i-.5)/n,v,Math.abs(l)/n+.019,1,y+2.71*i/n-.059,.059,aluminium,56)
  }
  if(!near)return
  // Blue stripes on the emergency information panels. No guessed numbers.
  panel(0,1.26,2.76,H+4.48,.6,0x27518e)
  for(let j=0;j<4;j++){
    panel(0,1.27,1.46+.95*hash(j),H+3.63+j*.223,.065,j===2?green:iron)
    panel(0,1.82,2.93-j*.21,top+.31+j*.173,.046,j===2?blue:iron)
  }
  box(1.25,.91,.43,.1,H+1.86,.07,aluminium,56)
  for(let i=0;i<14;i++){
    const p=a=>[tower(1.46,.58+.33*Math.cos(a)),H+1.62+.33*Math.sin(a)]
    const [q,h]=p(i*pi/7),[r,k]=p((i+1)*pi/7)
    rod(b,q,h,r,k,.063,i%4?0xf55f25:ivory,50,.063,5)
  }
  box(0,1.88,1.45,.14,top+.02,.083,0xfefee9,89)
}

const rows=[-1.52,-.19,1.14],chairs=[-3.08,-2.21,-1.34,-.47,1.36,2.23,3.1]
function awning(b,near){
  const {box}=craft(b,shade)
  for(const s of signs)for(const t of signs)box(s*4.14,t*2.94,.085,.085,H,4.33,green,56)
  const m=near?9:3
  for(let i=0;i<m;i++)for(let j=0;j<m;j++){
    const v=(i,j)=>{
      const u=i/m*2-1,w=j/m*2-1
      return [shade(4.14*u,2.94*w),H+3.54+.39*u*u+.38*w*w+.04*Math.sin(i*5)]
    }
    b.quad([v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1)],j%3?0xe59536:0xe89e42,50)
  }
  if(!near)return
  for(const z of rows)for(const x of chairs){
    const lean=.023*hash(x+z)
    box(x,z,.49,.47,H+.42,.048,green,56)
    for(const s of signs){
      box(x+s*.216,z-.2,.042,.042,H,.95,green,56)
      box(x+s*.216,z+.2,.042,.042,H,.42,green,56)
    }
    if(globalThis.galliLevel===0)box(x,z-.21,.45,.04,H+.55,.39,green,56)
    else for(let j=0;j<4;j++)box(x,z-.219-lean,.45,.045,H+.556+.11*j,.088,green,56)
  }
}

export function* approach(b,near){
  for(const [x,z,l,r,a] of islands){
    const f=frame(x,z,a),n=near?9:4
    for(const [off,h] of ledges){
      const arc=i=>{
        const k=(i%(2*n+2)),s=k<=n?1:-1,t=(k%(n+1))*pi/n
        return f(s*(l+(r-off)*Math.sin(t)),s*(r-off)*Math.cos(t))
      }
      const mid=f(0,0)
      for(let i=0;i<2*n+2;i++){
        const p=arc(i),q=arc(i+1),d=Math.hypot(p[0]-q[0],p[1]-q[1])
        b.wall(p,q,h-.231,near?h-.042:h,dim(0x858585,.96+.08*hash(i)),53,d/.98,.23)
        b.flat([mid,p,q],h,0xbebdb7,43,[0,1,2],2)
        if(near)b.wall(p,q,h-.042,h,0xc6c3b9,49,d,1,p,q)
      }
    }
    if(near)yield
  }
  for(const [i,u,v,a] of benches){
    const [x,z,,,turn]=islands[i],f=frame(x,z,turn)
    seat(b,frame(...f(u,v),turn+a),near,0x343638,iron,.64)
  }
  b.box(-1256.63,188.94,.31,.31,0,.26,0xbab7a9,0,49)
  b.drum(-1256.63,188.94,.21,.117,9.1,aluminium,56,.095,8)
  b.box(-1257.6,199.56,29.88,.43,0,1.54,0x938b7f,-.038,53,49)
  b.box(-1257.6,199.56,29.89,.51,1.53,.11,0xb9b0a7,-.038,49)
}

// The red poles sit in the end blocks of a low seat over the ramp.
// Leave a wide space between the seat and the yellow railing for boarding.
const coping=frame(-1299.41,174.36,W),rail=frame(-1299.7,189.81,W),office=frame(-1264.05,166.74,-.11)
// The short shelter next to the northern moorings, looking into the plaza.
const blueRoof=frame(-1296.61,165.36)
const yellow=0xe4b63a
function edge(b,near){
  const {box}=craft(b,coping)
  box(0,0,8.66,.74,H,.42,0xb2aba0,53)
  box(0,0,8.77,.82,H+.41,.071,0x625a51,49)
  if(near)for(const s of signs){
    for(let j=0;j<3;j++)for(let i=0;i<21;i++){
      const u=.412*(i-10),h=H+.137*j
      b.wall(coping(u-.2,s*.378),coping(u+.2,s*.378),h,h+.127,dim(0xc6c1b6,.85+.26*hash(i+j*9)),49)
    }
  }
  for(const s of signs)box(s*4.06,0,.14,.14,H+.47,4.39,red,50)
  box(0,0,8.25,.14,H+4.83,.16,red,50)
  for(const u of [-3.68,0,3.68]){
    box(u,0,.14,.33,H+4.67,.06,iron,56)
    box(u,.21,.48,.24,H+4.49,.22,iron,56)
    box(u,.218,.41,.23,H+4.477,.04,0xfffae9,89)
  }
  const g=craft(b,rail)
  for(const u of [-2.96,-1.48,0,1.48,2.96]){
    g.box(u,0,.23,.215,H,.98,red,50)
    g.box(u,0,.173,.238,H+.03,.91,yellow,50)
    g.box(u,0,.238,.25,H+.98,.11,red,50,.5)
  }
  for(const h of [.26,.59,.92])g.box(0,0,5.93,.05,H+h,.05,iron,56)
  for(const u of [-1.48,1.48])seat(b,frame(...rail(u,-.99),W),near,yellow,iron,H)
  const h=craft(b,office)
  h.box(0,0,5.7,3.6,.07,2.68,0xb0cbce,51)
  h.box(0,.29,6.27,4.84,2.75,.16,0x45677a,57)
  h.panel(-1.82,1.81,1.22,.09,2.18,0x533d35)
  h.panel(.75,1.82,2.95,.96,1.19,0x304852)
  h.panel(0,1.84,5.74,2.21,.52,iron,50)
  if(near){
    text(b,office,'फेवा डुङ्गा संघ',0,1.863,2.48,2.9,ivory)
    for(let i=0;i<4;i++)h.box(-.72+i*.98,1.83,.074,.09,.95,1.2,ivory,51)
  }
}

function coveredSeats(b,near){
  const {box,line}=craft(b,blueRoof)
  for(const u of [-2.94,0,2.94]){
    box(u,-.4,.092,.092,H,.88,green,56)
    box(u,-.4,.082,.082,H+.88,1.57,ivory,56)
    for(const s of signs)line(u,-.4,H+2.1,u,s*.94,H+2.24,.047,ivory)
  }
  for(const s of signs){
    const A=x=>[blueRoof(x,0),H+2.53],B=x=>[blueRoof(x,s*1.15),H+2.28]
    b.quad([A(-3.17),A(3.17),B(3.17),B(-3.17)],0x387cb2,57,3.5,.83)
    box(0,s*1.15,6.38,.073,H+2.22,.067,0x477e9c,57)
  }
  for(const u of [-1.93,0,1.93])seat(b,frame(...blueRoof(u,0)),near&&globalThis.galliLevel!==0,green,green,H)
}

const trees=[[-1291.71,193.88,'pipal',1.22,H],[-1274.56,168.83,'pipal',1.24,level(-1274.56)],
  [-1271.22,197.55,'camphor',1.12],[-1297.4,205.4,'palm',.91],[-1289.4,199.6,'camphor',.97],
  [-1262.7,161.65,'willow',1.06,.075,4.2]]
for(const [i,[x,z,,,a]] of islands.entries()){
  const f=frame(x,z,a)
  trees.push([...f(i===0?1.61:0,0),i===0?'bare':'pipal',i===0?.88:1.25,.64])
}
const solids=[rect(booth(0,0),3.85,3.04,pi),rect(fare(0,0),4.35,.16,fare.a),rect(blueRoof(0,-.09),6.02,.72),
  rect(porch(0,-1.82),9.25,1.46,pi),rect(coping(0,0),8.74,.78,W),rect(rail(0,0),6.12,.26,W),
  rect(office(0,0),5.7,3.6,office.a),rect([-1256.63,188.94],.27,.27),
  rect([-1257.6,199.56],29.88,.43,-.038),rect(tower(-.47,-3.81),3.82,1.11,W),rect(tower(-3.19,-3.18),.13,2.28,W)]
for(const s of signs){
  solids.push(rect(porch(s*4.49,.52),.4,3.9,pi),rect(porch(s*2.96,2.24),3.25,.48,pi),rect(rail(s*1.48,-.99),1.77,.52,W))
  for(const t of signs)solids.push(rect(tower(s*1.05,t*1.15),.42,.42),rect(shade(s*4.14,t*2.94),.09,.09))
}
for(const z of rows)for(const x of [-1.77,2.23])solids.push(rect(shade(x,z),x<0?3.16:2.28,.53,shade.a))
for(const [i,u,v,a] of benches){
  const [x,z,,,turn]=islands[i]
  solids.push(rect(frame(x,z,turn)(u,v),1.8,.5,a+turn))
}

const visitors=[
  someone(blueRoof,-1.96,0,'read',{seat:.48,level:H,fixed:true,night:true}),
  someone(blueRoof,-.34,0,'phone',{seat:.48,level:H,fixed:true}),
  ...[-2.91,-1.91,.92,1.92,2.84].map((x,i)=>someone(coping,x,0,['phone','listen','talk','read','talk'][i],
    {turn:i===2?pi:0,seat:.48,level:H,fixed:true,night:i!==1})),
  ...[-1.78,-1.06,1.61].map((u,i)=>someone(rail,u,-.99,i?'listen':'talk',{seat:.48,level:H,fixed:true,night:true})),
  someone(shade,-2.21,1.14,'read',{seat:.47,level:H,fixed:true,night:true}),
  someone(shade,1.36,1.14,'talk',{seat:.47,level:H,fixed:true,night:true}),
  someone(shade,2.23,1.14,'listen',{seat:.47,level:H,fixed:true}),
  someone(porch,-3.12,2.24,'phone',{seat:.5,level:H+.18,fixed:true,night:true}),
  someone(booth,0,2.41,'call',{turn:pi,night:true}),someone(booth,-.96,2.66,'phone',{turn:pi*.8}),
  someone(fare,-1.05,1.17,'read',{turn:pi}),someone(office,.25,2.54,'talk',{turn:pi,night:true})
]
for(const [i,u,v,a] of benches){
  const [x,z,,,turn]=islands[i]
  visitors.push(someone(frame(...frame(x,z,turn)(u,v),turn+a),.2,0,i?'phone':'listen',{seat:.48,level:.64,fixed:true,night:i===0}))
}
// Two taxis share a draw. Keep a single rideable scooter against the wall.
const parked=[['taxi',-1262.37,175.81,2.97,2],['taxi',-1259.42,175.35,2.88,4],['scooter',-1253.2,192.56,-.24,3]]
const lamp=(x,z,y,look=2,wide=36)=>({x,z,y,look,street:true,seed:.10,wide,spill:.66})
const pathLights=[...[-3.68,0,3.68].map(u=>lamp(...coping(u,.21),H+4.46)),
  lamp(...tower(0,1.88),H+5.45),lamp(...booth(0,.45),H+2.3,1,24),lamp(...porch(0,.32),H+3.1,1,27)]
// `painted`: Medium has a floor of its own (src/places.js).
export const ghat={painted:true,trees,solids,visitors,parked,pathLights}
export function* landing(b,near){
  paving(b,near)
  edge(b,near)
  yield
  ticket(b,near)
  waiting(b,near)
  yield
  rescue(b,near)
  awning(b,near)
  coveredSeats(b,near)
}
