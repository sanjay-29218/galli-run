import { build } from 'esbuild'
import { readFileSync,writeFileSync,statSync,mkdirSync,readdirSync } from 'node:fs'
import {zipSync} from 'fflate'
import { gzipSync } from 'node:zlib'
import {dirname} from 'node:path'
const read=path=>readFileSync(path,'utf8')
const pack=path=>gzipSync(readFileSync(path),{level:9}).toString('base64')
const font=path=>readFileSync('node_modules/'+path).toString('base64')
const art=zipSync(Object.fromEntries(readdirSync('assets/runtime').filter(n=>/\.(glb|webp)$/.test(n)).sort().map(n=>[n,[readFileSync('assets/runtime/'+n),{level:n.endsWith('glb')?9:0,mtime:new Date('2021-01-01T12:00:00Z')}]])))
const licenses=['three','fflate','rocketbox-threejs','meshoptimizer','@fontsource/barlow-condensed','@fontsource-variable/dm-sans','@fontsource/yatra-one'].map(n=>n+'\n'+read('node_modules/'+n+(n==='meshoptimizer'?'/LICENSE.md':'/LICENSE'))).join('\n\n')
const js=await build({
  entryPoints:['src/main.js'],write:false,platform:'browser',format:'iife',bundle:true,minify:true,
  target:['es2022'],legalComments:'inline',define:{
    CITY:JSON.stringify(pack('data/kathmandu.json')),
    RIDGES:JSON.stringify(pack('research/skyline.json')),
    GAME_ART:JSON.stringify(Buffer.from(art).toString('base64')),
    LICENSES:JSON.stringify(licenses+'\n\n'+read('assets/LICENSE-ROCKETBOX.md'))
  }
})
const css=read('src/style.css')
  .replace('FONT_DISPLAY', font('@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'))
  .replace('FONT_TEXT',font('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'))
  .replace('FONT_SIGN_LATIN',font('@fontsource/yatra-one/files/yatra-one-latin-400-normal.woff2'))
  .replace('FONT_SIGN_DEVA',font('@fontsource/yatra-one/files/yatra-one-devanagari-400-normal.woff2'))
const html=read('src/index.html')
  .replace('/*STYLE*/',()=>css)
  .replace('/*APP*/',()=>js.outputFiles[0].text.replace(/<\/script/ig,'<\\/script'))
// GALLI_OUT lets several people build at once without sharing one file.
const out=process.env.GALLI_OUT||'dist/Galli-Run.html'
mkdirSync(dirname(out),{recursive:true})
writeFileSync(out,html)
console.log('Standalone',statSync(out).size,'bytes,',gzipSync(html,{level:9}).length,'gzip bytes')
