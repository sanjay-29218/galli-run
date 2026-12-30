// Quick look at hand-built places without a browser: a small z-buffer renderer with the
// city's own textures, one sun with shadows, and glowing lamps at dusk. A few seconds a picture.
//   node scripts/pokhara/lake-sheet.mjs out.jpg [--dusk] place[,place] eyeX,eyeY,eyeZ atX,atY,atZ [next triple ...]
import sharp from 'sharp'
import {existsSync} from 'node:fs'
import {Batch} from '../../src/batch.js'
import * as catalogue from '../../src/pokhara/places/index.js'
const args=process.argv.slice(2),dusk=args.includes('--dusk'),far=args.includes('--far')
const [out,...rest]=args.filter(a=>!a.startsWith('--')),W=760,H=470
const sheets={}
async function load(file,cols,rows){
  if(!existsSync(file))return null
  const {data,info}=await sharp(file).resize(cols*128,rows*128,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true})
  return {data,w:info.width}
}
sheets.scan=await load('assets/runtime/ground.webp',1,19)
for(const [k,f,c,r] of [['heritage','heritage',3,3],['living','living',3,3],['materials','materials',2,2]])
  sheets[k]=await load(`assets/source/${f}.png`,c,r)
const lin=v=>Math.pow(v/255,2.2)
const texel=(id,u,v)=>{
  let s,c,i;u-=Math.floor(u);v-=Math.floor(v)
  if(id>=45&&id<64&&id!==56){s=sheets.scan;c=1;i=id-45}
  else if(id>=27&&id<36){s=sheets.heritage;c=3;i=id-27}
  else if(id<9){s=sheets.living;c=3;i=id}
  else if(id>=36&&id<40){s=sheets.materials;c=2;i=id-36}
  if(!s)return null
  const x=(i%c)*128+Math.min(127,u*128|0),y=Math.floor(i/c)*128+Math.min(127,v*128|0),k=(y*s.w+x)*3
  return [lin(s.data[k]),lin(s.data[k+1]),lin(s.data[k+2])]
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)}
const sun=norm(dusk?[-.8,.2,.12]:[.5,.72,.46]),sunCol=dusk?[1.5,.78,.42]:[2.5,2.35,2.1],sky=dusk?[.34,.36,.55]:[.55,.68,.85]
function view(tris,eye,right,up,fwd,w,h,persp,scale,shade){
  const z=new Float32Array(w*h).fill(Infinity),img=shade?new Float32Array(w*h*3):null,near=.12
  const n=tris.length/30,P=new Float32Array(30)
  for(let t=0;t<n;t++){
    const V=[]
    for(let k=0;k<3;k++){const o=t*30+k*10,d=[tris[o]-eye[0],tris[o+1]-eye[1],tris[o+2]-eye[2]];V.push([dot(d,right),dot(d,up),dot(d,fwd),o,1,0,0].slice(0,4).concat(k===0?[1,0,0]:k===1?[0,1,0]:[0,0,1]))}
    // Clip against the near plane.
    let poly=V
    if(persp&&V.some(v=>v[2]<near)){
      if(V.every(v=>v[2]<near))continue
      poly=[]
      for(let i=0;i<3;i++){const a=V[i],b=V[(i+1)%3];if(a[2]>=near)poly.push(a);if((a[2]>=near)!==(b[2]>=near)){const k=(near-a[2])/(b[2]-a[2]);poly.push(a.map((v,j)=>v+(b[j]-v)*k))}}
    }
    const o=t*30,A=[tris[o],tris[o+1],tris[o+2]],B=[tris[o+10],tris[o+11],tris[o+12]],C=[tris[o+20],tris[o+21],tris[o+22]]
    let face=shade?norm(cross(sub(B,A),sub(C,A))):null
    const S=poly.map(v=>{const q=persp?1/v[2]:1;return [w/2+v[0]*q*scale,h/2-v[1]*q*scale,q,v]})
    for(let i=1;i<S.length-1;i++){
      const a=S[0],b=S[i],c=S[i+1],area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<1e-6)continue
      const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5))
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const X=x+.5,Y=y+.5,wb=((X-a[0])*(c[1]-a[1])-(Y-a[1])*(c[0]-a[0]))/area,wc=((b[0]-a[0])*(Y-a[1])-(b[1]-a[1])*(X-a[0]))/area,wa=1-wb-wc
        if(wa<-1e-5||wb<-1e-5||wc<-1e-5)continue
        const q=wa*a[2]+wb*b[2]+wc*c[2],depth=persp?1/q:wa*a[3][2]+wb*b[3][2]+wc*c[3][2],p=y*w+x
        if(depth>=z[p])continue
        z[p]=depth
        if(!shade)continue
        const g=k=>persp?(wa*a[2]*a[3][k]+wb*b[2]*b[3][k]+wc*c[2]*c[3][k])/q:0,l=[g(4),g(5),g(6)]
        const at=k=>tris[o+k]*l[0]+tris[o+10+k]*l[1]+tris[o+20+k]*l[2]
        const col=shade([at(0),at(1),at(2)],face,[lin(255*at(3)),lin(255*at(4)),lin(255*at(5))],Math.round(tris[o+6]),at(7),at(8),depth)
        img[p*3]=col[0];img[p*3+1]=col[1];img[p*3+2]=col[2]
      }
    }
  }
  return {z,img}
}
const frames=[];let at=0
while(at<rest.length){
  const names=rest[at++].split(','),eye=rest[at++].split(',').map(Number),aim=rest[at++].split(',').map(Number),t0=Date.now()
  const b=new Batch(),list=names.map(n=>catalogue[n]).filter(Boolean)
  const reach=+(process.env.REACH??75)
  for(const p of list)for(const s of p.sections??[p]){if(s.far===0&&(far||Math.hypot(s.at[0]-eye[0],s.at[1]-eye[2])-s.radius>(s.near??45)))continue;s.draw(b,!far)}
  // Trees as plain crowns, only to judge the light and the spacing.
  const size={pipal:[8,14],jacaranda:[5,11],camphor:[4,10],silkoak:[3,17],bottlebrush:[2.4,6],ashoka:[1.2,9],palm:[1.8,7],bamboo:[2.4,9],shrub:[.6,1.2],pine:[2.5,18]}
  for(const p of list)for(const [x,z,k,s=1,y=0] of p.trees??[]){const [r,h]=size[k]??[.4,.5];if(h>2)b.drum(x,z,y,.32*s,h*s*.5,0x6b5a48,30,.2*s,7);b.blob(x,z,y+h*s*.68,r*s*.72,h*s*.34,r*s*.72,0x4f6e35,61,12)}
  for(const [x,z,k] of list.flatMap(p=>(p.visitors??[]).map(v=>[v.x,v.z,v]))){const y=k.level??list.reduce((m,p)=>Math.max(m,p.floor?.(x,z)??0),0),h=k.seat?1.2:1.65;b.drum(x,z,y,.2,h-.25,k.vest?0xe8692c:0x5a6a86,50,.17,8);b.blob(x,z,y+h-.12,.1,.13,.1,0x9a7258,50,7);b.box(x+.24*Math.sin(k.yaw),z-.24*Math.cos(k.yaw),.08,.08,y+h-.6,.08,0xffffff,0,50,50)}
  // Water and shore of the map.
  const shore=[[-1600,-900],[-1209,-568],[-1233.7,-556.6],[-1269.1,-477.5],[-1321.8,-338.7],[-1318.8,-306.9],[-1314.8,-299.7],[-1311.8,-292.2],[-1303.6,-254.7],[-1295.7,-224.6],[-1285.2,-168.8],[-1280.2,-124.8],[-1273.9,-99.7],[-1272.7,-85],[-1274.5,-65.5],[-1274.8,-52.8],[-1272.3,-38.4],[-1267.9,-25],[-1261.8,-14],[-1260,-8.1],[-1259.5,-2.6],[-1259.5,2.2],[-1260.7,8.4],[-1264.5,16.9],[-1275.5,48],[-1278.7,159],[-1304.4,157.9],[-1304.9,187.1],[-1303.8,196.4],[-1299.9,207.2],[-1289.3,216.2],[-1216.7,330.7],[-1206.5,369.5]]
  const field=eye[0]<-1640&&eye[2]<-1000
  b.flat([[eye[0]-900,eye[2]-900],[eye[0]+900,eye[2]-900],[eye[0]+900,eye[2]+900],[eye[0]-900,eye[2]+900]],-.06,0x9aa07a,field?63:44,undefined,3)
  if(!field)for(let i=1;i<shore.length;i++){const [p,q]=[shore[i-1],shore[i]];b.quad([[p,0],[q,0],[[-900,q[1]],0],[[-900,p[1]],0]],0xd8dcc8,45,Math.abs(-900-p[0])/2.5,Math.abs(q[1]-p[1])/2.5)}
  const path=[[-1293.3,-309.4],[-1290.1,-273.3],[-1288.6,-251.9],[-1281.5,-233.7],[-1272.3,-202.5],[-1263.8,-148.8],[-1261.4,-128.2],[-1255,-75],[-1252.2,-57.7],[-1250.6,-41.1],[-1249.1,-24.4],[-1249.5,-1.9],[-1251.6,8.2],[-1254.4,17.5],[-1260.7,31.6],[-1265.5,46.3],[-1266.2,52],[-1267.4,88.2],[-1267.7,111.2],[-1270.4,148.6],[-1268.6,181.7]]
  if(!field)for(let i=1;i<path.length;i++)b.beam(path[i-1],path[i],.035,.035,2.4,0xe0d8cc,54)
  const tris=b.data.buffer.subarray(0,b.data.length)
  const fwd=norm(sub(aim,eye)),right=norm(cross(fwd,[0,1,0])),up=cross(right,fwd)
  // Shadow map round the point looked at.
  const M=1400,R=Math.min(70,Math.max(16,Math.hypot(...sub(aim,eye))*1.3)),sf=sun.map(v=>-v),sr=norm(cross(sf,[0,1,0])),su=cross(sr,sf),mid=eye.map((v,i)=>v+fwd[i]*R*.7),so=mid.map((v,i)=>v+sun[i]*150)
  const dark=view(tris,so,sr,su,sf,M,M,false,M/(2*R),null).z
  const lamps=[];if(dusk){const seen=new Set();for(let i=0;i<tris.length;i+=30)if(tris[i+6]===89){const k=Math.round(tris[i])+','+Math.round(tris[i+2]);if(!seen.has(k)){seen.add(k);const p=[tris[i],tris[i+1],tris[i+2]];if(Math.hypot(...sub(p,eye))<60)lamps.push(p)}}}
  const {z,img}=view(tris,eye,right,up,fwd,W,H,true,W*.62,(p,face,tint,id,u,v,depth)=>{
    if(id===89)return dusk?[4.5,2.6,1.1]:tint
    const toEye=norm(sub(eye,p));let n=face;if(dot(n,toEye)<0)n=n.map(v=>-v)
    if(id===44){const f=.05+.95*Math.pow(1-Math.max(0,toEye[1]),4),wave=Math.sin(p[0]*2.1+Math.sin(p[2]*1.3)*2)*.04;let c=(dusk?[.5,.3,.3]:[.32,.46,.55]).map((s,i)=>s*(f+wave)+[.02,.09,.1][i]*(1-f));for(const l of lamps){const d=[eye[0]-p[0],eye[2]-p[2]],m=Math.hypot(...d),q=[l[0]-p[0],l[2]-p[2]],side=(q[0]*d[1]-q[1]*d[0])/m;if(Math.abs(side)<.35&&q[0]*d[0]+q[1]*d[1]<0)c=c.map((v,i)=>v+[.9,.5,.2][i]*(1-Math.abs(side)/.35)*.25/(1+Math.hypot(...q)*.12))}return c}
    const q=sub(p,so),sx=Math.floor(M/2+dot(q,sr)*M/(2*R)),sy=Math.floor(M/2-dot(q,su)*M/(2*R)),sd=dot(q,sf),nl=Math.max(0,dot(n,sun))
    const lit=sx<0||sy<0||sx>=M||sy>=M||sd<dark[sy*M+sx]+.12?1:0,t=texel(id,u,v)
    const metal=id===56?Math.pow(1-Math.abs(dot(n,toEye)),2)*.5+.18:0,gold=id===28||id===32
    const amb=.32+.24*n[1]
    return tint.map((c,i)=>{
      const a=c*(t?t[i]*(id>=45?1.25:1.1):.75);let l=nl*lit*sunCol[i]*.62+sky[i]*amb
      if(dusk)for(const s of lamps){const d=sub(s,p),m=dot(d,d);if(m<90)l+=[1.7,.95,.42][i]*Math.max(.12,dot(n,d)/Math.sqrt(m+.01))/(1+m*.55)}
      return a*l+metal*sky[i]*c*(gold?0:1)
    })
  })
  const haze=dusk?[.62,.4,.42]:[.62,.74,.86],px=Buffer.alloc(W*H*3)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const p=j*W+i,k=z[p]===Infinity?1:1-Math.exp(-z[p]/900),h=j/H;for(let c=0;c<3;c++){const s=haze[c]*(1-.35*(1-h)*(c===0?1:.6)),v=(z[p]===Infinity?s:img[p*3+c]*(1-k)+s*k);px[p*3+c]=255*Math.pow(Math.min(1,v/(1+v*.18)),1/2.2)}}
  frames.push(await sharp(px,{raw:{width:W,height:H,channels:3}}).png().toBuffer())
  console.log(names.join(),'triangles',tris.length/30|0,((Date.now()-t0)/1000).toFixed(1)+' s')
}
const cols=frames.length>1?2:1
await sharp({create:{width:W*cols,height:H*Math.ceil(frames.length/cols),channels:3,background:'white'}}).composite(frames.map((input,i)=>({input,left:(i%cols)*W,top:Math.floor(i/cols)*H}))).jpeg({quality:88}).toFile(out)
