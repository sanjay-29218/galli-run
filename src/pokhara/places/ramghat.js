// Ramghat: the shrine and the little park on the western rim, where the footpath crosses the
// gorge towards the cremation ground.
import {frame as craftFrame} from '../../places/ktm-craft.js'
import {statue} from '../../statues.js'
import {bell,festoon,linga} from '../../places/pashupatinath-craft.js'
import {sadhu} from '../../places/devotion.js'
import {rimLine,market} from '../spans.js'
import {shape} from '../seti.js'
import {fence,barrier} from '../fence.js'
import {signs} from '../boards.js'
import {site,rect,slab,ring,gold,tau} from './site.js'
const at=[2313,-1006],T=[2300.8,-1008.5],TREE=[2321.5,-1003.5]
const st=shape().st,list=[...st.keys()].filter(i=>st[i].z>-1026&&st[i].z<-995&&Math.abs(st[i].x-2338)<16),a=Math.min(...list),e=Math.max(...list),side=st[a].r[0]<st[a].l[0]?1:-1
const rail=rimLine(a,e,side,1.1),back=rimLine(a,e,side,4.6)
const F=craftFrame(...T,-Math.PI/2) // looks east, to the gorge
const shops=market('Ramghat stalls',[[2307.3,-1013.6,'flower',3],[2307.9,-1003.2,'puja',7]],(x,z)=>[x+4,z])
const RED=0xb5402c,CREAM=0xefe6d0
function* temple(b,near){
  slab(b,rect(T,9.4,9.4,F.a),-.1,.42,0xbfb5a2,53,54);slab(b,rect(T,7.2,7.2,F.a),.32,.42,0xc9bfab,53,54);
  b.box(...F(0,5.05),3,.9,-.1,.26,0xc9bfab,F.a,53,54);b.box(...F(0,3.95),3,.8,.32,.26,0xc9bfab,F.a,53,54)
  // Sanctum, open to the front, under a stepped tower.
  b.box(...F(0,-1.75),3.6,.3,.74,3,CREAM,F.a,49,49);for(const s of [-1,1]){b.box(...F(s*1.65,-.2),.3,3.1,.74,3,CREAM,F.a,49,49);b.box(...F(s*1.2,1.35),.9,.3,.74,3,CREAM,F.a,49,49)}
  b.box(...F(0,1.35),1.7,.3,2.9,.84,CREAM,F.a,49,49)
  for(const s of [-1,1])for(const v of [-2.6,2.6])b.lathe(...F(s*2.6,v),[[.24,.74],[.24,.95],[.15,1.02],[.14,3.2],[.24,3.35],[.24,3.74]],RED,49,near?12:6,1)
  b.box(...T,6.3,6.3,3.74,.28,CREAM,F.a,49,49);b.box(...T,6.6,6.6,4.02,.14,RED,F.a,49,49)
  for(let k=0;k<5;k++)b.box(...T,4.4-k*.62,4.4-k*.62,4.16+k*.78,.78,k%2?RED:CREAM,F.a,49,49,.86)
  b.lathe(...T,[[.75,8.06],[.95,8.3],[.8,8.6],[.35,8.75],[.4,8.95],[.18,9.1],[.08,9.5],[0,9.9]],gold,56,near?18:8,.7)
  if(!near)return
  yield
  linga(b,F(0,-.3),.74,1.15);statue(b,'nandi',F(0,2.55),.74,F.a+Math.PI,1,0x4b4643,49,1)
  for(const s of [-1,1]){bell(b,F(s*1.2,3.2),2.7,.17);statue(b,'singha',F(s*1.9,5.0),.0,F.a,.9,0xc9bda6,49,1)}
  festoon(b,Object.assign((u,v=0)=>F(u-2.4,2.9+v),{a:F.a}),3.7,4.8,.45,0xf08a1c,.15)
  b.beam(F(-2.4,3.2),F(2.4,3.2),3.55,3.55,.07,0x7c6a4c,56)
  // Flags on a tall pole.
  b.drum(...F(3.9,3.7),0,.05,8.5,0xb59a62,30,.03,8)
  for(let k=0;k<3;k++)b.quad([[F(3.9,3.7),7.3-k*1.1],[F(4.9,3.95),7.6-k*1.1],[F(4.9,3.95),7.65-k*1.1],[F(3.9,3.7),8.1-k*1.1]],[0xe0561c,0xc3222a,0xe9b02e][k],50)
}
function* draw(b,near){
  yield* temple(b,near)
  fence(b,rail,near,{tint:0x3a5f55})
  for(let i=1;i<rail.length;i++)slab(b,[rail[i-1],rail[i],back[i],back[i-1]],-.05,.10,0xbdb4a2,54)
  // A round stone seat about the pipal, as travellers build them.
  b.lathe(...TREE,[[2.7,-.1],[2.7,.42],[2.75,.5],[2.0,.5],[2.0,.85],[2.05,.93],[.5,.93]],0xaaa08e,53,near?28:12,1.6)
  if(!near)return
  yield
  for(let i=0;i<5;i++){const t=i*.42+2.3,p=[TREE[0]+1.5*Math.cos(t),TREE[1]+1.5*Math.sin(t)];if(i%2)linga(b,p,.93,.5);else statue(b,['elephant','','vishnu','','buddha'][i],p,.93,t-Math.PI/2,.62,0x77706a,49,1)}
  sadhu(b,craftFrame(...TREE,0),-1.2,-1.75,.93,2.4,2)
  for(let i=1;i<back.length-1;i+=1){const [x,z]=[(rail[i][0]+back[i][0]*2)/3,(rail[i][1]+back[i][1]*2)/3];b.box(x,z,.46,1.7,.45,.07,0x9a7450,.12,30,30);for(const s of [-.65,.65])b.box(x,z+s,.42,.1,.05,.42,0x8d8578,.12,49,49)}
  signs(b,'ram',[{at:[2317.2,-1013.5],y:1.3,w:2.0,h:1.05,yaw:-Math.PI/2,bg:'#8d2a1e',edge:'#f0d9a0',lines:[['रामघाट',.4,'#ffe9b0'],['RAMGHAT',.24,'#fff']]}])
  for(const s of [-.8,.8])b.box(2317.25,-1013.5+s,.09,.09,0,1.5,0x5b4a3a,0,30,30)
}
const own=site('Ramghat','रामघाट',at,27,[2309.8,-1008.3,'Temple steps'],Object.assign((b,near)=>{for(const _ of draw(b,near));},{steps:draw}),{
  near:80,far:700,
  floor(x,z){
    const u=(x-T[0])*Math.cos(F.a)+(z-T[1])*Math.sin(F.a),v=(z-T[1])*Math.cos(F.a)-(x-T[0])*Math.sin(F.a)
    if(Math.abs(u)<1.5&&v>=4.7&&v<5.5)return .16
    if(Math.abs(u)<1.5&&v>=3.6&&v<4.35)return .58
    if(Math.abs(u)<3.6&&Math.abs(v)<3.6)return .74
    if(Math.abs(u)<4.7&&Math.abs(v)<4.7)return .32
    return null
  },
  solids:[...barrier(rail),...shops.solids,ring(TREE,2.7,14),rect(F(0,-.2),3.6,3.4,F.a),...[-1,1].flatMap(s=>[-2.6,2.6].map(v=>rect(F(s*2.6,v),.4,.4,F.a)))],
  trees:[[...TREE,'pipal',1.25,0],[2296,-1019,'bamboo',1,0],[2303,-997.5,'pipal',.9,0],[2322.5,-1020,'shrub',1.3,0]]
})
export const ramghat={...own,sections:[own,shops.section]}
