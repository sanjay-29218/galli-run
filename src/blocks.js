import {BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Mesh, Sphere, Vector3, Frustum, Matrix4, ShapeUtils, Vector2} from 'three'
import {landmark,sites} from './landmarks/index.js'
const SIZE=64, WHITE=0xffffff
const tint=(c,f)=>((Math.min(255,(c>>16)*f)<<16)|(Math.min(255,((c>>8)&255)*f)<<8)|Math.min(255,(c&255)*f))
const rot=(x,z,a)=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]
const offsets=(x,z,dx,dz,a)=>{const [u,v]=rot(dx,dz,a);return[x+u,z+v]}
const ringPoints=ring=>Array.from({length:ring.length/2},(_,i)=>[ring[i*2]*.1,ring[i*2+1]*.1])
const center=points=>points.reduce((c,p)=>[c[0]+p[0]/points.length,c[1]+p[1]/points.length],[0,0])
const boxRing=(x,z,w,d,a)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>offsets(x,z,u/2,v/2,a))
const simpleQuad=[0,1,2,0,2,3]
// A tile has one interleaved geometry and one draw call, irrespective of house count.
class Batch {
  data=[]
  vert(p,height,c,id,u,v){
    this.data.push(p[0],height,p[1],(c>>16)/255,((c>>8)&255)/255,(c&255)/255,id,u,v)
  }
  flat(pts,h,c,id=40,faces=simpleQuad,scale=3.6) {
    for(const i of faces) { const p=pts[i];this.vert(p,h,c,id,p[0]/scale,p[1]/scale) }
  }
  wall(p,q,y,top,c,id=40,repeat=1,levels=1,up=p,vq=q){
    const dx=q[0]-p[0],dz=q[1]-p[1],norm=Math.hypot(dx,dz)||1
    const side=c
    this.vert(p,y,side,id,0,levels);this.vert(q,y,side,id,repeat,levels);this.vert(vq,top,side,id,repeat,0)
    this.vert(vq,top,side,id,repeat,0);this.vert(up,top,side,id,0,0);this.vert(p,y,side,id,0,levels)
  }
  box(x,z,w,d,y,h,c,a=0,side=40,roof=40,shrink=1) {
    const f=boxRing(x,z,w,d,a),t=shrink===1?f:boxRing(x,z,w*shrink,d*shrink,a)
    for(let i=0;i<4;i++)this.wall(f[i],f[(i+1)%4],y,y+h,c,side,1,1,t[i],t[(i+1)%4])
    this.flat(t,y+h,c,roof)
  }
  // Four corners in winding order, with individual heights for sloped roofs and wires.
  quad(corners,c,id=40,u=1,v=1,offsetX=0,offsetY=0) {
    for(const i of simpleQuad){
      const [p,h]=corners[i]
      this.vert(p,h,c,id,offsetX+((i===1||i===2)?u:0),offsetY+(i<2?v:0))
    }
  }
  beam(p,q,bottom,top,width,c,id=40){
    const dx=q[0]-p[0],dz=q[1]-p[1],norm=Math.hypot(dx,dz)||1
    const ox=-dz*width/(2*norm),oz=dx*width/(2*norm),v=Math.hypot(norm,top-bottom)/Math.max(.2,width*3)
    const a=[p[0]-ox,p[1]-oz],b=[p[0]+ox,p[1]+oz],d=[q[0]-ox,q[1]-oz],e=[q[0]+ox,q[1]+oz]
    this.quad([[a,bottom],[b,bottom],[e,top],[d,top]],c,id,1,v)
    for(const [f,g] of [[a,d],[b,e]])this.quad([[f,bottom-width],[g,top-width],[g,top],[f,bottom]],c,id,v,1)
    this.quad([[a,bottom-width],[b,bottom-width],[e,top-width],[d,top-width]],c,id,1,v)
  }
  drum(x,z,y,r,h,c,id=40,rt=r,n=12){
    const circle=(i,k)=>[x+k*Math.cos(6.283185*i/n),z+k*Math.sin(6.283185*i/n)]
    for(let i=0;i<n;i++){
      const a=circle(i,r),b=circle(i+1,r),d=circle(i+1,rt),e=circle(i,rt)
      this.wall(a,b,y,y+h,c,id,1,1,e,d)
      if(rt>0){
        this.vert(d,y+h,c,id,0,1);this.vert(e,y+h,c,id,1,1);this.vert([x,z],y+h,c,id,.5,0)
      }
    }
  }
  finish(mat) {
    if(!this.data.length)return null
    const g=new BufferGeometry(),storage=new InterleavedBuffer(new Float32Array(this.data),9)
    for(const [key,size,offset] of [['position',3,0],['shade',3,3],['tile',1,6],['uv',2,7]]){
      g.setAttribute(key,new InterleavedBufferAttribute(storage,size,offset))
    }
    g.computeBoundingSphere()
    return new Mesh(g,mat)
  }
}
// Kathmandu's timber pavilions have a wide sheltering roof, an open colonnade
// and a narrow, rising corner to the tiled eaves. Keep the footprint from OSM.
function mandir(batch,poly,levels,h,seed){
  const [x,z]=center(poly)
  const a=Math.atan2(poly[1][1]-poly[0][1],poly[1][0]-poly[0][0])
  const local=poly.map(([u,v])=>rot(u-x,v-z,-a))
  const w=Math.max(2.8,...local.map(p=>Math.abs(p[0])*2)),d=Math.max(2.8,...local.map(p=>Math.abs(p[1])*2))
  const toWorld=(u,v)=>offsets(x,z,u,v,a)
  const box=(u,v,s,t,y,height,color,id=40,roof=40,scale=1)=>batch.box(...toWorld(u,v),s,t,y,height,color,a,id,roof,scale)
  const kastha=seed===34097
  const wood=0xc7a798,stone=0xddd2c6
  const base=kastha?1.16:Math.min(h*.18,3.8)
  const steps=Math.max(3,Math.round(base/.2))
  for(let j=0;j<steps;j++){
    const k=1.005-j/steps*(kastha?.12:.21)
    box(0,0,w*k,d*k,base*j/steps,base/steps,0xbca38b,37,33)
    box(0,0,w*k+.032,d*k+.032,base*(j+.83)/steps,base*.18/steps,stone,33,33)
  }
  const fractions=levels===3?[.439,.333,.228]:levels===2?[.58,.42]:[1]
  let y=base
  for(let i=0;i<levels;i++){
    const k=levels===3?[1,.706,.378][i]:[1,.586][i],tw=w*k,td=d*k
    const rise=(h-base)*fractions[i],frame=rise*(i===0?.575:.525),ey=y+frame
    const core=i===0&&kastha?.54:i===levels-1?.61:.62
    const sided=(j,u,v,scale=1)=>{
      const s=j===0||j===3?-1:1
      return j%2?toWorld(s*(tw*scale/2+v),td*u*scale):toWorld(tw*u*scale,s*(td*scale/2+v))
    }
    box(0,0,tw*.84,td*.84,y,.17,wood,30,30)
    // Back wall is recessed several metres behind the timber gallery.
    for(let j=0;j<4;j++){
      const len=j%2?td:tw,n=Math.max(2,Math.round(len*.82/2.1))
      const b=sided(j,-.5,0,core),e=sided(j,.5,0,core)
      const openings=Math.max(1,Math.round(len*core/2.7))
      if(i===0){
        batch.wall(b,e,y,ey,0xbcaba0,31,openings)
      }else if(i===levels-1){
        batch.wall(b,e,y,ey,0xead3bf,29,Math.max(2,n*2),2)
      }else{
        batch.wall(b,e,y,ey,0xccb7a2,4,openings)
      }
      const span=.80
      const end=sided(j,.5,0,span),start=sided(j,-.5,0,span)
      const rail=(lo,hi,color,texture,repeat=1)=>batch.wall(start,end,lo,hi,color,texture,repeat)
      rail(y,y+.23,0xe1c2a7,28,n*2)
      rail(ey-.49,ey-.19,0xd6b590,28,n*3)
      rail(ey-.19,ey,0xd8b39b,30,n)
      if(i===0||i!==levels-1){
        for(let r=0;r<n;r++){
          if(i===0&&Math.abs(r+.5-n/2)<1.55)continue
          const p=sided(j,r/n-.5,0,span),q=sided(j,(r+1)/n-.5,0,span)
          batch.wall(p,q,y+.25,y+.98,wood,29,3,2)
          batch.beam(p,q,y+1.06,y+1.06,.105,wood,30)
        }
      }
      for(let r=0;r<n;r++){
        const u=r/n-.5, p=sided(j,u,0,span)
        const ss=Math.min(.34,frame*.079)
        batch.box(...p,ss,ss,y,frame-.27,wood,a,30)
        batch.box(...p,ss*1.24,ss*1.24,y+.14,.41,0xe7d2bc,a,27)
        batch.box(...p,ss*1.45,ss*1.45,ey-.86,.41,0xe8d2be,a,27)
        batch.box(...p,ss*2.6,ss*1.68,ey-.58,.19,0xd6b286,a,28)
        // Diagonal carved roof struts, with finer rafters above.
        if(i!==levels-1||levels===1)batch.beam(p,sided(j,u,0,1.018),ey-frame*.39,ey+.12,.18,0xe5cdbb,27)
      }
      const rafters=Math.ceil(len/.63)
      for(let j2=0;j2<rafters;j2++){
        const u=j2/rafters-.5
        batch.beam(sided(j,u,0,.78),sided(j,u,0,1.065),ey-.055,ey+.015,.12,wood,30)
      }
      // Each sloping face is tessellated at the corners and in the downslope direction.
      const cap=i===levels-1?(levels===3?.056:.105):i===0?.621:.368
      const scale=t=>1.084+(cap-1.084)*t
      const edge=(u,t)=>[sided(j,u,0,scale(t)),ey+.255+(rise-frame-.255)*(.56*t+.44*t*t)+
        Math.pow(Math.abs(u*2),9)*(.14+.16*k)*(1-t)]
      const across=12
      for(let m=0;m<across;m++){
        const u=m/across-.5,v=(m+1)/across-.5
        const [p,f]=edge(u,0),[q,g]=edge(v,0)
        batch.quad([[p,f-.25],[q,g-.25],[q,g],[p,f]],0xecd8c6,30,len/across/.66,.78)
        batch.quad([[p,f-.26],[q,g-.26],[q,g-.12],[p,f-.12]],0x962e23,40)
        for(let row=0;row<4;row++){
          const t=row/4,s=t+.25
          const a0=edge(u,t),a1=edge(v,t),a2=edge(v,s),a3=edge(u,s)
          const rep=len/2.48
          batch.quad([a0,a1,a2,a3],i===2?0xcead9b:0xfbe7da,kastha||seed%3?39:35,rep/across,.53,(u+.5)*rep,.53*(3-row))
          if(m===0)batch.beam(a0[0],a3[0],a0[1]+.14,a3[1]+.14,.22,0xc99e79,33)
        }
        if(m===0)batch.beam(p,sided(j,-.5,0,1.108),f+.03,f+.44,.16,0xecd2aa,32)
        // Sloping soffit stops light passing through the open roof.
        batch.quad([[p,f-.22],[q,g-.22],[sided(j,v,0,.67),ey+.08],[sided(j,u,0,.67),ey+.08]],0x88766f,30,2,2)
      }
    }
    y+=rise
    box(0,0,tw*(i===levels-1?.095:.62),td*(i===levels-1?.095:.62),y-.13,.21,0xcfb9a2,28,39)
  }
  if(!kastha){
    for(let u=0;u<4;u++)batch.drum(x,z,y+u*.235,.47-u*.068,.24,0xffdc87,32,.34-u*.068)
    batch.drum(x,z,y+.92,.17,.84,0xffda9d,32,.02)
  }else{
    box(0,0,.055,.055,y,2.24,0x7d7063)
    batch.wall(toWorld(0,0),toWorld(.96,0),y+1.97,y+2.23,0xf4d5ae,32)
  }
}

const paints=[0xfff2df,0xe6ded3,0xf4f3f2,0xffe6c9,0xf5f6f3,0xdbe6d8,0xffedca,0xf6d9c8,0xfdf5e6,0xd1dddc,0xffeddf,0xe9e2d6,0xffefd7,0xd8ccc4]
const traditional=[0,4,8,25,4,0]
const modern=[1,2,3,5,6,7,24,26,3,6,2,8]
const shopfront=[9,10,11,12,13,14,15,16,17,18,19,20,21,22,23]
const trim=[0x5f4136,0x453732,0x344446,0x44483c,0x5d352c,0x63534b]
function building(batch,b,detail,index){
  const [ring,faces,dm,type,source,seed]=b
  const pts=ringPoints(ring), [x,z]=center(pts)
  if(landmark(batch,b,detail))return
  const area=pts.reduce((sum,p,i)=>{const q=pts[(i+1)%pts.length];return sum+p[0]*q[1]-q[0]*p[1]},0)
  // Heights are mostly estimates. A footprint too small for a house is a kiosk or shrine.
  const h=Math.abs(area)<24&&!source?2.5:Math.max(2.4,dm*.1+((!type&&!source)?[0,2.4,-2.6,0,1.35,-.7,.2][seed%7]:0))
  if(type) {mandir(batch,pts,type,h,seed);return}
  const historic=seed%11<4
  const ground=h<4.8?h:Math.min(3.18,h*.5)
  const floors=Math.max(1,Math.round((h-ground)/3.04)),floorH=(h-ground)/floors
  const style=historic?traditional[(seed>>3)%traditional.length]:modern[(seed>>3)%modern.length]
  const paint=paints[(seed>>6)%paints.length],t=trim[seed%trim.length]
  const roof=historic&&seed%3===1?39:seed%17===2?41:34
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1]
    const len=Math.hypot(dx,dz)
    if(len<.04)continue
    const s=area>0?1:-1, nx=dz*s/len,nz=-dx*s/len,angle=Math.atan2(dz,dx)
    const pos=(u,over=0)=>[p[0]+dx*u+nx*over,p[1]+dz*u+nz*over]
    const count=Math.max(1,Math.round(len/(historic?3.18:3.68)))
    const r=(seed*87+131*i)%65521
    const middle=pos(.5,.78),near=detail&&len>2.0&&index.nearest(...middle)
    const shopSide=near&&near.d<near.lane.w*.5+7&&!index.inside(...middle,0,b)
    const generic=len<1.92?historic?37:34:style
    if(!shopSide){
      batch.wall(p,q,0,h,paint,generic,count,Math.max(1,Math.round(h/3.12)))
      batch.wall(p,q,h,h+.24,paint,34,count,.19)
      continue
    }
    const box=(u,o,w,d,y,height,c,id=40,top=40)=>batch.box(...pos(u,o),w,d,y,height,c,angle,id,top)
    const bar=(lo,hi,over,y,thick,c,id=40,rep=1)=>batch.beam(pos(lo,over),pos(hi,over),y,y,thick,c,id)
    const fullShop=near.lane.k>0||near.lane.w>3||r%7===0
    const needsSteps=near.d>near.lane.w*.5+.38
    const bay=len/count,interior=fullShop?.33:.09
    const inset=(u,v,y,top,depth,c,id)=>{
      const a=pos(u),b=pos(v),d=pos(u,-depth),e=pos(v,-depth)
      batch.wall(d,e,y,top,c,id)
      batch.wall(a,d,y,top,paint,30,.55,2);batch.wall(e,b,y,top,paint,30,.55,2)
      batch.quad([[a,y],[b,y],[e,y],[d,y]],0xd9c7ad,33,bay,.4)
      batch.quad([[a,top],[b,top],[e,top],[d,top]],0x8b7564,30,bay,.5)
    }
    for(let k=0;k<count;k++){
      const u=k/count,v=(k+1)/count,m=(k+.5)/count
      const n=(r*13+29*k+(r>>3)*7)%101
      const id=fullShop?shopfront[n%shopfront.length]:[10,12,15,17,21,22,12,17][n%8]
      const lo=needsSteps?.19:.096
      const thick=id===12||id===21?.2:[15,10,17].includes(id)?.086:interior
      inset(u,v,lo,ground,thick,0xfff9f2,id)
      box(m,.06,bay+.014,needsSteps?.46:.28,0,lo,0xe0cfbc,34,33)
      if(needsSteps)box(m,.3,bay-.06,.37,0,.115,0xc6b6a7,33,33)
      box(u,.016,.15,.195,lo,ground-lo,0xe2d6c4,historic?30:34)
      if(fullShop&&n%5===1){
        const depth=.77+(n%4)*.13, y=ground+.08
        const colour=[0x345759,0x842f27,0xb86c36,0x4e6051][n%4]
        batch.wall(pos(u,.01),pos(v,.01),y,y-.42,colour,41,2.5,1,pos(u,depth),pos(v,depth))
        batch.wall(pos(u,depth),pos(v,depth),y-.56,y-.42,tint(colour,.86))
        for(const l of [u,v])batch.beam(pos(l,.04),pos(l,depth),y-1.02,y-.46,.034,0x4b4943)
      }
    }
    box(.5,.056,len+.13,.27,ground-.02,.155,historic?0xd0bca3:paint,historic?30:34,34)
    if(h>ground){
      batch.wall(p,q,ground,h,paint,style,count,floors)
      for(let j=0;j<floors;j++){
        const y=ground+j*floorH
        const balcony=(r+1)%5===0&&len>2.9&&j<3
        const old=historic
        if(balcony){
          const depth=old?.68:.91
          box(.5,depth*.5,len+.14,depth+.13,y-.115,.185,old?0xe2c3a4:paint,old?30:34,34)
          for(const height of [.19,.91,1.01])bar(0,1,depth,y+height,.052,t)
          const pickets=Math.min(28,Math.floor(len/.31))
          for(let u=0;u<=pickets;u++){
            const m=u/pickets
            const a0=pos(m-.022/len,depth),a1=pos(m+.022/len,depth)
            batch.wall(a0,a1,y+.067,y+1,t)
          }
          for(const u of [0,1]){
            batch.beam(pos(u,0),pos(u,depth),y+1,y+1,.053,t)
            box(u,depth,.072,.075,y+.04,.97,t)
          }
        }else if(j<3){
          const lintel=style===0?.13:style===4?.081:.2
          const sill=style===0?.12:style===4?.09:style===5?.16:.224
          for(let l=0;l<count;l++){
            const m=(l+.5)/count
            const inset=old?.915:.83
            box(m,.071,bay*inset,.183,y+floorH*sill-.043,.093,old?0xe4c5af:paint,old?30:34,old?30:34)
            if(old||r%3===1)box(m,.104,bay*(inset+.04),.25,y+floorH*(1-lintel),.109,old?0xfce7cf:paint,old?28:34,34)
          }
        }
        if(old||j%2===0)box(.5,.031,len,.108,y+floorH-.088,.093,old?0xc7ac96:paint,old?30:34)
      }
    }
    if(r%3!==0){
      const px=pos(.028,.108)
      batch.drum(...px,0,.057,h+.23,r%2?0x58504a:0x686e6d,40,.057,6)
      for(let j=0;j<floors;j++)batch.drum(...px,ground+j*floorH,.069,.085,0x464039,40,.069,6)
    }
    batch.wall(p,q,h,h+.24,paint,34,count,.18)
    box(.5,.10,len+.16,.42,h+.14,.115,historic?0xb49b84:paint,historic?30:34,34)
    if(historic){
      batch.wall(pos(0),pos(1),h+.27,h-.12,0xd5bdab,39,count*1.4,.52,pos(0,.69),pos(1,.69))
      box(.5,.685,len+.08,.08,h-.22,.12,0xcbb29a,30)
    }
  }
  const y=h+.24
  batch.flat(pts,y,roof===41?0x789294:roof===39?0xb09c8c:0xa9a5a0,roof,faces,2.9)
  if(detail&&h>5&&seed%3!==1){
    const [p,q]=pts,a=Math.atan2(q[1]-p[1],q[0]-p[0])
    const w=Math.min(3.56,Math.hypot(p[0]-q[0],p[1]-q[1])*.52)
    if(w<1.3)return
    batch.box(x,z,w,w*.79,y,1.94,0xe3d5c1,a,seed%2?34:37,33)
    if(seed%3===2){
      batch.drum(x,z,y+1.94,.656,1.27,0x333638)
      for(let n=0;n<5;n++)batch.drum(x,z,y+2.1+n*.26,.674,.05,0x484847)
      batch.drum(x,z,y+3.21,.656,.152,0x303233,40,.395)
      batch.drum(x,z,y+3.35,.41,.093,0x272729)
    }else batch.box(x,z,w+.39,w*.79+.46,y+1.94,.13,seed%4?0x6c8285:0xa56553,a,40,41)
  }
}
function roadway(batch,p,q,width,kind,open){
  const x=q[0]-p[0],z=q[1]-p[1],d=Math.hypot(x,z)
  if(d<.02)return
  const corner=(r,s,ext)=>[r[0]+(s*z+ext*x)/d,r[1]+(-s*x+ext*z)/d]
  const h=.02+kind*.022
  function strip(radius,y,color,id,scale) {
    const extra=Math.min(radius*.64,2)
    batch.flat([corner(p,radius,-extra),corner(p,-radius,-extra),corner(q,-radius,extra),corner(q,radius,extra)],y,color,id,simpleQuad,scale)
  }
  if(kind===2)strip(width*.5+.23,h-.009,0xc0afa0,33,1.65)
  const paved=kind===1&&width>=4.45
  strip(width*.5,h+.015,kind===2?0xe7ebef:open?0xf9f0e5:0xe4d9c9,kind===2||paved?38:36,kind===2||paved?2.64:1.61)
}
// Cables are continuous narrow ribbons with a parabolic sag. Two orientations
// keep each strand visible both from the street and from above.
function wire(b,p,q,h,g,sag,width,c){
  const point=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
  const y=t=>h+(g-h)*t-sag*4*t*(1-t)
  for(let j=0;j<12;j++){
    const u=j/12,v=(j+1)/12,a=point(u),d=point(v)
    b.quad([[a,y(u)],[d,y(v)],[d,y(v)+width],[a,y(u)+width]],c)
    b.quad([[a,y(u)],[d,y(v)],[[d[0]+width,d[1]+width],y(v)],[[a[0]+width,a[1]+width],y(u)]],c)
  }
}
function flags(b,p,q,h){
  const dx=q[0]-p[0],dz=q[1]-p[1],n=Math.ceil(Math.hypot(dx,dz)/.46)
  const point=u=>[p[0]+dx*u,p[1]+dz*u]
  const curve=u=>h-.84*4*u*(1-u)
  wire(b,p,q,h,h,.84,.017,0x4f443a)
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+.79)/n
    const color=[0x465d95,0xf4e6ce,0xbc4937,0x468571,0xd2a84c][i%5]
    const a=point(u),d=point(v),s=.054*Math.sin(i*361.72)
    b.quad([[[a[0]+s,a[1]+s],curve(u)-.33-s],[[d[0]+s,d[1]+s],curve(v)-.34+s],[d,curve(v)],[a,curve(u)]],color,42)
  }
}
// Poles stand against the mapped walls, never in the lane. Where no wall is near,
// the cable run simply ends.
function localWires(batch,cell,index){
  for(const lane of cell.lanes){
    const {a,b,dx,dz,w,d2,id}=lane,d=Math.sqrt(d2)
    if(d<9||w<2)continue
    const ux=dx/d,uz=dz/d
    // First wall reached walking sideways from the centre line.
    const wall=(f,side,room)=>{
      for(let o=w*.5-.1;o<6;o+=.2){
        const x=a[0]+dx*f+uz*side*o,z=a[1]+dz*f-ux*side*o
        if(!index.inside(x,z,room))continue
        const x0=x-uz*side*.2,z0=z+ux*side*.2,near=index.nearest(x0,z0)
        return near&&near.d>=Math.max(.8,near.lane.w*.5-.35)?[x0,z0]:null
      }
      return null
    }
    const side=id%2?1:-1
    if(w>=3&&id%3!==0){
      const n=Math.max(1,Math.round(d/26)),posts=[]
      for(let i=0;i<=n;i++)posts.push(wall((i+.12)/(n+.24),side,.2))
      const y=6.9+id%4*.4
      for(const site of posts){
        if(!site)continue
        batch.drum(...site,.01,.092,y+.4,0xb9b2a6,34,.066,8)
        batch.box(...site,.09,1.15,y,.08,0x55504a,Math.atan2(dz,dx),30)
        if(id%4===1)batch.box(...site,.27,.24,3.9,.42,0x6f6d67,Math.atan2(dz,dx),42)
      }
      for(let i=0;i<n;i++){
        const p=posts[i],q=posts[i+1]
        if(!p||!q)continue
        const span=Math.hypot(p[0]-q[0],p[1]-q[1])
        for(let j=0;j<6;j++)wire(batch,p,q,y-.12*j,y-.12*j-.1*(j%2),span*(.022+.022*Math.abs(Math.sin(j*7.67+id))),j<4?.02:.032,0x262525)
      }
    }
    // Prayer flags and cables strung from house to house across the lane.
    if(id%4===1&&d>14){
      const p=wall(.38,1,.05),q=wall(.6,-1,.05)
      if(p&&q)flags(batch,p,q,6.1+id%3*.5)
    }
    if(id%3===0&&w<8)for(const f of [.25,.72]){
      const p=wall(f,1,.05),q=wall(f+.06,-1,.05)
      if(p&&q)for(let j=0;j<3;j++)wire(batch,p,q,5.2+j*.6+id%3*.2,5.6+j*.45,.35+j*.12,.022,0x242323)
    }
  }
}
// `small` trims how far full detail and distant blocks reach on phones.
export function createCity(scene,material,data,index,small=false) {
  const nearby=small?7:17,famous=small?42:70,far=small?128:172
  const blocks=new Map()
  function block(x,z){
    const i=Math.floor(x/SIZE),j=Math.floor(z/SIZE),key=i+','+j
    if(!blocks.has(key))blocks.set(key,{i,j,key,list:[],lanes:[],cx:(i+.5)*SIZE,cz:(j+.5)*SIZE,mesh:null,lod:-1,last:0,rad:47,near:sites.some(s=>Math.floor(s[0]/SIZE)===i&&Math.floor(s[1]/SIZE)===j)?famous:nearby})
    return blocks.get(key)
  }
  for(const b of data.buildings) {
    const ps=ringPoints(b[0]), [x,z]=center(ps), cell=block(x,z)
    cell.list.push(b)
    for(const p of ps)cell.rad=Math.max(cell.rad, Math.hypot(p[0]-cell.cx,p[1]-cell.cz)+5)
  }
  for(const lane of index.lanes)block((lane.a[0]+lane.b[0])*.5,(lane.a[1]+lane.b[1])*.5).lanes.push(lane)
  const ground=new Batch()
  ground.flat([[-1400,-1400],[1400,-1400],[1400,1400],[-1400,1400]],0,0xf0e7db,36,simpleQuad,1.61)
  for(const [water,r] of data.shapes) {
    const ps=ringPoints(r),f=ShapeUtils.triangulateShape(ps.map(p=>new Vector2(...p)),[]).flat()
    ground.flat(ps,.018,water?0x5296a2:0x688050,water?40:43,f)
  }
  for(const [w,name,k,ns,open] of data.roads) {
    for(let i=1;i<ns.length;i++)roadway(ground,data.nodes[ns[i-1]],data.nodes[ns[i]],w,k,open)
  }
  scene.add(ground.finish(material))
  const frustum=new Frustum(),m=new Matrix4(),sphere=new Sphere(new Vector3())
  let tick=0,visible=0,built=0,peak=0,active=0
  const cache=new Set()
  function update(camera,p,full=false) {
    tick++
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const queue=[]
    visible=0
    for (const cell of blocks.values()){
      const r=Math.hypot(cell.cx-p[0],cell.cz-p[1])
      sphere.center.set(cell.cx,12,cell.cz);sphere.radius=cell.rad+7
      const seen=cell.list.length&&(r<cell.rad+21||r<cell.rad+far&&frustum.intersectsSphere(sphere))
      if(cell.mesh)cell.mesh.visible=seen
      if(!seen)continue
      visible++
      cell.last=tick
      const lod=+(r<cell.near+cell.rad+(cell.lod===1?8:0))
      if (cell.lod!==lod)queue.push({cell,lod,score:r+(cell.mesh?94:0)})
    }
    queue.sort((a,b)=>a.score-b.score)
    const begin=performance.now()
    for(const {cell,lod} of queue){
      if(!full&&performance.now()-begin>3.2)break
      const batch=new Batch()
      for(const b of cell.list)building(batch,b,!!lod,index)
      if(lod)localWires(batch,cell,index)
      if(cell.mesh){scene.remove(cell.mesh);cell.mesh.geometry.dispose()}
      cell.mesh=batch.finish(material)
      cell.lod=lod
      scene.add(cell.mesh);cache.add(cell);built++
    }
    if(cache.size>42){
      for(const cell of [...cache].sort((a,b)=>a.last-b.last)){
        if(cache.size<=42||cell.last===tick)break
        scene.remove(cell.mesh);cell.mesh.geometry.dispose();cell.mesh=null;cell.lod=-1;cache.delete(cell)
      }
    }
    peak=Math.max(peak,cache.size);active=cache.size
    return queue.length>0
  }
  return {update,stats:()=>({visible,active,built,peak,total:blocks.size})}
}
