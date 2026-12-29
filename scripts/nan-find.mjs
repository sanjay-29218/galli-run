// Which object draws invalid (NaN) pixels?  node scripts/nan-find.mjs eye at [hour]
process.env.GALLI_GPU??='metal'
const {openBrowser,gameURL}=await import('./headless.mjs')
const [eye,at,hour='13']=process.argv.slice(2),n=s=>s.split(',').map(Number)
const b=await openBrowser()
try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  await p.addInitScript(()=>localStorage.setItem('galli-settings',JSON.stringify({quality:'high'})))
  await p.goto(gameURL+'#qa');await p.waitForFunction(()=>window.__probe,null,{timeout:60000})
  console.log(await p.evaluate(async([eye,at,hour])=>{
    const q=__probe,out=[],began=performance.now();q.look(eye,at);q.setTime(hour,'paused',true)
    await new Promise(r=>setTimeout(r,4000));q.manualFrames(true)
    for(let tries=0;tries<9999&&out.length<3&&performance.now()-began<50000;tries++){
      let f=q.inspectLight();if(!f.invalid){q.bench(4);await new Promise(r=>setTimeout(r,5));continue}
      const total=f.invalid,scene=q.scene(),bad=[]
      const count=()=>{let m=0;for(let k=0;k<3;k++)m+=q.inspectLight().invalid;return m}
      const walk=(o,path)=>{
        for(const c of o.children){
          if(!c.visible||c.isBone)continue
          c.visible=false;const k=count();c.visible=true
          if(k===0&&count()>0){const name=path+'/'+(c.name||c.type);if(c.children.length&&!c.isMesh)walk(c,name);else bad.push([name,c.isInstancedMesh?c.count:'',c.material?.name||c.material?.customProgramCacheKey?.()||'',Object.keys(c.geometry.attributes)].join(' '))}
        }
      }
      walk(scene,'')
      if(!globalThis.shot)globalThis.shot=document.querySelector('#world').toDataURL('image/png')
      out.push({total,first:f.first,bad});q.bench(60)
    }
    return JSON.stringify(out,null,1)
  },[n(eye),n(at),+hour]))
  const {writeFileSync}=await import('node:fs');writeFileSync(process.env.PIC||'/dev/null',Buffer.from((await p.evaluate(()=>{__probe.inspectLight();return globalThis.shot||'x,'})).split(',')[1],'base64'))
}finally{await b.close()}
