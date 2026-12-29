import {hash,frame} from './streets-mesh.js'

// OSM footway spans 1075038728 (Satdobato), 1090811377 (Koteshwor)
// and 1268595049 (Chabahil). Extend each landing to the first clear verge
// past the mapped path and steps. Use coordinates so OSM renumbering is safe.
export const spans=[
  [[1466.71,5274.66],[1485.28,5306.31],2.4,6.6,0],
  [[3807.2,3128.7],[3826.23,3155.17],6.9,4.6,0],
  [[3714.6,-1208.23],[3689.98,-1218.24],2.35,2.3,.8]
].map(([a,b,left,right,offset])=>{
  const line=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1]
    return frame({a,b,dx,dz,d2:dx*dx+dz*dz,w:2})
  }
  const f=line(a,b)
  return line(f.at(-left),f.at(f.d+right,offset))
})
export function nearSpan(p,pad){
  for(const f of spans){
    if(Math.abs(f.l.a[0]-p[0])>55||Math.abs(f.l.a[1]-p[1])>55)continue
    const along=Math.abs(f.along(p)-f.d/2),across=Math.abs(f.across(p))
    if(along<2.6+pad&&across<10+pad)return true // bilingual panel on both faces
    if(across<1.3+pad&&along<f.d/2+1+pad)return true
  }
  return false
}

// Read the same planned sites from either side of a tile boundary, including
// when trees stream in before the furniture, or a post is on a service road.
export function sites(f){
  if(f.sites)return f.sites
  const {l,station,d,at,r}=f,dir=l.way||(l.id%2?1:-1)
  const out=f.sites=[]
  for(let s=(145-(station+117)%145)%145;s<d;s+=145){
    const n=hash(l.id+Math.round(s)),p=at(s,dir*(.83-r))
    if(nearSpan(p,7))continue
    out.push({s,n,dir,p,sign:(l.name==='Ring Road'||l.name==='Araniko Highway'&&p[0]>4200&&p[0]<11500)&&n<.59})
  }
  return out
}
function signs(index,ctx,x,z){
  const i=Math.floor(x/16),j=Math.floor(z/16),key=i*8192+j
  const cache=ctx.sight??=new Map()
  if(cache.has(key))return cache.get(key)
  const out=[],seen=new Set()
  const visit=l=>{
    if(l.k<2||l.w<5||l.name!=='Ring Road'||seen.has(l))return false
    seen.add(l)
    const f=ctx.get(l)
    for(const {sign,p,dir} of sites(f))if(sign)out.push({p,u:f.u*dir,v:f.v*dir})
    return false
  }
  // Each 16 m cell also indexes lanes up to 10 m beyond its edges.
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)index.nearest(a*16+8,b*16+8,visit)
  if(cache.size>=8000)cache.clear()
  cache.set(key,out)
  return out
}
export function inSight(index,ctx,p0,pad=0){
  if(nearSpan(p0,pad))return true
  const [x,z]=p0
  for(const {p,u,v} of signs(index,ctx,x,z)){
    const dx=p[0]-x,dz=p[1]-z,a=u*dx+v*dz
    if(a>=-1-pad&&a<=13+pad&&Math.abs(u*dz-v*dx)<2.6+pad)return true
  }
  return false
}
export function crossesSight(index,ctx,p,q){
  const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/3)
  for(let i=0;i<=n;i++){
    const t=i/(n||1)
    if(inSight(index,ctx,[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],2.1))return true
  }
  return false
}

// The airport's streaming radius also covers Koteshwor and Chabahil.
// The airfield boundary and entrance reserve give its actual footprint.
export function protectedFront(index,x,z,pad=0){
  return index.places.some(o=>o.radius>2000&&o.bare&&o.noStreetProps?o.bare(x,z)||o.noStreetProps(x,z,pad+8):
    (o.at[0]-x)**2+(o.at[1]-z)**2<(o.radius+8+pad)**2)
}
