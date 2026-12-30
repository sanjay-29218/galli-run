// The rooms themselves: size, surfaces, furniture, light, people and what one can do where.
// Pure data in metres. x to the right and z towards the street, with the door in the wall z = D.
// An item is [type, x, z, turn, options]; turn counts quarter turns: 0 looks to the street,
// 1 to +x, 2 into the room, 3 to -x.
import {mix} from './doors.js'

// width, depth, height, and whether it stops a walker (default yes).
export const SIZE={
  counter:[1.6,.55,.92],glass:[1.4,.5,.96],shelf:[1.5,.34,2.05],table:[1.1,.68,.74],low:[.9,.6,.32],
  stool:[.32,.32,.44],bench:[1.2,.32,.45],plastic:[.42,.42,.44],stove:[1.15,.56,.86],cylinder:[.34,.34,.72],
  fridge:[.62,.6,1.75],sacks:[.95,.6,.62],crates:[.48,.36,.8],barrel:[.54,.54,.86],bed:[1.02,2,.52],
  night:[.42,.38,.56],rack:[.95,.32,1.6],workbench:[1.5,.62,.8],easel:[.8,.5,1.55],bowls:[1.5,.5,.8],
  chulo:[1.05,.62,.3],pots:[.8,.4,1],grain:[.62,.62,1.05],sink:[.5,.42,.86],cupboard:[.9,.45,1.85],
  mat:[1.7,.62,.02,false],rug:[1.8,1.2,.015,false],cushion:[.42,.42,.07,false],shoes:[.8,.3,.1,false],tv:[.7,.12,.5,false],
  pans:[1.1,.12,.7,false],puja:[.6,.24,.6,false],curtain:[1,.08,2,false],basin:[.44,.44,.2,false],posts:[.17,.17,2.2],sheet:[.1,.1,.1,false]
}
export function box([type,x,z,r=0,o={}]){
  const [w,d,h,solid=true]=SIZE[type],W=o.w??w,D=o.d??d,odd=r&1
  return {type,x,z,hx:(odd?D:W)/2,hz:(odd?W:D)/2,y0:o.y??0,y1:(o.y??0)+(o.h??h),solid}
}
const pick=(seed,k,list)=>list[mix(seed+k*7919)%list.length]
const plaster=[0xd9e4d0,0xc6dbe0,0xead9c2,0xe5c9b8,0xd3cde0,0xe8e2cc,0xb9d3c4]
const dado=[0x5d8f8a,0x4b6f94,0xa5574a,0x7c8f55,0x8a5f7d,0x3f7a63]

const rooms={
  // Four small tables would not fit: two, a bench along the wall and the stove by the door side.
  chiya(s){return {
    W:3.5,D:4.5,H:2.6,wall:[50,pick(s,1,plaster)],dado:pick(s,2,dado),floor:[48,0xb9aa98,2.4],ceiling:[50,0xe8e4d8],
    door:{x:2.3,w:1.9,h:2.15,shutter:true},
    items:[['stove',.75,.42,0,{cook:'tea'}],['cylinder',1.62,.28],['counter',.45,1.42,1,{w:1.35,d:.42,h:.9,jars:true}],['rack',2.75,.2,0,{goods:'cups'}],
      ['table',2.75,1.75,0,{d:.62,w:.95}],['bench',2.75,1.2,0,{w:.95}],['bench',2.75,2.3,0,{w:.95}],
      ['table',.72,3.3,1,{w:1,d:.6}],['bench',.22,3.3,1,{w:1}],['stool',1.3,3.05],['stool',1.3,3.6],['crates',3.2,3.0,3,{h:.8}]],
    seats:[{at:[2.6,2.3],yaw:0,h:.45,plate:[2.6,1.9,.74]},{at:[1.3,3.3],yaw:-Math.PI/2,h:.44,plate:[.9,3.3,.74],stool:[1.3,3.05]}],
    people:[{role:'owner',kinds:['F05','F03','M17'],at:[1.0,.98],yaw:.55,look:true,task:[null,'talk']},
      {role:'guest',kinds:['M17','M08','M02'],at:[2.95,1.2],yaw:Math.PI,seat:.45,task:'tea',from:5,to:20},
      {role:'guest',kinds:['M02','M15','M07'],at:[.22,3.45],yaw:Math.PI/2,seat:.45,task:['read','phone'],from:6,to:18}],
    owner:[.75,1.95],cards:[['prices',.02,1.75,.72,1,.62,.8],['calendar',3.48,1.55,1.3,3,.42,.62],['mountain',1.72,1.72,.02,0,.72,.5],['newspaper',.02,1.72,3.3,1,1.1,.7]],
    lamps:[['tube',1.75,2.42,1.9,1]],puja:[3.2,1.78,.14,0]}},
  momo(s){return {
    W:4.6,D:6.4,H:2.75,wall:[50,pick(s,1,plaster)],dado:pick(s,2,dado),floor:[52,0xd9cdbb,2],ceiling:[50,0xefece2],
    door:{x:3.2,w:1.8,h:2.2,shutter:true},
    items:[['stove',1.0,.42,0,{cook:'momo',w:1.5}],['cylinder',2.0,.28],['counter',1.05,1.6,0,{w:1.9,d:.5,h:1}],['sink',4.25,.3,0],['fridge',3.45,.36,0],
      ['table',3.75,2.35,1,{w:1.15,d:.7}],['bench',3.12,2.35,1,{w:1.1}],['bench',4.38,2.35,1,{w:1.1,d:.3}],
      ['table',.95,3.2,1,{w:1.15,d:.7}],['bench',.3,3.2,1,{w:1.1}],['bench',1.62,3.2,1,{w:1.1}],
      ['table',.95,4.95,1,{w:1.15,d:.7}],['bench',.3,4.95,1,{w:1.1}],['bench',1.62,4.95,1,{w:1.1}]],
    seats:[{at:[1.62,4.95],yaw:-Math.PI/2,h:.45,plate:[1.12,4.95,.74]},{at:[3.12,2.5],yaw:Math.PI/2,h:.45,plate:[3.56,2.5,.74]}],
    people:[{role:'owner',kinds:['M02','M08','M15'],at:[1.05,.98],yaw:Math.PI,look:true,task:[null,'sort']},
      {role:'guest',kinds:['F02','F08','F14'],at:[.3,3.05],yaw:Math.PI/2,seat:.45,task:['talk','phone'],from:11,to:21},
      {role:'guest',kinds:['M07','M15','M03'],at:[1.62,3.35],yaw:-Math.PI/2,seat:.45,task:'listen',from:11,to:21},
      {role:'guest',kinds:['M03','M07'],at:[4.38,2.2],yaw:-Math.PI/2,seat:.45,task:'phone',from:17,to:21.5}],
    owner:[1.05,2.35],cards:[['menu',.02,1.8,1.7,1,.9,1.1],['mountain',4.58,1.75,3.9,3,1.3,.85],['calendar',.02,1.65,4.1,1,.42,.62],['clock',4.58,2.25,2.35,3,.34,.34],['wash',4.25,1.5,.02,0,.42,.16]],
    lamps:[['tube',1.2,2.6,3.4,1],['tube',3.4,2.6,2.5,1]],puja:[2.55,1.9,.14,0]}},
  kirana(s){return {
    W:3.4,D:4.2,H:2.7,wall:[50,pick(s,1,plaster)],dado:null,floor:[48,0xa89c8e,2.4],ceiling:[50,0xe6e0d2],
    door:{x:1.9,w:2.2,h:2.2,shutter:true},
    items:[['shelf',.85,.2,0,{goods:'packets',w:1.6}],['shelf',2.5,.2,0,{goods:'tins',w:1.6}],['shelf',.2,1.45,1,{goods:'soap',w:1.7}],
      ['counter',1.35,1.75,0,{w:1.9,d:.5,h:.94,jars:true,scale:true}],['fridge',3.05,.75,3],['sacks',3.05,1.85,3],['sacks',3.05,2.85,3,{open:true}],['crates',.3,2.85,1,{h:.75}],['barrel',.35,3.65]],
    seats:[],people:[{role:'owner',kinds:['M17','F05','M08'],at:[1.25,1.05],yaw:Math.PI,look:true,task:[null,'phone']},
      {role:'guest',kinds:['F03','F14','F02'],at:[2.35,2.65],yaw:-.5,task:[null,'talk'],from:7,to:20}],
    owner:[1.35,2.45],cards:[['calendar',.02,1.7,2.9,1,.42,.62],['noodle',3.38,2.05,2.6,3,.7,.5],['credit',.62,1.12,2.02,0,.46,.2]],
    lamps:[['tube',1.7,2.55,1.5,1]],puja:[3.05,2.05,.14,0]}},
  craft(s){return {
    W:3.8,D:5,H:2.75,wall:[51,0xf3e6cf],dado:null,floor:[30,0xb98d63,1.4],ceiling:[30,0x9b7351],
    door:{x:2.6,w:1.5,h:2.15,shutter:false},
    items:[['bowls',.95,.32,0,{w:1.7}],['glass',.32,2.1,1,{w:1.7,d:.48}],['easel',3.05,.62,3],['cushion',2.35,.75,0],['shelf',3.6,2.4,3,{goods:'statues',w:1.5,d:.3}],['bowls',.32,3.9,1,{w:1.2,d:.46}],['rug',2,2.7,1,{w:2,d:1.2}],['stool',1.35,3.75]],
    seats:[{at:[1.35,3.75],yaw:-Math.PI/2,h:.44}],
    people:[{role:'owner',kinds:['M08','M02','F08'],at:[1.05,1.35],yaw:2.7,look:true,task:[null,'talk']},
      {role:'painter',kinds:['M15','M07'],at:[2.35,.75],yaw:Math.PI/2,seat:.08,floor:true,task:'sort',from:9.5,to:18}],
    owner:[1.25,1.95],bowl:[1.55,.95],cards:[['thangka0',.02,1.62,1.75,1,.72,1.02],['thangka1',.02,1.62,2.65,1,.72,1.02],['thangka2',1.95,1.65,.02,0,.7,1],['thangka1',3.78,1.62,3.75,3,.66,.94],['thangka3',3.03,1.12,.6,3,.62,.82],['blessing',.02,2.35,3.6,1,1.1,.3]],
    lamps:[['bulb',1.2,2.2,1.4],['bulb',2.7,2.2,2.2]],puja:[.4,1.9,.14,0]}},
  mobile(s){return {
    W:2.9,D:3.9,H:2.65,wall:[50,pick(s,1,plaster)],dado:pick(s,2,dado),floor:[52,0xd8d4cc,2],ceiling:[50,0xf0efe8],
    door:{x:1.75,w:1.9,h:2.15,shutter:true},
    items:[['workbench',.95,.95,0,{w:1.75}],['shelf',.9,.18,0,{goods:'phones',w:1.7,d:.28}],['glass',2.6,1.5,3,{w:1.7,d:.44}],['plastic',.7,2.6,2],['plastic',1.35,2.95,3]],
    seats:[{at:[.7,2.6],yaw:0,h:.44}],
    people:[{role:'owner',kinds:['M07','M03','M15'],at:[.95,.5],yaw:Math.PI,look:true,task:['phone',null]},
      {role:'guest',kinds:['F02','M07','F14'],at:[1.35,2.95],yaw:-.2,seat:.44,task:'phone',from:11,to:19}],
    owner:[.95,1.6],cards:[['repair',.02,1.75,1.9,1,.8,.95],['wifi',2.88,1.75,2.9,3,.5,.32],['calendar',2.3,1.65,.02,0,.42,.62]],
    lamps:[['tube',1.45,2.5,1.3,1]],puja:[2.62,2.05,.14,0]}},
  // The top floor of a brick house: the kitchen is the family's own ground, shoes stay by the stairs.
  home(s){return {
    W:4.6,D:4.4,H:2.24,wall:[51,0xe9d3b4],dado:0x9c4a32,floor:[46,0xc98d64,2.6],ceiling:[30,0x7d5638],upstairs:3,
    door:{x:3.85,w:.85,h:1.72,shutter:false,inner:true},
    window:{wall:'front',at:1.55,w:1.15,y:.42,h:1.05},
    items:[['chulo',.8,.5,0],['pots',2.05,.26,0],['grain',4.2,.4],['cupboard',3.25,.28,0,{h:1.6}],['pans',.55,.1,0,{y:1.15}],
      ['mat',1.6,2.35,0,{w:2.3,d:.62}],['mat',.5,2.4,1,{w:1.4,d:.6}],['cushion',1.1,2.42],['cushion',1.95,2.42],['cushion',.5,2.05],['posts',2.95,2.25],['shoes',4.1,3.55,3],['basin',4.2,1.2]],
    seats:[{at:[1.95,2.42],yaw:0,h:.07,floor:true,plate:[1.95,1.8,.02]}],
    people:[{role:'owner',kinds:['F05','F03'],at:[1.62,.95],yaw:2.7,look:true,task:[null,'talk']},
      {role:'guest',kinds:['M17'],at:[.5,2.05],yaw:Math.PI/2,seat:.08,floor:true,task:'tea',from:6,to:21},
      {role:'guest',kinds:['F02','M07'],at:[1.1,2.42],yaw:0,seat:.08,floor:true,task:'phone',from:16,to:21}],
    owner:[1.75,1.6],cards:[['family',4.58,1.35,2.6,3,.5,.38],['calendar',.02,1.35,1.55,1,.4,.6]],
    lamps:[['bulb',1.9,1.86,1.9]],puja:[4.36,1.35,2.0,3],beams:true}},
  lodge(s){return {
    W:3.6,D:4.3,H:2.7,wall:[50,pick(s,1,plaster)],dado:pick(s,2,dado),floor:[48,0xb8a896,2.4],ceiling:[50,0xeeeae0],upstairs:1,
    door:{x:3.0,w:.82,h:2.05,shutter:false,inner:true},
    window:{wall:'front',at:1.35,w:1.25,y:.92,h:1.2},
    items:[['bed',.62,1.15,0],['night',1.42,.28,0],['cupboard',2.6,.28,0,{h:1.8}],['table',.45,3.2,1,{w:.9,d:.5}],['plastic',1.0,3.2,3],['rug',1.75,1.6,1,{w:1.5,d:.8}],['shoes',3.3,2.6,3],['curtain',.62,4.2,0,{w:.3}],['curtain',2.08,4.2,0,{w:.3}]],
    seats:[{at:[1.0,3.2],yaw:-Math.PI/2,h:.44,plate:[.5,3.2,.74]}],people:[],bed:[1.45,1.4],
    cards:[['rules',3.58,1.6,1.7,3,.42,.56],['mountain',.02,1.6,1.2,1,1,.66],['wifi',2.6,2.12,.02,0,.42,.27]],
    lamps:[['tube',1.8,2.55,2.1,0]]}}
}
// The room behind a door, the same each time. Half of them are mirrored.
export function plan(door){
  const s=door.seed,p=rooms[door.kind](s),flip=!!(mix(s+3)&1),W=p.W
  const X=x=>flip?W-x:x,turn=r=>flip&&r&1?4-r:r,yaw=a=>flip?-a:a
  const out={kind:door.kind,seed:s,...p,flip,
    door:{...p.door,x:X(p.door.x)},window:p.window&&{...p.window,at:X(p.window.at)},
    items:p.items.map(([t,x,z,r=0,o={}])=>[t,X(x),z,turn(r),o]),
    seats:p.seats.map(q=>({...q,at:[X(q.at[0]),q.at[1]],yaw:yaw(q.yaw),plate:q.plate&&[X(q.plate[0]),q.plate[1],q.plate[2]]})),
    people:p.people.map((q,i)=>({...q,at:[X(q.at[0]),q.at[1]],yaw:yaw(q.yaw),kind:pick(s,20+i,q.kinds),
      task:Array.isArray(q.task)?pick(s,30+i,q.task):q.task,luck:mix(s+40+i)%100/100})),
    cards:p.cards.map(([n,x,y,z,r,w,h])=>[n,X(x),y,z,turn(r),w,h]),
    lamps:p.lamps.map(([t,x,y,z,r=0])=>[t,X(x),y,z,r]),
    owner:p.owner&&[X(p.owner[0]),p.owner[1]],bowl:p.bowl&&[X(p.bowl[0]),p.bowl[1]],bed:p.bed&&[X(p.bed[0]),p.bed[1]],
    puja:p.puja&&[X(p.puja[0]),p.puja[1],p.puja[2],turn(p.puja[3])]}
  out.boxes=out.items.map(box)
  out.start=[out.door.x,p.D-.62]
  return out
}
// Who is in at this hour. The owner always is, for the door is only open in their hours.
export const present=(p,hour)=>p.people.filter(q=>q.role==='owner'||hour>=q.from&&hour<q.to&&q.luck<.86)

const R=.23
// Move a walker of radius R out of walls, furniture and people.
export function settle(p,[x,z],bodies=[]){
  for(let pass=0;pass<4;pass++){
    for(const b of p.boxes){
      if(!b.solid||b.y0>1.7)continue
      const u=x-b.x,v=z-b.z,ox=b.hx-Math.abs(u),oz=b.hz-Math.abs(v)
      if(ox>0&&oz>0){if(ox<oz)x=b.x+Math.sign(u||1)*(b.hx+R);else z=b.z+Math.sign(v||1)*(b.hz+R);continue}
      const cx=Math.max(-b.hx,Math.min(b.hx,u)),cz=Math.max(-b.hz,Math.min(b.hz,v)),d=Math.hypot(u-cx,v-cz)
      if(d<R&&d>1e-6){x+=(u-cx)/d*(R-d);z+=(v-cz)/d*(R-d)}
    }
    for(const [a,b] of bodies){
      const d=Math.hypot(x-a,z-b),need=R+.2
      if(d<need&&d>1e-6){x+=(x-a)/d*(need-d);z+=(z-b)/d*(need-d)}
    }
    x=Math.max(R,Math.min(p.W-R,x));z=Math.max(R,Math.min(p.D-R,z))
  }
  return [x,z]
}
export function free(p,[x,z],bodies=[]){
  const [u,v]=settle(p,[x,z],bodies)
  return Math.hypot(u-x,v-z)<.02
}
