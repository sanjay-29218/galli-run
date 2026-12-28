import {Box3,Frustum,Matrix4} from 'three'
import {rise} from './terrain.js'

// Conservative portals made from real, uninterrupted vertical quads. No
// inference from footprints (some streets pass underneath buildings).
// A box must be behind the wall and wholly inside all four edge planes.
// Keep testing in world space so intersections with the screen edge are safe.
export function streetVisibility(){
  const frustum=new Frustum(),matrix=new Matrix4(),box=new Box3(),hidden=[]
  // 15 floats per blocker: 3 vertical planes [nx,nz,d] (b=0) + 2 pitch planes [a,b,c] (d=0).
  const planes=new Float64Array(64*15)
  let n=0,ex=0,ey=0,ez=0
  function prepare(camera,cache){
    n=0
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const {x,y,z}=camera.position
    ex=x;ey=y;ez=z
    if(y-rise(x,z)>16)return
    const me=camera.matrixWorld.elements,fx=-me[8],fz=-me[10]
    for(const {mesh,walls} of cache){
      if(!mesh.visible||!walls||!frustum.intersectsBox(mesh.geometry.boundingBox))continue
      for(let k=0;k<walls.length;k+=6){
        const ax=walls[k]-x,az=walls[k+1]-z,bx=walls[k+2]-x,bz=walls[k+3]-z
        if(Math.abs(ax+bx)>56||Math.abs(az+bz)>56)continue
        // Skip walls wholly behind the camera plane: nothing in the frustum lies behind them.
        if(ax*fx+az*fz<=0&&bx*fx+bz*fz<=0)continue
        const low=walls[k+4]-y,high=walls[k+5]-y
        const length=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/length,tz=(bz-az)/length
        let nx=-tz,nz=tx,d=ax*nx+az*nz
        if(d<0){nx=-nx;nz=-nz;d=-d}
        if(!(d>.8&&length>.18*d&&high-low>.12*d))continue
        const left=ax*tx+az*tz+.04,right=left+length-.08
        planes[n]=nx;planes[n+1]=nz;planes[n+2]=d+.15
        planes[n+3]=d*tx-left*nx;planes[n+4]=d*tz-left*nz;planes[n+5]=0
        planes[n+6]=right*nx-d*tx;planes[n+7]=right*nz-d*tz;planes[n+8]=0
        planes[n+9]=-low*nx;planes[n+10]=d;planes[n+11]=-low*nz
        planes[n+12]=high*nx;planes[n+13]=-d;planes[n+14]=high*nz
        n+=15
        if(n===planes.length)return
      }
    }
  }
  function behind(bounds){
    if(!n)return false
    const {min,max}=bounds
    const x0=min.x-ex,x1=max.x-ex,y0=min.y-ey,y1=max.y-ey,z0=min.z-ez,z1=max.z-ez
    for(let k=0;k<n;k+=15){
      const a0=planes[k],c0=planes[k+1]
      if(a0*(a0<0?x1:x0)+c0*(c0<0?z1:z0)<=planes[k+2])continue
      const a1=planes[k+3],c1=planes[k+4]
      if(a1*(a1<0?x1:x0)+c1*(c1<0?z1:z0)<=0)continue
      const a2=planes[k+6],c2=planes[k+7]
      if(a2*(a2<0?x1:x0)+c2*(c2<0?z1:z0)<=0)continue
      const a3=planes[k+9],b3=planes[k+10],c3=planes[k+11]
      if(a3*(a3<0?x1:x0)+b3*(b3<0?y1:y0)+c3*(c3<0?z1:z0)<=0)continue
      const a4=planes[k+12],b4=planes[k+13],c4=planes[k+14]
      if(a4*(a4<0?x1:x0)+b4*(b4<0?y1:y0)+c4*(c4<0?z1:z0)<=0)continue
      return true
    }
    return false
  }
  function hide(o){hidden.push(o);o.visible=false}
  function cull(camera,cache,walkers){
    prepare(camera,cache)
    if(n){
      for(const {mesh} of cache)if(mesh.visible&&behind(mesh.geometry.boundingBox))hide(mesh)
      for(const {root,fight} of walkers)if(root.visible&&!fight){
        const {x,y,z}=root.position,h=y+rise(x,z)
        box.min.set(x-1.6,h-1,z-1.6);box.max.set(x+1.6,h+3,z+1.6)
        if(behind(box))hide(root)
      }
    }
  }
  function restore(){
    for(const o of hidden)o.visible=true
    hidden.length=0
  }
  return {cull,restore,behind}
}

// A wide mesh remains a single draw. Compact just its index ranges when
// a 64 m sub-block enters/leaves the view or is replaced by a detailed one.
// The vertices stay immutable on the GPU through camera and LOD changes.
export function tiledMesh(mesh,parts,tile,visibility){
  if(!mesh)return null
  const g=mesh.geometry,index=g.index,range={start:0,count:0}
  let last=-1,source=null
  mesh.intersectsFrustum=frustum=>{
    if(!frustum.intersectsBox(g.boundingBox))return false
    let mask=0
    for(let i=0;i<parts.length;i++){
      const part=parts[i]
      if(!(tile?.mask&part.bit)&&frustum.intersectsBox(part.bounds)&&!visibility.behind(part.bounds))mask|=part.bit
    }
    if(!mask)return false
    if(mask!==last){
      last=mask
      source??=index.array.slice()
      let count=0
      for(let i=0;i<parts.length;i++){
        const {bit,start,end}=parts[i]
        if(mask&bit){
          index.array.set(source.subarray(start,end),count)
          count+=end-start
        }
      }
      g.setDrawRange(0,count)
      range.count=count;index.updateRanges[0]=range;index.updateRanges.length=1;index.needsUpdate=true
    }
    return true
  }
  return mesh
}
