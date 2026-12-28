import {projectTerrain} from './terrain.js'
import {BufferGeometry,BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide,DynamicDrawUsage} from 'three'
import {length} from './navigation.js'

const MARKS=14,GAP=2.3,REACH=34
// Small painted arrows on the paving, hidden by anything in front of them. They
// follow the mapped lane and fade out with distance.
export function trail(scene,nodes,index){
  const place=new Float32Array(MARKS*12*3),paint=new Float32Array(MARKS*12*4)
  const g=new BufferGeometry()
  const position=new BufferAttribute(place,3).setUsage(DynamicDrawUsage),color=new BufferAttribute(paint,4).setUsage(DynamicDrawUsage)
  g.setAttribute('position',position);g.setAttribute('color',color)
  const mesh=new Mesh(g,new MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:DoubleSide}))
  mesh.material.forceSinglePass=true
  mesh.material.onBeforeCompile=projectTerrain
  mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;scene.add(mesh)
  return s=>{
    // Count from the destination so the arrows stay put as the player moves.
    let i=0,p=s.rail,n=s.front,metres=0,next=1.5+Math.max(0,s.lane-1.5)%GAP
    while(n!==-1&&metres<REACH&&i<MARKS*12){
      const q=nodes[n],d=length(p,q)
      if(d>.01){
        const dx=(q[0]-p[0])/d,dz=(q[1]-p[1])/d
        while(next<=metres+d&&next<REACH&&i<MARKS*12){
          const x=p[0]+(next-metres)*dx,z=p[1]+(next-metres)*dz
          const y=(index.raised(x,z)??0)+.12
          const fade=Math.min(1,(next-1.5)/1.2)*(1-(next/REACH)**2)
          const pt=(u,v)=>{
            place[i*3]=x+dx*u-dz*v;place[i*3+1]=y;place[i*3+2]=z+dz*u+dx*v
            paint[i*4]=1;paint[i*4+1]=.62;paint[i*4+2]=.08;paint[i*4+3]=fade;i++
          }
          for(const v of [-.27,.27]){pt(.24,0);pt(-.06,v);pt(-.24,v);pt(-.24,v);pt(.06,0);pt(.24,0)}
          next+=GAP
        }
      }
      metres+=d;p=q;n=s.field.next[n]
    }
    g.setDrawRange(0,i);position.needsUpdate=color.needsUpdate=true
  }
}
