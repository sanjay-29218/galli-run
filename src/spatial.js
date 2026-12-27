// Shared metre-space index for placement, walking and camera collision.
export function cityIndex(data){
  const size=16,cells=new Map(),key=(i,j)=>i*256+j
  const floor=a=>Math.floor(a/size)
  function cell(i,j){
    const id=key(i,j)
    if(!cells.has(id))cells.set(id,{walls:[],lanes:[]})
    return cells.get(id)
  }
  function add(poly,r,fn){
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1])
    for(let i=floor(Math.min(...xx)-r);i<=floor(Math.max(...xx)+r);i++)
      for(let j=floor(Math.min(...zz)-r);j<=floor(Math.max(...zz)+r);j++)fn(cell(i,j))
  }
  for(const b of data.buildings){
    const ring=b[0],poly=Array.from({length:ring.length/2},(_,i)=>[ring[i*2]*.1,ring[i*2+1]*.1])
    const obj={poly,b}
    add(poly,1.7,c=>c.walls.push(obj))
  }
  const lanes=[]
  for(const [w,name,k,ns,open] of data.roads){
    if(!open)continue
    for(let j=1;j<ns.length;j++){
      const a=data.nodes[ns[j-1]],b=data.nodes[ns[j]],dx=b[0]-a[0],dz=b[1]-a[1],d2=dx*dx+dz*dz
      if(d2<.002)continue
      const lane={a,b,dx,dz,d2,w,k,name,from:ns[j-1],to:ns[j],id:lanes.length}
      lanes.push(lane)
      add([a,b],10+w/2,c=>c.lanes.push(lane))
    }
  }
  function inside(x,z,r=0,exclude=null){
    const local=cells.get(key(floor(x),floor(z)))
    if(!local)return false
    for(const {poly,b} of local.walls){
      if(b===exclude)continue
      let inPoly=false
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const ax=poly[i][0],az=poly[i][1],bx=poly[j][0],bz=poly[j][1]
        if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)inPoly=!inPoly
        if(r){
          const dx=bx-ax,dz=bz-az
          const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
          if((ax+dx*t-x)**2+(az+dz*t-z)**2<r*r)return true
        }
      }
      if(inPoly)return true
    }
    return false
  }
  function nearest(x,z){
    const local=cells.get(key(floor(x),floor(z)))
    if(!local)return null
    let best=null,dist=Infinity,t
    for(const lane of local.lanes){
      const {a,dx,dz,d2}=lane
      const projection=Math.min(1,Math.max(0,((x-a[0])*dx+(z-a[1])*dz)/d2))
      const d=(x-a[0]-dx*projection)**2+(z-a[1]-dz*projection)**2
      if(d<dist){best=lane;dist=d;t=projection}
    }
    return best?{lane:best,d:Math.sqrt(dist),t}:null
  }
  function level(x,z){
    const v=nearest(x,z)
    return v&&v.d<v.lane.w/2+.03?.035+v.lane.k*.022:.002
  }
  return {nearest,inside,level,lanes}
}
