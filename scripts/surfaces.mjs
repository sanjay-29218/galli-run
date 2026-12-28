// Builds the photographed surfaces: two tall strips of 512 px tiles, one with colour and
// one with the bumps (x, y) and roughness. Sources are CC0 scans from polyhaven.com.
//   node scripts/surfaces.mjs
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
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
async function get(name,map){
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
const colour=[],bump=[]
for(const [name,neutral,level,sat,push=[1,1,1]] of LAYERS){
  const [c,n,r]=await Promise.all(['Diffuse','nor_gl','Rough'].map(m=>get(name,m)))
  let sum=0;for(let i=0;i<c.length;i+=3)sum+=c[i]*.3+c[i+1]*.59+c[i+2]*.11
  const k=level*255/(sum/(N*N)),step=c.length/(N*N)
  const out=Buffer.alloc(N*N*3),b=Buffer.alloc(N*N*3)
  for(let i=0;i<N*N;i++){
    const p=[c[i*step],c[i*step+1],c[i*step+2]],g=p[0]*.3+p[1]*.59+p[2]*.11
    for(let j=0;j<3;j++)out[i*3+j]=Math.max(0,Math.min(255,(g+(p[j]-g)*sat*(1-neutral))*k*push[j]))
    const nc=n.length/(N*N),rc=r.length/(N*N)
    b[i*3]=n[i*nc];b[i*3+1]=n[i*nc+1];b[i*3+2]=r[i*rc]
  }
  colour.push(out);bump.push(b)
}
const strip=(list,q,file)=>sharp(Buffer.concat(list),{raw:{width:N,height:N*list.length,channels:3}}).webp({quality:q,effort:6,smartSubsample:true}).toFile(file)
const a=await strip(colour,74,'assets/runtime/ground.webp'),b=await strip(bump,70,'assets/runtime/relief.webp')
console.log(LAYERS.length,'layers',a.size,b.size)
