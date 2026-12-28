import {inSight} from './streets-sight.js'
// For placement use the edge of *every* carriageway, including the wide
// through road behind a nearer narrow footway.
export function clear(index,[x,z],r,ignore){
  return !index.nearest(x,z,l=>{
    if(l===ignore)return false
    const dx=x-l.a[0],dz=z-l.a[1],t=Math.max(0,Math.min(1,(dx*l.dx+dz*l.dz)/l.d2))
    return (dx-t*l.dx)**2+(dz-t*l.dz)**2<(l.w*.5+r)**2
  })&&!index.inside(x,z,r)
}
const solids=new Map()
const key=(i,j)=>i*8192+j
export function solid([x,z],r){
  const k=key(Math.floor(x/8),Math.floor(z/8))
  let list=solids.get(k)
  if(!list)solids.set(k,list=[])
  if(!list.some(p=>Math.abs(x-p[0])<.04&&Math.abs(z-p[1])<.04))list.push([x,z,r])
}
export function streetObstacles(x,z,hits=[]){
  for(let i=Math.floor((x-3.1)/8);i<=Math.floor((x+3.1)/8);i++)for(let j=Math.floor((z-3.1)/8);j<=Math.floor((z+3.1)/8);j++){
    const items=solids.get(key(i,j))
    if(items)for(let k=0;k<items.length;k++){const p=items[k];if((x-p[0])**2+(z-p[1])**2<(p[2]+2)**2)hits.push(p)}
  }
  return hits
}
export function streetObstacleHit(x,z,r){
  const i0=Math.floor((x-3.1)/8),i1=Math.floor((x+3.1)/8),j0=Math.floor((z-3.1)/8),j1=Math.floor((z+3.1)/8)
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
    const items=solids.get(key(i,j))
    if(items)for(let k=0;k<items.length;k++){
      const p=items[k],dx=p[0]-x,dz=p[1]-z,lim=p[2]+r
      if(dx*dx+dz*dz<lim*lim)return true
    }
  }
  return false
}
export function bridge(f,index){
  if(f.bridge!==undefined)return f.bridge
  if(/\bbridge\b/i.test(f.l.name))return f.bridge=true
  for(let s=Math.min(2,f.d/2);s<f.d;s+=6)if(index.wet(...f.at(s)))return f.bridge=true
  return f.bridge=false
}
// A continuous section, mitred at both ends to match the road surface.
function strip(b,f,a,e,t,w,top,id,side,shade=0xffffff){
  const {at,d,start,end,station}=f
  const pt=(s,q)=>at(s-q*(s===0?start.m:s===d?end.m:0),q)
  const p=pt(a,t),q=pt(e,t),r=pt(e,t+w),s=pt(a,t+w)
  if(id===98)b.quad([[p,top],[q,top],[r,top],[s,top]],shade,98,e-a,1,station+a)
  else if(id===99)b.quad([[p,top],[s,top],[r,top],[q,top]],shade,99)
  else b.flat([p,q,r,s],top,shade,id,undefined,2)
  if(side){
    b.quad([[p,.01],[q,.01],[q,top],[p,top]],shade,side,e-a,1,station+a)
    b.wall(s,r,.01,top,0xcabdaa,49,(e-a)/3,.12)
    // Close exposed concrete ends at dropped kerbs, bridge entries and driveways.
    if(a!==0||start.m===null)b.wall(p,s,.01,top,0xd9d1c0,49,Math.abs(w)/3,.08)
    if(e!==d||end.m===null)b.wall(q,r,.01,top,0xd9d1c0,49,Math.abs(w)/3,.08)
  }
}
function rail(b,f,a,e,t,high,detail){
  const {at,angle}=f,top=high?1.31:.93,base=high?.45:.27
  const p=at(a,t),q=at(e,t),n=Math.ceil((e-a)/(high?2.4:2.9))
  b.box(...at((a+e)*.5,t),e-a,.18,.015,base-.015,high?0xefe2cb:0xd9d6c9,angle,49,48)
  for(const h of [top,top-.34])b.beam(p,q,h,h,.064,high?0x52626c:0x505050,56)
  for(let i=0;i<=n;i++){
    const pos=at(a+(e-a)*i/n,t)
    b.box(...pos,.12,.12,base,top-base+.02,high?0xede4cd:0x505356,angle,high?49:56)
    if(detail&&i<n)b.box(...pos,.135,.135,.54,.17,0xeac44b,angle,42)
  }
  const steps=Math.ceil((e-a)/.65)
  for(let i=0;i<steps;i++)solid(at(a+(e-a)*(i+.5)/steps,t),.27)
}
export function deck(b,f,index){
  const {at,r,d}=f
  for(const side of [-1,1]){
    // On the flat city map riverside roads can cross a bridge deck.
    // Leave the full intersecting width open to riders and pedestrians.
    const n=Math.ceil(d/1.3)
    let begin=-1
    for(let i=0;i<=n;i++){
      const a=d*i/n,e=d*(i+1)/n
      const safe=i<n&&[a,(a+e)/2,e].every(s=>clear(index,at(s,side*(r+.87)),.85))
      if(safe&&begin<0)begin=i
      if(!safe&&begin>=0){
        const start=d*begin/n
        if(a-start>1){
          strip(b,f,start,a,side*r,side*1.48,.16,48,49)
          rail(b,f,start,a,side*(r+1.38),true,false)
        }
        begin=-1
      }
    }
  }
}
// Only one carriageway owns the divider. Where the two mapped widths actually
// touch, leave paint alone and never steal lane width to fit a barrier.
export function divider(f,s,index){
  const {l,u,v,at,r}=f
  if(!l.way||l.k<2)return null
  const hit=index.nearest(...at(s,l.way*r),n=>n.k===l.k&&n.way&&
    (u*n.dx+v*n.dz)*n.way*l.way<-.965*Math.sqrt(n.d2))
  if(!hit)return null
  const gap=hit.d-hit.lane.w*.5
  if(gap<.23||gap>5.6)return null
  const t=l.way*(r+gap*.5)
  if(!clear(index,at(s,t),.11))return null
  return {t,gap}
}
// A parallel service road shares the verge. Put earth and trees between
// two facing kerbs, instead of overlaying two coplanar aprons of pavers.
function serviceGap(f,s,side,index){
  const {l,u,v,at,r}=f
  if(!l.way)return 0
  const hit=index.nearest(...at(s,side*r),n=>n!==l&&n.k>=2&&n.way&&
    (u*n.dx+v*n.dz)*n.way*l.way>.96*Math.sqrt(n.d2)&&
    (n.a[0]-l.a[0])*(-v*side)+(n.a[1]-l.a[1])*u*side>r)
  if(!hit)return 0
  const gap=hit.d-hit.lane.w*.5
  return gap>.46&&gap<4.25?gap:0
}
function planters(f,index,add){
  if(f.l.k!==2||f.l.w<6||f.l.way)return
  for(let s=23-f.station%29;s<f.d;s+=29){
    if(s<1||s>f.d-1)continue
    const k=(Math.floor((s+f.station)/29)%2)?1:-1,p=f.at(s,k*(f.r+1.41))
    if(clear(index,p,1.03))add(p)
  }
}
export function edge(b,f,index,detail){
  const {at,r,d,l,angle}=f,n=Math.ceil(d/3.2)
  planters(f,index,p=>{
    b.box(...p,1.53,.72,.01,.47,0xbeb2a3,angle,49,48,.92)
    b.box(...p,1.55,.78,.47,.08,0xe5dac1,angle,48,48)
    b.flat([[-.67,-.29],[.67,-.29],[.67,.29],[-.67,.29]].map(([x,z])=>[p[0]+f.u*x-f.v*z,p[1]+f.v*x+f.u*z]),.558,0x9f8675,62)
  })
  if(l.way&&l.k>=2&&(f.u*l.way>0||!f.u&&f.v*l.way>0)){
    let start=0,t=0
    for(let i=0;i<=n;i++){
      const a=d*i/n,e=d*(i+1)/n,m=i<n&&divider(f,(a+e)/2,index)
      const offset=m&&Math.abs(m.t-t)<.075?t:m?.t
      const next=offset&&clear(index,at(a,offset),.09)&&clear(index,at(e,offset),.09)?offset:0
      if(next===t)continue
      if(t)rail(b,f,start,a,t,false,detail)
      start=a;t=next
    }
  }
  for(const side of [-1,1]){
    let begin=0,last=0
    for(let i=0;i<=n;i++){
      const s=(i+.5)*d/n
      let width=0
      if(i<n&&clear(index,at(s,side*(r+.16)),.14)){
        // Do not pave the median twice from its two sides.
        if(!(l.way===side&&divider(f,s,index))){
          const gap=serviceGap(f,s,side,index)
          width=gap?-.5*gap:clear(index,at(s,side*(r+1.05)),1.02)?2.04:
            clear(index,at(s,side*(r+.59)),.55)?1.13:.18
        }
      }
      if(Math.abs(width-last)<.09)continue
      const a=d*begin/n,e=d*i/n
      if(last){
        strip(b,f,a,e,side*r,side*.18,.17,98,98)
        if(last<0){
          strip(b,f,a,e,side*(r+.18),side*(-last-.18),.092,62,0,0xebedd7)
        }else if(last>1){
          strip(b,f,a,e,side*(r+.18),side*(last-.18),.156,60,49,0xf4ede2)
          if(last>2)strip(b,f,a,e,side*(r+.91),side*.29,.169,99)
          if(detail&&e-a>5){
            const t=side*(r+.43),s=(a+e)*.5
            b.box(...at(s,t),.81,.36,.154,.009,0x47433c,angle)
            for(let k=-4;k<=4;k++)b.box(...at(s+k*.08,t),.041,.323,.163,.006,0x9d9386,angle)
          }
        }
      }
      begin=i;last=width
    }
  }
}

// Visit the sixteen spatial cells *touched* by this tile. A long bridge or
// highway segment may be owned several tiles away from the tree being placed.
export function trees(i,j,index,ctx,hash){
  const out=[],seen=new Set()
  const candidate=l=>{
    if(l.k<2||seen.has(l))return false
    seen.add(l)
    const f=ctx.get(l),{at,d,r,station}=f
    if(bridge(f,index))return false
    planters(f,index,([x,z])=>{
      if(Math.floor(x/64)===i&&Math.floor(z/64)===j)out.push([x,z,'marigold',1.16,f.angle,.55])
    })
    const ring=l.name==='Ring Road'
    function plant(s,t,kind,scale,angle=0){
      const [x,z]=at(s,t)
      if(Math.floor(x/64)!==i||Math.floor(z/64)!==j||!clear(index,[x,z],.47)||index.wet(x,z))return
      if(kind!=='shrub'&&inSight(index,ctx,[x,z],3.5))return
      if(out.some(([a,b])=>(x-a)**2+(z-b)**2<9))return
      out.push([x,z,kind,scale,angle,0]);return true
    }
    for(const k of [-1,1]){
      const step=ring?8:15
      for(let s=(step-(station+(k===1?4:0))%step)%step;s<d;s+=step){
        const seed=l.id*91+Math.round(s)*3+k
        const a=hash(seed),b=hash(seed+36)
        if(!ring&&a<.32)continue
        const kind=ring?['camphor','jacaranda','bottlebrush','ashoka'][Math.floor(a*4)]:a<.5?'silkoak':'camphor'
        if(!plant(s,k*(r+2.38+b*.67),kind,.68+.35*b,a*6.28)&&ring&&l.way!==k)
          plant(s,k*(r+1.38),kind,.69+.27*b,a*6.28)
        if(ring&&l.way!==k)plant(s+3.7,k*(r+1.28),'shrub',1.26+.29*a,b*6.28)
      }
    }
    if(l.way&&f.u*l.way>0)for(let s=2;s<d;s+=5){
      const m=divider(f,s,index)
      if(m&&m.gap>1.49)plant(s,m.t+Math.sign(m.t)*.42,'shrub',.79)
    }
    return false
  }
  for(let x=8;x<64;x+=16)for(let z=8;z<64;z+=16)index.nearest(i*64+x,j*64+z,candidate)
  return out
}
