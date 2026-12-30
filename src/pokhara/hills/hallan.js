// Hallan Chowk and the row north of it as it stood in April 2026: seventeen houses, the fun park and
// its gate. Outlines and walls for the feet are in ../places/hallan-plan.js; here is only what is drawn.
import {frame,hash,min,max,round,PI,cos,sin} from './shape.js'
import {kit,edge,fill,C} from './street.js'
const RENDER=51,PLASTER=50,CEMENT=49,PLAIN=42,STONE=54,BRICK=59,SHEET=57,TILE=58,METAL=56,GLASS=64,WOOD=30,LIT=89
const IN=0xf4f1e8
// Only names that OpenStreetMap has on this street (ODbL), and plain words.
const NAMES={peace:'PEACE PLAZA HOTEL',soham:'SOHAM T-SHIRT',chilly:'CHILLY RESTRO & BAR',nirvana:'FLY NIRVANA PARAGLIDING',sunset:'WELCOME SUN SET VIEW',everest:'EVEREST BANK',steak:'POKHARA STEAK HOUSE',
    hoteL:'HOTEL & RESTAURANT',buddhi:'BUDDHI HOME HOLIDAY CAFE',roof:'ROOFTOP LAKE VIEW',ellite:'ELLITE GUEST HOUSE',freedom:'FREEDOM ADVENTURES',hotelback:'HOTEL · ROOMS · RESTAURANT',sbi:'NEPAL SBI BANK',dorjey:'HIMALAYAN DORJEY RESTAURANT',
    aman:'AMAN COLD STORES',sukra:'SUKRA-BAR',goma:'GOMA MEDICAL HALL',mary:'MARY EXCHANGE CENTER',frontiers:'FRONTIERS PARAGLIDING',marigold:'HOTEL MARIGOLD',adrenaline:'ADRENALINE RUSH NEPAL',bike:'POKHARA MOUNTAIN BIKE CENTER',tours:'TOURS & TRAVELS · TREKKING · RAFTING',
    mandala:'LAKE MANDALA LOUNGE BAR',beijing:'BEIJING CHINA RESTAURANT & BAR',hotel:'HOTEL',dream:'DREAM IN THE POOL',dreamfly:'FLY TG PARAGLIDING',marwadi:'MARWADI RESTAURANT',happy:'BE HAPPY RESTAURANT',tika:'TIKA RESORT',jun:'JUN JYOTI TOURS & TRAVEL',sweet:'SWEET MEMORIES',
    ramba:'RAMBA PHARMACY',sarun:'SARUN LIQUOR SHOP',smart:'S-MART',ayush:'AYUSH FENCY STORE',park:'FUN PARK'}

export function hallan({rise,plumb,letters,words,flags}){
  // Words are spelled once from the letters of the pack.
  for(const [key,text] of [...Object.entries(NAMES),...'HOTEL'].map(e=>typeof e==='string'?[e,e]:e)){
    const points=[],faces=[];let x=0
    for(const k of text){const g=words['_'+k];if(!g){x+=22;continue}const n=points.length/2;for(let i=0;i<g[1].length;i+=2)points.push(g[1][i]+x,g[1][i+1]);for(const i of g[2])faces.push(i+n);x+=g[0]}
    words[key]=[x,points,faces]
  }
  // One house: its frame, walls and flat roof. `sides` gives [colour, id] for the walls after the front.
  function shell(b,near,ring,f,sides,{parapet=.5,top=C.grey,cap=C.white,foot=-4.5}={}){
    const F=edge(ring[0],ring[1]),n=ring.length,h=f.at(-1),hidden=near?0:0
    for(let i=1;i<n;i++){
      const G=edge(ring[i],ring[(i+1)%n]),[c,id]=sides[min(i-1,sides.length-1)]
      b.wall(G.p,G.q,foot,h,c,id,G.d/3,(h-foot)/3)
      if(near)b.wall(G.p,G.q,foot,.5,0x8d8a80,CEMENT,G.d/3,(.5-foot)/3)
    }
    b.wall(F.p,F.q,foot,hidden,0x8d8a80,CEMENT,F.d/3,1)
    b.flat(ring,h,top,CEMENT,fill(ring),3)
    if(parapet)for(let i=1;i<n;i++){
      const G=edge(ring[i],ring[(i+1)%n])
      if(near)b.box(...G.at(G.d/2,-.07),G.d,.14,h,parapet,cap,G.a,RENDER,CEMENT);else b.wall(G.p,G.q,h,h+parapet,cap,RENDER,G.d/3,.2)
    }
    return F
  }
  // Small dark windows, pipes and streaks on a wall that shows to the side.
  function plainSide(K,ring,i,floors,from,to,o={}){
    const G=edge(ring[i],ring[(i+1)%ring.length]),n=max(1,round((to-from)*G.d/3.4))
    for(let s=o.first??1;s<floors.length-1;s++)for(let k=0;k<n;k++){
      const u=G.d*(from+(to-from)*(k+.5)/n)
      if(hash(u+s*3)<(o.gap??.15))continue
      K.window(G,u,floors[s]+1,hash(u*5+s)<.4?.55:1.05,hash(u*5+s)<.4?.6:1.1,{frame:o.frame??C.white,glass:0x2f3b42,panes:2})
    }
    if(K.near)for(const t of o.pipes??[.06,.94]){const [x,z]=G.at(G.d*t,.07);K.b.drum(x,z,.1,.05,floors.at(-1)-.2,o.pipe??0xd6d3ca,PLAIN,.05,5)}
    return G
  }
  function bays(K,F,h,list,wall,seed){
    const total=list.reduce((s,[w])=>s+w,0);let u=0
    for(const [k,[w,kind]] of list.entries()){
      const e=u+w*F.d/total;K.bay(F,u,e,h,kind,seed+k*7.3,{wall});
      if(K.near)K.box(F,u-.11,u+.11,-.25,.06,0,h,wall,RENDER)
      u=e
    }
    if(K.near)K.box(F,F.d-.11,F.d+.11,-.25,.06,0,h,wall,RENDER)
    // A step of concrete in front.
    if(K.near)K.box(F,0,F.d,0,.55,-.35,.07,0xa39e94,CEMENT)
  }
  const wallOf=(K,F,y,h,c,id,k=2.6)=>K.face(F,0,F.d,y,h,0,c,id,k)

  const houses={
    // Red house: light-blue sheets over every floor, sun heaters in rows, black tanks on the stair head.
    L1(b,near,r,K){
      const f=[0,3,5.9,8.7],F=shell(b,near,r,f,[[0x9e3a33,PLASTER]],{cap:0xb4443a})
      bays(K,F,3,[[2.2,'cloth'],[2.4,'store'],[2,'trek'],[2.6,'cloth']],0xb23b34,1)
      wallOf(K,F,3,f[3],0xb23b34,PLASTER)
      for(const s of [1,2]){
        K.balcony(F,0,F.d,f[s]+.05,1.15,{rail:'iron',c:0x2d3437,slab:0xc9d6d8})
        for(const u of [1.4,3.6,5.8,8])K.window(F,u,f[s]+.95,1.25,1.25,{panes:2,frame:0xf0eee6})
        K.awning(F,-.1,F.d+.1,.02,1.75,f[s+1]+.02,.5,0x8fc3da)
      }
      K.awning(F,-.1,F.d+.1,.02,1.6,3.02,.4,0x8fc3da)
      K.board(F,.5,4.4,2.62,3.02,1.7,0x1f5d3a,IN,'peace');K.board(F,4.8,8.8,2.62,3.02,1.7,C.navy,IN,'soham')
      K.hanging(F,.25,4.2,7.6,.2,.85,0xb8261f,IN,['H','O','T','E','L'])
      K.rail(F.at(0,-.1),F.at(F.d,-.1),f[3],'iron',0x2d3437,.8)
      K.heaters(F,1,4,f[3],5);K.heaters(F,1,7,f[3],5);K.heaters(F,1,10,f[3],3)
      K.room(F,6.2,8.9,9.2,12.2,f[3],2.5,0xb23b34,{roof:0xb23b34});for(const u of [6.9,8.3])K.tank(F.at(u,-10.7),f[3]+2.64)
      plainSide(K,r,1,f,0,1);plainSide(K,r,r.length-1,f,0,1)
    },
    // Two floors, an open flat roof and a long blue board over the whole front.
    L2(b,near,r,K){
      const f=[0,3,5.9],F=shell(b,near,r,f,[[0xb9b2a4,CEMENT]],{parapet:.7,cap:0xbfb8aa,top:0xaba79d})
      bays(K,F,3,[[2.2,'bar'],[2.3,'cloth'],[2,'glass']],0xd8d2c4,11)
      wallOf(K,F,3,f[2],0xcfc7b6,PLASTER)
      K.balcony(F,0,F.d,3.05,1.1,{rail:'iron',c:C.iron,slab:0xd2ccbe})
      K.face(F,.25,3,3.25,5.5,.06,C.black);K.board(F,3.2,6.4,3.3,5.4,.12,0x86a8c6,IN,'');if(near)peaks(K,F,3.3,6.3,3.45,5.3,.135)
      K.board(F,.4,2.8,4,5,.12,C.black,0xf0d48a,'chilly')
      K.awning(F,-.1,F.d+.1,.02,1.6,3.02,.4,0x8fc3da);K.awning(F,-.1,F.d+.1,.02,1.4,5.88,.35,0x8fc3da)
      K.board(F,-.1,F.d+.1,5.95,6.95,.35,0x2a86cf,IN,'nirvana')
      K.board(F,1.2,5.6,2.5,2.95,1.68,C.black,0xf0d48a,'sunset')
      K.stand(F,1,8,f[2],1.1,1,C.black);for(let i=0;i<4;i++)K.plant(F.at(1+i*1.4,-.5),f[2],.9)
      if(near)for(let i=0;i<3;i++)K.box(F,1.5+i*1.3,2.4+i*1.3,-4.2,-3.4,f[2],f[2]+.5,[0x8c7a62,0xb9b2a4,0x6d7c86][i],PLASTER)
      plainSide(K,r,3,f,.1,1)
    },
    // Cream front with deep balconies and white balusters; a dark-red iron stair climbs outside.
    L3(b,near,r,K){
      const f=[0,3,6,8.9],F=shell(b,near,r,f,[[0xd5cfc0,PLASTER],[0xc9c3b5,CEMENT],[0xd8cfbb,PLASTER]],{cap:0xe7e0cf})
      bays(K,F,3,[[2.5,'trek'],[2.5,'shutter']],C.cream,23)
      wallOf(K,F,3,f[3],C.cream,RENDER)
      for(const s of [1,2]){
        K.balcony(F,-.1,F.d+.1,f[s]+.05,1.35,{rail:'bal',c:0xf2eee3,slab:0xf0ebdd})
        K.window(F,1.3,f[s]+.9,1.3,1.35,{frame:0xf4f1e8});K.door(F,3,f[s]+.1,.85,2.1,0x4a3026);K.window(F,4.2,f[s]+1,.8,1.2,{frame:0xf4f1e8})
        K.awning(F,-.2,F.d+.2,.02,1.95,f[s+1]+.05,.45,0xe3e6e3)
      }
      K.board(F,.3,4.8,2.45,3,1.45,0x2b4c9c,IN,'everest')
      // The stair: two flights along the front, over the scooters.
      if(near){const red=0x7c2320;for(const [y,h,s] of [[0,3.05,1]]){
        const n=14;for(let i=0;i<n;i++)K.box(F,F.d-.2-i*.24,F.d-.45-i*.24,.65,1.32,y+(i+1)*h/n-.05,y+(i+1)*h/n,red,METAL)
        for(const o of [.65,1.32])for(const g of [0,.9])b.beam(F.at(F.d-.1,o),F.at(F.d-.1-n*.24,o),y+g+.1,y+h+g,.05,red,PLAIN)
        for(let i=0;i<=n;i+=2)K.box(F,F.d-.13-i*.24,F.d-.1-i*.24,1.3,1.34,y+i*h/n,y+i*h/n+.95,red,PLAIN)}}
      K.rail(F.at(0,-.1),F.at(F.d,-.1),f[3],'iron',C.iron,.85)
      K.heaters(F,1,2.2,f[3],3);K.room(F,.4,3.4,7,10,f[3],2.4,C.white,{roof:0xe8e4da});K.tank(F.at(1.9,-8.5),f[3]+2.55,C.green);K.stand(F,3.6,5,f[3],1.2,1,C.black)
      plainSide(K,r,3,f,.05,1,{gap:.3})
    },
    // Split stone, black rails and a grey-tiled gable in the middle of the eaves.
    L4(b,near,r,K){
      const f=[0,3,6,8.9],F=shell(b,near,r,f,[[0xa8826b,BRICK],[0xb5aea0,CEMENT],[0xb5aea0,CEMENT]],{cap:0xb8b1a3})
      bays(K,F,3,[[1.6,'glass'],[1.5,'cloth'],[1.6,'store']],0x3f79a8,31)
      wallOf(K,F,3,f[3],0xfff8e4,STONE,1.6)
      for(const u of [.12,F.d-.12])K.box(F,u-.14,u+.14,0,.16,.05,3,0x2f78b5,PLAIN)
      K.window(F,1.25,3.75,1.9,1.55,{panes:3,frame:0x2c2826,glass:0x31424c});K.window(F,3.4,3.75,1.7,1.55,{panes:2,frame:0x2c2826,glass:0x4a7f9a})
      K.plate(F,-.1,F.d+.1,0,1,6.08,.22,0xb9c0c2);K.rail(F.at(0,.92),F.at(F.d,.92),6.08,'iron',C.iron)
      K.door(F,2.1,6.1,.95,2.1,0x2c2826);K.window(F,3.4,6.9,1.2,1.3,{panes:2,frame:0xf4f1e8});K.creeper(F,.1,1.2,6.2,1,.9);K.creeper(F,3.9,4.6,6.2,1,.7)
      K.awning(F,-.15,F.d+.15,.02,1.5,3.08,.45,0x8a8f90,TILE)
      K.board(F,.2,F.d-.2,2.4,2.8,1.55,0x5d3f28,0xf0e2bd,'steak')
      // Gable over a strip of eaves.
      K.awning(F,-.1,F.d+.1,-.3,1.05,9.25,.35,0x7d868b,TILE)
      const m=2.6,g=[[m-1.7,9],[m+1.7,9],[m,10.15]]
      b.quad([[F.at(g[0][0],.9),g[0][1]],[F.at(g[1][0],.9),g[1][1]],[F.at(m,.9),g[2][1]],[F.at(m,.9),g[2][1]]],0xfff8e4,STONE)
      for(const s of [0,1])b.quad([[F.at(g[s][0]+(s?.2:-.2),1.05),8.95],[F.at(g[s][0]+(s?.2:-.2),-1.6),8.95],[F.at(m,-1.6),10.25],[F.at(m,1.05),10.25]],0x7d868b,TILE,2,1.4)
      if(near)for(const s of [0,1])b.beam(F.at(g[s][0],1.06),F.at(m,1.06),9.02,10.27,.13,C.white,PLAIN)
      K.shelter(F,.05,F.d-.05,2,9.5,f[3],2.7,0x7dbad8,{fall:.5});K.creeper(F,.1,F.d-.1,f[3]+.4,-1.7,.6)
      for(let i=0;i<4;i++)K.plant(F.at(.6+i*1.1,-1.8),f[3],1.2,0xc4476b);K.seats(F,1.3,5,f[3],2)
      K.stand(F,1,12,f[3],1.1,2,C.black)
      plainSide(K,r,1,f,.2,1)
    },
    // The bright blue bands, the white south wall and the roof garden: the house everybody photographs.
    L5(b,near,r,K){
      const blue=0x2189cf,f=[0,3.05,6.05,9],F=shell(b,near,r,f,[[0x9f6f58,BRICK],[0xe9e6dc,RENDER],[0xf0eee6,RENDER]],{parapet:0,top:0xb5b0a4})
      bays(K,F,3.05,[[2.4,'store'],[2.2,'cafe'],[2.2,'cafe'],[2.4,'trek']],0x8b8274,41)
      wallOf(K,F,3.05,f[3],0xfaf5ea,STONE,1.6)
      const S=edge(r[r.length-1],r[0]),N=edge(r[1],r[2])
      for(const y of [3.05,6.05,9])for(const [G,o] of [[F,.95],[S,.12]])K.plate(G,G===F?-.12:0,G.d+.12,0,o,y+.12,y===9?.55:.4,blue,PLAIN)
      for(const u of [.1,F.d-.1])K.box(F,u-.17,u+.17,0,.2,.05,9,blue)
      for(const s of [1,2]){
        const y=f[s]+.12;K.rail(F.at(0,.9),F.at(F.d,.9),y,'pipe',0x5e4030);for(const u of [0,F.d])K.rail(F.at(u,.02),F.at(u,.9),y,'pipe',0x5e4030)
        for(const u of [1.3,7.6])K.window(F,u,y+.75,1.75,1.45,{panes:3,rows:2,bars:0xf4f1e8,trim:C.white})
        K.door(F,3.3,y+.02,.85,2.15,0xe9e6dc);K.window(F,5,y+.75,1.4,1.45,{panes:3,rows:2,bars:0xf4f1e8})
      }
      // South wall: a yellowish foot and small dark windows, a white rain pipe.
      K.face(S,0,S.d,-4,1.2,.02,0xd9c68e,RENDER)
      for(const s of [1,2])for(const [t,w,h] of [[.15,1.1,1],[.36,.5,.55],[.47,.5,.55],[.62,.5,.55],[.85,1.5,1]])K.window(S,S.d*t,f[s]+1.15,w,h,{frame:0x33302c,glass:0x20282d,panes:w>1?3:1})
      if(near)b.drum(...S.at(S.d-.6,.1),.1,.06,9.2,C.white,PLAIN,.06,6)
      // The brown shingle roof over the pavement and the boards.
      K.awning(F,-.2,F.d+.2,.02,1.7,2.95,.65,0x6d5240,TILE)
      K.board(F,.4,4.9,3.2,3.8,1.02,0x215c45,IN,'hoteL');K.board(F,5.2,8.9,3.2,3.75,1.02,0xf1efe6,0x2b3a55,'buddhi')
      K.board(F,2.6,6.4,9.25,9.95,.86,0xf2f0e8,0x9b2f28,'roof',{edge:0x2b3a55})
      K.board(S,S.d-4.2,S.d-.5,9.25,9.95,.1,0xf2f0e8,0x2f6b47,'roof',{edge:0x2b3a55})
      // Roof: brown pipes, plants, two green tanks, a blue room, blue and rust sheets, a chimney, flags.
      const y=f[3]+.12;K.rail(F.at(0,.8),F.at(F.d,.8),y,'pipe',0x5e4030,1);K.rail(S.at(0,0),S.at(S.d,0),y,'pipe',0x5e4030,1);K.rail(N.at(0,0),N.at(N.d,0),y,'pipe',0x5e4030,1)
      for(let i=0;i<8;i++)K.plant(F.at(.5+i*1.15,.35),y,.9+.3*hash(i),i%3?0:0xd6568a);for(let i=0;i<9;i++)K.plant(S.at(S.d-1-i*1.5,-.4),y,.9+.4*hash(i+5),i%4?0:0xe8b23c)
      K.room(F,4.4,7.2,7.6,11.5,y,2.6,0x2b8fd2,{roof:0x2b8fd2})
      K.shelter(F,3.6,8.9,4.2,9.8,y,3.3,0,{fall:.7,stripes:[0x8a5640,0x9d6048,0x8fb7c9]})
      K.shelter(F,-.5,4.1,9,18,y,2.8,0x2f62b4,{fall:.5});K.seats(F,.9,11,y,2);K.seats(F,.9,14,y,2)
      K.stand(F,6.3,3.2,y,.5,2,0x2c8a6d);K.heaters(F,2.3,2.4,y,2)
      if(near){b.drum(...F.at(5.2,-3.9),y,.16,3.6,C.black,PLAIN,.16,8);b.drum(...F.at(5.2,-3.9),y+3.65,.27,.12,C.black,PLAIN,.05,8)}
      const m=F.at(.4,-3),top=y+4.2;if(near)b.drum(...m,y,.04,4.2,C.iron,PLAIN,.04,5)
      for(const [u,v,h] of [[8.6,-.6,1.2],[.2,-9,1.3],[5,-4,3],[-.1,.5,1]])K.line(m,top,F.at(u,v),y+h,.5)
      if(near)for(const u of [.1])for(let i=0;i<9;i++)b.quad([[F.at(u,1),y+.8-i*.7],[F.at(u+.5,1.05),y+.7-i*.7],[F.at(u+.5,1.05),y+1.25-i*.7],[F.at(u,1),y+1.35-i*.7]],[0x2f63b5,0xf4f1e8,0xc8372e,0x3d9152,0xf0bd2e][i%5],PLAIN)
    },
    // Low house with turquoise slabs and white balusters round a dark roof.
    L6(b,near,r,K){
      const f=[0,3,5.9],F=shell(b,near,r,f,[[0xd6cfbf,CEMENT],[0xcfc8b8,PLASTER],[0xcfc8b8,PLASTER]],{parapet:0,top:0x5d5b57})
      bays(K,F,3,[[2.2,'glass'],[2,'stairs'],[2.4,'trek'],[2.4,'cafe']],0xd6ccb8,53)
      wallOf(K,F,3,f[2],0xfaf3e0,STONE,1.6)
      K.plate(F,-.1,F.d+.1,0,1.1,3.1,.3,C.turq,PLAIN);K.rail(F.at(0,1.02),F.at(F.d,1.02),3.1,'bal',0xeaf1ec)
      K.plate(F,-.1,F.d+.1,0,1.1,6,.4,C.turq,PLAIN)
      for(let i=0;i<r.length;i++){const G=i?edge(r[i],r[(i+1)%r.length]):edge(F.at(0,1),F.at(F.d,1));if(i===2||i===3)continue;if(i)K.plate(G,0,G.d,-.1,.12,6,.35,C.turq,PLAIN);K.rail(G.p,G.q,6,'bal',i%2?0xbfe0d8:0xeaf1ec,.9)}
      K.window(F,1.6,3.9,2.1,1.35,{panes:4,rows:2});K.window(F,6.9,3.9,2.3,1.35,{panes:4,rows:2});K.door(F,4.2,3.12,.9,2.1,C.white)
      K.board(F,.3,3.6,2.35,2.95,1.16,0x274a86,IN,'ellite');K.board(F,5.2,8.7,2.35,2.95,1.16,0x1c5a4c,IN,'freedom')
      K.board(F,.15,.95,.9,2.2,.12,0x2c8a6d,IN,'');K.board(F,1.15,1.95,.9,2.2,.12,0x2f62b4,IN,'')
      if(near)peaks(K,F,1.2,1.9,1.2,2.1,.135)
      K.stand(F,5.2,9,6,.35,2,0x2c8a6d);for(const [u,v] of [[4,5],[7.6,3],[2.4,8]])K.plant(F.at(u,-v),6,2)
      const G=plainSide(K,r,r.length-1,f,.1,.95);K.creeper(G,1,3,3.2,.2,1.4)
      K.line(F.at(4.4,-5),9.2,F.at(8.8,.9),6.9,.4);K.line(F.at(4.4,-5),9.2,F.at(.2,.9),6.9,.4);if(near)b.drum(...F.at(4.4,-5),6,.045,3.3,0xa98d62,WOOD,.035,5)
    },
    // Grey split brick under red-brown sheets, four floors with a dark roof over the terrace.
    L7(b,near,r,K){
      const f=[0,3,5.9,8.8,11.4],F=shell(b,near,r,f,[[0xbcbab4,CEMENT],[0xbfbcb6,CEMENT],[0xa39f98,PLASTER]],{parapet:.4,cap:0x8f3f34})
      bays(K,F,3,[[2.4,'store'],[2.4,'glass'],[2.2,'shutter'],[2.6,'cloth']],0x9b9890,61)
      wallOf(K,F,3,f[4],0xe6e6e2,STONE,1.3)
      for(const s of [1,2,3]){
        K.balcony(F,0,F.d,f[s]+.05,1.15,{rail:'iron',c:C.iron,slab:0xc8c2b6})
        for(const u of [1.4,3.9,8.2])K.window(F,u,f[s]+.95,1.35,1.3,{panes:2,frame:0x5a3b2c});K.door(F,6.1,f[s]+.08,.9,2.1,0x5a3b2c)
        K.awning(F,-.15,F.d+.15,.02,1.75,f[s+1]+.04,.5,0x8d4236)
      }
      K.awning(F,-.15,F.d+.15,.02,1.75,3.03,.45,0x8d4236)
      K.board(F,.4,9.3,6,6.95,1.2,0x1c4fa0,IN,'hotelback');K.board(F,.5,4.6,2.45,3,1.8,0x274a86,IN,'sbi');K.board(F,5.2,9.2,2.45,3,1.8,0xa42a24,0xf3d27a,'dorjey')
      K.shelter(F,.2,F.d-.2,2,9,f[4],2.7,0x4a4c4d,{fall:.4});K.stand(F,2,11.5,f[4],1.2,2,C.black);K.heaters(F,5.6,11.5,f[4],3)
      for(let i=0;i<6;i++)K.plant(F.at(.8+i*1.6,-.5),f[4],1)
      plainSide(K,r,1,f,.1,1);plainSide(K,r,3,f,.1,1)
    },
    // The long sheds by the park gate: one brown and white sheet roof over a dozen stalls.
    L8(b,near,r,K){
      const F=edge(r[0],r[1]),h=2.9,cols=[0x74503f,0xe4e4de,0x7d5846,0xdcdcd5]
      for(let i=1;i<r.length;i++){const G=edge(r[i],r[(i+1)%r.length]);b.wall(G.p,G.q,-4,h+.4,0x8d7a66,SHEET,G.d/1.4,3)}
      bays(K,F,h,[[1.9,'store'],[1.8,'cloth'],[1.8,'cafe'],[1.8,'cloth'],[1.8,'bar']],0x7c6048,71)
      // The big sheets fall towards the street; patched in brown and white.
      const n=near?9:5,D=16.5
      for(let i=0;i<n;i++)for(let j=0;j<3;j++){
        const a=-.3+(F.d+.6)*i/n,e=-.3+(F.d+.6)*(i+1)/n,v0=D*j/3,v1=D*(j+1)/3,Y=v=>h+.35+.1*v+.001*j,c=j===0?(i%4===1?0xdedfd8:0x74503f):j===1?(i<n*.7?0xe6e6e0:0x7a5443):(i>n*.3&&i<n*.6?0xe0e0da:0x74503f)
        const k=min(1,(r[5]?1:1));b.quad([[F.at(a,-v0*k),Y(v0)],[F.at(e,-v0*k),Y(v0)],[F.at(e,-v1*k),Y(v1)],[F.at(a,-v1*k),Y(v1)]],c,SHEET,(e-a)/1.3,D/3/1.3)
      }
      K.awning(F,-.4,F.d+.3,-.1,1.6,h+.3,.55,0x6d5244);K.awning(F,1.6,4.3,.4,2.1,h-.12,.4,0x9da09c)
      if(near)for(let u=0;u<=F.d;u+=1.82)b.box(...F.at(u,1.5),.08,.08,0,h-.25,0x5b4231,F.a,WOOD)
      K.stand(F,3.4,6.2,h+.9,.25,2,C.black)
      K.board(F,.3,3.4,2.05,2.5,1.64,0x2a86cf,IN,'aman');K.board(F,5.4,8.7,2.05,2.5,1.64,0x7a2a24,0xf3d27a,'sukra')
      if(K.full){
        for(const [u,c] of [[1.2,0xf0ece2],[4.7,0x24303a],[7.4,0xf0ece2]]){const G=edge(F.at(u,1.9),F.at(u+.75,1.9));for(const s of [1,-1])b.quad([[G.at(0,s*.28),0],[G.at(.75,s*.28),0],[G.at(.75,.02*s),1.15],[G.at(0,.02*s),1.15]],c,PLAIN);for(let i=0;i<5;i++)b.quad([[G.at(.1,.24-i*.04),.2+i*.17],[G.at(.6,.24-i*.04),.2+i*.17],[G.at(.6,.235-i*.04),.26+i*.17],[G.at(.1,.235-i*.04),.26+i*.17]],c===0x24303a?IN:0xb5442f,PLAIN)}
        K.box(F,2.6,3.9,.8,1.4,0,.92,0xf2f4f3,PLAIN);K.face(F,2.65,3.85,.45,.85,1.42,0x4aa0d0)
        for(let i=0;i<5;i++)K.plant(F.at(5.4+i*.5,1.25),0,.8,0xd6568a)
      }
    },
    // Cream brick with a grey diamond pattern on its left half, blue glass and a garden on the roof. The whole
    // north side is one bare grey wall that climbs in steps.
    L10(b,near,r,K){
      const f=[0,3.1,6.3,9.4],F=shell(b,near,r,f,[[0xccd2d6,CEMENT],[0xa9a59b,CEMENT],[0xb9b2a4,PLASTER]],{parapet:0,top:0x9d978b}),N=edge(r[1],r[2])
      bays(K,F,3.1,[[3,'pharmacy'],[2.6,'glass'],[3,'glass'],[3.4,'store']],0x4b6f96,83)
      wallOf(K,F,3.1,f[3],0xeeddb4,RENDER)
      // Diamonds: rows of small slanted bricks.
      K.face(F,.15,F.d*.44,3.35,9.2,.02,0xd8d0ba,RENDER)
      const n=near?(K.full?6:4):3;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const w=F.d*.43/n,h=5.8/n,u=.2+(i+.5)*w,y=3.4+(j+.5)*h;for(const [k,c] of [[.92,0x84888a],[.55,0xded7c4],[.27,0x84888a]])b.quad([[F.at(u-w/2*k,.03+.004*(1-k)*3),y],[F.at(u,.03+.004*(1-k)*3),y-h/2*k],[F.at(u+w/2*k,.03+.004*(1-k)*3),y],[F.at(u,.03+.004*(1-k)*3),y+h/2*k]],c,PLAIN)}
      for(const s of [1,2]){
        for(const [u,w] of [[F.d*.62,2.3],[F.d*.86,2.3]])K.window(F,u,f[s]+.75,w,1.75,{panes:3,rows:2,frame:0xe9e3d0,glass:0x1d3f70})
        K.plate(F,F.d*.45,F.d+.05,0,.35,f[s]+.1,.22,0xe9e3d0)
      }
      K.awning(F,-.1,F.d+.1,.02,1.9,3.2,.55,0x2f66ae)
      K.board(F,.6,6.8,2.3,2.85,1.96,0x1b4b9b,IN,'goma');K.board(F,7.2,12.2,2.3,2.85,1.96,0x1b4b9b,IN,'mary')
      // The bare wall steps up towards the street.
      for(const [a,e,y] of [[0,.3,12.4],[.3,.62,11.2],[.62,1,10.2]]){K.box(N,N.d*a,N.d*e,-.22,0,9.4,y,0xccd2d6,CEMENT)}
      if(near){for(const [t,w] of [[.2,.5],[.45,.8],[.75,.4]])K.face(N,N.d*t,N.d*t+w,2,9.4,.012,0xbac0c3,CEMENT);b.drum(...N.at(N.d*.5,.08),0,.05,9.4,0xc9c7c0,PLAIN,.05,5)}
      const y=f[3];K.rail(F.at(0,0),F.at(F.d,0),y,'iron',C.iron,1.05);K.rail(edge(r[3],r[0]).p,r[0],y,'iron',C.iron,1.05)
      for(let i=0;i<11;i++)K.plant(F.at(.5+i*1.12,-.55),y,1.3+.5*hash(i+9),i%2?0xc83a3a:0xe06a8c);K.creeper(F,.3,F.d*.8,y+.6,.05,.9);K.creeper(edge(r[3],r[0]),4,12,y+.8,-.2,.9)
      K.room(F,6.8,11.6,7,11.5,y,2.7,0xe6d8b4,{roof:0xd9cdb0,over:.4});K.shelter(F,1,6.4,2.4,6.4,y,2.7,0xd8c9a2,{fall:.3});K.seats(F,2,4,y,2)
      if(near)for(let i=0;i<=8;i++){K.box(F,7+i*.5,7.05+i*.5,-6.4,-6.35,y+2.9,y+4.6,0xe9e3d0);if(i<5)K.box(F,7,11.05,-6.4,-6.35,y+2.9+i*.42,y+2.95+i*.42,0xe9e3d0)}
      K.tank(F.at(9.2,-9),y+2.86,C.black)
    },
    // Brown tile canopies, green eaves and red wooden bay windows.
    L11(b,near,r,K){
      const f=[0,3,5.9,8.7],F=shell(b,near,r,f,[[0xc9b795,PLASTER],[0xb9b2a4,CEMENT],[0xc4b592,PLASTER]],{parapet:.4,cap:0x4c8a63})
      bays(K,F,3,[[2.4,'cloth'],[2.2,'trek'],[2.2,'cloth'],[2.2,'store'],[2.4,'glass']],0x8d4a35,97)
      wallOf(K,F,3,f[3],0xecd9ac,RENDER)
      for(const s of [1,2]){
        for(const u of [2,5.8,9.5]){ // a wooden bay with panes on three sides
          const y=f[s]+.65;K.box(F,u-1.05,u+1.05,0,.55,y,y+1.75,0x8e2f27,WOOD);const G=edge(F.at(u-1.05,.55),F.at(u+1.05,.55));K.window(G,1.05,y+.45,1.85,1.1,{panes:4,frame:0xa63a30,glass:0x2d3b42,sill:false});K.awning(F,u-1.25,u+1.25,0,.85,y+2.05,.32,0x8d4632,TILE)}
        K.awning(F,-.15,F.d+.15,.02,1.25,f[s+1]+.05,.42,0x8d4632,TILE);if(near)K.box(F,-.15,F.d+.15,1.2,1.28,f[s+1]-.5,f[s+1]-.36,0x3f8a63)
      }
      K.awning(F,-.1,F.d+.1,.02,1.9,3.05,.5,0x7a4a38);K.board(F,.6,5.4,2.35,2.95,1.95,0x1f5aa6,IN,'frontiers');K.board(F,6.2,11,2.35,2.95,1.95,0x1f5aa6,IN,'marigold')
      K.board(F,10.5,11.3,.5,2.2,.35,0x45c1bd,IN,'')
      K.stand(F,2,8,f[3],1,2,C.black);K.heaters(F,5.5,6,f[3],3);K.room(F,7,10.5,9,13,f[3],2.4,0xdfcb9f,{roof:0x8d4632});for(let i=0;i<7;i++)K.plant(F.at(.7+i*1.6,-.6),f[3],1.1,i%2?0xd6568a:0)
      plainSide(K,r,1,f,.1,1);plainSide(K,r,3,f,.1,1)
    },
    // Low grey concrete, blue and white boards along the whole front.
    L12(b,near,r,K){
      const f=[0,3,5.7],F=shell(b,near,r,f,[[0xa6a59f,CEMENT]],{parapet:.75,cap:0xaeada6})
      bays(K,F,3,[[2.4,'trek'],[2.2,'store'],[2.2,'pharmacy'],[2.2,'cloth']],0xb3b2ab,113)
      wallOf(K,F,3,f[2],0xb1b0a9,CEMENT)
      for(const u of [1.5,4.5,7.5])K.window(F,u,4,1.7,1.25,{panes:3,frame:0xdedfda})
      K.plate(F,-.05,F.d+.05,0,1.3,3.1,.18,0xb9b8b1)
      K.board(F,0,4.4,2.95,3.75,1.36,0x2474bb,IN,'adrenaline');K.board(F,4.5,F.d,2.95,3.75,1.36,0xf0efe9,0x23407e,'bike');K.board(F,1.5,7.5,5.65,6.45,.12,0x2474bb,IN,'tours')
      K.stand(F,6,8,f[2],.8,1,C.black);K.heaters(F,1.5,5,f[2],2);if(near)for(const [u,v] of [[1,2],[8,3],[8,12],[1,12]])for(let i=0;i<4;i++)b.box(...F.at(u+.12*(i%2),-v-.12*(i>>1)),.02,.02,f[2],1,0x7a4a35,F.a,PLAIN) // bars left for one more floor
      plainSide(K,r,1,f,.1,1);plainSide(K,r,3,f,.1,1)
    },
    // Red-brown terrace with pink rails, and a glazed room under a grey and rusty sheet roof.
    L13(b,near,r,K){
      const f=[0,3.1,6.1],F=shell(b,near,r,f,[[0xb0645a,PLASTER],[0xa49c90,CEMENT],[0xb0645a,PLASTER]],{parapet:0,top:0x9a5a48})
      bays(K,F,3.1,[[2.6,'cloth'],[2.6,'glass'],[2.6,'trek'],[2.6,'cloth'],[2.6,'store']],0x9b4a3e,127)
      wallOf(K,F,3.1,f[2],0xb5594b,PLASTER)
      K.balcony(F,0,F.d,3.15,1.2,{rail:'bal',c:0xe6a7a6,slab:0xd98f8a});for(const u of [1.6,4.5,9.2,12])K.window(F,u,4.05,1.5,1.35,{panes:3});K.door(F,6.9,3.2,1,2.1,0x5a2c24)
      K.plate(F,-.1,F.d+.1,0,1.25,6.15,.25,0xd98f8a);const S=edge(r[3],r[0]),N=edge(r[1],r[2]);K.rail(F.at(0,1.15),F.at(F.d,1.15),6.15,'bal',0xe6a7a6);K.rail(S.p,S.q,6.15,'bal',0xe6a7a6);K.rail(N.p,N.q,6.15,'bal',0xe6a7a6)
      K.awning(F,-.1,F.d+.1,.02,1.8,3,.45,0x8a5640);K.board(F,.6,6.3,2.35,2.85,1.86,0x2a6b48,IN,'mandala');K.board(F,7.2,13,2.35,2.85,1.86,0x7c1f22,0xf3d27a,'beijing')
      for(const G of [edge(F.at(1,-2.4),F.at(F.d-1,-2.4)),edge(F.at(F.d-1,-2.4),F.at(F.d-1,-13)),edge(F.at(1,-13),F.at(1,-2.4))]){K.face(G,0,G.d,6.15,7,0,0x8f4a3c,PLASTER);K.face(G,0,G.d,7,8.7,0,0x6f8a96,GLASS);if(near)for(let u=0;u<=G.d+.01;u+=G.d/round(G.d/1.5))K.box(G,u-.04,u+.04,-.03,.05,7,8.7,0xe9e3d8)}
      K.shelter(F,.4,F.d-.4,1.6,14,6.15,3.5,0,{fall:.9,stripes:[0x8fa3ad,0x8fa3ad,0x9a6248,0x8a5640,0xa3b2b8]});K.seats(F,2.5,5,6.15,4)
      plainSide(K,r,1,f,.1,1);plainSide(K,r,3,f,.1,1)
    },

    // ---- Town side.
    // Tall bare grey flank, white balconies turned to the street, a glazed hall under a round roof on top.
    T1(b,near,r,K){
      const f=[0,3.2,6.2,9.2,12.2,15],F=shell(b,near,r,f,[[0xd0d3d4,CEMENT],[0xb0afa8,CEMENT],[0xd0d3d4,CEMENT]],{parapet:.6,cap:C.white})
      bays(K,F,3.2,[[2.2,'store'],[2.4,'glass'],[2,'glass'],[2,'shutter']],0xc9c8c1,139)
      wallOf(K,F,3.2,f[5],0xd9d6cc,RENDER)
      for(const s of [1,2,3,4]){K.balcony(F,-.1,F.d+.1,f[s]+.05,1.35,{rail:'bal',c:0xf2f0ea,slab:0xeceae3});for(const u of [1.6,7])K.window(F,u,f[s]+.75,1.8,1.6,{panes:3,frame:0x6b4a38});K.door(F,4.3,f[s]+.08,1,2.2,0x6b4a38)}
      K.board(F,1,7.7,14.5,15.5,1.4,0x3b3730,0xe3c54a,'hotel');K.board(F,.5,8.2,2.75,3.3,1.42,0x1b4b9b,IN,'dream')
      const y=f[5],G=edge(F.at(.4,-1),F.at(F.d-.4,-1)),n=near?10:5,W=G.d,A=t=>[G.at(W*t),y+2.1+1.5*sin(PI*t)]
      for(let i=0;i<n;i++){const [p,h]=A(i/n),[q,k]=A((i+1)/n),far=s=>frame([s[0],s[1]],F.a)(0,-14);b.quad([[p,h],[q,k],[far(q),k],[far(p),h]],0x4a4d50,SHEET,1,8);b.quad([[p,y+2],[q,y+2],[q,k-.05],[p,h-.05]],0x7f939c,GLASS)}
      K.face(G,0,W,y+.6,y+2,0,0x7f939c,GLASS);for(let i=0;i<=5;i++)K.box(G,W*i/5-.05,W*i/5+.05,0,.08,y,y+2.1,C.white);K.rail(F.at(0,.1),F.at(F.d,.1),y,'pipe',C.white)
      for(let i=0;i<6;i++)K.plant(F.at(.8+i*1.4,-.45),y,1.3)
      for(const i of [1,3])if(near){const S=edge(r[i],r[(i+1)%4]);for(const [t,w] of [[.2,.7],[.5,.5],[.8,.9]])K.face(S,S.d*t,S.d*t+w,3,15,.012,0xc0c4c6,CEMENT)}
    },
    // The low hall with the blue sheet roof and black tanks on a steel frame.
    T2(b,near,r,K){
      const f=[0,3.1,5.6],F=shell(b,near,r,f,[[0xd9cfb8,PLASTER],[0xb8763f,BRICK],[0xd9cfb8,PLASTER]],{parapet:0})
      bays(K,F,3.1,[[3,'cloth'],[2.6,'trek'],[3,'glass'],[2.4,'shutter'],[2.6,'cloth'],[2.6,'store']],0xd9cfb8,151)
      wallOf(K,F,3.1,f[2],0xe0d6c0,PLASTER);for(const u of [2,5.6,9.2,12.8])K.window(F,u,3.75,1.7,1.2,{panes:3})
      K.awning(F,-.1,F.d+.1,.02,1.7,3.15,.5,0x8a5640)
      for(const [i,w] of ['dreamfly','marwadi','happy'].entries())K.board(F,.4+i*5.2,5+i*5.2,2.45,3,1.76,[0x1f5aa6,0xa42a24,0x2a6b48][i],IN,w)
      K.shelter(F,-.5,F.d+.5,-.8,10.8,f[2],1.7,0x2c63b8,{fall:1.4})
      for(const u of [0,1]){const S=edge(r[u?1:3],r[u?2:0]);K.face(S,0,S.d,f[2],f[2]+.9,0,0x5b7488,SHEET)}
      if(near)for(const u of [4,9]){b.beam(F.at(u,.7),F.at(u,-10),f[2]+.38,f[2]+1.77,.05,C.white,PLAIN)}
      K.stand(F,11.4,6.5,f[2]+.9,1.2,2,[0x202326,0x2a2f2d]);if(near)K.box(F,9,10.6,-3.4,-2.2,f[2]+.75,f[2]+.82,0xc9cbc6,METAL)
    },
    // White rounded balconies with brown pipes, five floors.
    T3(b,near,r,K){
      const f=[0,3.2,6.2,9.2,12.1],F=shell(b,near,r,f,[[0xdedad0,RENDER],[0xb9b5ab,CEMENT],[0xdedad0,RENDER]],{parapet:.8,cap:0xe9e6dd})
      bays(K,F,3.2,[[2.4,'glass'],[2.6,'cloth'],[2.6,'cafe'],[2.4,'trek']],0xe2ded4,163)
      wallOf(K,F,3.2,f[4],0xe6e2d8,RENDER)
      const n=near?(K.full?14:8):5,R=(t,k)=>F.at(F.d/2-F.d/2*cos(PI*t),(.5+1.05*sin(PI*t))*k)
      for(const s of [1,2,3]){const y=f[s]
        for(let i=0;i<n;i++){const p=R(i/n,1),q=R((i+1)/n,1),mid=F.at(F.d/2,0);b.wall(p,q,y-.2,y+.55,0xeeebe2,RENDER,.4,.3);b.flat([p,q,mid],y+.02,0xd5d1c6,CEMENT,[0,1,2]);b.flat([p,q,mid],y-.2,0xe6e2d8,RENDER,[0,1,2]);if(near)for(const h of [.75,.95,1.15])b.beam(p,q,y+h,y+h,.05,0x6b3427,PLAIN)}
        for(const u of [1.9,8.3])K.window(F,u,y+.8,1.8,1.5,{panes:3,frame:0x6b4a38});K.door(F,5.2,y+.03,1.6,2.2,0x33434c)}
      K.board(F,1,9.3,2.7,3.25,.62,0x1c4f7c,IN,'tika');K.shelter(F,.6,F.d-.6,.8,6,f[4],2.6,0x54585a,{fall:.3,posts:0x6b3427});K.stand(F,7,6.6,f[4],1.4,1,C.black)
      plainSide(K,r,1,f,.1,1);plainSide(K,r,3,f,.1,1)
    },
    // A low dark-tiled front before the hotel with its broad roof terrace, from which the photographs were taken.
    T4(b,near,r,K,rear){
      const F=shell(b,near,r,[0,3.1],[[0xcfc7b6,PLASTER]],{parapet:0})
      bays(K,F,3.1,[[2.8,'glass'],[2.6,'cloth'],[2.8,'cafe'],[2.8,'trek']],0xcfc7b6,179)
      // Tiles from the wall of the hotel down over the pavement.
      b.quad([[F.at(-.4,1.3),3],[F.at(F.d+.4,1.3),3],[F.at(F.d+.4,-5.6),5],[F.at(-.4,-5.6),5]],0x3a4250,TILE,7,4)
      if(near)K.face(F,-.4,F.d+.4,2.88,3,1.3,0x55413a);K.board(F,.8,5.2,3.1,3.7,1.1,0x1f5aa6,IN,'jun');K.board(F,6,10.8,3.1,3.7,1.1,0x7a2a24,0xf3d27a,'sweet')
      const f=[0,3.2,6.3,9.4,12.4,15.4];shellBack()
      function shellBack(){
        const n=rear.length,h=f[5];rear.forEach((p,i)=>{const G=edge(p,rear[(i+1)%n]);b.wall(G.p,G.q,-3,h,i>3?0xe3ddcf:0xb7b2a7,i>3?RENDER:CEMENT,G.d/3,h/3);if(near)b.box(...G.at(G.d/2,-.09),G.d,.18,h,.62,0xd8d2c4,G.a,RENDER,CEMENT)})
        b.flat(rear,h,0xa39f96,CEMENT,fill(rear),3)
        const at=(i)=>edge(rear[i],rear[(i+1)%n])
        for(const i of [5,6]){const G=at(i);if(G.d<2)continue;for(let s=2;s<5;s++){K.window(G,G.d/2,f[s]+.8,min(2.4,G.d*.6),1.6,{panes:3,frame:0x6b4a38});K.balcony(G,.1,G.d-.1,f[s]+.05,.9,{rail:'iron',c:C.iron,slab:0xe8e2d4})}}
        for(const i of [0,4]){const G=at(i),k=max(1,round(G.d/4));for(let s=1;s<5;s++)for(let j=0;j<k;j++)K.window(G,(j+.5)*G.d/k,f[s]+.9,1.4,1.3,{panes:2})}
      }
    },
    // Low shops under a flat slab; the grey house of four floors stands back behind them.
    T5(b,near,r,K){
      const mid=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],m=[mid(r[0],r[3],.52),mid(r[1],r[2],.52)]
      const F=shell(b,near,[r[0],r[1],m[1],m[0]],[0,3.1],[[0xa3a29b,CEMENT]],{parapet:0,top:0xa9a79f})
      bays(K,F,3.1,[[2.6,'pharmacy'],[2.6,'cloth'],[2.8,'glass'],[2.8,'shutter']],0xb2b2ad,191)
      K.plate(F,-.2,F.d+.2,0,.9,3.16,.18,0xb0aea6);K.awning(F,6,F.d+.1,.9,2,3,.35,0x8a4a38)
      K.board(F,.5,5.6,2.4,2.95,.96,0xf2f2ee,0x1f7a4c,'ramba');K.board(F,6.2,11.3,2.4,2.95,.96,0xa42a24,IN,'sarun')
      K.rail(F.at(0,.8),F.at(F.d,.8),3.16,'iron',C.iron,.8);for(let i=0;i<4;i++)K.plant(F.at(1+i*1.3,.3),3.16,.9)
      const f=[0,3.1,6,8.9,11.7],G=shell(b,near,[m[0],m[1],r[2],r[3]],f,[[0xc6c9c9,CEMENT],[0xa3a29b,CEMENT],[0xc6c9c9,CEMENT]],{parapet:.5,cap:0xb5b5b0})
      wallOf(K,G,0,f[4],0xc9cac6,RENDER)
      for(const s of [1,2,3]){K.balcony(G,0,G.d,f[s]+.05,1,{rail:'iron',c:0xd9d9d4,slab:0xe2e2dc});for(const u of [1.7,4.6,10])K.window(G,u,f[s]+.85,1.5,1.4,{panes:2,frame:0x3f4447});K.door(G,7.4,f[s]+.08,.95,2.1,0x4b3a31)}
      K.rail(G.at(0,-.1),G.at(G.d,-.1),f[4],'iron',C.iron);K.stand(G,1.5,2,f[4],1.1,2,C.black)
      plainSide(K,[m[0],m[1],r[2],r[3]],1,f,0,1);plainSide(K,[m[0],m[1],r[2],r[3]],3,f,0,1)
    },
    // Corner house: cream and brown bands, pierced white parapets, black iron panels and a tall yellow sign.
    T6(b,near,r,K){
      const f=[0,3.2,6.3,9.4,12.4],F=shell(b,near,r,f,[[0xd9c7a2,PLASTER],[0xc9bda6,PLASTER],[0xd9c7a2,PLASTER]],{parapet:.9,cap:0xf0ebdd}),S=edge(r[1],r[2]),N=edge(r[3],r[0])
      bays(K,F,3.2,[[2.6,'glass'],[2.8,'cloth'],[3,'cafe'],[2.8,'trek'],[2.8,'store']],0x7a4a36,211)
      wallOf(K,F,3.2,f[4],0xe5d3ac,RENDER)
      for(const s of [1,2,3]){
        K.balcony(F,-.1,F.d+.1,f[s]+.1,1.25,{rail:'pierced',c:0xf0ebdd,slab:0x7a4a36,t:.35});for(const G of [S,N])K.plate(G,0,G.d,0,.12,f[s]+.1,.4,0x7a4a36,PLAIN)
        for(const u of [1.7,5,9,12.4])K.window(F,u,f[s]+.8,1.6,1.75,{panes:2,rows:2,frame:C.black,bars:C.black,trim:0x7a4a36})
      }
      for(const G of [S,N])for(let s=1;s<4;s++)for(const t of [.25,.72])K.window(G,G.d*t,f[s]+.9,1.4,1.4,{panes:2,frame:C.black,bars:C.black})
      K.board(F,.5,6.6,2.6,3.25,1.32,C.black,0xe9c75a,'smart');K.board(F,7.4,13.6,2.6,3.25,1.32,0x7a2a24,IN,'ayush')
      K.hanging(F,.3,4,9,1.3,1,0xf0c020,0x23262a,['H','O','T','E','L']);K.shelter(F,1,8,1.5,6,f[4],2.7,0x8a5640,{});K.stand(F,9,5,f[4],1.3,3,C.green)
    }
  }
  // A mountain picture on a board: sky, ridge, snow.
  function peaks(K,F,u0,u1,y0,y1,o){
    const w=u1-u0,h=y1-y0,tri=(l,c,k)=>{for(const [a,y] of l)K.b.vert(F.at(u0+a*w,o+k),y0+y*h,c,PLAIN,0,0)}
    K.face(F,u0,u1,y0,y1,o,0x6fa9d6);for(const [a,t,e] of [[0,.55,.45],[.2,.92,.75],[.55,.7,1]]){const m=(a+e)/2;tri([[a,.18],[e,.18],[m,t]],0x7f93a8,.004);tri([[a+(m-a)*.45,.18+(t-.18)*.45],[e-(e-m)*.45,.18+(t-.18)*.45],[m,t]],0xf4f7fa,.007)}
    K.face(F,u0,u1,y0,y0+h*.24,o+.01,0x3f6f46)
  }

  // ---- The fun park behind the sheds: blue tower with a yellow wheel, scooter yard, ferris wheel by the lake.
  function park(b,near,K,{tower,wheel,gate,yards}){
    for(const [i,[p,q,r,s]] of yards.entries()){ // laid in patches, so that the ground follows the slope
      const n=near?4:2,at=(u,v)=>[(p[0]*(1-u)+q[0]*u)*(1-v)+(s[0]*(1-u)+r[0]*u)*v,(p[1]*(1-u)+q[1]*u)*(1-v)+(s[1]*(1-u)+r[1]*u)*v]
      for(let a=0;a<n;a++)for(let c=0;c<n*2;c++)b.flat([at(a/n,c/n/2),at((a+1)/n,c/n/2),at((a+1)/n,(c+1)/n/2),at(a/n,(c+1)/n/2)],.035+i*.004,0xc4b294,CEMENT)
    }
    const blue=0x2a6fb8,yellow=0xe2b01e
    plumb(b,rise(...tower),()=>{
      const P=frame(tower,.35);for(const s of [-1,1])for(const t of [-1,1])b.box(...P(s*2.1,t*1.7),.16,.16,-1,8.2,blue,.35,PLAIN)
      for(const y of [2.6,5.2,7.8]){for(const t of [-1.7,1.7])b.beam(P(-2.1,t),P(2.1,t),y,y,.12,blue,PLAIN);for(const s of [-2.1,2.1])b.beam(P(s,-1.7),P(s,1.7),y,y,.12,blue,PLAIN)}
      for(const [y,k] of [[0,2.6],[2.6,5.2],[5.2,7.8]])for(const t of [-1.7,1.7])b.beam(P(-2.1,t),P(2.1,t),y,k,.07,blue,PLAIN)
      for(const s of [-1,1])b.quad([[P(-3,s*2.5),7.5],[P(3,s*2.5),7.5],[P(3,0),8.9],[P(-3,0),8.9]],0x2c63b8,SHEET,4,2)
      b.flat([P(-2.1,-1.7),P(2.1,-1.7),P(2.1,1.7),P(-2.1,1.7)],5.25,0x8a8f92,METAL)
      const n=near?18:8,at=(i,r)=>[P(5.4+r*cos(i*2*PI/n),1.2),3+r*sin(i*2*PI/n)]
      for(let i=0;i<n;i++)for(const r of [2.5,1.2]){const [p,h]=at(i,r),[q,k]=at(i+1,r);b.beam(p,q,h,k,.1,yellow,PLAIN)}
      for(let i=0;i<n;i+=2){const [p,h]=at(i,.1),[q,k]=at(i,2.5);b.beam(p,q,h,k,.07,yellow,PLAIN)}
    })
    plumb(b,rise(...wheel.at),()=>{
      const P=frame(wheel.at,wheel.a),R=8.2,H=10.2,n=near?(K.full?24:16):12,pt=(i,o,r=R)=>[P(r*cos(i*2*PI/n),o),H+r*sin(i*2*PI/n)]
      for(const o of [-.75,.75])for(let i=0;i<n;i++){
        const [p,h]=pt(i,o),[q,k]=pt(i+1,o);b.beam(p,q,h,k,.14,0x2f86c9,PLAIN)
        if(i%2===0){const [c,y]=pt(i,o,.4);b.beam(c,p,y,h,.09,i%4?0x2f86c9:0xe7e4da,PLAIN)}
        if(near){const [a,g]=pt(i,o,R*.6),[d,j]=pt(i+1,o,R*.6);b.beam(a,d,g,j,.07,0x2f86c9,PLAIN)}
      }
      for(let i=0;i<n;i+=2){const [p,h]=pt(i,0);b.box(...p,1.35,1.05,h-1.75,1,[0xc8372e,0xf0bd2e,0x3d9152,0x2f63b5][(i/2)%4],wheel.a,PLAIN);b.box(...p,1.6,1.3,h-.2,.12,0xe9e6dc,wheel.a,PLAIN);if(near)for(const s of [-.6,.6])b.box(...frame(p,wheel.a)(s,0),.05,.05,h-.8,.7,C.steel,wheel.a,PLAIN)}
      for(const o of [-1.5,1.5])for(const s of [-1,1])b.beam(P(s*4.6,o),P(0,o*.6),0,H,.24,0x2f86c9,PLAIN)
      b.box(...P(0,0),10,4,-2,2.15,0xa9a59b,wheel.a,CEMENT)
    })
    // Blue iron gate with a yellow lattice arch, posters beside it.
    const G=edge(...gate),y=rise(...G.at(G.d/2))
    plumb(b,y,()=>{
      for(const u of [0,G.d])b.box(...G.at(u),.3,.3,-.6,4.2,blue,G.a,PLAIN)
      const n=near?10:5,A=(t,h)=>[G.at(G.d*t),3.1+h+1.2*sin(PI*t)]
      for(let i=0;i<n;i++)for(const h of [0,.65]){const [p,a]=A(i/n,h),[q,c]=A((i+1)/n,h);b.beam(p,q,a,c,.08,yellow,PLAIN)}
      if(near)for(let i=0;i<n;i++)for(const s of [0,1]){const [p,a]=A((i+s)/n,0),[q,c]=A((i+1-s)/n,.65);b.beam(p,q,a,c,.045,yellow,PLAIN)}
      // Both leaves stand open.
      for(const [u,s] of [[0,1],[G.d,-1]]){const E=edge(G.at(u,-.1),G.at(u+s*.35,-1.9));for(let i=0;i<=(near?9:3);i++)b.box(...E.at(E.d*i/(near?9:3)),.05,.05,.1,2.1,blue,E.a,PLAIN);for(const h of [.2,1.2,2.2])b.beam(E.p,E.q,h,h,.06,blue,PLAIN)}
      K.board(G,.3,G.d-.3,2.55,3.05,.2,blue,IN,'park')
      const [x,z]=G.at(-.55,.1);b.box(x,z,.5,.5,0,3.3,0x1f5d8f,G.a,PLAIN);for(let i=0;i<3;i++)K.face(G,-.78,-.32,.4+i*.95,1.25+i*.95,.36,[0xd8743a,0xe9e3d0,0xc8372e][i])
    })
  }

  // One part of the place: a list of houses, told by their names, on the level of their own front steps.
  return function* street(b,near,{list,park:grounds}){
    const lite=(globalThis.galliLevel??2)<1,K=Object.assign(kit(b,near,{letters,words,flags,lite}),{b})
    for(const [name,ring,rear] of list){
      const F=edge(ring[0],ring[1]),H=rise(...F.at(F.d/2,.4))+.14
      plumb(b,H,()=>houses[name](b,near,ring,K,rear))
      // The forecourt, from the front to the pavement.
      const slate=name[0]==='L';for(let u=0,n=near?3:1;u<n;u++)b.flat([F.at(F.d*u/n-.3,-.1),F.at(F.d*(u+1)/n+.3,-.1),F.at(F.d*(u+1)/n+.3,3.6),F.at(F.d*u/n-.3,3.6)],.05,slate?0x9a9892:0xd8bf95,slate?60:49)
      yield
    }
    if(grounds)park(b,near,K,grounds)
  }
}
