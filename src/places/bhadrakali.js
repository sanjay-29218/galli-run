import {statue as carve,withStatues} from '../statues.js'
// The temple POI is 193705372. The long sanctuary underneath it is 342674779.
import {precinct} from './golden-temple.js'
const site=precinct(767,739.5,0),{p,steps,solids,block,floor}=site
const gold=0xedb83f,stone=0x777169,red=0xad3826,wood=0xa77b60,pi=Math.PI
const rim=(i,k=1)=>p(27*k*Math.cos(i*pi/32),16*k*Math.sin(i*pi/32))
const rails=[]
for(let i=0;i<64;i++){
  if(i%16<2||i%16>=14)continue
  const a=rim(i,.99),q=rim(i+1,.99)
  rails.push([a,q])
  solids.push([a,q,rim(i+1,.978),rim(i,.978)])
}
for(let i=0;i<4;i++)steps.push([0,0,11.8-i*.74,11.4-i*.74,.44+i*.2,0xddd0bc,54])
block(0,-.4,8.7,7.55)
for(const s of [-1,1]){
  block(s*2.84,5.1,1.22,1.56)
  block(s*6.86,4.86,3.75,.51)
  block(s*10.35,0,10.55,7.49)
}
function draw(b,d){
  const {masonry,box,lamp,crown,roof}=site.tools(b,d)
  const n=d?64:32
  for(let i=0;i<n;i++){
    const a=rim(i*64/n),q=rim((i+1)*64/n)
    b.wall(a,q,.01,.23,stone,53)
    b.flat([p(0,0),a,q],.23,0xe2d4bf,54,[0,1,2],2)
  }
  for(const [a,q] of rails){
    for(const y of d?[.43,.98,1.24]:[1.24])b.beam(a,q,y,y,.07,stone,56)
    const m=d?6:1
    for(let i=0;i<m;i++)b.drum(...a.map((v,k)=>v+(q[k]-v)*i/m),.23,i?.025:.064,i?1:1.11,stone,56,i?.025:.064,5)
  }
  for(const s of [-1,1]){
    masonry(s*10.35,0,10.55,7.49,.23,4.78,0xe6ddc6,51)
    roof(s*10.35,0,11.74,8.81,5,1.93,.16,0,57,0x438c79)
    for(const t of [-1,1])for(let i=0;i<5;i++){
      const x=s*(6.24+2.06*i)
      box(p,x,t*3.77,1.7,.15,.25,2.83,wood,31)
      box(p,x,t*3.79,1.26,.17,3.62,.97,wood,29)
      box(p,x-.91,t*3.92,.21,.29,.23,2.92,red,27)
    }
    box(p,s*10.35,3.95,10.95,.58,3.06,.19,wood,30)
  }
  masonry(0,-.4,8.7,7.55,1.04,3.29,wood,29)
  roof(0,-.4,10.6,9.78,4.21,1.52,.24,3.97,56,0xcc9a49)
  crown(0,-.4,5.69,.73)
  box(p,0,3.4,4.07,.23,1.04,2.81,0x59322a,31)
  for(const s of [-1,1]){
    box(p,1.94*s,4.18,.21,.26,1.04,2.76,gold,56)
    box(p,1.94*s,3.82,.21,.89,3.63,.17,gold,28)
    box(p,2.84*s,5.1,1.22,1.56,.72,.52,stone,54)
    if(!d)continue
    // Recessed doors, vermilion lintel, votive bells and floral garlands.
    box(p,s*.63,3.57,1.21,.12,1.06,2.33,0xbf6041,29)
    box(p,s*1.29,3.62,.13,.23,1.04,2.44,gold,28)
    box(p,s*.69,3.68,1.38,.19,3.35,.18,red,50)
    for(const y of [1.23,2.22,3.19])box(p,s*.63,3.69,1.24,.09,y,.081,gold,28)
    b.blob(...p(s*.18,3.75),2.08,.085,.098,.082,gold,56,10)
    for(let j=0;j<12;j++){
      const y=3.55-.26*Math.sin(j*pi/12)
      b.blob(...p(s*(.08+j*.15),4.34),y,.09,.098,.077,j%3?0xe49b29:red,50,7)
    }
    // Paired stone lions and double pennants.
    carve(b,s<0?'singha':'singhini',p(2.84*s,5.1),1.24,p.a,1,0xd9d1c5)
    const x=s*2.28
    b.drum(...p(x,4.24),.84,.052,5.29,gold,56,.049,7)
    b.drum(...p(x,4.24),6.13,.13,.41,gold,56,0,7)
    for(const y of [4.37,5.12])b.quad([[p(x,4.24),y],[p(x+s*.98,4.24),y+.39],[p(x+s*1.15,4.24),y+.96],[p(x,4.24),y+.55]],gold,32)
    for(const u of [5.09,8.63])box(p,s*u,4.86,.19,.24,.23,2.58,red,27)
    box(p,s*6.86,4.86,3.87,.32,2.74,.24,red,30)
    for(let j=0;j<7;j++){
      const q=p(s*(5.44+j*.47),4.86),y=1.55+.18*Math.sin(j*4)
      b.drum(...q,y+.42,.027,2.74-y-.42,red,56,.027,5)
      b.lathe(...q,[[.19,y],[.21,y+.06],[.14,y+.13],[.11,y+.4],[0,y+.49]],gold,56,10)
      b.drum(...q,y-.09,.041,.19,gold,56,.034,7)
    }
    lamp(s*1.52,4.31,1.04)
  }
  for(let i=0;i<28;i++){
    const pt=(j,r)=>[p(r*Math.cos(j*pi/28),4.18),3.64+r*.78*Math.sin(j*pi/28)]
    b.quad([pt(i,1.49),pt(i+1,1.49),pt(i+1,2.03),pt(i,2.03)],0xf1dfb7,52)
    const [a,y]=pt(i,2.05),[q,h]=pt(i+1,2.05)
    b.beam(a,q,y,h,.13,gold,56)
    if(d)b.drum(...a,y,.09,.19,gold,56,0,6)
  }
  box(p,0,4.18,4.09,.26,3.53,.17,gold,28)
  if(d)for(let j=-11;j<=11;j++)if(Math.abs(j)>6)box(p,j*.16,4.18,.054,.07,1.04,2.52,gold,56)
}
export const bhadrakali={name:'Bhadrakali Temple',ne:'भद्रकाली मन्दिर',at:p(0,0),radius:29,ids:[193705372,342674779],solids,draw:withStatues(draw,28000),
  floor(x,z){return floor(x,z)??(((x-767)/27)**2+((z-739.5)/16)**2<=1?.23:null)},
  trees:[[-15,8,'pipal',1.1],[13,10,'camphor',1],[-21,-4,'ashoka',.91],[19,-7,'pipal',.9],[20,6,'shrub',1.12]].map(([x,z,k,s])=>[...p(x,z),k,s,.23]),
  stops:[[766,754,'Lion gate']]}
