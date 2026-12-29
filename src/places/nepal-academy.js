import {front,shell,windows,ivory,steel,slate,glass} from './valley-fronts.js'
import {signs} from './ktm-craft.js'
import {torana} from './bhaktapur-craft.js'
import {statue} from '../statues.js'
// Academy Hall, OSM 112448572. Keep the drive past the portico at grade.
const s=front(1146.95,-281.55,Math.atan2(4.3,47.5)),{p,plant,block,solids,guest}=s
solids.push([[1123.2,-283.7],[1170.7,-279.4],[1173.1,-306.2],[1176.5,-305.9],[1178.3,-325.8],[1124.3,-330.6],[1122.3,-309.3],[1125.5,-309]])
for(const k of signs){
  for(let i=0;i<14;i++)plant(k*(7.3+i*1.04),9.4,'hedge',.93+.08*Math.cos(i))
  for(let i=0;i<10;i++)plant(k*(7.4+i*1.26),10.51,i%2?'rose':'marigold',1.1)
  plant(k*18.7,6.62,'palm',1.14)
  plant(k*23,11.2,'camphor',1.06)
  guest(k*3.1,6.64,k<0?'photo':'phone',-.23*k)
  for(const x of [2.37,7.11])block(k*x,1.45,.49,.56)
  for(const x of [1.95,5.45])block(k*x-.73,9.79,.42,.46)
}
s.walk(0,13.33,3,.31,.15,1.41)
function* draw(b,near){
  const {box,panel,line,label,doors,perch}=s.tools(b,near)
  b.flat([p(-6.58,5.05),p(5.3,5.05),p(5.3,10.24),p(-6.58,10.24)],.079,0xdbd4cb,54,undefined,2)
  shell(b,solids[0],12.4,0xf2b8a1,59)
  box(0,-23,30,32,12.32,6.78,0xe7ab97,59)
  box(0,-23,32.31,34,19.1,.39,0xb1a08f,49)
  box(0,-23,32.84,34.4,19.47,.16,steel,57)
  for(const k of signs){
    for(const x of [2.24,14.76])box(k*x,-6.83,.41,.62,12.41,6.7,0xd6937c,59)
    box(k*21.21,.23,5.09,.67,.15,3.73,0xd19a86,59)
    for(const x of [2.37,7.11]){
      box(k*x,1.45,.49,.56,.15,3.7,ivory,53)
      box(k*x,1.45,.76,.88,3.31,.42,ivory,51,1.31)
    }
  }
  box(0,-6.79,3.51,.23,13.53,4.64,ivory,51)
  panel(0,-6.64,3.07,13.77,4.18,0xb56950,59,2,3)
  if(near){
    statue(b,'garuda',p(0,-6.38),14.22,p.a,1.29,0xc89254,56,2,true)
    yield
  }
  for(const y of [3.79,7.66]){
    panel(0,.044,47.4,y,3.3,glass,64,48,3)
    box(0,.22,48.17,.94,y-.17,.28,ivory,51)
    box(0,.11,47.8,.38,y+3.28,.49,0xd9a594,59)
    if(near){
      for(let i=-47;i<=47;i++){
        if(i===0)yield
        box(i*.497,.27,.054,.33,y+.08,3.19,ivory,56)
      }
      for(let j=0;j<3;j++)box(0,.41,47.67,.11,y+.68+j*.95,.049,steel,56)
      yield
    }
  }
  for(let i=-9;i<=9;i++)box(i*2.62,.55,.169,.36,3.51,8.55,ivory,51)
  box(0,.11,48.2,1.37,11.79,.35,ivory,49)
  yield
  doors(0,.085,.46,13.76,2.97,12)
  for(const k of signs)doors(k*13,.07,.17,10.95,3.21,10)
  box(0,1.23,18.33,4.03,3.7,.71,0x86938b,35,.73)
  box(0,1.23,18.62,4.23,3.61,.11,steel,56)
  box(0,.52,11,1.55,4.22,3.33,0xf1b49f,59)
  box(0,.88,12.26,2.46,7.55,.57,slate,35,1.09)
  box(0,1.46,8.1,.38,5.27,1.72,ivory,51)
  // OSM 648058790 maps the covered drop-off as a building. Its four
  // columns stand on the lawn side of the circular drive.
  const porch=[[1139.5,-276.8],[1151.3,-276.3],[1151,-270.6],[1139.3,-271.1]]
  b.flat(porch,3.6,0x77776c,35)
  for(let i=0;i<4;i++)b.wall(porch[i],porch[(i+1)%4],3.36,3.6,steel,56,6)
  box(-.73,7.68,12.01,5.95,3.61,.86,0x8b9282,35,.72)
  for(const k of signs)for(const x of [1.95,5.45]){
    const u=k*x-.73
    box(u,9.79,.42,.46,.04,3.4,ivory,53)
    box(u,9.79,.63,.68,.06,.38,0xada290,53)
    box(u,9.79,.52,.58,2.94,.43,ivory,51,1.58)
    for(const j of signs)line(u,9.82,2.56,u+j*.72,9.82,3.43,.17,slate,27)
  }
  if(!near)return
  yield
  for(let j=-1;j<=1;j++)torana(b,p,j*3.59-.73,3.14,10.37,1.36,{steps:12})
  for(let i=0;i<19;i++)line(-6.54+i*.64,10.56,3.65,-5.06+i*.48,9.72,4.51,.065,steel)
  yield
  label('नेपाल प्रज्ञा प्रतिष्ठान',0,1.69,6.48,7.41,.67,0x3d685f)
  label('NEPAL ACADEMY',0,1.69,5.89,6.26,.45,0x355857)
  yield
  for(let j=-1;j<=1;j++){
    torana(b,p,j*4.74,3.41,1.81,1.67,{steps:10})
    for(const k of signs)line(j*4.74+k*2.24,1.73,2.75,j*4.74+k*1.45,1.73,3.67,.19,slate,27)
    box(j*4.74,1.35,1.62,.31,3.56,.1,ivory,89)
  }
  yield
  // Small double-pennant over the entrance.
  box(0,1.84,.061,.061,7.91,4.13,steel,56)
  for(const h of [11.68,10.94]){
    for(const [d,c] of [[0,0x293c78],[.094,0xb92c36]]){
      b.vert(p(.06,1.87+d),h-d,c,50,0,0)
      b.vert(p(1.32-d*2,2.06+d),h-.91+d,c,50,1,1)
      b.vert(p(.06,1.87+d),h-.89+d,c,50,0,1)
    }
  }
  for(let j=0;j<5;j++)perch(-5.82+j*.63,8.98,4.47,j)
  if(near)yield* windows(b,solids[0],[1,3,4,5,7],3,3.81)
}
export const nepalAcademy=s.place('Nepal Academy','नेपाल प्रज्ञा प्रतिष्ठान',p(0,-23),53,[112448572,648058790],[0,13.6],
  'The Academy in Kamaladi has a library and an auditorium.',draw)
