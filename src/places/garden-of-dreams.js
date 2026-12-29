import {body as waterBody} from '../water-body.js'
import {withStatues} from '../statues.js'
import {rich,visitor} from './civic.js'
import {ShapeUtils,Vector2} from 'three'
const pi=Math.PI,white=0xf3eee1,cream=0xe8dbc0,stone=0xe2d9c9,glass=0xb9d1d0,water=0xcde2dc
const edge=[[560.6,-871.17],[512.88,-878.77],[516,-916.83],[517.16,-937.59],[531.87,-936.72],[636.5,-936.74],[628.28,-883.14],[616.28,-858.73],[583.68,-862.96],[565.82,-869.76]]
const rect=(x,z,w,d,a=0)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2*Math.cos(a)-j*d/2*Math.sin(a),z+j*d/2*Math.cos(a)+i*w/2*Math.sin(a)])
const solids=[],trees=[],walls=[],pillars=[]
for(let i=1;i<edge.length;i++){
  const [x,z]=edge[i-1],[u,v]=edge[i],l=Math.hypot(x-u,z-v),a=Math.atan2(v-z,u-x)
  walls.push([(x+u)/2,(z+v)/2,l,a])
  solids.push(rect((x+u)/2,(z+v)/2,l,.54,a))
}
const halls=[[598.99,-959.28,22.25,29.59,11.7,.045],[546.72,-882.03,6.1,8.46,4,.035]]
for(const [x,z,w,d,,a] of halls)solids.push(rect(x,z,w,d,a))
const gazebos=[[578.4,-928,5,.28],[602,-896.3,4.6,.28],[524,-899.5,4.8,.28]]
for(const [x,z,r] of gazebos)for(let i=0;i<8;i++){
  const a=(i+.5)*pi/4
  pillars.push([x+(r-.57)*Math.cos(a),z+(r-.57)*Math.sin(a),4.45])
}
for(const x of [590.1,597.7])for(let i=0;i<=7;i++)pillars.push([x,-910+i*4,3.37])
for(const [x,z] of pillars)solids.push(rect(x,z,.51,.51))
for(const x of [560.6,565.82])solids.push(rect(x,x<562?-871.17:-869.76,1,1))
for(const [x,z] of [[571,-909],[582,-911],[571,-886],[582,-881],[550,-909],[550,-889],[556,-920],[556,-879]]){
  trees.push([x,z,'rose',1.14,1.18]);solids.push(rect(x,z,.74,.74))
}
// Keep the main walk clear around the recessed lily pond.
solids.push(rect(576.9,-897.62,5.88,12.04),rect(593.8,-895.75,2.6,2.6))
for(const z of [-903.62,-891.62])solids.push(Array.from({length:16},(_,i)=>[576.9+2.92*Math.cos(i*pi/8),z+2.92*Math.sin(i*pi/8)]))
for(const z of [-906.75,-890.95])solids.push(rect(555.2,z,11.8,.44))
const urns=trees.map(([x,z])=>[x,z])
for(let j=0;j<11;j++){
  trees.push([521+j*10,-933+1.6*Math.cos(j),['bamboo','camphor','jacaranda','palm'][j%4],.94+.18*Math.sin(j*2),.06])
  if(j<4)trees.push([520+j*9,-883-j%2*2,'camphor',1+.11*Math.cos(j),.06])
  trees.push([612+Math.sin(j)*6,-925+j*5.5,['bamboo','pipal','ashoka','palm','shrub'][j%5],1+.16*Math.sin(j*4),.06])
}
for(const [x,z] of [[551,-914],[555,-884],[585,-918],[607,-885],[569,-929],[607,-914],[535,-919],[529,-885],[573,-873]])trees.push([x,z,'jacaranda',1+.12*Math.sin(x),.06])
for(const x of [553,561,585,596])for(const z of [-914,-885])trees.push([x,z,'palm',1+.17*Math.cos(x+z),.07])
for(const x of [570.7,583])for(let i=0;i<23;i++){
  if(Math.abs(i-7)<2||Math.abs(i-17)<2)continue
  trees.push([x,-909+i,'hedge',.84,.07,pi/2],[x+(x<575?-1:1),-909+i,'marigold',1+.18*Math.cos(i),.07])
}
for(let i=0;i<25;i++)for(const z of [-921,-877])trees.push([539+i*.88,z,'shrub',.8+.15*Math.cos(i),.06])
for(let i=0;i<22;i++)trees.push([596,-907+i,'rose',.96+.14*Math.cos(i),.07])
const terrace=(r)=>.09+.23*Math.min(6,Math.max(0,Math.floor((r-8)/2)+1))
function floor(x,z){
  if(x>526.3&&x<529.4&&Math.abs(z+898.85)<1.36)return .21*(1+Math.floor((x-526.3)/.45))
  if(x<549.3){
    const r=Math.hypot(x-549.3,z+898.85)
    if(r>=8&&r<=20)return terrace(r)
  }
  for(const [u,v,r,h] of gazebos)if((x-u)**2+(z-v)**2<r*r)return h
  if(x>542.5&&x<546&&Math.abs(z+898.9)<1.31)return .26
  return null
}
function* draw(b,detail){
  function box(x,z,w,d,y,h,col=white,id=50,a=0,top=id){
    const q=rect(x,z,w,d,a)
    for(let i=0;i<4;i++)b.wall(q[i],q[(i+1)%4],y,y+h,col,id,(i%2?d:w)/3,h/3)
    b.flat(q,y+h,col,top,undefined,2)
  }
  function path(x,z,u,v,w,h=.086,id=60){
    b.flat(rect((x+u)/2,(z+v)/2,Math.hypot(x-u,z-v),w,Math.atan2(v-z,u-x)),h,stone,id,undefined,2)
  }
  b.flat(edge,.054,0xbfe3ab,45,ShapeUtils.triangulateShape(edge.map(q=>new Vector2(...q)),[]).flat(),2.5)
  for(const [x,z,l,a] of walls){
    box(x,z,l,.54,0,2.8,cream,51,a)
    if(detail){
      box(x,z,l,.7,2.8,.17,white,52,a)
      box(x,z,l,.62,0,.52,0xb99880,59,a)
      for(let j=0;j<l;j+=6)box(x+(j-l/2)*Math.cos(a),z+(j-l/2)*Math.sin(a),.83,.85,0,3.14,white,51,a)
    }
  }
  for(const [x,z,w,d,h,a] of halls){
    if(detail)yield
    box(x,z,w,d,0,h,cream,51,a,48)
    box(x,z,w+.9,d+.9,h,.32,white,51,a)
    if(!detail)continue
    for(let i=0;i<4;i++){
      const t=a+i*pi/2,l=i%2?d:w,r=i%2?w:d,n=Math.round(l/3.1)
      const pt=(u,v)=>[x+u*Math.cos(t)-(r/2+v)*Math.sin(t),z+u*Math.sin(t)+(r/2+v)*Math.cos(t)]
      for(let j=0;j<n;j++){
        const u=l*((j+.5)/n-.5)
        for(let y=1;y<h-2;y+=5.34){
          b.wall(pt(u-.86,.05),pt(u+.86,.05),y,y+2.93,glass,64,2,3)
          for(const dy of [-.18,2.93])box(...pt(u,.13),2.28,.43,y+dy,.18,white,52,t)
        }
        box(...pt(u-l/n/2,.14),.62,.51,0,h,white,50,t)
      }
      if(h>6)for(const y of [.55,5.55,10.9])box(...pt(0,.1),l+.65,.74,y,.3,white,52,t)
    }
  }
  for(const [x,z,r,h] of gazebos){
    if(detail)yield
    b.lathe(x,z,[[r,0],[r,h],[0,h]],stone,52,detail?40:12)
    b.lathe(x,z,[[0,4.45],[r,4.45],[r,4.45],[r,5.03],[r+.25,5.14],[r+.25,5.35],[r,5.35],[0,5.52]],white,50,detail?48:12)
    if(detail){
      for(let i=0;i<48;i++){
        const a=i*pi/24
        box(x+r*Math.cos(a),z+r*Math.sin(a),.17,.25,4.8,.24,cream,51,a)
      }
      b.lathe(x,z,[[r+.08,4.47],[r+.08,4.61],[r,4.68]],cream,51,48)
    }
  }
  for(const [x,z,h] of pillars){
    if(detail)yield
    b.lathe(x,z,detail?[[.34,0],[.34,.54],[.28,.59],[.31,.69],[.24,.74],[.19,h-.51],[.23,h-.47],[.22,h-.31],[.34,h-.17],[.35,h]]:[[.25,0],[.2,h]],white,50,detail?12:6)
    if(detail)for(const y of [.12,h-.15])box(x,z,.74,.74,y,.16,cream,52)
  }
  for(const x of [590.1,597.7])box(x,-896,.43,29,3.37,.39,white)
  for(const [x,z] of [edge[0],edge.at(-1)]){
    box(x,z,1.16,1.16,0,4.5,white)
    box(x,z,1.49,1.49,4.5,.32,cream,52)
  }
  box(563.21,-870.46,6.5,1.02,3.66,.62,white,50,.264)
  if(!detail)return
  for(let i=0;i<27;i++)box(593.9,-910.3+i*1.1,9.45,.19,3.76,.22,white,51)
  path(563.15,-868,564.7,-924,3.1,.109)
  path(526,-899,564,-898.9,2.52,.085,54)
  for(const x of [572.9,581,588,601])path(x,-923,x,-876,2,.08)
  for(const z of [-923,-913,-902,-892,-882,-876])path(564,z,z===-902||z===-892?573:602,z,2,.102)
  for(const z of [-901,-892])path(581,z,588,z,2,.102)
  // The western semi-circular lawn rises in grass and brick tiers.
  const arc=(r,j)=>[549.3-r*Math.sin(j*pi/48),-898.85+r*Math.cos(j*pi/48)]
  function band(r,R,y,id,col,base){
    for(let j=0;j<48;j++){
      const q=arc(r,j),t=arc(r,j+1)
      b.flat([q,arc(R,j),arc(R,j+1),t],y,col,id,undefined,id===45?2.5:2)
      if(base!=null)b.wall(q,t,base,y,0xe5c5b2,59,1,.22)
    }
  }
  for(let j=0;j<6;j++){
    const r=8+j*2,y=terrace(r)
    band(r,r+.24,y,54,stone,y-.23)
    band(r+.24,r+2,y,45,0xc5e1af)
  }
  for(let j=0;j<48;j++)b.wall(arc(20,j),arc(20,j+1),.05,1.47,cream,53,1,.71)
  for(const side of [-1,1])for(let j=0;j<6;j++)b.wall([549.3,-898.85+side*(8+j*2)],[549.3,-898.85+side*(10+j*2)],.05,terrace(8+j*2),cream,53)
  for(let i=0;i<7;i++)box(526.525+i*.45,-898.85,.45,2.72,0,.21*(i+1),stone,54)
  b.body=waterBody('tank',{depth:.9})
  band(4.45,6.72,.127,44,water)
  for(const r of [4.23,6.72])band(r,r+.22,.19,54,stone,.05)
  box(544.25,-898.9,3.5,2.62,.12,.14,stone,54)
  for(const x of [573.38,580.4])for(const z of [-905,-890]){
    b.lathe(x,z,[[.23,.04],[.23,.25],[.09,.32],[.065,2.18],[.22,2.35]],0x665c51,56,10)
    b.drum(x,z,2.35,.19,.4,0xf4deab,89,.24,10)
    b.lathe(x,z,[[.32,2.75],[.16,2.91],[0,3.04]],0x635950,56,12)
  }
  yield
  if(rich){
    // Concentric stucco mouldings around the open gateway.
    const q=(x,z)=>[563.21+x*.965-z*.261,-870.46+x*.261+z*.965]
    for(let i=0;i<32;i++){
      const pt=(i,r,d)=>[q(r*Math.cos(pi*i/32),d),1.67+r*Math.sin(pi*i/32)]
      for(const [a,c,d,col] of [[2.02,2.19,.52,white],[2.19,2.36,.49,cream],[2.36,2.48,.55,white]]){
        b.quad([pt(i,a,d),pt(i+1,a,d),pt(i+1,c,d),pt(i,c,d)],col,52)
        b.quad([pt(i,a,d),pt(i+1,a,d),pt(i+1,a,-.46),pt(i,a,-.46)],cream,51)
      }
    }
    yield
    for(const k of [-1,1]){
      box(...q(k*2.28,0),.52,1.04,0,1.75,white,52,.264)
      for(const y of [.15,1.55])box(...q(k*2.28,0),.74,1.2,y,.19,cream,52,.264)
      box(...q(k*2.63,.61),.31,.42,2.33,.54,0xffe4a8,89,.264)
      for(const y of [2.26,2.87])box(...q(k*2.63,.61),.42,.56,y,.09,0x55453c,56,.264)
    }
    yield
    for(let i=0;i<32;i++){
      const x=576.9+1.95*Math.cos(i*5.37),z=-904+i*.41
      b.lathe(x,z,[[.26,.164],[0,.164]],i%2?0x68974d:0x438465,45,10)
      if(i%3)continue
      for(let j=0;j<6;j++)b.blob(x+.086*Math.sin(j*pi/3),z+.086*Math.cos(j*pi/3),.21,.055,.07,.058,0xffdadd,51,6)
    }
  }
  yield
  // Long lily basin with projecting round ends.
  for(const side of [-1,1]){
    box(576.9+side*2.81,-897.62,.32,12.1,.06,.26,cream,52)
    for(let i=0;i<24;i++){
      const pt=(r,j)=>[576.9+r*Math.cos(j*pi/24),-897.62+side*(6+r*Math.sin(j*pi/24))]
      b.flat([pt(0,0),pt(2.66,i),pt(2.66,i+1)],.15,water,44,[0,1,2],2)
      b.flat([pt(2.66,i),pt(2.97,i),pt(2.97,i+1),pt(2.66,i+1)],.32,cream,52,undefined,2)
      for(const r of [2.66,2.97])b.wall(pt(r,i),pt(r,i+1),.05,.32,cream,52)
    }
  }
  b.flat(rect(576.9,-897.62,5.32,12),.15,water,44,undefined,2)
  b.lathe(593.8,-895.75,[[1.68,.05],[1.68,.45],[1.45,.45],[1.45,.28]],stone,52,32)
  b.lathe(593.8,-895.75,[[1.45,.3],[0,.3]],water,44,32)
  b.lathe(593.8,-895.75,[[.38,.3],[.17,1.23],[.81,1.47],[.8,1.59],[.1,1.58],[0,1.95]],white,52,24)
  for(const [x,z] of urns)b.lathe(x,z,[[.49,.05],[.49,.2],[.31,.25],[.2,.41],[.24,.54],[.55,.71],[.61,1.08],[.68,1.15],[.67,1.23],[.5,1.23],[.44,1],[0,1]],white,51,18)
  for(const side of [-1,1]){
    const z=-898.85+side*7.9
    for(const y of [.26,1.09])box(555.2,z,11.8,.44,y-.17,.17,white,52)
    for(let i=0;i<26;i++)b.lathe(549.56+i*.44,z,[[.138,.26],[.079,.41],[.133,.53],[.09,.79],[.14,.92]],white,51,7)
    for(const x of [549.6,555.2,560.8]){
      box(x,z,.68,.68,.05,1.19,white)
      box(x,z,.86,.86,1.24,.15,cream,52)
      b.lathe(x,z,[[.28,1.39],[.15,1.67],[.25,1.82],[.19,2],[0,2.14]],white,52,12)
    }
    for(const x of [560.6,565.82]){
      const v=x===560.6?-871.17:-869.76
      if((x-563)*side<0)continue
      b.lathe(x,v,[[.28,4.82],[.4,5.1],[.31,5.34],[0,5.5]],cream,52,16)
      for(let j=0;j<10;j++)box(x-side*.38,v-.22*j,.07,.07,0,3.3,0x574c41,56)
      for(const y of [.44,2.72,3.2])box(x-side*.38,v-1,.11,2.15,y,.11,0x574c41,56)
    }
  }
}
export const gardenOfDreams={name:'Garden of Dreams',ne:'स्वप्न बगैंचा',at:[572,-894],radius:92,ids:[194871302,1017803422],
  solids,trees,floor,draw:withStatues(draw,35000),visitors:[visitor([565,-888],1.7,'photo'),visitor([581,-896],-1.4,'phone')],stops:[[562.9,-867.9,'Tridevi gate'],[563.9,-898.9,'Crescent walk'],[581,-913,'Lily pond']]}
