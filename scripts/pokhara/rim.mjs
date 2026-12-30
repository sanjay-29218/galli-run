// Consume the gorge team's OSM survey (scripts/pokhara/seti.mjs).
import {writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const {line,spans}=await import(pathToFileURL(resolve(process.argv[2]||'src/pokhara/seti-line.js')))
const rows=[]
for(let k=0;k<line.length;k+=4){
  const [x,z,l,r]=line.slice(k,k+4)
  // Estimated incision below the filled terrace. Taper at the two
  // transitions to the unconfined river. All five columns in decimetres.
  const end=Math.min(1,k/120,(line.length-4-k)/120)
  const depth=(340+85*Math.cos((z+23000)/8100)+32*Math.sin(k/117))*end*end*(3-2*end)
  rows.push([x,z,l,r,Math.round(depth)])
}
writeFileSync('data/pokhara/seti-rim.json',JSON.stringify({step:8,rows,spans})+'\n')
console.log(rows.length,'Seti cross-sections,',spans.length,'crossings')
