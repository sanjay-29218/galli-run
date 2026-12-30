// Mahendra Pul: a busy street on a short bridge, and below its rail the Seti, white and far down
// in a slot barely wider than the road. The whole gorge hangs on this place.
// After https://commons.wikimedia.org/wiki/Category:Seti_Gandaki_River
import {gorge,parts,rimGreen} from '../seti.js'
import {bridges,market,onto,crossings} from '../spans.js'
import {signs} from '../boards.js'
import {site} from './site.js'
const c=crossings.find(c=>Math.hypot(c.x-2316.9,c.z+1508.9)<4),at=[c.x+c.u*c.l/2,c.z+c.v*c.l/2]
const P=(t,o)=>[c.x+c.u*t-c.v*o,c.z+c.v*t+c.u*o]
const west=market('Mahendra Pul bazaar',[[2248.8,-1503.0,'cloth',1],[2252,-1503.0,'beads',2],[2263.2,-1503.0,'flower',3],[2266.4,-1502.9,'brass',4],[2269.6,-1502.8,'cloth',5],[2264.8,-1520.9,'tea',6],[2268,-1520.8,'puja',7],[2271.2,-1520.7,'powder',8]],onto(c))
const east=market('Mahendra Pul bazaar',[[2300.8,-1500.8,'cloth',2],[2304,-1500.6,'puja',3],[2307.2,-1500.4,'beads',4],[2304,-1518.9,'flower',5],[2307.2,-1518.7,'cloth',6],[2310.4,-1518.5,'brass',7]],onto(c))
const post=P(41,-9.6)
const own=site('Mahendra Pul','महेन्द्रपुल',at,34,[2262.5,-1518.9,'Bridge end'],(b,near)=>{
  for(const s of [-.8,.8])b.box(post[0]-s*c.v,post[1]+s*c.u,.09,.09,0,2.9,0x4a5653,0,56,56)
  if(near)signs(b,'pul',[{at:post,y:1.7,w:2.1,h:1.15,yaw:Math.atan2(c.u,c.v),bg:'#14532f',edge:'#ffffff',lines:[['महेन्द्रपुल',.36,'#fff'],['MAHENDRA PUL',.22,'#fff'],['Seti Gandaki',.15,'#d9f2dd']]}])
},{near:60,far:300})
export const pul={...own,solids:[...west.solids,...east.solids],sections:[own,...parts,...bridges,west.section,east.section],deep:gorge,trees:rimGreen}
