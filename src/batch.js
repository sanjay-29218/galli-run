import {facets,rise,terrainOn} from './terrain.js'
import {Box3,Sphere,BufferAttribute,BufferGeometry,InterleavedBuffer,InterleavedBufferAttribute,Mesh} from 'three'
export const tint=(c,f)=>((Math.min(255,(c>>16)*f)<<16)|(Math.min(255,((c>>8)&255)*f)<<8)|Math.min(255,(c&255)*f))
export const rot=(x,z,a)=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]
export const offsets=(x,z,dx,dz,a)=>{const [u,v]=rot(dx,dz,a);return[x+u,z+v]}
export const ringPoints=ring=>Array.from({length:ring.length/2},(_,i)=>[ring[i*2]*.1,ring[i*2+1]*.1])
export const center=points=>points.reduce((c,p)=>[c[0]+p[0]/points.length,c[1]+p[1]/points.length],[0,0])
const boxRing=(x,z,w,d,a)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>offsets(x,z,u/2,v/2,a))
export const simpleQuad=[0,1,2,0,2,3]
// Direct-mapped vertex cache. Tiles emit adjacent quads and fans, so the
// reuses are mostly within a few vertices. Check all ten words on a hit:
// seams, face colours and bent normals must remain distinct. Collisions
// just cost an extra vertex. Keep triangle order for decals and shadow ranges.
function* indexed(data,g,street,parts){
  const src=data.buffer instanceof Float32Array?data.buffer.subarray(0,data.length):data
  const p=new Float32Array(src),bits=new Int32Array(p.buffer),count=p.length/10
  const index=count<65536?new Uint16Array(count):new Uint32Array(count)
  const heights=street?new Float32Array(count):null
  let n=0,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity
  let part=0
  const recent=new Int32Array(4096).fill(-1)
  for(let i=0,k=0;k<count;i+=10,k++){
    // About a millisecond's worth, so that a big tile never holds up a picture.
    if((k&8191)===8191)yield
    if(parts&&k===parts[part].end){
      save(parts[part++])
      x0=y0=z0=Infinity;x1=y1=z1=-Infinity
      recent.fill(-1)
    }
    const h=Math.imul(bits[i]^Math.imul(bits[i+1],31)^Math.imul(bits[i+2],131),0x9e3779b1)>>>20
    const prev=recent[h],j=prev*10
    if(prev>=0&&bits[i]===bits[j]&&bits[i+1]===bits[j+1]&&bits[i+2]===bits[j+2]&&
        bits[i+3]===bits[j+3]&&bits[i+4]===bits[j+4]&&bits[i+5]===bits[j+5]&&
        bits[i+6]===bits[j+6]&&bits[i+7]===bits[j+7]&&bits[i+8]===bits[j+8]&&bits[i+9]===bits[j+9]){
      index[k]=prev
      continue
    }
    const x=p[i],z=p[i+2],base=rise(x,z),y=p[i+1]+base
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)
    if(heights)heights[n]=base
    if(n!==k)for(let l=0;l<10;l++)p[10*n+l]=p[i+l]
    recent[h]=index[k]=n++
  }
  g.setIndex(new BufferAttribute(index instanceof Uint32Array&&n<65536?new Uint16Array(index):index,1))
  if(heights)g.setAttribute('siteRise',new BufferAttribute(heights.subarray(0,n),1))
  const box=g.boundingBox=new Box3()
  function save(range){
    const b=range.bounds=new Box3()
    b.min.set(x0,y0,z0);b.max.set(x1,y1,z1)
    b.expandByScalar(.1)
  }
  if(parts){
    save(parts[part])
    for(const range of parts)box.union(range.bounds)
  }else{box.min.set(x0,y0,z0);box.max.set(x1,y1,z1)}
  box.expandByScalar(.5) // prayer wheel rotation and CPU/GPU terrain rounding
  g.boundingSphere=box.getBoundingSphere(new Sphere())
  return new InterleavedBuffer(p.subarray(0,n*10),10)
}
function visible(frustum){return frustum.intersectsBox(this.geometry.boundingBox)}
const LAYOUT=[['position',3,0],['shade',3,3],['tile',1,6],['uv',2,7],['bend',1,9]]
class FloatStream {
  length=0
  buffer=new Float32Array(4096)
  push(x,y,z,r,g,b,id,u,v,bend){
    const n=this.length
    if(n+10>this.buffer.length){
      const next=new Float32Array(this.buffer.length*2)
      next.set(this.buffer)
      this.buffer=next
    }
    const a=this.buffer
    a[n]=x;a[n+1]=y;a[n+2]=z;a[n+3]=r;a[n+4]=g;a[n+5]=b
    a[n+6]=id;a[n+7]=u;a[n+8]=v;a[n+9]=bend
    this.length=n+10
  }
}
// A tile has one interleaved geometry and one draw call, irrespective of house count.
export class Batch {
  data=new FloatStream()
  constructor(subdivide=false){this.subdivide=terrainOn&&subdivide}
  part(bit){
    const list=this.parts??=[],start=list.at(-1)?.end??0,end=this.data.length/10
    if(end>start)list.push({bit,start,end})
  }
  blocker(p,q,y,top){
    const a=rise(p[0],p[1]),b=rise(q[0],q[1])
    this.walls.push(p[0],p[1],q[0],q[1],y+Math.max(a,b)+.05,top+Math.min(a,b)-.05)
  }
  // Long facades, roofs, bridge rails and kerbs cross multiple grades.
  // Keep local UVs continuous across the new edges.
  cut(points,c,id){
    facets(points,poly=>{
      for(let i=2;i<poly.length;i++)for(const p of [poly[0],poly[i-1],poly[i]])
        this.vert(p,p[2],c,id,p[3],p[4])
    })
  }
  // `n` is an optional smooth normal [x, y, z]; without it the face shades flat.
  vert(p,height,c,id,u,v,n){
    if(id>=110&&id<=112&&!this.cutout){this.cutout=true;this.cutAt=this.data.length/10} // plots: where the first leaf stands
    // Water is a surface of its own (src/water.js), drawn with the mesh of this batch.
    if(id===44&&globalThis.galliWater)return globalThis.galliWater.wetVertex(this.sea??=new FloatStream(),p,height,this.body,u,v)
    let bend=0
    if(n){
      const k=1/(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2])||1);let a=n[0]*k,b=n[2]*k
      if(n[1]<0){const t=(1-Math.abs(b))*(a<0?-1:1);b=(1-Math.abs(a))*(b<0?-1:1);a=t}
      bend=1+Math.round((a*.5+.5)*4094)*4096+Math.round((b*.5+.5)*4094)
    }
    this.data.push(p[0],height,p[1],(c>>16)/255,((c>>8)&255)/255,(c&255)/255,id,u,v,bend)
  }
  flat(pts,h,c,id=40,faces=simpleQuad,scale=3.6) {
    if(this.subdivide&&pts.some(p=>Math.abs(p[0]-pts[0][0])+Math.abs(p[1]-pts[0][1])>22)){
      for(let j=0;j<faces.length;j+=3)this.cut(faces.slice(j,j+3).map(i=>{
        const p=pts[i];return [p[0],p[1],h,p[0]/scale,p[1]/scale]
      }),c,id)
      return
    }
    for(const i of faces) { const p=pts[i];this.vert(p,h,c,id,p[0]/scale,p[1]/scale) }
  }
  wall(p,q,y,top,c,id=40,repeat=1,levels=1,up=p,vq=q){
    const dx=q[0]-p[0],dz=q[1]-p[1],norm=Math.hypot(dx,dz)||1
    if(this.subdivide&&norm>15)return this.cut([[...p,y,0,levels],[...q,y,repeat,levels],[...vq,top,repeat,0],[...up,top,0,0]],c,id)
    if(this.walls&&p===up&&q===vq&&top-y>2&&norm>1.6)this.blocker(p,q,y,top)
    const side=c
    this.vert(p,y,side,id,0,levels);this.vert(q,y,side,id,repeat,levels);this.vert(vq,top,side,id,repeat,0)
    this.vert(vq,top,side,id,repeat,0);this.vert(up,top,side,id,0,0);this.vert(p,y,side,id,0,levels)
  }
  box(x,z,w,d,y,h,c,a=0,side=40,roof=40,shrink=1) {
    const f=boxRing(x,z,w,d,a),t=shrink===1?f:boxRing(x,z,w*shrink,d*shrink,a)
    // Heritage panel 27 is a square carving. Stack whole panels on tall
    // posts so that a rosette doesn't stretch to the height of the gallery.
    for(let i=0;i<4;i++){
      const span=i%2?d:w
      const levels=side===27&&span>0?Math.max(1,Math.round(h/Math.max(.22,span))):1
      this.wall(f[i],f[(i+1)%4],y,y+h,c,side,1,levels,t[i],t[(i+1)%4])
    }
    this.flat(t,y+h,c,roof)
  }
  // Four corners in winding order, with individual heights for sloped roofs and wires.
  quad(corners,c,id=40,u=1,v=1,offsetX=0,offsetY=0) {
    if(this.subdivide){
      const a=corners[0][0],b=corners[2][0]
      if(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])>18)
        return this.cut(corners.map(([p,h],i)=>[...p,h,offsetX+((i===1||i===2)?u:0),offsetY+(i<2?v:0)]),c,id)
    }
    if(this.walls&&corners[2][1]-corners[0][1]>2&&corners[0][0]===corners[3][0]&&corners[1][0]===corners[2][0]&&
       corners[0][1]===corners[1][1]&&corners[2][1]===corners[3][1]&&!(id>=110&&id<=112))
      this.blocker(corners[0][0],corners[1][0],corners[0][1],corners[2][1])
    for(const i of simpleQuad){
      const [p,h]=corners[i]
      this.vert(p,h,c,id,offsetX+((i===1||i===2)?u:0),offsetY+(i<2?v:0))
    }
  }
  beam(p,q,bottom,top,width,c,id=40){
    const dx=q[0]-p[0],dz=q[1]-p[1],norm=Math.hypot(dx,dz)||1
    const ox=-dz*width/(2*norm),oz=dx*width/(2*norm),v=Math.hypot(norm,top-bottom)/Math.max(.2,id===27?width:width*3)
    const a=[p[0]-ox,p[1]-oz],b=[p[0]+ox,p[1]+oz],d=[q[0]-ox,q[1]-oz],e=[q[0]+ox,q[1]+oz]
    this.quad([[a,bottom],[b,bottom],[e,top],[d,top]],c,id,1,v)
    for(const [f,g] of [[a,d],[b,e]])this.quad([[f,bottom-width],[g,top-width],[g,top],[f,bottom]],c,id,v,1)
    this.quad([[a,bottom-width],[b,bottom-width],[e,top-width],[d,top-width]],c,id,1,v)
  }
  // A turned shape with smooth sides: domes, spires, vases, columns, tyres. `profile` is
  // a list of [radius, height] from bottom to top; repeat a point for a sharp edge.
  // One texture repeat covers `metres`.
  lathe(x,z,profile,c,id=40,n=32,metres=2){
    const slope=profile.map((p,i)=>{
      const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
      let a=profile[i-1],b=profile[i+1]
      if(!a||same(a,p))a=p
      if(!b||same(b,p))b=p
      const dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1
      return [dy/l,-dr/l]
    })
    let along=0
    const wide=Math.max(...profile.map(p=>p[0])),around=Math.max(1,Math.round(6.283*wide/metres))
    for(let j=1;j<profile.length;j++){
      const [r0,y0]=profile[j-1],[r1,y1]=profile[j],step=Math.hypot(r1-r0,y1-y0)
      if(step<1e-6)continue
      const v0=-along/metres,v1=-(along+=step)/metres
      for(let i=0;i<n;i++){
        const at=(k,r,y,s,v)=>{const a=6.283185*k/n,C=Math.cos(a),S=Math.sin(a);return [[x+C*r,z+S*r],y,c,id,k/n*around,v,[C*s[0],s[1],S*s[0]]]}
        const a=at(i,r0,y0,slope[j-1],v0),b=at(i+1,r0,y0,slope[j-1],v0),d=at(i+1,r1,y1,slope[j],v1),e=at(i,r1,y1,slope[j],v1)
        if(r0>0){this.vert(...a);this.vert(...b);this.vert(...d)}
        if(r1>0){this.vert(...d);this.vert(...e);this.vert(...a)}
      }
    }
  }
  // A smooth rounded body, for statues, boulders and clipped shrubs.
  blob(x,z,y,rx,ry,rz,c,id=40,n=14,a=0,metres=1){
    const m=Math.max(4,Math.round(n/2)),at=(i,j)=>{
      const u=6.283185*i/n,v=Math.PI*(j/m-.5),C=Math.cos(v),p=[Math.cos(u)*C,Math.sin(v),Math.sin(u)*C]
      const [dx,dz]=rot(p[0]*rx,p[2]*rz,a),[nx,nz]=rot(p[0]/rx,p[2]/rz,a)
      return [[x+dx,z+dz],y+p[1]*ry,c,id,i/n*Math.max(1,Math.round(6.28*rx/metres)),-j/m*Math.max(1,Math.round(3.14*ry/metres)),[nx,p[1]/ry,nz]]
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){
      const a0=at(i,j),b=at(i+1,j),d=at(i+1,j+1),e=at(i,j+1)
      if(j){this.vert(...a0);this.vert(...b);this.vert(...d)}
      if(j<m-1){this.vert(...d);this.vert(...e);this.vert(...a0)}
    }
  }
  drum(x,z,y,r,h,c,id=40,rt=r,n=12){
    const circle=(i,k)=>[x+k*Math.cos(6.283185*i/n),z+k*Math.sin(6.283185*i/n)]
    const lean=(r-rt)/(h||1),round=i=>[Math.cos(6.283185*i/n),lean,Math.sin(6.283185*i/n)]
    for(let i=0;i<n;i++){
      const a=circle(i,r),b=circle(i+1,r),d=circle(i+1,rt),e=circle(i,rt)
      if(n<10)this.wall(a,b,y,y+h,c,id,1,1,e,d)
      else{
        const p=round(i),q=round(i+1)
        this.vert(a,y,c,id,0,1,p);this.vert(b,y,c,id,1,1,q);this.vert(d,y+h,c,id,1,0,q)
        this.vert(d,y+h,c,id,1,0,q);this.vert(e,y+h,c,id,0,0,p);this.vert(a,y,c,id,0,1,p)
      }
      if(rt>0){
        this.vert(d,y+h,c,id,0,1);this.vert(e,y+h,c,id,1,1);this.vert([x,z],y+h,c,id,.5,0)
      }
    }
  }
  finish(mat){
    const work=this.finishing(mat)
    for(;;){const {done,value}=work.next();if(done)return value}
  }
  // The same in steps, for whoever builds while the game runs.
  *finishing(mat){
    const water=this.sea&&(yield* this.surface(mat))
    if(!this.data.length)return water??null
    if(this.data.buffer&&!(this.data instanceof Float32Array))this.data=this.data.buffer.subarray(0,this.data.length)
    const g=new BufferGeometry(),storage=yield* indexed(this.data,g,mat?.defines?.STREET,this.parts)
    for(const [key,size,offset] of LAYOUT)g.setAttribute(key,new InterleavedBufferAttribute(storage,size,offset))
    const mesh=new Mesh(g,mat)
    // Batch positions are already in world space, including in the shadow pass.
    mesh.matrixAutoUpdate=false
    mesh.intersectsFrustum=visible
    if(water){mesh.add(water);g.addEventListener('dispose',()=>water.geometry.dispose())}
    return mesh
  }
  *surface(mat){
    const {street,plain,dress}=globalThis.galliWater,skin=mat?.defines?.STREET?street:plain
    const g=new BufferGeometry(),storage=yield* indexed(this.sea,g,skin.defines.STREET)
    for(const [key,size,offset] of LAYOUT)g.setAttribute(key,new InterleavedBufferAttribute(storage,size,offset))
    const mesh=dress(new Mesh(g,skin))
    mesh.matrixAutoUpdate=false
    mesh.intersectsFrustum=visible
    return mesh
  }
}
