import {style} from './houses-style.js'

// Set a ridge between the short ends of a simple four-wall shed or Newar
// house. Avoid spanning courtyards, reflex corners or very skewed footprints.
export function ridge(batch,pts,plan,lod,mask){
  if(pts.length!==4||plan.roof===48)return false
  const {roofColor,h,cap,old,area,s,sheet}=plan,roof=sheet?57:plan.roof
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
  if(lod===2)batch.beam(u,v,y+.06,y+.06,.125,old?0x9a5136:roofColor,old&&!sheet?30:57)
  return true
}
