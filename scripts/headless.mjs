import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export const gameURL=pathToFileURL(resolve(process.env.GALLI_OUT||'dist/Galli-Run.html')).href
// A stuck page must not hold a machine slot for long.
setTimeout(()=>{console.error('Gave up after '+(process.env.GALLI_LIMIT||150)+' s');process.exit(3)},1000*(process.env.GALLI_LIMIT||150)).unref()
export async function openBrowser(headless=true){
 const local=homedir()+'/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'
 const executablePath=process.env.CHROME_PATH||(!existsSync(chromium.executablePath())&&existsSync(local)?local:undefined)
 return chromium.launch({executablePath,headless,args:[...(process.env.GALLI_GPU==='metal'?['--use-angle=metal']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'--disable-background-timer-throttling']})
}
export async function capturePage(browser,w=1440,h=900,opening=false){
 const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1})
 p.on('console',msg=>{if(['warning','error'].includes(msg.type()))console.log(msg.text().slice(0,1200))})
 p.on('pageerror',e=>console.error(e))
 await p.goto(gameURL+'#qa')
 await p.waitForFunction(()=>window.__probe)
 await p.evaluate(()=>document.fonts.ready)
 if(!opening)await p.evaluate(()=>document.getElementById('loading').remove())
 return p
}
mkdirSync('checks',{recursive:true})
