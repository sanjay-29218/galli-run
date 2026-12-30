// Rasters the lake front's sign texts once: node scripts/pokhara/lake-letters.mjs
// Font: Yatra One (SIL Open Font License 1.1), already used by the game's own signs. Output is rows of filled runs.
import {writeFileSync,readFileSync} from 'node:fs'
import {chromium} from 'playwright'
const words=['श्री तालबाराही मन्दिर','TAL BARAHI TEMPLE','ताल बाराही','दान पात्र','जुत्ता फुकाल्नुहोस्','श्री तालबाराही भगवती','डुङ्गा टिकट','BOAT TICKETS','फेवा डुङ्गा संघ','फेवा ताल','PHEWA LAKE','लाइफ ज्याकेट लगाउनुहोस्','WEAR A LIFE JACKET',
  'चटपटे','पानीपुरी','पपकर्न','POPCORN','मकै','चिया','मःमः','JUICE','स्वागतम्','LAKESIDE','लेकसाइड पोखरा','LIVE MUSIC','HAPPY HOUR','CAFE','BAR','किनार क्याफे','माछापुच्छ्रे क्याफे','छहारी बार','सुनौलो साँझ','ताजा माछा','KAYAK','TANDEM LANDING','अवतरण क्षेत्र','प्याराग्लाइडिङ','पौडी नखेल्नुहोस्','NO SWIMMING','५','PRICE LIST','OPEN','पोलेको मकै','RS 50','साइकल भाडामा','BICYCLE RENT','खुकुरी · पश्मिना','FIXED PRICE',
  'HIGH TIDE','RESTRO & LOUNGE','FULL POWER','CAFE LAKE YARD','पोखरा','फेवाताल','COFFEE','BUBBLE TEA','टिकट घर','TICKET COUNTER','Fewa Boat Association']
const font=readFileSync('node_modules/@fontsource/yatra-one/files/yatra-one-devanagari-400-normal.woff2').toString('base64')
const browser=await chromium.launch({args:['--disable-gpu']}),page=await browser.newPage(),made={}
const shots=await page.evaluate(async([words,font])=>{
  document.fonts.add(await new FontFace('Yatra',`url(data:font/woff2;base64,${font})`).load())
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});c.width=700;c.height=64
  return words.map(w=>{const latin=/^[\x20-\x7f]+$/.test(w);let size=latin?18:27;const face=()=>g.font=latin?`bold ${size}px 'DejaVu Sans'`:`${size}px Yatra`
    for(face();g.measureText(w).width>245;)size--,face()
    g.clearRect(0,0,700,64);g.fillText(w,6,40);const d=g.getImageData(0,0,700,64).data;return Array.from({length:64},(_,j)=>Array.from({length:700},(_,i)=>d[(j*700+i)*4+3]>(latin?118:104)?1:0).join(''))})
},[words,font])
await browser.close()
for(const w of words){
  const shot=shots[words.indexOf(w)],W=700,H=64,on=(i,j)=>shot[j][i]==='1'
  let l=1e9,r=0,t=1e9,u=0
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(on(i,j)){l=Math.min(l,i);r=Math.max(r,i+1);t=Math.min(t,j);u=Math.max(u,j+1)}
  // Equal runs in rows below one another become one taller rectangle.
  const open=new Map(),rects=[]
  for(let j=t;j<=u;j++){
    const seen=new Set()
    if(j<u)for(let i=l;i<r;i++)if(on(i,j)){let e=i;while(e<r&&on(e,j))e++;const k=i+','+e;seen.add(k);if(!open.has(k))open.set(k,j);i=e}
    for(const [k,s] of [...open])if(!seen.has(k)){open.delete(k);const [a,e]=k.split(',').map(Number);rects.push(a-l,e-l,s-t,j-t)}
  }
  if(r-l>255)throw Error('Too wide: '+w)
  made[w]=[r-l,u-t,Buffer.from(rects).toString('base64')]
}
writeFileSync('src/pokhara/places/lakeside-words.js','// Yatra One (SIL OFL 1.1) and DejaVu Sans, rastered by scripts/pokhara/lake-letters.mjs\n// text: [width, height, left/right/top/bottom of each filled run]\nexport const words={\n'+Object.entries(made).map(([k,v])=>`  ${JSON.stringify(k)}:[${v[0]},${v[1]},'${v[2]}']`).join(',\n')+'\n}\n')
console.log(Object.entries(made).map(([k,v])=>k+' '+v[0]+'x'+v[1]+' '+atob(v[2]).length/4).join('\n'))
