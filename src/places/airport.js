import {glazing} from '../houses-glass.js'
import {ShapeUtils,Vector2} from 'three'

// Simplified OSM aeroways in game metres, including the two runway extensions.
const taxiways=[
  [[4343,2535],[4334,2547],[4267,2601],[4254,2616],[4229,2680],[4230,2687],[4236,2698],[4257,2708],[4281,2704],[4296,2693],[4304,2673],[4302,2649],[4304,2631]],
  [[4418,2349],[4404,2363],[4371,2377],[4359,2394],[4353,2413],[4359,2432],[4372,2441],[4388,2442],[4402,2434],[4409,2420],[4406,2380]],
  [[4628,1700],[4644,1704],[4661,1701],[4675,1694],[4691,1676]],
  [[4660,1752],[4655,1730],[4645,1714],[4628,1700],[4605,1688],[4597,1681]],
  [[5350,1012],[5319,971],[5252,760],[5165,508]],
  [[4597,1681],[4589,1669],[4587,1658],[4591,1633],[5106,361]],
  [[5009,777],[5020,785],[5031,806],[5032,835]],
  [[4914,835],[4802,789]],
  [[5261,791],[5276,799],[5291,800],[5391,764]],
  [[4742,1258],[4759,1242],[4775,1237],[4792,1237],[4816,1247],[4828,1256],[4838,1270],[4843,1302]],
  [[4887,902],[4774,856]],
  [[4792,1237],[4774,1217],[4770,1204],[4772,1187]],
  [[4816,1247],[4831,1249],[4850,1245],[4864,1235],[4875,1223]],
  [[4859,972],[4747,926]],
  [[4832,1039],[4720,994]],
  [[5046,178],[4986,200]],
  [[5074,264],[5063,250],[5047,240],[5039,239],[4964,253]],
  [[5039,239],[5052,222],[5054,214],[5052,197]],
  [[5052,495],[4963,459]],
  [[5035,537],[4925,493]],
  [[5017,580],[4907,535]],
  [[5000,622],[4890,577]],
  [[4983,665],[4871,619]],
  [[4963,713],[4853,666]],
  [[4940,772],[4828,724]],
  [[4934,788],[4951,770],[4966,766],[4985,766]],
  [[5009,777],[5031,777],[5046,771],[5066,752]],
  [[4963,713],[4964,741],[4971,754],[4985,766]],
  [[4985,766],[5009,777]],
  [[5242,733],[5257,739],[5265,738],[5369,701]],
  [[5142,469],[5106,361]],
  [[5106,361],[5123,319]],
  [[5106,361],[5046,178]],
  [[5157,526],[5154,501],[5142,469],[5135,459],[5122,449],[5105,445],[5085,448],[5077,452],[5062,468]],
  [[5049,-52],[5099,93]],
  [[5089,63],[5132,49],[5145,49],[5151,54],[5156,61],[5154,76]],
  [[5046,178],[4962,-81]],
  [[5080,282],[5080,261],[5083,249],[5183,5]],
  [[4980,-282],[5213,-191]],
  [[5271,-337],[5045,-425]],
  [[5475,-257],[5496,-276],[5539,-288],[5552,-296],[5556,-302],[5558,-314],[5551,-346],[5542,-360],[5525,-367],[5508,-363],[5495,-349],[5492,-339],[5493,-302]],
  [[5241,-137],[5242,-146],[5238,-165],[5228,-180],[5213,-191]],
  [[5213,-191],[5232,-188],[5242,-190],[5260,-199],[5273,-213]],
  [[5299,-278],[5298,-308],[5290,-323],[5276,-335]],
  [[5296,-159],[5281,-160],[5266,-157],[5252,-149],[5241,-137]],
  [[5273,-213],[5274,-186],[5283,-170],[5296,-159]],
  [[5183,5],[5164,29],[5132,49]],
  [[5183,5],[5299,-278],[5312,-294],[5325,-301],[5340,-304],[5357,-303]],
  [[5475,-257],[5271,-337]],
  [[5213,-191],[5416,-111]]
]
const aprons=[
  [[5043,473],[4979,448],[4957,447],[4946,474],[4915,462],[4908,450],[4882,439],[4787,680],[4792,683],[4703,901],[4729,912],[4720,933],[4681,917],[4679,921],[4663,917],[4610,1050],[4673,1075],[4689,1038],[4749,1062],[4753,1052],[4805,1072]],
  [[5366,879],[5428,857],[5402,786],[5408,784],[5363,662],[5295,686]],
  [[4979,204],[4974,186],[5003,176],[4984,119],[4932,136],[4935,145],[4913,152],[4910,143],[4902,145],[4915,184],[4924,181],[4936,218]],
  [[4940,239],[4982,367],[5058,345],[5022,232],[5014,234],[4999,233],[4992,228],[4988,222]],
  [[5069,181],[5036,193],[4956,-51],[4921,-42],[4905,-90],[4953,-103],[5108,-40],[5124,13],[5089,96],[5096,107]],
  [[5066,-536],[5312,-436],[5147,-35],[4900,-135]]
]
const domestic=[[4946,394],[4932,379],[4928,382],[4914,364],[4908,364],[4902,367],[4895,375],[4895,379],[4915,405],[4921,417],[4925,430],[4928,452],[4941,449],[4940,442],[4953,438],[4955,446],[5015,449],[5015,430],[5020,430],[5020,423],[5015,423],[5016,416],[5020,416],[5020,409],[5016,409],[5015,395],[5014,395],[5008,373]]
const boundary=[[4748,662],[4827,473],[4803,464],[4837,370],[4914,364],[4876,271],[4839,260],[4849,126],[4899,114],[4874,-9],[4925,-21],[4903,-95],[4810,-107],[4780,-133],[4814,-218],[4651,-277],[4675,-341],[4700,-364],[4817,-346],[4946,-423],[4982,-461],[4994,-584],[5047,-618],[5080,-623],[5220,-550],[5312,-527],[5438,-572],[5513,-559],[5532,-528],[5509,-506],[5696,-385],[5798,-377],[5823,-347],[5866,-368],[5897,-287],[5885,-102],[5897,-54],[5810,142],[5725,191],[5614,393],[5570,419],[5467,440],[5440,476],[5458,661],[5509,815],[5643,1036],[5576,1088],[5270,1198],[5196,1443],[5152,1494],[5157,1701],[5058,1854],[5010,1819],[4983,1831],[4980,1857],[4897,1889],[4818,1824],[4736,1847],[4488,2447],[4517,2480],[4439,2641],[4412,2637],[4293,2908],[4320,2936],[4301,3018],[4181,3308],[4154,3343],[4126,3334],[4056,3255],[4033,3178],[4018,2772],[3992,2519],[4014,2529],[4028,2498],[3991,2482],[4004,2308],[4075,2140],[4258,1783],[4311,1710],[4568,1183],[4587,922],[4572,827]]

const angle=Math.atan2(1245.8,3073.84)
function frame([x,z],a=angle){
  const c=Math.cos(a),s=Math.sin(a)
  return (u,v)=>[x+c*u-s*v,z+s*u+c*v]
}
const T=frame([4692.52,655.67])
const C=Math.cos(angle),S=Math.sin(angle)
const local=(x,z)=>[C*(x-4692.52)+S*(z-655.67),C*(z-655.67)-S*(x-4692.52)]
function paving(b,poly,y,tint,id,pitch){
  for(const i of faces(poly)){
    const p=poly[i],[u,v]=local(...p)
    b.vert(p,y,tint,id,u/pitch,v/pitch)
  }
}
const rect=(f,x,z,w,d)=>[f(x-w/2,z-d/2),f(x+w/2,z-d/2),f(x+w/2,z+d/2),f(x-w/2,z+d/2)]
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])
const faces=p=>ShapeUtils.triangulateShape(p.map(q=>new Vector2(...q)),[]).flat()
const white=0xf4f3ef,glass=0x263d49,metal=0xa7b6ba,red=0xc33529,ink=0x252932,yellow=0xeaba4e
const halls=[
  [-30,203,5,9,3],[34.5,92,69,184,5],[86,23,34,72,6],[82,69,26,20,5],[82,125,26,20,5],
  [41,190.5,18,13,5],[89.5,166,6,52,3],[78,146.5,18,5,3],[97,189.5,9,5,3],[97,171,9,5,3],
  [18,-65,16,82,12],[44,-42,15,40,10],[45,-7.5,18,15,6]
]
const hangars=[[4951,359,20,19],[4914,319,42,40],[4875.6,270.8,64,49]]
const shedAngle=-.319
const fence=[...boundary,T(-44,192),T(-32,192),null,T(-19,192),T(0,184)]
const solids=[domestic,...halls.map(h=>rect(T,...h)),...hangars.map(([x,z,w,d])=>rect(frame([x,z],shedAngle),w/2,d/2,w,d))]
// Islands sit on the terminal side of the longitudinal public walkway.
const counters=[15,31,39,55,63,79,103,151]
const benches=[24,52,70,96,120,142,165],carts=[10,58,75,111,158]
for(const z of counters)solids.push(rect(T,-3.05,z,1.4,5.65))
for(const z of benches)solids.push(rect(T,-13.2,z,.72,3.18))
for(const z of carts)solids.push(rect(T,-13.2,z,1.3,1.5))
for(let i=1;i<fence.length;i++){
  const p=fence[i-1],q=fence[i]
  if(p&&q)solids.push(rect(frame(p,bearing(p,q)),distance(p,q)/2,0,distance(p,q),.35))
}
const stands=[[152,-221,.61,0x457c79],[152,-178,.61,0xb45842],[152,-135,.61,0x495d88],
  [155,-84,1,0x43777e],[155,-23,1,0xb95747],[158,47,1.63,0x426889],[158,119,1.63,0x944859],
  [155,191,1,0xc27b44],[155,267,1.63,0x48776e],[155,333,1,0x5d5081]]
for(const [x,z,s] of stands)solids.push(rect(T,x,z,36*s,3.8*s))
const beds=[[19,32],[86,68],[152,28]]
const trees=[]
for(const [z,d] of beds){
  for(let j=z-d/2+3;j<z+d/2;j+=3.4)
    trees.push([...T(-55+Math.sin(j),j),'shrub',1+.17*Math.cos(j),.08])
  for(let j=z-d/2+6;j<z+d/2;j+=13)
    trees.push([...T(-60,j),j<60?'bottlebrush':'ashoka',1+.12*Math.sin(j),.08])
}
const gate=T(-25,192)
export const airport={
  name:'Tribhuvan International Airport',ne:'त्रिभुवन अन्तर्राष्ट्रिय विमानस्थल',
  at:T(40,90),radius:2690,far:700,
  ids:[327224048,327212841,185408474,1034702531,1032574600,1032574597,211751537,211751543,211751500,207258307,909296381,909296374],
  // Nothing grows on the airfield itself.
  bare(x,z){
    let odd=false
    for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
      const [ax,az]=boundary[i],[bx,bz]=boundary[j]
      if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)odd=!odd
    }
    return odd||Math.hypot(x-4692,z-740)<150
  },
  noStreetProps(x,z,r=0){
    if(x<4500||x>5100||z<285||z>970)return false
    const [u,v]=local(x,z)
    return u>=-20-r&&u<=220+r&&v>=-285-r&&v<=192+r
  },
  trees,solids,stops:[[...T(-26,82),'International departures'],[...T(-25,174),'Service gate'],[...T(112,78),'Apron']],
  draw(b,detail){
    airfield(b,detail)
    buildings(b,detail)
    for(const stand of stands)aircraft(b,detail,...stand)
    if(detail){forecourt(b);concourse(b)}
  }
}

function airfield(b,detail){
  const field=[...boundary,T(-44,192),T(0,184),T(0,0)]
  b.flat(field,.025,0xa2afbc,63,faces(field),3)
  for(const p of aprons)paving(b,p,.07,0xc5cdd3,83,5.5)
  function strip(p,q,w,y,c,id=50,extra=0){
    const l=distance(p,q)
    b.flat(rect(frame(p,bearing(p,q)),l/2,0,l+extra,w),y,c,id)
  }
  for(const path of taxiways)for(let i=1;i<path.length;i++){
    const p=path[i-1],q=path[i]
    // Shared mitres keep the shoulders continuous through each turn.
    const edge=j=>{
      const r=path[j],a=bearing(path[Math.max(0,j-1)],r),d=bearing(r,path[Math.min(j+1,path.length-1)])
      const turn=j&&j<path.length-1?Math.atan2(Math.sin(d-a),Math.cos(d-a)):0
      const g=frame(r,j?a+turn/2:d),w=11.5/Math.cos(turn/2)
      return [g(0,w),g(0,-w)]
    }
    b.flat([...edge(i-1),...edge(i).reverse()],.05,0xcbd1da,47,undefined,3)
    if(detail){
      const offset=([x,z])=>(x-5519.31)*Math.cos(angle)+(z+366.99)*Math.sin(angle)
      const a=offset(p),d=offset(q)
      if(Math.max(Math.abs(a),Math.abs(d))<22.5)continue
      const clipped=(r,u,v)=>Math.abs(u)>=22.5?r:p.map((x,j)=>x+(q[j]-x)*(Math.sign(v)*22.5-a)/(d-a))
      strip(clipped(p,a,d),clipped(q,d,a),.26,.1,yellow,50)
    }
  }
  const north=[5519.31,-366.99],length=distance(north,[4273.51,2706.85]),R=frame(north)
  // Shorter ground triangles under the turning pads avoid depth loss in
  // the long, narrow triangles of the aerodrome boundary.
  for(const z of [70,length-70])
    b.flat(rect(R,0,z,174,320),.028,0xa2afbc,63,undefined,3)
  // Continuous paved turning head across the south taxiway junction.
  b.flat(rect(R,-18,length-2,81,52),.072,0xcbd1da,47,undefined,3)
  const paint=(x,z,w,d)=>b.flat(rect(R,x,z,w,d),.11,white,50)

  b.flat(rect(R,0,length/2,45,length+48),.05,0xcbd1da,47,undefined,3)
  if(detail){
    for(let z=144;z<length-130;z+=60)paint(0,z,.9,30)
    for(const s of [-1,1]){
      paint(21.7*s,length/2,.85,length)
      for(let z=6;z<length;z+=60){
        b.box(...R(23*s,z),.55,.55,.08,.23,ink,angle,50,56)
        b.box(...R(23*s,z),.42,.42,.31,.22,z<10?red:0xfff5b3,angle)
      }
      const mark=(x,z,w,d)=>paint(x*s,s===1?length-z:z,w,d)
      for(let i=-6;i<6;i++)mark(3.2*(i+.5)+Math.sign(i+.5)*.9,21,1.8,30)
      for(const k of [-1,1]){
        for(let i=0;i<14;i++){
          const t=110+i*17+Math.sin(i*7)*37
          const x=k*(2.9+1.4*Math.cos(4*i))
          b.flat(rect(R,x,s===1?length-t:t,.13+(i%4)*.06,23+i*3),.078,i%2?0xa6a4a5:0x828589,47,undefined,3)
        }
        mark(k*10,330,6,45)
        for(const z of [150,450,600,750])for(let i=0;i<(z===150?3:z===750?1:2);i++)mark(k*(9+3*i),z,1.8,23)
      }
      // 02 read from the south, 20 from the north.
      for(const k of [-1,1]){
        const x=k*6,zero=k===-s
        for(const y of [62,82])mark(x,y,9,2.5)
        if(zero)for(const j of [-1,1])mark(x+j*3.25,72,2.5,18)
        else{
          mark(x,72,9,2.5)
          for(const j of [-1,1])mark(x+j*3.25,72+j*5,2.5,8)
        }
      }
    }
  }
  for(let i=1;i<fence.length;i++){
    const p=fence[i-1],q=fence[i]
    if(!p||!q)continue
    const l=distance(p,q)
    b.wall(p,q,0,2.15,0xcfc9c0,53,l/3,1)
    if(!detail)continue
    for(const h of [2.25,2.62])b.wall(p,q,h,h+.065,ink)
    const f=frame(p,bearing(p,q)),n=Math.ceil(l/13)
    for(let j=0;j<n;j++)b.wall(f(j*l/n-.1,0),f(j*l/n+.1,0),2.15,2.8,ink)
  }
}

// Single-stroke lettering in the vertical plane facing the approach.
const letters={A:'0602204246 0343',B:'06003041423003 033344453606',C:'40000646',D:'06003041453606',E:'40000646 0333',F:'060040 0333',G:'400006464323',H:'0006 4046 0343',I:'0040 2026 0646',K:'0006 400346',L:'000646',M:'0600234046',N:'06004640',O:'0040460600',P:'0600404303',R:'0600404303 2346',S:'400003434606',T:'0040 2026',U:'00064640',V:'002640'}
function sign(b,f,text,x,z,y,h,c=white){
  const k=h/6
  for(let i=0;i<text.length;i++)for(const path of (letters[text[i]]||'').split(' ')){
    const point=j=>[f(x,z+k*(6*i-3*text.length+1+Number(path[j]))),y+h-k*Number(path[j+1])]
    for(let j=2;j<path.length;j+=2){
      const [a,u]=point(j-2),[d,v]=point(j)
      if(distance(a,d)<.001){
        const t=z+k*(6*i-3*text.length+1+Number(path[j]))
        b.wall(f(x,t-.41*k),f(x,t+.41*k),Math.min(u,v)-.38*k,Math.max(u,v)+.38*k,c)
      }else{
        const thickness=.4*k*Math.hypot(1,(u-v)/distance(a,d))
        b.quad([[a,u-thickness],[d,v-thickness],[d,v+thickness],[a,u+thickness]],c)
      }
    }
  }
}
function buildings(b,detail){
  const box=(x,z,w,d,y,h,c,id=49)=>b.box(...T(x,z),w,d,y,h,c,angle,id,57)
  function shell(poly,h,c,id=59){
    b.flat(poly,h,0xb0b3b6,57,faces(poly),2)
    const outward=poly.reduce((a,p,i)=>{const q=poly[(i+1)%poly.length];return a+p[0]*q[1]-q[0]*p[1]},0)>0?-.07:.07
    poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length],l=distance(p,q)
      b.wall(p,q,0,h,c,id,l/1.6,h/1.6)
      if(detail&&l>7){
        const f=frame(p,bearing(p,q))
        for(let j=0;j<Math.floor(l/5);j++){
          const n=l/Math.floor(l/5),u=(j+.5)*n
          for(let y=1;y<h-1;y+=4){
            glazing(b,f(u-n*.39,outward),f(u+n*.39,outward),y,y+1.65,0xd4dce0,3,1)
          }
        }
      }
    })
  }
  for(const [x,z,w,d,h] of halls)shell(rect(T,x,z,w,d),h,0xffe5d6)
  shell(domestic,7,0xe2ded6,51)
  const D=frame([4955,446],.05)
  b.box(...D(30,2),61,7,4,.6,0x276185,.05,49,57)
  for(let i=1;i<60;i+=6)b.box(...D(i,5),.35,.35,0,4,white,.05,49,49)
  // Recessed upper hall and the horizontal stepped brick screen.
  shell(rect(T,37,90,50,176),10,0xffdfc8)
  shell(rect(T,37,88,36,164),14,0xffe5d1)
  for(let j=0;j<7;j++){
    const x=j*2.9,y=4.6+j*1.35
    box(x+1.5,86,3.2,172,y,.54,0x6f4036)
    b.wall(T(x-.1,0),T(x-.1,172),y,y+.54,0xf4e2d4,59,108,.34)
    glazing(b,T(x+.1,0),T(x+.1,172),y+.54,y+1.35,0xacc1cb,135,1)
    if(detail)for(let z=0;z<=172;z+=4)box(x,z,.33,.24,y+.54,.81,metal)
  }
  for(const [z,label] of [[43,'DEPARTURES'],[129,'ARRIVALS']]){
    box(-9,z,18,85.8,4.45,.46,0xe2dfd9)
    box(-18,z,.28,85.8,4.2,.83,0x405d76,50)
    for(let j=-40;j<=40;j+=8){
      box(-15,z+j,.5,.5,0,4.45,metal)
      if(detail){
        box(-8,z+j,16,.26,4.12,.33,white)
        box(-.2,z+j,.5,.48,0,4.45,0x543329)
        glazing(b,T(-.16,z+j-3.7),T(-.16,z+j+3.7),.15,4.15,0xd2e2e9,5,1)
        for(let a=-3;a<=3;a+=1.5)box(-.25,z+j+a,.14,.1,.15,4,metal)
      }
    }
    if(detail){
      box(-18.17,z,.24,18,4.1,1.75,0x154576)
      sign(b,T,label,-18.35,z,4.46,1.05)
    }
  }
  if(detail){
    for(let z=0;z<=172;z+=12)b.beam(T(-.3,z),T(20,z),5.35,14.8,.44,0xd2a78e)
    box(-.75,86,.4,77,5.95,3.35,0x955347,59)
    for(let z=50;z<=122;z+=12)box(.8,z,3.4,.27,4.85,4.25,0x583a34)
    sign(b,T,'TRIBHUVAN INTERNATIONAL AIRPORT',-1.05,86,6.45,2.35)
    for(let z=-103;z<-25;z+=5)for(let y=1;y<12;y+=4)
      for(let j=-1;j<=1;j++)box(9.9,z+2.5+j,.22,.1,y,1.67,ink)
  }
  const tower=[4731,633.2]
  const drum=(y,r,h,c,rt=r)=>b.drum(...tower,y,r,h,c===glass?0xc5d6dd:c,c===glass?64:49,rt,detail?32:12)
  drum(0,4,27,0xcac5b9)
  drum(27,4,2,white,6.6)
  drum(29,7,.55,metal)
  drum(29.55,5.2,1.6,white)
  drum(31.15,5.3,3.8,glass,6.6)
  drum(34.95,7,.78,white,6.6)
  drum(35.73,4,1.1,metal)
  if(detail){
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,f=frame(tower,a)
      b.beam(f(5.3,0),f(6.7,0),31.24,35.2,.21,white)
      b.box(...f(6,0),.1,.1,35.7,1.5+j%3,ink)
      b.box(...f(6.75,0),.105,.105,29.55,1.15,ink)
      b.beam(f(6.75,0),frame(tower,a+Math.PI/6)(6.75,0),30.7,30.7,.08,ink)
      if(j%3===0){
        b.box(...f(3.95,0),.26,1.8,0,27,glass,a,56,56)
        for(let y=3;y<27;y+=3)b.box(...f(4.1,0),.34,2,y,.25,white,a,49,49)
      }
    }
  }
  for(const [x,z,w,d] of hangars){
    const f=frame([x,z],shedAngle),h=w*.29+3
    b.box(...f(w/2,d/2),w,d,0,h,0xdcd8ce,shedAngle,57,57)
    for(const s of [0,d]){
      b.wall(f(1,s?s+.1:-.1),f(w-1,s?s+.1:-.1),.12,h-1,0x475764,57,w/2,1)
      b.wall(f(0,s),f(w,s),h,h+4,0x496a85,57,w/2,2,f(w/2,s),f(w/2,s))
    }
    for(const j of [0,w])b.quad([[f(j,-1),h],[f(j,d+1),h],[f(w/2,d+1),h+4],[f(w/2,-1),h+4]],0x46729a,57,w/2,d/3)
  }
}

function aircraft(b,detail,x,z,s,c){
  const prop=s<.8,n=detail?28:6
  const f=(u,v)=>T(x+u*s,z+v*s)
  const box=(u,v,w,d,y,h,color)=>b.box(...f(u,v),w*s,d*s,y*s,h*s,color,angle,50,56)
  const quad=(points,color)=>b.quad(points.map(([u,v,h])=>[f(u,v),h*s]),color,50)
  function tube(offset,h,sections,color,count){
    // Horizontal lathe with a rising tail centreline. Rotate both position
    // and smooth normals from aircraft coordinates into the airport frame.
    const rings=sections.map(([u,r,dy=0],j)=>{
      const a=sections[Math.max(0,j-1)],d=sections[Math.min(j+1,sections.length-1)]
      return Array.from({length:count+1},(_,i)=>{
        const t=i*2*Math.PI/count,v=Math.cos(t),y=Math.sin(t)
        const nx=a[1]-d[1]-y*((d[2]||0)-(a[2]||0)),nz=v*(d[0]-a[0])
        return [f(u,offset+v*r),(h+dy+y*r)*s,u*s/3,i/count*4,
          [nx*Math.cos(angle)-nz*Math.sin(angle),y*(d[0]-a[0]),nx*Math.sin(angle)+nz*Math.cos(angle)]]
      })
    })
    for(let j=1;j<rings.length;j++)for(let i=0;i<count;i++){
      const a=rings[j-1],d=rings[j],paint=color(j,i)
      const emit=r=>b.vert(r[0],r[1],paint,paint===metal||paint===glass?56:50,r[2],r[3],r[4])
      if(sections[j-1][1]){emit(a[i]);emit(a[i+1]);emit(d[i+1])}
      if(sections[j][1]){emit(d[i+1]);emit(d[i]);emit(a[i])}
    }
  }
  tube(0,4,detail?[[-18.8,0,-.6],[-18.63,.55,-.57],[-18.18,.98,-.5],[-17,1.43,-.38],[-15,1.91],[-13,2],[10,2],[14,1.5,.47],[18,.55,1.18],[19,0,1.3]]:
    [[-19,0],[-15,2],[11,2],[19,0,1]],(j,i)=>detail&&j===4&&(i===1||i===2||i===11||i===12)?glass:i>=n*.625&&i<n*.875?0xb6bfc8:white,n)
  for(const k of [-1,1]){
    const wing=prop?5.65:3.15
    const blade=(points,color)=>{
      const top=points.map(([u,v,y])=>[u,v*k,y]),bottom=top.map(([u,v,y])=>[u,v,y-.26])
      quad(top,color);quad(bottom,metal)
      if(detail)for(let i=0;i<4;i++){const j=(i+1)%4;quad([top[i],top[j],bottom[j],bottom[i]],metal)}
    }
    blade([[-5,1,wing],[prop?-3:4,17.6,wing+1],[6,17.6,wing+1],[5,1,wing]],0xdce3e4)
    blade([[12,0,5],[16,6,6],[18,6,6],[17,0,5]],metal)
    if(!detail)continue
    // Tapered flap fairings and leading edge.
    if(!prop)for(const t of [6,10,14]){
      const h=wing+(t-1)/16.6
      quad([[3,k*(t-.21),h-.24],[6.4,k*(t-.07),h-.34],[6.4,k*(t+.07),h-.34],[3,k*(t+.21),h-.24]],metal)
    }
    if(!prop)quad([[4,k*17.6,wing+1],[6,k*17.6,wing+1],[6,k*18,wing+3],[5.5,k*18,wing+3]],c)
    const v=k*5.6,h=prop?4.6:1.75
    tube(v,h,[[-6,0],[-6,1.12],[-5.8,1.22],[-2.3,1.08],[-1,.8],[-1,0]],j=>[0,ink,metal,c,metal,ink][j],20)
    box(-2.9,v,1.8,.42,h,.4+wing-h,metal)
    if(!prop)for(let i=0;i<12;i++){
      const tip=j=>[-6.04,v+Math.cos(j*Math.PI/6)*.96,h+Math.sin(j*Math.PI/6)*.96]
      quad([tip(i),tip(i+.53),[-6.04,v,h],[-6.04,v,h]],0x465462)
    }
    if(prop)for(let j=0;j<3;j++){
      const a=j*Math.PI/3,l=Math.cos(a)*2.9,r=Math.sin(a)*2.9
      quad([[-6.2,v-l,h-r],[-6.2,v-l-.12*r,h-r+.12*l],[-6.2,v+l,h+r],[-6.2,v+l+.12*r,h+r-.12*l]],ink)
    }
    for(const u of [-13.85,9.65]){
      const g=k*2.03
      b.wall(f(u-.52,g),f(u+.52,g),3.32*s,5.03*s,metal,50)
      b.wall(f(u-.44,g+k*.03),f(u+.44,g+k*.03),3.38*s,4.97*s,white,50)
      b.wall(f(u-.15,g+k*.06),f(u+.15,g+k*.06),4.27*s,4.64*s,glass,56)
    }
    for(let j=-13;j<9;j+=prop?1.28:.79)
      b.wall(f(j,k*2.02),f(j+.39,k*2.02),4.2*s,4.75*s,glass,56)
    b.wall(f(-13,k*2.015),f(10,k*2.015),3.33*s,3.68*s,c,50,8,1)
    for(const u of [-14,1.7]){
      const t=u<0?.28:3
      box(u,k*t,.24,.25,.5,2.6,metal)
      for(let i=0;i<10;i++){
        const edge=j=>[u+.54*Math.cos(j*Math.PI/5),k*(t+.29),.6+.54*Math.sin(j*Math.PI/5)]
        const a=edge(i),d=edge(i+1)
        quad([a,d,[d[0],k*(t-.24),d[2]],[a[0],k*(t-.24),a[2]]],ink)
        quad([a,d,[u,k*(t+.29),.6],[u,k*(t+.29),.6]],ink)
      }
      box(u,k*(t+.3),.36,.06,.42,.36,metal)
    }
    quad([[10,k*.24,5.7],[17.9,k*.24,5],[18.4,k*.24,11.85],[16.2,k*.24,11.85]],c)
    quad([[12,k*.26,7],[13.2,k*.26,8.2],[18.3,k*.26,10],[18.35,k*.26,9.1]],yellow)
  }
  if(!detail)quad([[10,0,5.7],[18,0,5],[18.4,0,12],[16,0,12]],c)
  else{
    for(const [u,h,v,y] of [[10,5.7,16.2,11.85],[16.2,11.85,18.4,11.85],[18.4,11.85,17.9,5]])
      quad([[u,-.24,h],[u,.24,h],[v,.24,y],[v,-.24,y]],c)
    b.flat(rect(T,x-20*s,z,32*s,.23),.1,yellow,50)
    b.flat(rect(T,x-14*s,z,.3,6),.1,yellow,50)
    for(const k of [-1,1])b.flat(rect(T,x,z+19*k*s,40*s,.17),.1,red,50)
    // Mobile boarding steps, handrails and a baggage train.
    for(let i=0;i<14;i++){
      box(-14,2.3+i*.48,1.9,.49,.32,3.12-i*.22,white)
      b.flat(rect(T,x-14*s,z+(2.3+i*.48)*s,1.85*s,.47*s),(3.47-i*.22)*s,metal,56)
    }
    for(const k of [-1,1])b.beam(f(-14+k*.94,2),f(-14+k*.94,8.9),4.5*s,1.4*s,.11*s,c)
    for(const k of [-1,1])for(let i=0;i<14;i+=3)box(-14+k*.94,2.3+i*.48,.09,.09,3.34-i*.22,1.12,c)
    for(const v of [3,8])box(-14,v,2,.6,.07,.56,ink)
    for(let i=0;i<3;i++){
      const u=-20-i*3
      box(u,-6,2.9,.3,.38,.15,ink)
      box(u,-6,2.35,1.45,.5,.22,yellow)
      box(u,-6,2,1.3,.72,1.1,i?metal:c)
      for(const j of [-1,1])box(u+j*.7,-6,.46,1.55,.07,.5,ink)
    }
  }
}

function concourse(b){
  const box=(x,z,w,d,y,h,c,id=50)=>b.box(...T(x,z),w,d,y,h,c,angle,id,id)
  const panel=(x,z,y,w,h,c,id=50,u=1,offset=0)=>{
    const a=T(x,z-w/2),d=T(x,z+w/2)
    b.quad([[a,y],[d,y],[d,y+h],[a,y+h]],c,id,u,1,offset)
  }
  const board=(x,z,y,w,slot)=>panel(x,z,y,w,w*.25,white,79,.998,slot+.001)
  for(const [i,z] of counters.entries()){
    const color=i%2?0x275880:0x713b3a
    box(-3,z,1.22,5.64,.08,.32,ink)
    for(const k of [-1,1]){
      const u=z+k*1.79
      box(-3,u,1.14,1.89,.39,.77,color)
      box(-3,u,1.3,1.99,1.16,.1,white)
      panel(-3.59,u,.51,1.88,.06,yellow)
      box(-3.15,u,.13,.53,1.26,.41,ink)
      panel(-3.23,u,1.36,.46,.26,0x69a4ba)
      box(-3,u,.056,.058,3.46,.73,metal)
      board(-3.05,u,2.75,2.92,z>90?70:64+(i%2)*2+(k===1?1:0))
    }
    // Striped conveyor belt runs between each pair of counters.
    box(-3,z,1.45,1.71,.4,.1,0x42474b,41)
    for(const j of [-1,1])box(-3,z+j*.84,1.45,.063,.5,.08,metal)
  }
  for(const z of [19,43,67,91,115,139,163]){
    for(const k of [-1,1])box(-10,z+k*1.5,.053,.06,3.65,.62,metal)
    board(-10,z,2.65,4.1,z<86?68:69)
    box(-8,z,3.7,.43,4.088,.05,white)
  }
  for(const z of benches){
    box(-13.28,z,.23,3.15,.4,.1,metal)
    for(const j of [-1,1])box(-13.28,z+j*1.19,.61,.08,.08,.34,ink)
    for(let j=-2;j<=2;j++){
      const v=z+j*.63
      box(-13.22,v,.59,.584,.5,.085,0x244c6a)
      b.wall(T(-13.49,v-.29),T(-13.49,v+.29),.565,1.13,0x315779,50,1,1,T(-13.61,v-.29),T(-13.61,v+.29))
      panel(-13.62,v,.57,.58,.56,0x244968)
    }
  }
  for(const z of carts)for(const u of [z-.36,z+.36]){
    box(-13.2,u,1.04,.54,.245,.072,metal)
    for(const j of [-1,1]){
      for(const i of [-1,1])box(-13.2+j*.4,u+i*.21,.15,.07,.08,.17,ink)
      box(-13.67,u+j*.25,.046,.047,.31,.76,metal)
      b.beam(T(-13.67,u+j*.25),T(-13.18,u+j*.25),.84,.84,.04,metal)
    }
    box(-13.68,u,.078,.64,1.07,.075,ink)
    box(-13.44,u,.46,.51,.62,.2,0x294e74)
    panel(-13.68,u,.66,.5,.038,white)
  }
}

function forecourt(b){
  const box=(x,z,w,d,y,h,c)=>b.box(...T(x,z),w,d,y,h,c,angle,50,56)
  b.flat(rect(T,-41,83,86,191),.025,0xc5d3cb,45,undefined,2.5)
  b.flat(rect(T,-38,87,59,177),.05,0xd9dadb,82)
  for(const [z,d] of beds)b.flat(rect(T,-57,z,11,d),.08,0xe1e7da,45,undefined,2.5)
  for(let z=7;z<170;z+=24){
    box(-32,z,.18,.18,0,7,metal)
    b.beam(T(-32,z),T(-30,z),7,7.65,.13,metal)
    box(-29.7,z,1.2,.48,7.35,.26,ink)
  }
  box(-30,203,5.6,9.6,3,.35,0x366492)
  box(-27.45,204,.2,1.4,.12,2.5,0x754833)
  paving(b,rect(T,-8,86,16,172),.08,0xe9e6de,84,.85)
  for(const z of [43,129]){
    for(let i=-4;i<=4;i++)b.flat(rect(T,-25,z+i*1.1,15,.53),.105,white,50)
    for(const j of [-1,1])for(let k=0;k<8;k++)box(-16,z+j*(6+k*1.7),.25,1.68,.09,.2,k%2?white:ink)
  }
  for(const x of [-37,-46])for(let i=0;i<44;i++){
    const z=17+i*3
    b.flat(rect(T,x,z,5,.12),.09,white,50)
    if(Math.abs(z-43)<7||Math.abs(z-129)<7||Math.abs(i*17+x)%9>1||i===43)continue
    const paint=[0xdcdcd6,0x627280,0xb9c0bd,0x894e49,0x414852,0xc1b9a9][i%6]
    const car=frame(T(x,z+1.5),angle+(i%2?Math.PI:0))
    // Rounded bumper corners, belt line, swept windshield and roof.
    const ring=(u,w,d)=>[[-w+.25,-d],[w-.25,-d],[w,-d+.24],[w,d-.24],[w-.25,d],[-w+.25,d],[-w,d-.24],[-w,-d+.24]].map(([a,v])=>car(a+u,v))
    let lower=ring(0,2,.8),bottom=.28
    for(const [u,w,d,y,c] of [[0,2.15,.89,.57,paint],[0,2.06,.86,.92,paint],[.18,1.53,.82,1,paint],[.33,1,.68,1.51,glass],[.33,.92,.62,1.57,paint]]){
      const top=ring(u,w,d)
      for(let j=0;j<8;j++){
        const k=(j+1)%8
        b.wall(lower[j],lower[k],bottom,y,c,c===glass?56:50,1,1,top[j],top[k])
      }
      lower=top;bottom=y
    }
    b.flat(lower,bottom,paint,50,faces(lower))
    b.wall(car(-2.18,-.31),car(-2.18,.31),.57,.79,ink,50)
    b.wall(car(-2.16,-.62),car(-2.16,.62),.43,.51,ink,50)
    for(const k of [-1,1]){
      b.wall(car(-1.22,k*.9),car(1.24,k*.9),.41,.47,ink,50)
      b.wall(car(.29,k*.9),car(.32,k*.9),.47,.93,ink,50)
      b.wall(car(.29,k*.85),car(.39,k*.85),1,1.51,ink,50,1,1,car(.29,k*.71),car(.39,k*.71))
      for(const j of [-1,1]){
        const u=j*1.34
        for(let m=0;m<12;m++){
          const wheel=(a,r)=>[car(u+.34*Math.cos(a*Math.PI/6),k*r),.39+.34*Math.sin(a*Math.PI/6)]
          b.quad([wheel(m,.93),wheel(m+1,.93),wheel(m+1,.72),wheel(m,.72)],ink,50)
          b.vert(...wheel(m,.93),ink,50,0,0)
          b.vert(...wheel(m+1,.93),ink,50,1,0)
          b.vert(car(u,k*.93),.39,ink,50,.5,1)
        }
        for(let m=0;m<8;m++){
          const hub=a=>[car(u+.185*Math.cos(a*Math.PI/4),k*.95),.39+.185*Math.sin(a*Math.PI/4)]
          b.vert(...hub(m),metal,56,0,0)
          b.vert(...hub(m+1),metal,56,1,0)
          b.vert(car(u,k*.95),.39,metal,56,.5,1)
        }
        b.wall(car(j*2.14,k*.33),car(j*2.14,k*.65),.65,.81,j>0?red:white,56)
      }
    }
  }
  // Access from the Ring Road junction along the divided approach.
  const road=[[4411,548],[4445,532],[4469,529],[4494,532],[4629,585],[4653,590]]
  for(let i=1;i<road.length;i++){
    const p=road[i-1],q=road[i],l=distance(p,q),f=frame(p,bearing(p,q))
    b.flat(rect(f,l/2,0,l+2,14),.051,0xe4e3de,47)
    b.flat(rect(f,l/2,0,l,.22),.1,white,50)
  }
  const loop=Array.from({length:25},(_,i)=>[4680+26*Math.cos(Math.PI*i/12),605+26*Math.sin(Math.PI*i/12)])
  for(const path of [loop,[[4629,585],[4639,608],[4636,634],[4582,772],[4584,791],[4599,801],[4612,792],[4675,636],[4680,631]]]){
    for(let j=1;j<path.length;j++){
      const p=path[j-1],q=path[j],l=distance(p,q)
      b.flat(rect(frame(p,bearing(p,q)),l/2,0,l+3,8),.05,0xd9dadb,82)
    }
  }
  b.flat(loop.slice(0,-1),.025,0xdee5d3,45,faces(loop.slice(0,-1)))
  b.drum(4680,605,.07,4,1,0xb5826b,53,3.6,24)
  b.drum(4680,605,1.07,.18,16,metal,56,.1,8)
  for(const [y,h,w] of [[17,3,4],[14,3,5]]){
    b.wall([4680,605],[4680+w,605],y-h,y,0x193584,50,1,1,[4680,605],[4680,605])
    b.wall([4680,604.96],[4679.7+w,604.96],y-h+.1,y-.16,0xd82744,50,1,1,[4680,604.96],[4680,604.96])
  }
  const entry=frame([4433,537],-.44)
  for(const k of [-1,1])b.box(...entry(0,k*9),1.6,1.6,0,8,0xe9bba7,-.44,59,57)
  b.box(...entry(0,0),1.5,20,5.8,2.2,0x405471,-.44,50,56)
  sign(b,entry,'TRIBHUVAN INTERNATIONAL AIRPORT',-.82,0,6.6,.6)
  for(const u of [-32,-19]){
    box(u,192,.65,.65,0,3.2,ink)
    for(let j=0;j<5;j++)box(u,192,.7,.7,.42+j*.6,.32,yellow)
  }
  box(-25.5,192,14,.45,3.2,1.35,0x165480)
  sign(b,frame(gate,Math.PI/2+angle),'SERVICE',-.3,.5,3.46,.8)
  for(const [p,q] of [[T(-25,170),T(-25,192)],[T(-25,192),T(-7,212)],[T(-7,212),T(-7,238)],[T(-7,238),T(108,238)]]){
    const l=distance(p,q),f=frame(p,bearing(p,q))
    b.flat(rect(f,l/2,0,l+10,10),.052,0xd2cfce,47)
    for(let j=4;j<l;j+=7)b.flat(rect(f,j,0,3,.16),.09,white,50)
  }
  for(let z=-230;z<=340;z+=65){
    const x=z>230?79:106
    box(x,z,.52,.52,0,25,metal)
    for(let i=0;i<4;i++)box(x,z,.58,.58,4+i*6,3,red)
    box(x,z,.6,5,25,1.8,ink)
    for(let j=-2;j<=2;j++)box(x+.32,z+j,.15,.84,25.1,1.52,white)
  }
}
