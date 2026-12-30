// Render at 850px or more before making the thumbnails and review sheets.
import sharp from 'sharp'
import {resolve} from 'node:path'
const root='checks/heroes',reference=process.argv[2]||'checks/characters2'
async function sheet(name,paths,columns,w,h){
  const inputs=[]
  for(const [i,path] of paths.entries()){
    const input=await sharp(path).resize(w,h,{fit:'cover',position:'north'}).toBuffer()
    inputs.push({input,left:i%columns*w,top:Math.floor(i/columns)*h})
  }
  return sharp({create:{width:w*columns,height:h*Math.ceil(inputs.length/columns),channels:3,background:'#c7b598'}})
    .composite(inputs)
}
const cuts=['cut0','cut1','cut2','cut3'],cards=[]
for(const who of ['M','W']){
  const photo=key=>resolve(root,'high',who,key+'.jpg')
  const old=key=>resolve(reference,who==='M'?'liveM':'W1',key+'.jpg')
  await sharp(photo('card')).resize(240,320).webp({quality:79}).toFile('assets/lobby/face-'+(who==='M'?'hero':'heroHood')+'.webp')
  cards.push(...cuts.map(photo))
  const out=async (title,paths,n,w=384,h=w*1.25)=>(await sheet(title,paths,n,w,h)).jpeg({quality:91}).toFile(root+'/'+who+'-'+title+'.jpg')
  await out('face',[old('face'),photo('face'),photo('turn')],3,504)
  await out('body',['body','side','rear'].map(photo),3,420)
  await out('hair',cuts.map(photo),4,360)
  if(who==='W')await out('expression',['blink','smile','talk','anger'].map(photo),4,360)
  await out('action',['walk','ride','swim','wave','fight','palm','kit','wear1','wear2','wear3','wear4','far'].map(photo),4,264)
  await out('detail',['low','medium','high','ultra'].flatMap(q=>[resolve(root,q,who,'face.jpg'),resolve(root,q,who,'body.jpg')]),4,240)
}
await (await sheet('cuts',cards,4,96,96)).webp({quality:78}).toFile('assets/lobby/cuts.webp')
