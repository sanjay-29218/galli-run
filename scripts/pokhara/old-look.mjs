// Quick pictures of the old town without a build or a browser: places, mapped houses and
// terrain are made and rasterised in Node with the real texture sheets. None of the game's
// shaders or people, so only shape, scale, material and placement can be judged here.
//   sh scripts/pokhara/run scripts/pokhara/old-look.mjs views.json out-folder [name filter]
// views.json: [[name,[x,y,z],[x,y,z],fieldOfView?],...], y above the local ground.
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import sharp from 'sharp'
globalThis.galliHasTerrain=true
const [,,file,out,filter]=process.argv.filter(a=>a!=='--dry')
const {initTerrain,rise}=await import('../../src/terrain.js')
let raw=readFileSync('data/pokhara/terrain.bin');if(raw[0]===31&&raw[1]===139)raw=gunzipSync(raw)
initTerrain(new Uint8Array(raw).slice())
const {Batch}=await import('../../src/batch.js'),{building,farHouse}=await import('../../src/houses.js')
const {valley}=await import('../load.mjs'),{cityIndex}=await import('../../src/spatial.js')
const {places}=await import('../../src/pokhara/places.js')
const data=valley(),index=cityIndex(data,places,false)
const views=JSON.parse(readFileSync(file)).filter(v=>!filter||new RegExp(filter).test(v[0]))
mkdirSync(out,{recursive:true})
// Views that stand close together share one scene.
const groups=[]
for(const v of views){const g=groups.find(g=>Math.hypot(g.at[0]-v[1][0],g.at[1]-v[1][2])<60);g?g.views.push(v):groups.push({at:[v[1][0],v[1][2]],views:[v]})}
function scene({at:[x,z]}){
  const b=new Batch(),TILE=64,tally={}
  b.inside=index.inside
  const mark=(name,fn)=>{const n=b.data.length;fn();tally[name]=(tally[name]??0)+(b.data.length-n)/30}
  for(const p of places.flatMap(p=>p.sections??p)){
    const d=Math.hypot(p.at[0]-x,p.at[1]-z)-p.radius
    if(d<(p.near??110))mark('places',()=>p.draw(b,true));else if(d<(p.far??420))p.draw(b,false)
  }
  const I=Math.floor(x/TILE),J=Math.floor(z/TILE)
  for(let i=I-4;i<=I+4;i++)for(let j=J-4;j<=J+4;j++){
    b.blockX=i;b.blockZ=j
    const d=Math.max(Math.abs(i-I),Math.abs(j-J))
    for(const h of data.tile(i,j))b.retail=d<3?1:undefined,mark('houses'+(d<2?2:d<3?1:0),()=>d<3?building(b,h,d<2,index):farHouse(b,h,0,index))
  }
  for(const p of places)for(const [u,v,kind,k=1,y=0] of p.trees??[])if(Math.hypot(u-x,v-z)<200){
    const [h,r]={pipal:[13,6],jacaranda:[10,4.5],bottlebrush:[6,2],silkoak:[16,3],pine:[17,2.6],ashoka:[9,1],camphor:[10,3.6],palm:[7,2],bamboo:[9,2.4],shrub:[1.2,.7],hedge:[1,.5],marigold:[.5,.3],rose:[.6,.3]}[kind].map(q=>q*k)
    if(h>3)b.drum(u,v,y,.05*h*.6,h*.5,0x8a7560,49,.03*h,8)
    b.blob(u,v,y+(h>3?h*.68:h*.5),r,h>3?h*.34:h*.5,r,kind==='marigold'?0xf0901c:kind==='rose'?0xc84a5a:0x7f9a5c,61,9)
  }
  // Streets and ground, laid on the terrain.
  for(let i=I-3;i<=I+3;i++)for(let j=J-3;j<=J+3;j++)for(const l of index.lanesIn(i,j)){
    const L=Math.sqrt(l.d2),n=Math.ceil(L/6),q=[-l.dz/L*l.w/2,l.dx/L*l.w/2]
    for(let k=0;k<n;k++){
      const P=t=>[l.a[0]+l.dx*t,l.a[1]+l.dz*t],A=P(k/n),B=P((k+1)/n),y=.035+l.k*.022
      b.quad([[[A[0]-q[0],A[1]-q[1]],y],[[B[0]-q[0],B[1]-q[1]],y],[[B[0]+q[0],B[1]+q[1]],y],[[A[0]+q[0],A[1]+q[1]],y]],l.k?0xb8b8b8:0xd8d0c4,l.k?47:54,L/n/3,l.w/3)
    }
  }
  const x0=Math.floor(x/32)*32-640,z0=Math.floor(z/32)*32-640
  for(let i=0;i<40;i++)for(let j=0;j<40;j++){const X=x0+i*32,Z=z0+j*32;b.flat([[X,Z],[X+32,Z],[X+32,Z+32],[X,Z+32]],0,0xc9c4a8,63,[0,1,2,0,2,3],3)}
  const a=b.data.buffer.slice(0,b.data.length)
  for(let i=0;i<a.length;i+=10){a[i+1]+=rise(a[i],a[i+2]);a[i]-=x;a[i+2]-=z}
  console.log('at',x,z,JSON.stringify(tally))
  return a
}
if(process.argv.includes('--dry')){for(const g of groups)scene(g);process.exit()}
// Shrinking the big sheets takes longest, so the result is kept in checks/.
const cache='checks/old-look-sheets',size=1536,names=['living','shops','lanes','heritage','materials','facades']
if(!existsSync(cache+'/ground.png')){
  mkdirSync(cache,{recursive:true})
  await Promise.all(names.map(n=>sharp('assets/source/'+n+'.png').resize(size,size,{fit:'fill'}).removeAlpha().png({compressionLevel:1}).toFile(cache+'/'+n+'.png')))
  await sharp('assets/runtime/ground.webp').resize(256).removeAlpha().png().toFile(cache+'/ground.png')
}
const sheets=await Promise.all([...names,'ground'].map(async n=>{const {data,info}=await sharp(cache+'/'+n+'.png').raw().toBuffer({resolveWithObject:true});return {w:info.width,h:info.height,d:data}}))
const lin=Float32Array.from({length:256},(_,i)=>(i/255)**2.2),tex=[0,0,0]
function read(t,x,y){const i=(Math.min(t.h-1,Math.max(0,y*t.h|0))*t.w+Math.min(t.w-1,Math.max(0,x*t.w|0)))*3;tex[0]=lin[t.d[i]];tex[1]=lin[t.d[i+1]];tex[2]=lin[t.d[i+2]]}
function texel(id,u,v){
  let x=u-Math.floor(u),y=v-Math.floor(v)
  const cell=(t,i,n)=>read(t,((i%n)+Math.min(.996,Math.max(.004,x)))/n,(Math.floor(i/n)+Math.min(.996,Math.max(.004,y)))/n)
  if(id<9)cell(sheets[0],id,3);else if(id<18)cell(sheets[1],id-9,3);else if(id<27)cell(sheets[2],id-18,3);else if(id<36)cell(sheets[3],id-27,3)
  else if(id<40)cell(sheets[4],id-36,2);else if(id===44){tex[0]=.12;tex[1]=.3;tex[2]=.34}
  else if(id>=45&&id<64)read(sheets[6],x,(id-45+Math.min(.99,Math.max(.01,y)))/19)
  else if(id===64){tex[0]=.15;tex[1]=.22;tex[2]=.27}else if(id>=66&&id<79)cell(sheets[5],(id-66)%9,3)
  else if(id===79){tex[0]=.6;tex[1]=.2;tex[2]=.15}else tex[0]=tex[1]=tex[2]=id===89?3:.9
  if(id>=27&&id<=31)for(let i=0;i<3;i++)tex[i]*=1.39
  if(id===56)for(let i=0;i<3;i++)tex[i]*=1.5
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}
// Nearest triangle at every pixel. `near` clips a perspective view; without it, a flat map.
function raster(a,W,H,eye,R,U,B,k,near){
  const depth=new Float32Array(W*H),tri=new Int32Array(W*H).fill(-1);if(!near)depth.fill(-1e9)
  const V=[0,1,2,3].map(()=>[0,0,0]),P=[0,1,2,3].map(()=>[0,0,0])
  for(let o=0,t=0;o<a.length;o+=30,t++){
    const c=[]
    for(let j=0;j<3;j++){const x=a[o+j*10]-eye[0],y=a[o+j*10+1]-eye[1],z=a[o+j*10+2]-eye[2];V[j]=[x*R[0]+y*R[1]+z*R[2],x*U[0]+y*U[1]+z*U[2],x*B[0]+y*B[1]+z*B[2]]}
    if(near){
      if(V[0][2]<near&&V[1][2]<near&&V[2][2]<near)continue
      for(let j=0;j<3;j++){const p=V[j],q=V[(j+1)%3];if(p[2]>=near)c.push(p);if((p[2]>=near)!==(q[2]>=near)){const s=(near-p[2])/(q[2]-p[2]);c.push(p.map((v,i)=>v+(q[i]-v)*s))}}
    }else c.push(V[0],V[1],V[2])
    for(let j=0;j<c.length;j++){const p=c[j],w=near?1/p[2]:1;P[j]=[W/2+p[0]*k*w,H/2-p[1]*k*w,near?w:-p[2]]}
    for(let f=2;f<c.length;f++){
      const p=P[0],q=P[f-1],r=P[f],A=(q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]);if(!A)continue
      const x0=Math.max(0,Math.ceil(Math.min(p[0],q[0],r[0])-.5)),x1=Math.min(W-1,Math.floor(Math.max(p[0],q[0],r[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(p[1],q[1],r[1])-.5)),y1=Math.min(H-1,Math.floor(Math.max(p[1],q[1],r[1])-.5))
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const X=x+.5,Y=y+.5,e=((X-p[0])*(r[1]-p[1])-(r[0]-p[0])*(Y-p[1]))/A,g=((q[0]-p[0])*(Y-p[1])-(X-p[0])*(q[1]-p[1]))/A
        if(e<0||g<0||e+g>1)continue
        const d=p[2]+(q[2]-p[2])*e+(r[2]-p[2])*g,i=y*W+x;if(d>depth[i]){depth[i]=d;tri[i]=t}
      }
    }
  }
  return {depth,tri}
}
const SM=2600,SPAN=190,W=1920,H=1200
const L=unit([-.42,.72,.57]),LR=unit(cross([0,1,0],L)),LU=cross(L,LR)
async function picture(a,eye,at,fov,path){
  const F=unit(at.map((v,i)=>v-eye[i])),R=unit(cross(F,[0,1,0])),U=cross(R,F),k=H/2/Math.tan(fov*Math.PI/360)
  const g=raster(a,W,H,eye,R,U,F,k,.15),c=eye.map((v,i)=>v+F[i]*Math.min(60,Math.hypot(...at.map((q,j)=>q-eye[j])))),sk=SM/SPAN
  const s=raster(a,SM,SM,c,LR,LU,L.map(v=>-v),sk,0),o=Buffer.alloc(W*H*3)
  let last=-1,n,p,e1,e2,d11,d12,d22,D
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,t=g.tri[i];let rgb=[.5,.66,.86],w=0
    if(t>=0){
      w=1/g.depth[i];const X=(x+.5-W/2)/k*w,Y=(H/2-y-.5)/k*w,q=[0,1,2].map(j=>R[j]*X+U[j]*Y+F[j]*w+eye[j]),b=t*30
      if(t!==last){last=t;p=[a[b],a[b+1],a[b+2]];e1=[a[b+10]-p[0],a[b+11]-p[1],a[b+12]-p[2]];e2=[a[b+20]-p[0],a[b+21]-p[1],a[b+22]-p[2]];d11=dot(e1,e1);d12=dot(e1,e2);d22=dot(e2,e2);D=d11*d22-d12*d12||1;n=unit(cross(e1,e2));if(n[0]*(p[0]-eye[0])+n[1]*(p[1]-eye[1])+n[2]*(p[2]-eye[2])>0)n=n.map(v=>-v)}
      const v=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],f1=dot(v,e1),f2=dot(v,e2),s1=(d22*f1-d12*f2)/D,s2=(d11*f2-d12*f1)/D
      const mixed=j=>a[b+j]+(a[b+10+j]-a[b+j])*s1+(a[b+20+j]-a[b+j])*s2
      const id=((Math.round(a[b+6])%128)+128)%128;texel(id,mixed(7),mixed(8))
      let sun=Math.max(0,dot(n,L))
      if(sun){const m=[q[0]+n[0]*.06-c[0],q[1]+n[1]*.06-c[1],q[2]+n[2]*.06-c[2]],sx=SM/2+dot(m,LR)*sk|0,sy=SM/2-dot(m,LU)*sk|0;if(sx>=0&&sy>=0&&sx<SM&&sy<SM&&s.depth[sy*SM+sx]>dot(m,L)+.12)sun=0}
      const sky=.62+.2*n[1],fog=1-Math.exp(-w/900)
      rgb=[1.95,1.8,1.6].map((l,j)=>{const m=(sun*l+sky*[.9,1,1.15][j]*.8)*tex[j]*mixed(3+j)**2.2;return m*(1-fog)+[.5,.66,.86][j]*fog})
    }
    for(let j=0;j<3;j++){const v=rgb[j]*(t<0?1:.95);o[i*3+j]=255*Math.min(1,(v*(2.51*v+.03)/(v*(2.43*v+.59)+.14))*1.12)**(1/2.2)}
  }
  await sharp(o,{raw:{width:W,height:H,channels:3}}).resize(960,600).jpeg({quality:88}).toFile(path)
}
for(const g of groups){
  const a=scene(g),[X,Z]=g.at
  for(const [name,e,t,f=55] of g.views){const P=([x,y,z])=>[x-X,y+rise(x,z),z-Z];await picture(a,P(e),P(t),f,out+'/'+name+'.jpg')}
}
console.log('seconds',Math.round(performance.now()/1000))
