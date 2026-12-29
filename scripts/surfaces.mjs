// Builds the photographed surfaces: two tall strips of 512 px tiles, one with colour and
// one with the bumps (x, y) and roughness. Sources are CC0 scans from polyhaven.com.
//   node scripts/surfaces.mjs [--hd to rebuild only the material atlases]
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
// The compact map keeps a single water class. On a new survey recover
// river polygons from their retained decimetre vertices and print the
// small lookup for streets-water.js. Review untyped long channels by hand.
if(process.argv.includes('--water')){
  const {decode}=await import('../src/valley.js')
  const {gunzipSync}=await import('node:zlib')
  const {shapes}=decode(readFileSync('data/valley.bin')),points=new Map()
  const dm=v=>Math.round(Math.round(v*100)/10)
  for(const file of ['ground','east-ground']){
    const path='research/osm/'+file+'.json.gz'
    if(!existsSync(path)){console.warn('Missing '+path);continue}
    for(const w of JSON.parse(gunzipSync(readFileSync(path))).elements){
      const t=w.tags??{}
      if(t.natural!=='water'&&t.waterway!=='riverbank')continue
      for(const part of w.members??[w])for(const p of part.geometry??[]){
        points.set(dm((p.lon-85.309)*98627.5)+','+dm((27.706-p.lat)*110814.7),t.water||t.waterway||'?')
      }
    }
  }
  const first=1+shapes.findLastIndex(([k,r])=>k!==1||r.length!==8),outlines=[]
  for(let i=0;i<first;i++){
    const [kind,r]=shapes[i]
    if(kind!==1)continue
    const votes=new Map()
    let extent=0
    for(let k=0;k<r.length;k+=2){
      const type=points.get(r[k]+','+r[k+1])
      if(type)votes.set(type,(votes.get(type)??0)+1)
      extent=Math.max(extent,Math.abs(r[k]-r[0]),Math.abs(r[k+1]-r[1]))
    }
    const type=[...votes].sort((a,b)=>b[1]-a[1])[0]?.[0]
    if(['river','riverbank','canal','stream'].includes(type))outlines.push(i)
    else if((!type||type==='?')&&extent>1800)console.log('Review',i,r[0]/10,r[1]/10)
  }
  console.log('Ribbon start',first,'outlines',outlines.join())
  process.exit(0)
}
const N=512
// [scan, neutral: 0 keeps its colour, 1 is grey so the tint decides, average brightness, saturation, colour push]
export const LAYERS=[
  ['leafy_grass',0,.31,.9,[.92,1.05,.72]],['dirt_floor',0,.5,.75],['asphalt_02',.7,.36,.6],['concrete_floor_worn_001',.6,.58,1],
  ['concrete_wall_008',.6,.62,1],['painted_plaster_wall',.85,.74,1],['white_plaster_02',.5,.68,1],['marble_01',.55,.72,.8],
  ['stone_block_wall',.45,.46,.8],['precast_stone_paving',.35,.5,.8],['gravel_floor',.3,.48,.8],['blue_metal_plate',1,.62,0],
  ['corrugated_iron_02',.9,.58,.4],['clay_roof_tiles_02',0,.42,.85],['red_brick',0,.44,.95],['floor_pavement',.4,.54,.8],
  ['forest_leaves_02',0,.27,.7,[.8,1.1,.66]],['forrest_ground_01',0,.34,.85],['grass_ground',0,.42,.95,[1.02,1.06,.74]]
]
const dir='assets/source/scans';mkdirSync(dir,{recursive:true})
async function get(name,map,N){
  const file=`${dir}/${name}_${map}.jpg`
  if(!existsSync(file)){
    const files=await (await fetch('https://api.polyhaven.com/files/'+name,{headers:{'User-Agent':'map-build-script/1.0'}})).json()
    const f=files[map]?.['1k']?.jpg;if(!f)throw Error('No '+map+' for '+name)
    const bytes=Buffer.from(await (await fetch(f.url,{headers:{'User-Agent':'map-build-script/1.0'}})).arrayBuffer())
    if(createHash('md5').update(bytes).digest('hex')!==f.md5)throw Error('Bad download '+name)
    writeFileSync(file,bytes)
  }
  return sharp(readFileSync(file)).resize(N,N,{kernel:'lanczos3'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
}
async function scan([name,neutral,level,sat,push=[1,1,1]],N){
  const [c,n,r]=await Promise.all(['Diffuse','nor_gl','Rough'].map(m=>get(name,m,N)))
  let sum=0;for(let i=0;i<c.length;i+=3)sum+=c[i]*.3+c[i+1]*.59+c[i+2]*.11
  const k=level*255/(sum/(N*N)),step=c.length/(N*N)
  const out=Buffer.alloc(N*N*3),b=Buffer.alloc(N*N*3)
  for(let i=0;i<N*N;i++){
    const p=[c[i*step],c[i*step+1],c[i*step+2]],g=p[0]*.3+p[1]*.59+p[2]*.11
    for(let j=0;j<3;j++)out[i*3+j]=Math.max(0,Math.min(255,(g+(p[j]-g)*sat*(1-neutral))*k*push[j]))
    const nc=n.length/(N*N),rc=r.length/(N*N)
    b[i*3]=n[i*nc];b[i*3+1]=n[i*nc+1];b[i*3+2]=r[i*rc]
  }
  return [out,b]
}
if(!process.argv.includes('--hd')){
  const colour=[],bump=[]
  for(const layer of LAYERS){
    const [out,b]=await scan(layer,N)
    colour.push(out);bump.push(b)
  }
  const strip=(list,q,file)=>sharp(Buffer.concat(list),{raw:{width:N,height:N*list.length,channels:3}}).webp({quality:q,effort:6,smartSubsample:true}).toFile(file)
  const a=await strip(colour,74,'assets/runtime/ground.webp'),b=await strip(bump,70,'assets/runtime/relief.webp')
  console.log(LAYERS.length,'layers',a.size,b.size)
}

// Pair a 1k albedo with a normal/roughness map. Wrap 32 texels at each
// edge to keep anisotropic samples in the correct tile of the 4x4 atlas.
const H=1024,pad=32,D=H+2*pad,byte=x=>Math.max(0,Math.min(255,x))
function wrap(pair){
  const out=Buffer.alloc(D*D*6)
  for(let m=0;m<2;m++)for(let y=0;y<D;y++)for(let x=0;x<D;x++){
    const p=3*(((y-pad)&1023)*H+((x-pad)&1023)),q=3*((y+m*D)*D+x)
    for(let j=0;j<3;j++)out[q+j]=pair[m][p+j]
  }
  return out
}
// Lay split flags of different lengths in parallel courses, with rounded
// corners, broken arrises, embedded grit and branching hairline fractures.
// The hollows that hold dirt are also the source of the tangent normals.
function flags([c,b]){
  let state=437
  const rnd=()=>(state=Math.imul(1664525,state)+1013904223>>>0)/4294967296
  const elevation=new Float32Array(H*H)
  const index=(x,y)=>(y&1023)*H+(x&1023)
  const rows=[0,100,216,319,432,557,677,785,919,1024]
  for(let r=1;r<rows.length;r++){
    const y0=rows[r-1],h=rows[r]-y0,offset=Math.floor(rnd()*250)
    for(let start=0;start<H;){
      let w=Math.floor(128+rnd()*146)
      if(start+w>H-115)w=H-start
      const warm=rnd()-.5,base=116+rnd()*45,chip=2+6*rnd()
      const a=rnd()*w,slope=(rnd()-.5)*2.2,cracked=rnd()<.24
      for(let v=0;v<h;v++)for(let u=0;u<w;u++){
        const x=start+u+offset,y=y0+v,i=index(x,y),p=i*3
        const detail=(c[p]-146)*.89,grain=rnd()-.5
        const dx=Math.min(u,w-u-1),dy=Math.min(v,h-v-1)
        const bevel=Math.min(dx,dy,(dx+dy)*.71-chip*.55)+grain*1.38+detail*.048+
          .66*Math.sin(x*.17+y*.21)+.4*Math.sin(y*.61-x*.47)
        const gap=Math.min(1,Math.max(0,(bevel-.25)/3.6))
        const fracture=Math.abs(u-a-v*slope-4*Math.sin(v*.15)-2*Math.sin(v*.51)+grain*2)
        const split=cracked?Math.max(0,1-fracture/1.9)*(1-.52*v/h):0
        const stain=4*Math.sin(.017*x+.041*y)+3*Math.cos(.073*x-.008*y)
        const stone=base+detail+grain*23+stain-64*split+8*Math.exp(-Math.abs(bevel-4))
        for(let j=0;j<3;j++)c[p+j]=byte((64+grain*48+detail*.45)*(1-gap)+gap*(stone+[5+warm*19,0,-8-warm*24][j]))
        elevation[i]=gap*1.85+.36*grain-.83*split+detail*.009
        b[p+2]=byte(225-gap*58+detail*.72+grain*46+split*28)
      }
      start+=w
    }
  }
  for(let y=0;y<H;y++)for(let x=0;x<H;x++){
    const p=index(x,y)*3
    b[p]=byte(b[p]+(elevation[index(x-1,y)]-elevation[index(x+1,y)])*52)
    b[p+1]=byte(b[p+1]+(elevation[index(x,y+1)]-elevation[index(x,y-1)])*52)
  }
  return [c,b]
}
// Bricks laid on edge, three widths to a length. Each diagonal shifts
// from a horizontal run to a vertical run. Sample intact faces of the
// scan so the original pale cement does not cross the new dirt joints.
function herringbone([c,b]){
  const albedo=Buffer.from(c),detail=Buffer.from(b),faces=[]
  for(let y=13;y<H-13;y+=7)for(let x=37;x<H-37;x+=7){
    let good=true
    for(let j=y-12;j<=y+12&&good;j+=3)for(let i=x-36;i<=x+36;i+=3){
      if(albedo[(j*H+i)*3+1]>151){good=false;break}
    }
    if(good)faces.push([x,y])
  }
  if(!faces.length)throw Error('No brick faces')
  const grid=30
  for(let y=0;y<H;y++)for(let x=0;x<H;x++){
    const a=x*grid/H,d=y*grid/H,i=Math.floor(a),j=Math.floor(d),k=(i+j)%6,flat=k<3
    const u=flat?a-i+k:d-j+k-3,v=flat?d-j:a-i
    const id=flat?(i-k+grid)%grid+j*grid:i+(j-k+3+grid)%grid*grid
    const seed=Math.imul(1597334677,id+1)>>>0
    const [X,Y]=faces[seed%faces.length],p=3*(x+y*H)
    const q=3*((Y+Math.round(23*(v-.5)))*H+X+Math.round(23*(u-1.5)))
    const grain=albedo[q+1]-100,light=grain*.97+(seed>>>24)*.182-21
    const edge=Math.min(u,3-u,v,1-v),groove=Math.max(0,1-edge*12+grain*.005)
    const relief=.32*groove
    c[p]=byte(171+light-90*groove)
    c[p+1]=byte(123+light-61*groove)
    c[p+2]=byte(85+light-38*groove)
    const s=detail[q]+(u<1.5?-175:175)*relief,t=detail[q+1]+(v<.5?175:-175)*relief
    b[p]=byte(flat?s:255-t);b[p+1]=byte(flat?t:255-s)
    b[p+2]=byte(detail[q+2]*.82+50*groove)
  }
}
const hd=[
 ['brick_floor_04',.52,.49,.78,[1.17,.96,.81]],
 ['brick_wall_09',0,.46,1.27,[1.13,.94,.85]],
 ['asphalt_04',.75,.365,.8],['clay_roof_tiles_02',.22,.44,.86],
 LAYERS[3],LAYERS[5],LAYERS[4],['dark_wooden_planks',.12,.30,1.18]
]
const opening=[]
let bytes=0
for(const [i,layer] of hd.entries()){
  const maps=await scan(layer,H)
  if(i===0)herringbone(maps)
  if(i===4)flags(maps)
  // Keep the layout and scale of the light and full courses in register.
  // Asphalt already exists in ground.webp. Its old cell can carry stone.
  const slot=[0,1,4,3].indexOf(i)
  if(slot>=0)opening.push({
    left:slot%2*512,top:Math.floor(slot/2)*512,
    input:await sharp(maps[0],{raw:{width:H,height:H,channels:3}}).resize(512,512).png().toBuffer()
  })
  const quality=[80,82,82,79,86,81,76,78][i]
  const {size}=await sharp(wrap(maps),{raw:{width:D,height:D*2,channels:3}})
    .webp({quality,effort:5,smartSubsample:true}).toFile('assets/runtime/materials-hd'+i+'.webp')
  console.log(layer[0],size);bytes+=4*Math.ceil(size/3)
}
console.log('HD HTML bytes',bytes)
if(bytes>4999000)throw Error('HD budget exceeded')
await sharp({create:{width:1024,height:1024,channels:3,background:'#000'}})
  .composite(opening).webp({quality:83,effort:6,smartSubsample:true}).toFile('assets/runtime/materials.webp')
