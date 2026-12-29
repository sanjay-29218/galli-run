// Triangles where they show. While a place that opts in is being drawn, its
// batch chooses the number of sides from the real size of each part, turns
// thin bars into crossed strips and leaves out faces buried in masonry.
// Quality levels 1 and 0 go further and drop the smallest ornaments.
import {statue as carve} from '../statues.js'
export const level=()=>globalThis.galliLevel??2
// How many of n repeated small things to make at this level.
export const some=(n,k1=.6,k0=.35)=>{const l=level();return l>1?n:Math.max(1,Math.round(n*(l?k1:k0)))}
export const statue=(b,name,at,y,a,k,tint,id=53,lod=0,relief=false)=>{
  const l=b.lean?level():2
  // Two steps down only for figures that are small to begin with.
  return carve(b,name,at,y,a,k,tint,id,Math.min(2,lod+(l>1?0:l?(k<.8?1:0):(k<.5?2:1))),relief)
}
const tau=2*Math.PI
const sides=(r,n)=>{
  const l=level(),k=r<.035?4:r<.07?5:r<.13?6:r<.24?8:r<.42?10:r<.8?14:r<1.5?20:n
  return Math.min(n,l>1?k:Math.max(4,Math.round(k*(l?.8:.65))))
}
const own={
  beam(p,q,bottom,top,width,c,id=40){
    const l=level(),thin=l>1?.1:l?.15:.2
    if(!this.whole&&l<2&&Math.hypot(q[0]-p[0],q[1]-p[1],top-bottom)<(l?.07:.13))return
    if(width>=thin)return this.full.beam.call(this,p,q,bottom,top,width,c,id)
    const dx=q[0]-p[0],dz=q[1]-p[1],n=Math.hypot(dx,dz)||1,ox=-dz*width/(2*n),oz=dx*width/(2*n)
    const v=Math.hypot(n,top-bottom)/Math.max(.2,width*3),h=width/2
    // A steep bar needs its second strip along its own run instead.
    this.quad([[[p[0]-ox,p[1]-oz],bottom-h],[[p[0]+ox,p[1]+oz],bottom-h],[[q[0]+ox,q[1]+oz],top-h],[[q[0]-ox,q[1]-oz],top-h]],c,id,1,v)
    if(Math.abs(top-bottom)>2*n){
      const ux=dx/n*h,uz=dz/n*h
      this.quad([[[p[0]-ux,p[1]-uz],bottom-h],[[p[0]+ux,p[1]+uz],bottom-h],[[q[0]+ux,q[1]+uz],top-h],[[q[0]-ux,q[1]-uz],top-h]],c,id,1,v)
    }else this.quad([[p,bottom-width],[q,top-width],[q,top],[p,bottom]],c,id,v,1)
  },
  box(x,z,w,d,y,h,c,a=0,side=40,roof=40,shrink=1){
    const l=level(),big=Math.max(w,d)
    if(!this.whole&&l<2&&Math.max(big,h)<(l?.12:.22))return
    if(big<(l>1?.06:.09)&&h>.25){
      const u=[Math.cos(a)*w/2,Math.sin(a)*w/2],v=[-Math.sin(a)*d/2,Math.cos(a)*d/2]
      this.wall([x-u[0],z-u[1]],[x+u[0],z+u[1]],y,y+h,c,side,1,Math.max(1,Math.round(h/.4)))
      return this.wall([x-v[0],z-v[1]],[x+v[0],z+v[1]],y,y+h,c,side,1,Math.max(1,Math.round(h/.4)))
    }
    const C=Math.cos(a),S=Math.sin(a),at=(i,k)=>{const u=[-w,w,w,-w][i]/2*k,v=[-d,-d,d,d][i]/2*k;return [x+u*C-v*S,z+u*S+v*C]}
    const f=[at(0,1),at(1,1),at(2,1),at(3,1)],t=shrink===1?f:[at(0,shrink),at(1,shrink),at(2,shrink),at(3,shrink)]
    for(let i=0;i<4;i++){
      const j=(i+1)%4,span=i%2?d:w
      if(this.mass.length&&buried(this.mass,y,y+h,f[i],f[j],t[i],t[j]))continue
      this.wall(f[i],f[j],y,y+h,c,side,1,side===27&&span>0?Math.max(1,Math.round(h/Math.max(.22,span))):1,t[i],t[j])
    }
    // Nobody in the street sees the top of a thin ledge above his head.
    if(l<2&&y+h>2.3&&Math.min(w,d)<(l?.35:.7)&&!this.whole)return
    if(!(this.mass.length&&buried(this.mass,y+h-.004,y+h-.004,...t)))this.flat(t,y+h,c,roof)
  },
  drum(x,z,y,r,h,c,id=40,rt=r,n=12){
    const l=level(),R=Math.max(r,rt)
    if(!this.whole&&l<2&&Math.max(2*R,h)<(l?.07:.12)&&id!==89)return
    n=R<.035&&id!==89&&h>.12?3:sides(R,n)
    const lean=(r-rt)/(h||1),at=i=>[Math.cos(tau*i/n),Math.sin(tau*i/n)]
    for(let i=0;i<n;i++){
      const [a,A]=at(i),[b,B]=at(i+1),p=[a,lean,A],q=[b,lean,B]
      this.vert([x+r*a,z+r*A],y,c,id,0,1,p);this.vert([x+r*b,z+r*B],y,c,id,1,1,q);this.vert([x+rt*b,z+rt*B],y+h,c,id,1,0,q)
      if(rt>.004){this.vert([x+rt*b,z+rt*B],y+h,c,id,1,0,q);this.vert([x+rt*a,z+rt*A],y+h,c,id,0,0,p);this.vert([x+r*a,z+r*A],y,c,id,0,1,p)}
      if(rt>.035){this.vert([x+rt*b,z+rt*B],y+h,c,id,0,1);this.vert([x+rt*a,z+rt*A],y+h,c,id,1,1);this.vert([x,z],y+h,c,id,.5,0)}
    }
  },
  lathe(x,z,profile,c,id=40,n=32,metres=2){
    let R=0,lo=1e9,hi=-1e9;for(const [r,h] of profile){R=Math.max(R,r);lo=Math.min(lo,h);hi=Math.max(hi,h)}
    if(!this.whole&&level()<2&&Math.max(2*R,hi-lo)<(level()?.08:.14))return
    // Steps finer than a hair on a small turned piece are not worth a ring.
    const fine=level()>1?.012:level()?.025:.04
    if(profile.length>4&&R<.5)profile=profile.filter((p,i,l)=>!i||i===l.length-1||Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1])>fine||l[i-1][0]===p[0]&&l[i-1][1]===p[1])
    return this.full.lathe.call(this,x,z,profile,c,id,sides(R,n),metres)
  },
  blob(x,z,y,rx,ry,rz,c,id=40,n=14,a=0,metres=1){
    const l=level(),R=Math.max(rx,ry,rz),most=n*(2*Math.max(4,Math.round(n/2))-2)
    if(!this.whole&&l<2&&R<(l?.03:.055))return
    let [N,m]=R<.045?[4,2]:R<.09?[5,3]:R<.17?[6,4]:R<.4?[8,4]:[n,Math.max(4,Math.round(n/2))]
    if(l<2){N=Math.max(4,Math.round(N*(l?.8:.65)));m=Math.max(2,Math.round(m*(l?.8:.65)))}
    if(N*(2*m-2)>most)return this.full.blob.call(this,x,z,y,rx,ry,rz,c,id,n,a,metres)
    const C=Math.cos(a),S=Math.sin(a),at=(i,j)=>{
      const u=tau*i/N,v=Math.PI*(j/m-.5),k=Math.cos(v),p=Math.cos(u)*k,q=Math.sin(v),r=Math.sin(u)*k
      return [[x+p*rx*C-r*rz*S,z+p*rx*S+r*rz*C],y+q*ry,c,id,i/N,-j/m,[p/rx*C-r/rz*S,q/ry,p/rx*S+r/rz*C]]
    }
    for(let j=0;j<m;j++)for(let i=0;i<N;i++){
      const A=at(i,j),D=at(i+1,j+1)
      if(j){this.vert(...A);this.vert(...at(i+1,j));this.vert(...D)}
      if(j<m-1){this.vert(...D);this.vert(...at(i,j+1));this.vert(...A)}
    }
  }
}
// Do these points all lie inside one solid block, from lo to hi?
function buried(mass,lo,hi,...pts){
  for(const m of mass){
    if(lo<m.lo||hi>m.hi)continue
    let k=0
    for(;k<pts.length;k++){
      const x=pts[k][0]-m.x,z=pts[k][1]-m.z
      if(Math.abs(x*m.c+z*m.s)>m.w||Math.abs(z*m.c-x*m.s)>m.d)break
    }
    if(k===pts.length)return true
  }
  return false
}
export function solid(b,x,z,w,d,a,lo,hi){b.mass?.push({x,z,w:w/2+.006,d:d/2+.006,c:Math.cos(a),s:Math.sin(a),lo:lo-.02,hi:hi+.006})}
export function begin(b){
  if(b.lean)return
  const p=Object.getPrototypeOf(b)
  b.lean=true;b.whole=0;b.mass=[];b.full={beam:p.beam,lathe:p.lathe,blob:p.blob}
  Object.assign(b,own)
}
export function end(b){for(const k of [...Object.keys(own),'lean','whole','mass','full'])delete b[k]}
// Wraps the draw function of a place. The far silhouette stays as it was.
export function lean(draw){
  return function*(b,near){
    if(!near)return yield* draw(b,near)??[]
    begin(b)
    try{yield* draw(b,near)??[]}finally{end(b)}
  }
}
// A sloping raised seam on a roof: two faces are all one can see of it.
export function rib(b,p,q,y,Y,w,c,id){
  const dx=q[0]-p[0],dz=q[1]-p[1],n=Math.hypot(dx,dz)||1,ox=-dz*w/(1.6*n),oz=dx*w/(1.6*n)
  for(const s of [-1,1])b.quad([[[p[0]+s*ox,p[1]+s*oz],y-w*.9],[p,y],[q,Y],[[q[0]+s*ox,q[1]+s*oz],Y-w*.9]],c,id,.3,Math.hypot(n,Y-y))
}
// Bell with its leaf under an eave: a four-sided skirt on a flat strap.
export function leaf(b,f,u,v,y,on=1,k=1,c=0xbe9159){
  if(!on)return
  const r=.075*k,h=.17*k,ring=[f(u-r,v-r),f(u+r,v-r),f(u+r,v+r),f(u-r,v+r)],top=f(u,v)
  for(let i=0;i<4;i++)b.quad([[ring[i],y-h*2],[ring[(i+1)%4],y-h*2],[top,y-h],[top,y-h]],c,56)
  b.quad([[f(u-.012,v),y-h*1.15],[f(u+.012,v),y-h*1.15],[f(u+.012,v),y],[f(u-.012,v),y]],c,56)
}
// Rafter under a roof: its top is hidden against the boards.
export function rafter(b,p,q,y,Y,w,c,id){
  if(!b.lean)return b.beam(p,q,y,Y,w,c,id)
  const dx=q[0]-p[0],dz=q[1]-p[1],n=Math.hypot(dx,dz)||1,ox=-dz*w/(2*n),oz=dx*w/(2*n),v=Math.hypot(n,Y-y)/Math.max(.2,id===27?w:w*3)
  const a=[p[0]-ox,p[1]-oz],e=[p[0]+ox,p[1]+oz],d=[q[0]-ox,q[1]-oz],g=[q[0]+ox,q[1]+oz]
  b.quad([[a,y-w],[e,y-w],[g,Y-w],[d,Y-w]],c,id,1,v)
  for(const [i,j] of [[a,d],[e,g]])b.quad([[i,y-w],[j,Y-w],[j,Y],[i,y]],c,id,v,1)
}
