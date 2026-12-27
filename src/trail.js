import { BufferGeometry, BufferAttribute, Mesh, MeshBasicMaterial, DoubleSide, DynamicDrawUsage } from 'three'
import { length } from './navigation.js'

// Ground-level chevrons are depth tested with the buildings and the runner.
export function trail(scene,nodes){
  const array=new Float32Array(12*12*3)
  const g=new BufferGeometry(),attribute=new BufferAttribute(array,3).setUsage(DynamicDrawUsage)
  g.setAttribute('position',attribute)
  const mesh=new Mesh(g,new MeshBasicMaterial({color:0xffcf29,side:DoubleSide}))
  mesh.frustumCulled=false;scene.add(mesh)
  return s=>{
    let i=0,p=s.pos,n=s.front,meters=0,next=2.4+(3.1-s.travel%3.1)
    const vertex=(x,z)=>{array[i++]=x;array[i++]=.096;array[i++]=z}
    while(n!==-1&&meters<34&&i<array.length){
      const q=nodes[n],d=length(p,q)
      if(d>.01){
        const dx=(q[0]-p[0])/d,dz=(q[1]-p[1])/d
        while(next<=meters+d&&next<34&&i<array.length){
          const x=p[0]+(next-meters)*dx,z=p[1]+(next-meters)*dz
          const pt=(u,v)=>vertex(x+dx*u-dz*v,z+dz*u+dx*v)
          for(const side of [-.59,.59]){
            pt(.39,0);pt(0,side);pt(-.31,side);pt(-.31,side);pt(.08,0);pt(.39,0)
          }
          next+=3.1
        }
      }
      meters+=d;p=q;n=s.field.next[n]
    }
    g.setDrawRange(0,i/3);attribute.needsUpdate=true
  }
}
