// The slab walk. Width and courses are estimates from eye-level views. Split the
// surface at every surveyed turn, including the short dogleg by the south end.
import {path} from '../life/places.js'
import {frame,craft,signs,hash,dim,rod,slack,iron} from './lakeside-kit.js'
const half=1.19,bounds=[-half,-.82,-.28,.24,.57,.9,half]
const stone=[0xb6b3a9,0xaaa7a1,0x9b9fa0,0xc1b8a7,0xa6a09a,0x9b9792]

// Foot traffic to the boats crosses the greener bank in narrow, worn tracks.
// Only the path and shoreline are surveyed. These cuts and the seasonal grass
// line are estimates, including the little track parallel to the water.
const cuts=[-193,-171,-153,-134,-109,-89.9,-81,-62,-49,-43,-23,-13]
function wear(x,z,d){
  const here=z+.55*Math.sin(d*.54+z*.33)+.26*Math.cos(d*1.61+z)
  const across=cuts.some(a=>Math.abs(here-a)<(a===-89.9?1.46:.8))
  if(across||Math.abs(x+1270.6)<1.8&&Math.abs(z+117.4)<2.35)return .82
  if(Math.abs(z+56)<1.8&&x>-1268)return .68
  if(Math.abs(d-2.3-.48*Math.sin(z*.76))<.51)return .48
  return .08+.12*Math.sin(x*.62+z*.47)+.11*Math.cos(z*.29-d*.94)
}
export const grass=(edge,bank,z0,z1)=>(x,z)=>{
  if(z<z0||z>=z1||x>edge(z)-1.63||z>-63.8&&z< -50.6&&x< -1266)return false
  const d=x-bank(z)
  return d>.26&&wear(x,z,d)<.25
}

export function* walk(b,edge,bank,shore,z0,z1,near){
  const turns=[z0,...[...path,...shore].map(p=>p[1]).filter(z=>z>z0&&z<z1),z1].sort((a,b)=>a-b)
  const P=(z,u)=>[edge(z)+u,z]
  const strip=(a,e,l,r,L,R,y,c,id,s)=>b.flat([P(a,l),P(a,r),P(e,R),P(e,L)],y,c,id,undefined,s)
  const rich=near&&globalThis.galliLevel!==0
  // Keep the earth tint in the grass shader's blue channel. Rows have more
  // samples near both edges so the worn foot of the bank stays narrow.
  const row=z=>{
    const shore=bank(z),wide=edge(z)-1.06-shore
    const lip=.21+.29*hash(z)
    return [wide,wide-1.15,wide-3.1,3.18+(wide-6.28)*.67,3.18+(wide-6.28)*.33,3.18,2.22,1.25,lip,0].map((d,i)=>{
      if(i&&i<8)d+=.57*(hash(z+i*11)-.5)
      const x=shore+d,foot=wear(x,z,d)+.22*(hash(z+3.62*i)-.5)+(i===0?.39:i===2?.14:0)
      const blue=Math.round(194-97*Math.max(.01,Math.min(1,foot+(i===9?.42:0))))
      const y=i===9?.05:i===8?.047+.052*hash(z*7):.036
      return [[x,z],y,0xcfd000+blue,45,x/2.35,z/2.35]
    })
  }
  const yard=z=>z>=-161&&z<=-152?4.25:z>=-149&&z<=-129?-1253-edge(z):z>=-119&&z<=-99?-1243.5-edge(z):
    2.95+.6*Math.sin(z*.32)+1.14*hash(z*2)
  for(let i=1;i<turns.length;i++){
    const p=turns[i-1],q=turns[i]
    if(!near){
      strip(p,q,-half,half,-half,half,.06,0xb4aea3,54,2.15)
      strip(p,q,.24,.57,.24,.57,.066,0xd1c5ae,49,1.5)
      strip(p,q,bank(p)-edge(p),-1,bank(q)-edge(q),-1,.036,0xcfd0b5,45,2.35)
      strip(p,q,1,yard(p),1,yard(q),.039,0xb3b9bd,55,2.05)
      continue
    }
    const n=Math.ceil((q-p)/(rich?1.68:2.85))
    let prev=row(p)
    for(let j=0;j<n;j++){
      const a=p+(q-p)*j/n,e=p+(q-p)*(j+1)/n
      const next=row(e)
      for(let k=1;k<prev.length;k++)for(const v of [prev[k],prev[k-1],next[k-1],next[k-1],next[k],prev[k]])b.vert(...v)
      prev=next
      strip(a,e,1,yard(a),1,yard(e),.039,0xb3b9bd,55,2.05)
    }
    strip(p,q,-half,half,-half,half,.055,0x807667,49,1.7)
    for(let k=0;k<bounds.length-1;k++){
      const l=bounds[k],r=bounds[k+1],light=k===3
      // Small independent variations in length, coursing and tone, reused at
      // opposing corners. Avoid thin leftover pieces against a change of heading.
      for(let a=p,j=0;a<q;j++){
        const key=j*5.17+k*7.3+p,n=hash(key),len=(light?.29+.36*n:.41+.53*n)*(rich?1:1.36)
        const e=q-a-len<.24?q:a+len,c=light?(n<.09?stone[1]:0xe5d6ba):
          (k===0||k===5)&&hash(Math.floor(j/3)+p+k)<.29?0x828485:stone[Math.floor(hash(key+2)*stone.length)]
        const inset=rich?.006:.009
        const x=(z,u)=>P(z,u+(rich?.025*(hash(z+u)-.5):0))
        b.flat([x(a+inset,l+inset),x(a+inset,r-inset),x(e-inset,r-inset),x(e-inset,l+inset)],
          .064,dim(c,.945+.105*hash(key+3)),49,undefined,1.6)
        a=e
      }
      if(q-p>20&&k%3===2)yield
    }
  }
  if(!near)return
  // The engine's verge adds fine blades around the player. A few taller
  // tufts break the water's edge and stay visible from across the path.
  for(let z=z0+.84;z<z1-.48;z+=(rich?.76:2.75)+hash(z)){
    const d=.49+.53*hash(z*3),x=bank(z)+d
    if(wear(x,z,d)>.34||z>-64&&z< -50||hash(z*11)<.13)continue
    const high=.12+.22*hash(x*17)
    for(let i=0;i<(rich?12:6);i++){
      const k=i*17+z,a=k*4.56,u=Math.cos(a),v=Math.sin(a),r=.12*hash(k),h=high*(.6+.63*hash(k*7))
      const q=z+.35*v,p=bank(q)+d+.224*u,w=.011+.017*hash(k*5)
      const c=dim(hash(k+9)<.33?0xada05c:0x687938,.74+hash(k*3)*.5)
      b.vert([p-v*w,q+u*w],.021,c,50,0,0)
      b.vert([p+v*w,q-u*w],.021,c,50,1,0)
      b.vert([p+u*r,q+v*r],h,c,50,.5,1)
    }
  }
}
// The worn flagstones crossing the gravel from the path towards each counter.
export function stepping(b,edge,z,end){
  const start=edge(z)+1.52,n=Math.max(1,Math.floor((end-start)/.69))
  for(let i=0;i<n;i++){
    const p=start+(end-start)*i/n,r=.2+.092*hash(i+z),v=z+.15*Math.sin(i+z)
    const poly=Array.from({length:5},(_,j)=>{
      const a=i+j*Math.PI*.4
      return [p+r*Math.cos(a),v+.75*r*Math.sin(a)]
    })
    b.flat(poly,.061,dim(0xc4bba7,.83+.23*hash(i*3)),49,[0,1,2,0,2,3,0,3,4],1.6)
  }
}

const metal=0x969d9f,TALL=6.64
export const head=([x,z])=>({x:x-1.91,z,y:TALL+.34,look:2,street:true,seed:.1,wide:38,spill:.72})
export function lamp(b,p,near,next){
  const f=frame(...p,Math.PI/2),{box}=craft(b,f),arm=(u,h,v,H,r)=>
    rod(b,f(0,u),h,f(0,v),H,r,metal,56,r,near?5:3)
  rod(b,p,0,p,TALL,.074,metal,56,.043,near?7:4)
  if(near){
    box(0,0,.34,.34,0,.16,0x97968e,49)
    for(let i=0;i<5;i++)b.drum(...p,.16+.19*i,.077,.19,i%2?0xb8953e:0x343433,50,.077,6)
    box(0,.1,.46,.055,3.73,.26,0x797a78,56)
    box(0,.134,.385,.02,3.77,.18,0xd0ccc1,50)
    arm(0,TALL-.86,.68,TALL+.18,.022)
    arm(0,TALL-.26,.32,TALL+.04,.037)
    arm(.32,TALL+.04,.79,TALL+.27,.036)
    arm(.79,TALL+.27,1.77,TALL+.41,.032)
  }else arm(0,TALL,1.77,TALL+.41,.037)
  box(0,1.91,.24,.58,TALL+.37,.083,0x52606a,56)
  box(0,1.91,.21,.5,TALL+.328,.045,0xeffaff,89)
  if(next&&near)for(const s of signs)slack(b,[p[0]+s*.075,p[1]],TALL-.6,
    [next[0]+s*.075,next[1]],TALL-.6,.29+.13*s,5,0x282826,.012)
}
// Green steel seats turned to the lake and off the walking line.
export function seat(b,f,near){
  const {box}=craft(b,f),c=0x246353
  if(!near){
    b.flat([f(-.89,-.25),f(.89,-.25),f(.89,.22),f(-.89,.22)],.48,c,50)
    b.wall(f(-.89,-.25),f(.89,-.25),.48,.89,c,50)
    for(const s of signs)b.wall(f(s*.76,-.17),f(s*.76,.18),0,.48,iron,56)
    return
  }
  for(let i=0;i<4;i++)box(0,-.18+i*.12,1.78,.102,.44,.045,c,50)
  for(let i=0;i<3;i++)box(0,-.25-i*.023,1.78,.048,.565+i*.115,.096,c,50)
  for(const s of signs){
    const x=s*.76
    rod(b,f(x,.18),0,f(x,.18),.66,.028,iron,56,.028,4)
    rod(b,f(x,-.16),0,f(x,-.3),.9,.028,iron,56,.028,4)
    rod(b,f(x,-.25),.66,f(x,.18),.66,.024,c,50,.024,4)
    rod(b,f(x,-.25),.435,f(x,.22),.435,.026,c,50,.026,4)
  }
}
