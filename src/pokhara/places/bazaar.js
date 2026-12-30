// The street of the old bazaar, Bhimsen Tole to the foot of Bindhyabasini: stone paving,
// resting places, wells, spouts, wayside shrines and sellers. The houses on both sides
// draw themselves (src/pokhara/oldtown.js). Every spot was checked to be open ground.
import {site,frame,ring,rect,length} from './site.js'
import {street} from '../oldtown.js'
import {letters} from '../letters.js'
import {facets} from '../../terrain.js'
import {statue} from '../../statues.js'
import {stall,limb} from '../../places/devotion.js'
import {festoon} from '../../places/pashupatinath-craft.js'
const tau=Math.PI*2,stone=0xc9c5bb,dark=0x9d9c95,lime=0xf5f0e4,brass=0xd9a03f,wood=0x8a644b,brick=0xe2b5a2,red=0xb3352b
// [kind, x, z, size]
const items=[
  ['chautari',1613.2,-2315.4,2.7],['greens',1613.9,-2329.5,1],['chautari',1639.8,-2448.6,2.5],['spout',1651.5,-2461.4,1],
  ['well',1660.2,-2516.6,1],['mat',1641.5,-2528,2],['greens',1654.5,-2568.1,2],['mat',1662.2,-2599.2,1],['shrine',1687.5,-2621.4,1],
  ['spout',1692.8,-2638.7,1],['well',1675.4,-2661.5,1],['chautari',1677.9,-2684.8,2.3],['greens',1703.2,-2746.7,3],
  ['well',1705.3,-2822.8,1],['shrine',1686.8,-2851.4,2],['chautari',1656.2,-2875.9,3],['spout',1652.8,-2889.2,1],
  ['chautari',1649.2,-2944.6,2.7],['shrine',1624.1,-2950.7,3],['greens',1651.5,-2989.1,1],['well',1661.4,-3055.8,1]
].map(([kind,x,z,n])=>{
  // Turned towards the street.
  let best=1e9,to
  for(let i=1;i<street.length;i++){const [a,b]=street[i-1],[c,d]=street[i],l=(c-a)**2+(d-b)**2,k=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/l)),p=[a+(c-a)*k,b+(d-b)*k],e=length(p,[x,z]);if(e<best){best=e;to=p}}
  const a=Math.atan2(-(to[0]-x),to[1]-z)
  return {kind,x,z,n,a,gap:best,F:Object.assign(frame([x,z],a),{a})}
})
// Left and right edges of the paving, joined square to the bends.
const half=4.55,sides=street.map((p,i)=>{
  const q=street[i-1]??p,r=street[i+1]??p,t=[r[0]-q[0],r[1]-q[1]],l=Math.hypot(...t);return [-t[1]/l,t[0]/l]
})
const road=[]
for(let i=1;i<street.length;i++){
  const n=Math.ceil(length(street[i-1],street[i])/7)
  for(let k=i>1?1:0;k<=n;k++){const t=k/n,m=(a,b)=>a.map((v,j)=>v+(b[j]-v)*t),s=m(sides[i-1],sides[i]),l=Math.hypot(...s);road.push([m(street[i-1],street[i]),[s[0]/l,s[1]/l]])}
}
let run=0
const along=road.map(([p],i)=>run+=i?length(p,road[i-1][0]):0)
function strip(b,i,u,v,y,c,id,m){
  const P=(k,d)=>{const [[x,z],[a,e]]=road[k];return [x+a*d,z+e*d,y,d/m,along[k]/m]}
  facets([P(i-1,u),P(i,u),P(i,v),P(i-1,v)],q=>{for(let k=2;k<q.length;k++)for(const [x,z,h,s,t] of [q[0],q[k-1],q[k]])b.vert([x,z],h,c,id,s,t)})
}
const draw={
  // Raised stone rest under a fig, with a lower step to sit on and a slab for the loads.
  chautari(b,{x,z,F},near,n){
    const o=n?near?22:10:0,R=n
    b.drum(x,z,-.4,R+.55,.76,stone,53,R+.55,o);b.drum(x,z,.36,R,.42,dark,53,R*.985,o);b.drum(x,z,.78,R-.35,.05,0x93805f,46,R-.35,o)
    if(!near)return
    b.drum(x,z,.36,R+.5,.03,0xd6d3ca,54,R+.5,22);b.drum(x,z,.76,R+.03,.04,0xd6d3ca,54,R+.03,22)
    const k=F(0,R*.72);b.box(...k,.7,.35,.78,.55,dark,F.a,53);b.blob(...F(0,R*.72+.14),1.05,.16,.22,.07,0xc8391f,50,7,F.a);b.blob(...F(.42,R*.7),.86,.09,.09,.09,0x5a5652,53,6)
    for(let i=0;i<5;i++)b.blob(...F(-.5+i*.24,R*.72+.3),.83,.05,.03,.05,i%2?0xf08a1c:0xf4c22e,50,5)
    // Someone's basket and a brass pot set down.
    const j=F(-R*.7,R*.62);b.lathe(...j,[[.16,.78],[.27,1.2],[.29,1.24],[.24,1.22]],0xc59a58,28,10,.3)
  },
  // Stone-kerbed well: rope drum on two posts, buckets, a washed apron.
  well(b,{x,z,F},near){
    const R=.95,o=near?18:9
    b.drum(x,z,-.4,2.15,.5,stone,54,2.15,near?20:10);b.lathe(x,z,[[R,.1],[R,.86],[R-.22,.86],[R-.22,.3]],dark,53,o,1.4);b.drum(x,z,.3,R-.22,.02,0x2a3f44,44,R-.22,12)
    for(const s of [-1,1])b.box(...F(s*.98,0),.16,.16,.1,2.0,wood,F.a,30);b.beam(F(-1.1,0),F(1.1,0),2.14,2.14,.14,wood,30)
    if(!near)return
    for(const s of [-1,1])b.wall(F(s*1.25,-.75),F(s*1.25,.75),2.1,2.72,0x9a5c44,57,.8,.4,F(0,-.75),F(0,.75))
    b.wall(F(-1.25,-.75),F(-1.25,.75),2.12,2.75,0x9a5c44,57,.8,.4,F(0,-.75),F(0,.75));b.beam(F(-.5,0),F(.5,0),1.62,1.62,.16,0xa07a58,30);b.box(...F(.62,0),.04,.5,1.35,.05,0x4a4744,F.a,56);b.box(...F(.15,0),.018,.018,.55,1.05,0xcab58a,F.a,30)
    for(const [u,v,c] of [[1.45,.8,0x2f7fb8],[-1.4,.9,0xc6433b],[1.7,.3,0xb9bcbc]]){b.drum(...F(u,v),.1,.13,.27,c,c===0xb9bcbc?56:50,.165,9);b.drum(...F(u,v),.33,.15,.01,0x86aab0,44,.15,8)}
    for(const u of [-.5,.55])b.lathe(...F(u,1.5),[[.08,.1],[.18,.2],[.17,.31],[.07,.38],[.11,.45]],brass,56,10,.4)
  },
  // A wall of dressed stone with three animal spouts running into a trough.
  spout(b,{F},near){
    const box=(u,v,w,d,y,h,c,id=53)=>b.box(...F(u,v),w,d,y,h,c,F.a,id,id===53?54:id)
    box(0,.35,4.4,3,-.4,.48,stone);box(0,-.95,4.2,.5,.08,1.7,dark);box(0,-.95,4.5,.66,1.78,.16,stone);box(0,-.95,1.5,.55,1.94,.5,dark);box(0,-.95,1.7,.66,2.44,.12,stone)
    box(0,.05,3.6,.16,.08,.34,dark);for(const s of [-1,1])box(s*1.8,-.32,.16,.9,.08,.34,dark)
    b.flat([F(-1.72,-.7),F(1.72,-.7),F(1.72,-.03),F(-1.72,-.03)],.3,0xffffff,44)
    for(const u of near?[-1.2,0,1.2]:[]){
      statue(b,'makara',F(u,-.62),1.02,F.a,.34,0xb0aca0,53,2);b.beam(F(u,-.6),F(u,-.36),1.1,1.06,.09,0x8f8b82,53)
      for(let i=0;i<5;i++){const t=i/5,s=(i+1)/5;b.beam(F(u,-.34+.14*t),F(u,-.34+.14*s),1.0-.7*t*t,1.0-.7*s*s,.045,0xcfe6ea,50)}
    }
    if(!near)return
    b.wall(F(-.35,-.66),F(.35,-.66),1.9,2.36,0x6a625a,53);b.blob(...F(0,-.63),2.1,.13,.19,.05,0xb8442f,50,7,F.a);for(let i=0;i<6;i++)b.blob(...F(-.5+i*.2,-.62),1.96,.05,.035,.04,i%2?0xf08a1c:0xf4c22e,50,5)
    for(const [u,v] of [[1.2,.55],[-.4,.7]])b.lathe(...F(u,v),[[.08,.08],[.18,.19],[.17,.3],[.07,.37],[.11,.44]],u>0?0xb06a3c:brass,56,10,.4)
    b.drum(...F(-1.5,.8),.08,.2,.16,0x3d9166,50,.27,10);b.blob(...F(-1.5,.8),.24,.21,.07,.21,0xd9c9d6,50,8)
  },
  // Wayside shrine: brick cell, tiled cap, gilt finial, a bell, vermilion.
  shrine(b,{F,n},near){
    const box=(u,v,w,d,y,h,c,id=59,k=1)=>b.box(...F(u,v),w,d,y,h,c,F.a,id,id===59||id===53?54:id,k)
    box(0,0,3,3,-.4,.62,stone,53);box(0,0,2.4,2.4,.22,.26,dark,53);box(0,1.65,1.3,.36,-.3,.42,stone,53)
    const lm=n===2;box(0,0,1.7,1.7,.48,1.55,lm?lime:brick,lm?51:37)
    if(lm){box(0,0,1.95,1.95,2.03,.14,lime,51);b.lathe(...F(0,0),[[.82,2.17],[.8,2.4],[.6,2.85],[.36,3.15],[.24,3.45],[.16,3.7]],lime,51,near?14:7,1.5)}
    else{box(0,0,2.9,2.9,1.98,.85,0xe0b1a2,58,.26);box(0,0,2.94,2.94,1.9,.09,0xd09040,28);box(0,0,.9,.9,2.8,.4,brick,37);box(0,0,1.6,1.6,3.16,.6,0xe0b1a2,58,.2)}
    const t=F(0,0),y=3.7;b.lathe(...t,[[.17,y],[.2,y+.1],[.09,y+.2],[.15,y+.34],[.05,y+.46],[0,y+.85]],brass,56,near?9:5,.5)
    b.wall(F(-.42,.87),F(.42,.87),.52,1.6,0x34221d,31,1,1)
    if(!near)return
    for(const s of [-1,1]){box(s*.5,.88,.16,.16,.48,1.2,wood,27);statue(b,s<0?'singha':'singhini',F(s*.95,1.15),.22,F.a,.42,0xb5b0a4,53,2)}
    box(0,.92,1.5,.22,1.66,.17,wood,28);statue(b,'mask',F(0,.95),1.9,F.a,.3,brass,56,2)
    b.blob(...F(0,.8),.84,.23,.27,.1,0xd2431f,50,8,F.a);b.blob(...F(0,.84),1.1,.15,.15,.08,0xc8391f,50,8,F.a);for(let i=0;i<6;i++)b.blob(...F(-.4+i*.16,1.02),.52,.05,.03,.05,i%2?0xf08a1c:0xf4c22e,50,5)
    b.lathe(...F(.72,1.2),[[.1,1.3],[.11,1.33],[.07,1.42],[.05,1.52],[.01,1.56]],brass,56,8,.4);b.beam(F(.72,.9),F(.72,1.25),1.62,1.62,.04,0x3a3836,56);b.box(...F(.72,1.2),.012,.012,1.5,.1,0x3a3836,F.a,56)
    festoon(b,t=>F(-.7+1.4*t,1.08),1.72,1,.22,0xf08a1c,.08)
  },
  // Women selling greens and fruit from baskets under a sheet, or cloth and brass.
  greens(b,{F,n},near){
    if(!near)return
    stall(b,F,-1.5,0,.02,['flower','cloth','brass'][n%3],n,'sheet',2.1)
    for(let i=0;i<7;i++){
      const u=.4+(i%4)*.52,v=.75-(i>3)*.55,p=F(u,v),c=[0x5f7d2a,0xc8281e,0xe07a22,0xe9e4cf,0x5a2a57,0x89a53c,0xe0b04a][i]
      b.lathe(...p,[[.17,.02],[.24,.17],[.25,.18],[.2,.16]],0xc59a58,28,9,.3);b.blob(...p,.17,.2,.1,.2,c,50,8);for(let k=0;k<5;k++)b.blob(p[0]+.11*Math.cos(k*2.4),p[1]+.11*Math.sin(k*2.4),.24+.02*(k%2),.045,.04,.045,(c&0xfefefe)+0x060606,50,5)
    }
    b.box(...F(1.2,.2),.4,.4,.02,.2,0x9a7a5c,F.a,30)
    // Hanging scale on a tripod.
    limb(b,F(2.3,.2),1.35,F(2.3,.45),.02,.02,.02,wood,30,4);limb(b,F(2.3,.2),1.35,F(2.05,0),.02,.02,.02,wood,30,4);limb(b,F(2.3,.2),1.35,F(2.55,0),.02,.02,.02,wood,30,4)
  },
  // Rice, maize and chillies drying on straw mats, with the round winnowing tray.
  mat(b,{F,n},near){
    if(!near)return
    for(let i=0;i<2+n%2;i++){
      const g=(u,v)=>F(u+(i-.7)*2.1,v),c=[0xe0b552,0xb8261c,0xd9c790][(i+n)%3]
      b.flat([g(-.95,-.7),g(.95,-.72),g(.93,.7),g(-.96,.68)],.05,0xc9ab6b,28,undefined,.6);b.blob(...g(0,0),.05,.78,.05,.54,c,54,14,F.a,1)
      for(let j=0;j<5;j++)b.beam(g(-.55,-.3+.15*j),g(.58,-.28+.15*j),.1,.1,.012,0x9b7a3c,50)
    }
    const p=F(2.6,.5);b.drum(...p,.03,.27,.05,0xc59a58,28,.33,12);b.box(...F(-2.4,.2),.5,.34,.02,.3,wood,F.a,30)
  }
}
// The board where the street begins.
function board(b){
  const F=Object.assign(frame([1604.2,-2369.6],1.34),{a:1.34})
  for(const s of [-1,1])b.box(...F(s*1.05,0),.13,.13,-.3,2.9,wood,F.a,27)
  b.box(...F(0,0),2.5,.1,1.75,.62,0x5a2c22,F.a,50);b.box(...F(0,0),2.9,.7,2.6,.34,0xe0b1a2,F.a,58,58,.4)
  for(const d of [-1,1])letters(b,'bazaar',(x,y)=>[F(d*x,d*.07),1.95+y],.34,0xf3dfae)
}
const parts=[]
for(let k=0;k<8;k++){
  const lo=k*run/8,hi=(k+1)*run/8,own=road.map((r,i)=>i).filter(i=>i&&along[i]>lo&&along[i]<=hi+.01)
  const mid=road[own[own.length>>1]][0],mine=[]
  parts.push({lo,hi,own,mid,mine})
}
for(const it of items)parts.reduce((a,p)=>length(p.mid,[it.x,it.z])<length(a.mid,[it.x,it.z])?p:a).mine.push(it)
const sections=parts.map((s,k)=>({
  name:'Old Bazaar',part:'street'+k,at:s.mid,radius:Math.max(...s.own.flatMap(i=>[i-1,i]).map(i=>length(road[i][0],s.mid)+8.4),...s.mine.map(i=>length([i.x,i.z],s.mid)+4.5)),far:380,
  draw(b,near){
    for(const i of s.own){
      // Older, rougher paving fills the ground up to the house fronts.
      for(const d of [-1,1])strip(b,i,d*(half-.2),d*8.4,.082,0xb3aca0,54,1.3)
      strip(b,i,-half,half,.098,0xd9d5cb,54,2.4)
      if(!near)continue
      // Brick gutters and a kerb of long stones on both sides.
      for(const d of [-1,1]){strip(b,i,d*(half-.5),d*(half-.16),.112,0xc79a88,36,1);strip(b,i,d*(half-.16),d*half,.135,0xe4e1d8,54,1.2)}
    }
    // Slabs from the street to each resting place, well and spout.
    for(const {F,gap,kind,n} of s.mine)if(kind!=='mat'&&gap>half){const w=kind==='chautari'?n+1:2.4;b.flat([F(-w,-w*.6),F(w,-w*.6),F(w,gap-half+.3),F(-w,gap-half+.3)],.066,0xb3aca0,54,undefined,1.3)}
    for(const i of s.mine)draw[i.kind](b,i,near,i.n)
    if(k===0)board(b)
    // Strings of small paper flags from the last festival.
    if(near)for(const i of s.own.filter((_,j)=>j%5===2)){
      const [[x,z],[a,e]]=road[i],P=t=>[[x+a*8*t,z+e*8*t],4.9+1.1*t*t]
      for(let j=0;j<14;j++){const [p,y]=P(j/7-1),[q,h]=P((j+1)/7-1),m=[(p[0]+q[0])/2,(p[1]+q[1])/2];b.beam(p,q,y,h,.012,0xe8e2d4,50);b.quad([[p,y-.02],[q,h-.02],[m,(y+h)/2-.36],[m,(y+h)/2-.36]],[0xc22f3a,0xf1b73a,0x2f7f5a,0xf3efe2,0x2f5f94][j%5],50)}
    }
  }
}))
const solids=items.flatMap(({kind,x,z,a,n,F})=>kind==='chautari'?[ring([x,z],n+.55,10)]:kind==='well'?[ring([x,z],1.15,8)]:kind==='shrine'?[rect([x,z],2.6,2.6,a)]:kind==='spout'?[rect(F(0,-.55),4.5,1.4,a)]:kind==='greens'?[rect(F(-1.5,0),2.2,.95,a),rect(F(1.2,.5),2.1,1,a)]:[])
const c=street[7]
export const bazaar=site('Old Bazaar · Bhimsen Tole','पुरानो बजार',[1655,-2700],420,[1604.6,-2333,'Bhimsen Tole'],(b,near)=>sections.forEach(s=>s.draw(b,near)),{
  stops:[[1604.6,-2333,'Bhimsen Tole'],[1665,-2574,'Bhairab Tole'],[1637,-2940,'Upper bazaar']],
  sections,solids,
  noStreetProps:(x,z,r)=>items.some(i=>Math.abs(i.x-x)<4&&Math.hypot(i.x-x,i.z-z)<3.4+r),
  trees:items.filter(i=>i.kind==='chautari').map((i,k)=>[i.x,i.z,'pipal',[1,.85,.8,1.1,.95][k],.8]).concat([[1624.6,-3001.5,'camphor',1,0],[1705.3+2.8,-2822.8-3,'bamboo',.9,0],[1662.9,-2833.6,'jacaranda',.9,0],[1595.1,-2327,'bottlebrush',1,0],[1654.9,-2910.8,'camphor',.9,0]]),
  visitors:items.flatMap(({kind,F,n})=>{
    const put=(u,v,turn,type)=>{const [x,z]=F(u,v);return {x,z,yaw:F.a+Math.PI+turn,type}}
    return kind==='chautari'?[put(-1.2,n+1.1,.4,'talk'),put(-.2,n+1.5,-2.2,'talk')]:kind==='well'?[put(0,1.75,Math.PI,'listen')]:kind==='spout'?[put(1.2,1.2,Math.PI,'listen'),put(-.6,1.5,Math.PI,'talk')]:kind==='shrine'?[put(0,2.3,Math.PI,'offer')]:kind==='greens'?[put(-1.5,-.85,0,'call'),put(1.4,1.5,Math.PI,'talk')]:[]
  })
})
