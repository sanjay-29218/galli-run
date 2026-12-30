import {city as region} from './city.mjs'
// Finds the streets a car does not fit through (mapped walls that stand too close), so
// that directions for cars go another way. Writes src/straits.js; run it again after
// moving lanes or buildings.   ~/.local/bin/heavy node scripts/straits.mjs
import {writeFileSync} from 'node:fs'
import {deflateRawSync} from 'node:zlib'
import {valley} from './load.mjs'
import {cityIndex} from '../src/spatial.js'
import {places} from '../src/places/index.js'
const data=valley(),index=cityIndex(data,places),W=1.68,L=3.9,n=index.laneCount
const bits=new Uint8Array(Math.ceil(n/8));let count=0,metres=0,small=0
// Can the outline of a taxi stand here, anywhere across the lane?
function fits(x,z,ux,uz,room){
  for(let k=0;k<=room;k+=.3)for(const o of k?[k,-k]:[0]){
    const cx=x-uz*o,cz=z+ux*o
    let ok=true
    for(let a=-L/2+W/2;a<=L/2-W/2+.01&&ok;a+=.74)if(index.inside(cx+ux*a,cz+uz*a,W/2))ok=false
    if(ok)return true
  }
  return false
}
for(let i=0;i<n;i++){
  const l=index.lane(i),d=Math.sqrt(l.d2)
  if(l.k===0||l.w<2.8){small++;continue}
  if(!d)continue
  for(let t=Math.min(.5,d/2);t<d;t+=1.2)if(!fits(l.a[0]+l.dx*t/d,l.a[1]+l.dz*t/d,l.dx/d,l.dz/d,Math.max(l.w/2,1.2))){bits[i>>3]|=1<<(i&7);count++;metres+=d;break}
}
const text=deflateRawSync(bits,{level:9}).toString('base64')
writeFileSync(region.tables+'/straits.js',`// Written by scripts/straits.mjs: lanes too tight for a car, one bit each.\nexport const straits='${text}'\n`)
console.log(`${count} of ${n-small} streets too tight for a car (${(metres/1000).toFixed(1)} km), ${text.length} characters`)
