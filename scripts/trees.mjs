// Build one botanical cutout sheet, including eight-view impostors, and one bark tile.
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {statSync} from 'node:fs'
import {treeModels,patch} from '../src/trees.js'

const bark='assets/runtime/tree-bark.webp',atlas='assets/runtime/tree-leaves.webp'
if(!process.argv.includes('--foliage')){
  const url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/japanese_camphor_bark/japanese_camphor_bark_diff_1k.jpg'
  const res=await fetch(url,{headers:{'User-Agent':'map-build-script/1.0'}})
  const bytes=Buffer.from(await res.arrayBuffer())
  if(createHash('md5').update(bytes).digest('hex')!=='d7196246d2e0d368f1b983e27b98a582')throw Error('Unexpected bark scan')
  await sharp(bytes).resize(512).webp({quality:86}).toFile(bark)
}
let seed=5723
function rnd(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
const between=(lo,hi)=>lo+rnd()*(hi-lo)
const {sin,cos,round,PI}=Math
const move=([x,y],a,l)=>[x+sin(a)*l,y-cos(a)*l]
const shade=(rgb,k)=>'rgb('+rgb.map(c=>Math.min(255,round(c*k))).join(',')+')'
const pt=p=>p.map(x=>x.toFixed(1)).join(' ')
let svg
function line(p,q,w,c){svg.push(`<path d="M${pt(p)}L${pt(q)}" stroke="${c}" stroke-width="${w.toFixed(2)}"/>`)}
function path(d,c){svg.push(`<path d="${d}" fill="${c}"/>`)}
// Split the leaf at the midrib. Adjacent halves catch different amounts of sky.
function leaf(p,a,l,w,col,bend=0){
  const q=move(p,a+bend,l),m=move(p,a,l*.53),b=move(p,a,l*.19)
  const k=between(.69,1.32),d=between(.67,.96)
  for(const s of [-1,1]){
    const c=move(b,a+s*PI/2,w*.81),e=move(m,a+s*PI/2,w)
    path(`M${pt(p)}C${pt(c)} ${pt(e)} ${pt(q)}Q${pt(m)} ${pt(p)}`,shade(col,k*(s<0?d:1)))
  }
  if(w>4)line(p,move(m,a,l*.21),w*.082,shade(col,k*1.49))
}
function flower(p,t,r){
  const colors=t===1?[[89,65,148],[131,109,211],[167,147,233],[192,177,249]]:
    t===10?[[180,61,5],[241,102,3],[255,170,4],[255,221,48]]:
    [[117,12,30],[184,18,49],[223,39,64],[255,98,119]]
  const k=between(.82,1.16)
  for(let i=0;i<(t===1?4:7);i++){
    const n=t===11?9:40
    for(let j=0;j<n;j++){
      const a=j*2*PI/n+i*2.4,l=r*(1-i*(t===1?.19:.138))*between(.63,1.08)
      const q=move(p,a,l)
      if(t===11){
        const u=move(q,a-1.97,l*.68),v=move(q,a+2.13,l*.85)
        const c=move(q,a,l*.35)
        path(`M${pt(p)} Q${pt(u)} ${pt(move(u,a,l*.45))} Q${pt(c)} ${pt(move(v,a,l*.52))} Q${pt(v)} ${pt(p)}`,shade(colors[i%3],k*between(.71,1.14)))
        path(`M${pt(move(u,a,l*.45))} Q${pt(c)} ${pt(move(v,a,l*.52))} Q${pt(move(q,a,-l*.25))} ${pt(move(u,a,l*.45))}`,shade(colors[2+i%2],k*between(.67,1.09)))
        continue
      }
      if(t!==1){
        const left=move(q,a-PI/2,l*(t===11?.55:.13)),right=move(q,a+PI/2,l*(t===11?.55:.13))
        path(`M${pt(p)} Q${pt(left)} ${pt(move(left,a,l*.35))} Q${pt(move(q,a,l*.64))} ${pt(move(right,a,l*.33))} Q${pt(right)} ${pt(p)}`,shade(colors[t===11?[0,1,2,1,2,1,0][i]:[1,2,1,2,3,2,1][i]],k*between(.54,1.22)))
        line(q,move(q,a,l*.36),l*.046,shade(colors[[1,2,1,2,3,2,1][i]],k*1.26))
        continue
      }
      svg.push(`<ellipse cx="${q[0]}" cy="${q[1]}" rx="${l*.62}" ry="${l*.54}" fill="${shade(colors[i],k*between(.86,1.12))}"/>`)
    }
  }
}
// A leafless winter spray: forked twigs, a few dead leaves left on them.
function twigs(){
  const grow=(p,a,l,w,n)=>{
    const m=move(p,a+between(-.12,.12),l*.5),q=move(m,a+between(-.25,.25),l*.5),c=shade([112,96,80],between(.72,1.22))
    line(p,m,w,c);line(m,q,w*.8,c)
    if(!n){if(rnd()<.10)leaf(q,a+between(-1,1),between(15,25),between(4,7),[136,103,56]);return}
    for(let i=0;i<3;i++)grow(i===1?m:q,a+(i-1)*between(.28,.62)+between(-.12,.12),l*between(.58,.84),w*.62,n-1)
  }
  for(const a of [-.62,-.2,.22,.6])grow([251+a*20,500],a,between(120,150),6.5,4)
}
function spray(t){
  const col=[[91,130,50],[76,105,58],[78,108,62],[96,125,66],[65,98,55],[103,133,58],[119,150,58],[85,121,42],
    [90,131,53],[78,116,45],[90,131,45],[55,107,46],[102,144,50],[72,113,53]][t]
  if(t===12)return twigs()
  const stem=[101,83,49]
  if(t===5){
    // Rachis and alternating tapered palm pinnae, increasingly erect at the tip.
    for(let j=0;j<53;j++)for(const s of [-1,1]){
      const f=j/53,p=[256,497-f*451],l=(62+149*Math.pow(sin(f*PI),.56))*(1-.36*f)*between(.88,1.1)
      leaf(p,s*(1.8-f*1.1+between(-.08,.08)),l,between(5,10),col,s*.14)
    }
    line([256,501],[256,40],5,'#9f9b4e')
    return
  }
  const flowers=t===10||t===11
  const tip=t===2?93:87,base=[251,500],top=[between(220,290),tip]
  const head=[]
  line(base,top,flowers?5:7,shade(stem,1))
  const n=flowers?3:t===4?26:t===0?15:t===2?12:16
  for(let i=0;i<n;i++){
    const f=i/n,s=i%2?1:-1
    const p=[base[0]+(top[0]-base[0])*f,base[1]+(top[1]-base[1])*f]
    const q=[p[0]+s*(40+sin((.16+.84*f)*PI)*110)*between(.57,1.14),p[1]-between(40,115)*(1-.55*f)]
    line(p,q,between(2,4),shade(stem,between(.76,1.31)))
    for(let j=0;j<(flowers?3:5);j++){
      const u=(j+.8)/5.3,x=p[0]+(q[0]-p[0])*u,y=p[1]+(q[1]-p[1])*u
      const a=s*between(-.35,1.7),end=move([x,y],a,between(24,62))
      line([x,y],end,1.7,shade(stem,1.06))
      const length=[31,21,47,36,40,0,54,48,31,29,51,56,25,29][t],ratio=[.37,.21,.093,.16,.023,0,.098,.155,.32,.35,.14,.39,.32,.32][t]
      for(let k=0;k<(t===4?27:t===0?5:6);k++){
        const v=rnd(),o=[x+(end[0]-x)*v,y+(end[1]-y)*v],l=length*between(.66,1.35)
        const dir=t===4?a+between(-.91,.91):a+(k%2?1:-1)*between(.28,1.91)
        leaf(o,dir,l,l*ratio*between(.66,1.17),col,between(-.27,.27))
      }
      if(t===1&&j>=2&&rnd()<.77)head.push(end)
    }
    if(t===2&&rnd()<.37){
      const a=between(-1,1)
      for(let k=0;k<150;k++){
        const u=rnd(),h=move(q,a,u*63)
        line(h,move(h,a+(k%2?1:-1)*between(.6,1.8),between(8,21)),1.9,shade([211,25,28],between(.55,1.3)))
      }
    }
  }
  for(const p of head)for(let i=0;i<12;i++)flower(move(p,rnd()*6.28,rnd()*38),1,between(3.6,7.5))
  if(flowers)flower([256,212],t,t===10?103:116)
}
const W=2048,H=2304,pixels=Buffer.alloc(W*H*4)
function paste(data,x,y,n){
  for(let j=0;j<n;j++)data.copy(pixels,((y+j)*W+x)*4,j*n*4,(j+1)*n*4)
}
for(let t=0;t<16;t++){
  const [x,y,n]=patch(t)
  svg=[`<svg xmlns="http://www.w3.org/2000/svg" width="${n*2}" height="${n*2}" viewBox="0 0 512 512">`]
  if(t>=14){
    const data=Buffer.alloc(n*n*4)
    for(const a of [-.49,.47,0])for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=Math.floor(256+((x-128)*cos(a)+(y-244)*sin(a))*2/.69)
      const v=Math.floor(488+((y-244)*cos(a)-(x-128)*sin(a))*2/.86)
      if(u<0||u>=512||v<0||v>=512)continue
      const j=((t-14)*512+u+W*v)*4
      if(pixels[j+3]>70)pixels.copy(data,4*(y*n+x),j,j+4)
    }
    paste(data,x,y,n)
    continue
  }
  spray(t)
  svg.push('</svg>')
  paste(await sharp(Buffer.from(svg.join(''))).resize(n).ensureAlpha().raw().toBuffer(),x,y,n)
}
// Orthographic software rasterizer. Store neutral sky fill and local occlusion,
// leaving directional light, time of day and haze to the runtime shader.
const B=await sharp(bark).removeAlpha().raw().toBuffer()
function bake({faces,width,height},angle,kind){
  const N=256,out=Buffer.alloc(N*N*4),depth=new Float32Array(N*N).fill(-Infinity)
  const C=cos(angle),S=sin(angle)
  for(const face of faces){
    const vs=face.map(([x,y,z,,nx,ny,nz,k,u,v,t])=>[(x*C-z*S)/width*N+N*.5,(1-y/height-.025)*N,x*S+z*C,k*(.8+.24*ny+.12*(nx*S+nz*C)),u,v,t])
    const t=vs[0][6],[ox,oy,d]=patch(t)
    for(const [a,b,c] of [[vs[0],vs[1],vs[2]],[vs[0],vs[2],vs[3]]]){
      const ex=b[0]-a[0],ey=b[1]-a[1],fx=c[0]-a[0],fy=c[1]-a[1],det=ex*fy-ey*fx
      if(Math.abs(det)<1e-5)continue
      const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),right=Math.min(N,Math.ceil(Math.max(a[0],b[0],c[0])))
      const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),bottom=Math.min(N,Math.ceil(Math.max(a[1],b[1],c[1])))
      for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
        const dx=x+.5-a[0],dy=y+.5-a[1],u=(dx*fy-dy*fx)/det,v=(dy*ex-dx*ey)/det,w=1-u-v
        if(u<0||v<0||w<0)continue
        const i=y*N+x,z=w*a[2]+u*b[2]+v*c[2]
        if(z<=depth[i])continue
        const s=w*a[4]+u*b[4]+v*c[4],r=w*a[5]+u*b[5]+v*c[5]
        const tex=t<0?B:pixels,j=t<0?3*((~~(s*512)&511)+(~~(r*512)&511)*512):4*(ox+~~(d*s)+(oy+~~(d*r))*W)
        if(t>=0&&tex[j+3]<95)continue
        depth[i]=z
        const k=(w*a[3]+u*b[3]+v*c[3])*(t<0?.72:1),grey=t<0?.62*(tex[j]*.35+tex[j+1]*.5+tex[j+2]*.15):0
        const tint=t!==-1?[1,1,1]:kind===13?[1.55,1.5,1.38]:kind===4?[1.06,.86,.72]:kind===8?[.92,1.12,.62]:[.94,.9,.86]
        for(let l=0;l<3;l++)out[i*4+l]=Math.min(255,(t<0?tex[j+l]*.38+grey:tex[j+l])*tint[l]*k)
        out[i*4+3]=255
      }
    }
  }
  return sharp(out,{raw:{width:N,height:N,channels:4}}).resize(128).raw().toBuffer()
}
for(const [i,{name,full,light}] of treeModels().entries()){
  console.log(name,full.faces.length*2,light.faces.length*2)
  if(full.faces.length>1225||light.faces.length>=170)throw Error('Triangle budget exceeded')
  for(let j=0;j<8;j++)paste(await bake(full,j*PI/4,i),i*128,1280+j*128,128)
}
await sharp(pixels,{raw:{width:W,height:H,channels:4}}).webp({quality:82,alphaQuality:61,effort:4}).toFile(atlas)
const sizes=[statSync(atlas).size,statSync(bark).size]
console.log(...sizes)
if(sizes[0]+sizes[1]>1600000)throw Error('Vegetation textures exceed 1.6 MB')
