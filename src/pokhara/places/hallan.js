// Hallan Chowk: the houses at the junction and the row to the north, the fun park and its gate. The
// drawings come after Play with the pack of the hills (../hills/hallan.js).
import {site,rect} from './site.js'
import {lake,town,rear,gate,seeds,yards,trodden} from './hallan-plan.js'
import {kit} from '../hills/index.js'
const at=[-1054,-491],tower=[-1073,-537],wheel={at:[-1075,-640],a:1.2}
const pick=(all,names)=>names.map(k=>k==='T4'?[k,all[k],rear]:[k,all[k]])
// One house after the other, a picture for each.
const part=(at,radius,data)=>({name:'Hallan Chowk',at,radius,far:data.park?600:430,near:70,
  draw:Object.assign((b,near)=>{for(const _ of kit.ready?.street(b,near,data)??[]);},{steps:(b,near)=>kit.ready?.street(b,near,data)??[].values()})})
const turn=Math.atan2(gate[1][1]-gate[0][1],gate[1][0]-gate[0][0])
export const hallan=site('Hallan Chowk','हल्लनचोक',at,9,[-1056.5,-503.2,'Junction'],()=>{},{kind:['market','market'],
  fact:'The main street of Lakeside, the lane to the lake and the fun park meet here. Ferris wheel, thukpa and a taxi for every direction.',
  // The houses reach further than the place on the map, which is the junction itself.
  reach:125,ids:seeds,bare:trodden,budget:60000,
  solids:[...Object.values(lake),...Object.values(town),rear,...gate.map(p=>rect(p,.34,.34,turn)),
    ...[-1,1].flatMap(s=>[-1,1].map(t=>rect([tower[0]+s*2.1*Math.cos(.35)-t*1.7*Math.sin(.35),tower[1]+s*2.1*Math.sin(.35)+t*1.7*Math.cos(.35)],.3,.3,.35))),rect(wheel.at,10,4,wheel.a)],
  sections:[
    part([-1026,-598],38,{list:pick(lake,['L1','L2','L3','L4','L5','L6'])}),
    part([-1066,-519],56,{list:pick(lake,['L7','L8','L10','L11','L12','L13'])}),
    part([-1003,-566],46,{list:pick(town,['T1','T2','T3','T4'])}),
    part([-1040,-494],42,{list:pick(town,['T5','T6'])}),
    part([-1066,-588],83,{list:[],park:{tower,wheel,gate,yards}})
  ]})
