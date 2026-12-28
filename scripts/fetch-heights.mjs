// Average building height per 3 arc-second cell for the whole map area, cut from the
// EC JRC GHS-BUILT-H R2023A (2018) cloud GeoTIFF. CC BY 4.0. Writes research/heights-valley.json.
import {writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
const URL='https://jrc-ghsl.s3.amazonaws.com/ghs-built-h-anbh/r2023a/4326/3asec/2018/GHS_BUILT_H_ANBH_E2018_GLOBE_R2023A_4326_3ss_V1_0.tif'
const want={south:27.64,west:85.262,north:27.76,east:85.45}
const get=async(a,n)=>Buffer.from(await (await fetch(URL,{headers:{Range:`bytes=${a}-${a+n-1}`,'User-Agent':'map-build-script/1.0'}})).arrayBuffer())
const head=await get(0,4096),tags={}
const at=Number(head.readBigUInt64LE(8)),count=Number(head.readBigUInt64LE(at))
for(let i=0;i<count;i++){
  const p=at+8+i*20,type=head.readUInt16LE(p+2),n=Number(head.readBigUInt64LE(p+4))
  tags[head.readUInt16LE(p)]={type,n,p:p+12,value:type===3?head.readUInt16LE(p+12):type===4?head.readUInt32LE(p+12):Number(head.readBigUInt64LE(p+12))}
}
const [scale,tie]=await Promise.all([33550,33922].map(t=>get(tags[t].value,48)))
const step=scale.readDoubleLE(0),west=tie.readDoubleLE(24),north=tie.readDoubleLE(32)
const W=tags[256].value,T=tags[322].value,across=Math.ceil(W/T)
const c0=Math.floor((want.west-west)/step),c1=Math.ceil((want.east-west)/step),r0=Math.floor((north-want.north)/step),r1=Math.ceil((north-want.south)/step)
const rows=Array.from({length:r1-r0},()=>new Array(c1-c0).fill(0))
for(let tj=Math.floor(r0/T);tj<=Math.floor((r1-1)/T);tj++)for(let ti=Math.floor(c0/T);ti<=Math.floor((c1-1)/T);ti++){
  const k=tj*across+ti
  const [o,s]=await Promise.all([get(tags[324].value+k*8,8),get(tags[325].value+k*4,4)])
  const offset=Number(o.readBigUInt64LE(0)),size=s.readUInt32LE(0)
  if(!size)continue
  const px=inflateSync(await get(offset,size))
  for(let y=0;y<T;y++)for(let x=0;x<T;x++){
    const r=tj*T+y-r0,c=ti*T+x-c0
    if(rows[r]&&c>=0&&c<c1-c0){const v=px.readFloatLE((y*T+x)*4);rows[r][c]=v>0&&v<200?Math.round(v*10)/10:0}
  }
}
const flat=rows.flat().filter(Boolean)
console.log({compression:tags[259].value,predictor:tags[317]?.value,rows:rows.length,cols:rows[0].length,filled:flat.length,mean:flat.reduce((a,b)=>a+b,0)/flat.length,max:Math.max(...flat)})
writeFileSync('research/heights-valley.json',JSON.stringify({source:URL,description:'GHS-BUILT-H R2023A ANBH 2018. European Commission JRC. CC BY 4.0.',bounds:[west+c0*step,north-r1*step,west+c1*step,north-r0*step],rows}))
