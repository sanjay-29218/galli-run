// Shapes the words on the signs of the Pokhara hilltops into flat triangles.
//   node scripts/pokhara/lettering.mjs NotoSans-Bold.ttf NotoSansDevanagari-Bold.ttf
// The browser does the Devanagari shaping, large; the outline is traced and simplified.
// Fonts: Noto Sans and Noto Sans Devanagari Bold, SIL Open Font License 1.1 (not kept here).
import {readFileSync,writeFileSync} from 'node:fs'
import {openBrowser} from '../headless.mjs'
import {trace} from './trace.mjs'
const texts={
  stupa:'विश्व शान्ति स्तूप',stupaEn:'WORLD PEACE PAGODA',shoes:'कृपया जुत्ता फुकाल्नुहोस्',shoesEn:'PLEASE REMOVE YOUR SHOES',
  quiet:'शान्त रहनुहोस्',quietEn:'SILENCE PLEASE',donation:'दान पात्र',notice:'सूचना',tea:'चिया पसल',teaEn:'TEA · COFFEE · NOODLES',
  monastery:'बौद्ध गुम्बा',pumdikot:'पुम्दीकोट महादेव',om:'ॐ',namah:'ॐ नमः शिवाय',sarangkot:'सराङकोट',height:'१५९२ मि.',heightEn:'1592 m',
  view:'सूर्योदय दृश्यस्थल',viewEn:'SUNRISE VIEW POINT',takeoff:'प्याराग्लाइडिङ उडान स्थल',takeoffEn:'PARAGLIDING TAKE-OFF',
  ticket:'टिकट',lodge:'हिमाल लज',lodgeEn:'HIMAL LODGE',keep:'उडान क्षेत्र · नबस्नुहोस्',trail:'फेवातालतर्फ पदमार्ग'
}
const EM=160,browser=await openBrowser(),out={}
let pictures
try{
  const page=await browser.newPage()
  pictures=await page.evaluate(async({texts,fonts,EM})=>{
    for(const [name,data] of Object.entries(fonts))document.fonts.add(await new FontFace(name,`url(data:font/ttf;base64,${data})`).load())
    return Object.fromEntries(Object.entries(texts).map(([k,text])=>{
      const c=document.createElement('canvas'),g=c.getContext('2d'),font=`700 ${EM}px ${/[\u0900-\u097f]/.test(text)?'Deva':'Latin'},Deva,Latin`
      g.font=font;const w=Math.ceil(g.measureText(text).width);c.width=w+40;c.height=EM*2
      g.font=font;g.fillText(text,20,EM*1.4)
      const d=g.getImageData(0,0,c.width,c.height).data;let bits=''
      for(let i=3;i<d.length;i+=4)bits+=d[i]>127?1:0
      return [k,{w:c.width,h:c.height,width:w,bits}]
    }))
  },{texts,EM,fonts:{Latin:readFileSync(process.argv[2],'base64'),Deva:readFileSync(process.argv[3],'base64')}})
}finally{await browser.close()}
for(const [name,p] of Object.entries(pictures)){
  const [v,t]=trace(p,EM)
  out[name]=[Math.round(p.width*100/EM),v,t]
  console.log(name,t.length/3)
}
writeFileSync('src/pokhara/places/ridge-words.js','// Words on the signs of the hilltops as flat triangles, 100 units per em: [width, points, triangles].\n// Made by scripts/pokhara/lettering.mjs from Noto Sans and Noto Sans Devanagari Bold (SIL Open Font License 1.1).\nexport const words='+JSON.stringify(out).replace(/"(\w+)":/g,'$1:')+'\n')
