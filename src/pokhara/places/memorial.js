import {site,rect,frame,white} from './site.js'
import {level,boxes,oblong,lay,flags,person,PI,cos,sin} from './kit.js'
// Dry-stone cairn for the mountaineers who did not come back.
const at=[1206.2,2207.3],a=.42,P=frame(at,a),masts=[[-7,-6],[7,-6],[7,6.4],[-7,6.4]].map(p=>P(...p))
// Leave openings at the two mapped approaches as well as the south entrance.
const walls=[[-3.35,-5.6,5.9,.5],[4.35,-5.6,3.9,.5],[-6.2,-4.05,.5,3.1],[-6.2,2.8,.5,5.6],[6.2,0,.5,11.2],[-4.4,5.6,3.6,.5],[4.4,5.6,3.6,.5]]
export const memorial=site('Mountaineers’ Memorial','पर्वतारोही स्मारक',at,12,[...P(0,6.4),'Memorial'],level(at,(b,near)=>{
  const B=boxes(b,P,a),grey=0xa6bccd
  lay(b,oblong(P,0,0,12.6,11.4),.1,0xcfccc0,54,2)
  // Low wall round the court, open to the paths.
  for(const [u,v,w,d] of walls){B(u,v,w,d,-.4,1,grey,53);B(u,v,w+.12,d+.14,.6,.1,0xd0cec4,54)}
  B(0,0,4,3.4,-.4,1.15,grey,53);B(0,0,4.1,3.5,.75,.08,0xc6c3b7,54)
  B(0,0,2,1.7,.8,2,grey,53);B(0,0,2.5,2.2,2.8,.16,0xb0b9c0,54);B(0,0,2.1,1.8,2.96,.14,0xb0b9c0,54)
  for(let i=0;i<4;i++)B(0,0,1.7-i*.22,1.45-i*.2,3.1+i*.13,.14,grey,53)
  B(0,0,.86,.78,3.6,.62,grey,53);for(let i=0;i<5;i++)B(0,0,1.16-i*.23,1.06-i*.2,4.22+i*.12,.13,0xb0b9c0,53)
  b.blob(...at,4.98,.17,.19,.17,0xb0b9c0,53,8)
  B(0,.88,1.2,.08,1.6,.7,0xd9d7cd,52);if(near)for(let i=0;i<5;i++)B((i%2)*.06,.93,.9-.12*(i%3),.02,1.75+i*.1,.035,0x5b5a55)
  if(!near)return
  // Carved mani stones and broken slate left along the foot.
  for(let i=0;i<11;i++){const t=i*.57+.3,p=P(1.55*cos(t),1.45*sin(t));b.box(...p,.52,.09,.78,.44+.12*(i%3),[0x9c8672,0xa85a3c,0x84847c,0xb8b4a6][i%4],a+t+PI/2,53,53,.8)}
  for(const [i,p] of masts.entries())b.drum(...p,0,.055,5.2,0x8a6a48,30,.035,6)
  for(let i=0;i<4;i++)flags(b,masts[i],5,masts[(i+1)%4],5,1.1);flags(b,masts[0],5.05,P(0,0),5.1,.5);flags(b,masts[2],5.05,P(0,0),5.1,.5)
  for(const [p,c] of [[P(3.4,-3.6),0xe8c33a],[P(4.3,-2.8),0x4f9a4d]]){b.drum(...p,0,.05,7.4,0xcdbb94,30,.03,6);for(let i=0;i<6;i++){const y=1.6+i*.92,w=y=>.12*sin(y*2);b.quad([[[p[0],p[1]+w(y)],y],[[p[0]+.6,p[1]+.2+w(y)],y],[[p[0]+.6,p[1]+.2+w(y+.92)],y+.92],[[p[0],p[1]+w(y+.92)],y+.92]],c,50)}}
}),{solids:[rect(at,4,3.4,a),...walls.map(([u,v,w,d])=>rect(P(u,v),w,d,a))],
  trees:[...[-1,1].flatMap(s=>[[...P(s*3.6,3.6),'shrub',.9,.1],[...P(s*4.8,-4.4),'shrub',1,.1]]),[...P(-9.6,-6),'bamboo',.5,0]],
  visitors:[person(P(-1.2,3.4),PI-a,'photo'),person(P(1.3,3.8),PI-a,'listen')]})
