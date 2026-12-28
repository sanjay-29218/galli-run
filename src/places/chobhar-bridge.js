// Chandra Bridge, footway 1559324589, not the wider Bagmati road bridge.
// The river and paths are left in place. Crags follow the two OSM banks
// (301881281 and 3303738). The valley mesh itself can't be cut away here.
import {court,signs} from './bhaktapur-craft.js'
import {flags} from './charumati.js'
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
for(const [x,z,w,d,h] of crags){
  solids.push(Array.from({length:12},(_,i)=>p(x+w*Math.cos(i*Math.PI/6),z+d*Math.sin(i*Math.PI/6))))
  trees.push([...p(x+(x>9?w:-w)*.66,z),h>5?'pipal':'camphor',.83+h*.03,0])
  for(const s of signs)trees.push([...p(x+(x>9?w:-w)*.92,z+s*d*.63),'shrub',1.15,0])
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
  if(!near)return
  for(const s of signs)for(const t of signs){
    flags(b,p(t*L,s*1.51),p(0,s*1.29),7.44,3.06,41)
    flags(b,p(t*L,s*1.51),p(t*L*.35,s*1.29),5.92,cable(L*.35),28)
  }
  for(const [x,z,w,d,h] of crags){
    b.blob(...p(x,z),.05,w,h,d,0xaba798,49,13,a)
    for(let i=0;i<7;i++){
      const u=x+.67*w*Math.cos(i*2.69),v=z+.67*d*Math.sin(i*2.69)
      b.blob(...p(u,v),.1,w*.38,h*(.53+.32*Math.sin(i)),d*.39,[0xb8ad9d,0x8b887e,0xadaea6][i%3],49,9,a+i)
    }
    yield
  }
}
export const chobharBridge={name:'Chobhar Gorge',ne:'चोभार गल्छी',at:p(0,0),radius:39,solids,trees,ids:[],
  floor(x,z){
    const u=(x+1513.4)*Math.cos(a)+(z-5212.8)*Math.sin(a),v=(z-5212.8)*Math.cos(a)-(x+1513.4)*Math.sin(a)
    return Math.abs(u)<=L+3.43&&Math.abs(v)<=1.27?height(u):null
  },stops:[[...p(-27.8,-.36),'Chandra Bridge']],draw:withStatues(draw,30000)}
