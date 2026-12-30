import {city,lake} from './city.mjs'
// Downloads the Kathmandu Ring Road area from OpenStreetMap into research/osm/.
// Small tiles, one at a time, and finished tiles are kept.
//   node scripts/fetch-osm.mjs
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
export const BOUNDS=[27.65,85.272,27.75,85.378]
const HOST=process.env.OVERPASS_URL||'https://overpass-api.de/api/interpreter',sleep=ms=>new Promise(r=>setTimeout(r,ms))
const jobs=[]
function region([s,w,n,e],prefix,N){
const box=[s,w,n,e].join()
const tiles=[
  ['roads',`way[highway](${box});out body geom qt;${lake?'':'relation(2266660);out body;'}`],
  ['ground',`(way[natural~"water|wood|scrub|tree_row"](${box});way[waterway~"river|riverbank|canal|stream"](${box});way[leisure](${box});way[landuse](${box});way[aeroway](${box});relation[natural=water](${box});relation[landuse~"forest|grass"](${box});relation[leisure=park](${box}););out body geom qt;node[natural=tree](${box});out body qt;`],
  ['places',`(nwr[historic](${box});nwr[tourism~"attraction|museum|viewpoint|artwork"](${box});nwr[amenity~"place_of_worship|bus_station|marketplace|fountain|hospital|university|college|cinema|theatre"][name](${box});node[place][name](${box});node[highway=traffic_signals](${box});node[junction][name](${box}););out tags center qt;`],
]
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const b=[s+(n-s)*i/N,w+(e-w)*j/N,s+(n-s)*(i+1)/N,w+(e-w)*(j+1)/N].map(v=>v.toFixed(5)).join()
  tiles.push([`buildings-${i}${j}`,`way[building](${b});out tags geom qt;`+(i+j?'':`relation[building](${box});out tags geom qt;`)])
}
for(const [name,q] of tiles)jobs.push([prefix+name,q])
}
if(lake){
  const [w,s,e,n]=city.bounds
  region([s,w,n,e],'',5)
  jobs.push(['campuses',`(way[amenity~"^(school|college|university|hospital|kindergarten|clinic|monastery)$"](${[s,w,n,e]});relation[amenity~"^(school|college|university|hospital|kindergarten|clinic|monastery)$"](${[s,w,n,e]}););out geom qt;`])
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const b=[s+(n-s)*i/4,w+(e-w)*j/4,s+(n-s)*(i+1)/4,w+(e-w)*(j+1)/4].map(v=>v.toFixed(5)).join()
    jobs.push(['shops-'+i+j,'nwr[~"^(shop|amenity|tourism|office|craft|healthcare|leisure)$"~"."][~"^name(:(ne|en))?$"~"."]('+b+');out tags center qt;'])
  }
}else{
region(BOUNDS,'',5)
region([27.657,85.378,27.695,85.443],'east-',2)
}
mkdirSync(city.osm,{recursive:true})
for(const [name,query] of jobs){
  const file=`${city.osm}/${name}.json.gz`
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
