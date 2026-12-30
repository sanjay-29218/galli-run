// Compact index of the isolated views. Keep each original three-view sheet too.
import sharp from 'sharp'
import {readdirSync} from 'node:fs'
const dir='checks/places/sheets'
const files=readdirSync(dir).filter(f=>f.endsWith('.jpg')).sort()
const cols=4,w=350,h=282
const composite=[]
for(const [i,file] of files.entries()){
  const left=i%cols*w,top=Math.floor(i/cols)*h,label=file.slice(0,-4)
  const input=await sharp(dir+'/'+file).extract({left:0,top:0,width:440,height:310}).resize(w-6,h-36).jpeg().toBuffer()
  composite.push({input,left,top})
  composite.push({left,top:top+h-35,input:Buffer.from(`<svg width="340" height="30"><text x="10" y="22" font-size="18" fill="white">${label}</text></svg>`)})
}
await sharp({create:{width:w*cols,height:h*Math.ceil(files.length/cols),channels:3,background:'#18222c'}})
  .composite(composite).jpeg({quality:92}).toFile('checks/places/gallery.jpg')
