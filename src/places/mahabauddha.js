// The south-east passage is way 439041647. OSM puts the shrine node on
// one corner of a narrow generic building, across the foot of the tower.
import {withStatues} from '../statues.js'
import {statue,lean,rafter} from './lean.js'
import {life,layers,someone,level,some,umber,soot,oldGold} from './bhaktapur-life.js'
import {court,torana,signs,stone,brick,wood,gold} from './bhaktapur-craft.js'
const site=court(1788.8,4098.1,-.875),{p,block,frame,steps,solids,floor}=site
// Baked clay: rain keeps the tower red, lamp smoke has blackened the foot.
const fired=0xa35c4b,clay=0xb0705f,low=0x74443a,shade=0x5f352c,deep=0x2c1814,sand=0xb7a084,brass=0xb7824f
block(0,0,6.55,6.55);block(0,5.05,.8,.8)
steps.push([0,1,15,18,.083,stone,54],[0,0,9.26,9.26,.26,0xcac3b8,54],[0,0,8.58,8.58,.45,brick,59],
  [0,0,7.96,7.96,.63,stone,54],[-1,15.5,2.9,11,.078,brick,36])
// The court closes over the lane at first-storey height.
const wings=[[-8.2,-.5,3.3,14,11.4],[8.3,-.5,3.5,14,13.9],[0,-8.7,13.1,3,10],[4.4,8,8,3,11.4],[-4.45,7.05,4.1,1.1,9.7]]
for(const w of wings)block(...w)
function* draw(b,near){
  const {box,masonry}=site.tools(b,near)
  for(const [x,z,w,d,h] of wings){
    masonry(x,z,w,d,.01,h,brick,59,48)
    const long=d>w,f=frame(x,z,long?Math.sign(x)*Math.PI/2:z<0?0:Math.PI),l=long?d:w,v=(long?w:d)/2
    if(!near)continue
    const back=frame(x,z,f.a-p.a+Math.PI)
    box(f,0,0,l+.2,v*2+.24,h,.22,stone,48)
    for(let y=0;y<h-2;y+=3.08){
      b.wall(back(-l/2,v+.03),back(l/2,v+.03),y+.03,y+2.92,0xddbaa7,y?4:0,Math.ceil(l/3.1),1)
      box(back,0,v,l,.33,y+2.91,.14,wood,30)
      const n=Math.ceil(l/2.95)
      for(let i=0;i<n;i++){
        const u=l*((i+.5)/n-.5)
        box(f,u,v,l/n-.41,.19,y+(y?.82:.13),y?1.71:2.35,wood,y?29:31)
        for(const a of signs)box(f,u+a*(l/n-.36)/2,v+.09,.11,.16,y+(y?.74:.12),y?1.83:2.46,wood,27)
      }
      box(f,0,v,l+.08,.53,y+2.57,.19,wood,30)
      box(f,0,v+.18,l,.27,y+2.75,.09,stone,53)
    }
    yield
  }
  masonry(-1,7.5,3.05,2,2.67,7,brick,59)
  if(near){
    box(p,-1,8.55,1.76,.26,3.2,1.8,wood,29)
    torana(b,p,-1,5,8.73,2,{steps:10})
    for(const s of signs)box(p,-1+s*1.34,8.52,.19,.23,.08,2.65,wood,27)
    box(p,-1,8.5,3.1,.46,2.51,.3,wood,27)
    box(p,-1,8.72,.13,.08,5.76,3.51,gold,56)
  }
  // The tower is a cliff of baked tiles, and nearly every tile is a niche
  // with a Buddha in it. Low rows are modelled; high ones keep the hood, the
  // lap and the head, which is all the street sees of them.
  const l=level()
  const put=(f,x,z,y,w,h)=>(i,j,k)=>[f(x+i*w,z+k),y+j*h]
  function niche(f,x,z,y,w,h,tone){
    const q=put(f,x,z,y,w,h),Q=(c,id,...v)=>b.quad(v.map(a=>q(...a)),c,id),lit=tone+0x1c1410
    Q(deep,50,[-.34,.1,.008],[.34,.1,.008],[.3,.8,.008],[-.3,.8,.008])
    for(const s of signs){
      Q(tone,50,[s*.47,.08,.06],[s*.31,.08,.06],[s*.31,.62,.06],[s*.47,.62,.06])
      if(l>1)Q(shade,50,[s*.31,.08,.06],[s*.31,.08,.008],[s*.31,.62,.008],[s*.31,.62,.06])
      Q(tone,50,[s*.5,.6,.075],[s*.29,.6,.075],[s*.2,.76,.075],[s*.42,.84,.055])
      Q(tone,50,[s*.42,.84,.055],[s*.2,.76,.075],[0,.86,.08],[0,1.02,.045])
    }
    // The figure keeps its own proportions however tall the niche is:
    // lotus seat, crossed legs, sloping shoulders, head before a halo.
    const u=Math.min(w*1.02,h*.6),b0=y+h*.1,seat=Math.max(.1*u,h*.68-u),F=(c,...v)=>b.quad(v.map(([i,j,k])=>[f(x+i*u,z+k),b0+(j<0?0:seat+j*u)]),c,50)
    F(shade,[-.22,-1,.08],[.22,-1,.08],[.3,0,.09],[-.3,0,.09])
    for(const s of signs){
      F(lit,[0,0,.125],[s*.34,.02,.07],[s*.26,.15,.05],[0,.14,.11])
      F(tone,[0,.14,.085],[s*.13,.14,.04],[s*.2,.45,.035],[0,.52,.08])
      if(l)F(tone,[s*.15,.44,.05],[s*.21,.42,.03],[s*.25,.18,.04],[s*.14,.1,.075])
      if(l>1)F(shade,[0,.42,.022],[s*.22,.55,.022],[s*.16,.82,.022],[0,.92,.022])
      F(lit,[0,.5,.085],[s*.07,.52,.06],[s*.105,.65,.05],[0,.65,.095]);F(lit,[0,.65,.095],[s*.105,.65,.05],[s*.05,.77,.05],[0,.85,.06])
    }
    Q(tone,50,[-.5,.02,.1],[.5,.02,.1],[.46,.12,.06],[-.46,.12,.06])
  }
  function tile(f,x,z,y,w,h,tone){
    const q=put(f,x,z,y,w,h),Q=(c,id,...v)=>b.quad(v.map(a=>q(...a)),c,id)
    Q(deep,50,[-.38,.06,.012],[.38,.06,.012],[.3,.78,.012],[-.3,.78,.012])
    if(l)for(const s of signs)Q(tone,50,[s*.52,.56,.03],[s*.28,.56,.075],[0,.8,.09],[0,1.02,.03])
    else Q(tone,50,[-.45,.62,.05],[.45,.62,.05],[.1,1,.05],[-.1,1,.05])
    for(const s of l>1?signs:[])Q(tone,50,[0,.08,.12],[s*.29,.08,.07],[s*.13,.42,.06],[0,.5,.1])
    if(l<2)Q(tone,50,[-.29,.08,.09],[.29,.08,.09],[.13,.46,.08],[-.13,.46,.08])
    Q(tone,50,[-.075,.46,.1],[.075,.46,.1],[.06,.68,.1],[-.06,.68,.1])
  }
  // A string course of little hanging tiles.
  function dentils(f,w,z,y,step,h,tone){
    const n=some(Math.round(w/step),.7,.45)
    for(let i=0;i<n;i++){const u=w*((i+.5)/n-.5),e=w/n*.38;b.quad([[f(u-e*.55,z+.02),y-h],[f(u+e*.55,z+.02),y-h],[f(u+e,z+.045),y],[f(u-e,z+.045),y]],tone,50)}
  }
  const ring=(w,y,h,col,id=50)=>masonry(0,0,w,w,y,h,col,id)
  masonry(0,0,6.5,6.5,.63,3.3,clay,59)
  masonry(0,0,4.24,4.24,4.2,2.7,clay,59)
  ring(7.62,3.6,.17,0x8d8a76,53);ring(6.36,3.77,.5,low,59);ring(4.95,6.6,.17,fired);ring(3.86,6.9,1.1,clay,59)
  if(near){
    for(const [w,y,h,c] of [[7.0,.63,.13,low],[6.82,.76,.07,shade],[6.9,.83,.12,fired],[6.66,.95,.1,low],
      [6.62,1.96,.12,low],[6.62,2.94,.09,low],[6.78,3.03,.1,fired],[6.98,3.13,.11,shade],[7.2,3.24,.11,fired],[7.4,3.35,.11,low],[7.52,3.46,.14,shade],
      [6.52,4.22,.09,fired],[4.6,4.31,.12,fired],[4.4,4.43,.09,shade],[4.4,5.44,.1,fired],[4.42,6.38,.1,low],[4.68,6.48,.12,shade],[4.72,6.77,.13,0x8d8a76],
      [4.02,6.96,.09,fired],[4.04,7.86,.1,fired],[4.2,7.96,.09,shade]])ring(w,y,h,c)
  }
  yield
  for(let j=0;j<4;j++){
    const f=frame(0,0,j*Math.PI/2),tones=[0xa05646,0x8e4a3c,0x96503f]
    if(near){
      // Ground storey: two rows of niches in threes; the east front gives
      // its middle to a pillared porch, the other sides have a stone door.
      const from=j?.86:1.66,cols=j?6:4,step=(3.17-from)/cols
      for(const s of signs){
        for(let k=0;k<2;k++)for(let i=0;i<cols;i++)niche(f,s*(from+step*(i+.5)),3.25,k?2.12:1.12,step*.93,.8,j?tones[(i+k+j)%3]:[0x6f3d33,0x7a4236][(i+k)%2])
        yield
      }
      dentils(f,6.5,3.31,2.12,.21,.1,fired);dentils(f,7,3.5,3.24,.24,.1,fired);dentils(f,7.4,3.7,3.46,.28,.1,0xa05646)
      if(j){
        box(f,0,3.27,1.0,.07,1.0,1.62,0x120d0b,31)
        for(const s of signs){box(f,s*.55,3.33,.17,.22,1,1.66,sand,53);box(f,s*.72,3.31,.13,.16,1,1.6,fired,27)}
        box(f,0,3.35,1.5,.26,2.6,.14,sand,53);torana(b,f,0,2.72,3.55,1.5,{gilt:false,steps:9})
        for(let q=0;q<3;q++)box(f,0,3.55+.18*q,1.3-.12*q,.2,.63,.3-.1*q,low,53)
      }else{
        box(f,0,3.265,3.1,.05,.95,2.1,0x15100e,31)
        for(const u of [-1.5,-.56,.56,1.5]){
          box(f,u,3.66,.27,.27,.63,.18,soot,53);b.drum(...f(u,3.66),.81,.09,1.5,0x352a26,27,.08,8)
          for(const h of [1.2,1.8])b.drum(...f(u,3.66),h,.115,.07,0x352a26,27,.115,8)
          box(f,u,3.66,.42,.24,2.3,.17,0x3b2f2a,27);box(f,u,3.66,.24,.3,2.18,.13,0x3b2f2a,27)
        }
        box(f,0,3.66,3.4,.26,2.47,.2,0x352a26,27)
        for(const u of [-1.03,0,1.03])for(const s of signs)b.quad([[f(u,3.7),2.48],[f(u+s*.38,3.7),2.22],[f(u+s*.46,3.7),2.22],[f(u+s*.46,3.7),2.48]],0x352a26,27)
        yield
        statue(b,'buddha',f(0,3.42),1.02,f.a,.74,gold,56,0)
        box(f,0,3.42,.62,.24,.63,.39,0x5a463a,27)
        yield
      }
      // The frieze under the terrace: a row of small arches.
      for(let i=0;i<14;i++)tile(f,-2.9+i*5.8/13,3.18,3.8,.4,.4,tones[i%3])
      yield
      // Second storey: pairs of niches beside a niche framed in pale stone.
      for(const s of signs)for(let k=0;k<2;k++)for(let i=0;i<2;i++)niche(f,s*(1.02+.56*i),2.12,k?5.56:4.55,.5,.8,tones[(i+k+j)%3])
      box(f,0,2.16,.72,.06,4.6,1.05,0x17110f,31)
      for(const s of signs)box(f,s*.45,2.24,.18,.26,4.5,1.2,sand,53)
      box(f,0,2.26,1.22,.3,5.68,.13,sand,53);box(f,0,2.26,1.2,.32,4.44,.1,sand,53)
      torana(b,f,0,5.8,2.38,1.05,{gilt:false,steps:8})
      dentils(f,4.6,2.36,6.6,.23,.09,fired);dentils(f,4.1,2.02,7.96,.2,.08,fired)
      yield
      // Standing figures carry the tower.
      for(let i=0;i<9;i++){
        const u=-1.68+i*.42,c=tones[i%3]
        b.quad([[f(u-.19,1.94),7.07],[f(u+.19,1.94),7.07],[f(u+.19,1.94),7.84],[f(u-.19,1.94),7.84]],deep,50)
        for(const s of signs){
          b.quad([[f(u,2.02),7.07],[f(u+s*.11,1.98),7.07],[f(u+s*.07,1.98),7.4],[f(u,2.03),7.4]],c,50)
          b.quad([[f(u,2.03),7.38],[f(u+s*.12,1.97),7.42],[f(u+s*.11,1.97),7.6],[f(u,2.03),7.64]],c,50)
          b.quad([[f(u+s*.16,1.99),7.05],[f(u+s*.21,1.99),7.05],[f(u+s*.21,1.99),7.86],[f(u+s*.16,1.99),7.86]],fired,50)
        }
        b.quad([[f(u-.05,2.02),7.62],[f(u+.05,2.02),7.62],[f(u+.04,2.01),7.76],[f(u-.04,2.01),7.76]],c,50)
      }
      yield
    }
    // The tall tower: sixteen receding rows, a stepped middle bay and thin
    // whitewashed ribs that run straight up to the crown.
    const R=y=>{const t=(y-8.05)/7.5;return 1.84-.52*t-.42*t*t*t}
    for(let k=0;k<16;k++){
      const y=8.05+k*.47,r=R(y),r1=R(y+.47)
      if(!j&&(near||k%4===0)){const q=near?1:4,e=R(y+.47*q);box(p,0,0,2*r-.08,2*r-.08,y,.47*q,clay,59,53,(e-.04)/(r-.04));if(near)box(p,0,0,2*r+.06,2*r+.06,y,.075,k%2?fired:low,50,50)}
      if(!near)continue
      const bay=.31*r,n=k<9?3:2,w=(r-bay)/n
      for(const s of signs)for(let i=0;i<n;i++)tile(f,s*(bay+w*(i+.5)),r-.045,y+.075,w*.9,.4,tones[(i+k*2+j)%3])
      box(f,0,r-.02,2*bay,.16,y,.47,k%2?fired:clay,50,50,.98)
      if(k%5!==1&&k%5!==2)tile(f,0,r+.062,y+.05,bay*1.1,.41,tones[k%3])
      if(k%4===3)yield
    }
    if(near){
      for(const y of [8.5,10.85,13.2]){
        const r=R(y)+.07,w=.5*R(y)/1.7
        box(f,0,r,w*1.1,.07,y,.78,0x17110f,31)
        for(const s of signs)box(f,s*w*.62,r+.06,.09,.17,y,.8,y<9?sand:fired,53)
        torana(b,f,0,y+.79,r+.16,w*1.6,{gilt:false,steps:7})
      }
      for(const s of signs)for(const c of [.335,.985])for(let k=0;k<some(5,.8,.6);k++){
        const m=some(5,.8,.6),y=8.15+7.35*k/m,Y=8.15+7.35*(k+1)/m,r=R(y),q=R(Y),e=.032
        b.quad([[f(s*c*r-e,r+.075),y],[f(s*c*r+e,r+.075),y],[f(s*c*q+e,q+.075),Y],[f(s*c*q-e,q+.075),Y]],0xe4ddcf,51)
      }
      dentils(f,1.9,1,15.72,.2,.1,fired)
    }
    // Corner turrets are small copies of the whole.
    const q=f(2.62,2.62)
    const T=(w,y,h,c,id=50,k=1)=>b.box(...q,w,w,y,h,c,p.a,id,id,k)
    T(1.02,4.24,.16,fired);T(.84,4.4,.62,clay,59);T(1,5.02,.1,fired);T(.8,5.12,1.36,clay,59,.72)
    if(near){
      T(.94,4.92,.1,shade);T(.7,6.48,.09,fired)
      for(let i=0;i<4;i++){
        const a=p.a+i*Math.PI/2,C=Math.cos(a),S=Math.sin(a),g=(u,v)=>[q[0]+u*C-v*S,q[1]+u*S+v*C]
        niche(g,0,.42,4.42,.44,.52,tones[i%3])
        for(let k=0;k<3;k++){const v=.4-.036*k*1.02;for(const s of signs)tile(g,s*.17*(1-.09*k),v-.02,5.16+.43*k,.3*(1-.09*k),.4,tones[(k+i)%3])}
        b.quad([[g(-.02,.425),5.12],[g(.02,.425),5.12],[g(.016,.32),6.48],[g(-.016,.32),6.48]],0xe4ddcf,51)
      }
      yield
    }
    b.lathe(...q,[[.27,6.56],[.31,6.68],[.25,6.84],[.1,6.92]],0xddd6c8,51,near?14:8)
    b.lathe(...q,[[.11,6.9],[.13,7.0],[.06,7.08],[.08,7.2],[0,7.5]],gold,56,near?10:5)
    yield
  }
  masonry(0,0,2.05,2.05,15.57,.13,fired,50);masonry(0,0,1.5,1.5,15.7,.2,clay,59)
  b.lathe(...p(0,0),[[.7,15.88],[.98,15.98],[1.02,16.12],[.86,16.3],[.5,16.38]],fired,50,near?24:10)
  if(near)for(let i=0;i<16;i++){const a=i*Math.PI/8,P=(r,d)=>p(r*Math.cos(a+d),r*Math.sin(a+d));b.quad([[P(1,-.05),15.98],[P(1,.05),15.98],[P(.9,.05),16.31],[P(.9,-.05),16.31]],shade,50)}
  b.lathe(...p(0,0),[[.46,16.36],[.52,16.5],[.36,16.72],[.2,16.8]],0xc9b9a4,51,near?20:8)
  b.lathe(...p(0,0),[[.24,16.78],[.3,16.9],[.16,17.0],[.21,17.14],[.13,17.3],[.05,17.42],[.09,17.52],[0,17.95]],gold,56,near?16:8)
}
export const mahabauddha={name:'Mahabauddha Temple',ne:'महाबुद्ध मन्दिर',at:p(0,0),radius:23,ids:[643344180],
  stops:[[...p(-1,15),'Temple passage']],solids,floor,draw:withStatues(lean(draw),44000),trees:signs.map(s=>[...p(s*2.91,4.13),'marigold',.83,.45])}

// ---- The narrow court: oil lamps, metal workers' shelves, flags, plants.
function* courtLife(b){
  for(let j=0;j<4;j++){const l=life(b,frame(0,0,j*Math.PI/2));l.altar(0,3.98,.64,1.4,j+2);l.garland(0,3.6,2.7,.6,j);l.wear(0,4.65,8,.02,.22,12);for(const s of signs){l.lamps(s*2.4,4.12,.46,5);l.blot(s*2.4,4.15,.47,.45,soot,j);l.tuft(s*4.4,4.4,.28,.7,j)}yield}
  // Thunderbolt on its lotus stone before the porch.
  const V=p(0,5.05),dark=0x4a4542;b.lathe(...V,[[.46,.08],[.46,.2],[.36,.26],[.43,.4],[.45,.55],[.33,.66],[.39,.76],[.38,.9],[0,.91]],dark,53,20)
  b.beam(p(-.3,5.05),p(.3,5.05),1.06,1.06,.06,oldGold,56);b.blob(...V,1.06,.075,.075,.075,oldGold,56,10)
  for(const s of signs)for(let i=0;i<4;i++){const a=i*Math.PI/2,P=(u,r)=>[p(s*u,5.05+r*Math.cos(a)),1.06+r*Math.sin(a)];for(const [u,r,v,q] of [[.08,.02,.17,.12],[.17,.12,.3,.1],[.3,.1,.36,.01]]){const A=P(u,r),B=P(v,q);b.beam(A[0],B[0],A[1],B[1],.026,oldGold,56)}}
  for(let j=0;j<4;j++){const f=frame(0,0,j*Math.PI/2);for(const s of signs){b.beam(f(s*1.2,4.46),f(s*4.4,4.46),.8,.8,.05,umber,30);for(const u of [1.25,2.8,4.35])b.box(...f(s*u,4.46),.07,.07,.26,.54,umber,f.a,30,30);for(let i=0;i<some(9,.7,.5);i++){const q=f(s*(1.4+i*.35),4.46);b.lathe(...q,[[.025,.82],[.055,.88],[.05,.9],[0,.885]],0xb98a3c,56,6);if((i+j)%3===0)b.drum(...q,.89,.014,.05,0xffc650,89,0,4)}}yield}
  const l=life(b,frame(0,0));l.belfry(-3.3,5.4,.09,1.7,.95);l.birds(2,6,.09,5,1,3)
}
function* shops(b){
  for(const s of signs){
    const l=life(b,frame(s*6.5,-.5,s*Math.PI/2))
    l.sign(-3.6,.42,2.5,s<0?'PATAN STATUES':'BUDDHA CRAFT',{k:.04,back:s<0?0x5a2a22:0x274a63});l.sign(3.4,.42,2.5,s<0?'METAL ART':'THANGKA',{k:.04,back:0x3a4a34})
    for(const x of [-3.6,3.4])for(let k=0;k<3;k++){l.box(x,.3+k*.26,2.3,.27,.09,1.1-k*.33,umber,30);for(let i=0;i<7;i++){const u=x-.96+i*.32;(i+k)%3===2?l.pot(u,.3+k*.26,1.19-k*.33,.07,.12,brass,56,8):l.deity(u,.3+k*.26,1.19-k*.33,.32+.07*(i%2),i%3?oldGold:0x7a6448,56,2)}if(k%2)yield}
    for(let k=0;k<4;k++)l.planter(-6+k*4,.35,.09,1,k)
  }
  const l=life(b,frame(0,0));l.cable(-6.4,-3,9,6.4,5,8.6,1.4,16,2);l.cable(-6.4,5,7.6,6.4,-3,7.9,1.2,16,2);l.cable(-6,6.3,3.1,6,6.3,3.2,.3,14,1);yield
  const m=life(b,frame(-1,8.6));m.sign(0,.2,2.95,'MAHABAUDDHA',{k:.045,back:0x6a2a22});m.notice(-2.2,2.4,.08);m.motorbike(-2.6,4.6,.04,2);m.slippers(1.6,.4,.09,4)
}
layers(mahabauddha,[[p(0,0),6,9,courtLife],[p(0,0),7,7,shops]])
mahabauddha.visitors=[someone(p,1.35,5.6,'offer',{turn:Math.PI}),someone(p,-4.9,1.8,'call',{turn:Math.PI/2}),someone(p,4.9,-3.4,'call',{turn:-Math.PI/2}),someone(p,-5,-4.6,'photo',{turn:2.4}),...[-2.6,2.7].map((u,i)=>someone(frame(0,4.68),u,0,i?'read':'tea',{seat:.2,level:.08}))]
