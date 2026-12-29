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
 const gpu=process.env.GALLI_GPU
 const args=gpu==='linux'?['--use-angle=vulkan','--ignore-gpu-blocklist','--enable-gpu']:
   gpu==='metal'?['--use-angle=metal']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
 return chromium.launch({executablePath,headless,args:[...args,'--disable-background-timer-throttling']})
}
export async function capturePage(browser,w=1440,h=900,opening=false){
 const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1})
 // A machine without a graphics chip draws the first pictures very slowly.
 if(process.env.GALLI_GPU==='software')p.setDefaultTimeout(Math.max(240,.8*(process.env.GALLI_LIMIT||0))*1000)
 p.on('console',msg=>{if(['warning','error'].includes(msg.type()))console.log(msg.text().slice(0,1200))})
 p.on('pageerror',e=>console.error(e))
 // Pictures and checks compare one level; the automatic one follows the load of this machine.
 await p.addInitScript(q=>{try{localStorage.getItem('galli-settings')??localStorage.setItem('galli-settings',JSON.stringify({quality:q}))}catch{}},process.env.GALLI_QUALITY||'high')
 await p.goto(gameURL+'#qa')
 await p.waitForFunction(()=>window.__probe)
 await p.evaluate(()=>document.fonts.ready)
 if(!opening)await p.evaluate(()=>document.getElementById('loading').remove())
 return p
}
// For rules, not pictures, on a machine without a graphics chip: the game runs in full, but
// nothing is drawn until `renderScene` is set. Add it before the page opens.
export function undrawn(){
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const draw=WebGL2RenderingContext.prototype[name]
    WebGL2RenderingContext.prototype[name]=function(...a){if(window.renderScene)return draw.apply(this,a)}
  }
}
// No headless browser hands over the mouse, so the page gets a stand-in that keeps the same
// rules: ask with a recent click, wait a second after Escape, movement goes to the element.
export function standIn(){
  let held=null,left=-1e9
  const tell=type=>document.dispatchEvent(new Event(type))
  Object.defineProperty(document,'pointerLockElement',{get:()=>held})
  document.exitPointerLock=()=>{if(held){held=null;setTimeout(()=>tell('pointerlockchange'))}}
  window.pressEscape=()=>{left=performance.now();document.exitPointerLock()}
  Element.prototype.requestPointerLock=function(){
    return new Promise((ok,no)=>setTimeout(()=>{
      if(performance.now()-left<1250||!navigator.userActivation.isActive){tell('pointerlockerror');no(new DOMException('wait','NotAllowedError'));return}
      held=this;tell('pointerlockchange');ok()
    }))
  }
}
mkdirSync('checks',{recursive:true})
