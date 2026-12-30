// The far shape of the scooters in the closed row of Lakeside: one draw for all of them. Near ones
// are the game's own models (src/props.js), phones show this shape throughout.
import * as T from 'three'
import {receiveCityShadows} from '../sunlight.js'
// Tank and body colours of src/bikes-pro.js and src/scooters-pro.js, so that no bike changes colour as one walks up.
const PAINT={gorkha:[0x7c0a10,0x08090b,0x51543a,0x7a8a94,0x0d2b26,0xb9a07a],baagh:[0x0a3f9c,0x8a0d12,0x0b0b0d,0xd9a50e,0x9aa0a4,0xb8460f],
  sathi:[0x0a0a0c,0x640b10,0x10204c,0x0b0b0d,0x43484c,0x17362c],danfe:[0x1560c4,0xc3230f,0xe8e8e4,0x178a3c,0x15161a,0xe0660c],
  himal:[0xe4e5e3,0x2d4a58,0x7d2413,0x55584a,0x15171a,0xa98b5a],chari:[0xc21920,0xe3b208,0x263994,0xd6dbde,0x25262a,0x772138],
  maiti:[0x81bdb4,0xf2e9d4,0x264166,0x872531,0x302b30,0xb2b4bb],naag:[0xe8e6df,0xf05b18,0x18191f,0x323b4a,0xf47c07,0x226784],
  yak:[0x1654aa,0x981e18,0x212029,0x737571,0xbbbbbb,0x304538]}
function shape(small){
  const P=[],C=[],N=[]
  const tri=(a,b,c,col)=>{
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1
    for(const p of [a,b,c]){P.push(...p);C.push(...col);N.push(n[0]/l,n[1]/l,n[2]/l)}
  }
  const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)}
  // A body between two profiles [z, low, high, half width], front to back.
  const hull=(list,col,top=col)=>{
    for(let i=1;i<list.length;i++){
      const [z,a,h,w]=list[i-1],[Z,A,H,W]=list[i]
      quad([-w,h,z],[w,h,z],[W,H,Z],[-W,H,Z],top)
      for(const s of [-1,1]){const q=[[s*w,a,z],[s*w,h,z],[s*W,H,Z],[s*W,A,Z]];s>0?quad(...q,col):quad(q[3],q[2],q[1],q[0],col)}
    }
    const [z,a,h,w]=list[0],[Z,A,H,W]=list.at(-1)
    quad([w,a,z],[w,h,z],[-w,h,z],[-w,a,z].map(v=>v),col);quad([-W,A,Z],[-W,H,Z],[W,H,Z],[W,A,Z],col)
  }
  const body=[.62,.62,.62],dark=[.055,.055,.06],seat=[.035,.034,.036],metal=[.42,.43,.45]
  hull([[.52,.28,.95,.17],[.40,.26,1.0,.2],[.30,.26,.62,.17]],body)          // shield
  hull([[.30,.24,.31,.17],[-.10,.24,.33,.17]],dark)                          // floor
  hull([[-.06,.24,.42,.12],[-.45,.26,.44,.14],[-.72,.34,.5,.1]],dark)
  hull([[-.08,.42,.66,.13],[-.42,.44,.74,.2],[-.86,.5,.78,.12]],body,seat)  // tail under the seat
  hull([[.02,.68,.76,.12],[-.44,.74,.83,.15],[-.70,.76,.84,.11]],seat)       // seat
  if(!small){
    hull([[.46,.96,1.08,.09],[.33,.98,1.06,.11]],body)
    quad([-.34,1.06,.36],[.34,1.06,.36],[.34,1.06,.30],[-.34,1.06,.30],dark);quad([.34,1.0,.36],[.34,1.06,.36],[-.34,1.06,.36],[-.34,1.0,.36],dark)
    for(const s of [-1,1])quad([s*.27,1.12,.36],[s*.37,1.12,.36],[s*.37,1.21,.34],[s*.27,1.21,.34],metal)
  }
  const n=small?6:10
  for(const z of [.62,-.62])for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,p=(q,x,r=.24)=>[x,.245+r*Math.sin(q),z+r*Math.cos(q)]
    quad(p(a,-.05),p(a,.05),p(b,.05),p(b,-.05),dark)
    if(!small||i%2)for(const x of [-.05,.05])x>0?tri([x,.245,z],p(b,x),p(a,x),small?dark:[.2,.2,.21]):tri([x,.245,z],p(a,x),p(b,x),small?dark:[.2,.2,.21])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3))
  return g
}
export function rowOf(scene,uniforms,small,max){
  const mesh=new T.InstancedMesh(shape(small),receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),uniforms),max)
  mesh.name='scooter-row';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
  const colour=new T.Color();mesh.setColorAt(0,colour)
  scene.add(mesh)
  return {
    begin(){mesh.count=0},
    put(m,s){
      if(mesh.count>=max)return
      const seed=s.finish??Math.round(s.x*31+s.z*57)
      mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,colour.setHex((PAINT[s.name]??PAINT[s.row%2?'chari':'maiti'])[(Math.imul(seed|0,-1640531527)>>>13)%6]))
    },
    end(){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true}
  }
}
