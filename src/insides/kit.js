// An inside: a famous place one can walk into straight from the street.
//   at, radius       everything of it lies within; `radius` also bounds the floor
//   opens            points inside mapped or hand-built footprints that stop being solid
//   solids           pillars, walls, shrines, rails that are solid instead
//   floor(x,z)       what one stands on, or null
//   rooms            [test, ceiling height]: the camera stays under it and comes closer
//   acts             things to do: {at,y,r,kind,label,text}
//   visitors         people, in the format of src/life.js
// Everything is given in metres of a local frame: u along the facade, v out of it.
export const signs=[-1,1],pi=Math.PI
export function inside(name,x,z,a,radius,near=52){
  const c=Math.cos(a),s=Math.sin(a),solids=[],floors=[],rooms=[],acts=[],visitors=[],opens=[]
  const f=Object.assign((u,v)=>[x+c*u-s*v,z+s*u+c*v],{a})
  const local=(X,Z)=>[(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]
  // Same frame turned by quarter `k` round a local point.
  const turned=(k,u=0,v=0)=>{
    const t=a+k*pi/2,C=Math.cos(t),S=Math.sin(t),[X,Z]=f(u,v)
    return Object.assign((i,j)=>[X+C*i-S*j,Z+S*i+C*j],{a:t})
  }
  const place={
    name,at:[x,z],radius,near,far:0,decor:true,inside:true,solids,rooms,acts,visitors,opens,
    f,local,turned,floors,
    floor(X,Z,foot){
      const [u,v]=local(X,Z)
      let h=null
      for(let i=0;i<floors.length;i++){const y=floors[i](u,v,foot);if(y!==null&&(h===null||y>h))h=y}
      return h
    },
    // A level piece of floor, `y` above the street.
    deck(u,v,w,d,y){floors.push((i,j)=>Math.abs(i-u)<=w/2&&Math.abs(j-v)<=d/2?y:null)},
    // Any other shape.
    ground(fn){floors.push(fn)},
    wall(u,v,w,d){solids.push([f(u-w/2,v-d/2),f(u+w/2,v-d/2),f(u+w/2,v+d/2),f(u-w/2,v+d/2)])},
    open(u,v){opens.push(f(u,v))},
    room(u,v,w,d,y){rooms.push({y,has:(X,Z)=>{const [i,j]=local(X,Z);return Math.abs(i-u)<=w/2&&Math.abs(j-v)<=d/2}})},
    act(kind,u,v,y,label,text,r=1.7){const a={kind,at:f(u,v),y,r,label,text,place:name};acts.push(a);return a},
    // Someone at (u,v) looking towards (i,j). Night people stay when the others go home.
    person(u,v,i,j,type,{kind,night=false,seat,level}={}){
      const p=f(u,v),q=f(i,j)
      visitors.push({x:p[0],z:p[1],yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),type,kind,night,seat,level})
    }
  }
  return place
}
// Hands the place its drawing, made in steps so that no picture waits for a whole hall.
export function finish(place,steps){
  const draw=b=>{for(const _ of steps(b)){}}
  draw.steps=steps
  return Object.assign(place,{draw})
}
// An open gallery along a court wall: a raised floor, carved posts, a boarded ceiling and a
// lean-to of tiles. `g` is a frame with +v looking into the court and the wall at v=0;
// `gaps` are the stretches [from,to] of the front without a post, for doors behind.
export function gallery(k,g,length,depth,y,{high=2.75,bay=2.1,gaps=[],id=0}={}){
  const n=Math.max(2,Math.round(length/bay)),posts=[]
  for(let i=0;i<=n;i++){
    const u=-length/2+.16+(length-.32)*i/n
    if(!gaps.some(([a,c])=>u>a&&u<c))posts.push(u)
  }
  const ring=(u,v,w,d)=>[g(u-w/2,v-d/2),g(u+w/2,v-d/2),g(u+w/2,v+d/2),g(u-w/2,v+d/2)]
  for(const u of posts)k.solids.push(ring(u,depth-.17,.3,.3))
  const c=Math.cos(g.a),s=Math.sin(g.a),[x,z]=g(0,0)
  const own=(X,Z)=>{const u=(X-x)*c+(Z-z)*s,v=(Z-z)*c-(X-x)*s;return Math.abs(u)<=length/2&&v>=0&&v<=depth}
  k.floors.push((u,v)=>own(...k.f(u,v))?y:null)
  k.rooms.push({y:y+high,has:own})
  return function*(b,t){
    const top=y+high
    b.flat(ring(0,depth/2,length,depth),y,0xd9b8a4,36,undefined,1.8)
    b.wall(g(-length/2,depth),g(length/2,depth),0,y,stone,54,length/1.4,1)
    for(const e of signs)b.wall(g(e*length/2,0),g(e*length/2,depth),0,y,stone,54,1,1)
    b.flat(ring(0,depth/2,length,depth),top,wood,30,undefined,2)
    const joists=Math.round(length/.6)
    for(let i=0;i<=joists;i++){
      const u=-length/2+.06+(length-.12)*i/joists
      b.beam(g(u,.02),g(u,depth+.42),top-.004,top-.12,.1,dark,30)
    }
    yield
    for(const u of posts){const [X,Z]=k.local(...g(u,depth-.17));t.post(X,Z,y,top-.2,.2)}
    b.box(...g(0,depth-.17),length,.24,top-.24,.24,wood,g.a,27,27)
    b.wall(g(-length/2,depth-.03),g(length/2,depth-.03),top-.2,top-.04,0xe1c2a7,28,Math.round(length*2),1)
    // Tiles from the wall down over the posts, with a lifted lip.
    const row=[[0,top+.72],[depth*.55,top+.38],[depth+.5,top+.1]]
    const cuts=Math.max(2,Math.round(length/2.5))
    for(let i=0;i<cuts;i++){
      const p=-length/2+length*i/cuts,q=p+length/cuts
      for(let r=0;r<2;r++)b.quad([[g(p,row[r+1][0]),row[r+1][1]],[g(q,row[r+1][0]),row[r+1][1]],[g(q,row[r][0]),row[r][1]],[g(p,row[r][0]),row[r][1]]],0xb59a88,58,(q-p)/2,(row[r+1][0]-row[r][0])/2,p/2)
      b.quad([[g(p,depth+.5),top-.02],[g(q,depth+.5),top-.02],[g(q,depth+.5),top+.1],[g(p,depth+.5),top+.1]],dark,30,2,.2)
    }
    yield
    // The wall behind: carved windows, a dado of stone.
    b.wall(g(-length/2,.03),g(length/2,.03),y+.5,top,0xe1c3ac,id,Math.max(1,Math.round(length/3.2)),1)
    b.wall(g(-length/2,.04),g(length/2,.04),y,y+.52,stone,53,length/1.6,.4)
  }
}
// Drawing inside a frame. `b` is the Batch.
export const wood=0x96705a,dark=0x6b4a3b,stone=0xd2c6b4,brass=0xd4a354,copper=0xa06c42,red=0xb23226,lime=0xf0e9dc,brick=0xe3b09a,flame=0xffc650
export function tools(b,p){
  const {f}=p
  const box=(u,v,w,d,y,h,col,id=30,k=1,g=f)=>b.box(...g(u,v),w,d,y,h,col,g.a,id,id,k)
  const beam=(u,v,i,j,y,h,t,col=wood,id=30,g=f)=>b.beam(g(u,v),g(i,j),y,h,t,col,id)
  const pot=(u,v,y,r,h,col,id=56,top=r,n=10,g=f)=>b.drum(...g(u,v),y,r,h,col,id,top,n)
  const slab=(u,v,w,d,y,col,id,metres=2)=>b.flat([f(u-w/2,v-d/2),f(u+w/2,v-d/2),f(u+w/2,v+d/2),f(u-w/2,v+d/2)],y,col,id,undefined,metres)
  const panel=(u,v,w,y,h,col,id=50,n=1,m=1,g=f)=>b.wall(g(u-w/2,v),g(u+w/2,v),y,y+h,col,id,n,m)
  // Carved Newar post: square foot, slender neck, bracket capital under the beam.
  function post(u,v,y,top,w=.3,col=wood){
    const h=top-y
    box(u,v,w*1.35,w*1.35,y,.12,stone,53)
    box(u,v,w,w,y+.12,h*.3,col,27);box(u,v,w*1.18,w*1.18,y+.12+h*.3,.09,col,28)
    box(u,v,w*.82,w*.82,y+.21+h*.3,h*.52,col,30)
    box(u,v,w*1.25,w*1.25,y+h*.86,h*.05,col,27)
    box(u,v,w*4.2,w*.9,y+h*.91,h*.09,col,27);box(u,v,w*.9,w*4.2,y+h*.912,h*.086,col,27)
  }
  // Boards overhead on joists; every fourth is a carved beam.
  function ceiling(u,v,w,d,y,gap=.62,col=wood){
    slab(u,v,w,d,y,col,30,2)
    const n=Math.max(1,Math.round(w/gap))
    for(let i=0;i<=n;i++){
      const x=u-w/2+w*i/n,big=i%4===0
      beam(x,v-d/2,x,v+d/2,y-.004,y-.004,big?.19:.11,big?col:dark,big?27:30)
    }
  }
  function lamps(u,v,y,n,g=f,gap=.2){
    for(let j=0;j<n;j++){
      const x=u+gap*(j-(n-1)/2)
      pot(x,v,y,.05,.05,j%3?copper:brass,56,.075,8,g)
      pot(x,v,y+.052,.017,.075+.012*Math.sin(j*5),flame,89,0,5,g)
    }
  }
  function bell(u,v,y,drop,r=.15,g=f){
    const q=g(u,v),t=y-drop
    box(u,v,.03,.03,t+r*1.7,drop-r*1.7,0x454347,56,1,g)
    b.lathe(...q,[[r,t],[r*.98,t+r*.25],[r*.76,t+r*.45],[r*.6,t+r*1.4],[r*.23,t+r*1.7],[0,t+r*1.75]],brass,56,14)
    pot(u,v,t-r*.4,r*.2,r*.6,copper,56,r*.2,7,g)
  }
  function garland(u,v,w,y,sag,g=f,n=Math.round(w*7)){
    const at=(t,q)=>[g(u+w*(t-.5),v),y-sag*4*t*(1-t)+q]
    for(let i=0;i<n;i++)b.quad([at(i/n,-.045),at((i+1)/n,-.045),at((i+1)/n,.045),at(i/n,.045)],i%6?i%2?0xffb537:0xed8422:red,50)
  }
  // A shallow offering tray with rice, vermilion and marigolds.
  function tray(u,v,y,g=f){
    pot(u,v,y,.2,.03,brass,56,.23,14,g)
    for(let i=0;i<5;i++)b.blob(...g(u+.1*Math.cos(i*1.26),v+.1*Math.sin(i*1.26)),y+.05,.045,.03,.045,i%2?0xf29b24:i?0xd8442c:0xf3ead6,50,6)
  }
  // Thin cushion or straw mat.
  const mat=(u,v,w,d,y,col=0xc9ad78)=>box(u,v,w,d,y,.03,col,29)
  // A hanging thangka: brocade, picture, rods.
  function thangka(u,v,y,g,i=0){
    panel(u,v,.95,y,1.5,[0x7a2634,0x2d4560,0x7b5a20][i%3],50,1,1,g)
    panel(u,v+.012,.66,y+.34,.92,0xd9b36a,28,1,1,g)
    panel(u,v+.02,.58,y+.39,.82,[0x2f5b7c,0x8f3a2c,0x3f6a4c][i%3],50,1,1,g)
    b.blob(...g(u,v+.025),y+.78,.15,.2,.018,[0xe5b85c,0xe9dcc0,0x5f86a8][i%3],50,12,g.a)
    b.blob(...g(u,v+.034),y+.99,.07,.08,.018,0xe7c08f,50,10,g.a)
    for(let k=0;k<6;k++)b.blob(...g(u+.21*Math.cos(k*1.05),v+.024),y+.8+.32*Math.sin(k*1.05),.04,.04,.012,k%2?0xd98e4a:0xe7dcc4,50,6,g.a)
    for(const h of [0,1.5])beam(u-.52,v+.01,u+.52,v+.01,y+h,y+h,.04,brass,56,g)
  }
  return {b,f,box,beam,pot,slab,panel,post,ceiling,lamps,bell,garland,tray,mat,thangka}
}
