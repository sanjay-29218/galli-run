// The same dressed actor, lighting, shaders, pose and quality switch as the game.
import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {openBrowser} from '../headless.mjs'
const [codes='W,M',angles='face,body,rear,side,cut0,cut1,cut2,cut3',height='800',level='high']=process.argv.slice(2)
const bundle=await build({entryPoints:['scripts/heroes/scene.js'],bundle:true,write:false})
const browser=await openBrowser()
try{
  for(const code of codes.split(',')){
    const page=await browser.newPage()
    let error
    page.on('console',m=>{if(m.type()==='error')console.error(error=m.text())})
    page.on('pageerror',e=>console.error(error=e))
    await page.addScriptTag({content:bundle.outputFiles[0].text})
    const woman=code==='W',name=woman?'heroHood':'hero'
    for(const id of [woman?'female':'male',name,'bag','scooter',name+'HD']){
      const path='assets/'+(id.startsWith('hero')?'heroes':'runtime')+'/'+id+'.glb'
      await page.evaluate(([id,b])=>window.load(id,b),[id,read(path).toString('base64')])
    }
    const root='checks/heroes/'+level+'/'+code
    mkdirSync(root,{recursive:true})
    for(const what of angles.split(',')){
      const result=await page.evaluate(a=>window.photo(a),{name,what,h:+height,level})
      if(error)throw Error(error)
      write(root+'/'+what+'.jpg',Buffer.from(result.jpeg,'base64'))
      console.log(level,code,what,result.tris)
    }
    await page.close()
  }
}finally{await browser.close()}
