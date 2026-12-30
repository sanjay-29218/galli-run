// What stands and hangs in front of the shops of the old towns. A pack of its own that comes
// after Play (src/lanes.js). Every tile's houses are drawn once more into an eye that keeps only
// where the open shops, the shutters and the bare walls are, so goods always fit the real
// front, ready-made start tiles included. Nothing here narrows a lane: goods stand on the
// shop's own step or inside its opening, and on the ground only where `room` finds space.
const iron=0x343236,dark=0x241c17,wood=0x9a7a5c,cane=0xc9a56b,steel=0xb9bcbc
const spice=[0xc9401f,0xe0a21c,0x9a5a26,0xb7a35a,0x7c2a1b,0xd9c08a,0x5d6a2f]
const grain=[0xe9dfc4,0xd8b56a,0x8d4a2c,0x46372c,0xc9a640,0xcbb48c]
const plastic=[0xc62f2f,0x1f5fae,0x2b8a57,0xe3a21d,0xd8d8d0,0xc4487c,0x26858c]
const cloth=[0xa3233c,0x274f7d,0x2f6b55,0xd08a2a,0x6b2f63,0xc9bfa9,0x8d3b22,0x3c7f8c]

export function lanesGoods({Batch,building,landmark,index,data,statue,sites,solid,obstacles,shopDoor,oldTown,hash,TILE,Q}){
  const holds=(r,x,z)=>{let odd=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){const a=r[i+1]*.1,b=r[j+1]*.1;if(a>z!==b>z&&x<(r[j]-r[i])*.1*(z-a)/(b-a)+r[i]*.1)odd=!odd}return odd}
  class Eye extends Batch{
    shops=[];walls_=[];open=null
    vert(){}flat(){}beam(){}drum(){}lathe(){}blob(){}cut(){}
    quad(k,c,id=40,u=1,v=1,ox=0){
      const [p,y]=k[0],[q]=k[1],top=k[2][1]
      if(id>8&&id<26&&u===1&&y<.4&&top>1.9)this.open={D:p,C:q,y,top,id}
      else if(id===87&&v>1.2)this.shops.push({a:p,b:q,y,top,shut:true})
      else if(id===79&&ox<44){
        // The board over the shop comes right after its room: goods follow the board.
        const o=this.shops.at(-1)
        if(o?.id&&o.sign===undefined&&y<o.top+1.2)o.sign=Math.floor(ox)
      }else if(y===0&&top>2.6)this.bare(p,q,top,id,ox)
    }
    wall(p,q,y,top,c,id=40,r=1,l=1,up){
      const o=this.open
      if(o){
        this.open=null
        // The first cheek runs from the face of the house to the back of the opening.
        const x=p[0]-q[0],z=p[1]-q[1],d=Math.hypot(x,z)
        if(q===o.D&&d>.1)this.shops.push({a:p,b:[o.C[0]+x,o.C[1]+z],n:[x/d,z/d],deep:d,y:o.y,top:o.top,id:o.id})
      }else if(!up&&y===0&&top>2.6)this.bare(p,q,top,id,0)
    }
    // The counter that src/houses-front.js puts into every other opening.
    box(x,z,w,d,y,h,c){if(c===0xb39877&&d===.5){const s=this.shops.at(-1);if(s&&s.id)s.table=[x,z,w,y+h]}}
    bare(p,q,top,id,ox){
      const L=Math.hypot(q[0]-p[0],q[1]-p[1])
      if(L>1.6&&L<30&&(id===37||id>=47&&id<=52||id===78||id>=70&&id<=77||id<9))this.walls_.push({a:p,b:q,top,id,mural:ox<-32&&!(ox<-32*16.5&&ox>-32*21)})
    }
  }
  // Hand-built temples and palaces take long to draw and have no shops: the first stroke gives them away.
  const stop=()=>{throw stop},scout=new Batch()
  for(const name of ['vert','flat','wall','beam','drum','lathe','blob','cut','quad','box'])scout[name]=stop
  const monument=h=>{try{return landmark(scout,h,false)}catch(e){if(e===stop)return true;throw e}}
  // Every front gets a frame: u along it, d out of it, y from the lane.
  function frame(s){
    const L=Math.hypot(s.b[0]-s.a[0],s.b[1]-s.a[1]),t=[(s.b[0]-s.a[0])/L,(s.b[1]-s.a[1])/L]
    let n=s.n
    if(!n){
      n=[t[1],-t[0]]
      const mx=(s.a[0]+s.b[0])/2,mz=(s.a[1]+s.b[1])/2,k=[.35,-.35].map(d=>index.inside(mx+n[0]*d,mz+n[1]*d))
      if(k[0]===k[1])return null
      if(k[0])n=[-n[0],-n[1]]
    }
    return {L,t,n,turn:Math.atan2(t[1],t[0]),at:(u,d=0)=>[s.a[0]+t[0]*u+n[0]*d,s.a[1]+t[1]*u+n[1]*d]}
  }
  // How far things may stand out from the wall. In lanes for feet the middle 2.3 m stay free, as
  // for everything src/props.js puts there; from 6 m, and beside roads, the whole carriageway.
  function room(f,u){
    let r=0
    for(let d=.1;d<=.62;d+=.08){
      const [x,z]=f.at(u,d)
      if(d>.12&&index.inside(x,z,.02)||index.raised(x,z)!==null)break
      if(index.nearest(x,z,l=>{
        const X=x-l.a[0],Z=z-l.a[1],k=Math.max(0,Math.min(1,(X*l.dx+Z*l.dz)/l.d2)),e=l.k>=2||l.w>=6?l.w/2+.1:1.15
        return (X-k*l.dx)**2+(Z-k*l.dz)**2<e*e
      }))break
      r=d
    }
    return r
  }
  // A tile is drawn again when it comes near: its obstacles are told only once.
  const told=new Set()
  function block(p,r){const k=Math.round(p[0]*20)*1e6+Math.round(p[1]*20);if(!told.has(k)){told.add(k);solid(p,r)}}
  // What the forty-four painted boards promise, where the room behind does not say it already.
  const trade={5:19,8:101,11:102,13:101,15:103,16:101,18:104,19:105,21:19,26:106,29:19,32:101,35:16,42:106}
  const keep=index.places.filter(p=>p.noStreetProps)

  // The fronts of a tile, looked at once and kept while its goods are drawn finer or coarser.
  function* look(i,j,retail){
    const eye=new Eye();eye.blockX=i;eye.blockZ=j;eye.inside=index.inside
    if(retail)eye.retail=retail
    for(const h of data.tile(i,j)){
      // Temples and the hand-built houses have no shutters, but a great many carvings.
      if(h[3]||sites.some(([a,c])=>Math.abs(a-h[0][0]*.1)<45&&Math.abs(c-h[0][1]*.1)<45&&index.inside(a,c)&&holds(h[0],a,c)))continue
      if(monument(h))continue
      building(eye,h,true,index);yield
    }
    return eye
  }
  // The goods of one quarter of a tile; `near` gives round things all their sides.
  function* cell(b,eye,i,j,quarter,taken,near=true){
    const x0=(i+(quarter&1)/2)*TILE,z0=(j+(quarter>>1)/2)*TILE,HALF=TILE/2
    const mine=(x,z)=>Math.min(1,Math.max(0,Math.floor((x-i*TILE)/HALF)))+2*Math.min(1,Math.max(0,Math.floor((z-j*TILE)/HALF)))===quarter
    const lv=globalThis.galliLevel??2,fine=lv>1&&near,much=lv>1?1:lv?.6:.3
    let seed=0
    const rnd=k=>hash(seed*7+k*13.7),pick=(l,k)=>l[Math.floor(rnd(k)*l.length)%l.length]
    // ---- small things, all in the frame of the front they belong to
    let f,at
    const box=(u,d,w,l,y,h,c,id=40,top=id,k=1)=>b.box(...at(u,d),w,l,y,h,c,f.turn,id,top,k)
    const turned=(u,d,profile,c,id=40,n=9)=>b.lathe(...at(u,d),profile,c,id,fine?n>11?n:Math.min(n,7):5)
    const sheet=(u,v,d,y,top,slot,c=0xffffff,e=d)=>b.quad([[at(u,d),y],[at(v,d),y],[at(v,e),top],[at(u,e),top]],c,119,.99,.99,128.005+slot)
    const rod=(u,v,d,y,w=.02,c=iron)=>b.beam(at(u,d),at(v,d),y,y,w,c)
    const smooth=(u,d)=>[f.t[0]*u+f.n[0]*d,0,f.t[1]*u+f.n[1]*d]
    function heap(u,d,y,r,h,c){
      const [x,z]=at(u,d),n=7
      for(let k=0;k<n;k++){
        const p=q=>{const a=q*6.2832/n;return [Math.cos(a),Math.sin(a)]},A=p(k),B=p(k+1),e=.86
        b.vert([x+r*A[0],z+r*A[1]],y,c,43,0,0,[A[0]*.6,e,A[1]*.6]);b.vert([x+r*B[0],z+r*B[1]],y,c,43,0,0,[B[0]*.6,e,B[1]*.6]);b.vert([x,z],y+h,c,43,0,0,[0,1,0])
      }
    }
    // An open sack with its hem rolled down.
    function sack(u,d,y,r,h,c){
      turned(u,d,[[r*.86,y],[r*1.06,y+h*.35],[r,y+h*.86],[r*1.1,y+h*.93],[r*1.08,y+h],[r*.92,y+h*.98]],pick([0xcdb58c,0xd8cbb0,0xb99a6d,0xe3ddcf],u*9+d),42,9)
      heap(u,d,y+h*.95,r*.93,r*.62,c)
    }
    // A full, tied bag lying on others.
    function bale(u,d,y,w,l,h,c=0xffffff){
      const a=(p,q)=>at(u+p*w/2,d+q*l/2),n=[[-1,-1],[1,-1],[1,1],[-1,1]]
      for(let k=0;k<4;k++){
        const [p,q]=n[k],[r,s]=n[(k+1)%4],face=k===2
        b.quad([[a(p*.94,q*.9),y],[a(r*.94,s*.9),y],[a(r,s),y+h*.55],[a(p,q),y+h*.55]],face?c:0xe6dfcb,face?119:40,.99,.4,face?139.005:0,.55)
        b.quad([[a(p,q),y+h*.55],[a(r,s),y+h*.55],[a(r*.84,s*.72),y+h],[a(p*.84,q*.72),y+h]],face?c:0xe6dfcb,face?119:40,.99,.5,face?139.005:0,.05)
      }
      b.flat(n.map(([p,q])=>a(p*.84,q*.72)),y+h,0xe6dfcb,40)
    }
    function bucket(u,d,y,r,h,c,n=1){
      for(let k=0;k<n;k++)turned(u,d,[[r*.72,y+k*.07],[r,y+h+k*.07],[r*1.08,y+h+k*.07],[r*1.05,y+h-.03+k*.07]],k?pick(plastic,k*5+u):c,40,10)
      if(n===1)b.drum(...at(u,d),y+.05,r*.74,.004,tone(c,.45),40,r*.74,7)
    }
    const tone=(c,k)=>(Math.min(255,(c>>16)*k)<<16)|(Math.min(255,(c>>8&255)*k)<<8)|Math.min(255,(c&255)*k)
    const brass=0xd9a94e,copper=0xc4754a
    function pot(u,d,y,r,c,kind=0){
      const k=r/.15
      turned(u,d,(kind===0?[[.05,0],[.125,.04],[.148,.12],[.07,.215],[.065,.245],[.105,.28]]:
        kind===1?[[.06,0],[.045,.03],[.13,.08],[.155,.13],[.12,.09]]:[[.07,0],[.03,.05],[.03,.16],[.06,.21],[.02,.27],[0,.31]]).map(([a,h])=>[a*k,y+h*k]),c,56,8)
    }
    function crate(u,d,y,c,full){
      box(u,d,.42,.3,y,.26,c,40,40,1.05)
      for(const h of [.06,.14])for(const e of [-1,1])b.beam(at(u-.2,d+e*.158),at(u+.2,d+e*.158),y+h,y+h,.022,tone(c,.62))
      if(full&&fine)for(let k=0;k<8;k++)b.drum(...at(u-.15+k%4*.1,d-.07+(k>>2)*.14),y+.24,.03,.1,[0x3f2a1b,0x2f5e35,0xb4522b][k%3],56,.014,5)
    }
    // Cylinder with its foot, collar and valve.
function gas(u,d,y,c){
      const worn=tone(c,.78+.3*rnd(u*7+d)),n=fine?14:7
      turned(u,d,[[.12,y],[.12,y+.045],[.10,y+.05]],0x5b3d31,50,n)
      turned(u,d,[[.09,y+.035],[.145,y+.06],[.168,y+.12],[.17,y+.38],[.155,y+.46],[.115,y+.52],[.05,y+.55]],worn,50,n)
      // A repainted belt, the guard round the neck, the brass valve.
      if(rnd(u*3)<.6)turned(u,d,[[.1705,y+.21],[.172,y+.22],[.172,y+.29],[.1705,y+.30]],tone(0xd9d2c4,.75+.2*rnd(u)),50,n)
      turned(u,d,[[.088,y+.525],[.094,y+.66],[.082,y+.665],[.076,y+.54]],tone(c,.62),50,n)
      b.drum(...at(u,d),y+.54,.022,.09,0xb08a3a,56,.018,6);if(fine)box(u+.02,d,.07,.025,y+.6,.025,0xb08a3a,56,56)
    }
    // Curd in a clay bowl, set and sold in it.
    function curd(u,d,y,r){
      turned(u,d,[[r*.55,y],[r*.95,y+.05],[r,y+.09],[r*.88,y+.085]],0xa85f3c,41,9)
      b.drum(...at(u,d),y+.07,r*.9,.012,0xf1e6cf,40,r*.9,fine?9:6)
    }
    function eggs(u,d,y){
      const n=4+Math.floor(4*rnd(71))
      for(let q=0;q<n;q++)box(u+.012*(q%2),d,.3,.3,y+q*.045,.036,q%2?0xa39a8c:0xb5ab9a,41,41,1.03)
      if(fine)for(let q=0;q<16;q++)fruit(at(u-.105+q%4*.07,d-.105+(q>>2)*.07),y+n*.045+.012,.026,q%5?0xe8d3b8:0xf3ece0)
    }
        function stool(u,d){
      turned(u,d,[[.15,0],[.1,.17],[.155,.35]],0xa58a60,41,9)
      b.drum(...at(u,d),.34,.155,.035,pick([0x7a2f2c,0x2c4b68,0x3d3a37],u),40,.15,8)
      block(at(u,d),.15)
    }
    function glasses(u,d,y,n){
      box(u,d,.3,.2,y,.012,steel,56,56)
      for(let k=0;k<(fine?n:3);k++){const [p,q]=[u-.1+k%3*.1,d-.045+Math.floor(k/3)*.09];b.drum(...at(p,q),y+.012,.024,.055,0xa65a2a,40,.03,5);if(fine)b.wall(at(p-.03,q+.027),at(p+.03,q+.027),y+.065,y+.09,0xd9e0dc,56)}
    }
    // Cloth falling in folds from a rail: smooth normals, no hard pleats.
    function drape(u,v,d,y,top,slot,c,folds=3,id=119){
      const n=fine?folds*2:folds,e=k=>.03*Math.sin(k*Math.PI)
      for(let k=0;k<n;k++){
        const A=u+(v-u)*k/n,B=u+(v-u)*(k+1)/n,p=k%2?1:-1
        const lo=[at(A,d+.035*p+.03),at(B,d-.035*p+.03)],hi=[at(A,d+.012*p),at(B,d-.012*p)]
        const na=smooth(-.42*p,.9),nb=smooth(-.42*p,.9),w=128.005+slot
        const V=(q,h,t,s,nn)=>b.vert(q,h,c,id,w+t*.99/1,s*.99,nn)
        const sway=.02*Math.sin(k*2.1+u*9)
        V(lo[0],y+sway,k/n,1,na);V(lo[1],y-sway,(k+1)/n,1,nb);V(hi[1],top,(k+1)/n,0,nb)
        V(hi[1],top,(k+1)/n,0,nb);V(hi[0],top,k/n,0,na);V(lo[0],y+sway,k/n,1,na)
      }
    }
    // A folded piece in a pile: rounded front fold, pattern of its shawl on it, never quite straight.
    function fold(u,d,w,l,y,h,k){
      const a=(rnd(k+4)-.5)*.04,g=w*(.92+.12*rnd(k+5))/2,c=pick([0xd98f8f,0x7f9fc8,0xd9b56c,0x86ad90,0xa98fb8,0xc7b8a2,0x9c5a5a,0x5f7488],k),slot=151.005+k%2
      const x=[u-g+a,u+g+a],f0=d+l/2,m=y+h*.5
      b.quad([[at(x[0],f0-.02),y],[at(x[1],f0-.02),y],[at(x[1],f0),m],[at(x[0],f0),m]],tone(c,.7),119,.99,.2,slot,.3)
      b.quad([[at(x[0],f0),m],[at(x[1],f0),m],[at(x[1],f0-.025),y+h],[at(x[0],f0-.025),y+h]],c,119,.99,.2,slot,.1)
      b.quad([[at(x[0],f0-.025),y+h],[at(x[1],f0-.025),y+h],[at(x[1],d-l/2),y+h],[at(x[0],d-l/2),y+h]],c,119,.99,.6,slot,.05)
      for(const e of [0,1])b.quad([[at(x[e],e?f0:d-l/2),y],[at(x[e],e?d-l/2:f0),y],[at(x[e],e?d-l/2:f0-.02),y+h],[at(x[e],e?f0-.02:d-l/2),y+h]],tone(c,.55),42)
    }
    // Marigolds on strings, thick as an arm where many hang together.
    function garland(u,d,y,top,c,r=.045){
      const n=fine?Math.max(3,Math.round((top-y)/.1)):3
      for(let k=0;k<n;k++){
        const a=y+(top-y)*k/n,h=(top-y)/n
        turnedFlower(u+.006*Math.sin(k*2+u*20),d,a,h,r*(k?1:.8),k%4===3?0xf2e2b0:c)
      }
    }
    function turnedFlower(u,d,y,h,r,c){
      const [x,z]=at(u,d),n=fine?5:3
      for(let k=0;k<n;k++){
        const A=k*6.2832/n,B=A+6.2832/n,p=[Math.cos(A),Math.sin(A)],q=[Math.cos(B),Math.sin(B)]
        for(const [lo,hi,y0,y1,s] of [[.8,1,y,y+h*.5,-.25],[1,.8,y+h*.5,y+h,.25]]){
          const P=[p[0],s,p[1]],R=[q[0],s,q[1]],w=(m,g)=>[x+m[0]*r*g,z+m[1]*r*g]
          b.vert(w(p,lo),y0,c,43,0,0,P);b.vert(w(q,lo),y0,c,43,0,0,R);b.vert(w(q,hi),y1,c,43,0,0,R)
          b.vert(w(q,hi),y1,c,43,0,0,R);b.vert(w(p,hi),y1,c,43,0,0,P);b.vert(w(p,lo),y0,c,43,0,0,P)
        }
      }
    }
    // Fruit, felt balls: only the upper part, five-sided and softly shaded.
    function fruit([x,z],y,r,c,id=40){
      for(let k=0;k<5;k++){
        const A=k*1.2566,B=A+1.2566,g=(a,m,h)=>[[x+Math.cos(a)*m*r,z+Math.sin(a)*m*r],y+h*r,c,id,0,0,[Math.cos(a)*m,h,Math.sin(a)*m]]
        const a=g(A,.86,-.5),e=g(B,.86,-.5),h=g(B,.8,.55),i=g(A,.8,.55)
        b.vert(...a);b.vert(...e);b.vert(...h);b.vert(...h);b.vert(...i);b.vert(...a)
        b.vert(...i);b.vert(...h);b.vert(...g(0,0,1))
      }
    }
    const produce=[[0xc8281e,.036],[0xe9e4cf,.075],[0x5f7d2a,.06],[0x5a2a57,.05],[0xe07a22,.038],[0xb8933f,.045],[0x89a53c,.05]]
    function basket(u,d,y,r,k){
      const [c,s]=produce[k%produce.length]
      turned(u,d,[[r*.7,y],[r,y+.15],[r*1.05,y+.16],[r*.92,y+.14]],cane,41,9)
      heap(u,d,y+.12,r*.93,fine?.1:.15,tone(c,fine?.7:.95))
      if(!fine)return
      const n=Math.round((s>.055?5:8)*much)
      for(let q=0;q<n;q++){const a=q*2.4,e=r*.74*Math.sqrt((q+.3)/n);fruit(at(u+e*Math.cos(a),d+e*Math.sin(a)),y+.2-.09*(e/r)**2+.01*(q%3),s*1.12,q%4?c:tone(c,1.18))}
    }
    function plant(u,d,y,k){
      const r=.1+.03*rnd(k)
      turned(u,d,[[r*.7,y],[r,y+.17],[r*1.12,y+.18],[r*1.1,y+.21],[r*.9,y+.2]],pick([0xa65f45,0x8f5140,0xd9d6cc,0x2f6c86],k),50,8)
      for(let q=0;q<(fine?8:5);q++){
        const a=q*2.4+k,x=Math.cos(a),z=Math.sin(a),h=.24+.16*rnd(k+q),c=[0x50713a,0x3d5a30,0x6f8a48][q%3]
        b.vert(at(u-z*.045,d+x*.045),y+.18,c,40,0,1);b.vert(at(u+x*.17,d+z*.12),y+.2+h,c,40,.5,0);b.vert(at(u+z*.045,d-x*.045),y+.18,c,40,1,1)
      }
      if(k%3===0)for(let q=0;q<3;q++)b.blob(...at(u+.09*Math.cos(q*2.1),d+.07*Math.sin(q*2.1)),y+.42+.05*q,.03,.026,.03,[0xe58a1c,0xc2304a,0xf0d9e0][k%7%3],40,4)
    }
    // ---- one open shop
    const thamel=(x,z)=>((x-244)/315)**2+((z+1060)/430)**2<1
    function shop(s){
      const w=f.L,y=s.y,[cx,cz]=at(w/2,0),tourist=thamel(cx,cz),head=Math.min(s.top-.55,2.35)
      const out=Math.min(room(f,w*.2),room(f,w*.5),room(f,w*.8)),busy=taken(cx+f.n[0]*.4,cz+f.n[1]*.4,.5)
      const floor=busy?0:out
      let id=s.id
      if(id===12||id===17||id===25||id===21)return door(w,y,floor)
      if(s.sign!==undefined)id=trade[s.sign]??id
      else if(tourist&&(id===9||id===14||id===22)&&rnd(1)<.62)id=rnd(2)<.45?16:13
      if(tourist&&id===13&&rnd(3)<.4)id=100
      const edge=y>.2?.2:.17 // the step's own edge, outside the wall by a third of a metre
      const line=(n,r,fn)=>{const gap=(w-.5)/n;for(let k=0;k<n;k++)fn(.25+gap*(k+.5),k,Math.min(r,gap*.47))}
      const front=s.deep>.4?-.14:.12
      if(id===102){
        // Jewellers show nothing in the lane: one stool for whoever waits.
        if(floor>.32)stool(w-.42,floor-.16)
        return
      }
      if(id===104){
        // Dairy: pouches in crates, curd set in clay bowls, eggs on their trays.
        for(let q=0;q<2;q++)crate(.48,front,y+q*.27,q?0x2b6fa8:0xc8423a,false)
        for(let q=0;q<(fine?6:3);q++)box(.36+q%3*.12,front-.06+(q>2?.12:0),.1,.1,y+.52,.05,0xe9eceb,40,40,.8)
        for(let q=0;q<(w>2.2?3:2);q++)for(let e=0;e<2+(q+seed)%2;e++)curd(w*.45+q*.27,front,y+e*.1,.105)
        eggs(w-.45,front,y)
        if(floor>.36&&rnd(5)<.5)stool(w*.5,floor-.16)
      }else if(id===101){
        // Momo and rice kitchens: the steamer on its burner, the cylinder beside it.
        box(.55,front,.46,.32,y,.3,0x55504b,49,49)
        turned(.55,front,[[.17,y+.3],[.19,y+.32],[.19,y+.46],[.205,y+.47],[.205,y+.6],[.19,y+.61],[.19,y+.72],[.12,y+.79],[.03,y+.8],[.03,y+.84],[0,y+.84]],0xb9bcbc,56,12)
        glasses(w*.55,front,y,4)
        if(floor>.33){gas(1.05,floor-.17,0,0xa33a30);block(at(1.05,floor-.17),.17);if(w>2.4)stool(w-.45,floor-.16)}else gas(1.02,front,y,0x3d6489)
      }else if(id===103){
        // Hardware: buckets in and on one another, coils of hose, tins.
        bucket(.42,front,y,.17,.27,pick(plastic,3),4);bucket(.84,front,y,.15,.24,pick(plastic,4),2)
        for(let k=0;k<Math.round(5*much);k++)bucketHang(w*.3+k*w*.11,.12,head-.2,k)
        for(let k=0;k<4;k++)b.drum(...at(w-.75+k%2*.24,front-.05+(k>>1)*.06),y+(k>>1)*.2,.1,.2,[0xb9b2a2,0x3f6f93,0xa6483a,0xc49a45][k],56,.1,fine?9:6)
        ring(w*.55,.12,y+.24,.24,0x2d5b46)
      }else if(id===105){
        // For worship: marigolds, lamps, bells, heaps of red and yellow powder.
        rod(.1,w-.1,.1,head+.02,.025)
        for(let k=0;k<Math.round(6*much);k++)for(const e of [.2+k*.1,w-.2-k*.1])garland(e,.1,head-.5-.3*rnd(k),head,k%3===2?0xf3d23c:0xea7a12)
        line(Math.round(w/.42),.15,(u,k,r)=>{if(k%2)pot(u,front,y,r*.8,brass,2-k%3);else{turned(u,front,[[r*.8,y],[r,y+.07],[r*.95,y+.07]],0xb9bcbc,56,8);heap(u,front,y+.06,r*.9,.11,[0xb3202a,0xe4b21c,0xd8601d][k/2%3])}})
      }else if(id===106){
        // Fruit and greens in baskets, two rows on the step where there is depth.
        line(Math.round(w/.42),.19,(u,k,r)=>{basket(u,front,y,r,k+seed);if(floor>.4&&rnd(30+k)<.7){basket(u,floor-.2,.02,r*.95,k*3+seed);block(at(u,floor-.2),.19)}})
        for(const u of [.3,w-.3])crate(u,-.2,y,pick(plastic,u),false)
      }else if(id===9||id===22){
        const list=id===9?spice:grain
        line(Math.round(w/.44),.2,(u,k,r)=>{if(rnd(20+k)<.92)sack(u,front+(k%2)*.04,y,r,.33+.13*rnd(k),list[(k+seed)%list.length])})
        if(floor>.38&&w>2)line(Math.round(w/.6*much),.21,(u,k,r)=>{if(rnd(30+k)<.6){sack(u,floor-.2+.02,0,r*.95,.3+.1*rnd(k+9),list[(k*2+seed)%list.length]);block(at(u,floor-.2),.2)}})
        for(const e of [.24,w-.24])if(rnd(e*7)<.7)sheet(e-.1,e+.1,.06,head-1.05,head,22,0xc4bcae)
      }else if(id===14){
        // Grocer: bags of rice, crates, packets on strings, a gas cylinder.
        const n=w>2.4?3:2
        for(let k=0;k<n;k++)bale(.52,front-.02,y+k*.15,.56,.34,.17)
        crate(w-.5,front,y,pick(plastic,5),false);crate(w-.5,front,y+.27,pick(plastic,6),true)
        for(let k=0;k<Math.round(4*much);k++){const u=w*.3+k*w*.4/3;sheet(u-.09,u+.09,.05+.02*(k%2),head-.5-.3*rnd(40+k),head+.05,22,0xc4bcae)}
        if(floor>.32&&rnd(7)<.6){gas(w*.5,floor-.17,0,pick([0xa33a30,0x2d5f8f,0xc9762a],8));block(at(w*.5,floor-.17),.17)}
      }else if(id===13){
        // Shawls along the rail and over the cheeks of the opening.
        const hang=Math.max(3,Math.round((w-.3)/.36*Math.max(.6,much)))
        rod(.14,w-.14,.09,head+.02,.025)
        for(let k=0;k<hang;k++){
          const u=.16+(w-.32)*k/hang,mid=Math.abs((k+.5)/hang-.5)<.27
          drape(u,u+(w-.32)/hang*.93,.09,mid?head-.42-.1*rnd(k):.62+.3*rnd(50+k),head,23+Math.floor(rnd(60+k)*2),pick([0xffffff,0xd98a8a,0x8fb0d8,0xe0c07a,0x9cc4a4,0xb08ac0,0xc9b8a4],k+70),3)
        }
        const n=Math.round(w/.42)
        line(n,.2,(u,k)=>{for(let q=0;q<2+Math.floor(3*rnd(k+80));q++)fold(u,front-.03,.36,.24,y+q*.075,.07,k*3+q)})
      }else if(id===100){
        // Knitwear and felt from the hills: jackets on hangers, strings of felt balls.
        rod(.12,w-.12,.1,head+.03,.025)
        const n=Math.max(2,Math.round((w-.3)/.5))
        for(let k=0;k<n;k++){
          const u=.18+(w-.36)*(k+.5)/n,c=pick([0xffffff,0xd8c9ff,0xffd9b0,0xc9f0e0],k+5),h=k%2?1.02:.5
          b.quad([[at(u-.21,.13),head-h],[at(u+.21,.13),head-h],[at(u+.19,.1),head-.08],[at(u-.19,.1),head-.08]],c,119,.99,.8,158.005)
          for(const e of [-1,1])b.quad([[at(u+e*.3,.11),head-h*.8],[at(u+e*.2,.13),head-h*.82],[at(u+e*.12,.1),head-.06],[at(u+e*.2,.1),head-.1]],tone(c,.86),119,.4,.7,158.005)
        }
        if(lv)for(const u of [.1,w-.1])for(let k=0;k<(fine?9:0);k++)fruit(at(u,.09),head-.12-k*.11,.045,plastic[(k*3+seed)%7],43)
        line(Math.round(w/.6),.2,(u,k)=>bucketOf(u,front,y,k))
      }else if(id===16){
        const n=Math.round(w/.36)
        line(n,.16,(u,k,r)=>{const c=rnd(k)<.6?brass:copper;pot(u,front+(k%2)*.05,y,r*(.7+.3*rnd(90+k)),c,Math.floor(rnd(k+4)*3));if(rnd(k+7)<.35)pot(u,front,y+.27*r/.15,r*.75,c,1)})
        if(tourist||rnd(9)<.45){
          for(const [u,q] of w>2.2?[[.33,0],[w-.33,1]]:[[w-.3,1]])sheet(u-.25,u+.25,.085,head-.86,head,16+(seed+q)%3),rod(u-.28,u+.28,.1,head-.86,.03,0x5a3b22),rod(u-.28,u+.28,.1,head+.01,.03,0x5a3b22)
        }else for(let k=0;k<4;k++){const u=w*.3+k*w*.13;b.lathe(...at(u,.08),[[.0,head-.02],[.02,head-.1],[.06,head-.16],[.075,head-.24]],brass,56,8)}
        if(tourist&&lv)for(let k=0;k<3;k++)mask(w*.5+(k-1)*.34,.1,head-.62+.07*(k%2),k+seed,head)
      }else if(id===18){
        for(let k=0;k<3;k++){const u=.42+k*.1;ring(u,.1+k*.09,y+.3,.3)}
        bucket(w-.42,front,y,.17,.27,pick(plastic,3),4);bucket(w-.86,front,y,.15,.24,pick(plastic,4),2)
        for(let k=0;k<Math.round(5*much);k++)bucketHang(w*.3+k*w*.11,.12,head-.2,k)
        if(floor>.34){gas(w*.55,floor-.17,0,0xa33a30);gas(w*.55+.36,floor-.17,0,pick([0xa33a30,0x2d5f8f],5));block(at(w*.55+.18,floor-.17),.3)}
      }else if(id===23){
        rod(.1,w-.1,.1,head+.02,.025)
        const n=Math.round((w-.3)/.15*much)
        for(let k=0;k<n;k++){const u=.17+(w-.34)*(k+.5)/n,mid=Math.abs((k+.5)/n-.5)<.3;garland(u,.1+.03*(k%2),mid?head-.35-.15*rnd(k):head-.95-.25*rnd(k),head,k%5===2?0xf3d23c:k%7===3?0xa8262c:0xea7a12)}
        line(Math.round(w/.5),.2,(u,k,r)=>{turned(u,front,[[r*.7,y],[r,y+.2],[r*1.05,y+.21]],cane,41,9);heap(u,front,y+.19,r,.1,[0xe8780f,0xf1c92e,0xb7263c,0xf3e7ec][k%4])})
      }else if(id===11||id===19){
        // Tea and sweets: stools, a tray, the kettle's cylinder at the wall.
        glasses(w*.32,front,y,6)
        if(floor>.33){
          stool(.35,floor-.16);if(w>2.3)stool(.8,floor-.17)
          gas(w-.32,floor-.17,0,0xa33a30);block(at(w-.32,floor-.17),.17)
          if(shopDoor&&rnd(12)<.3)shopDoor(at(w*.62,.3),...f.n,seed)
        }else{box(w*.7,front,.7,.22,y+.27,.04,wood,30,30);for(const e of [-.3,.3])box(w*.7+e,front,.05,.2,y,.27,wood,30)}
        for(let k=0;k<Math.round(3*much);k++)sheet(w*.62+k*.24,w*.62+k*.24+.16,.05,head-.4-.2*rnd(k),head,22)
      }else if(id===20){
        // Pharmacy: a small stand with leaflets, a stool for whoever waits.
        box(w-.4,front,.36,.24,y,.72,0xdfe4e2,49,49);sheet(w-.56,w-.24,front+.13,y+.14,y+.66,22,0xdfe8ea)
        if(floor>.33)stool(.5,floor-.16)
      }
      if(s.table){
        // On the counter: whatever the shop weighs, pours or shows.
        const [tx,tz,tw,ty]=s.table,tu=(tx-s.a[0])*f.t[0]+(tz-s.a[1])*f.t[1],td=-.2
        if(id===16&&s.sign!==11||id===18&&rnd(60)<.3)for(let k=0;k<4;k++)pot(tu+(k-1.5)*tw/4.4,td-.05*(k%2),ty,.08+.03*rnd(61+k),k%2?copper:brass,k%3)
        else if(id===104)for(let k=0;k<3;k++)curd(tu+(k-1)*tw*.3,td,ty,.1)
        else if(id===106)for(let k=0;k<3;k++)basket(tu+(k-1)*tw*.32,td,ty,tw*.15,k+seed)
        else if(id===11||id===19||id===101)glasses(tu-tw*.25,td,ty,6),pot(tu+tw*.22,td,ty,.13,0x9fa3a3,0)
        else if(id===13||id===100)for(let k=0;k<3;k++)for(let q=0;q<2+(k+seed)%3;q++)fold(tu+(k-1)*tw*.31,td,tw*.28,.3,ty+q*.06,.055,k*5+q+62)
        else if(id===23)for(let k=0;k<3;k++)heap(tu+(k-1)*tw*.3,td,ty,tw*.14,.09,[0xe8780f,0xf1c92e,0xb7263c][k])
        else for(let k=0;k<5;k++){const q=tu+(k-2)*tw*.19;b.drum(...at(q,td),ty,.05,.13,[0xe4d9bd,0xb5552c,0xd9b13d,0x7a4a2c,0xdedcd2][(k+seed)%5],56,.05,7);b.drum(...at(q,td),ty+.13,.053,.03,plastic[(k+seed)%7],40,.053,7)}
      }
    }
    function bucketOf(u,d,y,k){turned(u,d,[[.12,y],[.17,y+.18],[.16,y+.18]],cane,41,8);for(let q=0;q<5;q++)fruit(at(u+.08*Math.cos(q*1.3),d+.08*Math.sin(q*1.3)),y+.2,.057,plastic[(q+k*2)%7],43)}
    function bucketHang(u,d,y,k){b.beam(at(u,d),at(u,d),y+.2,y+.2,.01,iron);turned(u,d,[[.09,y],[.12,y+.17],[.128,y+.17]],plastic[(k+seed)%7],40,8)}
    function ring(u,d,y,r,hue=0x262527){
      const n=fine?12:8,g=(k,q)=>{const a=k*6.2832/n;return [at(u+q*Math.cos(a)*r,d),y+q*Math.sin(a)*r]}
      for(let k=0;k<n;k++){b.quad([g(k,.64),g(k+1,.64),g(k+1,1),g(k,1)],hue);const a=g(k,1),c=g(k+1,1),e=[a[0][0]-f.n[0]*.09,a[0][1]-f.n[1]*.09],h=[c[0][0]-f.n[0]*.09,c[0][1]-f.n[1]*.09];b.quad([a,c,[h,c[1]],[e,a[1]]],0x1c1b1d)}
    }
    // Carved and painted mask: brow, cheeks, open mouth, crown of five skulls left plain.
    function mask(u,d,y,k,head){
      const c=[0xa83224,0x24556b,0xc99a35,0x3e6d43][k%4]
      statue(b,'mask',at(u,d),y,f.turn+Math.PI,.2,c,40,fine?1:2)
      b.beam(at(u,d-.03),at(u,d-.03),y+.2,head+.02,.012,0x3a3029)
    }
    function door(w,y,floor){
      if(rnd(2)<.55)plant(.3,.14,y,seed)
      if(rnd(3)<.4)plant(w-.3,.14,y,seed+3)
      sheet(w*.5-.1,w*.5+.1,.02,s0.top-.32,s0.top-.12,29,0xffffff)
      if(floor>.3&&rnd(5)<.3){stool(w-.4,floor-.16)}
    }
    // School bags and rucksacks on a rail, some standing below it.
    function bags(w,y,head){
      const n=Math.floor((w-.3)/.36)
      rod(.15,w-.15,.1,head,.025)
      for(let k=0;k<n;k++){const u=.33+(w-.66)*k/Math.max(1,n-1);bag(u,.14,head-.52,k);if(k%2===0)bag(u,.17,head-1.02,k+3);if(rnd(k+33)<.55)bag(u,.15,y,k+5)}
    }
    function bag(u,d,y,k){
      const c=pick([0x283a63,0x7d2635,0x2d5a4c,0x3a3a40,0xb0567d,0x3f7fa6,0xc07a2c],k+44),r=.145
      // Round at the top, flat at the back: a slice of six corners with a pocket on it.
      const e=[[-r,.0],[-r*1.06,.2],[-r*.74,.36],[r*.74,.36],[r*1.06,.2],[r,.0]],g=(q,o,m=1)=>[at(u+q[0]*m,d+o),y+(q[1]-.17)*m+.17]
      for(let q=0;q<6;q++){const p=e[q],t=e[(q+1)%6];b.quad([g(p,-.05),g(t,-.05),g(t,.075,.88),g(p,.075,.88)],tone(c,.8),42)}
      b.quad([g(e[0],.075,.88),g(e[5],.075,.88),g(e[4],.075,.88),g(e[1],.075,.88)],c,42);b.quad([g(e[1],.075,.88),g(e[4],.075,.88),g(e[3],.075,.88),g(e[2],.075,.88)],c,42)
      box(u,d+.09,.2,.05,y+.03,.15,tone(c,1.25),42,42,.92)
      if(fine)b.beam(at(u-.03,d),at(u+.03,d),y+.38,y+.38,.02,dark)
    }
    let s0
    // ---- before a closed shutter
    function shut(s){
      const w=f.L,out=Math.min(room(f,w*.25),room(f,w*.75)),[x,z]=at(w/2,.4),floor=taken(x,z,.55)?0:out
      const k=rnd(1)
      if(k<.18)for(let q=0;q<2;q++)bale(.45+q*.03,.17,s.y+q*.16,.52,.3,.17)
      else if(k<.34){crate(w-.5,.17,s.y,pick(plastic,2),false);crate(w-.47,.17,s.y+.27,pick(plastic,3),false)}
      else if(k<.46&&floor>.34){gas(.4,floor-.17,0,pick([0xa33a30,0x2d5f8f],4));gas(.75,floor-.17,0,0xa33a30);block(at(.57,floor-.17),.3)}
      else if(k<.6)bucket(w-.4,.16,s.y,.15,.24,pick(plastic,7),1)
      else if(k<.68&&floor>.32)stool(w*.7,floor-.16)
      else if(k<.80&&w>1.7){
        // Somebody sells before the closed shop: shoes or magazines on a leaning rack.
        const slot=rnd(3)<.6?31:28,n=Math.min(4,Math.floor((w-.5)/.52)),u=(w-n*.52)/2
        for(let q=0;q<n;q++)sheet(u+q*.52,u+q*.52+.5,.29,s.y+.08,s.y+.88,slot,q%2?0xffffff:0xe9e2d6,.07)
        for(const e of [u-.02,u+n*.52])b.beam(at(e,.31),at(e,.05),s.y,s.y+.95,.03,0x5d4631)
        rod(u-.02,u+n*.52,.3,s.y+.05,.05,0x6d5239)
      }else if(k<.90&&w>1.6)bags(w,s.y,Math.min(s.top-.4,2.2))
    }
    // ---- a bare wall
    function pane(u,y,w,h,k){
      const c=pick([0x3d5b6b,0x5a4632,0x47614c,0x6e6a62],k)
      box(u,.02,w+.16,.09,y-.08,h+.16,c,30,30)
      b.wall(at(u-w/2,.068),at(u+w/2,.068),y,y+h,0x1d2226,56)
      b.wall(at(u-w/2,.07),at(u-w*.14,.07),y,y+h*.96,pick([0xb9a888,0x9b4a44,0x7d93a0],k+2),115,.5,1)
      for(let q=1;q<4;q++)b.wall(at(u-w/2+q*w/4-.008,.085),at(u-w/2+q*w/4+.008,.085),y,y+h,0x2a2a2c)
      b.wall(at(u-w/2,.087),at(u+w/2,.087),y+h*.5-.012,y+h*.5+.012,0x2a2a2c)
      box(u,.09,w+.26,.2,y-.15,.07,0xb7ada0,49,48)
      if(rnd(k+4)<.45)plant(u-.12,.1,y-.08,k+seed)
    }
    function patch(u,y,r,k){
      // Newer render over the old, trowelled on in strokes: a broken edge with a shadow under it.
      const n=fine?22:11,q0=22/n,c=pick([0x9d9283,0xa89a86,0x8f8a80,0xb0a08a],k)
      const e=(q,m,d)=>{const w=q%n*q0,a=w*6.2832/22,l=r*m*(.62+.2*hash(seed+Math.floor(w/4)*3.1+k)+.2*hash(seed+w*1.7+k));return [at(u+Math.max(-1,Math.min(1,Math.cos(a)*1.35))*l*1.3,d),Math.max(.04,y+Math.max(-.8,Math.min(.8,Math.sin(a)*1.2))*l)]}
      for(const [m,d,h] of [[1.05,.008,tone(c,.5)],[1,.014,c]])for(let q=0;q<n;q++){
        const A=e(q,m,d),B=e(q+1,m,d),f=(P,v)=>b.vert(P,v,h,50,v*.3,(P[0]+P[1])*.3)
        f(A[0],A[1]);f(B[0],B[1]);f(at(u,d),y)
      }
    }
    function pipe(u,top){
      const c=pick([0x8f938f,0x6d655c,0xb9b7ae,0x5f7078],u)
      b.drum(...at(u,.075),.32,.045,top-.3,c,40,.045,6)
      b.beam(at(u,.075),at(u+.02,.2),.3,.16,.085,c)
      for(let y=1.1;y<top;y+=2.1)b.wall(at(u-.075,.122),at(u+.075,.122),y,y+.04,0x4a4744)
    }
    function meters(u,y,n){
      box(u,.03,n*.27+.1,.05,y-.1,.56,0x7a5a40,30,30)
      for(let q=0;q<n;q++){const x=u+(q-(n-1)/2)*.27;box(x,.1,.21,.12,y,.34,0x9b9f9d,49);b.wall(at(x-.08,.163),at(x+.08,.163),y+.03,y+.31,0xc9cac2,88)}
      for(let q=0;q<4;q++)b.beam(at(u-.06+q*.04,.05),at(u-.2+q*.13,.04),y+.44,y+1.3+q*.35,.014,dark)
    }
    // A house shrine in the wall: stone frame, small image, sindur, rice, one marigold, a lamp.
    function shrine(u,y){
      const st=0xb1a698
      box(u,.05,.62,.12,y-.1,.1,st,49,48);box(u,.03,.5,.07,y,.62,0x8f8377,49)
      b.wall(at(u-.17,.068),at(u+.17,.068),y+.02,y+.5,0x221814,40)
      for(const e of [-1,1]){box(u+e*.225,.075,.09,.09,y,.5,st,49);}
      const arc=q=>[at(u+.27*Math.cos(q*Math.PI/6),.085),y+.49+.2*Math.sin(q*Math.PI/6)]
      for(let q=0;q<6;q++)b.quad([[at(u,.085),y+.49],[at(u,.085),y+.49],arc(q+1),arc(q)],q%2?0xc39a45:0xb18b3d,56)
      statue(b,'king',at(u,.09),y+.02,f.turn+Math.PI,.34,0xa6542f,53,2)
      b.flat([at(u-.13,.08),at(u+.13,.08),at(u+.1,.17),at(u-.1,.17)],y+.006,0xb32416,43)
      b.wall(at(u-.09,.118),at(u+.09,.118),y-.07,y-.005,0xb8301e,43)
      if(lv)for(let q=0;q<9;q++)b.flat([[0,0],[.012,.003],[.008,.012]].map(([g,h])=>at(u-.11+hash(q+seed)*.2+g,.12+hash(q*3+seed)*.05+h)),y+.009,0xf4efe0,40,[0,1,2])
      b.blob(...at(u+.11,.14),y+.03,.03,.024,.03,0xec7d13,43,5);b.blob(...at(u-.12,.13),y+.03,.026,.02,.026,0xf2c12c,43,5)
      b.drum(...at(u,.155),y+.006,.022,.018,brass,56,.03,6)
      for(const e of [-1,1])garland(u+e*.2,.13,y+.2,y+.5,0xea7a12,.022)
    }
    function bare(s){
      const w=f.L,floor=taken(...at(w/2,.4),.5)?0:room(f,w/2)
      let u=.45+.4*rnd(1)
      if(rnd(2)<.5)pipe(rnd(3)<.5?.2:w-.2,Math.min(s.top-.2,9))
      if(!s.mural){
        for(let k=0;k<Math.round(w/2.6*much);k++)if(rnd(10+k)<.42)patch(.6+(w-1.2)*rnd(20+k),.4+1.9*rnd(30+k),.25+.4*rnd(40+k),k)
        // Small windows on every storey but not in line: this side was never planned.
        for(let y=1.75;y<s.top-1.2;y+=2.75)for(let k=0;k<Math.max(1,Math.round(w/3.4));k++){
          if(rnd(y*3+k)<.5&&w>2.1){const x=Math.min(w-.7,Math.max(.7,(k+.3+.4*rnd(y+k*5))*w/Math.max(1,Math.round(w/3.4))));pane(x,y+.2*rnd(k+6),.46+.2*rnd(k+8),.62+.2*rnd(k+9),k+Math.round(y))}
        }
      }
      if(w>2.2&&rnd(5)<.35)meters(w-.75,1.55,1+Math.floor(3*rnd(6)))
      else if(w>2&&rnd(5)<.62){const n=1+Math.floor(rnd(7)*Math.min(4,w-1)),t=19+Math.floor(rnd(8)*3);for(let k=0;k<n;k++)sheet(u+k*.5,u+k*.5+.45,.014+.002*(k%2),1.12+.06*rnd(k),1.86+.06*rnd(k),k===2?19+(t+1)%3:t,0xf1eee6)}
      if(w>1.8&&rnd(9)<.13)shrine(w*.5,.62)
      if(rnd(11)<.45){const n=1+Math.floor(3*rnd(12));for(let k=0;k<n;k++)plant(w-.35-k*.34,.17,0,seed+k)}
      if(floor>.34&&rnd(13)<.25)for(let k=0;k<2;k++)bale(.6,.2,k*.16,.55,.32,.17)
    }
    // ---- all of it, a front at a time
    for(const s of eye.shops){
      f=frame(s);if(!f||f.L<1.2)continue
      at=f.at;s0=s;const [x,z]=at(f.L/2,.3)
      if(!mine(x,z))continue
      if(!oldTown(x,z)||keep.some(p=>p.noStreetProps(x,z,.6)))continue
      seed=Math.abs(Math.round(x*11+z*23))%9973
      // Fast computers of today see everything, old ones only what the shops themselves put out.
      if(!lv&&(s.shut||seed%3))continue
      if(s.shut)shut(s);else shop(s)
      yield
    }
    for(const s of eye.walls_){
      f=frame(s);if(!f)continue
      at=f.at;const [x,z]=at(f.L/2,.5)
      if(!mine(x,z))continue
      // Only walls that somebody can walk along.
      if(!oldTown(x,z)||index.inside(...at(f.L/2,1.1))||keep.some(p=>p.noStreetProps(x,z,.6)))continue
      const near=index.nearest(x,z);if(!near||near.d>near.lane.w/2+7)continue
      seed=Math.abs(Math.round(x*7+z*31))%9973
      if(lv||seed%4===0)bare(s)
      yield
    }
    // Poles: loops of spare cable, a meter box, wires that end in the air.
    const seen=new Set()
    for(let x=x0+2;x<x0+HALF;x+=4)for(let z=z0+2;z<z0+HALF;z+=4)for(const p of obstacles(x,z)){
      const [px,pz,r]=p
      if(r!==.14||px<x0||px>=x0+HALF||pz<z0||pz>=z0+HALF||seen.has(p)||!oldTown(px,pz))continue
      seen.add(p);seed=Math.abs(Math.round(px*11+pz*7))%9973
      const l=index.nearest(px,pz)?.lane;if(!l)continue
      const d=Math.sqrt(l.d2),t=[l.dx/d,l.dz/d],side=((px-l.a[0])*t[1]-(pz-l.a[1])*t[0])<0?1:-1
      f={L:1,t,n:[t[1]*side,-t[0]*side],turn:Math.atan2(t[1],t[0])};f.at=(u,d=0)=>[px+t[0]*u+f.n[0]*d,pz+t[1]*u+f.n[1]*d];at=f.at
      box(0,.16,.26,.14,2.5,.38,0x8f9492,49)
      b.beam(at(.08,.13),at(.05,.11),.4,2.5,.02,dark)
      const n=fine?14:9
      for(let q=0;q<Math.round(4*much);q++){
        const R=.17+.12*rnd(q),y=4.3+.5*q+.3*rnd(q+5),e=.12+.03*q,g=k=>[at(.1*Math.sin(q*3)+R*Math.cos(k*6.2832/n),e+.05*Math.sin(k*2+q)),y+R*1.25*Math.sin(k*6.2832/n)]
        for(let k=0;k<n;k++){const [A,a]=g(k),[B,c]=g(k+1);b.quad([[A,a],[B,c],[B,c+.03],[A,a+.03]],0x1d1c1d)}
      }
      for(let q=0;q<Math.round(5*much);q++){const y=5.2+.2*q,h=.5+1.2*rnd(q+20),s=.1+.3*rnd(q+30);line3(at(.05*q-.1,.1),at(.05*q-.1+s*.6,.16+.1*rnd(q)),at(.05*q+s,.14),y,y-h,y-h*.8)}
      yield
    }
    function line3(a,c,d,y,m,z){for(const [p,q,g,h] of [[a,c,y,m],[c,d,m,z]])b.quad([[p,g],[q,h],[q,h+.022],[p,g+.022]],0x1d1c1d)}
    // Washing across the narrow lanes, over everybody's head.
    for(const l of index.lanesIn(i,j)){
      if(!mine((l.a[0]+l.dx/2),(l.a[1]+l.dz/2)))continue
      const d=Math.sqrt(l.d2);if(d<9||l.w>5.5||l.k>1||!oldTown(...l.a))continue
      seed=l.id%9973;if(rnd(1)>.5)continue
      const m=.25+.5*rnd(2),x=l.a[0]+l.dx*m,z=l.a[1]+l.dz*m,u=[l.dz/d,-l.dx/d],hit=e=>{for(let q=.8;q<5;q+=.2)if(index.inside(x+u[0]*q*e,z+u[1]*q*e))return q;return 0}
      const A=hit(1),B=hit(-1);if(!A||!B||index.raised(x,z)!==null||(index.deck(x+u[0]*(A+.3),z+u[1]*(A+.3))||9)<6.4||(index.deck(x-u[0]*(B+.3),z-u[1]*(B+.3))||9)<6.4)continue
      const p=[x+u[0]*(A+.1),z+u[1]*(A+.1)],q=[x-u[0]*(B+.1),z-u[1]*(B+.1)],W=A+B+.2,y=5.5+.5*rnd(3),sag=k=>y-.28*4*k*(1-k)
      const P=k=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k],n=Math.max(4,Math.round(W/.55))
      for(let k=0;k<n;k++){
        const a=k/n,c=(k+1)/n,h=.35+.55*rnd(k+9),e=.05*Math.sin(k*3+seed),o=[l.dx/d*e,l.dz/d*e]
        b.quad([[P(a),sag(a)-.012],[P(c),sag(c)-.012],[P(c),sag(c)],[P(a),sag(a)]],0xd8d4c8)
        if(k&&k<n-1&&rnd(k+30)<.8){const g=P(a+.012),i=P(c-.02);b.quad([[[g[0]+o[0],g[1]+o[1]],sag(a)-h],[[i[0]-o[0],i[1]-o[1]],sag(c)-h],[i,sag(c)],[g,sag(a)]],pick([0xe6e0d2,0x8a3a44,0x43607f,0xc9a25a,0x4b7a68,0xd3a6a0,0x59545a],k),115,.9,1)}
      }
      yield
    }
  }
  return {look,cell}
}
