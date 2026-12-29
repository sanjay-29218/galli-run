// The three packs of field recordings: a table of [offset, length], then independent MP3s, so a
// phone decodes only what it hears.
import {readFileSync,readdirSync} from 'node:fs'
import {packNames,packOf} from '../src/field-packs.js'
export function fieldPacks(dir='assets/runtime/field/'){
  const names=readdirSync(dir).filter(n=>/^[a-z0-9]+$/i.test(n)).sort()
  return packNames.map(pack=>{
    const chunks=[],index={}
    let offset=0
    for(const name of names.filter(n=>packOf(n)===pack)){
      const data=readFileSync(dir+name)
      index[name]=[offset,data.length]
      chunks.push(data)
      offset+=data.length
    }
    const head=Buffer.from(JSON.stringify(index)),size=Buffer.alloc(4)
    size.writeUInt32LE(head.length)
    return [pack,Buffer.concat([size,head,...chunks])]
  })
}
