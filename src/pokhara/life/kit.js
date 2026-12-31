// Things that move or stand about with the people of src/pokhara/life/: boats, wings, birds, mules,
// stalls. Built once near the middle of the map with the city's own Batch and drawn as instances
// with the city's own shader. +z is forward, y from the ground or the water.
import {BufferGeometry,InstancedBufferAttribute,InstancedMesh,InterleavedBuffer,InterleavedBufferAttribute,ShaderMaterial,DynamicDrawUsage} from 'three'
import {cityMaterial} from '../../quality-shaders.js'
import {Batch} from '../../batch.js'
import {LENS} from '../../lens.js'
import {canopy} from '../activity-models.js'
import {frame,craft,signs,tau,hash,dim,rod,boat,board,stool,buffalo,catchOf,offering,clothes,bamboo,parasol} from '../places/lakeside-kit.js'
const O=frame(0,0,0),{sin,cos,PI}=Math
const ball=(b,x,y,z,w,h,d,c,n=8,id=50)=>b.blob(x,z,y,w,h,d,c,id,n)
const limb=(b,p,q,r,c,s=r,n=6,id=50)=>rod(b,[p[0],p[2]],p[1],[q[0],q[2]],q[1],r,c,id,s,n)
// The tandem wing of src/pokhara/activity-models.js in other cloth.
const wings=[[0xf2ede0,0x2a7fc0,0x1d5f9a,0xe6c832],[0xe9e23c,0x3f9a58,0x2c7a48,0xf2ede0],[0xf2ede0,0xd8452f,0xb8352a,0x2b3a5a]]
const dyed=(b,c,make)=>{
  const quad=b.quad,map={0xffb326:c[0],0xea632e:c[1],0xd33c2c:c[2],0xbb4225:dim(c[1],.8)}
  b.quad=(p,k,...r)=>Batch.prototype.quad.call(b,p,map[k]??k,...r)
  try{make(b)}finally{b.quad=quad}
}
// A soaring bird of one metre half span, seen from below as often as from above.
function soar(b,c,under,finger=.16){
  ball(b,0,0,.02,.09,.075,.3,c,8);ball(b,0,.02,.34,.05,.05,.1,under,6);b.quad([[[-.05,-.24],0],[[.05,-.24],0],[[.15,-.52],.01],[[-.15,-.52],.01]],c,50)
  for(const s of signs){
    const at=(u,v)=>[[s*(.06+u),.19-.16*u*u+v],.03+.17*u*u]
    for(let i=0;i<6;i++){const u=i/6,w=(i+1)/6;b.quad([at(u,0),at(w,0),at(w,-.33+.06*w),at(u,-.33+.06*u)],i<1?under:c,50)}
    // Spread fingers at the tip.
    for(let i=0;i<5;i++){const v=-.05*i;b.quad([at(1,v),at(1,v-.045),at(1+finger+.03*(i%3),v-.035-.03*i),at(1+finger+.03*(i%3),v-.015-.03*i)],dim(c,.7),50)}
  }
}
// Foam around the torso with armholes, twin straps and reflective patches.
// The landing uses several colours of the same instanced jacket.
function jacket(b,c){
  const rows=[[-.25,.205,.16],[-.1,.22,.178],[.05,.215,.178],[.17,.19,.155],[.25,.135,.11]],at=(j,[y,w,d])=>[[w*sin(j*tau/16),d*cos(j*tau/16)],y]
  for(let j=0;j<16;j++)for(let k=1;k<5;k++){const side=Math.abs(sin((j+.5)*tau/16));if(k>2&&side>.78||k>3&&side<.42)continue;b.quad([at(j,rows[k-1]),at(j+1,rows[k-1]),at(j+1,rows[k]),at(j,rows[k])],j===0||j===15?dim(c,.8):c,50)}
  for(const y of [-.16,-.01])for(let j=0;j<16;j++){const r=[y,.222,.182],t=[y+.03,.222,.182];b.quad([at(j,r),at(j+1,r),at(j+1,t),at(j,t)],0x2f3136,50)}
  for(const s of signs)b.box(s*.1,.166,.07,.012,.09,.025,0xe4e6df,0,50,50)
}
const mats=[0x6b4fa0,0x2f8a7a,0xc2503f,0x3a6ab0]
export const things={
  // name: [how many at once, how many on a phone, what it is]
  hull0:[7,4,b=>boat(b,[0,0],0,0,true,0,{number:37,paddle:false})],
  hull1:[7,4,b=>boat(b,[0,0],0,2,true,0,{number:64,paddle:false})],
  hull2:[7,4,b=>boat(b,[0,0],0,5,true,0,{number:18,paddle:false})],
  hullFar:[14,10,b=>boat(b,[0,0],0,3,false,0)],
  // Blade down along -y, the hands meet at the middle.
  paddle:[14,8,b=>{limb(b,[0,.12,0],[0,-.92,0],.018,0xa9824f,.018,5,30);ball(b,0,.13,0,.05,.025,.025,0x8a6238,6);b.quad([[[-.03,0],-.8],[[.03,0],-.8],[[.085,0],-1.08],[[-.085,0],-1.08]],0xc89a5e,30);b.quad([[[-.085,0],-1.08],[[.085,0],-1.08],[[.07,0],-1.38],[[-.07,0],-1.38]],0xc89a5e,30)}],
  vest:[24,12,b=>jacket(b,0xf0661e)],
  shoreVest:[12,6,b=>jacket(b,0xeeeeee)],
  plate:[10,6,b=>offering(b,O,0,0,0,2)],
  // Net in flight or on the water: threads, a hem of lead, one metre across and scaled as it opens.
  net:[8,5,b=>{
    const n=18,at=(i,r)=>[[r*sin(i*tau/n),r*cos(i*tau/n)],.42*(1-r*r)]
    for(let i=0;i<n;i++){
      for(const [r,q] of [[.08,.4],[.4,.72],[.72,1]])b.beam(at(i,r)[0],at(i+.35,q)[0],at(i,r)[1],at(i+.35,q)[1],.011,0xa9c2ba,50),b.beam(at(i,r)[0],at(i-.35,q)[0],at(i,r)[1],at(i-.35,q)[1],.011,0x8fb0a6,50)
      for(const r of [.4,.72,1])b.beam(at(i,r)[0],at(i+1,r)[0],at(i,r)[1],at(i+1,r)[1],r===1?.03:.011,r===1?0x5a6462:0x9cb8ae,50)
    }
  }],
  basket:[8,5,b=>catchOf(b,O,0,0,0)],
  canopy0:[5,3,b=>dyed(b,wings[0],b=>canopy(b,true))],
  canopy1:[5,3,b=>dyed(b,wings[1],b=>canopy(b,true))],
  canopy2:[5,3,b=>dyed(b,wings[2],b=>canopy(b,true))],
  canopyFar:[10,8,b=>dyed(b,wings[1],b=>canopy(b,false))],
  // The two seats under the wing, straps and the big sack behind the pilot.
  harness:[10,6,b=>{for(const [y,z] of [[.78,-.3],[.68,.3]]){ball(b,0,y-.07,z-.02,.24,.1,.24,0x23262b,8);ball(b,0,y+.24,z-.23,.21,.32,.13,z<0?0x3a4a5e:0x2c3036,8);for(const s of signs)limb(b,[s*.2,y+.05,z],[s*.36,1.5,-.06],.018,0x1f2226,.014,5)}}],
  bundle:[4,3,b=>{for(let k=0;k<14;k++){const t=hash(k)*tau,r=.42*Math.sqrt(hash(k*3));ball(b,r*cos(t),.24+.3*hash(k*5),r*sin(t),.3,.22,.26,[0xf2ede0,0x2a7fc0,0xd8452f][k%3],7)}}],
  helmet:[14,8,b=>{ball(b,0,0,0,.145,.13,.165,0xe9e4d8,12);b.lathe(0,0,[[.147,-.03],[.15,0]],0x2c3036,50,12)}],
  vulture:[10,6,b=>soar(b,0x4a4038,0x8f8272)],
  // Egrets and cormorants on the wing: the body, and one wing hinged at the shoulder.
  bird:[30,16,b=>{ball(b,0,0,0,.075,.075,.22,0xf4f3ee,8);ball(b,0,.04,.2,.04,.06,.09,0xf4f3ee,6);limb(b,[0,.05,.26],[0,.045,.4],.016,0xe0a83a,.005,5);limb(b,[0,-.02,-.2],[0,-.03,-.52],.012,0x3a3a36,.01,4)}],
  wing:[60,32,b=>{const at=(u,v)=>[[u,v-.1*u],.02*sin(u*PI)];for(let i=0;i<4;i++)b.quad([at(i*.13,.13),at((i+1)*.13,.13-(i>2?.05:0)),at((i+1)*.13,-.09+(i>2?.05:0)),at(i*.13,-.11)],0xf4f3ee,50)}],
  // A cormorant on a post, wings out to dry.
  dryer:[9,5,b=>{const c=0x23272a;limb(b,[0,0,0],[0,.06,0],.03,0x3a352c,.03,5);ball(b,0,.2,0,.085,.15,.085,c,8);limb(b,[0,.3,.02],[0,.47,.05],.035,c,.024,6);ball(b,0,.48,.07,.03,.03,.055,c,6);limb(b,[0,.48,.11],[0,.465,.2],.012,0xc9a24a,.006,4);b.quad([[[-.04,-.05],.1],[[.04,-.05],.1],[[.06,-.17],-.08],[[-.06,-.17],-.08]],c,50);for(const s of signs)b.quad([[[s*.05,.02],.31],[[s*.43,-.03],.36],[[s*.38,-.09],.1],[[s*.07,-.06],.1]],dim(c,1.25),50)}],
  wader:[14,8,b=>{buffalo(b,0,0,0,0,2,1)}],
  // Mule of the hill villages: load on both sides, red plume, a collar of bells.
  mule:[14,8,b=>{
    const c=0x5a4636,d=dim(c,.72)
    ball(b,0,1.02,-.36,.27,.3,.42,c,10);ball(b,0,1.0,.05,.26,.29,.5,c,10);ball(b,0,1.05,.42,.22,.29,.3,c,10)
    limb(b,[0,1.14,.55],[0,1.5,.92],.17,c,.11,8);ball(b,0,1.52,1.0,.105,.12,.17,c,9);limb(b,[0,1.5,1.06],[0,1.33,1.34],.1,c,.065,8);ball(b,0,1.32,1.35,.07,.065,.07,0xb9a68e,8)
    for(const s of signs){limb(b,[s*.07,1.6,.96],[s*.13,1.86,.92],.045,d,.008,5);ball(b,s*.095,1.55,1.08,.018,.022,.018,0x15110e,5)}
    for(let i=0;i<7;i++)ball(b,0,1.29+.055*i,.53+.055*i,.022,.07,.06,0x2a211b,5)
    limb(b,[0,1.16,-.76],[0,.55,-.88],.05,0x2a211b,.025,6)
    // Load: grain sacks under a rope, blanket beneath.
    ball(b,0,1.27,-.08,.3,.07,.48,0xa33a34,9)
    for(const s of signs){ball(b,s*.4,1.03,-.08,.17,.28,.42,s>0?0xd9cfb6:0xc9bda0,9);for(const z of [-.28,.12])limb(b,[s*.1,1.36,z],[s*.56,1.03,z],.013,0x7a6238,.013,4)}
    ball(b,0,1.42,-.08,.3,.12,.36,0x9fae9c,9)
    ball(b,0,1.78,.99,.045,.11,.045,0xd8342a,7);ball(b,0,1.88,.99,.025,.05,.025,0xf0c23a,6)
    for(let i=0;i<9;i++){const a=(i/8-.5)*2.6;ball(b,.2*sin(a),1.16-.17*cos(a),.66+.12*cos(a),.03,.036,.03,0xd9a53a,6,56)}
  }],
  hoof:[56,32,b=>{const c=0x4a392c;limb(b,[0,0,0],[0,-.44,.02],.085,0x5a4636,.05,7);limb(b,[0,-.44,.02],[0,-.84,0],.048,c,.036,6);ball(b,0,-.89,.02,.05,.05,.065,0x221c18,6)}],
  // Rucksack with a mat on top and poles at the side; the porter's doko on its forehead strap.
  pack:[14,8,b=>{ball(b,0,.05,-.1,.19,.33,.14,0xc2452f,10);ball(b,0,.36,-.1,.17,.08,.13,0x2b3a4a,8);ball(b,0,-.12,-.22,.13,.15,.07,0x2b3a4a,8);limb(b,[-.23,.47,-.1],[.23,.47,-.1],.065,0x3f7f8a,.065,8);for(const s of signs)limb(b,[s*.1,.27,0],[s*.13,-.1,.02],.022,0x23262a,.02,5);limb(b,[.2,-.3,-.14],[.2,.5,-.14],.011,0xb9bcbc,.011,5,56)}],
  doko:[8,5,b=>{
    b.lathe(0,-.2,[[.1,-.34],[.17,-.1],[.25,.26],[.26,.28],[.24,.28],[.16,-.08]],bamboo,30,12)
    ball(b,0,.36,-.2,.24,.14,.24,0x3f6f9a,9);ball(b,.05,.55,-.22,.2,.12,.2,0xc9bda0,8);ball(b,-.04,.71,-.2,.17,.09,.16,0xb8452f,8)
    for(const s of signs)limb(b,[s*.2,.2,-.1],[s*.09,.56,.1],.014,0xb9a27a,.014,4)
  }],
  guitar:[4,3,b=>{ // lies across the lap: the neck runs to the left hand, +x
    const y=.74,z=.25;b.blob(-.13,z,y,.185,.17,.05,0xb06a2c,30,12);b.blob(.1,z,y+.01,.135,.13,.048,0xb06a2c,30,12)
    b.blob(.02,z+.048,y+.005,.042,.042,.006,0x1c130d,50,9);limb(b,[.15,y+.02,z+.02],[.62,y+.17,z+.02],.026,0x5a3a22,.022,5,30);limb(b,[.62,y+.17,z+.02],[.74,y+.21,z+.01],.036,0x3a2417,.03,5,30)
    for(const k of [-1,0,1])limb(b,[-.2,y-.045+k*.01,z+.055],[.68,y+.19+k*.008,z+.045],.002,0xe8dfc0,.002,3,56)
  }],
  stool:[14,8,b=>stool(b,O,0,0,0,0x2f6f9a)],
  mat:[16,9,b=>b.box(0,0,.62,1.8,.012,.012,mats[1],0,50,50)],
  fire:[4,3,b=>{
    for(let i=0;i<11;i++){const a=i*tau/11;ball(b,.52*cos(a),.08,.52*sin(a),.14,.11,.12,dim(0x8d867b,.75+.35*hash(i)),7,49)}
    b.lathe(0,0,[[.45,.03],[0,.06]],0x2a2522,49,12)
    for(let i=0;i<6;i++){const a=i*tau/6+.3;limb(b,[.36*cos(a),.09,.36*sin(a)],[.05*cos(a),.36,.05*sin(a)],.045,0x3a2a20,.035,6,30)}
  }],
  flame:[16,12,b=>{for(let i=0;i<7;i++)ball(b,.22*cos(i*2.4),.09,.22*sin(i*2.4),.06,.035,.06,0xe0431a,6);const at=(a,r,h)=>[[r*cos(a),r*sin(a)],h];for(let i=0;i<6;i++){const a=i*tau/6,c=a+tau/6;b.quad([at(a,.13,.12),at(c,.13,.12),at(c,.16,.32),at(a,.16,.32)],0xe8601c,50);b.quad([at(a,.16,.32),at(c,.16,.32),at(c+.3,.03,.86),at(a+.3,.03,.86)],0xf5a03a,50)}}],
  corn:[6,4,b=>{
    // Low clay brazier with a wire grid, a flat basket of cobs, husks, salt and chilli in a bowl.
    b.lathe(0,.46,[[.2,0],[.25,.16],[.27,.24],[.24,.24],[.2,.12]],0x9a5a3c,50,12);for(let i=0;i<9;i++)ball(b,.17*cos(i*2.4)*Math.sqrt(i/9),.2,.46+.17*sin(i*2.4)*Math.sqrt(i/9),.05,.035,.05,i%3?0xff6a22:0x2a2422,6,i%3?89:50)
    for(let i=-2;i<3;i++)limb(b,[-.25,.265,.46+i*.08],[.25,.265,.46+i*.08],.006,0x6a6a68,.006,4,56)
    const cob=(x,y,z,a,c)=>{limb(b,[x-.1*cos(a),y,z-.1*sin(a)],[x+.1*cos(a),y,z+.1*sin(a)],.026,c,.02,7);limb(b,[x-.1*cos(a),y,z-.1*sin(a)],[x-.17*cos(a),y+.01,z-.17*sin(a)],.02,0xb9c08a,.008,5)}
    cob(-.08,.3,.4,.3,0xd9a030);cob(.07,.3,.5,-.2,0x9a5a20);cob(-.02,.3,.56,.1,0xe6bd4a)
    b.lathe(.72,.3,[[.2,.0],[.36,.16],[.38,.18],[.34,.17],[.18,.03],[0,.03]],bamboo,30,14);for(let i=0;i<9;i++)cob(.58+.1*(i%4),.14+.05*(i>>2),.18+.08*(i%3),.2*i,i%2?0xe2c04a:0xa8b46a)
    for(let i=0;i<8;i++)ball(b,-.62+.3*hash(i),.02,.3+.4*hash(i*3),.09,.012,.03,0xaab47a,5);b.lathe(-.42,.12,[[.06,0],[.1,.07],[.08,.06],[0,.03]],0xb9bcbc,56,9);ball(b,-.42,.05,.12,.06,.02,.06,0xc23a22,6)
    parasol(b,O,-.1,-.75,0,1.35,3,true,2.2)
    board(b,O,'पोलेको मकै',-1.05,.62,.62,1,0x3f5a2f,0xf6ecd2,{sub:'RS 50',legs:.55})
  }],
  fan:[6,4,b=>{limb(b,[0,-.1,0],[0,.1,0],.012,0x8a6238,.01,5,30);b.quad([[[-.13,0],.08],[[.13,0],.08],[[.16,0],.32],[[-.16,0],.32]],0xd9b872,30);b.quad([[[-.16,.004],.29],[[.16,.004],.29],[[.16,.004],.33],[[-.16,.004],.33]],0xb8452f,50)}],
  bicycles:[4,3,b=>{
    const wheel=(f,x,z,r=.33)=>{for(let k=0;k<16;k++){const p=t=>[f(x,z+r*cos(t*tau/16)),r+r*sin(t*tau/16)];const [A,a]=p(k),[B,c]=p(k+1);b.beam(A,B,a,c,.032,0x232323,50);if(k%2)b.beam(A,f(x,z),a,r,.006,0xb9bcbc,56)}}
    for(let i=0;i<6;i++){
      const f=frame(-1.75+i*.68,0,.18),c=[0xb8392c,0x2f6f9a,0x3f7f5a,0xd9a13a,0x5a4a86,0x2c3036][i],L=(p,q,r=.017,k=c)=>rod(b,f(p[0],p[2]),p[1],f(q[0],q[2]),q[1],r,k,56,r,6)
      wheel(f,0,-.52);wheel(f,0,.52)
      L([0,.33,-.52],[0,.3,-.06]);L([0,.33,-.52],[0,.78,-.14]);L([0,.3,-.06],[0,.86,-.17]);L([0,.3,-.06],[0,.76,.34],.021);L([0,.77,-.14],[0,.82,.32],.02);L([0,.33,.52],[0,.98,.3],.018,0xb9bcbc)
      L([-.29,1.02,.27],[.29,1.02,.27],.013,0x26282a);b.blob(...f(0,-.2),.9,.07,.035,.13,0x1f1f20,50,7);L([-.13,.3,-.06],[.13,.3,-.06],.012,0x6a6a68)
      if(i%2){b.box(...f(0,.42),.32,.22,.78,.2,0x8a7a5a,f.a,30,30)}
    }
    b.beam([-2.15,-.75],[2,-.75],.42,.42,.04,0x6a6a68,56);for(const x of [-2.1,1.95])b.beam([x,-.75],[x+.01,-.75],0,.44,.04,0x6a6a68,56)
    board(b,O,'साइकल भाडामा',2.35,-.35,.7,1.2,0x2c5f7d,0xf6ecd2,{sub:'BICYCLE RENT',legs:.6})
  }],
  stalls:[6,4,b=>{
    // Souvenirs: khukuris in their sheaths, singing bowls, malas, pashminas over a bamboo rail.
    const {box}=craft(b,O);for(const s of signs)for(const t of signs)box(s*1.1,t*.35,.06,.06,0,.76,0x7d5a48,30);box(0,0,2.4,.9,.76,.05,0x8a2f35,50);b.quad([[[-1.2,.452],.3],[[1.2,.452],.3],[[1.2,.452],.79],[[-1.2,.452],.79]],0x8a2f35,50)
    for(let i=0;i<5;i++){const x=-.98+.2*i,p=[[x,.28],[x+.02,.14],[x+.09,.0],[x+.1,-.12]];for(let k=1;k<4;k++)b.beam(p[k-1],p[k],.835,.835,k===3?.035:.055,k===3?0x3a2417:0x241a16,k===3?30:50);b.blob(...p[0],.835,.022,.02,.05,0xd4a354,56,5)}
    for(let i=0;i<5;i++)b.lathe(.12+.19*(i%3),.2-.24*(i>2),[[.03,.81],[.075,.835],[.085,.88],[.078,.88],[.06,.84],[0,.835]],0xc99038,56,10)
    for(let i=0;i<7;i++){const x=.72+.07*i;for(let k=0;k<7;k++)b.blob(x,.32-.09*k,.825,.018,.016,.018,[0x3f8f8a,0xb33a2e,0xd9a13a,0x6a3a22,0x2f4f8a,0xe6dcc4,0x7a4a7c][i],50,5)}
    for(const s of signs)rod(b,[s*1.22,-.5],0,[s*1.22,-.5],2.2,.03,bamboo,30,.028,6);rod(b,[-1.35,-.5],2.12,[1.35,-.5],2.12,.026,bamboo,30,.024,6)
    for(let i=0;i<9;i++){const x=-1.06+.265*i,c=[0xb5412f,0xd9a13a,0x2f6f9a,0xe6dcc4,0x7a4a7c,0x3f7f5a,0xc9708a,0x4a5a86,0x8a5a3a][i];for(const s of signs){b.quad([[[x-.11,-.5+s*.03],1.22+.08*hash(i)],[[x+.11,-.5+s*.03],1.22+.08*hash(i)],[[x+.11,-.5+s*.02],2.15],[[x-.11,-.5+s*.02],2.15]],c,50);b.quad([[[x-.11,-.5+s*.034],1.34],[[x+.11,-.5+s*.034],1.34],[[x+.11,-.5+s*.034],1.39],[[x-.11,-.5+s*.034],1.39]],dim(c,1.4),50)}}
    b.quad([[[-1.5,-.75],2.32],[[1.5,-.75],2.32],[[1.5,.7],2.05],[[-1.5,.7],2.05]],0xc9c0a8,50,3,2);for(const s of signs)rod(b,[s*1.4,.62],0,[s*1.4,.62],2.07,.028,bamboo,30,.026,6)
    board(b,O,'खुकुरी · पश्मिना',0,.47,.36,1.7,0x2c5f7d,0xf6ecd2,{sub:'FIXED PRICE'})
  }],
  // The striped apron of a married Tibetan woman, and what she has laid out on a cloth.
  apron:[6,4,b=>{
    // From the waist over the lap and down to the shins, seen from the side: [ahead, up].
    const side=[[.12,.36],[.17,.3],[.36,.275],[.5,.25],[.55,.18],[.545,-.06]],l=[0];for(let i=1;i<6;i++)l[i]=l[i-1]+Math.hypot(side[i][0]-side[i-1][0],side[i][1]-side[i-1][1])
    const at=(t,s)=>{const d=t*l[5];let i=0;while(i<4&&l[i+1]<d)i++;const f=(d-l[i])/(l[i+1]-l[i]),[a,b]=side[i],[c,e]=side[i+1];return [[s*(.15+.05*t),a+(c-a)*f],b+(e-b)*f]}
    for(let i=0;i<16;i++)b.quad([at(i/16,-1),at(i/16,1),at((i+1)/16,1),at((i+1)/16,-1)],[0xb8392c,0x2f6f9a,0xe6c23a,0x3f7f5a,0xe6dcc4,0x7a3a6a][i%6],50)
  }],
  beads:[6,4,b=>{b.box(0,1,1.7,.8,.012,.015,0x33475e,0,50,50);for(let i=0;i<13;i++)for(let k=0;k<9;k++){const a=k*tau/9;b.blob(-.72+.12*i+.045*cos(a),.95+.13*sin(a),.035,.012,.012,.012,[0x3f9a92,0xc2452f,0xe0a83a,0x6a3a22][i%4],50,4)}for(let i=0;i<4;i++)b.lathe(-.5+.32*i,1.26,[[.02,.02],[.05,.035],[.056,.07],[.045,.05],[0,.03]],0xc99038,56,8)}]
}
// Worn or held by someone: it clears the view of the player together with them (material() in troupe.js).
const worn=new Set(['vest','shoreVest','plate','paddle','net','harness','helmet','pack','doko','guitar','apron','fan','beads'])
// One material for all of them: the city's shader, placed by the instance and not bent by the hill.
export function kit(group,skin,small,inView){
  // The zero normal on flat planks selects the fragment's face normal.
  // Normalising that sentinel in the vertex shader can turn a whole ferry black.
  const vertexShader=skin.vertexShader.replace('vP=drape(vP);',`
    #ifdef USE_INSTANCING
      vP=(instanceMatrix*vec4(vP,1.)).xyz;vN=mat3(instanceMatrix)*vN;vTint*=dye.xyz;held=dye.w;
    #endif
    groundRise=elevation(vP.xz);`).replace('attribute vec3 shade;','attribute vec3 shade;\nattribute vec4 dye;\nvarying float held;')
  const start='vP=cameraPosition+vRelative;',fragmentShader=skin.fragmentShader.replace('void main(){','varying float held;\n'+LENS+'\nvoid main(){')
    .replace(start,start+'if(held>.5&&inWay(vP,fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))))discard;')
  if(!fragmentShader.includes('inWay(vP,'))throw Error('The city shader finds its place another way now')
  if(!vertexShader.includes('instanceMatrix'))throw Error('The city shader places its points another way now')
  const material=cityMaterial(new ShaderMaterial({uniforms:skin.uniforms,side:skin.side,defines:{...skin.defines},vertexShader,fragmentShader}))
  // Fire shines by itself, by day and by night, and keeps its colour (id 89 of the city is a white lamp).
  const burning=new ShaderMaterial({side:skin.side,vertexShader:'attribute vec3 shade;varying vec3 glow;void main(){glow=shade;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 glow;void main(){gl_FragColor=vec4(glow*vec3(1.75,1.35,1.2),1.);}'})
  const made=new Map()
  function make(name){
    const [many,few,draw]=things[name],n=small?few:many,b=new Batch(),g=new BufferGeometry()
    draw(b)
    const {length,buffer}=b.data,data=new InterleavedBuffer(buffer.slice(0,length),10)
    for(const [key,size,at] of [['position',3,0],['shade',3,3],['tile',1,6],['uv',2,7],['bend',1,9]])g.setAttribute(key,new InterleavedBufferAttribute(data,size,at))
    g.computeBoundingSphere()
    g.setAttribute('dye',new InstancedBufferAttribute(new Float32Array(n*4).fill(1),4).setUsage(DynamicDrawUsage))
    const m=new InstancedMesh(g,name==='flame'?burning:material,n)
    m.name='pokhara-'+name;m.count=0;m.visible=false;m.frustumCulled=false;m.matrixAutoUpdate=false
    group.add(m);made.set(name,m);return m
  }
  return {
    make,material,names:Object.keys(things),
    begin(){for(const m of made.values())m.count=0},
    put(name,matrix,r=1,g=1,b=1){
      const m=made.get(name),i=m?.count
      if(!m)return false
      // The ferry's passengers can be visible even if its hull is not.
      if(!inView(m.geometry.boundingSphere,matrix))return true
      if(i>=m.instanceMatrix.count)return false
      m.count++;m.setMatrixAt(i,matrix);m.geometry.attributes.dye.setXYZW(i,r,g,b,+worn.has(name));return true
    },
    end(){for(const m of made.values()){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=m.geometry.attributes.dye.needsUpdate=true}}
  }
}
