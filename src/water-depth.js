/*city*/import {pokhara} from './city.js'
/*end*/import {rise,terrainOn} from './terrain.js'
// OSM water=river/canal and waterway=riverbank outlines, matched against
// the simplified shapes in valley.bin by scripts/surfaces.mjs --water.
// Include two untyped channels (507 and 1745). After the polygons prepare.mjs
// appends the ribbon quads of the river/stream/canal centre lines.
export const outlines=new Set([33,73,129,255,260,262,276,277,430,507,580,655,742,743,801,828,836,1207,1209,1313,1364,1607,1608,1609,1610,1649,1745])
export const channel=i=>/*city*/globalThis.POKHARA?i!==pokhara.lakeShape:/*end*/i>=1808||outlines.has(i)

// Three ponds carry paths at grade. For all others match the *drawn*
// surface, including a level pond on land that slopes several metres.
export const crossed=new Set([476,494,1698])
export function pondLevel(ring){
  let lo=Infinity,hi=-Infinity
  ring.forEach(([x,z],k)=>{
    const [u,v]=ring[(k+1)%ring.length],n=Math.ceil(Math.hypot(u-x,v-z)/4)||1
    for(let a=0;a<n;a++){
      const h=rise(x+(u-x)*a/n,z+(v-z)*a/n)
      lo=Math.min(lo,h);hi=Math.max(hi,h)
    }
  })
  return hi-lo>.02?lo-.12:null
}

export function depthAt(kind,d,max){
  if(kind==='river'||kind==='glacier'){
    // Gravel shelf, then a scoured channel. A thin drain is ankle deep.
    const channel=Math.max(0,Math.min(1,(d-5.3)/2.7))
    return Math.min(2.25,d*.29,.34+d*.069+channel*channel*(3-2*channel)*.94)
  }
  return Math.min(max??(kind==='lake'?14:2.8),d*(kind==='lake'?.61:.49))
}

// Keep only nearby segments and those needed by an eastward point-in-ring
// ray. A single Bagmati outline winds for kilometres across the survey.
function localEdges(poly,x,z){
  const l=Math.floor(x/16)*16,t=Math.floor(z/16)*16,out=[]
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[j],[u,v]=poly[i]
    if(Math.max(b,v)<t-32||Math.min(b,v)>t+48||Math.max(a,u)<l-32)continue
    const dx=u-a,dz=v-b
    out.push(a,b,dx,dz,1/(dx*dx+dz*dz||1))
  }
  return out
}
function distance(edges,x,z){
  let inRing=false,best=32*32
  for(let i=0;i<edges.length;i+=5){
    const u=x-edges[i],v=z-edges[i+1],dx=edges[i+2],dz=edges[i+3]
    if(0>v!==dz>v&&u<dx*v/dz)inRing=!inRing
    const t=Math.min(1,Math.max(0,(u*dx+v*dz)*edges[i+4]))
    best=Math.min(best,(u-t*dx)**2+(v-t*dz)**2)
  }
  return inRing?Math.sqrt(best):0
}

export function waterColumn(cell,x,z,bridge,raised){
  let best=null
  const nearby=cell.shore??=cell.walls.filter(w=>w.water).map(w=>({w,edges:localEdges(w.poly,x,z)}))
  for(const {w,edges} of nearby){
    const d=distance(edges,x,z)
    if(!d)continue
    if(!best&&(bridge(x,z)||raised(x,z)>.1))return null
    const b=w.body,kind=b?.kind??(channel(w.shape)?'river':'pond')
    const depth=depthAt(kind,d,b?.depth)
    if(best&&best.depth>=depth)continue
    let level=b?.level
    if(level==null&&kind==='pond'&&/*city*/!globalThis.POKHARA&&/*end*/terrainOn&&!crossed.has(w.shape)){
      if(w.level===undefined)w.level=pondLevel(w.poly)
      level=w.level
    }
    let surface=level==null?.03:level-rise(x,z)
    if(!b&&w.shape===8)surface=Math.max(surface,.099) // Rani Pokhari's stone tank
    best={kind,depth,surface,bank:d}
  }
  return best
}
