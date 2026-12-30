// Flight obstacles that have no building footprint. Use the same trees and
// wires that the scene draws. Long spans are indexed in each crossed cell.
const crowns={pipal:[14,5],jacaranda:[11,4],bottlebrush:[6,2],silkoak:[17,2.5],pine:[18,2.5],ashoka:[9,1.3],camphor:[10,3.5],palm:[7,2],bamboo:[9,2],eucalyptus:[21,2.6],bare:[11,3]}
/*city*/if(globalThis.POKHARA)crowns.willow=[8.4,3.3]
/*end*/const cell=x=>Math.floor(x/16)
export function airspace(trees,parked,traffic,vehicles){
  const spans=new Map()
  function wire([x,z],[u,v],h,g,sag){
    const dx=u-x,dz=v-z,d=dx*dx+dz*dz
    const line={x,z,dx,dz,d,h,g,sag:Math.min(sag,Math.min(h,g)-5.18)}
    for(let i=cell(Math.min(x,u));i<=cell(Math.max(x,u));i++)for(let j=cell(Math.min(z,v));j<=cell(Math.max(z,v));j++){
      const k=i*8192+j
      let group=spans.get(k)
      if(!group)spans.set(k,group=[])
      if(!group.some(a=>a.x===x&&a.z===z&&a.dx===dx&&a.dz===dz&&a.h===h))group.push(line)
    }
  }
  function obstructed(x,z,y,r){
    if(y>48)return false
    const source=trees()
    if(source){
      const reach=r+9
      for(let i=Math.floor((x-reach)/64);i<=Math.floor((x+reach)/64);i++)for(let j=Math.floor((z-reach)/64);j<=Math.floor((z+reach)/64);j++){
        for(const [u,v,name,s=1,,base=0] of source(i,j)){
          const shape=crowns[name]
          if(!shape||y>=base+shape[0]*s*1.05)continue
          const radius=y+3<base+shape[0]*s*.34?.35:shape[1]
          if((x-u)**2+(z-v)**2<(r+s*radius)**2)return true
        }
      }
    }
    if(y<10){
      const reach=r+.55
      for(let i=cell(x-reach);i<=cell(x+reach);i++)for(let j=cell(z-reach);j<=cell(z+reach);j++){
        const group=spans.get(i*8192+j)
        if(group)for(const a of group){
          const t=a.d?Math.max(0,Math.min(1,((x-a.x)*a.dx+(z-a.z)*a.dz)/a.d)):0
          if((x-a.x-t*a.dx)**2+(z-a.z-t*a.dz)**2<reach*reach&&y<a.h+(a.g-a.h)*t-a.sag*4*t*(1-t)+.25)return true
        }
      }
    }
    return false
  }
  function hit(x,z,y,r){
    if(obstructed(x,z,y,r))return false
    for(const a of parked()){
      if(y<a.y+3.5&&y+3.5>a.y&&(x-a.x)**2+(z-a.z)**2<(r+(a.kind==='heli'?7.45:6.1))**2)return false
    }
    for(const a of traffic()){
      if(y<a.y+11&&y+3.5>a.y&&(x-a.x)**2+(z-a.z)**2<(r+(a.kind==='jet'?19:14))**2)return false
    }
    // Nobody sets a helicopter down on a jeep.
    if(vehicles?.(x,z,y,1.5))return false
    return null
  }
  return {hit,obstructed,wire}
}
