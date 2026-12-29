import {courtLife} from './court-life.js'
// Chandra Bridge, footway 1559324589, not the wider Bagmati road bridge.
// The river and paths are left in place. Crags follow the two OSM banks
// (301881281 and 3303738). The valley mesh itself can't be cut away here.
import {court,signs} from './bhaktapur-craft.js'
import {flags} from './charumati.js'
import {hash} from '../streets-mesh.js'
import {tint} from '../batch.js'
import {withStatues} from '../statues.js'
const a=Math.atan2(18.72,27.78),L=Math.hypot(18.72,27.78)/2
const site=court(-1513.4,5212.8,a),{p,block,solids}=site,trees=[]
const iron=0x624e46,steel=0x938e83,red=0x9b4c3d,stone=0xc4c2b8
// Short flights up to the anchorages, then a shallow suspended span.
const height=x=>Math.abs(x)>L?Math.max(.074,1.62-.22*Math.ceil((Math.abs(x)-L)/.49)):1.07+.55*(x/L)**2
const cable=x=>3.03+4.36*(x/L)**2
for(const s of signs){
  block(0,s*1.29,L*2,.115)
  for(const t of signs)block(s*(L+1.49),t*1.29,2.99,.12)
  for(const t of signs)block(s*L,t*1.51,.73,.82)
}
const crags=[[-1,-5,2.8,3.2,3.4],[-2.2,-10,3.3,4.3,5.2],[-4.5,-16.2,4.1,4.7,6.6],[-4.5,-23.5,4.8,5.7,4.3],[-3,-30,3.44,5.6,5.7],
  [15.69,-7,3.74,4.76,4.62],[13.95,-13,3.59,4.16,6.21],[14.18,-19.25,4.77,5.75,4.87],[14.52,-26,5.22,4.16,7.12],
  [-.12,5.65,3.65,3.43,3.48],[.63,9.8,3.62,2.7,2.66],[17.18,6.29,3.74,3.53,4.49],[19.8,11.6,4.21,3.31,3.61]]
// Each bank is one cliff through its crags: beds of limestone with ledges,
// upright joints and a grassy crown. [half width, height] from foot to top.
const beds=[[1,0],[1.02,.09],[.95,.12],[.99,.22],[.96,.31],[.86,.34],[.90,.46],[.87,.57],[.77,.60],[.80,.71],[.77,.81],[.62,.84],[.60,.94],[.30,1],[0,1.02]]
const shelf=[1,4,7,10]
const cliffs=[crags.slice(0,5).reverse(),crags.slice(5,9).reverse(),crags.slice(9,11),crags.slice(11)].map((list,n)=>{
  const from=list[0][1]-list[0][3],to=list.at(-1)[1]+list.at(-1)[3]
  const at=v=>{
    let k=1
    while(k<list.length-1&&v>list[k][1])k++
    const A=list[k-1],B=list[k],t=Math.max(0,Math.min(1,(v-A[1])/(B[1]-A[1]))),q=t*t*(3-2*t)
    const end=Math.max(0,Math.min(1,Math.min(v-from,to-v)/2.6)),cap=.42+.58*Math.sqrt(1-(1-end)**2)
    return [A[0]+(B[0]-A[0])*q,(A[2]+(B[2]-A[2])*q)*cap,(A[4]+(B[4]-A[4])*q)*1.42*(.12+.88*Math.min(1,end*1.25)**.6)]
  }
  return {n,from,to,at}
})
for(const c of cliffs){
  const l=[],r=[],n=Math.ceil((c.to-c.from)/1.7)
  for(let i=0;i<=n;i++){
    const v=c.from+.05+(c.to-c.from-.1)*i/n,[x,w]=c.at(v)
    l.push(p(x-w,v));r.unshift(p(x+w,v))
  }
  solids.push([...l,...r])
}
for(const [x,z,w,d,h] of crags){
  trees.push([...p(x+(x>9?w:-w)*.3,z),h>5?'pipal':'camphor',.62+h*.03,h*1.18])
  for(const s of signs)trees.push([...p(x+(x>9?w:-w)*1.15,z+s*d*.63),'shrub',1.15,0])
}
function* cliff(b,c,near){
  const step=near?.62:2.6,n=Math.ceil((c.to-c.from)/step),m=beds.length-1
  const point=(i,j)=>{
    const side=j<0?-1:1,k=Math.abs(j),v=c.from+(c.to-c.from)*i/n,[x,w,h]=c.at(v),[r,y]=beds[m-k]
    // Upright joints split every bed into blocks that stand in or out.
    const block=Math.floor(v/1.7+Math.floor((m-k)/3)*.37+side*.2),chip=hash(block*31+Math.floor((m-k)/3)*7+side*3+c.n*101)
    const rough=hash(i*17+k*5+side*2+c.n*57)-.5
    return [p(x+side*Math.max(0,w*r-(.85*chip-.1+.22*rough)*Math.min(1,w*.5)*(k?1:0)),v+(k?.28*rough:0)),
      Math.max(-.05,h*y+(m-k>0?h*.03*(chip-.5)+.12*rough:0)),v]
  }
  for(let i=0;i<n;i++){
    for(let j=-m;j<m;j++){
      const A=point(i,j),B=point(i+1,j),C=point(i+1,j+1),D=point(i,j+1)
      const k=Math.max(Math.abs(j),Math.abs(j+1)),bed=m-k,s=hash(i*13+j*29+c.n*7)
      const top=bed>=12,ledge=shelf.includes(bed)
      // Grass only where a face lies flat enough to hold soil.
      const e=[B[0][0]-A[0][0],B[1]-A[1],B[0][1]-A[0][1]],g=[D[0][0]-A[0][0],D[1]-A[1],D[0][1]-A[0][1]]
      const N=[e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]]
      const turf=Math.abs(N[1])>.68*Math.hypot(...N)&&(top?s<.86:ledge&&s<.5)
      const c1=turf?[0xc6e6aa,0xb4d79c,0xd8e2ae][Math.floor(s*37)%3]
        :tint([0xd2cdc2,0xbdbab1,0xd3c8b2,0xaeaca6][Math.floor(hash(Math.floor(i*step/1.7)+Math.floor(bed/3)*7+c.n)*4)],(ledge?1.06:.86+.12*s)*(bed?1:.78))
      const u=A[2]/2.6,U=B[2]/2.6,t=j*.24,T=t+.24
      for(const [q,uu,vv] of [[A,u,t],[B,U,t],[C,U,T],[A,u,t],[C,U,T],[D,u,T]])b.vert(q[0],q[1],c1,turf?45:48,uu,vv)
    }
    if(near&&i%8===7)yield
  }
}
function* draw(b,near){
  const {box}=site.tools(b,near)
  for(const s of signs){
    for(let j=0;j<7;j++)box(p,s*(L+(j+.5)*.49),0,.49,2.53,.024,height(L+(j+.5)*.49)-.024,stone,53,54)
    for(const t of signs){
      const side=u=>p(s*(L+u),t*1.29)
      for(let i=0;i<=3;i++)box(p,s*(L+i*.96),t*1.29,.095,.095,height(L+i*.96),1.16,iron,56)
      for(const y of [.4,1.01])b.beam(side(0),side(2.97),1.62+y,.25+y,.084,iron,56)
      const x=s*L,z=t*1.51
      box(p,x,z,.75,.83,.01,2.23,stone,53)
      box(p,x,z,.87,.94,2.24,.17,steel,54)
      box(p,x,z,.46,.46,2.41,5.16,iron,56)
      box(p,x,z,.63,.64,7.44,.22,red,56)
      b.beam(p(x,z),p(s*(L+6.28),t*2.08),7.49,.18,.11,iron,56)
      if(!near)continue
      box(p,x,z,.54,.54,5.79,.33,red,56)
      for(let i=0;i<11;i++){
        box(p,x,z,.48,.49,2.55+i*.43,.052,steel,56)
        for(const k of signs)b.drum(...p(x+k*.253,z),2.55+i*.43,.044,.071,iron,56,.044,8)
      }
      flags(b,p(x,z),p(s*(L+7.48),t*3.14),7.5,1.82,19)
      b.drum(...p(s*(L+7.48),t*3.14),.04,.065,2.01,iron,56,.052,10)
    }
    for(const y of [5.92,6.94,7.41])box(p,s*L,0,.35,3.3,y,.19,iron,56)
    for(const t of signs)b.beam(p(s*L,t*1.45),p(s*L,-t*1.45),6.05,7.12,.1,iron,56)
    if(near)yield
  }
  const n=near?120:20
  for(let i=0;i<n;i++){
    const x=L*(i*2/n-1),X=x+2*L/n,h=height(x),H=height(X)
    b.quad([[p(x,-1.27),h],[p(X,-1.27),H],[p(X,1.27),H],[p(x,1.27),h]],i%3===0?0xb7987a:0xd2b9a1,30,1,1.85)
    for(const s of signs){
      const l=p(x,s*1.29),r=p(X,s*1.29)
      b.beam(l,r,h-.06,H-.06,.184,iron,56)
      if(!near||i%3===0){
        const X1=near?x+L/20:X,r1=p(X1,s*1.29)
        b.beam(l,r1,cable(x),cable(X1),.1,iron,56)
        b.beam(l,r1,h+1.25,height(X1)+1.25,.083,steel,56)
        b.beam(l,l,h,cable(x),.043,iron,56)
      }
      if(!near)continue
      for(const t of [.25,.61,.98])b.beam(l,r,h+t,H+t,.022,steel,56)
      b.beam(l,r,h+.083,H+1.19,.018,iron,56)
      b.beam(l,r,h+1.19,H+.083,.018,iron,56)
    }
    if(near){
      b.beam(p(x,-1.28),p(x,1.28),h-.006,h-.006,.019,iron,56)
      if(i%12===11)yield
    }
  }
  for(const c of cliffs)yield* cliff(b,c,near)
  if(!near)return
  for(const s of signs)for(const t of signs){
    flags(b,p(t*L,s*1.51),p(0,s*1.29),7.44,3.06,41)
    flags(b,p(t*L,s*1.51),p(t*L*.35,s*1.29),5.92,cable(L*.35),28)
  }
  // Fallen blocks at the water's edge.
  for(const c of cliffs)for(let i=0;i<9;i++){
    const v=c.from+(c.to-c.from)*(i+hash(i+c.n*9))/9,[x,w]=c.at(v),s=c.n%2?-1:1,r=.35+.75*hash(i*3+c.n)
    b.blob(...p(x+s*(w+r*.25),v),.05,r,r*.8,r*1.2,[0xd2cdc0,0xb2afa5,0xdad0bc][i%3],48,9,i*2.1)
  }
}
export const chobharBridge={name:'Chobhar Gorge',ne:'चोभार गल्छी',at:p(0,0),radius:39,solids,trees,ids:[],
  floor(x,z){
    const u=(x+1513.4)*Math.cos(a)+(z-5212.8)*Math.sin(a),v=(z-5212.8)*Math.cos(a)-(x+1513.4)*Math.sin(a)
    return Math.abs(u)<=L+3.43&&Math.abs(v)<=1.27?height(u):null
  },stops:[[...p(-27.8,-.36),'Chandra Bridge']],draw:withStatues(draw,30000)}
// Daily life in the court. See court-life.js for the fields.
courtLife(chobharBridge,[-1513.4,5212.8,a],[
  ['stall',-26.6,3.1,3.142,'tea',1,'umbrella'],['bench',-29.4,3.2,3.142],['row',-23.4,2.5,0,6,1],['litter',-26,2,0,6,2,18],['mast',-23.6,-3.2,0],['stall',26.4,3.1,3.142,'flower',2,'sheet'],['bench',29,-3.1,0]
],[
  [-26.4,1.9,0,'tea'],[-28.6,2.3,3.142,'phone']
])
