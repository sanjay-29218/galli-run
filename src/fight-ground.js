import {rise} from './terrain.js'

// The walking height is approximate at junctions and kerbs. Cache the flat
// tops of the actual street triangles here, only when there's an impact.
export function streetSurface(buildings,distant,index){
  const tiles=[],radius=8.5
  let x0=Infinity,z0=Infinity
  function scan(o){
    const g=o.geometry,b=g?.boundingBox
    if(!b||!g.attributes.tile||!g.index||b.min.x>x0+radius||b.max.x<x0-radius||b.min.z>z0+radius||b.max.z<z0-radius)return
    const p=g.attributes.position,order=g.index.array,limit=Math.min(order.length,g.drawRange.count)
    const stride=p.data?.stride??3,a=p.array,base=rise(x0,z0)
    if(b.min.y>base+index.level(x0,z0)+3)return
    for(let i=0;i<limit;i+=3){
      const j=order[i]*stride,k=order[i+1]*stride,l=order[i+2]*stride
      const h=a[j+1]
      if(h<0||h!==a[k+1]||h!==a[l+1])continue
      const x=a[j],u=a[k],v=a[l],z=a[j+2],s=a[k+2],t=a[l+2]
      if(Math.min(x,u,v)>x0+radius||Math.max(x,u,v)<x0-radius||Math.min(z,s,t)>z0+radius||Math.max(z,s,t)<z0-radius)continue
      const det=(u-x)*(t-z)-(v-x)*(s-z)
      if(Math.abs(det)<.0001)continue
      tiles.push(x,z,(u-x)/det,(s-z)/det,(v-x)/det,(t-z)/det,h)
    }
  }
  function prepare(x,z){
    if(Math.abs(x-x0)<1.4&&Math.abs(z-z0)<1.4)return
    x0=x;z0=z;tiles.length=0
    for(const o of buildings.children){
      if(o.isMesh)scan(o)
      else if(o.userData.places)for(const m of o.children)scan(m)
    }
    for(const o of distant.children)if(o.isMesh&&o.visible)scan(o)
  }
  function ground(x,z){
    let y=index.raised(x,z)??0
    const high=y+.19
    for(let i=0;i<tiles.length;i+=7){
      const h=tiles[i+6]
      if(h<=y||h>high)continue
      const u=x-tiles[i],v=z-tiles[i+1],s=u*tiles[i+5]-v*tiles[i+4]
      if(s<0||s>1)continue
      const t=v*tiles[i+2]-u*tiles[i+3]
      if(t>=0&&t+s<=1)y=h
    }
    return y
  }
  return {prepare,ground}
}
