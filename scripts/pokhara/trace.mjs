// Traces a black and white picture of a word into flat triangles, 100 units per em, baseline at 0.
// `p`: {w,h,bits}, drawn at x 20 and with the baseline at 1.4 em.
import {ShapeUtils,Vector2} from 'three'
// Borders of the black area as closed rings of pixel corners, black on the right-hand side.
function rings({w,h,bits}){
  const on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&bits[y*w+x]==='1',next=new Map()
  const add=(a,b)=>{const k=a.join();if(!next.has(k))next.set(k,[]);next.get(k).push(b)}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y)){
    if(!on(x,y-1))add([x,y],[x+1,y]);if(!on(x+1,y))add([x+1,y],[x+1,y+1])
    if(!on(x,y+1))add([x+1,y+1],[x,y+1]);if(!on(x-1,y))add([x,y+1],[x,y])
  }
  const list=[]
  while(next.size){
    const [k]=next.keys(),ring=[];let p=k.split(',').map(Number),last=null
    for(;;){
      const o=next.get(p.join());if(!o)break
      // Where two corners touch, turn so that the ring stays simple.
      let i=0;if(o.length>1&&last)i=o.findIndex(q=>(p[0]-last[0])*(q[1]-p[1])-(p[1]-last[1])*(q[0]-p[0])>0)
      const q=o.splice(Math.max(0,i),1)[0];if(!o.length)next.delete(p.join())
      ring.push(p);last=p;p=q
    }
    list.push(ring)
  }
  return list
}
function simple(ring,eps){
  const far=(a,b)=>{let m=0,n=-1;for(let i=a+1;i<b;i++){const [x,y]=ring[i],[u,v]=ring[a],[s,t]=ring[b%ring.length],l=Math.hypot(s-u,t-v),d=l?Math.abs((s-u)*(y-v)-(t-v)*(x-u))/l:Math.hypot(x-u,y-v);if(d>m){m=d;n=i}}return [m,n]}
  const keep=(a,b)=>{const [m,n]=far(a,b);return m>eps?[...keep(a,n),...keep(n,b)]:[a]}
  let half=0,m=0;ring.forEach((p,i)=>{const d=Math.hypot(p[0]-ring[0][0],p[1]-ring[0][1]);if(d>m){m=d;half=i}})
  return [...keep(0,half),...keep(half,ring.length)].map(i=>ring[i])
}
const area=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2
const within=(r,[x,y])=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i][1]>y!==r[j][1]>y&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}
export function trace(p,EM,eps=2.1){
  const all=rings(p).filter(r=>Math.abs(area(r))>40).map(r=>simple(r,eps)).filter(r=>r.length>2),v=[],t=[]
  const solid=all.filter(r=>area(r)>0),holes=all.filter(r=>area(r)<0)
  for(const r of solid){
    const V=q=>q.map(p=>new Vector2(...p)),mine=holes.filter(h=>within(r,h[0].map((c,i)=>(c+h[1][i])/2)))
    const contour=V(r),inner=mine.map(V),n=v.length/2,faces=ShapeUtils.triangulateShape(contour,inner)
    for(const q of [contour,...inner].flat())v.push(Math.round((q.x-20)*1000/EM)/10,Math.round((EM*1.4-q.y)*1000/EM)/10)
    for(const f of faces)t.push(...f.map(i=>i+n))
  }
  return [v.map(x=>Math.round(x)),t]
}
