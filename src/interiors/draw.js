// Builds a room from its plan with the game's own boxes and surfaces (texture numbers:
// src/places/CONTRACT.md). Coordinates are the room's, shifted to where it stands (`O`).
import {mix} from './doors.js'
import {SIZE} from './plans.js'
const WOOD=30,PAINT=50,PLASTER=51,CONCRETE=48,METAL=56,TILE=52,FLAT=40,BRICK=37
const steel=0xd8dce0,brass=0xe0ac48,copper=0xc9784a,dark=0x3a3632,red=0xb23a2c
const wrappers=[0xd8402c,0xe8a21e,0x2f6fae,0x3d8f4f,0xc9417e,0xf0e2b8,0x7a3f98,0xe86f2a,0x2aa0a0,0xf4f0e6]

export function draw(batch,p,O){
  let state=p.seed
  const rnd=()=>{state=mix(state+0x9e37);return state/4294967296}
  const choose=list=>list[Math.floor(rnd()*list.length)]
  const at=(x,z)=>[O[0]+x,O[1]+z]
  // A box standing at (x, z) in the room.
  const slab=(x,z,w,d,y,h,c,side=PAINT,top=side)=>batch.box(...at(x,z),w,d,y,h,c,0,side,top)
  const wallFace=(x,z,u,v,y0,y1,c,id,metres)=>batch.wall(at(x,z),at(u,v),y0,y1,c,id,Math.hypot(u-x,v-z)/metres,(y1-y0)/metres)
  const {W,D,H,door,window:win}=p
  shell()
  for(const [type,x,z,r=0,o={}] of p.items){
    const [w0,d0,h0]=SIZE[type],w=o.w??w0,d=o.d??d0,h=o.h??h0,c=[1,0,-1,0][r],s=[0,1,0,-1][r],base=o.y??0
    // Local axes: a to the right of the thing, b out of its front.
    const pos=(a,b)=>[x+a*c+b*s,z-a*s+b*c]
    const me={w,d,h,o,base,pos,
      box:(a,b,sw,sd,y,sh,col,side=PAINT,top=side)=>{const [u,v]=pos(a,b);r&1?slab(u,v,sd,sw,base+y,sh,col,side,top):slab(u,v,sw,sd,base+y,sh,col,side,top)},
      drum:(a,b,y,rad,sh,col,id=FLAT,rt=rad,n=14)=>{const [u,v]=pos(a,b);batch.drum(...at(u,v),base+y,rad,sh,col,id,rt,n)},
      lathe:(a,b,profile,col,id=METAL,n=20)=>{const [u,v]=pos(a,b);batch.lathe(...at(u,v),profile.map(([q,y])=>[q,y+base]),col,id,n,.8)},
      blob:(a,b,y,rx,ry,rz,col,id=FLAT,n=10)=>{const [u,v]=pos(a,b),odd=r&1;batch.blob(...at(u,v),base+y,odd?rz:rx,ry,odd?rx:rz,col,id,n)},
      beam:(a,b,y,a2,b2,y2,t,col,id=FLAT)=>batch.beam(at(...pos(a,b)),at(...pos(a2,b2)),base+y,base+y2,t,col,id),
      face:(a,b,a2,b2,y,y2,col,id,u=1,v=1)=>batch.wall(at(...pos(a,b)),at(...pos(a2,b2)),base+y,base+y2,col,id,u,v)}
    things[type]?.(me)
  }

  function shell(){
    const [fid,fc,fm]=p.floor,[wid,wc]=p.wall,m=wid===PLASTER||wid===PAINT?3:2
    const quad=(y,c,id,metres)=>batch.flat([at(0,0),at(W,0),at(W,D),at(0,D)],y,c,id,[0,1,2,0,2,3],metres)
    quad(0,fc,fid,fm)
    // Low rooms under the roof show their beams.
    quad(H,p.ceiling[1],p.ceiling[0],p.ceiling[0]===WOOD?1.2:3)
    if(p.beams)for(let x=.35;x<W;x+=.62)slab(x,D/2,.11,D,H-.13,.13,0x6b4529,WOOD)
    const line=p.dado?p.kind==='home'?.34:1.12:0
    function side(x,z,u,v,holes=[]){
      const L=Math.hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L,q=t=>[x+dx*t,z+dz*t]
      const put=(a,b,y0,y1)=>{
        if(b-a<.01||y1-y0<.01)return
        const run=(lo,hi,c,id,metres)=>hi>lo&&batch.wall(at(...q(a)),at(...q(b)),lo,hi,c,id,(b-a)/metres,(hi-lo)/metres)
        run(y0,Math.min(y1,line),p.dado??wc,PAINT,3)
        run(Math.max(y0,line),y1,wc,wid,m)
      }
      let t=0
      for(const [a,b,y0,y1] of holes.sort((p,q)=>p[0]-q[0])){put(t,a,0,H);put(a,b,0,y0);put(a,b,y1,H);t=b}
      put(t,L,0,H)
    }
    side(0,0,W,0);side(0,0,0,D);side(W,0,W,D)
    const holes=[[door.x-door.w/2,door.x+door.w/2,0,door.h]]
    if(win)holes.push([win.at-win.w/2,win.at+win.w/2,win.y,win.y+win.h])
    side(0,D,W,D,holes)
    // Skirting, and the thickness of the wall in the openings.
    if(p.kind!=='home')for(const [x,z,w,d] of [[W/2,.012,W,.024],[.012,D/2,.024,D],[W-.012,D/2,.024,D]])slab(x,z,w,d,0,.09,0x7a6f66,CONCRETE)
    const deep=p.kind==='home'?.46:.24
    reveal(door.x,door.w,0,door.h,deep)
    if(win){
      reveal(win.at,win.w,win.y,win.y+win.h,deep)
      if(p.kind==='home')lattice(win,deep)
      else casement(win,deep)
    }
    if(door.shutter)roller(deep)
    else if(door.inner)leaf(deep)
    else glazed(deep)
    if(line)for(const [x,z,w,d] of [[W/2,.006,W,.012],[.006,D/2,.012,D],[W-.006,D/2,.012,D]])slab(x,z,w,d,line,.03,p.kind==='home'?0x7a3a28:0x4a4540,FLAT)
  }
  function reveal(x,w,y0,y1,deep){
    const c=0xcfc4b2
    for(const s of [-1,1])batch.wall(at(x+s*w/2,D),at(x+s*w/2,D+deep),y0,y1,c,PLASTER,.3,(y1-y0)/3)
    batch.flat([at(x-w/2,D),at(x+w/2,D),at(x+w/2,D+deep),at(x-w/2,D+deep)],y1,c,PLASTER,[0,1,2,0,2,3],3)
    batch.flat([at(x-w/2,D),at(x+w/2,D),at(x+w/2,D+deep),at(x-w/2,D+deep)],y0+.004,0xaaa298,CONCRETE,[0,1,2,0,2,3],2)
  }
  // The rolled shutter over a shop front, its guide rails and the chain.
  function roller(deep){
    slab(door.x,D-.17,door.w+.14,.3,door.h-.04,Math.min(.36,H-door.h),0x8d9a9e,57)
    for(const s of [-1,1])slab(door.x+s*(door.w/2-.03),D+.04,.06,.08,0,door.h,0x767d80,METAL)
    batch.wall(at(door.x-door.w/2,D+.05),at(door.x+door.w/2,D+.05),door.h-.24,door.h,0x7f8f95,57,door.w/2,.12)
    slab(door.x,D+.05,door.w,.05,door.h-.28,.045,0x5d6467,METAL)
    slab(door.x,D+deep-.05,door.w+.2,.24,-.01,.02,0xa39a8d,CONCRETE)
  }
  function leaf(deep){
    // A plank door, standing open against the wall outside, and its frame.
    for(const s of [-1,1])slab(door.x+s*(door.w/2+.045),D-.02,.09,.07,0,door.h+.09,0x6d4427,WOOD)
    slab(door.x,D-.02,door.w,.07,door.h,.09,0x6d4427,WOOD)
    batch.wall(at(door.x-door.w/2,D+deep),at(door.x+door.w/2,D+deep),0,door.h,0x8a5a38,WOOD,1,2)
    for(const y of [.35,1.0,Math.min(1.6,door.h-.2)])slab(door.x,D+deep-.03,door.w,.05,y,.1,0x74492b,WOOD)
    slab(door.x+door.w*.36,D+deep-.045,.03,.05,.92,.12,brass,METAL)
  }
  function glazed(deep){
    for(const s of [-1,1])slab(door.x+s*(door.w/2-.03),D+.06,.06,.08,0,door.h,0x5b3a22,WOOD)
    slab(door.x,D+.06,door.w,.08,door.h-.07,.07,0x5b3a22,WOOD)
    // One of the two leaves stands inwards.
    slab(door.x-door.w/2+.05,D-.32,.04,.62,0,.34,0x6a4428,WOOD);slab(door.x-door.w/2+.05,D-.32,.04,.62,door.h-.2,.12,0x6a4428,WOOD)
    for(const z of [-.6,-.32,-.04])slab(door.x-door.w/2+.05,D+z,.045,.05,.3,door.h-.45,0x6a4428,WOOD)
  }
  function casement(w,deep){
    const y1=w.y+w.h,z=D+deep*.5,c=0x6f4a30
    for(const s of [-1,0,1])slab(w.at+s*(w.w/2-.025),z,.05,.06,w.y,w.h,c,WOOD)
    for(const y of [w.y,w.y+w.h*.68,y1-.05])slab(w.at,z,w.w,.06,y,.05,c,WOOD)
    // Iron bars outside, as on every lower window.
    for(let i=1;i<8;i++)slab(w.at-w.w/2+w.w*i/8,z+.1,.014,.014,w.y,w.h,dark,FLAT)
    slab(w.at,D-.06,w.w+.16,.2,w.y-.05,.05,0xcac0b0,CONCRETE)
  }
  // A Newar window: heavy frame, carved lattice wings folded open.
  function lattice(w,deep){
    const y1=w.y+w.h,c=0x5a3520
    for(const s of [-1,1]){slab(w.at+s*(w.w/2-.05),D+.12,.1,.2,w.y,w.h,c,27);slab(w.at+s*(w.w/2+.11),D-.05,.2,.05,w.y+.05,w.h-.1,0x7a4c2e,29)}
    slab(w.at,D+.12,w.w+.3,.22,y1-.09,.1,c,WOOD);slab(w.at,D+.05,w.w+.44,.4,w.y-.07,.08,c,WOOD)
    slab(w.at,D+.2,.05,.05,w.y,w.h,c,WOOD)
  }
}

const cup=(m,a,b,y,c=0xefe6d4)=>m.lathe(a,b,[[0,y],[.026,y],[.036,y+.085],[.032,y+.085],[.03,y+.07],[0,y+.07]],c,FLAT,10)
const jar=(m,a,b,y,c)=>{m.drum(a,b,y,.07,.15,c,FLAT,.07,12);m.drum(a,b,y+.15,.052,.03,0xc23b2a,FLAT,.052,12)}
const kettle=(m,a,b,y)=>{
  m.lathe(a,b,[[0,y],[.105,y],[.125,y+.05],[.1,y+.14],[.05,y+.17],[.05,y+.185],[.012,y+.2],[.012,y+.225],[0,y+.225]],steel,METAL,18)
  m.beam(a+.1,b,y+.07,a+.2,b,y+.17,.028,steel,METAL)
  for(const [u,v,p,q] of [[-.09,.13,-.06,.27],[-.06,.27,.06,.27],[.06,.27,.09,.13]])m.beam(a+u,b,y+v,a+p,b,y+q,.014,dark)
}
const legs=(m,w,d,h,t,c)=>{for(const s of [-1,1])for(const k of [-1,1])m.box(s*(w/2-t),k*(d/2-t),t,t,0,h,c,WOOD)}
const goods={
  packets(m,y,rand){for(let a=-m.w/2+.09;a<m.w/2-.06;a+=.125){const h=.15+.1*rand();m.box(a,.02+.03*rand(),.108,.06,y,h,wrappers[Math.floor(rand()*10)],FLAT);if(rand()<.7)m.box(a,-.07,.1,.06,y,h+.03,wrappers[Math.floor(rand()*10)],FLAT)}},
  tins(m,y,rand){for(let a=-m.w/2+.09;a<m.w/2-.06;a+=.118){const h=.12+.11*rand(),c=wrappers[Math.floor(rand()*10)];m.drum(a,.03,y,.048,h,c,FLAT,.048,10);if(rand()<.5)m.drum(a,.03,y+h,.046,.012,steel,METAL,.046,10)}},
  soap(m,y,rand){for(let a=-m.w/2+.08;a<m.w/2-.05;a+=.14){const c=wrappers[Math.floor(rand()*10)],n=1+Math.floor(rand()*4);for(let k=0;k<n;k++)m.box(a,.02,.12,.13,y+k*.055,.05,c,FLAT)}},
  phones(m,y,rand){for(let a=-m.w/2+.07;a<m.w/2-.04;a+=.095)if(rand()<.88){m.box(a,.0,.078,.02,y,.155,wrappers[Math.floor(rand()*10)],FLAT);m.box(a,.012,.06,.004,y+.02,.115,0x22262c,FLAT)}},
  statues(m,y,rand){for(let a=-m.w/2+.14;a<m.w/2-.08;a+=.25){const k=.75+.4*rand(),c=rand()<.7?brass:copper
    // Seated figures: lotus, crossed legs, body, head and top knot.
    m.lathe(a,0,[[.07*k,y],[.078*k,y+.02*k],[.06*k,y+.045*k],[0,y+.045*k]],c,METAL,14);m.blob(a,.01,y+.068*k,.075*k,.024*k,.05*k,c,METAL)
    m.blob(a,-.004,y+.125*k,.038*k,.06*k,.028*k,c,METAL);m.blob(a,0,y+.205*k,.02*k,.027*k,.021*k,c,METAL);m.blob(a,0,y+.235*k,.009*k,.014*k,.009*k,c,METAL,8)}},
  cups(m,y,rand){for(let a=-m.w/2+.07;a<m.w/2-.04;a+=.092)if(rand()<.8)cup(m,a,.02,y,[0xefe6d4,0xd9e4ea,0xf0dcc0][Math.floor(rand()*3)])}
}
function seeded(m){let n=mix(Math.round(m.pos(0,0)[0]*997)+Math.round(m.pos(0,0)[1]*131)+7);return ()=>(n=mix(n+0x9e37))/4294967296}
const things={
  counter(m){
    m.box(0,0,m.w,m.d,0,m.h-.04,m.o.tiled?0xc9d6d2:0x9a6a44,m.o.tiled?TILE:WOOD);m.box(0,.01,m.w+.06,m.d+.06,m.h-.04,.04,0xb7b2a8,TILE)
    if(m.o.jars){const c=[0xd9a441,0x9b5a2c,0xe6cf9b,0xb8442f,0x6d3b22];for(let i=0;i<4;i++)jar(m,-m.w/2+.14+i*.17,-.06,m.h,c[i])}
    if(m.o.scale){m.box(m.w/2-.3,-.02,.24,.2,m.h,.09,0x3f6f9a,FLAT);m.drum(m.w/2-.3,-.02,m.h+.11,.13,.014,steel,METAL,.14,16);m.box(m.w/2-.3,.082,.12,.006,m.h+.025,.04,0xc8e6b0,FLAT)}
    if(!m.o.jars){m.box(.55,0,.2,.14,m.h,.1,0xb5482f,FLAT);m.drum(-.7,0,m.h,.05,.2,0x3b7a4b,FLAT,.03,12);m.drum(-.55,0,m.h,.05,.18,0xc23b2a,FLAT,.03,12)}
  },
  glass(m){
    m.box(0,0,m.w,m.d,0,.4,0x8f5e3a,WOOD);m.box(0,0,m.w,m.d,.4,.03,0xe9e2d3,PAINT)
    for(const a of [-1,1])for(const b of [-1,1])m.box(a*(m.w/2-.015),b*(m.d/2-.015),.03,.03,.43,m.h-.46,steel,METAL)
    m.box(0,0,m.w,m.d,m.h-.03,.025,0xc7d7da,TILE)
    const r=seeded(m)
    for(const y of [.43,.68]){if(y>.5)m.box(0,0,m.w-.05,m.d-.08,y-.012,.012,0xb8c8cc,TILE)
      for(let a=-m.w/2+.12;a<m.w/2-.08;a+=.15)for(const b of [-.1,.1]){if(r()<.18)continue
        const c=[brass,copper,steel,0x2f8f8a,0xb23a2c][Math.floor(r()*5)];r()<.5?m.lathe(a,b,[[.02,y],[.05,y+.035],[.046,y+.035],[.018,y+.008],[0,y+.008]],c,METAL,12):m.blob(a,b,y+.03,.032,.028,.032,c,METAL,8)}}
  },
  shelf(m){
    for(const s of [-1,1])m.box(s*(m.w/2-.015),0,.03,m.d,0,m.h,0x9a6b45,WOOD)
    m.box(0,-m.d/2+.01,m.w,.02,0,m.h,0x7f5636,WOOD)
    const r=seeded(m),n=m.o.goods==='statues'?5:6
    for(let k=0;k<=n;k++){const y=.12+(m.h-.16)*k/n;m.box(0,0,m.w-.04,m.d,y-.025,.025,0xa87a50,WOOD);if(k<n)goods[m.o.goods]?.(m,y,r)}
  },
  rack(m){
    for(const s of [-1,1])for(const b of [-1,1])m.box(s*(m.w/2-.015),b*(m.d/2-.015),.025,.025,0,m.h,0x8a9298,METAL)
    const r=seeded(m)
    for(const y of [.5,.86,1.2,1.52]){m.box(0,0,m.w,m.d,y-.02,.02,0xaab1b4,METAL);if(y<1.5)goods.cups(m,y,r);else for(let i=-1;i<2;i++)m.lathe(i*.28,0,[[0,y],[.09,y],[.11,y+.1],[.1,y+.1],[.085,y+.01],[0,y+.01]],steel,METAL,16)}
  },
  table(m){
    legs(m,m.w,m.d,m.h-.04,.05,0x7d5333);m.box(0,0,m.w-.08,m.d-.08,m.h-.1,.06,0x7d5333,WOOD);m.box(0,0,m.w,m.d,m.h-.04,.035,0xd8cdb6,TILE)
    m.drum(m.w*.36,0,m.h-.005,.034,.1,red,FLAT,.02,10);m.drum(m.w*.36,.09,m.h-.005,.03,.06,0xeeeae0,FLAT,.03,10)
  },
  bench(m){legs(m,m.w,m.d,m.h-.035,.045,0x6f4a2d);m.box(0,0,m.w,m.d,m.h-.04,.04,0x9d6e46,WOOD);m.box(0,0,m.w-.1,.03,.16,.04,0x6f4a2d,WOOD)},
  stool(m){for(const s of [-1,1])for(const k of [-1,1])m.box(s*.12,k*.12,.035,.035,0,.41,0x6f4a2d,WOOD);m.box(0,0,.32,.32,.4,.04,0x9d6e46,WOOD)},
  plastic(m){
    const c=0xb03a34
    for(const s of [-1,1])for(const k of [-1,1])m.box(s*.17,k*.17,.045,.045,0,k<0?.8:.42,c,FLAT)
    m.box(0,0,.42,.42,.41,.03,c,FLAT)
    for(const y of [.54,.64,.74])m.box(0,-.18,.36,.03,y,.055,c,FLAT)
    for(const s of [-1,1])m.box(s*.19,-.01,.04,.36,.62,.03,c,FLAT)
  },
  stove(m){
    m.box(0,0,m.w,m.d,0,m.h-.14,0xbfc6bd,TILE);m.box(0,0,m.w+.03,m.d+.02,m.h-.14,.03,0x8f8a82,CONCRETE)
    const y=m.h-.11,rings=m.w>1.3?[-.48,0,.46]:[-.28,.26]
    m.box(0,.03,m.w-.12,.4,y,.075,steel,METAL)
    for(const a of rings){m.drum(a,.02,y+.075,.07,.02,dark,FLAT,.06,12);m.drum(a,.24,y+.025,.022,.02,dark,FLAT,.022,8)
      for(const k of [0,1,2,3]){const s=Math.sin(k*1.571),c=Math.cos(k*1.571);m.beam(a+.05*s,.02+.05*c,y+.115,a+.14*s,.02+.14*c,y+.115,.014,dark)}}
    if(m.o.cook==='tea'){
      kettle(m,rings[0],.02,y+.12)
      m.lathe(rings[1],.02,[[0,y+.12],[.12,y+.12],[.14,y+.25],[.132,y+.25],[.115,y+.21],[0,y+.21]],0x8c9296,METAL,18);m.beam(rings[1]+.13,.02,y+.23,rings[1]+.32,.02,y+.26,.022,dark)
      m.drum(rings[1],.02,y+.205,.118,.006,0xb67a48,FLAT,.118,16)
    }else{
      // A tower of steamers.
      const a=rings[1];m.lathe(a,.02,[[0,y+.12],[.17,y+.12],[.19,y+.24],[.16,y+.24]],0x9fa6a9,METAL,20)
      for(let k=0;k<4;k++)m.lathe(a,.02,[[.17,y+.24+k*.095],[.185,y+.25+k*.095],[.185,y+.325+k*.095],[.17,y+.335+k*.095]],k&1?0xd0d5d8:0xbfc6ca,METAL,20)
      m.lathe(a,.02,[[.186,y+.62],[.15,y+.67],[.03,y+.7],[.03,y+.725],[0,y+.725]],steel,METAL,20)
      m.lathe(rings[0],.02,[[0,y+.12],[.14,y+.12],[.17,y+.3],[.162,y+.3],[.13,y+.27],[0,y+.27]],0x8c9296,METAL,18);kettle(m,rings[2],.02,y+.12)
    }
  },
  cylinder(m){m.lathe(0,0,[[.13,0],[.15,.03],[.16,.1],[.16,.44],[.11,.55],[.04,.58],[.04,.62],[0,.62]],0xb8352a,FLAT,20);m.lathe(0,0,[[.1,.56],[.115,.6],[.115,.69],[.1,.69]],0xb8352a,FLAT,14);m.drum(0,0,.6,.02,.09,brass,METAL,.02,8)},
  fridge(m){
    m.box(0,-.03,m.w,m.d-.06,0,m.h,0xb7342b,PAINT);m.box(0,m.d/2-.045,m.w-.06,.02,.22,m.h-.42,0x27343b,FLAT)
    const r=seeded(m)
    for(let k=0;k<5;k++){const y=.26+k*.25;m.box(0,m.d/2-.02,m.w-.08,.05,y-.02,.015,0xc3cbce,METAL)
      for(let a=-m.w/2+.09;a<m.w/2-.06;a+=.082){const c=[0x3a2418,0x3f9a4e,0xe58a20,0xb8d8e6,0xc9302a][Math.floor(r()*5)];m.drum(a,m.d/2-.005,y,.03,.13,c,FLAT,.026,8);m.drum(a,m.d/2-.005,y+.13,.013,.05,c,FLAT,.012,8)}}
    m.box(m.w/2-.06,m.d/2,.03,.04,.8,.32,steel,METAL)
  },
  sacks(m){
    const r=seeded(m),n=m.o.open?2:3
    for(let k=0;k<n;k++){const a=(k%2-.5)*.46*(k<2?1:0),y=k<2?.24:.52,c=[0xe9dfc8,0xd9d4c4,0xe4e8ea][Math.floor(r()*3)]
      m.blob(a,0,y,.24,k<2?.25:.13,.27,c,46,14)
      if(m.o.open){m.lathe(a,0,[[.2,.4],[.215,.54],[.185,.55],[.175,.5]],c,46,16);m.drum(a,0,.485,.18,.02,[0xf1ead8,0xd8902e][k],55,.18,16)}}
  },
  crates(m){for(let k=0;k<2;k++){const y=k*.4,c=k?0x2f6da0:0xb8372c;m.box(0,0,m.w,m.d,y,.3,c,FLAT);m.box(0,0,m.w-.05,m.d-.05,y+.27,.035,0x2c2620,FLAT);for(let a=-1;a<2;a++)for(let b=-1;b<2;b+=2)m.drum(a*.14,b*.08,y+.28,.03,.11,k?0x3f7a4e:0x4a2c1c,FLAT,.012,8)}},
  barrel(m){m.lathe(0,0,[[.24,0],[.26,.05],[.26,.3],[.272,.32],[.26,.34],[.26,.58],[.272,.6],[.26,.62],[.25,.82],[.2,.85],[.2,.86],[0,.86]],0x2d62a0,FLAT,24);m.drum(.05,.02,.86,.05,.1,0xc9d2d6,FLAT,.06,12)},
  bed(m){
    legs(m,m.w,m.d,.3,.07,0x6d4427);m.box(0,0,m.w,m.d,.24,.1,0x7d5031,WOOD);m.box(0,.02,m.w-.05,m.d-.08,.34,.14,0xe4dcc8,46)
    m.box(0,.36,m.w,m.d-.66,.46,.07,0x9b2f34,PAINT);m.box(0,.02,m.w+.01,.12,.525,.015,0xe8c25a,FLAT);m.box(0,.62,m.w+.01,.05,.527,.012,0xe8c25a,FLAT)
    m.blob(0,-.76,.55,.34,.075,.18,0xf1ede2,PLASTER,16);m.box(0,-m.d/2+.03,m.w,.05,0,.95,0x6d4427,WOOD)
  },
  night(m){m.box(0,0,m.w,m.d,.08,m.h-.08,0x8b5b38,WOOD);m.box(0,m.d/2,.3,.012,.3,.02,brass,METAL);legs(m,m.w,m.d,.1,.05,0x6d4427);m.drum(-.08,0,m.h,.04,.2,0xb8d8e6,FLAT,.035,12);m.drum(-.08,0,m.h+.2,.018,.03,0x2f6fae,FLAT,.018,8);cup(m,.09,.04,m.h)},
  workbench(m){
    legs(m,m.w,m.d,m.h-.04,.05,0x7d5333);m.box(0,0,m.w,m.d,m.h-.04,.04,0x4d6a5c,FLAT);m.box(0,.29,m.w,.02,.15,m.h-.2,0xb9c1bd,PAINT)
    // Lamp on an arm, tray of screws, an open phone, the soldering iron in its coil.
    m.drum(-.62,-.15,m.h,.07,.02,dark,FLAT,.07,14);m.beam(-.62,-.15,m.h+.02,-.5,-.12,m.h+.34,.018,steel,METAL);m.beam(-.5,-.12,m.h+.34,-.24,-.02,m.h+.42,.018,steel,METAL);m.lathe(-.22,0,[[.03,m.h+.44],[.09,m.h+.38],[.084,m.h+.38]],0x3c7a68,FLAT,14)
    m.box(-.2,.04,.08,.16,m.h,.01,0x1f2328,FLAT);m.box(-.09,.05,.078,.155,m.h,.006,0x5b9a86,FLAT)
    m.box(.24,.02,.3,.2,m.h,.03,0xd9d2c2,FLAT);for(let k=0;k<9;k++)m.box(.14+.1*(k%3),-.04+.06*Math.floor(k/3),.07,.04,m.h+.03,.01,wrappers[k],FLAT)
    m.box(.6,-.1,.22,.16,m.h,.13,0x34485c,FLAT);m.box(.6,-.018,.1,.006,m.h+.05,.05,0xd8483a,FLAT)
  },
  easel(m){for(const s of [-1,1]){m.beam(s*.36,.12,0,s*.3,-.1,1.5,.04,0x8b5b38,WOOD)}m.beam(0,-.24,0,0,-.08,1.4,.035,0x8b5b38,WOOD);for(const y of [.62,1.52])m.box(0,.02-(y-.6)*.12,.76,.04,y,.05,0x8b5b38,WOOD);for(let k=0;k<5;k++)m.drum(-.24+k*.12,.2,0,.035,.04,[0x2f6fae,0xb23a2c,0xe0ac48,0x3d8f4f,0xf1ead8][k],FLAT,.04,10)},
  bowls(m){
    legs(m,m.w,m.d,.44,.06,0x5b3a22);m.box(0,0,m.w,m.d,.44,.05,0x8f5e3a,WOOD);m.box(0,.02,m.w-.1,m.d-.08,.49,.012,0x8c2f35,FLAT)
    const n=Math.floor(m.w/.3)
    for(let i=0;i<n;i++){const a=-m.w/2+.18+i*(m.w-.36)/(n-1||1),r=.05+.018*((i*3)%5),y=.505
      m.lathe(a,.03,[[0,y],[r*.6,y],[r,y+r*.8],[r*.93,y+r*.8],[r*.55,y+.012],[0,y+.012]],[brass,copper,0xb98d4a][i%3],METAL,20)}
    m.beam(.12,.19,.52,.3,.17,.53,.024,0x7a3f24,WOOD)
  },
  // Clay hearth with two fire holes, firewood and the pot on it.
  chulo(m){
    m.box(0,0,m.w,m.d,0,.06,0xb8794f,46);for(const s of [-1,0,1])m.box(s*(m.w/2-.08),-.02,.16,.44,.06,.2,0xc58258,46);m.box(0,-.22,m.w,.1,.06,.2,0xc58258,46)
    for(const s of [-1,1]){m.box(s*.23,-.06,.28,.2,.06,.02,0x2a211d,FLAT);for(let k=0;k<3;k++)m.beam(s*.23-.05+k*.05,-.05,.1,s*.23-.08+k*.08,.36,.05,.032,0x7d5537,WOOD)}
    m.lathe(-.23,-.04,[[0,.27],[.12,.29],[.165,.36],[.15,.44],[.115,.47],[.135,.49],[.12,.49],[0,.46]],0x4a4744,METAL,20);kettle(m,.23,-.04,.27)
  },
  pots(m){
    for(const [a,b,k] of [[-.22,0,1],[.12,-.03,1.1],[.36,.08,.6]])m.lathe(a,b,[[0,0],[.1*k,.01],[.17*k,.13*k],[.165*k,.2*k],[.07*k,.29*k],[.065*k,.33*k],[.11*k,.37*k],[.1*k,.37*k],[0,.34*k]],k<1?brass:copper,METAL,22)
    m.box(0,-.1,m.w,.24,.78,.03,0x7d5333,WOOD)
    for(let i=0;i<5;i++)m.lathe(-.3+i*.15,-.09,[[0,.81],[.05,.81],[.066,.9],[.06,.9],[0,.88]],i&1?brass:steel,METAL,14)
  },
  grain(m){m.lathe(0,0,[[.2,0],[.29,.2],[.31,.5],[.27,.85],[.17,1],[.18,1.04],[.15,1.04],[0,1]],0xb0683f,46,24)},
  sink(m){m.box(0,0,m.w,m.d,0,.7,0xc7d2ce,TILE);m.box(0,0,m.w+.02,m.d+.02,.7,.16,0xdadedd,TILE);m.box(0,.02,m.w-.1,m.d-.12,.862,.004,0x6a7274,FLAT);m.beam(0,-.18,.92,0,-.18,1.08,.022,steel,METAL);m.beam(0,-.18,1.07,0,-.04,1.04,.022,steel,METAL)},
  cupboard(m){m.box(0,0,m.w,m.d,.06,m.h-.06,0x8a5a38,WOOD);m.box(0,m.d/2+.004,.012,.008,.12,m.h-.22,0x3c2415,FLAT);for(const s of [-1,1]){m.box(s*m.w/4,m.d/2+.005,m.w/2-.09,.012,.16,m.h-.3,0x9d6b45,WOOD);m.box(s*.06,m.d/2+.02,.018,.02,m.h*.5,.1,brass,METAL)}legs(m,m.w,m.d,.08,.06,0x5b3a22);if(m.h<1.7)for(let i=0;i<3;i++)m.blob(-.25+.25*i,0,m.h+.07,.12,.075,.14,[0xb23a4a,0x3f6f9a,0xd9a441][i],PLASTER,10)},
  // Straw mats and round cushions; one sits on the floor.
  mat(m){m.box(0,0,m.w,m.d,.002,.014,0xd9b878,46);for(const s of [-1,1])m.box(0,s*(m.d/2-.03),m.w,.035,.003,.016,0xa3372f,FLAT)},
  rug(m){m.box(0,0,m.w,m.d,.002,.01,0x8c2f35,PLASTER);m.box(0,0,m.w-.16,m.d-.16,.004,.011,0x26415f,PLASTER);m.box(0,0,m.w-.24,m.d-.24,.006,.012,0xa5443a,PLASTER);m.drum(0,0,.008,Math.min(m.w,m.d)*.24,.012,0xd8a850,PLASTER,Math.min(m.w,m.d)*.24,24)},
  cushion(m){m.drum(0,0,.015,.2,.05,0xa3543a,PLASTER,.19,18);m.drum(0,0,.05,.1,.018,0xd9a441,PLASTER,.09,16)},
  shoes(m){for(let i=0;i<3;i++)for(const s of [-1,1]){m.blob(-.26+i*.27+s*.055,0,.035,.045,.034,.125,[0x2f3338,0xb23a2c,0x3f6f9a][i],FLAT,10)}},
  pans(m){m.box(0,0,m.w,.03,.55,.04,0x6d4427,WOOD);for(let i=0;i<5;i++){const a=-m.w/2+.12+i*(m.w-.24)/4;m.beam(a,.03,.56,a,.03,.3,.016,dark);m.blob(a,.035,.2,.09,.09,.02,i&1?copper:0x3b3a39,METAL,14)}},
  posts(m){m.box(0,0,.26,.26,0,.1,0x8d8880,53);m.box(0,0,.17,.17,.1,m.h-.4,0x6b4529,27);m.box(0,0,.62,.2,m.h-.3,.14,0x6b4529,27)},
  basin(m){m.lathe(0,0,[[0,.01],[.15,.01],[.21,.17],[.2,.18],[.14,.03],[0,.03]],copper,METAL,20);m.drum(0,0,.09,.17,.004,0x6b8790,TILE,.17,18)},
  curtain(m){for(let i=0;i<5;i++)m.box(-m.w/2+.03+i*(m.w-.06)/4,(i&1?.02:-.02),m.w/5+.01,.03,.35,m.h-.05,i&1?0xc98f4a:0xb87c3c,PLASTER)}
}
// The kitchen god's shelf: a lamp, flowers and incense, in every shop.
export function shrine(batch,p,O){
  if(!p.puja)return
  const [x,y,z,r]=p.puja,s=r&1,put=(a,b,w,d,h0,h,c,id=WOOD)=>batch.box(O[0]+x+(s?b:a),O[1]+z+(s?a:b),s?d:w,s?w:d,y+h0,h,c,0,id)
  put(0,0,.46,.22,0,.025,0x7a4a2c);put(0,.0,.44,.02,.36,.02,0x7a4a2c)
  for(const k of [-1,1])put(k*.21,0,.02,.2,0,.38,0x7a4a2c)
  for(let i=0;i<7;i++)batch.blob(O[0]+x+(s?0:-.17+i*.056),O[1]+z+(s?-.17+i*.056:0),y+.35-.03*Math.sin(i/6*3.14),.026,.026,.026,i&1?0xf0a020:0xe0641c,FLAT,8)
  batch.lathe(O[0]+x+(s?0:.13),O[1]+z+(s?.13:0),[[0,y+.025],[.03,y+.025],[.012,y+.05],[.035,y+.07],[0,y+.06]],brass,METAL,12)
}
// What is on the table: [parts] drawn round `at`, y the table's height.
export function dish(batch,what,[x,z,y],O){
  const X=O[0]+x,Z=O[1]+z,plate=(r,c,id=METAL)=>batch.lathe(X,Z,[[0,y+.004],[r*.8,y+.004],[r,y+.024],[r*.97,y+.028],[r*.78,y+.012],[0,y+.012]],c,id,24)
  const dot=(a,b,w,h,c,id=FLAT,n=10)=>batch.blob(X+a,Z+b,y+.012+h*.7,w,h,w,c,id,n)
  if(what==='momo'){
    plate(.125,steel);for(let i=0;i<10;i++){const a=i*.63*(i<8?1.25:3.3),r=i<8?.086:.028;dot(Math.cos(a)*r,Math.sin(a)*r,.0235,.02,0xefe4cd);batch.blob(X+Math.cos(a)*r,Z+Math.sin(a)*r,y+.044,.007,.008,.007,0xe2d3b4,FLAT,6)}
    batch.lathe(X+.2,Z,[[0,y],[.03,y],[.042,y+.034],[.038,y+.034],[0,y+.026]],0xe8e2d4,FLAT,14);batch.drum(X+.2,Z,y+.024,.036,.005,0xc4401c,FLAT,.036,12)
  }else if(what==='thali'){
    plate(.17,brass);dot(0,0,.062,.034,0xf6f1e4,FLAT,14)
    for(const [a,c] of [[.4,0xd99a2c],[1.5,0x3f6e2e],[2.5,0xb5482a],[3.7,0x8c5a30],[4.9,0xe0b84a],[5.7,0x58862f]]){const u=Math.cos(a)*.115,v=Math.sin(a)*.115;batch.lathe(X+u,Z+v,[[0,y+.012],[.026,y+.012],[.034,y+.04],[.03,y+.04],[0,y+.032]],brass,METAL,12);batch.drum(X+u,Z+v,y+.034,.029,.004,c,FLAT,.029,10)}
  }else if(what==='sel'){
    plate(.11,steel);for(let k=0;k<2;k++)for(let i=0;i<16;i++){const a=i*.3927;dot((k?.02:-.02)+Math.cos(a)*.066,Math.sin(a)*.066,.016,.012+k*.012,k?0xb9702e:0xa9602a,FLAT,8)}
  }else if(what==='baji'){
    plate(.13,brass);dot(-.04,0,.055,.024,0xf3ecd8,55,12);dot(.055,-.03,.034,.022,0xd9a53a);dot(.05,.045,.026,.016,0xb8402a);dot(.0,.07,.02,.014,0x4a7a34)
  }
}
export const counts={types:Object.keys(things)}
