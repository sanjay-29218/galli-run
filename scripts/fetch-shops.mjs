// Downloads the Kathmandu named businesses from OpenStreetMap into research/osm/.
// Small tiles, one at a time, and finished tiles are kept.
//   node scripts/fetch-shops.mjs
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
export const BOUNDS=[27.65,85.272,27.75,85.378]
const HOST='https://overpass-api.de/api/interpreter',sleep=ms=>new Promise(r=>setTimeout(r,ms))
const jobs=[]
function region([s,w,n,e],prefix,N){
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const b=[s+(n-s)*i/N,w+(e-w)*j/N,s+(n-s)*(i+1)/N,w+(e-w)*(j+1)/N].map(v=>v.toFixed(5)).join()
  jobs.push([prefix+'shops-'+i+j,`nwr[~"^(shop|amenity|tourism|office|craft|healthcare|leisure)$"~"."][~"^name(:(ne|en))?$"~"."](${b});out tags center qt;`])
}
}
region(BOUNDS,'',4)
region([27.657,85.378,27.695,85.443],'east-',2)
mkdirSync('research/osm',{recursive:true})
for(const [name,query] of jobs){
  const file=`research/osm/${name}.json.gz`
  if(existsSync(file))continue
  for(let tries=0;;tries++){
    try{
      const r=await fetch(HOST,{method:'POST',headers:{'User-Agent':'map-build-script/1.0','Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent('[out:json][timeout:170];'+query),signal:AbortSignal.timeout(200000)})
      const text=await r.text()
      if(!r.ok||text.includes('"remark"'))throw Error(r.status+' '+text.slice(0,160).replace(/\s+/g,' '))
      const n=JSON.parse(text).elements.length
      writeFileSync(file,gzipSync(text));console.log(name,n,'elements',(text.length/1e6).toFixed(1),'MB');break
    }catch(err){
      if(tries>7)throw err
      console.log(name,'retry',String(err).slice(0,160));await sleep(9000*(tries+1))
    }
  }
  await sleep(1200)
}
console.log('done')
