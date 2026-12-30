// One texture for a dressed figure: tangent folds in red and blue, light in
// green, where a lossy WebP keeps its full resolution. Dyes stay in the shader.
import sharp from 'sharp'
const size=1024
const load=async file=>(await sharp(file).removeAlpha().toColourspace('srgb').resize(size,size).raw().toBuffer())
const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,srgb=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
// Triangles are in the source's own UV space, with v upwards.
function used(triangles){
  const mask=new Uint8Array(size*size)
  for(const t of triangles){
    const p=t.map(([u,v])=>[u*size,(1-v)*size])
    const xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
    const area=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[2][0]-p[0][0])*(p[1][1]-p[0][1])
    if(!area)continue
    for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<=Math.min(size-1,Math.max(...ys));y++)
      for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<=Math.min(size-1,Math.max(...xs));x++){
        const a=((p[1][0]-x-.5)*(p[2][1]-y-.5)-(p[2][0]-x-.5)*(p[1][1]-y-.5))/area
        const b=((p[2][0]-x-.5)*(p[0][1]-y-.5)-(p[0][0]-x-.5)*(p[2][1]-y-.5))/area
        if(a>-.02&&b>-.02&&a+b<1.02)mask[y*size+x]=1
      }
  }
  return mask
}
async function panel({file,kind,fold,triangles,plain}){
  const D=await load(file+'.webp'),N=await load(file+'-normal.webp'),A=kind==='denim'?null:await load(file+'-ao.webp')
  const mask=used(triangles),bare=used(plain),out=Buffer.alloc(size*size*3,128)
  let mean=0,n=0
  for(let i=0;i<mask.length;i++)if(mask[i]){
    const [r,g,b]=[D[3*i],D[3*i+1],D[3*i+2]]
    if(!bare[i]){mean+=linear((.3*r+.59*g+.11*b)/255);n++}
  }
  mean/=n
  for(let i=0;i<mask.length;i++){
    if(!mask[i]){out[3*i+1]=170;continue}
    const [r,g,b]=[D[3*i],D[3*i+1],D[3*i+2]],value=linear((.3*r+.59*g+.11*b)/255)/mean
    const button=b>r+7&&b>112
    let light=1
    if(kind==='denim')light=clamp(value**(1.15),.3,2.1)
    else{
      // The suits' printed stripes go. The jacket keeps its seams and wash.
      if(kind==='jacket'&&!bare[i])light=clamp(value**.8,.5,1.4)
      light*=bare[i]?.78+.22*Math.min(1,A[3*i]/216):.55+.45*Math.min(1,A[3*i]/216)
      if(button&&(kind==='shirt'||bare[i]))light=1.7
    }
    out[3*i+1]=Math.round(255*srgb(clamp(.36*light,0,1)))
    out[3*i]=clamp(Math.round(128+(N[3*i]-128)*fold),0,255)
    out[3*i+2]=clamp(Math.round(128+(N[3*i+1]-128)*fold),0,255)
  }
  // Carry every island past its seam so distant mip levels stay in cloth.
  for(let step=0;step<14;step++){
    const next=[]
    for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
      const i=y*size+x
      if(mask[i])continue
      for(const j of [i-1,i+1,i-size,i+size])if(mask[j]){next.push([i,j]);break}
    }
    for(const [i,j] of next){mask[i]=1;for(let k=0;k<3;k++)out[3*i+k]=out[3*j+k]}
  }
  return out
}
export async function atlas(panels){
  const parts=await Promise.all(panels.map(panel))
  return (width,quality)=>sharp({create:{width:2*size,height:size,channels:3,background:'#808080'}})
    .composite(parts.map((input,i)=>({input,raw:{width:size,height:size,channels:3},left:i*size,top:0}))).png().toBuffer()
    .then(b=>sharp(b).flip().resize(width).webp({quality,smartSubsample:true}).toBuffer())
}
