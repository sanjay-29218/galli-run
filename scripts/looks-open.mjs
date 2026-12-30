// nice node scripts/looks-open.mjs [name]   Famous places: where a solid stops the walker
// although nothing is drawn there. Every triangle is cut at three heights of the body; what
// is left empty is flooded from the ground outside with a body of 30 cm. An arcade or an
// open shelter with a single solid over all of it shows up with its area.
import {Batch} from '../src/batch.js'
import {places} from '../src/places/index.js'
const G=.2,R=.3,found=[]
for(const p of places){
  if(process.argv[2]&&!p.name.includes(process.argv[2]))continue
  if(!p.solids?.length||p.radius>600)continue
  const w=Math.ceil(p.radius*2/G)+20,x0=p.at[0]-w*G/2,z0=p.at[1]-w*G/2,cell=new Uint8Array(w*w)
  const put=(x,z)=>{const i=Math.floor((x-x0)/G),j=Math.floor((z-z0)/G);if(i>=0&&j>=0&&i<w&&j<w)cell[j*w+i]=1}
  for(const part of p.sections??[p]){
    const b=new Batch()
    if(part.draw.steps)for(const _ of part.draw.steps(b,true));else part.draw(b,true)
    const a=b.data.buffer instanceof Float32Array?b.data.buffer:b.data,len=b.data.length
    for(let i=0;i+30<=len;i+=30){
      const lo=Math.min(a[i+1],a[i+11],a[i+21]),hi=Math.max(a[i+1],a[i+11],a[i+21])
      if(hi-lo<.02)continue
      const base=lo>1.8||hi>2.5?p.floor?.((a[i]+a[i+10]+a[i+20])/3,(a[i+2]+a[i+12]+a[i+22])/3)??0:p.floor?.(a[i],a[i+2])??0
      for(const e of [.35,.7,1.1,1.6]){
        const h=base+e;if(lo>h||hi<h)continue
        const q=[]
        for(let k=0;k<3;k++){const s=i+k*10,t=i+(k+1)%3*10;if(a[s+1]>h!==a[t+1]>h){const f=(h-a[s+1])/(a[t+1]-a[s+1]);q.push([a[s]+(a[t]-a[s])*f,a[s+2]+(a[t+2]-a[s+2])*f])}}
        if(q.length<2)continue
        const n=Math.ceil(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])/G*1.5)||1
        for(let k=0;k<=n;k++)put(q[0][0]+(q[1][0]-q[0][0])*k/n,q[0][1]+(q[1][1]-q[0][1])*k/n)
      }
    }
  }
  // Which solid covers a cell, 0 for none.
  const own=new Uint16Array(w*w)
  for(const [n,poly] of p.solids.entries()){
    let l=1e9,t=1e9,r=-1e9,u=-1e9
    for(const [x,z] of poly){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);u=Math.max(u,z)}
    for(let j=Math.max(0,Math.floor((t-z0)/G));j<=Math.min(w-1,(u-z0)/G);j++)for(let i=Math.max(0,Math.floor((l-x0)/G));i<=Math.min(w-1,(r-x0)/G);i++){
      const x=x0+(i+.5)*G,z=z0+(j+.5)*G;let odd=false
      for(let a=0,b=poly.length-1;a<poly.length;b=a++)if(poly[a][1]>z!==poly[b][1]>z&&x<(poly[b][0]-poly[a][0])*(z-poly[a][1])/(poly[b][1]-poly[a][1])+poly[a][0])odd=!odd
      if(odd)own[j*w+i]=n+1
    }
  }
  // Grow what is drawn by the body.
  const wide=new Uint8Array(w*w),k=Math.ceil(R/G)
  for(let j=0;j<w;j++)for(let i=0;i<w;i++)if(cell[j*w+i])for(let v=-k;v<=k;v++)for(let u=-k;u<=k;u++)if((u*u+v*v)*G*G<=R*R&&i+u>=0&&j+v>=0&&i+u<w&&j+v<w)wide[(j+v)*w+i+u]=1
  const seen=new Uint8Array(w*w),todo=[0];seen[0]=1
  const area=new Map()
  while(todo.length){
    const c=todo.pop(),i=c%w,j=c/w|0
    if(own[c]){const s=area.get(own[c]-1)??{n:0,x:0,z:0};s.n++;s.x+=i;s.z+=j;area.set(own[c]-1,s)}
    for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+u,J=j+v,d=J*w+I;if(I<0||J<0||I>=w||J>=w||seen[d]||wide[d])continue;seen[d]=1;todo.push(d)}
  }
  for(const [n,s] of area)if(s.n*G*G>2.5)found.push([s.n*G*G,p.name,n,(x0+s.x/s.n*G).toFixed(1),(z0+s.z/s.n*G).toFixed(1)])
}
found.sort((a,b)=>b[0]-a[0])
console.log(found.length,'solids look open,',found.reduce((n,f)=>n+f[0],0)|0,'m2,',process.cpuUsage().user/1e6|0,'s')
for(const [m,name,n,x,z] of found.slice(0,70))console.log(m.toFixed(1)+' m2',name,'#'+n,x+','+z)
