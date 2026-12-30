// Mahendra Gupha: a broad stair under an overgrown brow of limestone, then a dripping hall with
// a small Ganesh shrine. After https://commons.wikimedia.org/wiki/Category:Mahendra_Cave
import {frame as craftFrame} from '../../places/ktm-craft.js'
import {statue} from '../../statues.js'
import {bell,festoon,linga} from '../../places/pashupatinath-craft.js'
import {rockMouth} from '../mouth.js'
const N=-Math.PI/2
export const mahendra=rockMouth({
  key:'mahendra',name:'Mahendra Cave',ne:'महेन्द्र गुफा',toe:[1099.5,-6921.3],yaw:N,w:3.4,drop:4.3,seed:11,tone:0xdcd4c4,porch:.25,back:3.1, // the mapped path passes close before the gate and behind the rock
  hall:[[-.7,0,0,2.05,2.95],[2.5,0,.1,2.2,3],[7,-.4,.9,3.7,3.9],[12,-1.6,1.8,4.6,4.7],[17,-3.6,2.1,3.2,3.6],[21.5,-6,2.4,1.7,2.6],[26,-8.6,2.7,2.9,3.6],[31.5,-11.5,2.9,3.8,4.6],[35,-13.4,2.9,2.6,3.4]],
  lamps:[[3.5,1.2,2.5,1.1],[8.5,-2.6,2.1,1.2],[12.5,1.4,2.0,1.2],[13.6,-4.2,1.6,1.0,0xffc27a],[18,-2.2,.8,1],[23,-6,0,1.1],[27.5,-10.5,.2,1.1],[31.6,-9.4,1.0,1.1],[34,-14.4,-.5,1.2,0xffb765]],
  gate(b,f,w){
    for(const s of [-1,1]){b.box(...f(s*(w/2+.55),0),.55,.55,0,2.75,0xc9bfa8,f.a,53,53);b.box(...f(s*(w/2+.55),0),.7,.7,2.75,.14,0x8f3a2a,f.a,49,49)}
    b.box(...f(0,0),w+2.1,.42,2.89,.62,0x2f6b4a,f.a,49,49);b.box(...f(0,0),w+2.4,.62,3.51,.1,0x8f3a2a,f.a,49,49)
    bell(b,f(0,.1),2.35,.14)
  },
  boards:(F,face)=>[
    {at:F(.02,0),y:2.93,w:4.6,h:.54,yaw:face,bg:'#2f6b4a',lines:[['महेन्द्र गुफा   MAHENDRA CAVE',.62,'#fff6d8']]},
    {at:F(-1.1,3.9),y:.8,w:1.7,h:1.1,yaw:face,bg:'#efe7d2',edge:'#7a2f22',lines:[['महेन्द्र गुफा',.26,'#7a2f22'],['Please wear shoes with grip',.12,'#333'],['Do not touch the stones',.12,'#333'],['बत्ती भाडामा पाइन्छ',.15,'#1d4f7c']]}
  ],
  trees:F=>[[...F(5,-6.5),'pipal',1.1,0],[...F(9,6.4),'bamboo',1.1,0],[...F(13.5,-3.4),'bamboo',1,0],[...F(14,3.2),'shrub',1.5,0],[...F(3,4.4),'shrub',1.1,0],[...F(4,-4.2),'shrub',1.3,0],[...F(15.5,.5),'pipal',.8,0]],
  extra:{drip:52,shut:[[33.6,-13,1.2],[13.6,-4.4,1.05]],*draw(b,H,cave,Y){
    const spot=(s,o,to)=>{const p=H(s,o),q=H(...to);return craftFrame(...p,Math.atan2(-(q[0]-p[0]),q[1]-p[1]))}
    let f=spot(33.8,-13.1,[28,-9.6]),p=f(0,0),y=Y(p,-2.92)
    b.box(...p,2,1.4,y-.1,.45,0xe9e4da,f.a,54,54);b.box(...p,1.5,1,y+.35,.12,0xb4442f,f.a,49,49)
    linga(b,p,y+.47,1);statue(b,'nandi',f(0,1.15),y,f.a+Math.PI,.6,0x59524c,49,1)
    for(const s of [-1,1])bell(b,f(s*.7,.4),y+1.75,.1),b.drum(...f(s*.7,.4),y+.3,.03,1.75,0x9b7a48,56,.03,7)
    b.beam(f(-.7,.4),f(.7,.4),y+2.1,y+2.1,.06,0x9b7a48,56)
    festoon(b,Object.assign((u,v=0)=>f(u-.7,.44+v),{a:f.a}),y+2.05,1.4,.3,0xf08a1c,.12)
    yield
    f=spot(13.6,-4.4,[11,-1]);p=f(0,0);y=Y(p,-1.95)
    b.box(...p,1.5,1,y-.1,.6,0xcfc6b4,f.a,53,53);statue(b,'elephant',p,y+.5,f.a,.9,0xa39488,49,1)
    festoon(b,Object.assign((u,v=0)=>f(u-.6,.52+v),{a:f.a}),y+.5,1.2,.18,0xf6c42c,.1)
  }}
})
