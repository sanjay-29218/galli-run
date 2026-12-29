// The city as a map seen from above: every roof, road, river, wood and lawn of the data,
// painted once after Play into spare layers of the ground scans. The street shader has no
// free texture unit, and this way the last drawn tiles and the land beyond read one picture.
// red: roofs. green: roads, wider ones stronger. blue: .2 lawn, .45 wood, 1 water.
// `country()` in src/far-land.js turns it into colours.
export const SHEET=512
export const mapSheets=small=>small?[3,2]:[5,3]
const blank=()=>({planAt:{value:[0,0,0,1]},planOf:{value:[0,1,0]}})
// planAt: corner x and z, sheets per metre, sheets in a row. planOf: first layer, rows, shown 0..1.
export function mapUniforms(first){
  const u=blank();u.planOf.value[0]=first
  return u
}
function* paint(draw,data,at,side,list){
  const k=SHEET/side,step=SHEET/(side*10),[x0,z0]=at
  draw.setTransform(1,0,0,1,0,0);draw.fillStyle='#000';draw.fillRect(0,0,SHEET,SHEET)
  const ring=(xy,a,b)=>{
    draw.moveTo(xy[a*2]*step-x0*k,xy[a*2+1]*step-z0*k)
    for(let i=a+1;i<b;i++)draw.lineTo(xy[i*2]*step-x0*k,xy[i*2+1]*step-z0*k)
    draw.closePath()
  }
  const ink={3:'rgb(0,0,51)',0:'rgb(0,0,51)',2:'rgb(0,0,115)',1:'rgb(0,0,255)',4:'rgb(0,110,0)'}
  for(const kind of [3,0,2,4,1]){
    draw.fillStyle=ink[kind]
    for(const [type,r] of data.shapes)if(type===kind){draw.beginPath();ring(r,0,r.length/2);draw.fill()}
    yield
  }
  draw.fillStyle='rgb(255,0,0)'
  for(let i=0;i<list.length;){
    draw.beginPath()
    for(const end=Math.min(list.length,i+400);i<end;i++)ring(data.xy,data.start[list[i]],data.start[list[i]+1])
    draw.fill()
    yield
  }
  // Small ones first, so that the main roads run through every crossing.
  draw.lineCap=draw.lineJoin='round'
  const {nodes,roads}=data,ranks=[[],[],[],[]]
  for(const r of roads)if(r[0]>=1.6)ranks[r[0]>=10?3:r[0]>=6?2:r[0]>=3.4?1:0].push(r)
  for(const [rank,shade] of [[0,70],[1,125],[2,185],[3,255]]){
    draw.strokeStyle='rgb(0,'+shade+',0)'
    let n=0
    for(const [w,,,ids] of ranks[rank]){
      let near=false
      for(const id of ids){const x=(nodes[id][0]-x0)*k,z=(nodes[id][1]-z0)*k;if(x>-20&&z>-20&&x<SHEET+20&&z<SHEET+20){near=true;break}}
      if(!near)continue
      // Pavement and dusty shoulder belong to what one sees of a road from the air.
      draw.lineWidth=Math.max(rank>1?1.15:.7,(w+(rank>1?4:1))*k);draw.beginPath()
      ids.forEach((id,i)=>{const x=(nodes[id][0]-x0)*k,z=(nodes[id][1]-z0)*k;i?draw.lineTo(x,z):draw.moveTo(x,z)})
      draw.stroke()
      if((++n&255)===0)yield
    }
    yield
  }
}
const canvas=n=>{if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(n,n);const c=document.createElement('canvas');c.width=c.height=n;return c}
// `extra(draw,k,x0,z0)` may paint what is not in the map data, such as the runway.
export async function paintMap({renderer,texture,uniforms,data,small,pause,extra}){
  const [across,rows]=mapSheets(small),[ax,az,bx,bz]=data.bounds
  const side=Math.ceil(Math.max((bx-ax)/across,(bz-az)/rows)/64)*64
  const x0=(ax+bx-side*across)/2,z0=(az+bz-side*rows)/2,first=uniforms.planOf.value[0]
  const lists=Array.from({length:across*rows},()=>[]),reach=40
  let turn=performance.now()
  const rest=async()=>{if(performance.now()-turn>2.5){await pause();turn=performance.now()}}
  for(let n=0;n<data.count;n++){
    const i=data.start[n]*2,x=data.xy[i]*.1-x0,z=data.xy[i+1]*.1-z0
    for(let a=Math.floor((x-reach)/side);a<=Math.floor((x+reach)/side);a++)for(let b=Math.floor((z-reach)/side);b<=Math.floor((z+reach)/side);b++)
      if(a>=0&&b>=0&&a<across&&b<rows)lists[a+across*b].push(n)
    if((n&8191)===0)await rest()
  }
  const gl=renderer.getContext(),plain={UNPACK_FLIP_Y_WEBGL:false,UNPACK_PREMULTIPLY_ALPHA_WEBGL:false,UNPACK_ROW_LENGTH:0,UNPACK_SKIP_ROWS:0,UNPACK_SKIP_PIXELS:0}
  const levels=[];for(let n=SHEET;n>=1;n>>=1){const c=canvas(n);levels.push([n,c,c.getContext('2d',{willReadFrequently:true})])}
  for(let s=0;s<across*rows;s++){
    const at=[x0+side*(s%across),z0+side*Math.floor(s/across)],draw=levels[0][2]
    for(const _ of paint(draw,data,at,side,lists[s]))await rest()
    extra?.(draw,SHEET/side,...at)
    for(let l=1;l<levels.length;l++){const [n,,to]=levels[l];to.imageSmoothingQuality='high';to.drawImage(levels[l-1][1],0,0,n,n)}
    await pause()
    renderer.initTexture(texture)
    renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,renderer.properties.get(texture).__webglTexture)
    // Other loaders are half-way through theirs: take their settings away and put them back.
    const theirs=Object.keys(plain).map(k=>[gl[k],gl.getParameter(gl[k])])
    for(const k in plain)gl.pixelStorei(gl[k],plain[k])
    levels.forEach(([n,c],l)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,l,0,0,first+s,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,c))
    for(const [k,v] of theirs)gl.pixelStorei(k,v)
    await pause();turn=performance.now()
  }
  uniforms.planAt.value=[x0,z0,1/side,across];uniforms.planOf.value[1]=rows
  for(let k=1;k<=24;k++){await pause();uniforms.planOf.value[2]=k/24}
}
