// Everything the hills need from the map, worked out once (src/pokhara/hills/, data/pokhara/hills.js):
//   sh scripts/pokhara/run scripts/pokhara/hills-bake.mjs
// Villages: which mapped houses are drawn in stone, and where tap, chautari, sheds, stacks, terraces and
// stairs have room. Trail: mapped ways from Sarangkot to the lake. River: the Seti below the gorge from
// the mapped water. Viewpoints: which summits of the measured relief stand free, and where.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {readPack,decode} from '../../src/range/codec.js'
import {network} from '../../src/navigation.js'
import './register.mjs'
// The map as it is without the villages, or a second bake would find its own houses already hidden.
globalThis.galliHasTerrain=true
const {initTerrain,rise}=await import('../../src/terrain.js')
initTerrain(readFileSync('data/pokhara/terrain.bin'))
const {valley}=await import('../load.mjs'),{cityIndex}=await import('../../src/spatial.js'),{places:all}=await import('../../src/pokhara/places.js')
const places=all.filter(p=>!p.hill),data=valley(),index=cityIndex(data,places)
const {abs,min,max,hypot,atan2,cos,sin,round,floor,PI}=Math
const dm=v=>round(v*10)/10,cm=v=>round(v*100)/100
let state=1
const random=()=>{state=Math.imul(state^state>>>15,0x2c1b3c6d);state=Math.imul(state^state>>>12,0x297a2d39);state^=state>>>15;return (state>>>0)/4294967296}
const seed=n=>{state=n|1;for(let i=0;i<4;i++){state+=0x6d2b79f5;random()}}

// ---------------------------------------------------------------- villages
const VILLAGES=[
  ['thapa','Thapa Gaun','थापा गाउँ',-2622,-3647],['tori','Toripani','तोरीपानी',-3336,-5163],['kaule','Kaule','कौले',-4093,-4730],
  ['armala','Armalakot','अर्मलाकोट',4237,-7425],['thuli','Thulibidi','ठूलीबिडी',-4846,1618],['dhunge','Dhunge Pani','ढुंगे पानी',-2742,896],
  ['majhe','Majhe Pokhari','माझे पोखरी',-939,-3812],['deuli','Deuli Pipal','देउली पिपल',-1758,5513]
]
const slopeAt=(x,z,d=6)=>{const u=(rise(x+d,z)-rise(x-d,z))/(2*d),v=(rise(x,z+d)-rise(x,z-d))/(2*d);return [u,v,hypot(u,v)]}
// Smallest box round a footprint: middle, width along `a`, depth.
function boxOf(ring){
  const p=[];for(let i=0;i<ring.length;i+=2)p.push([ring[i]*.1,ring[i+1]*.1])
  let area=0;for(let i=0,j=p.length-1;i<p.length;j=i++)area+=(p[j][0]*p[i][1]-p[i][0]*p[j][1])/2
  let best=null
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=atan2(p[i][1]-p[j][1],p[i][0]-p[j][0]),c=cos(a),s=sin(a)
    let l=1e9,r=-1e9,t=1e9,b=-1e9
    for(const [x,z] of p){const u=x*c+z*s,v=z*c-x*s;l=min(l,u);r=max(r,u);t=min(t,v);b=max(b,v)}
    const A=(r-l)*(b-t)
    if(!best||A<best.A){const u=(l+r)/2,v=(t+b)/2;best={A,x:u*c-v*s,z:u*s+v*c,w:r-l,d:b-t,a}}
  }
  return {...best,fill:abs(area)/best.A}
}
const R=92
function village([key,name,ne,X,Z]){
  seed(round(X*7+Z*13))
  const seeds=new Map(),mine=[],T=v=>floor(v/64)
  for(let i=T(X-R)-1;i<=T(X+R)+1;i++)for(let j=T(Z-R)-1;j<=T(Z+R)+1;j++)for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++){
    seeds.set(data.seed[n],(seeds.get(data.seed[n])??0)+1);mine.push(n)}
  const houses=[]
  for(const n of new Set(mine)){
    const b=boxOf(data.building(n)[0])
    if(hypot(b.x-X,b.z-Z)>R-12||b.fill<.955||b.w*b.d<17||b.w*b.d>150||min(b.w,b.d)<3||max(b.w,b.d)>18||seeds.get(data.seed[n])>1||data.hidden(n))continue
    if(b.d>b.w){b.a+=PI/2;[b.w,b.d]=[b.d,b.w]}
    // +v is the front: the long side that looks down the hill.
    const [u,v]=slopeAt(b.x,b.z)
    if(-sin(b.a)*u+cos(b.a)*v>0)b.a+=PI
    const p=(s,t)=>[b.x+s*cos(b.a)-t*sin(b.a),b.z+s*sin(b.a)+t*cos(b.a)]
    const road=[-.5,0,.5].some(s=>index.onRoad(...p(s*b.w,b.d/2+1.6),.2,true)||index.inside(...p(s*b.w,b.d/2+1.2),.3))
    houses.push({...b,n,seed:data.seed[n],p,porch:!road})
  }
  houses.sort((a,b)=>hypot(a.x-X,a.z-Z)-hypot(b.x-X,b.z-Z))
  houses.length=min(houses.length,26)
  // The longest one is the school, a few nearly square ones are oval.
  const school=houses.filter(h=>h.w>=9.5&&h.w/h.d>1.5).sort((a,b)=>b.w-a.w)[0]
  let ovals=0
  for(const h of houses){
    h.kind=h===school?2:h.w/h.d<1.75&&h.w<10&&ovals<4&&(h.seed%3===0||ovals<1&&h.seed%2)?(ovals++,1):0
  }
  const taken=[]
  // Open ground of radius r: no wall, water, street, garden, or anything set down before.
  const free=(x,z,r,road=.5)=>{
    if(hypot(x-X,z-Z)+r>R-1||index.inside(x,z,r+.35)||index.wet(x,z)||index.onRoad(x,z,r+road,true))return false
    const near=index.nearest(x,z);if(near&&near.d<near.lane.w/2+r+road)return false
    if(places.some(p=>hypot(x-p.at[0],z-p.at[1])<p.radius+r))return false
    if(houses.some(h=>h.porch&&(()=>{const c=cos(h.a),s=sin(h.a),u=(x-h.x)*c+(z-h.z)*s,v=(z-h.z)*c-(x-h.x)*s;return abs(u)<h.w/2+r&&v>0&&v<h.d/2+1.9+r})()))return false
    return taken.every(t=>hypot(x-t[0],z-t[1])>t[2]+r+.6)
  }
  function find(r,steep,far,wish=()=>0,tries=900){
    let best=null
    for(let i=0;i<tries;i++){
      const a=random()*2*PI,d=far*Math.sqrt(random()),x=dm(X+cos(a)*d),z=dm(Z+sin(a)*d),g=slopeAt(x,z,max(2,r))
      if(g[2]>steep[1]||g[2]<steep[0]||!free(x,z,r))continue
      const score=wish(x,z)+d*.01
      if(!best||score<best[0])best=[score,x,z,cm(atan2(g[0],-g[1]))]
    }
    if(!best)return null
    taken.push([best[1],best[2],r]);return best.slice(1)
  }
  const wayOff=(x,z)=>{const v=index.nearest(x,z);return v?v.d-v.lane.w/2:40}
  const bar=find(3.1,[0,.34],70,(x,z)=>wayOff(x,z)*.1)??find(2.5,[0,.45],80)
  const tap=find(1.9,[0,.3],60,(x,z)=>wayOff(x,z)*.1)??find(1.9,[0,.5],80)
  const dhara=find(3,[.08,.5],85,(x,z)=>-slopeAt(x,z)[2])??find(3,[0,.6],85)
  const beside=(x,z)=>min(...houses.map(h=>abs(hypot(x-h.x,z-h.z)-8)))*.06
  const some=(k,f)=>Array.from({length:k},f).filter(Boolean)
  const sheds=some(3,()=>find(3,[0,.4],80,beside)),stacks=some(6,()=>find(1.6,[0,.45],80,beside)),racks=some(3,()=>find(1.2,[0,.45],80,beside))
  // Terraces along the contour: ten by three metres, millet and mustard.
  const fields=[]
  for(let i=0;i<700&&fields.length<9;i++){
    const a=random()*2*PI,d=R*Math.sqrt(random()),x=dm(X+cos(a)*d),z=dm(Z+sin(a)*d),g=slopeAt(x,z,5)
    if(g[2]<.08||g[2]>.55)continue
    const t=atan2(g[0],-g[1]),w=10,q=s=>[x+cos(t)*s,z+sin(t)*s]
    if([-4.5,-1.5,1.5,4.5].every(s=>free(...q(s),1.8,.3))){fields.push([x,z,cm(t),fields.length%3===1?1:0]);for(const s of [-4.5,-1.5,1.5,4.5])taken.push([...q(s),1.8])}
  }
  // Stone stairs straight up the hill.
  const stairs=[]
  for(let i=0;i<900&&stairs.length<2;i++){
    const a=random()*2*PI,d=75*Math.sqrt(random()),x=dm(X+cos(a)*d),z=dm(Z+sin(a)*d),g=slopeAt(x,z,5)
    if(g[2]<.16||g[2]>.62)continue
    const u=g[0]/g[2],v=g[1]/g[2],L=11,q=s=>[x+u*s,z+v*s]
    if(![0,2,4,6,8,10,11].every(s=>free(...q(s),1.1,.2)))continue
    stairs.push([x,z,dm(x+u*L),dm(z+v*L)]);for(let s=0;s<=L;s+=2)taken.push([...q(s),1.1])
  }
  const flags=some(2,()=>find(.7,[0,.6],60,(x,z)=>-.05*rise(x,z)))
  const near=(t,r)=>t.flatMap(([x,z,a],i)=>[[dm(x+cos(a)*r),dm(z+sin(a)*r)]])
  // Where one arrives: beside the chautari, open and dry.
  const lane=index.closest(X,Z),L=lane.lane,stop=[dm(L.a[0]+L.dx*lane.t),dm(L.a[1]+L.dz*lane.t)]
  let arrive=null
  // ... and where its first step is a step (the same height as `ring` in hills/index.js).
  const edge=bar&&[...Array(8)].map((_,i)=>rise(bar[0]+2.9*cos(i*PI/4),bar[1]+2.9*sin(i*PI/4))),foot=bar&&max(min(...edge),max(...edge)-.32)+.36
  if(bar)for(const a of [...Array(24)].map((_,i)=>i*PI/12).sort((a,b)=>rise(bar[0]+3*cos(b),bar[1]+3*sin(b))-rise(bar[0]+3*cos(a),bar[1]+3*sin(a)))){if(arrive)break;if(foot-rise(bar[0]+3.02*cos(a),bar[1]+3.02*sin(a))>.36)continue;const x=bar[0]+cos(a)*4.6,z=bar[1]+sin(a)*4.6;if(index.push(x,z,.5)&&!index.inside(x,z,.5)&&!index.wet(x,z)&&slopeAt(x,z)[2]<.6&&taken.every(t=>t[0]===bar[0]&&t[1]===bar[1]||hypot(x-t[0],z-t[1])>t[2]+.6))arrive=[dm(x),dm(z)]}
  arrive??=stop
  // Dogs, hens and buffaloes on ground of their own.
  const herd=[]
  for(const [k,n,r] of [['dog',2,.8],['hen',5,.4],['goat',2,.8]])for(let i=0;i<n;i++){const p=find(r,[0,.4],k==='hen'?60:70,beside,200);if(p)herd.push([k,p[0],p[1],cm(random()*6.28)])}
  const v={key,name,ne,at:[X,Z],r:R,stop:arrive,house:houses.map(h=>[dm(h.x),dm(h.z),cm(h.w),cm(h.d),cm(h.a),h.kind|(h.porch?4:0),h.seed]),bar,tap,dhara,sheds,stacks,racks,fields,stairs,flags,herd}
  console.log(name,'houses',houses.length,'ovals',ovals,'school',school?dm(school.w):'-','bar',!!bar,'tap',!!tap,'dhara',!!dhara,'sheds',sheds.length,'stacks',stacks.length,'racks',racks.length,'fields',fields.length,'stairs',stairs.length,'herd',herd.length,'rise',round(rise(X,Z)))
  return v
}
const villages=VILLAGES.map(village)

// ---------------------------------------------------------------- trail
const graph=network(data.nodes,data.roads)
const node=(x,z,ok=()=>true)=>{let b=-1,d=1e9;graph.nodes.forEach((p,i)=>{const q=hypot(p[0]-x,p[1]-z);if(q<d&&graph.edges[i].size&&ok(i)){d=q;b=i}});return b}
function route(from,to){
  const cost=new Map([[from,0]]),prev=new Map(),open=[[0,from]]
  while(open.length){
    let k=0;for(let i=1;i<open.length;i++)if(open[i][0]<open[k][0])k=i
    const [d,n]=open.splice(k,1)[0]
    if(n===to)break
    if(d>cost.get(n))continue
    for(const [m,e] of graph.edges[n]){
      const climb=rise(...graph.nodes[m])-rise(...graph.nodes[n]),c=d+e.metres*[1,1.25,2.6,5][e.kind]+max(0,climb)*14
      if(c<(cost.get(m)??1e9)){cost.set(m,c);prev.set(m,n);open.push([c,m])}
    }
  }
  if(!prev.has(to))return null
  const out=[to];while(out[0]!==from)out.unshift(prev.get(out[0]))
  return out
}
const top=node(-1950,-3985),foot=node(-1130,-1320),way=route(top,foot)
if(!way)throw Error('No way down')
const path=way.map(n=>graph.nodes[n])
let along=[0];for(let i=1;i<path.length;i++)along.push(along[i-1]+hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]))
const total=along.at(-1),kinds=[0,0,0,0]
for(let i=1;i<way.length;i++)kinds[graph.edges[way[i-1]].get(way[i]).kind]+=along[i]-along[i-1]
const pointAt=s=>{let i=1;while(i<path.length-1&&along[i]<s)i++;const t=(s-along[i-1])/(along[i]-along[i-1]);return [0,1].map(k=>path[i-1][k]+(path[i][k]-path[i-1][k])*t)}
const gates=Math.round(total/330)
// A gate stands across the way: both bamboos beside it, on ground of their own.
const gate=s=>{
  for(const d of [0,4,-4,8,-8,13,-13,20,-20,28,-28,38,-38]){
    const t=max(3,min(total-3,s+d)),p=pointAt(t),q=pointAt(min(total,t+2)),r=pointAt(max(0,t-2)),a=atan2(q[1]-r[1],q[0]-r[0]),v=index.nearest(...p)
    for(const h of [(v?.lane.w??2)/2+.45,(v?.lane.w??2)/2+.25,(v?.lane.w??2)/2+.8]){
      const poles=[-h,h].map(o=>[p[0]-sin(a)*o,p[1]+cos(a)*o])
      if(poles.every(([x,z])=>!index.inside(x,z,.12)&&!index.onRoad(x,z,.1,true)&&index.raised(x,z)===null&&!villages.some(w=>w.stop&&hypot(x-w.stop[0],z-w.stop[1])<1.2)))return [dm(p[0]),dm(p[1]),cm(a),cm(h)]
    }
  }
  throw Error('No room for a gate at '+s)
}
const checks=Array.from({length:gates},(_,i)=>gate(i===gates-1?total-4:total*(i+1)/gates))
let climb=0;for(let s=10;s<total;s+=10)climb+=max(0,rise(...pointAt(s))-rise(...pointAt(s-10)))
console.log('trail',round(total),'m, kinds',kinds.map(round),'from',round(rise(...path[0])),'to',round(rise(...path.at(-1))),'climbs',round(climb),'checks',checks.length)
const trail={line:path.flatMap(p=>[round(p[0]*10),round(p[1]*10)]),checks,gate:gate(6),length:round(total)}

// ---------------------------------------------------------------- river
// The bank beside a point of the river: dry, open, level enough to stand on, and with a way on foot to a lane.
function lanes(from){
  const S=.5,seen=new Set(['0,0']);let todo=[[0,0]],n=0
  while(todo.length&&n++<60000){
    const next=[]
    for(const [i,j] of todo){
      const x=from[0]+i*S,z=from[1]+j*S,v=index.nearest(x,z)
      if(v&&v.d<v.lane.w/2)return true
      for(const [u,w] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const a=i+u,b=j+w,k=a+','+b,X=from[0]+a*S,Z=from[1]+b*S
        if(abs(a*S)>115||abs(b*S)>115||seen.has(k))continue
        seen.add(k);if(!index.inside(X,Z,.35)&&!index.wet(X,Z)&&abs(rise(X,Z)-rise(x,z))<.45)next.push([a,b])
      }
    }
    todo=next
  }
  return false
}
const known=new Map()
function shore(p){
  const key=p.map(round).join();if(known.has(key))return known.get(key)
  let tried=0,found=null
  for(let r=3;r<26&&!found&&tried<4;r+=2)for(let i=0;i<12&&!found&&tried<4;i++){const a=i*PI/6,x=dm(p[0]+cos(a)*r),z=dm(p[1]+sin(a)*r)
    if([[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]].some(([u,v])=>index.wet(x+u,z+v))||index.inside(x,z,1.2)||slopeAt(x,z)[2]>.4)continue
    tried++;if(lanes([x,z]))found=[x,z]}
  known.set(key,found);return found
}
const osm=process.argv[2]
let river
if(osm){
  const e=JSON.parse(gunzipSync(readFileSync(osm))).elements.find(e=>e.id===29877110)
  const pts=e.geometry.map(q=>[(q.lon-83.9685)*98170.9,(28.2096-q.lat)*110822.8]),st=[]
  let rest=0
  for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]],l=hypot(b[0]-a[0],b[1]-a[1]);for(let s=rest;s<l;s+=12)st.push([a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l]);rest=(rest-l)%12;if(rest<0)rest+=12}
  const wide=st.map((p,i)=>{const a=st[max(0,i-1)],b=st[min(st.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,n=[-(b[1]-a[1])/l,(b[0]-a[0])/l]
    const room=s=>{let r=0;while(r<40&&index.wet(p[0]+n[0]*s*r,p[1]+n[1]*s*r))r+=.5;return r}
    return [room(-1),room(1),rise(...p),n]})
  // The run with the least up and down in its bed and the most room, whose ends one can walk to.
  const N=150,runs=[]
  for(let i=150;i+N<st.length;i+=2){
    if(st[i+N][0]>7900||st[i+N][1]>8700)break
    let up=0,narrow=0
    for(let k=i+1;k<=i+N;k++){up+=abs(wide[k][2]-wide[k-1][2]);narrow+=max(0,7-wide[k][0]-wide[k][1])}
    runs.push([up+narrow*3+max(0,index.closest(...st[i]).d-60)*.5+max(0,index.closest(...st[i+N]).d-60)*.3,i,up,narrow])
  }
  const best=runs.sort((a,b)=>a[0]-b[0]).find(r=>shore(st[r[1]])&&shore(st[r[1]+N]))
  if(!best)throw Error('No run with two ways to it')
  console.log('river stations',st.length,'best',best.map(round),'of',runs.length)
  const [,i0]=best
  river=[];for(let k=i0;k<=i0+N;k++)river.push(...st[k].map(v=>round(v*10)),round(wide[k][0]*10),round(wide[k][1]*10))
}else river=(await import('../../data/pokhara/hills.js')).river
const banks=[shore([river[0]*.1,river[1]*.1]),shore([river.at(-4)*.1,river.at(-3)*.1])]
console.log('river',river.length/4,'stations from',river.slice(0,2),'to',river.slice(-4,-2),'banks',banks,'ways',banks.map(p=>round(index.closest(...p).d)))

// ---------------------------------------------------------------- summits and viewpoints
const packs=['early','fine'].map(n=>readPack(gunzipSync(readFileSync('assets/range/pokhara-'+n+'.bin.gz')))),grids=['rim','range'].map(n=>decode(packs,n))
function relief(x,z){
  for(const g of grids){const u=(x-g.x0)/g.cell,v=(z-g.z0)/g.cell;if(u<1||v<1||u>=g.w-1||v>=g.h-1)continue
    const i=floor(u),j=floor(v),a=u-i,b=v-j,W=g.w+1,H=g.heights;return (H[j*W+i]*(1-a)+H[j*W+i+1]*a)*(1-b)+(H[(j+1)*W+i]*(1-a)+H[(j+1)*W+i+1]*a)*b}
  return null
}
const LL=(lat,lon)=>[(lon-83.9685)*98170.9,(28.2096-lat)*110822.8]
// Names and surveyed heights; the place is the highest point of the relief within a kilometre and a half.
const peaks=[['Annapurna South','अन्नपूर्ण दक्षिण',7219,28.5181,83.8061],['Hiunchuli','हिउँचुली',6441,28.5147,83.8486],['Annapurna I','अन्नपूर्ण प्रथम',8091,28.5956,83.8203],
  ['Machhapuchhre','माछापुच्छ्रे',6993,28.4950,83.9494],['Annapurna III','अन्नपूर्ण तृतीय',7555,28.5850,83.9900],['Annapurna IV','अन्नपूर्ण चौथो',7525,28.5375,84.0828],
  ['Annapurna II','अन्नपूर्ण द्वितीय',7937,28.5353,84.1214],['Lamjung Himal','लमजुङ हिमाल',6983,28.4886,84.1856]].map(([name,ne,h,lat,lon])=>{
  const [X,Z]=LL(lat,lon),g=grids[1];let b=null
  for(let x=X-1500;x<=X+1500;x+=g.cell)for(let z=Z-1500;z<=Z+1500;z+=g.cell){const v=relief(x,z);if(v!==null&&(!b||v>b[2]))b=[x,z,v]}
  console.log(name,h,'relief',b&&round(b[2]),'moved',b&&round(hypot(b[0]-X,b[1]-Z)))
  return [name,ne,h,round(b[0]),round(b[1]),round(b[2])]
})
const VIEWS=[['valley','Pokhara Valley View Point','पोखरा उपत्यका भ्यु पोइन्ट',-192,-2686],['ridge','Sarangkot Viewpoint','सराङकोट भ्यु पोइन्ट',-1080,-3778],['lovely','Lovely Hill View Point','लभ्ली डाँडा भ्यु पोइन्ट',927,-2180],
  ['armala','Armala Kot','अर्मला कोट',3967,-7417],['gharme','Gharme Danda View Point','घर्मे डाँडा भ्यु पोइन्ट',370,-6956],['bhalam','Bhalam View Point','भलाम भ्यु पोइन्ट',3092,-5137]]
// The board looks at the middle of the range: north, a little east or west of it.
const middle=(x,z)=>{const a=peaks.map(p=>atan2(p[3]-x,z-p[4]));return (min(...a)+max(...a))/2}
const views=VIEWS.map(([key,name,ne,X,Z])=>{
  let best=null
  for(let r=0;r<70&&!best;r+=1)for(let i=0;i<20&&!best;i++){
    const a=i*PI/10,x=X+cos(a)*r,z=Z+sin(a)*r
    // Room for the board, the bench and whoever stands behind, up the hill's own way.
    const turn=middle(x,z),at=(u,v)=>[u*cos(turn)-v*sin(turn),u*sin(turn)+v*cos(turn)]
    if([[0,0],[2.2,0],[-2.2,0],[0,2.4],[1.8,-1.1],[-1.8,-1.1],[1.7,1.1],[1.2,2.6],[-1.2,2.6]].map(p=>at(...p)).some(([u,v])=>index.inside(x+u,z+v,.8)||index.wet(x+u,z+v)||index.onRoad(x+u,z+v,.4,true)||(index.nearest(x+u,z+v)?.d??9)<(index.nearest(x+u,z+v)?.lane.w??0)/2+.4))continue
    if(slopeAt(x,z,3)[2]>.42||places.some(p=>hypot(x-p.at[0],z-p.at[1])<p.radius+6)||villages.some(v=>hypot(x-v.at[0],z-v.at[1])<v.r+6))continue
    best=[dm(x),dm(z),r]
  }
  if(!best)throw Error('No room at '+name)
  const [x,z]=best,eye=max(relief(x,z),rise(x,z))+2.5,sees=[]
  peaks.forEach(([n,,,px,pz,ph],k)=>{
    const D=hypot(px-x,pz-z),drop=d=>d*d/(2*6371000)*.87,want=(ph-drop(D)-eye)/D
    let free=true
    for(let d=60;d<D-1500&&free;d+=d<4000?40:90)if((relief(x+(px-x)*d/D,z+(pz-z)*d/D)-drop(d)-eye)/d>want)free=false
    if(free)sees.push(k)
  })
  console.log(name,'moved',best[2],'height',round(rise(x,z)+794.5),'sees',sees.map(k=>peaks[k][0]).join(', '))
  return {key,name,ne,at:[x,z],turn:cm(middle(x,z)),sees}
})
const out={villages,trail,river,banks,peaks,views}
writeFileSync('data/pokhara/hills.js','// OpenStreetMap contributors, ODbL; summits from Copernicus GLO-30. Generated by scripts/pokhara/hills-bake.mjs\n'+
  Object.entries(out).map(([k,v])=>`export const ${k}=${JSON.stringify(v)}`).join('\n')+'\n')
