// Daily life and close carving for the old squares of Bhaktapur and Patan.
// Every group is its own small mesh, built only when somebody stands near it
// and never on phones. Local +v points at the viewer, metres throughout.
import {craft,frame,pi,signs,brass,copper,iron,red} from './ktm-craft.js'
import {vendor} from './ktm-market.js'
import {statue,begin,end,level,some} from './lean.js'
import {rich} from './civic.js'
import {inscription} from './patan-lettering.js'
export {frame,pi,signs,brass,copper,iron,red,statue,vendor,level,some}
export const timber=0xb98e72,umber=0x7d5b48,lattice=0x8a6852,vermilion=0xa3271c,soot=0x4c443e,
  oldGold=0xc48e3c,deepGold=0x8f6430,marigolds=[0xf59a1c,0xe8641a,0xf7bf2c]
const cloths=[0x9f2d35,0x2f5f6b,0xd9a13a,0x5a3a63,0xe6dcc4,0x3f6b45,0xb5512c,0x35466f]
const clays=[0xc47a55,0xd18d63,0xb36a49,0xaa5f42,0xcc8760,0xba704d]
const noise=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)}

// Groups: [[x,z], radius, how near in metres, function*(batch)].
export function layers(place,groups){
  place.sections=[place,...groups.map(([at,radius,near,make])=>{
    function* steps(b){if(rich){begin(b);try{yield* make(b)}finally{end(b)}}}
    function draw(b){for(const _ of steps(b)){}}
    draw.steps=steps
    // Slower computers bring the close work in a little later.
    return {name:place.name,at,radius,get near(){return near*[.7,.85,1][level()]},far:0,decor:true,draw}
  })]
  return place
}
// Someone at a spot of a facade frame. Turn 0 looks out along +v.
export const someone=(f,u,v,type,o={})=>{
  const [x,z]=f(u,v)
  return {x,z,type,yaw:f.a+pi+(o.turn??0),kind:o.kind,seat:o.seat,level:o.level??.08,night:o.night}
}
export function life(b,f){
  const c=craft(b,f),{box,panel,line,ball,pot}=c
  const flat=(pts,y,col,id=50,scale=1)=>{for(let i=1;i<pts.length-1;i++)for(const [u,v] of [pts[0],pts[i],pts[i+1]])b.vert(f(u,v),y,col,id,u/scale,v/scale)}
  const turned=(x,z,y,k,prof,col,id=56,n=10,metres=1)=>b.lathe(...f(x,z),prof.map(([r,h])=>[r*k,y+h*k]),col,id,n,metres)

  // ---- carving
  // A roof strut with the many-armed figure standing on it.
  function strut(x,z,y,X,Z,Y,w=.2,tint=0xc79b7c,i=0){
    b.beam(f(x,z),f(X,Z),y,Y,w,tint,27)
    const at=(t,o)=>[x+(X-x)*t,z+(Z-z)*t+o*.75,y+(Y-y)*t-o*.5]
    const k=Math.hypot(Z-z,Y-y),skin=[0xb4654a,0x9a7356,0x8c5a45][i%3]
    // High under the eaves only the figure's outline is left to see.
    const near=level()>1&&y<6.5
    if(level()<1)return
    let [u,v,h]=at(.3,w*.6);if(near)ball(u,v,h,w*.6,k*.12,w*.42,tint,27,5)
    ;[u,v,h]=at(.46,w*.65);ball(u,v,h,w*.5,k*.1,w*.4,skin,50,5)
    ;[u,v,h]=at(.62,w*.7);if(y<9)ball(u,v,h,w*.34,k*.06,w*.32,skin,50,near?5:4)
    ;[u,v,h]=at(.7,w*.6);box(u,v,w*.7,w*.5,h,k*.045,0xc49545,28,.6)
    if(near)for(const s of signs)for(const q of [.38,.58]){
      const [a,e,g]=at(.48,w*.7),[A,E,G]=at(q,w*.8)
      line(a,e,g,A+s*w*.95,E,G,w*.18,skin,50)
    }
  }
  // Newar window: stepped jambs, a sill and a lintel that run far past the
  // opening, carved side wings, close lattice. z is the face of the wall.
  function pane(x,z,y,w,h,col=timber){
    panel(x,z+.03,w,y,h,lattice,29,Math.max(1,Math.round(w/.62)),Math.max(1,Math.round(h/.62)))
    for(const s of signs){
      box(x+s*(w/2+.05),z+.06,.1,.13,y-.03,h+.06,col,27)
      box(x+s*(w/2+.15),z+.035,.1,.08,y-.03,h+.06,umber,30)
      b.quad([[f(x+s*(w/2+.2),z+.05),y+h*.12],[f(x+s*(w/2+.34),z+.05),y+h*.3],[f(x+s*(w*.78+.24),z+.05),y+h],[f(x+s*(w/2+.2),z+.05),y+h]],col,27,.5,1)
    }
    box(x,z+.08,w*1.5+.3,.17,y-.14,.12,col,30)
    box(x,z+.05,w*1.28+.2,.11,y-.24,.1,umber,28)
    box(x,z+.09,w*1.62+.46,.19,y+h+.02,.13,col,27)
    box(x,z+.12,w*1.7+.56,.25,y+h+.15,.07,umber,30)
  }
  // Standing god on a lotus with its halo: metal, stone or painted wood.
  function deity(x,z,y,h,col=oldGold,id=56,arms=1,glow=col){
    const l=level(),small=h<(l>1?.62:l?.95:1.4),m=small?5:7,e4=small?4:6
    const T=(prof,n=m)=>turned(x,z,y,h,prof,col,id,n)
    if(small)T([[.2,0],[.24,.05],[.13,.12],[.15,.2],[.085,.47],[.12,.6],[.1,.68],[0,.7]])
    else{
      T([[.2,0],[.25,.035],[.17,.07],[.19,.1],[.12,.11]]);T([[.1,.1],[.145,.17],[.115,.36],[.085,.47],[.1,.52]])
      ball(x,z+.01*h,y+.6*h,.1*h,.11*h,.075*h,col,id,e4)
    }
    ball(x,z+.015*h,y+.765*h,.055*h,.068*h,.06*h,col,id,e4);T([[.065,.81],[.075,.84],[0,1]])
    for(let k=0;k<(small?1:arms);k++)for(const s of signs){
      const t=k/Math.max(1,arms-1),e=[.17+.05*t,.5+.2*t],q=[.13+.15*t,.36+.6*t]
      line(x+s*.09*h,z,y+.67*h,x+s*e[0]*h,z+.04*h,y+e[1]*h,.04*h,col,id)
      if(small)continue
      line(x+s*e[0]*h,z+.04*h,y+e[1]*h,x+s*q[0]*h,z+.09*h,y+q[1]*h,.034*h,col,id)
      ball(x+s*q[0]*h,z+.1*h,y+q[1]*h,.03*h,.035*h,.03*h,glow,id,4)
    }
    const n=small?l>1&&h>.3?6:4:l>1?10:7
    for(let i=0;i<n;i++){
      const a=pi*(i/n*1.5-.25),A=a+pi*1.5/n,R=(t,r)=>[f(x+r*h*Math.cos(t),z-.05*h),y+h*(.76+r*Math.sin(t))]
      b.quad([R(a,.2),R(A,.2),R(A,.13),R(a,.13)],glow,id);if(!small)b.quad([R(a+.1,.19),R(A-.1,.19),R((a+A)/2,.25),R((a+A)/2,.25)],glow,id)
    }
  }
  // Seated Ganesh: round belly, crossed legs, wide ears, trunk to the left.
  function ganesh(x,z,y,h,col=vermilion,id=50){
    const o=(u,v,t,r,q,d,n=7,c=col)=>ball(x+u*h,z+v*h,y+t*h,r*h,q*h,d*h,c,id,n)
    box(x,z,.8*h,.6*h,y,.08*h,0x8a7f73,53);o(0,0,.34,.27,.27,.22,9);o(0,-.02,.72,.18,.19,.16,8);turned(x,z-.02*h,y+.86*h,h,[[.17,0],[.18,.04],[.09,.1],[.05,.17],[0,.2]],oldGold,56,8)
    for(const s of signs){o(s*.24,-.04,.71,.13,.17,.03,7);o(s*.25,.12,.16,.2,.09,.13,7);o(s*.07,.14,.77,.02,.02,.02,4,0x1b1817);line(x+s*.24*h,z,y+.48*h,x+s*.37*h,z+.1*h,y+.36*h,.09*h,col,id);line(x+s*.37*h,z+.1*h,y+.36*h,x+s*.26*h,z+.22*h,y+.4*h,.08*h,col,id);line(x+s*.24*h,z,y+.52*h,x+s*.42*h,z,y+.66*h,.08*h,col,id);line(x+s*.08*h,z+.13*h,y+.64*h,x+s*.1*h,z+.22*h,y+.6*h,.03*h,0xeee4d0,50)}
    const t=[[0,.14,.69],[0,.21,.56],[-.03,.24,.44],[-.11,.25,.38],[-.17,.24,.43]];for(let i=1;i<5;i++)line(x+t[i-1][0]*h,z+t[i-1][1]*h,y+t[i-1][2]*h,x+t[i][0]*h,z+t[i][1]*h,y+t[i][2]*h,(.12-.018*i)*h,col,id)
  }
  // Tympanum with a flaming rim, the kirtimukha at the crown, a makara
  // spitting from either side and the deity in the middle.
  function crest(x,z,y,w,{gilt=true,god,k=1.06,tint}={}){
    const lv=level(),n=lv>1?w>1?14:10:lv?9:7,main=tint??(gilt?oldGold:timber),low=gilt?deepGold:umber,id=gilt?32:27,edge=gilt?0xd6a24a:timber,eid=gilt?56:28
    const rim=(i,r)=>{const a=pi*i/n,peak=1+.13*Math.exp(-(((a-pi/2)/.3)**2));return [x+w*.5*r*Math.cos(a),y+w*.5*r*k*peak*Math.sin(a)]}
    const put=(p,d)=>[f(p[0],z+d),p[1]]
    for(let i=0;i<n;i++){
      const A=rim(i,1),B=rim(i+1,1),C=rim(i+1,.72),D=rim(i,.72)
      b.quad([put(A,.05),put(B,.05),put(C,.12),put(D,.12)],i%2?main:low,id,.3,.3)
      b.quad([put(D,.12),put(C,.12),[f(x,z+.03),y],[f(x,z+.03),y]],low,id,.4,.8)
      if(lv>1&&w>.9)line(D[0],z+.13,D[1]+.03,C[0],z+.13,C[1]+.03,.055,edge,eid)
      // Outer tongues of flame.
      const t=rim(i+.5,1.13)
      b.quad([put(rim(i+.08,.97),.07),put(rim(i+.92,.97),.07),put(t,.02),put(t,.02)],i%3?main:edge,eid,.2,.2)
      if(lv>1&&i%2===0){const q=rim(i+.5,.87);ball(q[0],z+.12,q[1],w*.05,w*.05,.05,edge,eid,5)}
    }
    box(x,z+.07,w*1.24,.22,y-.17,.14,main,gilt?32:27);box(x,z+.09,w*1.3,.27,y-.04,.06,edge,eid)
    statue(b,'mask',f(x,z+.1),y+w*.47*k,f.a,w*.17,main,gilt?56:27,2,true)
    if(god==='ganesh')ganesh(x,z+.12,y+.02,w*.4,edge,gilt?56:27)
    else if(god)statue(b,god,f(x,z+.1),y+.02,f.a,w*.2,edge,gilt?56:27,2,true)
    else deity(x,z+.13,y+.02,w*.4,edge,gilt?56:27,3)
    for(const s of signs)statue(b,'makara',f(x+s*w*.5,z+.12),y-.02,f.a+s*1.25,w*.15,main,gilt?32:27,2,true)
  }
  // Small leaf bells under an eave, one flat leaf each.
  function chimes(x,z,w,y,n,lift=.3){
    n=some(n)
    for(let i=0;i<=n;i++){
      const t=2*i/n-1,u=x+w*t/2,h=y+lift*t**6
      b.quad([[f(u-.007,z),h-.14],[f(u+.007,z),h-.14],[f(u+.007,z),h],[f(u-.007,z),h]],iron,56)
      b.quad([[f(u-.05,z),h-.2],[f(u,z),h-.31],[f(u+.05,z),h-.2],[f(u,z),h-.12]],i%3?brass:copper,56)
    }
  }
  // Pataka: the banner of metal sheets a god climbs down to the street by.
  function pataka(x,pts,w=.19){
    for(let i=1;i<pts.length;i++){
      const [z,y]=pts[i-1],[Z,Y]=pts[i]
      b.quad([[f(x-w/2,Z),Y],[f(x+w/2,Z),Y],[f(x+w/2,z),y],[f(x-w/2,z),y]],oldGold,28,1,Math.max(1,Math.round(Math.hypot(Z-z,Y-y)/.4)))
    }
    const [z,y]=pts.at(-1);b.quad([[f(x-w*.9,z),y],[f(x,z),y-.42],[f(x+w*.9,z),y],[f(x,z),y+.05]],deepGold,32)
  }
  // Dado, bench course and drip stones that end a bare brick wall well.
  function ledge(x,z,w,y=.08,col=0xcfc4b4){
    box(x,z+.21,w,.42,y,.36,0xd6b09a,59);box(x,z+.24,w+.06,.52,y+.36,.09,col,54)
  }

  // ---- worship
  function blot(x,z,y,r,col=vermilion,seed=1,id=50){
    const p=Array.from({length:8},(_,i)=>{const a=i*pi/4,k=r*(.55+.6*noise(seed+i*3.1));return [x+k*Math.cos(a),z+k*Math.sin(a)*.8]})
    flat(p,y,col,id)
  }
  function petals(x,z,y,r,n,seed=2){
    n=some(n,.5,0)
    for(let i=0;i<n;i++){
      const a=noise(seed+i)*6.28,d=r*Math.sqrt(noise(seed+i*1.7)),u=x+d*Math.cos(a),v=z+d*Math.sin(a),s=.018+.018*noise(i+seed*2)
      b.quad([[f(u-s,v),y],[f(u,v+s),y+.006],[f(u+s,v),y],[f(u,v-s),y+.006]],i%5===0?vermilion:i%7===0?0xf1e8d6:marigolds[i%3],50)
    }
  }
  // Leaf plate: rice, red powder, a flower and a small clay lamp.
  function offering(x,z,y,i=0){
    b.drum(...f(x,z),y,.1,.022,0x55713a,50,.13,8)
    ball(x-.03,z,y+.03,.05,.025,.045,0xefe6d2,50,5)
    ball(x+.045,z+.02,y+.03,.03,.02,.03,vermilion,50,5)
    ball(x+.01,z-.05,y+.036,.032,.024,.032,marigolds[i%3],50,5)
    if(i%2===0){pot(x+.17,z+.03,y,.03,.026,clays[i%6],50,6);b.drum(...f(x+.17,z+.03),y+.026,.011,.045,0xffc650,89,0,5)}
  }
  // What a morning of worship leaves in front of a door.
  function altar(x,z,y,w,seed=3){
    blot(x,z,y+.012,w*.42,0x8f2f24,seed);blot(x+w*.2,z+.1,y+.02,w*.2,soot,seed+5)
    blot(x-w*.12,z,y+.026,w*.17,vermilion,seed+9)
    petals(x,z+.05,y+.032,w*.6,9,seed)
    offering(x-w*.32,z+.06,y+.012,seed);offering(x+w*.3,z-.02,y+.012,seed+1)
    for(let i=0;i<3;i++){const u=x+w*(.05+.07*i);b.box(...f(u,z-.08),.007,.007,y,.21,0x6b3a2a,f.a,50,50)}
  }
  // Big bell between two stone posts, as at the temple doors.
  function belfry(x,z,y,h=1.75,w=1.05){
    for(const s of signs){box(x+s*w/2,z,.2,.22,y,h,0xa79f94,53);box(x+s*w/2,z,.3,.32,y,.24,0xb5ab9d,53);box(x+s*w/2,z,.28,.3,y+h-.1,.13,0xb5ab9d,53)}
    box(x,z,w+.42,.2,y+h,.17,umber,30);line(x-w/2,z,y+h+.17,x,z,y+h+.36,.1,umber,30);line(x+w/2,z,y+h+.17,x,z,y+h+.36,.1,umber,30)
    turned(x,z,y+h*.33,w*.31,[[1,0],[1.03,.09],[.86,.2],[.72,.8],[.68,1.35],[.42,1.62],[.16,1.7],[.16,1.95],[0,1.95]],0x9d7a48,56,10)
    line(x,z,y+h*.33+w*.55,x,z,y+h+.05,.045,iron)
    pot(x,z,y+h*.33-.12,.035,.2,iron,56,6)
  }
  // Guardians, lamps and posts are daubed where hands reach.
  function tika(x,z,y,r=.07){ball(x,z,y,r,r*1.25,r*.5,vermilion,50,6);ball(x,z+r*.35,y+r*.2,r*.45,r*.5,r*.4,marigolds[0],50,5)}
  function garland(x,z,y,r,seed=1){
    // A closed rope of flower heads: one zigzag ribbon, thick in the middle.
    const n=some(Math.max(12,Math.min(26,Math.round(r*34))),.7,.5),at=(i,k)=>{const a=pi*(1+i/n),q=(.036+.012*Math.sin(a*-1))*k;return [f(x+(r+q)*Math.cos(a),z+.02*(i%2)),y+(r*1.25+q)*Math.sin(a)]}
    for(let i=0;i<n;i++)b.quad([at(i,-1),at(i+1,-1),at(i+1,1),at(i,1)],i%6===seed%6?vermilion:marigolds[(i+seed)%3],50)
  }

  // ---- the street
  // Two crossed bands keep a thin wheel visible from every side.
  function wheel(x,z,y,r,n=14,col=0x2c2a2b){
    n=some(n,.72,.58)
    for(let i=0;i<n;i++){
      const a=i*2*pi/n,A=(i+1)*2*pi/n,q=(t,k,o=0)=>[f(x+k*Math.cos(t),z+o),y+k*Math.sin(t)]
      b.quad([q(a,r),q(A,r),q(A,r-.035),q(a,r-.035)],col,50)
      b.quad([q(a,r,-.017),q(A,r,-.017),q(A,r,.017),q(a,r,.017)],col,50)
      if(i%2===0)b.quad([q(a-.012/r,r),q(a+.012/r,r),q(a,.02),q(a,.02)],0xa9aaa8,56)
    }
  }
  // Heavy roadster leaning on its stand. x is along the frame.
  function bicycle(x,z,y,tint=0,load=0){
    const col=[0x2d3a36,0x5a2426,0x23364f,0x3a3632][tint%4],h=y+.33
    for(const s of signs)wheel(x+s*.53,z,h,.33)
    const L=(a,p,c,q,w=.032,m=col,id=56)=>line(x+a,z,y+p,x+c,z,y+q,w,m,id)
    L(-.53,.35,-.15,.31);L(-.53,.36,-.21,.76);L(-.15,.32,-.23,.84);L(-.13,.32,.36,.74);L(-.2,.78,.35,.82);L(.36,.92,.53,.34,.03)
    line(x+.36,z-.26,y+.96,x+.36,z+.26,y+.96,.026,0xbabcba);for(const s of signs)line(x+.36,z+s*.26,y+.96,x+.23,z+s*.29,y+.93,.036,0x2a2524,50)
    ball(x-.25,z,y+.89,.14,.045,.09,0x4a2f22,50,6)
    box(x-.55,z,.42,.2,y+.7,.025,0x8b8e8d,56);ball(x-.15,z+.05,y+.31,.09,.09,.02,0x969a9a,56,8)
    line(x-.5,z+.02,y+.3,x-.42,z+.22,y,.025,iron)
    if(load===1)doko(x-.55,z,y+.72,.8,0x4f7a35)
    else if(load===2)for(const s of signs)for(let i=0;i<4;i++)turned(x-.62+.1*(i%2),z+s*(.19+.09*(i>1)),y+.34+.0*i+.17*(i%2),.5,[[.09,0],[.24,.1],[.25,.22],[.17,.36],[.16,.4]],clays[i],50,7)
    else if(load===3){box(x-.55,z,.46,.4,y+.73,.34,0xb59468,41);box(x-.55,z,.5,.44,y+1.05,.03,0x8c7050,30)}
  }
  // Small motorbike on its side stand, the valley's daily horse.
  function motorbike(x,z,y,tint=0){
    const col=[0x9a2320,0x1f2a3c,0x23262a,0x2d4f7c][tint%4],at=[-.62,.62]
    for(const u of at){wheel(x+u,z,y+.29,.29,12);for(let i=0;i<10;i++){const a=i*pi/5,A=a+pi/5,q=(t,o)=>[f(x+u+.29*Math.cos(t),z+o),y+.29+.29*Math.sin(t)];b.quad([q(a,-.05),q(A,-.05),q(A,.05),q(a,.05)],0x1d1d1f,50)}ball(x+u,z,y+.29,.07,.07,.07,0x8d9092,56,6)}
    ball(x-.02,z,y+.36,.22,.17,.13,0x5a5d60,56,7);ball(x+.14,z,y+.72,.25,.13,.14,col,50,8);ball(x-.32,z,y+.72,.34,.07,.13,0x1b1a1b,50,8);ball(x-.62,z,y+.68,.16,.07,.09,col,50,6)
    line(x+.62,z,y+.29,x+.4,z,y+.92,.05,0x9a9c9e);line(x+.36,z-.33,y+1,x+.36,z+.33,y+1,.035,0x2a2a2c);ball(x+.5,z,y+.84,.1,.1,.1,0xd8dadb,56,7);box(x+.62,z,.3,.12,y+.58,.03,col,50)
    for(const s of signs)line(x+.38,z+s*.24,y+1,x+.33,z+s*.3,y+1.2,.018,0x2a2a2c);line(x-.1,z+.13,y+.24,x-.7,z+.15,y+.3,.07,0x8f9293);line(x-.05,z+.1,y+.25,x-.1,z+.3,y,.03,0x3a3a3c)
  }
  // Solid timber wheel of a festival chariot with its painted eyes.
  function cartwheel(x,z,y,r,lean=.12){
    const n=18,at=(i,q,o)=>{const a=i*2*pi/n;return [f(x+q*r*Math.cos(a),z+o-lean*Math.sin(a)),y+r+q*r*Math.sin(a)]}
    for(let i=0;i<n;i++){
      b.quad([at(i,1,.09),at(i+1,1,.09),at(i+1,.73,.09),at(i,.73,.09)],0x7a4a35,30);b.quad([at(i,1,-.09),at(i+1,1,-.09),at(i+1,1,.09),at(i,1,.09)],0x5d3a2a,30)
      b.quad([at(i,.73,.06),at(i+1,.73,.06),at(i+1,.1,.06),at(i,.1,.06)],i%5?0x8c5a40:0x4f3226,30)
    }
    ball(x,z+.1,y+r,.17*r,.17*r,.12,0x4a3026,30,8);for(const s of signs){ball(x+s*.42*r,z+.07,y+1.25*r,.17*r,.09*r,.03,0xeee6d6,50,8);ball(x+s*.42*r,z+.1,y+1.25*r,.06*r,.07*r,.02,0x1f1b1a,50,6)}
  }
  // Rain streaks and mould on lime wash, thin and close to its own tone.
  function streaks(x,z,y,w,h,n=9,col=0xb9ae9a,seed=1){
    for(let i=0;i<n;i++){const u=x+w*(noise(seed+i)-.5),l=h*(.35+.65*noise(seed+i*2.3)),q=.03+.07*noise(i+seed*3);b.quad([[f(u-q*.3,z),y-l],[f(u+q*.3,z),y-l],[f(u+q,z),y],[f(u-q,z),y]],i%3?col:col-0x141312,50)}
  }
  // Open-weave back basket.
  function doko(x,z,y,k=1,fill){
    b.lathe(...f(x,z),[[.13*k,y],[.24*k,y+.42*k],[.27*k,y+.55*k],[.25*k,y+.56*k]],0xb08a55,41,10,.12)
    if(fill)for(let i=0;i<5;i++){const a=i*1.26;ball(x+.12*k*Math.cos(a),z+.12*k*Math.sin(a),y+.54*k+.03*(i%2),.12*k,.1*k,.12*k,i%2?fill:(fill&0xfefefe)>>1|0x203010,50,5)}
  }
  // Pole with two hanging trays, set down while its owner talks prices.
  function kharpan(x,z,y,col=0x5f8a3b){
    for(const s of signs){
      b.lathe(...f(x+s*.62,z),[[.2,y],[.3,y+.13],[.32,y+.15],[.28,y+.12],[0,y+.1]],0xac8550,41,12,.12)
      for(let i=0;i<some(9,.8,.6);i++){const a=i*2.4,d=.07*Math.sqrt(i);ball(x+s*.62+d*Math.cos(a),z+d*Math.sin(a),y+.2-.01*i,.075,.07,.075,i%4===3?0xc9402a:col,50,5)}
      for(let i=0;i<3;i++){const a=i*2.09;line(x+s*.62+.3*Math.cos(a),z+.3*Math.sin(a),y+.14,x+s*.62,z,y+.72,.012,0x8d7450,50)}
    }
    line(x-.74,z,y+.74,x+.74,z,y+.74,.045,0xa27c4d,30)
  }
  // Loose straw raked into a low heap, stalks sticking out all round.
  function straw(x,z,y,r,h,seed=1,col=0xd6b872){
    const n=11,P=(i,k)=>{const a=i*2*pi/n,q=r*k*(.82+.3*noise(seed+(i%n)*3));return [f(x+q*Math.cos(a),z+q*Math.sin(a)),y+(k===1?.01:h*(1-k*k)*(.8+.4*noise(seed+(i%n))))]}
    for(let i=0;i<n;i++){b.quad([P(i,1),P(i+1,1),P(i+1,.55),P(i,.55)],i%3?col:0xbf9f5c,50,1,.6);b.quad([P(i,.55),P(i+1,.55),[f(x,z),y+h],[f(x,z),y+h]],i%2?col:0xe2c887,50,.8,.6)}
    for(let i=0;i<some(54,.5,.25);i++){const a=noise(seed+i)*6.3,q=r*(.5+.5*noise(i+seed*2)),l=.25+.35*noise(i*3),t=a+noise(i)*2-1;line(x+q*Math.cos(a),z+q*Math.sin(a),y+h*Math.max(.04,1-(q/r)**2)*.9,x+q*Math.cos(a)+l*Math.cos(t),z+q*Math.sin(a)+l*Math.sin(t),y+.02+.12*noise(i*5),.014,i%2?0xe6cf90:0xc4a45d,50)}
  }
  // Shirts and saris on a line.
  function washing(x,z,y,X,Z,Y,n=7,seed=0){
    cable(x,z,y,X,Z,Y,.22,8)
    for(let i=0;i<n;i++){const t=(i+.6)/(n+.2),u=x+(X-x)*t,v=z+(Z-z)*t,h=y+(Y-y)*t-.88*t*(1-t),k=Math.hypot(X-x,Z-z)/n*.4,a=(X-x)/Math.hypot(X-x,Z-z),c=(Z-z)/Math.hypot(X-x,Z-z),l=.45+.6*noise(i+seed)
      b.quad([[f(u-k*a+.05,v-k*c+.05),h-l],[f(u+k*a,v+k*c),h-l*.93],[f(u+k*a,v+k*c),h],[f(u-k*a,v-k*c),h]],cloths[(i*3+seed)%8],50)}
  }
  // Grain, chillies or pulses raked out on straw mats.
  function drying(x,z,y,w,d,kind=0,seed=1){
    const col=[0xf0d9a4,0xb8301c,0xe0ad4a,0xd9cbb0][kind%4],m=6,n=5
    flat([[x-w/2,z-d/2],[x+w/2,z-d/2+.05],[x+w/2-.04,z+d/2],[x-w/2+.03,z+d/2-.03]],y,0xcdb58a,55,.6)
    const pt=(i,j)=>{const u=i/m,v=j/n,e=i===0||j===0||i===m||j===n;return [f(x+(u-.5)*w*.86+.05*noise(seed+i*7+j),z+(v-.5)*d*.84+.05*noise(seed+i+j*5)),y+(e?.008:.03+.022*Math.sin(j*2.6)+.012*noise(i+j*9))]}
    for(let i=0;i<m;i++)for(let j=0;j<n;j++)b.quad([pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1)],col,55,.5,.5,i*.5,j*.5)
  }
  function sack(x,z,y,k=1,i=0){ball(x,z,y+.26*k,.23*k,.29*k,.19*k,[0xcdb994,0xd8d2c2,0xb79e76][i%3],50,7);pot(x,z,y+.5*k,.05*k,.08*k,0xb29a70,50,6)}
  // Water pot of beaten brass.
  const gagri=(x,z,y,k=1,col=0xb98645)=>turned(x,z,y,k,[[.1,0],[.17,.03],[.2,.15],[.17,.25],[.08,.32],[.09,.36],[.14,.4],[.11,.39]],col,56,11)
  const jar=(x,z,y,k,i=0,n=9)=>turned(x,z,y,k,[[.1,0],[.23,.08],[.27,.21],[.22,.35],[.16,.4],[.19,.44],[.14,.43],[0,.32]],clays[((i%6)+6)%6],50,n)
  const bowl=(x,z,y,k,i=0,n=8)=>turned(x,z,y,k,[[.08,0],[.17,.07],[.19,.12],[.165,.11],[0,.03]],clays[((i%6)+6)%6],50,n)
  // Curd set in clay bowls under a net, the sweet everyone comes for.
  function curd(x,z,y,w=1.5,rows=2){
    box(x,z,w,.62,y+.62,.05,0x8d6a4c,30);for(const s of signs)for(const t of signs)box(x+s*(w/2-.06),z+t*.25,.05,.05,y,.62,umber,30)
    panel(x,z+.315,w,y+.3,.32,0xf0e2c4);inscription(b,f,'JUJU DHAU',x,z+.33,y+.53,.019,0xa02c1c)
    for(let j=0;j<rows;j++)for(let i=0;i<6;i++){const u=x+w*((i+.5)/6-.5),v=z+(j-.5)*.27;bowl(u,v,y+.67,.62,i+j);b.drum(...f(u,v),y+.725,.1,.012,0xf6efd9,50,.1,9)}
  }
  // Frame of hanging goods: 0 masks and puppets, 1 painted scrolls, 2 shawls.
  function rack(x,z,y,w=1.9,kind=0,h=2){
    for(const s of signs){box(x+s*w/2,z,.05,.05,y,h,umber,30);line(x+s*w/2,z-.3,y,x+s*w/2,z,y+h*.6,.04,umber,30)}
    for(const q of [.98,.52])line(x-w/2,z,y+h*q,x+w/2,z,y+h*q,.04,umber,30)
    if(kind===0){
      for(let i=0;i<7;i++){const u=x+w*((i+.5)/7-.5)
        statue(b,'mask',f(u,z+.05),y+h*.78,f.a,.22,cloths[(i*3)%8],50,2)
        line(u,z,y+h*.52,u,z+.02,y+h*.4,.01,iron,50)
        ball(u,z+.03,y+h*.38,.05,.06,.05,0xe8c9a0,50,5);b.quad([[f(u-.11,z+.03),y+h*.1],[f(u+.11,z+.03),y+h*.1],[f(u+.04,z+.05),y+h*.35],[f(u-.04,z+.05),y+h*.35]],cloths[(i*5+1)%8],50)
        for(const s of signs)line(u,z+.04,y+h*.33,u+s*.1,z+.05,y+h*.22,.022,cloths[(i*5+1)%8],50)}
    }else if(kind===1){
      for(let i=0;i<4;i++){const u=x+w*((i+.5)/4-.5),W=w/4*.84,H=h*.72,Y=y+h*.24,g=[0x2d4f86,0x8c2b2b,0x2f6b55,0x1f1d25][i]
        panel(u,z+.03,W,Y,H,[0x7a2230,0x27406b,0xb9893e,0x5d2a55][i]);panel(u,z+.045,W*.74,Y+H*.17,H*.62,0xd8b04c,28,1,1);panel(u,z+.055,W*.68,Y+H*.19,H*.58,g)
        const ring=(r,col,o)=>{for(let k=0;k<12;k++){const a=k*pi/6,A=a+pi/6;b.quad([[f(u+r*Math.cos(a),z+o),Y+H*.48+r*Math.sin(a)],[f(u+r*Math.cos(A),z+o),Y+H*.48+r*Math.sin(A)],[f(u,z+o),Y+H*.48],[f(u,z+o),Y+H*.48]],col,50)}}
        ring(W*.3,0xd98f2e,.062);ring(W*.24,0x3f8a86,.068);ring(W*.16,0xc4402e,.074);ring(W*.08,0xf2d98c,.08)
        box(u,z+.03,W*1.12,.03,Y-.03,.03,umber,30)}
    }else for(let i=0;i<8;i++){const u=x+w*((i+.5)/8-.5),W=w/8*.94
      for(let k=0;k<2;k++){const s=k-.5;b.quad([[f(u+s*W-W/2*.5,z+.07+.03*k),y+h*(.3+.05*noise(i+k))],[f(u+s*W+W/2*.5,z+.05),y+h*(.3+.05*noise(i+k))],[f(u+s*W*.9+W/4,z),y+h*.99],[f(u+s*W*.9-W/4,z),y+h*.99]],cloths[(i*3+2)%8],50)}
      panel(u,z+.085,W*.9,y+h*.36,.04,0xe8d9b0,50)}
  }
  // Low cloth on the ground with trinkets, bells, beads and singing bowls.
  function spread(x,z,y,w=1.7,d=.95,i=0){
    flat([[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],y,cloths[(i*3)%8])
    for(let k=0;k<some(16,.75,.5);k++){const u=x+w*((k%8+.5)/8-.5),v=z+d*((k>>3)-.5)*.5
      if(k%4===0)turned(u,v,y,.4,[[.1,0],[.2,.06],[.22,.14],[.2,.13],[0,.03]],k%8?brass:copper,56,9)
      else if(k%4===1)statue(b,k%8===1?'buddha':'nandi',f(u,v),y,f.a,.15,k%8===1?0x8c6b3e:0x6f7d6e,56,2)
      else if(k%4===2){for(let q=0;q<9;q++){const a=q*.7,A=a+.7,P=(t,r)=>f(u+r*Math.cos(t),v+r*Math.sin(t));b.quad([[P(a,.05),y+.01],[P(A,.05),y+.01],[P(A,.075),y+.022],[P(a,.075),y+.022]],cloths[(k+i+q%2)%8],50)}}
      else pot(u,v,y,.04,.1,brass,56,8)}
  }
  // Painted board on the wall or on two legs, with its own name.
  function sign(x,z,y,text,{k=.05,back=0x274a63,ink=0xf2ead6,legs=0}={}){
    const w=(text.length*6-1)*k+.34,h=6*k+.26
    if(legs)for(const s of signs)box(x+s*w*.42,z-.03,.045,.045,y-legs,legs+h,umber,30)
    box(x,z,w+.08,.05,y-.04,h+.08,umber,30);panel(x,z+.045,w,y,h,back);inscription(b,f,text,x,z+.09,y+h-.13,k,ink)
  }
  // Heritage notice on an easel: rows of text under a head line.
  function notice(x,z,y){
    for(const s of signs)line(x+s*.3,z,y,x+s*.24,z-.1,y+1.2,.035,umber,30)
    b.quad([[f(x-.38,z+.03),y+.5],[f(x+.38,z+.03),y+.5],[f(x+.34,z-.08),y+1.15],[f(x-.34,z-.08),y+1.15]],0xe9e3d0,50)
    for(let i=0;i<7;i++)b.quad([[f(x-.3,z+.03-.013*i),y+.58+.072*i],[f(x+.3-.2*noise(i),z+.03-.013*i),y+.58+.072*i],[f(x+.3-.2*noise(i),z+.026-.013*i),y+.605+.072*i],[f(x-.3,z+.026-.013*i),y+.605+.072*i]],i>5?vermilion:0x47443f,50)
  }
  // Sagging wire with, if wanted, festival bulbs or cloth pennants.
  function cable(x,z,y,X,Z,Y,sag=.6,n=8,kind=0,w=.018){
    const at=t=>[x+(X-x)*t,z+(Z-z)*t,y+(Y-y)*t-sag*4*t*(1-t)]
    for(let i=0;i<n;i++){
      const p=at(i/n),q=at((i+1)/n);line(p[0],p[1],p[2],q[0],q[1],q[2],w,0x2a2828,50)
      if(kind===1&&i){box(p[0],p[1],.03,.03,p[2]-.1,.09,iron,50);ball(p[0],p[1],p[2]-.14,.045,.06,.045,0xffd48a,89,6)}
      if(kind===2)b.quad([[f(p[0],p[1]),p[2]-.01],[f(q[0],q[1]),q[2]-.01],[f((p[0]+q[0])/2,(p[1]+q[1])/2),(p[2]+q[2])/2-.34],[f((p[0]+q[0])/2,(p[1]+q[1])/2),(p[2]+q[2])/2-.34]],[0xb52a24,0xf2c23a,0xf1eee2][i%3],50)
    }
  }
  // Tufts that seed themselves between old tiles and on ledges.
  function tuft(x,z,y,k=1,i=0){
    for(let j=0;j<some(5,.6,0);j++){const a=j*1.05+i,r=k*(.1+.07*noise(i+j)),h=k*(.16+.18*noise(i*3+j))
      b.quad([[f(x-.012,z),y],[f(x+.012,z),y],[f(x+r*Math.cos(a),z+r*Math.sin(a)),y+h],[f(x+r*Math.cos(a),z+r*Math.sin(a)),y+h]],[0x76813f,0x5f7339,0x9a8e4e][j%3],50)}
  }
  function planter(x,z,y,k=1,i=0){jar(x,z,y,k*1.05,i,9);b.drum(...f(x,z),y+.4*k,.15*k,.012,0x4a382b,50,.15*k,8)}
  function broom(x,z,y){line(x,z,y+.02,x+.35,z-.28,y+1,.022,0xa8854e,30);b.quad([[f(x-.13,z+.05),y],[f(x+.1,z+.1),y],[f(x+.03,z-.02),y+.32],[f(x-.02,z-.02),y+.32]],0xb79a5c,41)}
  function bucket(x,z,y,col=0x2f6f9a){b.lathe(...f(x,z),[[.11,y],[.15,y+.27],[.16,y+.28],[.14,y+.27],[.1,y+.03],[0,y+.03]],col,50,10)}
  // Umbrella resting open, pilgrims' slippers by a door.
  function slippers(x,z,y,n=4){for(let i=0;i<n;i++)for(const s of signs)ball(x+i*.34+s*.055,z+.03*noise(i+s),y+.022,.042,.02,.115,[0x3a3433,0x8a3b2f,0x2f4a6b,0xb08a52][i%4],50,5)}
  // Six-sided pigeon: body, neck and tail read as one bird from two metres.
  function bird(x,z,y,i){
    const shade=[0x686675,0x585564,0x95918b,0x444654][i%4],t=i*1.7,C=Math.cos(t),S=Math.sin(t),at=(u,v)=>f(x+u*C-v*S,z+u*S+v*C)
    b.whole++;const o=(v,h,w,k,d,c,n)=>b.blob(...at(0,v),y+h,w,k,d,c,50,n,f.a+t);o(0,.11,.08,.09,.16,shade,6);o(.09,.21,.05,.1,.05,0x404748,5);o(.11,.28,.045,.045,.05,shade,4);b.whole--
    b.quad([[at(-.03,-.1),y+.14],[at(.03,-.1),y+.14],[at(.045,-.27),y+.1],[at(-.045,-.27),y+.1]],0x353544,50);b.quad([[at(-.012,.14),y+.27],[at(.012,.14),y+.27],[at(0,.2),y+.255],[at(0,.2),y+.255]],0x393632,50)
    for(const s of signs)b.quad([[at(s*.03-.007,0),y],[at(s*.03+.007,0),y],[at(s*.03+.007,.01),y+.06],[at(s*.03-.007,.01),y+.06]],0x924639,50)
  }
  function birds(x,z,y,n,r=1.2,seed=1){for(let i=0;i<some(n,.6,.4);i++)bird(x+r*(noise(seed+i)*2-1),z+r*(noise(seed+i*2.3)*2-1)*.6,y,i)}
  const lamps=(x,z,y,n)=>{b.whole++;for(let j=0;j<some(n,.8,.5);j++){const u=x+.265*(j-(n-1)/2);turned(u,z,y,1,[[.05,0],[.096,.062],[.08,.07],[0,.066]],j%3?copper:brass,56,8);b.drum(...f(u,z),y+.07,.024,.117+.018*Math.sin(j),0xffc650,89,0,5)}b.whole--}
  const fringe=(x,z,w,y,drop,lift=.2,n=Math.round(w*5))=>c.fringe(x,z,w,y,drop,lift,some(n,.7,.5)),wear=(x,z,w,y,h,n=8)=>{if(level())c.wear(x,z,w,y,h,some(n,.6))}
  // Figures are kept whole or left out, never without their hands.
  const kept=fn=>(...a)=>{b.whole++;fn(...a);b.whole--}
  return {...c,lamps,fringe,wear,deity:kept(deity),ganesh:kept(ganesh),flat,turned,strut,pane,crest,chimes,pataka,ledge,blot,petals,offering,altar,belfry,tika,garland,wheel,bicycle:kept(bicycle),motorbike:kept(motorbike),cartwheel,streaks,doko,kharpan,straw,washing,drying,
    sack,gagri,jar,bowl,curd,rack,spread,sign,notice,cable,tuft,planter,broom,bucket,slippers,bird,birds}
}
