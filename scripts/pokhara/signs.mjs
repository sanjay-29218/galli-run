// Shapes the words on the large city places' signs into flat triangles, offline.
//   node scripts/pokhara/signs.mjs NotoSans-Bold.woff2 NotoSansDevanagari-Bold.woff2
// Fonts: Noto Sans and Noto Sans Devanagari Bold, SIL Open Font License 1.1 (not kept here).
import {openBrowser} from '../headless.mjs'
import {trace} from './trace.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const words=`पोखरा अन्तर्राष्ट्रिय विमानस्थल|POKHARA INTERNATIONAL AIRPORT|पोखरा विमानस्थल|POKHARA AIRPORT|आगमन|ARRIVALS|प्रस्थान|DEPARTURES
अन्तर्राष्ट्रिय पर्वतीय सङ्ग्रहालय|INTERNATIONAL MOUNTAIN MUSEUM|MANASLU 8163 M|मनास्लु|पर्यटक बसपार्क|TOURIST BUS PARK|टिकट काउन्टर|TICKETS|चिया|TEA
KATHMANDU|CHITWAN|LUMBINI|पोखरा रंगशाला|POKHARA RANGASALA|श्री भद्रकाली मन्दिर|माटेपानी गुम्बा|MATEPANI GUMBA|पृथ्वीनारायण क्याम्पस|PRITHVI NARAYAN CAMPUS
गण्डकी अस्पताल|GANDAKI HOSPITAL|आकस्मिक|EMERGENCY|फिस टेल लज|FISH TAIL LODGE|बसुन्धरा पार्क|BASUNDHARA PARK|जिपलाइन|ZIPLINE|पृथ्वी चोक|PRITHVI CHOWK|TAXI|POLICE
IN|OUT|P|PARKING|पार्किङ|क्यान्टिन|CANTEEN|औषधि पसल|PHARMACY|पुतली सङ्ग्रहालय|BUTTERFLY MUSEUM|सूचना|FLOWERS|फूल प्रसाद|WELCOME|स्वागतम्|OPD|LIBRARY|FOLLOW ME|TICKET|POKHARA|फूल नटिप्नुहोस्|FERRY|0|1|2|3|4`.split(/[|\n]/)
const EM=120,browser=await openBrowser(),out={}
let pictures
try{
  const page=await browser.newPage()
  pictures=await page.evaluate(async({words,fonts,EM})=>{
    for(const [name,data] of Object.entries(fonts))document.fonts.add(await new FontFace(name,`url(data:font/woff2;base64,${data})`).load())
    return words.map(text=>{
      const c=document.createElement('canvas'),g=c.getContext('2d'),font=`700 ${EM}px ${/[\u0900-\u097f]/.test(text)?'Deva':'Latin'},Deva,Latin`
      g.font=font;const w=Math.ceil(g.measureText(text).width);c.width=w+40;c.height=EM*2
      g.font=font;g.fillText(text,20,EM*1.4)
      const d=g.getImageData(0,0,c.width,c.height).data;let bits=''
      for(let i=3;i<d.length;i+=4)bits+=d[i]>127?1:0
      return {w:c.width,h:c.height,bits}
    })
  },{words,EM,fonts:{Latin:readFileSync(process.argv[2],'base64'),Deva:readFileSync(process.argv[3],'base64')}})
}finally{await browser.close()}
let total=0
words.forEach((word,i)=>{
  // Measured on the ink: left and bottom edge at 0.
  const [v,t]=trace(pictures[i],EM,1.7),X=v.filter((_,k)=>k%2===0),Y=v.filter((_,k)=>k%2),l=Math.min(...X),d=Math.min(...Y)
  out[word]=[Math.max(...X)-l,Math.max(...Y)-d,v.map((c,k)=>k%2?c-d:c-l),t]
  total+=t.length/3
})
const text='// Words on the large places\' signs as flat triangles, 100 units per em: [width, height, points, triangles].\n// Made by scripts/pokhara/signs.mjs from Noto Sans and Noto Sans Devanagari Bold (SIL Open Font License 1.1).\nexport const words={\n'+Object.entries(out).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n'
writeFileSync('src/pokhara/places/words.js',text)
console.log(words.length,'words',total,'triangles',text.length,'bytes')
