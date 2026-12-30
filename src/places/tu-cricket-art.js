import {craft,signs} from './ktm-craft.js'

const white=0xf8f6ef,steel=0xa3acb0,ink=0x223347,blue=0x225687,red=0xbc4636,cream=0xdcd5c8,gold=0xffbd33
const font={
 A:'0e111f1111',B:'1e111e111e',C:'f1010100f',D:'1e1111111e',E:'1f101e101f',F:'1f101e1010',
 G:'0f1017110f',H:'11111f1111',I:'1f0404041f',K:'11121c1211',L:'101010101f',M:'111b151111',
 N:'1119151311',O:'e1111110e',P:'1e111e1010',R:'1e111e1211',S:'f100e011e',T:'1f04040404',
 U:'111111110e',V:'1111110a04',W:'111115151b',Y:'110a040404'
}
// Block lettering in five rows, merging adjoining lamps.
function label(b,p,text,z,y,w,h,c,id=50,centre=0){
  const unit=w/(text.length*6-1)
  for(let i=0;i<text.length;i++){
    const word=font[text[i]]
    if(!word)continue
    for(let j=0;j<5;j++){
      const bits=parseInt(word.padStart(10,'0').slice(j*2,j*2+2),16)
      for(let k=0;k<5;k++)if(bits&(16>>k)){
        const x=centre+unit*(i*6+k)-w/2
        let n=1
        while(k<4&&bits&(8>>k)){n++;k++}
        b.wall(p(x,z),p(x+unit*n,z),y+h*(4-j)/5,y+h*(5-j)/5,c,id)
      }
    }
  }
}
function field(b,near,p){
  const flat=(x,z,w,d,y,c,id=50)=>b.flat([p(x-w/2,z-d/2),p(x+w/2,z-d/2),p(x+w/2,z+d/2),p(x-w/2,z+d/2)],y,c,id,undefined,2.5)
  // Clip the mower passes against the oval. Shared endpoints avoid an outline
  // round every stripe, even from the top of the Chobhar camera tower.
  const edge=(i,k)=>p(71*Math.sin(i*Math.PI/80),k*70.5*Math.cos(i*Math.PI/80))
  for(let i=-40;i<40;i++){
    const points=[edge(i,-1),edge(i+1,-1),edge(i+1,1),edge(i,1)]
    b.flat(points,.095,Math.floor((i+40)/2)%2?0xadd28a:0x8fb87a,45,undefined,2.5)
  }
  const point=(i,r)=>p(r*Math.sin(i*Math.PI/64),-(r-.7)*Math.cos(i*Math.PI/64))
  for(let i=0;i<128;i++){
    b.flat([point(i,70),point(i+1,70),point(i+1,101),point(i,101)],.058,0xe1d9c7,55,undefined,2)
    if(near){
      b.wall(point(i,65.7),point(i+1,65.7),.099,.236,i%4?gold:white,50,2,1,point(i,65.81),point(i+1,65.81))
      b.wall(point(i,65.97),point(i+1,65.97),.099,.236,i%4?gold:white,50,2,1,point(i,65.81),point(i+1,65.81))
    }
  }
  for(let i=-4;i<=4;i++)flat(i*3.05,0,3.05,23.9,.117,[0xd6bd92,0xe5cb93,0xccb884,0xbeb27f,0xf1d6a4][Math.abs(i)],46)
  if(!near)return
  for(const k of signs){
    const z=10.06*k
    for(let i=0;i<42;i++){
      const x=.99*Math.sin(78*i),v=z-k*(.5+1.85*Math.cos(i*5))
      flat(x,v,.15+.16*Math.cos(i)**2,.17,.124,0xc8a87e,46)
    }
    flat(0,z,2.64,.051,.14,white)
    flat(0,z-1.22*k,3.66,.055,.14,white)
    for(const u of signs){
      flat(1.32*u,z, .051,2.44,.14,white)
      flat(1.12*u,z-1.22*k,.06,.36,.145,blue)
    }
    for(const x of [-.095,0,.095]){
      b.drum(...p(x,z),.117,.019,.71,ink,50,.019,8)
      for(const y of [.23,.61])b.drum(...p(x,z),y,.02,.083,white,50,.02,6)
    }
    for(const u of signs)b.beam(p(0,z),p(.104*u,z),.856,.856,.026,gold)
  }
  // Two semicircles with straight sides mark the thirty-yard fielding circle.
  for(const k of signs)for(let i=0;i<40;i++){
    const mark=t=>{
      const a=Math.min(1,t/32)*Math.PI
      return p(k*(27.43*Math.cos(a)),k*(10.06+27.43*Math.sin(a)-Math.max(0,t-32)*20.12/8))
    }
    b.beam(mark(i),mark(i+.18),.137,.137,.075,white)
  }
}
function terrace(b,near,bay,{depth,back,rise,rows,seat,run}){
  const {p,i}=bay,high=rise*rows,front=depth(0)
  const rail=(r,h)=>b.beam(p(-1,r),p(1,r),h,h,.062,steel,56)
  if(near){
    for(let j=0;j<rows;j++){
      const r=depth(j),t=depth(j+1),y=(j+1)*rise
      b.wall(p(-1,r),p(1,r),y-rise,y,0xbebbb1,49,5,.1)
      b.flat([p(-1,r),p(1,r),p(1,t),p(-1,t)],y,0xd9d6cb,48,undefined,3)
      const n=seat(bay,j,0).n
      let first,pan
      const surface=x=>b.wall(p(first,r+.27),p(x,r+.27),y+.39,y+.41,pan,50,1,1,p(first,r+.69),p(x,r+.69))
      for(let k=0;k<n;k++){
        const u=1.74/n,x=(k+.5)*u-.87,l=x-.46*u,h=x+.46*u
        const stripe=(.5+x*.5+(j-12)*.031+i*.61+4)%1.94
        const color=j<4?0x394565:stripe<.08||stripe>.57&&stripe<.65?white:stripe<.57?0xd6463e:0xf5b734
        // Keep the rake and gaps on every backrest. Higher up the bank the
        // narrow seat pans share one strip until the colour changes.
        if(pan!==color||j<10){
          if(k)surface(l-.08*u)
          first=l;pan=color
        }
        if(k===n-1)surface(h)
        b.wall(p(l,r+.69),p(h,r+.69),y+.41,y+.81,color,50,1,1,p(l+.04*u,r+.8),p(h-.04*u,r+.8))
      }
      b.wall(p(-.87,r+.57),p(.87,r+.57),y,y+.4,0x555862,56,10,.4)
      if(j===11){
        rail(r+run,y+.92)
        for(let k=-3;k<=3;k++)b.wall(p(k*.27,r+run),p(k*.27+.008,r+run),y,y+.92,steel,56)
      }
    }
    for(const j of [0,12]){
      const r=depth(j),t=depth(j+12)-(j?0:1.65)
      b.beam(p(-.99,r),p(-.99,t),j*rise+1.18,(j+12)*rise+1.18,.065,steel,56)
      for(let k=0;k<12;k+=3)b.wall(p(-.99,r+k*run),p(-.98,r+k*run),(j+k)*rise,(j+k)*rise+1.2,steel,56)
    }
    for(const y of [.55,1.08])rail(back,y+high)
    for(let k=-4;k<=4;k++)b.wall(p(k*.23,back),p(k*.23+.009,back),high,high+1.1,steel,56)
  }else{
    for(const [j,k,c] of [[0,4,ink],[4,12,i%3===1?red:gold],[12,24,i%3?gold:red]])
      b.wall(p(-.91,depth(j)),p(.91,depth(j)),j*rise+.4,k*rise+.4,c,50,4,3,p(-.91,depth(k)),p(.91,depth(k)))
    b.wall(p(-1,front),p(1,front),0,high,cream,49,4,8,p(-1,back),p(1,back))
  }
  b.wall(p(-1,back),p(1,back),0,high,cream,49,5,2)
  b.wall(p(-1,back+.04),p(1,back+.04),.12,2.96,blue,57,7,1.4)
  for(const k of signs){
    if(k<0?bay.first:bay.last)b.quad([[p(k,front),0],[p(k,back),0],[p(k,back),high],[p(k,front),rise]],cream,49,8,2)
    if(near){
      b.box(...p(k*.94,back),.42,.52,0,high,white,bay.a,49,48)
      b.beam(p(k*.94,back+.14),p(0,back+.14),1.6,high-.28,.27,white,49)
    }
  }
}
function mast(b,near,f,h){
  const {box,line,panel}=craft(b,f)
  box(0,0,2.4,2.4,0,1.05,cream,49)
  b.drum(...f(0,0),1,.74,h-.92,steel,56,.31,near?12:6)
  box(0,.22,10,.55,h-2.6,5.3,ink,56)
  if(!near){panel(0,.52,9.7,h-2.3,4.7,white,89);return}
  for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++)panel(i*.867,.54,.72,h+j-.38,.74,0xe6f4ff,89)
  for(const k of signs){
    line(0,0,h-5,k*4.7,-.14,h-.72,.15,steel)
    line(0,-.21,h,k*4.72,-.21,h+2.4,.17,steel)
  }
  for(let y=2;y<h-4;y+=6)b.drum(...f(0,0),y,.81-.43*y/h,.11,ink,56,undefined,8)
  box(0,-.72,7,1.3,h-2.88,.2,steel,56)
  box(0,-1.34,7,.09,h-1.85,.08,steel,56)
  for(let i=-3;i<=3;i++)box(i,-1.34,.08,.08,h-2.8,1,steel,56)
}
function pavilion(b,near,[p,w,d,h],i){
  const {box,panel,line}=craft(b,p),z=d/2,y=h/2
  box(0,0,w,d,0,h,i===0?0xe1bfa0:blue,i===0?59:50)
  const eave=1.6,W=w/2+1,D=d/2+eave,top=h+Math.min(2.7,d*.24)
  for(const k of signs){
    b.wall(p(-W,k*D),p(W,k*D),h,top,red,57,W,D/2,p(-W+D*.74,0),p(W-D*.74,0))
    b.wall(p(k*W,D),p(k*W,-D),h,top,0x9d382d,57,D,D/2,p(k*(W-D*.74)-.01,0),p(k*(W-D*.74)+.01,0))
    box(0,k*D,2*W,.19,h-.23,.27,white,50)
    panel(0,k*(z+.03),w-.75,y+.38,y-.93,0xbad7e5,64,Math.round(w/1.24),2)
  }
  box(0,z+.7,w+1,2,y-.2,.22,cream,48)
  if(!near)return
  for(let j=-2;j<=2;j++){
    const u=j*w/5
    panel(u,z+.05,w*.16,.24,y-.73,j===0?0x455265:0x91aab6,j===0?57:64,3,2)
    box(u,z+1.59,.115,.115,y,.98,white,56)
    box(u,z+1.59,.15,.15,0,y-.2,cream,49)
    line(u,z+.12,h-1.18,u,z+1.51,h-.23,.11,ink)
  }
  for(const k of signs){
    box(k*(w/2-.17),z+.23,.34,.49,0,h,white,50)
    box(k*(w/2+.02),0,.06,d*.77,y+.47,y-1.18,steel,64)
  }
  for(const v of [.38,.72,1])box(0,z+1.59,w,.06,y+v,.064,white,56)
  box(0,z+1.72,w,.15,y-.59,.53,ink,50)
  label(b,p,['PAVILION','KIRTIPUR','DRESSING ROOMS','MEDIA','CHOBHAR END'][i],z+1.82,y-.5,w*.67,.31,white)
  if(i===3){
    box(0,0,14,.64,h+1.1,5.7,ink,56)
    panel(0,.36,13.5,h+1.31,5.24,0x101c31)
    label(b,p,'KIRTIPUR',.39,h+4.85,10,.97,gold,89)
    label(b,p,'RUNS     OVERS',.39,h+3.64,12,.55,white)
    for(const x of [-5,5])box(x,0,.21,.28,h,1.2,steel,56)
  }
}
function entrance(b,near,p){
  const {box,panel}=craft(b,p)
  box(0,0,23,1.64,4.48,.98,blue,50)
  box(0,0,23.6,2.1,5.46,.18,red,57)
  for(const k of signs){
    box(k*4.6,0,.76,1.15,0,4.48,white,49)
    box(k*8,0,5.8,4.2,0,3.74,0xe7bda1,59)
    box(k*8,0,6.2,5.12,3.74,.27,cream,48)
    if(!near)continue
    for(const u of [-1.08,1.08]){
      const x=k*8+u
      panel(x,2.13,1.68,1,1.48,ink,50)
      box(x,2.34,1.94,.53,.93,.11,white,48)
      for(let j=-4;j<=4;j++)box(x+j*.18,2.17,.028,.06,1.27,1.19,steel,56)
    }
    panel(k*8,2.13,4.1,2.7,.71,blue)
    label(b,p,'TICKETS',2.17,2.87,3.07,.38,white,50,k*8)
    box(k*8,2.27,3.7,.24,3.61,.06,white,89)
  }
  if(near)label(b,p,'TU CRICKET GROUND',.85,4.66,14,.61,white)
}
function practice(b,near,p){
  const {box,line}=craft(b,p)
  box(0,0,15,46,0,6.3,0x607f77,57)
  for(const k of signs){
    b.wall(p(8*k,-24),p(8*k,24),6.26,8.42,red,57,24,4,p(0,-24),p(0,24))
    b.wall(p(-7.5,k*23),p(7.5,k*23),6.29,8.42,cream,49,5,.7,p(-.01,k*23),p(.01,k*23))
  }
  b.flat([p(-22,-17),p(-7,-17),p(-7,15),p(-22,15)],.085,0x6e9681,48)
  if(!near)return
  for(const x of [-22,-17,-12,-7]){
    for(let j=-17;j<=15;j+=8)box(x,j,.088,.088,0,4.5,steel,56)
    for(let j=-17;j<15;j+=.41)b.wall(p(x,j),p(x,j+.018),0,4.5,0x3d725e)
    for(let j=.25;j<=4.5;j+=.25)b.wall(p(x,-17),p(x,15),j,j+.019,0x315b50)
    if(x===-7)break
    box(x+2.5,-1,3.1,28,.088,.023,0xb89c79,46)
    for(const k of signs)box(x+2.5,-1+10*k,3.25,.07,.115,.012,white,50)
    for(let j=-17;j<=15;j+=1)line(x,j,4.5,x+5,j,4.5,.018,ink)
  }
  for(let j=-22;j<-7;j+=.27)b.wall(p(j,-17),p(j+.017,-17),0,4.5,ink)
  for(let j=.25;j<=4.5;j+=.25)b.wall(p(-22,-17),p(-7,-17),j,j+.018,ink)
}
export function* cricketGround(b,near,g){
  const {ground:p,local,gate,side,lot}=g
  field(b,near,p)
  yield
  for(const bay of g.bays){
    terrace(b,near,bay,g)
    if(near)yield
  }
  for(const [x,z,h] of g.masts)mast(b,near,local(x,z,Math.atan2(x,-z)),h)
  yield
  for(const [i,building] of g.buildings.entries()){
    pavilion(b,near,building,i)
    if(near)yield
  }
  for(const f of g.screens){
    const {box}=craft(b,f)
    box(0,0,21,.48,.38,5.6,0x182022,57)
    for(const x of [-9,-4,4,9])box(x,-.29,.13,.2,0,6,steel,56)
  }
  for(const f of g.gallery){
    const {box,panel,line}=craft(b,f)
    box(0,0,15,7.4,0,3.8,blue,50)
    panel(0,3.76,14.8,1.08,2.44,0xb0ccd5,64,11,2)
    b.wall(f(-7.72,-4),f(7.72,-4),3.74,4.4,red,57,8,4,f(-7.72,5),f(7.72,5))
    if(near)for(let j=-3;j<=3;j++){
      box(j*2.28,3.83,.14,.14,0,4.28,white,50)
      line(j*2.28,3.75,3.25,j*2.28,5,4.37,.11,steel)
    }
  }
  yield
  for(const [x,w] of g.banks){
    const point=(u,v)=>[p(u,v),g.bank(u,v)+.074]
    const n=near?9:4
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const u=x-w/2+i*w/n,v=72+j*30/n
      b.quad([point(u,v),point(u+w/n,v),point(u+w/n,v+30/n),point(u,v+30/n)],0xc9d696,45,w/n/2.5,12/n)
    }
  }
  for(const [f,w,a,d] of [[lot,32,0,18],[gate,25,0,12],[side,25,0,12],[gate,8,15,18],[gate,8,-19,26],[side,8,-13,16]]){
    b.flat([f(-w/2,a-d/2),f(w/2,a-d/2),f(w/2,a+d/2),f(-w/2,a+d/2)],f===lot?.066:.074,0xeae4d7,f===lot?47:60,undefined,2.5)
  }
  for(const f of [gate,side]){
    entrance(b,near,f)
    yield
  }
  for(const [f,k,len] of g.wings){
    const {box}=craft(b,f),x=k*(10.9+len/2)
    box(x,0,len,.24,0,.56,cream,49)
    for(const y of [.67,1.86])box(x,0,len,.086,y,.086,steel,56)
    if(near)for(let j=0;j<=len*4;j++){
      const u=x-len/2+j*.25
      b.wall(f(u-.024,0),f(u+.024,0),.56,j%10?1.98:2.13,ink,56)
    }
  }
  if(near)for(let i=-5;i<=5;i++)b.beam(lot(i*3,.1),lot(i*3,6),.105,.105,.094,white)
  practice(b,near,g.nets)
}
