import {shops} from './shop-data.js'
import {glazing} from './houses-glass.js'
import {rot,offsets,ringPoints,center} from './batch.js'
import {faces} from './houses-map.js'
import {arcade} from './houses-passages.js'
import {newRoadGate} from './landmarks/new-road-gate.js'
import {plan,mix} from './houses-plan.js'
export {oldTown} from './houses-plan.js'
import {front} from './houses-front.js'
import {terrace,ridge} from './houses-roofs.js'
import {landmark} from './landmarks/index.js'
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

function shell(batch,b,pts,lod,mask,arch){
  if(arch?.gate)return newRoadGate(batch,lod,mask)
  const info=arch?.info??plan(b,pts)
  if(arch)arcade(batch,b,pts,arch,lod,mask)
  const {h,paint,trim,style,seed,start,floors,kind,roof,roofColor,cap,old}=info
  const tenants=lod&&shops.get(b[6]),shed=roof===57&&!tenants
  for(let i=0;i<pts.length;i++){
    const p=pts[i],q=pts[(i+1)%pts.length],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz)
    if(L<.001)continue
    const flags=faces[start+1+i],r=mix(seed+i*497)
    const blank=!!(flags&1)||L<1.9
    const primary=!blank&&!!(flags&32),business=!blank&&!!(flags&12)&&L>2.58
    const mapped=tenants&&tenants.filter(r=>r.i===i)
    const decorated=primary||business||mapped?.length
    const glass=decorated&&floors>0&&L>=4.5&&(kind===3||kind===4&&
      (flags&72)&&info.area>82&&seed%4!==1)
    const n=Math.max(1,Math.round(L/(old?3.19:3.03+(seed%8)*.155)))
    if(arch){
      const top=h+cap,base=arch.low,rows=Math.round((h-base)/3.1)
      const windows=rows>0&&!blank&&!shed
      const id=windows?style:shed?57:old?37:50
      const color=shed?roofColor:paint
      batch.wall(p,q,base,top,color,id+mask,windows?n:L/2.7,windows?rows:(top-base)/2.7)
      if(lod===2){
        const a=Math.atan2(dz,dx)
        for(let k=1;k<=rows;k++){
          const y=base+(top-base)*k/rows
          batch.box((p[0]+q[0])/2,(p[1]+q[1])/2,L,.23,y-.145,.145,old?0xb48b78:trim,a,old?30:49)
        }
      }
      continue
    }
    if(kind===1&&!tenants){
      batch.wall(p,q,h-.87,h-.21,0x255288,50+mask,L/3,.3)
      batch.wall(p,q,h-.21,h,0xd4ad49,50+mask,L/3,.1)
      if(lod){
        batch.box(...p,.31,.31,0,h-.82,0xd5dcdd,info.angle,49)
        if(primary){
          const m=[p[0]+dx*.5,p[1]+dz*.5]
          batch.box(...m,.7,.62,0,1.65,0xbd3427,info.angle,50)
          batch.box(...m,.75,.68,1.02,.59,0xeae7df,info.angle,52)
          const a=[p[0]+dz*info.s*.04/L,p[1]-dx*info.s*.04/L],b=[q[0]+dz*info.s*.04/L,q[1]-dx*info.s*.04/L]
          batch.quad([[a,h-.83],[b,h-.83],[b,h-.06],[a,h-.06]],0xffffff,79,.998,1,46.001)
        }
      }
      continue
    }
    if(shed){
      batch.wall(p,q,0,h,primary?0xdbd5c8:roofColor,(primary?15:57)+mask,primary?n:L/2,primary?1:h/2)
      continue
    }
    const raw=!decorated&&!old&&kind!==3&&kind!==5&&(seed%10<6||blank)
    const bare=!decorated&&!old&&!raw&&r%4===0
    const id=blank?old?37:raw?78:bare?49:50:raw?style+4:style
    const c=raw?0xffecde:bare?0xc2bfba:paint
    if(decorated&&lod){
      front(batch,info,p,q,L,n,style,flags,r,lod===2,glass,mapped)
    }else{
      const plain=blank&&id!==78
      const top=lod?h:h+cap
      if(glass){
        glazing(batch,p,q,0,top,0xeaf5fa,Math.ceil(L/1.42),floors+1,r%31,mask)
      }else if(id>=66){
        batch.quad([[p,0],[q,0],[q,top],[p,top]],c,id+mask,n,floors+1,r%31)
      }else batch.wall(p,q,0,top,c,id+mask,plain?L/2.7:n,plain?h/2.7:floors+1)
      if(lod===2&&raw&&!blank&&L>3.7){
        for(let k=1;k<=floors;k++){
          const y=h*k/(floors+1)
          batch.box((p[0]+q[0])/2,(p[1]+q[1])/2,L,.126,y-.17,.18,0xcfcac1,Math.atan2(dz,dx),49,49)
        }
      }
    }
    if(lod)batch.wall(p,q,h,h+cap,raw?0xc9c5be:old?0xc8a694:paint,(raw?49:old?37:50)+mask,L/2.8,.27)
    if(lod===2&&!old){
      const ox=-.115*info.s*dz/L,oz=.115*info.s*dx/L
      batch.wall([p[0]+ox,p[1]+oz],[q[0]+ox,q[1]+oz],h,h+cap-.03,0xa49e96,49,L/3,.23)
    }
    if(lod===2){
      batch.box((p[0]+q[0])/2,(p[1]+q[1])/2,L,.285,h+cap-.062,.084,trim,Math.atan2(dz,dx),49,48)
    }
  }
  if(!ridge(batch,pts,info,lod,mask))batch.flat(pts,lod?h:h+cap,roofColor,roof+mask,b[1],roof===57?2:3.6)
  if(kind!==1)terrace(batch,pts,info,lod,mask)
}

export function farHouse(batch,b,sub,index){
  if(b[5]>=0)shell(batch,b,ringPoints(b[0]),0,sub*128,index?.opening(b))
}
export function building(batch,b,detail,index){
  if(landmark(batch,b,detail))return
  const pts=ringPoints(b[0])
  if(b[3])mandir(batch,pts,b[3],b[2]*.1,b[5])
  else shell(batch,b,pts,detail?2:1,0,index?.opening(b))
}
