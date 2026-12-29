// Kanti Path. OSM 186144935 and 135742549 have separate entrances.
// Keep the ambulance drive between the emergency ward and the long block.
import {front,shell,windows,ivory,rust,steel,glass,slate} from './valley-fronts.js'
import {craft,frame,signs} from './ktm-craft.js'
import {lettering} from './valley-signs.js'
const s=front(466.25,75.7,Math.atan2(-67.8,14.9)),{p,solids,guest,plant}=s
solids.push([[409.4,96.8],[426.5,100.8],[421.1,124],[439.6,128.3],[443.8,110.4],[456.8,113.4],[446.4,157.9],[433.1,154.8],[434.4,149.2],[436.8,139.1],[430.5,137.6],[422.7,135.8],[418.6,134.9],[414.9,150.6],[413.9,154.9],[396.7,150.9]])
const emergency=frame(451.6,135.65,Math.atan2(-44.5,10.4))
for(const x of [-29,-17,16,28])plant(x,7.8,x>20?'pipal':'bottlebrush',.92)
guest(-6,3,'phone',.41,true)
guest(4,3.5,'talk',1.25)
guest(5.2,3.4,'listen',-1.36)
guest(-61,3.2,'call',.22,true)
function* draw(b,near){
  const {box,panel,doors,wear,line,perch}=s.tools(b,near)
  // Keep 186144935 in the city mesh. Its ground floor has an arcade
  // cut by lanes 2946 and 2947. Extend just the east wing above the roof.
  box(0,-11.79,69.31,23.56,9.03,4.73,0xe5d6c1,51)
  box(0,.14,69.3,.41,.04,13.61,0xe5d6c1,51)
  shell(b,solids[0],17.85,0xe7cfaf)
  for(let i=-5;i<=5;i++){
    const x=i*6.21
    for(let j=0;j<3;j++){
      const y=3.68+j*3.25
      panel(x,.41,6.08,y,2.05,glass,64,6,2)
      box(x,.39,6.18,.42,y-.94,.98,0xb9b9b8,53)
      if(near){
        box(x,.68,6.18,.31,y-.08,.085,ivory,49)
        for(let k=-2;k<=2;k++)box(x+k*1.13,.49,.076,.23,y,2.05,steel,56)
      }
    }
    box(x-2.99,.28,.32,.91,.12,13.64,ivory,51)
    if(i%3===1||i===-4)box(x-2.97,.76,.24,.13,.26,13.44,rust,50)
    if(Math.abs(i)<2)doors(x,.47,.15,5.78,2.47,6)
    else panel(x,.42,5.91,.34,2.25,slate,64,5,2)
    if(near)wear(x,.45,5.74,.17,.72,5)
    if(near)yield
  }
  box(0,1.69,18.49,3.81,3.05,.53,rust,50)
  box(0,1.6,18.77,4.12,3.58,.11,steel,56)
  box(0,.22,69.54,.79,13.65,.39,ivory,49)
  // Tiled pictorial panel on the north wing.
  box(18.51,.48,4.23,.63,.12,13.78,ivory,52)
  for(const k of signs)box(18.51+2.12*k,.84,.25,.55,0,13.92,ivory,51)
  if(near){
    for(let j=0;j<3;j++){
      const y=1.16+j*4.03
      for(const k of signs)line(18.51,.87,y+2.73,18.51+k*1.58,.87,y+1.27,.18,0x536f62,53)
      box(18.51,.89,2.78,.1,y+.34,1.02,0x9f7d67,53)
      box(18.51,.96,.72,.12,y+.34,.82,slate,53)
      box(18.51,.89,3.28,.12,y+1.39,.21,0x525d58,53)
    }
    for(const x of [-7,-4,0,4,7])box(x,2.41,1.26,.31,2.98,.09,ivory,89)
    for(let j=0;j<3;j++)perch(-6+j*.71,3.34,3.69,j)
    yield
  }
  yield
  const e=craft(b,emergency)
  e.box(0,.18,45.55,.53,2.85,14.67,0xebe0ca,51)
  e.panel(0,.49,22.8,2.98,13.58,slate,53,11,7)
  for(const k of signs){
    e.box(k*22.45,.4,.71,.69,2.86,15,rust,50)
    e.box(k*16.92,.47,11.6,.38,2.82,.71,rust,50)
    e.box(k*11.31,.58,.36,.62,2.93,13.78,rust,50)
    e.box(k*.53,.77,.54,.8,2.83,13.87,ivory,51)
    yield
    for(let j=0;j<4;j++){
      if(j===2)yield
      const y=3.34+j*3.21
      e.panel(k*5.9,.54,10.14,y,2.74,glass,64,8,2)
      e.box(k*5.9,.68,10.34,.64,y-.25,1.13,0xada9a5,53)
      if(near){
        for(let m=-4;m<=4;m++)e.box(k*5.9+m*1.06,.65,.074,.16,y+.84,2.13,steel,56)
        for(const i of [-1,1])e.box(k*5.9+i*3.09,.85,.27,.78,y-.13,3.22,0xcab795,51)
        const u=k*(j%2?7.29:4.25)
        e.box(u,1.06,1.16,.46,y+.85,.72,ivory,51)
        e.panel(u,1.31,.79,y+.96,.5,slate,41)
      }
    }
  }
  yield
  e.panel(0,.11,44.76,.15,2.59,0x8698a2,64,34,2)
  if(near){
    for(let i=-14;i<=14;i++){
      if(i===0)yield
      const x=i*1.53
      e.box(x,.31,.12,.41,.04,2.79,steel,56)
      if(i%3===0)e.box(x,.56,.39,.94,.06,2.78,0xafa594,49)
    }
    for(const k of signs){
      for(let i=0;i<6;i++)e.box(k*16.94,.49,10.61,.065,4.32+i*2.18,.032,0xbaad97,49)
      e.wear(k*17,.56,10.2,3.6,1.95,11)
    }
    yield
  }
  b.flat([emergency(-21.6,.05),emergency(21.6,.05),emergency(21.6,6.5),emergency(-21.6,6.5)],.086,0xdad3c7,48,undefined,3)
  e.box(-5,1.52,10.57,3.42,2.66,.25,ivory,49)
  e.box(-5,3.17,7.64,.32,2.88,1.47,ivory,51)
  if(!near)return
  yield
  for(let j=-4;j<=4;j++){
    e.box(-5+j*1.02,.67,.074,.13,.12,2.44,steel,56)
    e.box(-5+j*1.02,.71,.92,.12,1.16,.092,ivory,51)
  }
  yield
  lettering(b,emergency,'वीर अस्पताल',0,.65,17.16,9.12,1.08,0x8d2523)
  for(const [label,y] of [['BIR HOSPITAL',3.92],['EMERGENCY',3.31]])lettering(b,emergency,label,-5,3.36,y,6.7,.49,0xa32a2a)
  for(let i=-2;i<=2;i++)e.box(-5+i*1.83,2.32,.87,.39,2.59,.08,ivory,89)
  for(const k of signs){
    e.box(-5+k*3.9,2.98,.86,.26,2.8,.96,ivory,50)
    for(let j=0;j<6;j++){
      const x=k*(11.91+1.81*j)
      e.box(x,.58,1.77,.67,2.36,.24,j%2?0x928f86:0x888985,49)
      e.panel(x,.95,1.48,2.43,.06,ivory,89)
    }
  }
  for(const [w,h] of [[.64,.18],[.18,.64]])e.box(-8.9,3.4,w,.07,3.3-h/2,h,0xa92d28,50)
  if(near)yield* windows(b,solids[0],[0,1,2,3,5,9,12,14,15],5)
}
export const birHospital=s.place('Bir Hospital','वीर अस्पताल',[439,95],84,[135742549],[-2,6.4],
  'The emergency entrance faces Kanti Path.',draw)
