import {clear,solid} from './streets-edge.js'
import {frame} from './streets-mesh.js'
import {protectedFront,crossesSight} from './streets-sight.js'
import {board} from './streets-signs.js'

// Lane id and signed chainage. Surveyed against the valley graph, mission
// catalogue, tree sites and crossings. Keep 2.04 m of pavement plus a gap.
// Types: stop, bikes, fruit, tea, building materials. Check all road widths again on streaming.
const bays=new Map()
for(const [kind,rows] of [
  [[24602,-41],[49994,-6.5],[107573,-6.5],[19145,-20],[84503,6.5],[110656,83],[986,-48.5],[43993,-8],[120350,-8]],
  [[24602,38],[50305,-5],[109144,-14],[19147,-26],[85424,23],[110657,-14],[992,-18.5],[44274,-15.5],[125258,30.5]],
  [[24602,-20],[45442,-3.5],[50025,-44],[107567,-21.5],[18571,86],[19114,-5],[84501,-11],[110656,-80],[1499,20],[43867,-2],[120350,21.5]],
  [[24602,17],[45378,-2],[50910,-219.5],[109146,-2],[19110,-5],[84328,-8],[110657,17],[1498,8],[45392,-6.5],[125261,-108.5]],
  [[23833,-20],[50901,-11],[109034,-14],[19137,-11],[84505,8],[110656,60.5],[44102,-8],[125258,-9.5]]
].entries())for(const [id,s] of rows){
  if(!bays.has(id))bays.set(id,[])
  bays.get(id).push([kind,s])
}
export function forecourts(f,index,visit){
  const rows=bays.get(f.l.id)
  if(!rows)return
  for(const [kind,s] of rows){
    const k=Math.sign(s),at=(a=0,t=0)=>f.at(Math.abs(s)+k*a,k*(f.r+4.55+t))
    if(f.d<Math.abs(s)+1.9||protectedFront(index,...at(),3)||!clear(index,at(),2.42))continue
    if([-1.7,0,1.7].some(a=>!clear(index,at(a),1.26)||index.wet(...at(a))))continue
    // A second carriageway or service lane may own the opposite kerb.
    if([-1.65,0,1.65].some(a=>{
      const [x,z]=at(a)
      return index.nearest(x,z,l=>{
        if(l.k<2)return false
        const u=x-l.a[0],v=z-l.a[1],t=Math.min(1,Math.max(0,(u*l.dx+v*l.dz)/l.d2))
        return (u-t*l.dx)**2+(v-t*l.dz)**2<(l.w/2+(kind===1?3.15:3.55))**2
      })
    }))continue
    visit(kind,at,k,s)
  }
}
export function visitors(index,key,at,people){
  const list=index.visitorSites??=index.places.slice()
  if(!list.some(site=>site.stopKey===key))list.push({stopKey:key,at,radius:3,visitors:people})
}
// Reuse the outer support of the shelter. The cable runs and service
// drops stay above trucks and stop at the first intervening wall.
function supply(b,f,at,index,wire,ctx,kind){
  const p=at(1.65,.66),iron=0x353436
  b.drum(...p,0,.145,8.8,0xb4ada3,49,.086,8)
  solid(p,.16)
  for(const y of [6.51,8.32]){
    b.box(...p,1.56,.14,y,.095,iron,f.angle)
    for(const a of [-.62,0,.62])b.drum(...at(1.65+a,.66),y+.09,.065,.24,0x764634,40,.09,6)
  }
  if(!kind){
    b.box(...at(1.13,.66),1.5,.99,4.48,.15,iron,f.angle)
    b.box(...at(1.08,.66),1,.78,4.63,1.08,0x627778,f.angle,56)
    for(let j=0;j<8;j++)b.box(...at(.66+j*.12,.66),.049,.99,4.74,.86,0x435252,f.angle,56)
    for(const a of [.77,1.09,1.41]){
      const q=at(a,.66)
      b.drum(...q,5.71,.088,.29,0x764634,40,.06,6)
      wire(b,q,p,6,6.73,.31,.044,iron)
    }
  }
  const run=(q,n)=>{
    if(crossesSight(index,ctx,p,q))return
    for(let i=0;i<n;i++){
      const y=i<3?8.62:6.46+(i%5)*.16
      wire(b,p,q,y,y+.28*Math.sin(i*3.24),i<3?.41+i*.27:.54+.54*Math.sin(i*4.82),i===4?.134:.047,0x19181a)
    }
  }
  for(const a of [-.42,.51]){
    for(let t=3;t<22;t+=.65){
      const q=at(1.65+t*a,t)
      if(index.inside(...q,.1)){
        if(t>4&&index.roof(...q)>7)run(q,4)
        break
      }
    }
  }
  const links=connections.get(f.l.id)
  if(!links)return
  for(const id of links)forecourts(frame(index.lane(id)),index,(type,other)=>{
    if(type===1)return
    const q=other(1.65,.66),d=Math.hypot(q[0]-p[0],q[1]-p[1])
    if(d>66)return
    for(let t=1;t<d;t+=1.5)
      if(index.inside(p[0]+(q[0]-p[0])*t/d,p[1]+(q[1]-p[1])*t/d,.2))return
    run(q,10)
  })
}
const connections=new Map([[19114,[18571,19110]],[19145,[19114,19110]],[49994,[50025]],[107573,[107567]],[84503,[84501]],[43993,[43867]],[986,[1499]]])
// Thela wheels share a narrow axle under each end of the bed.
function wheel(b,at,a,t){
  const point=(i,r,side=0)=>[at(a+r*Math.cos(i*Math.PI/8),t+side),.34+r*Math.sin(i*Math.PI/8)]
  for(let i=0;i<16;i++){
    const band=(r,s,u,v,c)=>b.quad([point(i,r,u),point(i+1,r,u),point(i+1,s,v),point(i,s,v)],c)
    band(.34,.34,-.023,.023,0x201e1e)
    for(const side of [-.023,.023])band(.34,.308,side,side,0x262526)
    band(.308,.291,.017,-.017,0xe2ded0)
    b.quad([point(i-.075,.296),point(i+.075,.296),point(i+.5,.023),point(i-.5,.023)],0xb8b6ad)
  }
  b.beam(at(a,t-.064),at(a,t+.064),.38,.38,.08,0xd5cec0)
  for(const side of [-.21,.21])b.beam(at(a,t),at(a+side,t),.35,.7,.03,0x3a3938)
}
export function market(b,f,index,wire,ctx){
  forecourts(f,index,(kind,at,k,s)=>{
    if(kind===1||kind>=3&&b.retail<2)return
    if(kind===4){
      // Only stack against a building, out of the walking strip.
      if(!index.inside(...at(0,5),2))return
      const sand=at(.65)
      b.drum(...sand,0,.94,.64,0xcda675,62,.19,10)
      solid(sand,.91)
      for(const a of [-1.22,-.73])solid(at(a),.37)
      for(let y=0;y<8;y++)for(let j=0;j<(y<6?4:3);j++){
        b.box(...at(-1.37+j*.255+(y%2)*.08),.246,.47,y*.09,.084,[0xa35436,0xc16b49,0xb2553d][(y+j)%3],f.angle,49)
      }
      return
    }
    if(b.retail===2)supply(b,f,at,index,wire,ctx,kind)
    const box=(a,t,w,d,y,h,c,id=40)=>b.box(...at(a,t),w,d,y,h,c,f.angle,id,id)
    const yaw=Math.atan2(k*f.v,k*f.u),queue=[]
    const person=(a,t,type,turn=0,seat=0)=>{
      const [x,z]=at(a,t)
      queue.push({x,z,type,yaw:yaw+turn,seat,level:.002})
    }
    const steel=0x43474a,tin=0x216088,cream=0xffe7bc
    if(kind===0){
      // Set the shelter and its luggage back from the walking strip.
      for(const a of [-1.65,1.65]){
        box(a,.66,.105,.105,0,2.75,steel)
        solid(at(a,.66),.14)
        b.beam(at(a,.66),at(a,-.74),2.04,2.64,.065,steel)
      }
      box(0,0,4.18,1.86,2.62,.15,tin,57)
      box(0,-.45,1.74,.088,2.56,.06,cream,89)
      board(b,at(1.48,-.95),at(-1.48,-.95),2.31,.64,8)
      for(const a of [-1.1,0,1.1])board(b,at(a+.53,.62),at(a-.53,.62),1.55,.64,10+(f.l.id+Math.round(a)+1)%4)
      for(const a of [-1.3,-.65,0,.65,1.3])solid(at(a,.58),.34)
      box(0,.58,3.14,.13,.08,1.54,steel)
      for(const a of [-1.26,-.57,.26,1.13]){
        box(a,.32,.45,.36,.01,.46,a>0?0x973f2c:0x36597f)
        box(a,.32,.14,.04,.47,.07,steel)
      }
      for(let j=0;j<4;j++)person(-1.23+j*.81,-.26+.09*Math.sin(j*7),['talk','listen','phone','listen'][j],.48*Math.sin(j*4))
      if(b.retail===2){
        for(let j=0;j<4;j++)person(-1.46+j*.86,-1.09+.13*Math.cos(j*5),j%2?'phone':'listen',.41*j-.58)
        person(1.66,-1.04,'call',-1.28)
      }
    }else{
      const tea=kind===3
      // Handcart counter and painted sunshade, with individual ribs.
      const color=tea?0x0a716e:0xc73521
      for(const a of [-.78,0,.78])solid(at(a),.53)
      box(0,0,2.19,.9,.66,.22,color)
      box(0,0,2.24,.93,.85,.08,0xb88351,30)
      for(const a of [-.81,.81])for(const t of [-.37,.37]){
        if(tea)box(a,t,.09,.09,0,.71,steel)
        else wheel(b,at,a,t)
      }
      box(0,.29,.055,.055,.91,1.87,steel)
      const edge=j=>at(1.53*Math.cos(j*Math.PI/6),.29+1.53*Math.sin(j*Math.PI/6))
      for(let i=0;i<12;i++){
        const p=edge(i),q=edge(i+1),c=i%2?cream:color
        b.wall(p,q,2.13,2.27,c)
        b.wall(p,q,2.27,2.78,c,40,1,1,at(0,.29),at(0,.29))
      }
      if(tea){
        box(0,.91,.37,.37,0,.43,0x994b33,30)
        solid(at(0,.91),.25)
        board(b,at(.98,-.47),at(-.98,-.47),.31,.58,12)
        for(const a of [-.65,-.26,.47])b.drum(...at(a),.93,.15,.31,0xcacac2,56,.13,8)
        for(const a of [-1.54,1.54]){
          box(a,0,.38,.93,.41,.075,0xa36132,30)
          for(const t of [-.28,.28]){
            box(a,t,.1,.1,0,.41,steel)
            solid(at(a,t),.26)
          }
        }
      }else for(let j=0;j<4;j++){
        const a=-.78+j*.52
        box(a,0,.5,.76,.93,.15,0x956339,30)
        for(let i=0;i<8;i++){
          const top=i>=6,x=a+(i%2-.5)*.224,t=top?0:(Math.floor(i/2)-1)*.224
          const c=[0xf77a26,0xacc444,0xffc729,0xd82e22][j]
          b.blob(...at(top?a:x,top?(i-6.5)*.22:t),top?1.31:1.16,.104,.105,.1,i%3?c:c-0x191000,40,7)
        }
      }
      person(0,.91,tea?'tea':'call',0,tea?.43:0)
    }
    visitors(index,'bay'+f.l.id+':'+s,at(),queue)
  })
}
