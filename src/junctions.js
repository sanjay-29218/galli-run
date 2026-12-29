import {crossings,busBay} from './junctions-map.js'
import {sites} from './streets-sight.js'
import {meshContext} from './streets-mesh.js'
import {clear,bridge} from './streets-edge.js'

// Match each named crossing to a genuine branch in the routable graph. At
// divided roads prefer the node with the strongest pair of crossing roads,
// not simply the nearest pair of parallel carriageways.
export function junctions(index,graph,nodes,data){
  const all=[],bays=new WeakMap()
  for(const [x,z,r,name] of crossings){
    if(!name)continue
    let best=0,axis
    const visited=new Set()
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      for(const l of index.lanesIn(Math.floor(x/64)+i,Math.floor(z/64)+j)){
        if(l.k<2)continue
        for(const a of [l.from,l.to]){
          if(visited.has(a))continue
          visited.add(a)
          const [u,v]=nodes[a],dist=Math.hypot(x-u,z-v)
          if(dist>r+12)continue
          const ways=[]
          for(const [b,e] of graph.edges[a])if(e.kind>=2&&e.width>=5)
            ways.push({dx:(nodes[b][0]-u)/e.metres,dz:(nodes[b][1]-v)/e.metres,w:e.kind*e.width})
          if(ways.length<3)continue
          ways.sort((a,b)=>b.w-a.w)
          const h=ways[0]
          const cross=Math.max(...ways.map(k=>Math.abs(k.dx*h.dz-k.dz*h.dx)*k.w))
          const score=(h.w+cross*2+ways.length*7)/(1+dist*.044)
          if(cross>3&&score>best){best=score;axis=h}
        }
      }
    if(!axis)continue
    // Set the drum on the closest clear refuge between the carriageways.
    let post
    for(let d=0;d<=r+9&&!post;d+=1)
      for(let j=0;j<40;j++){
        const a=j*Math.PI/20,X=x+d*Math.sin(a),Z=z+d*Math.cos(a)
        if(clear(index,[X,Z],1.04)&&!index.wet(X,Z)&&!index.inside(X,Z,1.48)){
          post=[X,Z];break
        }
      }
    if(post)all.push({x,z,r,name,post,dx:axis.dx,dz:axis.dz,offset:Math.abs(x+z)%22})
  }
  let nearby=[],previous=null,last=-10
  function focus(p){
    nearby=all.filter(h=>(h.x-p[0])**2+(h.z-p[1])**2<300**2)
  }
  const group=(h,dx,dz)=>Math.abs(h.dx*dx+h.dz*dz)>.707?0:1
  function update(time,player,events){
    for(const h of nearby){
      // The officer and crossing checks share an eleven-unit phase.
      // During rush hour each phase lasts 22 seconds.
      const t=h.t=(time/(h.rush?2:1)+h.offset)%22
      h.go=t%11<8.4?Math.floor(t/11):-1
      if(!player||!previous||time-last<3)continue
      const x=h.x-player.x,z=h.z-player.z,fx=player.fx,fz=player.fz
      if(Math.abs(x*fz-z*fx)>h.r*.84||h.go===group(h,fx,fz))continue
      const a=x*fx+z*fz-player.l,b=(h.x-previous.x)*fx+(h.z-previous.z)*fz-player.l
      if(a<h.r+2.72&&b>=h.r+2.72&&b-a<7&&events.length<32){
        last=time;events.push(['honk',...h.post,'police'])
      }
    }
    previous=player
  }
  function bay(lane){
    if(bays.has(lane))return bays.get(lane)
    const out=[]
    bays.set(lane,out)
    if(!data||lane.k<2||lane.w<5)return out
    const f=meshContext(index,data).get(lane)
    const safe=(s,t,r)=>clear(index,f.at(s,t),r)
    for(const {s,dir,n,sign} of sites(f)){
      if(sign&&safe(s,-dir*(f.r+.55),.37)||bridge(f,index))continue
      if(busBay(safe,s,dir,f.r,n))out.push({s,dir,p:f.at(s)})
    }
    return out
  }
  function stops(spans){
    const stops=[]
    for(const v of spans)for(const b of bay(v.lane)){
      if((v.a===v.lane.from?1:-1)!==b.dir)continue
      const d=v.dist+(b.dir===1?b.s:v.d-b.s)
      if(d>12&&(!stops.length||d-stops.at(-1).d>80)&&!nearby.some(h=>Math.hypot(h.x-b.p[0],h.z-b.p[1])<h.r+19))stops.push({...b,d})
    }
    return stops
  }
  // Index gates once on the smoothed arc. Measure along the approach, as
  // streets-furniture does, so the front bumper stops at the painted bar.
  function gates(path,stops){
    const list=[]
    for(const h of nearby){
      const r=h.r+2.72
      for(let i=1;i<path.length;i++){
        const {x,z,v}=path[i],u=h.x-x,w=h.z-z
        if(Math.abs(u)>r*1.4||Math.abs(w)>r*1.4)continue
        const d=u*v.fx+w*v.fz,t=u*v.fz-w*v.fx
        if(d>r||d<r-1.1||Math.abs(t)>r*.81)continue
        const j=group(h,v.fx,v.fz)
        list.push({h,j,i:i+(d-r)/.85})
        break
      }
    }
    for(const {p} of stops){
      let best=100,at
      for(let i=0;i<path.length;i++){
        const d=(path[i].x-p[0])**2+(path[i].z-p[1])**2
        if(d<best){at=i;best=d}
      }
      if(at&&at<path.length-10)list.push({i:at})
    }
    path.gates=list.sort((a,b)=>a.i-b.i)
  }
  // true when there is enough red time left to cross this zebra on foot,
  // false on a controlled approach elsewhere and null away from the box.
  function walk(x,z,vx,vz,seconds){
    const dx=-vz,dz=vx // pedestrian velocity is perpendicular to the lane
    for(const h of nearby){
      const u=h.x-x,v=h.z-z,d=Math.abs(u*dx+v*dz)
      if(d>h.r+10||Math.abs(u*dz-v*dx)>h.r+3)continue
      const t=(h.t+11*group(h,dx,dz))%22
      return Math.abs(d-h.r)<1.25&&t>9&&(22-t)*(h.rush?2:1)>seconds+.4
    }
    return null
  }
  // The traffic drum occupies pavement or an island. Keep the same
  // footprint for pedestrians planning a path and for player collisions.
  function near(x,z,out){
    for(const {post:[u,v]} of nearby)if((x-u)**2+(z-v)**2<9)out.push([u,v,.96])
    return out
  }
  return {all,focus,update,stops,gates,walk,near}
}
