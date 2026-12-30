// K. I. Singh Pul and the little gorge park beside it: benches and a railing over the drop.
import {rimLine,market,onto,crossings} from '../spans.js'
import {shape} from '../seti.js'
import {fence,barrier} from '../fence.js'
import {signs} from '../boards.js'
import {site,rect,slab,frame} from './site.js'
const c=crossings.find(c=>Math.hypot(c.x-2009.9,c.z+4000)<4),at=[2032,-3984]
// The side of the river towards the park: greater depth in z means south.
const st=shape().st
const near0=[...st.keys()].filter(i=>st[i].x>2020&&st[i].x<2056&&Math.abs(st[i].z+3981)<12),[a,e]=[Math.min(...near0),Math.max(...near0)]
const side=st[a].r[1]<st[a].l[1]?1:-1,rail=rimLine(a,e,side,1.1),walk=rimLine(a,e,side,3.5)
const shops=market('K.I. Singh Pul bazaar',[[2001.2,-3998,'flower',3],[2001.9,-3994.8,'puja',1],[1998.6,-4003.6,'cloth',2],[1997,-4006.2,'tea',4],[2007.3,-3963.4,'beads',5]],onto(c))
const seats=walk.filter((_,i)=>i%2===1)
const mid=walk[walk.length>>1],P=frame([mid[0],mid[1]-6.5],0)
const own=site('K.I. Singh Pul','के.आई. सिंह पुल',at,38,[2027.5,-3993.5,'Gorge park'],(b,near)=>{
  fence(b,rail,near,{tint:0x2f6b4c})
  // Flagged walk along the edge.
  for(let i=1;i<rail.length;i++)slab(b,[rail[i-1],rail[i],walk[i],walk[i-1]],-.05,.09,0xbfb7a6,53,54)
  for(const [x,z] of seats){
    b.box(x,z-.4*side,1.7,.46,.42,.07,0x9a7450,0,30,30);for(const s of [-.65,.65])b.box(x+s,z-.4*side,.1,.42,0,.42,0x8d8578,0,49,49)
  }
  // Park gate with a tin roof, and a hut for the caretaker.
  for(const s of [-1,1])b.box(...P(s*1.7,0),.42,.42,0,2.7,0xb5552f,0,49,49)
  b.box(...P(0,0),4.4,.36,2.7,.62,0x2f6b4c,0,49,49);b.quad([[P(-2.5,.8),3.3],[P(2.5,.8),3.3],[P(2.5,0),3.75],[P(-2.5,0),3.75]],0x8d9a9d,56,3,1);b.quad([[P(2.5,-.8),3.3],[P(-2.5,-.8),3.3],[P(-2.5,0),3.75],[P(2.5,0),3.75]],0x8d9a9d,56,3,1)
  if(near)signs(b,'singh',[{at:P(0,-.2),y:2.74,w:3.8,h:.54,yaw:Math.PI,bg:'#2f6b4c',lines:[['सेती नदी गल्छी   SETI RIVER GORGE',.6,'#fff']]},{at:[rail[2][0]+.4,rail[2][1]-.35],y:.75,w:1.1,h:.75,yaw:Math.PI,bg:'#c3372b',lines:[['खतरा',.36,'#fff'],['DANGER  deep gorge',.2,'#fff']]}])
},{near:70,far:420,solids:[...barrier(rail),...[-1,1].map(s=>rect(P(s*1.7,0),.42,.42)),...shops.solids],trees:[[2046,-4000,'pipal',1,0],[2036.5,-4001.5,'shrub',1.3,0],[2053,-3997,'bamboo',.9,0]]})
export const singh={...own,sections:[own,shops.section]}
