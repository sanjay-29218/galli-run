import {rise} from './terrain.js'

// Keep a small spatial index of the road and pavement triangles currently
// in the scene. This also works with baked tiles and mitred/dropped kerbs.
// Heights are relative to the terrain displacement in the vehicle shader.
export function tyreSurface(index){
  const bins=new Map(),key=(x,z)=>x*65536+z
  function add(mesh){
    if(!mesh)return
    const {attributes:{position:p,tile:id},index:{array:faces}}=mesh.geometry
    const used=new Map()
    for(let j=0;j<faces.length;j+=3){
      const i=faces[j],tag=id.getX(i)
      if(!(tag>=90&&tag<=96||tag===36||tag===60||tag===98||tag===99||
        tag===62&&Math.abs(p.getY(i)-.092)<.001||tag===48&&Math.abs(p.getY(i)-.16)<.001))continue
      const a=faces[j+1],b=faces[j+2],x=p.getX(i),z=p.getZ(i)
      const u=p.getX(a)-x,v=p.getZ(a)-z,s=p.getX(b)-x,t=p.getZ(b)-z,det=u*t-v*s
      if(Math.abs(det)<1e-8)continue
      const y=p.getY(i)+rise(x,z),h=p.getY(a)+rise(x+u,z+v),k=p.getY(b)+rise(x+s,z+t)
      const tri={x,z,y,ax:t/det,az:-s/det,bx:-v/det,bz:u/det,h:h-y,k:k-y}
      for(let m=Math.floor((x+Math.min(0,u,s))/8);m<=Math.floor((x+Math.max(0,u,s))/8);m++)
        for(let n=Math.floor((z+Math.min(0,v,t))/8);n<=Math.floor((z+Math.max(0,v,t))/8);n++){
          const id=key(m,n)
          let list=used.get(id)
          if(!list){
            used.set(id,list=[])
            let bin=bins.get(id)
            if(!bin)bins.set(id,bin=[])
            bin.push(list)
          }
          list.push(tri)
        }
    }
    mesh.userData.roadBins=used
  }
  function remove(mesh){
    const used=mesh?.userData.roadBins
    if(!used)return
    for(const [id,list] of used){
      const bin=bins.get(id)
      bin.splice(bin.indexOf(list),1)
      if(!bin.length)bins.delete(id)
    }
    delete mesh.userData.roadBins
  }
  function level(x,z){
    const bin=bins.get(key(Math.floor(x/8),Math.floor(z/8)))
    let top=-Infinity
    if(bin)for(let i=0;i<bin.length;i++){
      const list=bin[i]
      for(let j=0;j<list.length;j++){
        const q=list[j],u=x-q.x,v=z-q.z,a=q.ax*u+q.az*v,b=q.bx*u+q.bz*v
        if(a>=-1e-7&&b>=-1e-7&&a+b<=1.0000001)top=Math.max(top,q.y+a*q.h+b*q.k)
      }
    }
    return Math.max(index.raised(x,z)??.002,top===-Infinity?.002:top-rise(x,z))
  }
  return {add,remove,level}
}
