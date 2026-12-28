import {offsets,tint} from './batch.js'

// Fit roof furniture inside the footprint, even on concave buildings.
// The centre's distance to its nearest edge bounds the usable circle.
export function terrace(batch,pts,plan,lod,mask){
  const {x,z,h,paint,seed,old,cap,area,roof,angle}=plan
  if(roof!==48||h<5||area<24)return
  let r2=25,inside=false
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const a=pts[j][0]-x,b=pts[j][1]-z,u=pts[i][0]-x,v=pts[i][1]-z,dx=u-a,dz=v-b
    if(b>0!==v>0&&a-b*dx/dz>0)inside=!inside
    const t=Math.max(0,Math.min(1,-(a*dx+b*dz)/(dx*dx+dz*dz||1)))
    r2=Math.min(r2,(a+dx*t)**2+(b+dz*t)**2)
  }
  if(!inside||r2<1.35)return
  const r=Math.sqrt(r2),head=r>1.96&&seed%7>0&&!old
  const side=seed&1?1:-1,base=lod?h:h+cap
  const pt=(u,v)=>offsets(x,z,u,v,angle)
  const anchor=pt(side*r*.28,(seed%5-2)*r*.135)
  const width=Math.min(r*.96,2.7+seed%11*.135),depth=width*.79
  const top=head?h+2.36+(seed%4)*.11:base
  if(head){
    const brick=seed%5<2
    batch.box(...anchor,width,depth,base,top-base,brick?0xffe3cf:paint,angle,(brick?59:50)+mask,48+mask)
    if(lod===2){
      batch.box(...anchor,width+.37,depth+.38,top-.07,.16,0xd0c9be,angle,49,48)
      batch.wall(offsets(...anchor,-.44,depth*.5+.035,angle),offsets(...anchor,.44,depth*.5+.035,angle),h+.04,h+2.13,0xe7dad1,17)
    }
  }
  if(seed%8!==3){
    const tank=seed%5?0x282a2b:0xe4dfcb
    const y=top+(lod===2&&head?.09:0)
    const rad=Math.min(.54+seed%6*.038,r*.23),H=rad*1.85
    const c=head?anchor:pt(-side*r*.4,0)
    if(!lod){
      // Crossed silhouettes and a cap keep the roofline at six triangles.
      const a=[c[0]-rad,c[1]-rad],b=[c[0]+rad,c[1]-rad],d=[c[0]+rad,c[1]+rad],e=[c[0]-rad,c[1]+rad]
      batch.wall(a,d,y,y+H+.12,tank,40+mask)
      batch.wall(b,e,y,y+H+.12,tank,40+mask)
      batch.flat([a,b,d,e],y+H+.12,tank,40+mask)
    }else if(lod===1)batch.drum(...c,y,rad,H+.15,tank,80,rad*.95,6)
    else{
      batch.drum(...c,y,rad,H,tank,80,rad,10)
      batch.drum(...c,y+H,rad,.14,tank,40,rad*.65,10)
      batch.drum(...c,y+H+.14,rad*.48,.073,tint(tank,1.16),40,rad*.48,8)
      if(head)batch.drum(...offsets(...c,width*.5+.045,0,angle),h,.04,top-h+.12,0x5a6564,40,.04,5)
    }
  }
  // A tin shade on some larger terraces, on the side opposite the stairs.
  if(lod&&head&&r>3.7&&seed%7===3){
    const a=pt(-side*r*.25,-r*.46),b=pt(-side*r*.77,-r*.46)
    const c=pt(-side*r*.77,r*.46),d=pt(-side*r*.25,r*.46)
    batch.wall(b,c,h+1.93,h+2.25,seed%3?0x6697a9:0xa56356,57,r*.46,1,a,d)
    for(const p of [a,b,c,d]){
      const height=p===a||p===d?2.25:1.93
      batch.wall(p,[p[0]+.047,p[1]+.05],h,h+height,0x454848)
    }
  }
  if(lod!==2||old)return
  if(head&&r>3.25&&seed%4===1&&seed%7!==3){
    // South-facing thermosiphon with insulated header.
    const u=x-side*r*.58*Math.cos(angle),v=z-side*r*.58*Math.sin(angle)
    const a=[u-.81,v-.65],b=[u+.81,v-.65]
    batch.wall([u-.81,v+.85],[u+.81,v+.85],h+.17,h+1.13,0x344357,57,1,1,a,b)
    batch.beam([u-.98,v-.65],[u+.98,v-.65],h+1.47,h+1.47,.37,0xd5dddb,56)
    for(const p of [a,b])batch.drum(...p,h,.04,1.14,0x555450,40,.04,4)
  }
  if(seed%4===2){
    for(const t of [-.5,.5])for(let j=0;j<3;j++){
      const p=pt(r*.48*t,r*.71+j*.06)
      batch.wall(p,[p[0]+.02,p[1]+.012],h,h+1.45+.23*j,0x683e2b)
    }
  }
}

// Set a ridge between the short ends of a simple four-wall shed or Newar
// house. Avoid spanning courtyards, reflex corners or very skewed footprints.
export function ridge(batch,pts,plan,lod,mask){
  if(pts.length!==4||plan.roof===48)return false
  const {roof,roofColor,h,cap,old,area,s}=plan
  const edge=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
  let [a,b,c,d]=pts
  if(edge(a,b)<edge(b,c))[a,b,c,d]=[b,c,d,a]
  if(area<edge(a,b)*edge(b,c)*.76)return false
  for(let i=0;i<4;i++){
    const p=pts[i],q=pts[(i+1)%4],r=pts[(i+2)%4]
    if(s*((q[0]-p[0])*(r[1]-q[1])-(q[1]-p[1])*(r[0]-q[0]))<=0)return false
  }
  const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
  const u=mid(d,a),v=mid(b,c),e=h+cap
  const run=(edge(b,c)+edge(d,a))*.25,rise=Math.min(old?1.29:2.2,run*(old?.29:.21)),y=e+rise
  for(const [p,q,t,w] of [[a,b,u,v],[c,d,v,u]]){
    batch.wall(p,q,e,y,roofColor,roof+mask,edge(p,q)/2,run/2,t,w)
  }
  for(const [p,q,t] of [[b,c,v],[d,a,u]]){
    const col=old?0xeac8b8:roofColor,id=(old?37:57)+mask,width=edge(p,q)/2
    batch.vert(p,e,col,id,0,rise/2);batch.vert(q,e,col,id,width,rise/2);batch.vert(t,y,col,id,width/2,0)
  }
  if(lod===2)batch.beam(u,v,y+.06,y+.06,.125,old?0x9a5136:roofColor,old?30:57)
  return true
}
