import { readFileSync,writeFileSync,mkdirSync,existsSync } from 'node:fs'
import {createHash} from 'node:crypto'
const list=JSON.parse(readFileSync('research/tevy-models.json')).models
const props={'strangler-fig':2,'grey-alder':2,'motor-scooter':1,'sport-motorcycle':2,'city-bicycle':1,'market-stall':1,'street-food-stall-cart':1,'potted-alley-plants':1,'crate-of-apples':1,'tied-burlap-sack':1,'pottery-stall':1,'cloth-merchants-stall':1,'transformer-utility-pole':1,'hiking-backpack':1,'delivery-scooter':2,'casual-walker':1,'potted-red-geranium':2,'banana-plant':2,'step-through-shopping-bicycle':2}
mkdirSync('assets/source/props',{recursive:true})
const chosen=list.filter(e=>e.slug in props)
writeFileSync('research/props.json',JSON.stringify(chosen,null,2))
for(const item of chosen){
 if(item.license!=='CC0-1.0')throw Error('Check license first')
 const file=item.files.find(f=>f.lod===props[item.slug])??item.files.at(-1)
 console.log(item.slug,file.bytes,item.dimensions)
 for(const [p,ext] of [[item.preview,'webp'],[file.path,'glb']]){
  if(existsSync('assets/source/props/'+item.slug+'.'+ext))continue
  const r=await fetch('https://tevy.dev'+p)
  if(!r.ok){console.log('HTTP',r.status);continue}
  const buf=Buffer.from(await r.arrayBuffer())
  if(ext==='glb'&&createHash('sha256').update(buf).digest('hex')!==file.sha256)throw Error('Asset integrity mismatch')
  writeFileSync('assets/source/props/'+item.slug+'.'+ext,buf)
 }
}
