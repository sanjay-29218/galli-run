// The life of the lake as a pack of its own. What the page already holds is taken from it
// (src/pokhara/life/load.js) and not packed twice; a name it does not lend stops the build.
import {readFileSync} from 'node:fs'
const lent=readFileSync('src/pokhara/life/load.js','utf8')
const names=file=>{
  const list=new Set()
  const from=file==='three'?/import \{([^}]*)\} from 'three'/:new RegExp("import \\{([^}]*)\\} from '[./]*(?:pokhara/)?"+file.replace(/^pokhara\//,'')+"\\.js'")
  for(const n of lent.match(from)?.[1].split(',')??[])list.add(n.trim())
  if(file==='three')for(const [,n] of readFileSync('src/three-kit.js','utf8').matchAll(/(\w+):T\./g))list.add(n)
  if(!list.size)throw Error('Nothing lent from '+file)
  return [...list]
}
const files=['terrain','batch','quality-shaders','runner-seats','life-pose','pokhara/activity-models','pokhara/trip-world','pokhara/places/lakeside-kit']
export async function pack(build){
  const give=file=>({contents:`export const {${names(file)}}=globalThis.galliLife[${JSON.stringify(file)}]`,loader:'js'})
  const made=await build({entryPoints:['src/pokhara/life/index.js'],write:false,bundle:true,format:'esm',minify:true,target:['es2022'],logOverride:{'import-is-undefined':'error'},plugins:[{name:'lent',setup(b){
    b.onLoad({filter:/node_modules\/three\/build\/three\.module\.js$/},()=>give('three'))
    for(const file of files)b.onLoad({filter:new RegExp('/src/'+file+'\\.js$')},()=>give(file))
  }}]})
  const {contents}=made.outputFiles[0]
  if(contents.length>4e5)throw Error('The pack lake-life holds something the page has already: '+contents.length+' bytes')
  console.log('Life of the lake',contents.length,'bytes, after Play')
  return contents
}
