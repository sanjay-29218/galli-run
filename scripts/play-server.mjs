// The game on this computer only, with two extra buttons for the tester: send a picture, send a
// recording. Both arrive in checks/reports/ with a note and the place, hour and settings.
// Nothing of this is in the published game: the buttons are added here, while serving.
//   node scripts/play-server.mjs [game.html] [port]
import {createServer} from 'node:http'
import {readFileSync,mkdirSync,createWriteStream,writeFileSync,appendFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
const file=resolve(process.argv[2]??'dist/Galli-Run.html'),port=+(process.argv[3]??8765),room=resolve('checks/reports')
mkdirSync(room,{recursive:true})
const hosts=[`127.0.0.1:${port}`,`localhost:${port}`],LIMIT=400e6
const headers={'cache-control':'no-store'}
createServer((q,r)=>{
  const say=(code,text='')=>{r.writeHead(code,{...headers,'content-type':'text/plain'});r.end(text)}
  // Only the page served here may send; other websites open in the browser may not.
  if(!hosts.includes(q.headers.host))return say(403)
  const path=q.url.split(/[?#]/)[0]
  if(q.method==='GET'&&(path==='/'||path==='/Galli-Run.html')){
    const page=readFileSync(file,'latin1'),at=page.lastIndexOf('</body>'),tag='<script src="/report.js"></script>'
    r.writeHead(200,{...headers,'content-type':'text/html; charset=utf-8'})
    return r.end(Buffer.from(at<0?page+tag:page.slice(0,at)+tag+page.slice(at),'latin1'))
  }
  if(q.method==='GET'&&path==='/report.js'){
    r.writeHead(200,{...headers,'content-type':'text/javascript; charset=utf-8'})
    return r.end(readFileSync(new URL('./report-client.js',import.meta.url)))
  }
  if(q.method==='POST'&&path==='/report'){
    const kind={'image/png':'picture.png','video/webm':'clip.webm','video/mp4':'clip.mp4'}[(q.headers['content-type']??'').split(';')[0]]
    if(!kind||!hosts.some(h=>q.headers.origin==='http://'+h)||!q.headers['x-report'])return say(403)
    let about
    try{about=JSON.parse(Buffer.from(q.headers['x-report'],'base64').toString('utf8'))}catch{return say(400)}
    const name=new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,19).replace(/[T:]/g,'-')+'-'+Math.random().toString(36).slice(2,5)
    const dir=join(room,name);mkdirSync(dir)
    const out=createWriteStream(join(dir,kind));let size=0
    q.on('data',c=>{size+=c.length;if(size>LIMIT){say(413);q.destroy();out.destroy()}})
    q.pipe(out)
    out.on('finish',()=>{
      writeFileSync(join(dir,'about.json'),JSON.stringify(about,null,1))
      const line=`REPORT ${join(dir,kind)} | ${Math.round(size/1024)} KB | ${String(about.note??'').replace(/\s+/g,' ').slice(0,400)}`
      appendFileSync(join(room,'inbox.log'),line+'\n');console.log(line);say(200,'ok')
    })
    return
  }
  say(404)
}).listen(port,'127.0.0.1',()=>console.log(`http://127.0.0.1:${port}/Galli-Run.html`))
