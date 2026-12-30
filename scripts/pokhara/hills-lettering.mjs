// Shapes the words on the boards of the hills into flat triangles, src/pokhara/hills/words.js:
//   GALLI_CITY=pokhara node scripts/pokhara/hills-lettering.mjs        (one short browser, no page of the game)
// The browser shapes the Devanagari, large; the outline is traced and simplified as in lettering.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
import {ShapeUtils,Vector2} from 'three'
import {openBrowser} from '../headless.mjs'
import {peaks,views,trail} from '../../data/pokhara/hills.js'
const texts={
  school:'श्री आधारभूत विद्यालय',bungee:'सेती पुल बन्जी',bungeeEn:'BUNGEE · 56 METRES',raft:'सेती र्‍याफ्टिङ',start:'सुरु · START',finish:'समाप्त · FINISH',
  // The alphabet, from which the boards at Hallan Chowk are spelled.
  ...Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ&-·'].map(k=>['_'+k,k])),
  ...Object.fromEntries(trail.checks.map((_,i)=>['n'+i,String(i)])),
  ...Object.fromEntries(peaks.map((p,i)=>['peak'+i,p[1]+' '+p[0]+' '+p[2]+' m'])),
  ...Object.fromEntries(views.map(v=>[v.key,v.ne+' · '+v.name]))
}
const EM=120,file=(name,set,weight)=>readFileSync(`node_modules/@fontsource/${name}/files/${name}-${set}-${weight}-normal.woff2`,'base64'),out={}
const browser=await openBrowser()
let pictures
try{
  const page=await browser.newPage()
  pictures=await page.evaluate(async({texts,fonts,EM})=>{
    for(const [name,data] of Object.entries(fonts))document.fonts.add(await new FontFace(name,`url(data:font/woff2;base64,${data})`).load())
    const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),font=`${EM}px Latin,Deva`
    return Object.fromEntries(Object.entries(texts).map(([k,text])=>{
      g.font=font;const w=Math.ceil(g.measureText(text).width);c.width=w+40;c.height=EM*2
      g.font=font;g.fillText(text,20,EM*1.4)
      const d=g.getImageData(0,0,c.width,c.height).data;let bits=''
      for(let i=3;i<d.length;i+=4)bits+=d[i]>127?1:0
      return [k,{w:c.width,h:c.height,width:w,bits}]
    }))
  },{texts,EM,fonts:{Latin:file('barlow-condensed','latin',600),Deva:file('yatra-one','devanagari',400)}})
}finally{await browser.close()}
// Borders of the black area as closed rings of pixel corners, black on the right-hand side.
function rings({w,h,bits}){
  const on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&bits[y*w+x]==='1',next=new Map()
  const add=(a,b)=>{const k=a.join();if(!next.has(k))next.set(k,[]);next.get(k).push(b)}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y)){
    if(!on(x,y-1))add([x,y],[x+1,y]);if(!on(x+1,y))add([x+1,y],[x+1,y+1])
    if(!on(x,y+1))add([x+1,y+1],[x,y+1]);if(!on(x-1,y))add([x,y+1],[x,y])
  }
  const list=[]
  while(next.size){
    const [k]=next.keys(),ring=[];let p=k.split(',').map(Number),last=null
    for(;;){
      const o=next.get(p.join());if(!o)break
      // Where two corners touch, turn so that the ring stays simple.
      let i=0;if(o.length>1&&last)i=o.findIndex(q=>(p[0]-last[0])*(q[1]-p[1])-(p[1]-last[1])*(q[0]-p[0])>0)
      const q=o.splice(Math.max(0,i),1)[0];if(!o.length)next.delete(p.join())
      ring.push(p);last=p;p=q
    }
    list.push(ring)
  }
  return list
}
function simple(ring,eps){
  const far=(a,b)=>{let m=0,n=-1;for(let i=a+1;i<b;i++){const [x,y]=ring[i],[u,v]=ring[a],[s,t]=ring[b%ring.length],l=Math.hypot(s-u,t-v),d=l?Math.abs((s-u)*(y-v)-(t-v)*(x-u))/l:Math.hypot(x-u,y-v);if(d>m){m=d;n=i}}return [m,n]}
  const keep=(a,b)=>{const [m,n]=far(a,b);return m>eps?[...keep(a,n),...keep(n,b)]:[a]}
  let half=0,m=0;ring.forEach((p,i)=>{const d=Math.hypot(p[0]-ring[0][0],p[1]-ring[0][1]);if(d>m){m=d;half=i}})
  return [...keep(0,half),...keep(half,ring.length)].map(i=>ring[i])
}
const area=r=>r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2
const within=(r,[x,y])=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++)if(r[i][1]>y!==r[j][1]>y&&x<(r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c;return c}
for(const [name,p] of Object.entries(pictures)){
  const all=rings(p).filter(r=>Math.abs(area(r))>40).map(r=>simple(r,1.9)).filter(r=>r.length>2),v=[],t=[]
  const solid=all.filter(r=>area(r)>0),holes=all.filter(r=>area(r)<0)
  for(const r of solid){
    const V=q=>q.map(p=>new Vector2(...p)),mine=holes.filter(h=>within(r,h[0].map((c,i)=>(c+h[1][i])/2)))
    const contour=V(r),inner=mine.map(V),n=v.length/2,faces=ShapeUtils.triangulateShape(contour,inner)
    for(const q of [contour,...inner].flat())v.push(Math.round((q.x-20)*1000/EM)/10,Math.round((EM*1.4-q.y)*1000/EM)/10)
    for(const f of faces)t.push(...f.map(i=>i+n))
  }
  out[name]=[Math.round(p.width*100/EM),v.map(x=>Math.round(x)),t]
  console.log(name,t.length/3)
}
writeFileSync('src/pokhara/hills/words.js','// Words on the boards of the hills as flat triangles: [width, points, triangles], 100 units per em.\n// Made by scripts/pokhara/hills-lettering.mjs from Yatra One and Barlow Condensed (SIL Open Font License 1.1).\nexport const words='+JSON.stringify(out).replace(/"(\w+)":/g,'$1:')+'\n')
