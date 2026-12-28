import {statue} from '../statues.js'
import {court,place,tower,column,stone,ash,wood,lightWood,gold,goldBright,brick,signs,tile,pinnacle} from './bhaktapur-craft.js'
// West-facing portico at the end of Tachapal. Bhimsen stands on the
// north edge across the diagonal road. The museum's court opens south.
const d=court(12463.05,3603.64,1.596),bh=court(12410,3594.65,.023),m=court(12479.86,3613.56,-.028)
d.block(0,-1.6,7.2,9.8)
for(const u of signs)d.block(2.34*u,7.24,1.24,1.2)
d.block(0,16,1.53,1.53)
bh.block(0,0,3.7,5.92)
m.block(0,0,18.3,7.1)
for(const a of signs)m.block(a*6.4,8.19,5.42,9.36)
for(let i=0;i<6;i++)d.steps.push([0,.21,12.2-i*.53,17.63-i*.53,.31+i*.212,stone,54])
d.steps.push([0,0,21,56,.079,0xe2c4ac,36])
bh.steps.push([0,0,4.8,6.7,.3,stone,54])
function* draw(b,near){
  const t=d.tools(b,near)
  yield* tower(b,near,d,t,1.37,[[7.2,13.6,5.7,2.14,2.58],[5.04,10.3,9.97,2,1.91],[3.78,7.54,13.97,2.03,.17]])
  t.masonry(0,-5,7.2,3,1.37,4.37,brick,59)
  t.roof(0,5.41,7.88,6.76,5.18,1.47,.11,0,58,tile)
  for(const a of signs){
    t.masonry(a*2.34,7.24,1.32,1.34,1.35,.44,stone,53)
    if(near){
      // Carved stone lions guard the stair like the Malla temple guardians.
      statue(b,a<0?'singha':'singhini',d.p(a*2.34,7.24),1.79,d.p.a,.86,ash,53,1)
      for(const v of [4.74,7.37]){
        t.box(d.p,a*3.21,v,.3,.32,1.37,3.89,wood,27)
        t.box(d.p,a*3.21,v,.54,.51,4.62,.42,wood,30)
      }
      t.lamp(a*1.36,6.7,1.37)
    }
  }
  column(b,near,d,0,16,7.13,false)
  yield
  yield* tower(b,near,bh,bh.tools(b,near),.3,[[3.7,7.6,4.3,1.53,1.46],[2.87,5.6,7.54,1.42,.15]])
}
export const dattatreya=place('Dattatreya Square','दत्तात्रय चोक',d.p(0,14),48,[1154516433,1156603542],[d,bh],[[...d.p(0,22),'Garuda column'],[12413,3601,'Bhimsen Temple']],draw)
function* museum(b,near){
  const {box,masonry,roof}=m.tools(b,near)
  for(const [x,z,w,h] of [[0,0,18.3,7.1],[-6.4,8.19,5.42,9.36],[6.4,8.19,5.42,9.36]]){
    masonry(x,z,w,h,.06,9.45,brick,59)
    roof(x,z,w+1.97,h+1.97,9.51,1.86,.14,0,58,tile)
    if(!near)continue
    for(let j=0;j<4;j++){
      const f=m.frame(x,z,j*Math.PI/2),L=j%2?h:w,D=(j%2?w:h)/2
      for(const y of [.27,3.15,6.24,8.99])box(f,0,D,L+.16,.24,y,.22,wood,30)
      const n=Math.ceil(L/3)
      for(let i=0;i<n;i++){
        const u=L*((i+.5)/n-.5)
        for(const y of [1,4.02,6.89]){
          if(!x&&j===2&&Math.abs(u)<2.6&&y===4.02)continue
          box(f,u,D,1.6,.26,y,1.48,wood,29)
          box(f,u,D+.13,1.95,.28,y+1.43,.24,wood,27)
        }
        b.beam(f(u,D),f(u,D+.91),8.14,9.57,.17,wood,27)
      }
    }
    yield
  }
  if(!near)return
  // The Peacock Window: a pierced circular fan with a standing peacock,
  // flanked by carved posts, beaded jambs and a deep lobed cornice.
  const f=m.frame(0,0,Math.PI)
  const bx=(u,v,w,d,y,h,c,id=40,top=id)=>b.box(...f(u,v),w,d,y,h,c,f.a,id,top)
  const w1=0xffe4c4,w2=0xe9c096,dark=0x352822
  // stepped sill with corbels
  bx(0,3.78,3.56,.42,3.34,.13,0xd8ad80,30)
  bx(0,3.74,3.3,.36,3.46,.25,w1,27)
  bx(0,3.86,3.06,.22,3.7,.09,w2,30)
  for(const q of [-1,0,1])b.blob(...f(q*1.08,3.82),3.34,.28,.24,.24,w1,27,7)
  for(const a of signs){
    b.beam(f(a*1.62,3.6),f(a*1.34,3.96),3.12,3.44,.17,w1,27)
    b.blob(...f(a*1.48,3.94),3.36,.2,.18,.17,w2,27,6)
  }
  // dark opening backdrop
  bx(0,3.62,2.56,.1,3.74,2.44,dark,30)
  // outer circular frame and inner rim
  const cy=5.03,cz=3.8
  for(let i=0;i<16;i++){
    const a0=Math.PI*2*i/16,a1=Math.PI*2*(i+1)/16
    const P=(a,r)=>[Math.cos(a)*r,cy+Math.sin(a)*r]
    const O0=P(a0,1.06),O1=P(a1,1.06),I0=P(a0,.88),I1=P(a1,.88)
    b.quad([[f(O0[0],cz+.02),O0[1]],[f(O1[0],cz+.02),O1[1]],[f(I1[0],cz+.02),I1[1]],[f(I0[0],cz+.02),I0[1]]],w1,27,1,.6)
    b.beam(f(O0[0],cz+.03),f(O1[0],cz+.03),O0[1]+.065,O1[1]+.065,.13,0xe9c79f,30)
    b.beam(f(I0[0],cz+.04),f(I1[0],cz+.04),I0[1]+.045,I1[1]+.045,.09,w2,30)
    if(i%2===0)b.blob(...f(O0[0]*.97,cz+.1),cy+(O0[1]-cy)*.97,.05,.05,.04,0xe6bd92,27,6,f.a)
  }
  // radiating pierced feathers, all of one dark timber
  const hubY=4.38
  for(let i=0;i<11;i++){
    const a=(-34+248*i/10)*Math.PI/180
    const tx=Math.cos(a)*.84,ty=cy+Math.sin(a)*.84
    b.beam(f(0,cz+.06),f(tx,cz+.06),hubY,ty,.075,0xf0c99e,30)
    const ex=Math.cos(a)*.67,ey=cy+Math.sin(a)*.67
    b.blob(...f(ex,cz+.11),ey,.08,.1,.035,i%2?0xe6bd92:0xd9ab80,27,7,f.a)
    b.blob(...f(ex,cz+.17),ey,.036,.046,.024,0x9a6c4a,30,6,f.a)
  }
  // peacock: body, folded wings, long neck, crest and beak
  const teal=0xe2b78c,blue=0xf0c89e,wing=0xc99a70
  b.blob(...f(0,3.95),4.52,.19,.28,.14,teal,30,9,f.a)
  for(const a of signs)b.blob(...f(a*.15,4.04),4.5,.1,.2,.07,wing,30,7,f.a)
  b.blob(...f(0,4.02),4.72,.075,.14,.065,blue,30,7,f.a)
  b.blob(...f(0,4.05),4.86,.062,.105,.058,blue,30,7,f.a)
  b.blob(...f(0,4.06),4.97,.054,.085,.054,teal,30,7,f.a)
  b.blob(...f(0,4.1),5.05,.065,.066,.066,blue,30,7,f.a)
  b.blob(...f(0,4.2),5.03,.032,.03,.065,0xe6bd92,30,5,f.a)
  for(const q of [-1,0,1])b.blob(...f(q*.05,4.09),5.14,q? .04:.05,.062,.034,0xe6bd92,30,5,f.a)
  for(const a of signs){
    b.beam(f(a*.07,3.86),f(a*.09,3.86),4.34,4.03,.035,0xc99a70,30)
    b.blob(...f(a*.11,3.9),4.04,.1,.04,.065,0xc99a70,30,6,f.a)
  }
  // corner foliage
  for(const a of signs)for(const y of [3.92,6.05])
    b.blob(...f(a*1.08,y===3.92?3.82:3.86),y,.17,.3,.09,y===3.92?w2:w1,27,6,f.a)
  // carved side pilasters and bead rows
  bx(0,3.94,2.92,.3,6.16,.22,0xd9b288,30)
  for(const a of signs){
    bx(a*1.42,3.93,.27,.34,3.72,2.52,w1,27)
    bx(a*1.42,3.99,.35,.34,3.56,.2,w2,27)
    bx(a*1.42,3.99,.35,.34,6.08,.2,w2,27)
    bx(a*1.42,4.0,.2,.22,3.77,2.48,0xeac49a,30)
    for(let j=0;j<7;j++){
      const y=3.97+j*.33
      b.blob(...f(a*1.2,3.98),y,.042,.05,.035,0xe6bd8f,27,6,f.a)
    }
    // scroll brackets under the eave
    b.beam(f(a*1.68,3.66),f(a*1.76,4.12),5.98,6.36,.15,w1,27)
    b.blob(...f(a*1.86,4.2),6.38,.15,.16,.13,w2,27,6,f.a)
  }
  // deep carved lintel and lobed projecting eave
  bx(0,3.94,3.05,.38,6.18,.25,0xd6ae84,30)
  bx(0,4.03,3.34,.44,6.4,.18,0xf0c898,30)
  bx(0,4.1,3.5,.52,6.55,.08,0xe0b488,30)
  bx(0,4.12,3.66,.66,6.6,.16,w1,27)
  bx(0,4.16,3.86,.76,6.72,.12,0xe3b98c,30)
  for(let i=0;i<7;i++){
    const x=-1.56+i*.52
    bx(x,4.46,.17,.16,6.4,.2,i%2?w1:w2,27)
    b.blob(...f(x,4.55),6.36,.065,.09,.065,0xe0b488,27,6,f.a)
  }
  for(const q of [-1,1])bx(q*1.62,4.18,.18,.3,6.3,.42,w1,27)
  // small carved medallions on the sill face
  for(const q of [-1,0,1])b.blob(...f(q*1.06,4.05),3.58,.12,.12,.04,0xe6bd84,27,5,f.a)
}
export const pujariMath=place('Pujari Math','पुजारी मठ',m.p(0,0),23,[1154516435],[m],[[12480,3603,'Peacock Window']],museum)
