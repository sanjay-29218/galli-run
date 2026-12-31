// The pack of the hills (scripts/build.mjs `hills`, loaded by load.js after Play). Draws villages,
// platform, rapids, gates and boards, and brings the sports. Takes the relief from the game: `rise`.
import {frame,rect,hash,seat,PORCH,PI,cos,sin,abs,max,min,hypot,atan2,floor,round,tau} from './shape.js'
import {rapids,toward,place} from './rules.js'
import {rigs} from './rigs.js'
import {sports} from './sports.js'
import {words} from './words.js'
import {hallan} from './hallan.js'
import {boats} from '../boats/view.js'
const OCHRE=0xc27a45,WHITE=0xf4efe2,STONE=0xb8b0a2,SLATE=0x7d8388,WOOD=0x6b4a33,DARK=0x3a2c24,SILK=[0x2f63b5,0xf4f1e8,0xc8372e,0x3d9152,0xf0bd2e]
const shade=(c,k)=>(min(244,(c>>16)*k)<<16)|(min(244,(c>>8&255)*k)<<8)|min(244,(c&255)*k)
const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]

// A row of standing crop as two cards of blades, drawn like the valley's own (`rowPiece` in src/crops.js, which
// would bring half the game into this pack). Mustard is tall and green, millet ripe and short.
const CROP={mustard:{h:1.22,lean:.19,blades:10,id:111,c:0x7c9e4a},millet:{h:.21,lean:.085,blades:24,id:112,c:0xe4cc92}}
function row(b,p,q,kind,r,far){
  const R=CROP[kind],L=hypot(q[0]-p[0],q[1]-p[1]),n=max(2,round(L*R.blades*(far?.62:1))),px=-(q[1]-p[1])/L,pz=(q[0]-p[0])/L,H=R.h*(.85+.3*hash(r)),u=3+floor(hash(r+2)*170)
  for(const s of far?[1]:[1,-1]){
    const o=.035*s,d=o+(far?.3:1)*R.lean*s,N=[px*s*.8,1,pz*s*.8],at=(a,k,y,U,v)=>b.vert([a[0]+px*k,a[1]+pz*k],y,shade(R.c,.92+.16*hash(r+s)),R.id,U,v,N)
    for(const [a,k,y,U,v] of [[p,o,-.03,u,0],[q,o,-.03,u+n,0],[q,d,H,u+n,1],[p,o,-.03,u,0],[q,d,H,u+n,1],[p,d,H,u,1]])at(a,k,y,U,v)
  }
}

export default function hills(game){
  const {rise,index}=game
  // Everything of a building stands on one height H; the city adds the ground under each corner again.
  function plumb(b,H,make){
    const put=b.vert,own=Object.hasOwn(b,'vert')
    b.vert=function(p,y,...r){put.call(this,p,y+H-rise(p[0],p[1]),...r)}
    try{make()}finally{if(own)b.vert=put;else delete b.vert}
  }
  // Painted words, centred. `put(along,up)` gives [[x,z],height].
  function letters(b,word,put,size,c){
    const w=words[word];if(!w)return
    const k=size/100
    for(const i of w[2]){const [p,y]=put((w[1][2*i]-w[0]/2)*k,w[1][2*i+1]*k);b.vert(p,y,c,50,0,0)}
  }
  function flags(b,p,y0,q,y1,sag,near){
    const l=hypot(q[0]-p[0],q[1]-p[1]),n=near?max(4,round(l/.36)):6,Y=t=>y0+(y1-y0)*t-4*sag*t*(1-t),h=near?.3:.34
    for(let i=0;i<n;i++){const t=i/n,u=(i+.84)/n,a=mix(p,q,t),e=mix(p,q,u),s=.07*sin(i*2.3);b.quad([[[a[0]+s,a[1]-s],Y(t)-h],[[e[0]+s,e[1]-s],Y(u)-h],[e,Y(u)],[a,Y(t)]],SILK[i%5],50)}
    if(near)for(let i=0;i<6;i++)b.beam(mix(p,q,i/6),mix(p,q,(i+1)/6),Y(i/6)+.012,Y((i+1)/6)+.012,.014,0x75675a,50)
  }

  // ---- Houses of stone and clay under slate.
  // Walls between two corners: bare stone at the foot, ochre up to the sill, lime white above.
  function face(b,p,q,h,style,near){
    const l=hypot(q[0]-p[0],q[1]-p[1]),W=(y,t,c,id=50)=>b.wall(p,q,y,t,c,id,l/2.4,(t-y)/2.4)
    W(-3.2,.24,STONE,53)
    if(style===2){W(.24,1.15,shade(OCHRE,1),50);W(1.15,h-.5,0xc9c1b2,53);W(h-.5,h,WHITE,51)}
    else{W(.24,style===1?.95:1.5,OCHRE,50);W(style===1?.95:1.5,h,style===3?shade(OCHRE,1.12):WHITE,style===3?50:51)}
  }
  function opening(b,P,a,u,v,w,y,h,door,near){
    b.box(...P(u,v),w,.1,y,h,door?0x5a3a28:DARK,a,30,30)
    if(!near)return
    for(const s of [-1,1])b.box(...P(u+s*(w/2+.05),v+.02),.11,.17,y-(door?0:.06),h+.12,WOOD,a,30,30)
    b.box(...P(u,v+.02),w+.34,.19,y+h,.12,WOOD,a,30,30)
    if(door){b.box(...P(u,v+.07),.03,.04,y,h,DARK,a,40,40);b.blob(...P(u+.12,v+.1),y+h*.5,.035,.035,.03,0xb99b55,56,6)}
    else{b.box(...P(u,v+.03),w+.3,.2,y-.1,.08,WOOD,a,30,30);for(let i=1;i<4;i++)b.box(...P(u-w/2+w*i/4,v+.05),.035,.05,y,h,WOOD,a,30,30)}
  }
  function maize(b,P,v,y,from,to,s){
    // Cobs tied by their husks, side by side under the eaves.
    b.beam(P(from,v),P(to,v),y+.07,y+.07,.045,WOOD,30)
    const n=max(2,floor((to-from)/.24))
    for(let i=0;i<n;i++){const u=from+(i+.5)*(to-from)/n,h=.3+.14*hash(s+i),c=[0xe3a32e,0xeab447,0xd98f2a,0xefc765][floor(hash(s*3+i)*4)];b.box(...P(u,v),.17,.15,y-h,h,c,0,63,63,.72)}
    b.beam(P(from+.05,v),P(to-.05,v),y+.03,y+.03,.1,0xe8dcb4,63) // the husks they hang by
  }
  function roofs(b,h,y,near){
    const {w,d,P}=h,o=near?.55:.5,up=d*.33,id=35
    if(h.kind===1){
      // Round ends: the slates turn round the corner towards the ends of a short ridge.
      const n=near?9:5,r=d/2+o,e=w/2-d/2,rim=[]
      for(const s of [1,-1])for(let i=0;i<=n;i++){const t=(i/n-.5)*PI;rim.push([P(s*(e+r*cos(t)),s*r*sin(t)),s])}
      const top=s=>P(s*max(.18,e*.9),0),Y=y-.26,T=y+up+.25
      rim.forEach(([p,s],i)=>{
        const [q,t]=rim[(i+1)%rim.length]
        if(s===t){b.vert(p,Y,SLATE,id,0,1.4);b.vert(q,Y,SLATE,id,.6,1.4);b.vert(top(s),T,SLATE,id,.3,0);if(near)b.wall(p,q,Y-.07,Y,shade(SLATE,.7),35,.5,.05)}
        else{b.quad([[p,Y],[q,Y],[top(t),T],[top(s),T]],SLATE,id,w/2,1.4);if(near)b.wall(p,q,Y-.07,Y,shade(SLATE,.7),35,w/2,.05)}
      })
      if(near)b.box(...P(0,0),max(.6,e*2),.34,T-.07,.12,shade(SLATE,.8),h.a,35,35)
      return
    }
    const slope=up/(d/2),Y=y-o*slope
    for(const s of [-1,1]){
      b.quad([[P(-w/2-o,s*(d/2+o)),Y],[P(w/2+o,s*(d/2+o)),Y],[P(w/2+o,0),y+up],[P(-w/2-o,0),y+up]],h.kind===2?h.seed%2?0x4f86a8:0x5c8f6a:shade(SLATE,.92+.16*hash(h.seed)),h.kind===2?57:id,w/2.2,hypot(d/2+o,up)/2.2)
      if(near)b.quad([[P(-w/2-o,s*(d/2+o)),Y-.08],[P(w/2+o,s*(d/2+o)),Y-.08],[P(w/2+o,s*(d/2+o)),Y],[P(-w/2-o,s*(d/2+o)),Y]],shade(SLATE,.62),id,w/2,.05)
      const p=P(s*w/2,-d/2),q=P(s*w/2,d/2),m=P(s*w/2,0)
      b.wall(p,q,y,y+up,h.seed%4===1?WOOD:WHITE,h.seed%4===1?30:51,d/3,up/3,m,m)
    }
    if(near&&h.kind!==2){b.box(...P(0,0),w+2*o,.3,y+up-.05,.11,shade(SLATE,.8),h.a,35,35);for(let k=0;k<5;k++){const u=(hash(h.seed+k)-.5)*w,s=k%2?1:-1,t=.25+.5*hash(h.seed*2+k);b.blob(...P(u,s*t*d/2),y+up*(1-t)+.06,.13,.08,.11,STONE,53,6)}}
  }
  function drawHouse(b,h,near){
    const {P,w,d,a,kind,seed}=h,H=seat(h,rise),style=seed%4,school=kind===2
    plumb(b,H,()=>{
      const y=kind===1?2.5:school?2.75:h.storeys===2?4.35:2.55
      if(kind===1){
        const n=near?9:5,r=d/2,e=w/2-r,rim=[]
        for(const s of [1,-1])for(let i=0;i<=n;i++){const t=(i/n-.5)*PI;rim.push([P(s*(e+r*cos(t)),s*r*sin(t)),[s*cos(a+t),s*sin(a+t)]])}
        rim.forEach(([p,m],i)=>{
          const [q,k]=rim[(i+1)%rim.length]
          for(const [y0,y1,c,id] of [[-3.2,.24,STONE,53],[.24,1.35,OCHRE,50],[1.35,y,WHITE,51]]){
            const f=(p,y,u,n)=>b.vert(p,y,c,id,u/2,-y/2.4,[n[0],0,n[1]]),u=i*.8;f(p,y0,u,m);f(q,y0,u+.8,k);f(q,y1,u+.8,k);f(q,y1,u+.8,k);f(p,y1,u,m);f(p,y0,u,m)
          }
        })
      }else{
        const c=[P(-w/2,d/2),P(w/2,d/2),P(w/2,-d/2),P(-w/2,-d/2)]
        c.forEach((p,i)=>face(b,p,c[(i+1)%4],y,school?1:style,near))
      }
      const v=d/2+.03,span=kind===1?max(1.6,w-d+1.2):w
      if(school){
        // Three rooms: a blue door and a barred window each.
        const n=max(2,round(w/3.6))
        for(let i=0;i<n;i++){const u=(i+.5)*w/n-w/2;opening(b,P,a,u-.75,v,.95,.05,1.95,true,near);b.box(...P(u-.75,v+.06),.86,.05,.08,1.85,0x2f6f9f,a,50,50);opening(b,P,a,u+.75,v,1.05,1,1.05,false,near)}
        if(near){
          b.box(...P(0,v+.02),min(w*.6,4.6),.06,2.18,.46,0x2f5f8a,a,50,50)
          letters(b,'school',(l,t)=>[P(l,v+.06),2.29+t],.26,0xf4f1e8)
          // The bell is a piece of railway line on a wire.
          const p=P(w/2+.1,d/2+.5);b.beam(P(w/2-.2,d/2+.5),p,2.35,2.35,.05,WOOD,30);b.box(...p,.07,.05,1.5,.72,0x5e5a55,a,56,56)
        }
      }else{
        opening(b,P,a,kind===1?0:-w*.14,v,.92,.03,1.75,true,near)
        for(const u of kind===1?[]:[-w*.38,w*.26])opening(b,P,a,u,v,.62,1,.72,false,near)
        if(h.storeys===2)for(const u of [-w*.32,0,w*.32])opening(b,P,a,u,v,.7,2.95,.8,false,near)
        if(near&&h.storeys===2)b.box(...P(0,v),w,.14,2.42,.14,WOOD,a,30,30)
      }
      roofs(b,h.roof??h,y,near)
      if(near&&!school)maize(b,P,v+.2,(kind===1?y-.36:y-.42),-span/2+.3,span/2-.3,seed)
      if(h.porch){
        // The pidi: a clay bench as long as the house, posts and a lean-to of slate.
        const o=d/2+PORCH,len=kind===1?span+.6:w
        b.box(...P(0,d/2+PORCH/2),len,PORCH,-2.4,2.4,OCHRE,a,50,50)
        const e=h.storeys===2?2.3:null
        for(const s of [-1,1])b.box(...P(s*(h.w/2-.18),o-.14),.13,.13,0,e?1.98:kind===1?2.1:2.12,WOOD,a,30,30)
        if(e){b.quad([[P(-w/2-.3,o+.3),1.92],[P(w/2+.3,o+.3),1.92],[P(w/2+.3,d/2),2.72],[P(-w/2-.3,d/2),2.72]],shade(SLATE,1.04),35,w/2.2,.8);b.beam(P(-w/2,o-.14),P(w/2,o-.14),2.02,2.02,.12,WOOD,30)}
        else if(near)b.beam(P(-h.w/2+.1,o-.14),P(h.w/2-.1,o-.14),kind===1?2.12:2.14,kind===1?2.12:2.14,.1,WOOD,30)
        if(near&&!school){
          // What stands on it: a basket, a brass pot, a mat of millet drying.
          const q=P(w*.32,d/2+.5);b.lathe(...q,[[.14,0],[.27,.42],[.29,.44],[.26,.44]],0xb68a4e,63,9,.6);b.blob(...P(w*.12,d/2+.45),.15,.17,.16,.17,0xc49a48,56,9)
          if(seed%3===0)b.box(...P(-w*.36,d/2+.75),1.1,.8,0,.03,0x9a5a36,a,63,63)
        }
      }
    })
  }

  // ---- What stands between the houses.
  function chautari(b,p,near){
    const [x,z]=p,y=game.ring(p),n=near?20:10
    plumb(b,y,()=>{
      for(const [r,lo,hi] of [[2.95,-1.6,.36],[1.98,.3,.7]]){
        const at=i=>[x+r*(.98+.04*hash(i%n+r))*cos(i*tau/n),z+r*(.98+.04*hash(i%n+r))*sin(i*tau/n)]
        for(let i=0;i<n;i++){
          b.wall(at(i),at(i+1),lo,hi,shade(STONE,.9+.2*hash(i*3+r)),53,r*tau/n/1.6,(hi-lo)/1.6)
          for(const q of [at(i),at(i+1),[x,z]])b.vert(q,hi,0xc6bfb0,54,q[0]/2,q[1]/2)
        }
      }
      if(!near)return
      // Vermilion, a few marigolds and two old stones at the foot of the tree.
      for(const t of [2.2,2.8]){b.blob(x+.95*cos(t),z+.95*sin(t),.86,.13,.2,.11,0x77706a,53,7);b.blob(x+1.03*cos(t),z+1.03*sin(t),.95,.05,.05,.04,0xc4342a,50,6)}
      for(let i=0;i<7;i++)b.blob(x+1.25*cos(2.1+i*.12),z+1.25*sin(2.1+i*.12),.73,.045,.03,.045,0xf0a020,50,5)
    })
  }
  function tap(b,p,near){
    const P=frame(p,p[2]);plumb(b,rise(p[0],p[1]),()=>{
      b.box(...P(0,.35),1.7,1.5,-.8,.88,0xb9b6ad,p[2],48,48);b.box(...P(0,0),.32,.32,0,1.15,0xc3bfb4,p[2],49,48,.9)
      if(!near)return
      b.beam(P(0,.12),P(0,.36),.92,.92,.05,0x9aa3a6,56);b.box(...P(0,.36),.05,.05,.8,.1,0xb8933f,p[2],56,56)
      b.box(...P(0,.37),.022,.022,.1,.7,0xcfe2e6,p[2],56,56) // the water that always runs
      b.lathe(...P(.0,.42),[[.13,.09],[.2,.2],[.21,.34],[.11,.46],[.14,.53]],0xc8963e,56,12,.6) // a gagri under it
      b.lathe(...P(.52,.62),[[.14,.09],[.17,.4],[.17,.42]],0x3d78b0,50,10,.6)
    })
  }
  function dhara(b,p,near){
    // The uphill side is a wall of cut stone with spouts; the water crosses the paving and goes to the fields.
    const P=frame(p,p[2]),a=p[2],H=max(rise(...P(0,.4)),rise(...P(0,1.6))-.3)
    plumb(b,H,()=>{
      b.box(...P(0,-1.15),4.2,.5,-2,4,shade(STONE,.95),a,53,54);b.box(...P(0,-1.12),4.4,.62,2,.13,0xc9c2b3,a,54,54)
      for(const s of [-1,1])b.box(...P(s*1.95,-.35),.36,1.5,-2,2.85,STONE,a,53,54)
      b.box(...P(0,.25),3.6,2.4,-2,2.05,0xaaa498,a,54,54)
      for(const u of near?[-1.1,0,1.1]:[]){
        b.beam(P(u,-.95),P(u,-.48),1.12,1.06,.13,0x8d877c,53);b.blob(...P(u,-.46),1.08,.09,.09,.1,0x8d877c,53,8)
        const q=P(u,-.36),r=P(u,-.2);b.beam(q,r,1.02,.62,.045,0xd6e6ea,56);b.beam(r,P(u,-.16),.62,.06,.05,0xd6e6ea,56)
        b.box(...P(u,.0),.5,.5,.05,.02,0x8fa3a4,a,52,52)
      }
      if(near){b.box(...P(0,-.88),.5,.06,1.42,.42,0x857f74,a,53,53);b.blob(...P(0,-.84),1.62,.1,.15,.05,0xc4342a,50,8)}
    })
  }
  function shed(b,p,near){
    const P=frame(p,p[2]),a=p[2],H=max(rise(...P(-1.6,-1.6)),rise(...P(1.6,-1.6)),rise(...p))-.02
    plumb(b,H,()=>{
      b.box(...P(0,-1.75),3.7,.26,-1.4,2.9,STONE,a,53,53)
      for(const s of [-1,1])for(const v of [-1.6,1.5])b.box(...P(s*1.75,v),.15,.15,-2.4,v<0?4.6:4.05,WOOD,a,30,30)
      // Straw on bamboo, thick at the edge.
      const E=(u,v)=>P(u*2.15,v*2.2)
      for(const t of [0,near?.16:0])b.quad([[E(-1,1),1.5+t],[E(1,1),1.5+t],[E(1,-1),2.3+t],[E(-1,-1),2.3+t]],t?0xc9a45c:0x8a6d3e,63,2.2,2.2)
      if(!near)return
      for(const [q,r,y,h] of [[E(-1,1),E(1,1),1.5,1.5],[E(-1,1),E(-1,-1),1.5,2.3],[E(1,1),E(1,-1),1.5,2.3],[E(-1,-1),E(1,-1),2.3,2.3]])b.quad([[q,y],[r,h],[r,h+.16],[q,y+.16]],0xb08c4c,63,2,.1)
      b.box(...P(0,-1.25),2.4,.5,-.6,1.1,0x9a8f7e,a,53,53);b.box(...P(0,-1.25),2.2,.36,.5,.1,0x7f9a44,a,63,63)
    })
  }
  function stack(b,p,near){
    // Straw round a pole, wide in the middle, narrow at the foot, the pole showing at the top.
    const [x,z]=p,s=.9+.25*hash(x+z)
    b.lathe(x,z,near?[[.75,-.3],[.95,.35],[1.12*s,1.15],[1.02*s,1.75],[.7*s,2.35],[.3,2.85],[.1,3.05]]:[[.8,-.3],[1.1*s,1.2],[.7*s,2.3],[.1,3]],0xcba65c,63,near?14:6,1.3)
    b.drum(x,z,-.2,.05,3.75,WOOD,30,.035,5)
    if(near)for(let i=0;i<18;i++){const t=i*2.4,h=.3+2.2*hash(i+x);b.beam([x+1.02*cos(t)*(1-h/5),z+1.02*sin(t)*(1-h/5)],[x+1.2*cos(t+.1)*(1-h/5),z+1.2*sin(t+.1)*(1-h/5)],h,h-.24,.05,shade(0xd2b06a,.85+.3*hash(i)),63)}
  }
  function rack(b,p,near){
    // Maize on a tall frame out of reach of the goats.
    const [x,z]=p,P=frame(p,p[2]);for(const [u,v] of [[-.4,-.4],[.4,-.4],[.4,.4],[-.4,.4]])b.drum(...P(u,v),-.4,.045,3.5,WOOD,30,.04,5)
    b.lathe(x,z,[[.42,1.1],[.62,1.25],[.6,2.5],[.38,2.75]],0xe0a236,63,near?12:6,.5)
    b.lathe(x,z,[[.86,2.68],[.5,3.0],[.05,3.4]],0xb9985a,63,near?12:6,.8)
    if(near)for(let i=0;i<24;i++){const t=i*2.399,y=1.25+i*.05;b.blob(x+.62*cos(t),z+.62*sin(t),y,.07,.14,.07,i%4?0xe9b23c:0xd88e2c,50,5)}
  }
  function field(b,[x,z,a,kind],near,k){
    const P=frame([x,z],a),W=10.6,D=3.1
    // Which side is downhill gets the dry wall.
    const s=rise(...P(0,2))<rise(...P(0,-2))?1:-1,H=rise(...P(0,-s*1.2))
    plumb(b,H,()=>{
      const wall=(p,q)=>b.wall(p,q,-2.4,.06,shade(STONE,.86),53,4,1.3)
      wall(P(-W/2,s*D/2),P(W/2,s*D/2));wall(P(-W/2,s*D/2),P(-W/2,-s*D/2));wall(P(W/2,s*D/2),P(W/2,-s*D/2))
      b.flat(rect([x,z],W,D,a),.06,0x9b7b58,46,undefined,2.5)
    })
    plumb(b,H+.09,()=>{
      for(let r=0;r<(near?6:3);r++){const v=(r+.5)/(near?6:3)*(D-.5)-(D-.5)/2;for(let i=0;i<(near?5:2);i++){const n=near?5:2,w=(W-.6)/n;row(b,P(-W/2+.3+i*w,v),P(-W/2+.3+(i+1)*w-.04,v),kind?'millet':'mustard',k*31+r*7+i,!near)}}
      if(near&&kind)for(let i=0;i<26;i++){const q=P((hash(i+k)-.5)*(W-.8),(hash(i*2.7+k)-.5)*(D-.7)),y=.55+.3*hash(i*5);b.beam(q,[q[0]+.05,q[1]],0,y,.02,0xa89a52,63);b.blob(q[0]+.05,q[1],y+.04,.08,.07,.08,0x8a4a2a,50,4)} // fists of finger millet
    })
  }
  function steps(b,s,near){
    const {P,L,n,a,top,w}=s,h=top(),k=near?1:3
    for(let i=0;i<n;i+=k){const u=(i+k/2)*L/n,H=h[min(n-1,i+k-1)];plumb(b,H,()=>b.box(...P(u,0),L/n*k+.02,w,-.5,.5,shade(0xc4bdae,.9+.2*hash(i+a)),a,53,54))}
  }
  // In steps: src/places.js takes one per picture, so that no picture has to wait for a whole village.
  function* village(b,near,{v,houses,stairs}){
    for(const h of houses){drawHouse(b,h,near);if(near)yield}
    if(v.bar)chautari(b,v.bar,near)
    if(v.dhara)dhara(b,v.dhara,near)
    for(const s of v.sheds)shed(b,s,near)
    for(const s of v.stacks)stack(b,s,near)
    if(near)yield
    for(const [i,f] of v.fields.entries()){field(b,f,near,i+v.at[0]);if(near)yield}
    for(const s of stairs)steps(b,s,near)
    if(v.tap&&near)tap(b,v.tap,near)
    if(near)for(const s of v.racks)rack(b,s,near)
    v.flags.forEach((f,i)=>{
      // Lungta: from a tall pole down to the eaves of the nearest house, never across a street low down.
      b.drum(...f,-.4,.06,7,0xcdbb94,30,.035,6)
      const h=houses.reduce((m,o)=>hypot(o.x-f[0],o.z-f[1])<hypot(m.x-f[0],m.z-f[1])?o:m)
      const q=[h.x,h.z],y=seat(h,rise)-rise(...q)+(h.kind===1?2.5:h.storeys===2?4.35:2.55)+h.d*.33+.1
      if(hypot(q[0]-f[0],q[1]-f[1])<26)flags(b,f,6.4,q,y,.7,near)
      else b.quad([[f,2.6],[[f[0]+.55,f[1]+.1],2.5],[[f[0]+.55,f[1]+.1],6.2],[f,6.3]],SILK[i%5],50)
    })
  }

  // ---- The platform on the bridge.
  function bungee(b,near,{span,stage:S,site,deck}){
    const {at,t,half,yaw,foot,first,lip,high,steps}=S,H=deck(),RED=0xc23a2c,STEEL=0xa9b2b6,h0=-high
    const box=(u,o,w,d,y,h,c,id=56,top=id)=>b.box(...at(t+u,o),w,d,y,h,c,yaw,id,top)
    const bar=(u,o,y,w,p,z,r=.06,c=STEEL)=>b.beam(at(t+u,o),at(t+w,p),y,z,r,c,56)
    plumb(b,H,()=>{
      const n=steps,d=(first-foot)/n
      for(let i=0;i<n-1;i++){const y=h0+high*(i+1)/n;box(0,foot+(i+.5)*d,half*2,d+.03,y-.05,.05,0x8f989c,56);if(near)box(0,foot+i*d+.02,half*2,.04,y-.05,.055,0xe9bf3a,50)}
      box(0,first+(lip-first)/2-d/2+.02,half*2,lip-first+d+.02,-.09,.09,0x7f888c,56)
      if(near)for(let o=first;o<lip;o+=.34)box(0,o,half*2,.03,0,.006,0x565e62,56)
      // Yellow and black at the lip, and nothing beyond it.
      for(let i=0;i<8;i++)box(-half+half*(i+.5)/4,lip-.14,half/4,.26,0,.012,i%2?0x24262a:0xf2c531,50)
      for(const s of [-1,1]){
        const e=s*half
        bar(e,foot,h0-.02,e,first,-.12,.14,RED);bar(e,first,-.1,e,lip,-.1,.18,RED)
        // Struts back to the girders under the road.
        bar(e,lip-.3,-.2,e,foot+.7,-3.1,.16,RED);bar(e,(lip+first)/2,-.2,e,foot+.7,-3.1,.11,RED)
        for(const y of [.55,1.08]){bar(e,first,y,e,lip,y);bar(e,foot,h0+y,e,first,y)}
        for(const o of [foot+.05,first,(first+lip)/2,lip])box(e,o,.08,.08,o<first?h0:0,1.12,RED)
        if(near)for(let o=first+.2;o<lip;o+=.24)box(e,o,.02,.02,.05,1,STEEL)
      }
      if(near)for(let k=0;k<4;k++)bar(k%2?half:-half,first+k,-.24,k%2?-half:half,first+k+1,-.24,.07,RED)
      // The gantry with the wheel the cord runs over, and the winch.
      for(const s of [-1,1]){box(s*half,lip-1.3,.12,.12,0,2.95,RED);bar(s*half,lip-1.3,2.9,s*.25,lip-.05,3.05,.1,RED)}
      bar(-half,lip-1.3,2.95,half,lip-1.3,2.95,.14,RED);bar(-.3,lip-.05,3.05,.3,lip-.05,3.05,.12,RED)
      b.drum(...at(t,lip-.05),2.72,.16,.12,0x3a4044,56,.16,12)
      // It hangs on a bracket outside the railing, where nobody walks into it.
      const w=-half-.42,q=first+1.2;box(w,q,.6,.7,.3,.34,0x47535a,56);for(const s of [-1,1])bar(-half,q+s*.25,.02,w-.2,q+s*.25,.3,.07,RED)
      b.beam(at(t+w,q-.3),at(t+w,q+.3),.84,.84,.3,0xd8b23a,63);bar(w,q+.05,.95,0,lip-.05,2.86,.02,0x24262a)
      if(near){
        // Cords by weight, coiled on pegs: yellow, red, blue.
        for(const [i,c] of [0xe0b030,0xc0392b,0x2f6fae].entries())b.lathe(...at(t+half-.16,first+1.3+i*.5),[[.05,.55],[.13,.6],[.13,1],[.05,1.05]],c,63,8,.3)
      }
      flags(b,at(t-half,first),1.1,at(t-half,lip-1.3),2.9,.12,near)
      // The board faces the road.
      box(0,foot+.55,2.5,.09,1.5,.95,0x1f4f7a,50);for(const s of [-1,1])box(s*1.2,foot+.55,.09,.09,h0,1.5+high,RED)
      if(near)for(const [w,y,s,c] of [['bungee',2,.34,0xffdf86],['bungeeEn',1.62,.25,0xf4f1e8]])letters(b,w,(l,u)=>[at(t+l,foot+.49),y+u],s,c)
    })
  }

  // ---- The Seti below the gorge.
  let run=null
  const water=()=>run??=rapids(game.baked.river,rise)
  function rapidsPart(b,near,{from,to,banks}){
    const w=water()
    for(const q of w.rocks)if(q.i>=from&&q.i<to){
      const n=near?12:6
      b.blob(q.x,q.z,-.05,q.r*1.05,q.r*.8,q.r*.85,0xb9b6ae,53,n,hash(q.i)*3,1.6)
      if(near)b.blob(q.x+q.r*.6,q.z+q.r*.3,-.1,q.r*.55,q.r*.45,q.r*.6,0xa9a69e,53,9,hash(q.i*3),1.4)
      // White water piles up above it and trails off below.
      const s=w.st[q.i],a=atan2(s.v,s.u),P=frame([q.x,q.z],a)
      for(let i=0;i<(near?9:3);i++){const u=-q.r*.9+i*.5,o=(i%2?1:-1)*(q.r*.55+i*.1);b.blob(...P(u,o),.03,.5,.07,.2,0xf2f6f4,50,6,a)}
    }
    if(!banks)return
    const [p,k]=banks,P=frame(p,.6)
    for(const s of [-1,1])b.box(...P(s*3.2,0),.14,.14,-.4,3.3,0xcdbb94,.6,30,30)
    b.quad([[P(-3.1,0),1.9],[P(3.1,0),1.9],[P(3.1,0),2.75],[P(-3.1,0),2.75]],k?0x2f7f5a:0xc8432f,50)
    if(near){letters(b,k?'finish':'raft',(l,u)=>[P(l,.03),2.16+u],.4,0xf4f1e8);letters(b,k?'finish':'raft',(l,u)=>[P(-l,-.03),2.16+u],.4,0xf4f1e8)
      if(!k)for(let i=0;i<5;i++)b.blob(...P(-2.2+i*.42,1.2),.13,.17,.13,.2,[0xe8452f,0xf2c531,0x2f7fc4,0x3f9b52,0xf4f1e8][i],50,9)}
    flags(b,P(-3.2,0),2.85,P(3.2,0),2.85,.3,near)
  }

  // ---- Gates of the downhill.
  function gate(b,near,{c,i,last}){
    const [x,z,a,h]=c,P=frame([x,z],a),col=i===0?0x3d9152:last?0xc8372e:0xf0bd2e
    for(const s of [-1,1]){b.drum(...P(0,s*h),-.4,.05,3.6,0xc2a164,30,.04,near?7:4);b.quad([[P(0,s*h),2.1],[P(.5,s*(h+.05)),2.05],[P(.5,s*(h+.05)),3.0],[P(0,s*h),3.05]],col,50)}
    b.beam(P(0,-h),P(0,h),3.05,3.05,.06,0xc2a164,30)
    if(i===0||last)flags(b,P(0,-h),3.0,P(0,h),3.0,.12,near)
    b.box(...P(0,0),.07,min(2.2,h*1.5),2.55,.44,i===0?0x2f7f5a:0x24303a,a,50,50)
    if(near)for(const s of [-1,1])letters(b,i===0?'start':last?'finish':'n'+i,(l,u)=>[P(s*-.05,-s*l),2.66+u],.25,0xf4f1e8)
  }

  // ---- A board that names what stands behind it.
  function view(b,near,{v,peaks}){
    const P=frame(v.at,v.turn),a=v.turn,H=rise(...v.at),W=3.3
    plumb(b,H,()=>{
      for(const s of [-1,1])b.box(...P(s*1.35,-1.1),.4,.55,-1.6,2.3,STONE,a,53,54)
      // A sloping panel: the low edge towards the reader.
      const put=(l,t)=>[P(l,-.78-t*.62),.74+t*.42]
      b.quad([put(-W/2,0),put(W/2,0),put(W/2,1),put(-W/2,1)].map(([p,y])=>[p,y]),0x274a5e,50)
      b.quad([put(-W/2,0),put(W/2,0),put(W/2,1),put(-W/2,1)].map(([p,y])=>[p,y-.07]),WOOD,30)
      for(const t of [0,1]){const [p,y]=put(-W/2,t),[q]=put(W/2,t);b.beam(p,q,y+.02,y+.02,.07,WOOD,30)}
      for(const s of [-1,1]){const [p,y]=put(s*W/2,0),[q,z]=put(s*W/2,1);b.beam(p,q,y+.02,z+.02,.07,WOOD,30)}
      if(near){
        const face=(l,t)=>{const [p,y]=put(l,t);return [p,y+.012]}
        for(const m of marks(v,peaks)){
          const u=m.u,k=.34+.3*(m.high-.1)/.16 // higher in the sky, higher on the board
          for(const [p,c] of [[[[u-.2,.3],[u+.2,.3],[u,k]],0xdfe9ee],[[[u-.06,k-.07],[u+.07,k-.09],[u,k]],0xffffff]])for(const [l,t] of p){const [q,y]=face(l,t);b.vert(q,y+(c===0xffffff?.006:0),c,50,0,0)}
          const line=[face(u-.006,k),face(u+.006,k),face(u+.006,m.row),face(u-.006,m.row)];b.quad(line,0xf0d890,50)
          letters(b,m.key,(l,t)=>face(u+l,m.row+.02+t/.75),.062,0xffe9a8)
        }
        b.quad([face(-W/2+.06,.27),face(W/2-.06,.27),face(W/2-.06,.3),face(-W/2+.06,.3)],0x7d9a6a,50)
        letters(b,v.key,(l,t)=>face(l,.08+t/.75),.1,0xf4f1e8)
      }
      // The bench behind, high enough on its stones to see over the board.
      for(const s of [-1,1])b.box(...P(s*.7,2.35),.3,.4,-1.2,1.58,STONE,a,53,54)
      b.box(...P(0,2.35),1.9,.46,.38,.08,0x8a6446,a,30,30)
    })
    const f=P(-3.4,.6),g=P(3.4,.6);b.drum(...f,-.3,.05,4.2,0xcdbb94,30,.035,5);b.drum(...g,-.3,.05,4.2,0xcdbb94,30,.035,5);flags(b,f,3.8,g,3.8,.7,near)
  }
  // Along the board in the true directions; names of close neighbours take turns in height.
  function marks(v,peaks){
    const list=v.sees.map(k=>{const p=peaks[k];return {k,key:'peak'+k,name:p[0],ne:p[1],h:p[2],off:toward(v.at,v.turn,[p[3],p[4]]),high:(p[5]-rise(...v.at))/hypot(p[3]-v.at[0],p[4]-v.at[1])}}).sort((a,b)=>a.off-b.off)
    const wide=Math.max(.35,...list.map(m=>abs(m.off)))
    list.forEach((m,i)=>{m.u=m.off/wide*1.38;m.row=[.9,.79,.68][i%3]});return list
  }
  const api={village,bungee,rapids:rapidsPart,gate,view,marks,water,boats,rigs:tools=>rigs({...tools,rise,site:game.site,water,game}),words}
  api.street=hallan({rise,plumb,letters,words,flags})
  api.sports=sports(Object.assign(Object.create(game),{marks,water}))
  return api
}
