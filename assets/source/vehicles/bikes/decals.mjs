// Draws the shared decal sheet: node decals.mjs <out folder>. All names and emblems are ours.
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {openBrowser} from '../../../../scripts/headless.mjs'
const here=new URL('.',import.meta.url).pathname
const {rects,size}=JSON.parse(readFileSync(here+'decals.json'))
const font=n=>readFileSync('node_modules/@fontsource/yatra-one/files/yatra-one-'+n+'-400-normal.woff2').toString('base64')
const barlow=readFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2').toString('base64')
// Each picture is drawn in units of its own box: x 0..w, y 0..h.
const gold='#d9a441',cream='#f3e6c4',navy='#10182c'
const khukuri=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M0 0C10-3 19-9 27-7c9 2 17 10 27 10-10 7-24 9-33 4C14 4 8 4 0 5Z"/><path d="M-1-1l-13 2v5l13-1Z"/></g>`
const peaks=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0 20 14 3l6 7L33-9l12 17 6-6 15 18ZM33-9l-6 9 5-2 3 4 5-3Z" fill-rule="evenodd"/>`
const text=(t,x,y,s,c,extra='')=>`<text x="${x}" y="${y}" font-family="Y,L" font-size="${s}" fill="${c}" text-anchor="middle" ${extra}>${t}</text>`
const dial=(face,ink,marks,top)=>{
  let s=`<circle cx="128" cy="128" r="128" fill="#0a0a0b"/><circle cx="128" cy="128" r="119" fill="${face}"/><circle cx="128" cy="128" r="119" fill="none" stroke="${ink}" stroke-width="2"/>`
  for(let i=0;i<=marks*2;i++){const a=(-135+270*i/(marks*2))*Math.PI/180,b=i%2?98:90,q=r=>`${128+r*Math.sin(a)} ${128-r*Math.cos(a)}`
    s+=`<path d="M${q(b)}L${q(112)}" stroke="${ink}" stroke-width="${i%2?2:4}"/>`
    if(!(i%2)){const [x,y]=q(74).split(' ');s+=`<text x="${x}" y="${+y+7}" font-family="B" font-size="20" fill="${ink}" text-anchor="middle">${top/marks*i/2}</text>`}}
  return s+`<rect x="100" y="168" width="56" height="18" rx="3" fill="#131313"/><text x="128" y="183" font-family="B" font-size="16" fill="#eee" text-anchor="middle">02481</text><text x="128" y="106" font-family="B" font-size="13" fill="${ink}" text-anchor="middle">km/h</text>
    `
}
const plate=t=>`<rect width="256" height="128" fill="#a3121c"/><rect x="5" y="5" width="246" height="118" rx="7" fill="none" stroke="#f6efe2" stroke-width="3"/>`+text(t[0],128,54,46,'#fbf6ec')+text(t[1],128,110,54,'#fbf6ec')
const ridge=left=>{
  const field='M206 166 C214 138 226 120 244 104 L262 114 288 74 304 92 330 48 352 80 366 68 396 104 C424 118 440 140 436 166 C380 178 264 178 206 166Z'
  const at=left?'translate(512 0) scale(-1 1)':''
  return `<g transform="${at}"><path d="${field}" fill="${cream}" stroke="${gold}" stroke-width="6" stroke-linejoin="round"/><path d="M330 48l22 32-10-3-9 9-10-8-9 7ZM288 74l16 18-9-1-8 7-6-7-5 3Z" fill="#74181c"/>
    <g transform="translate(212 196) scale(6.2 2.7)" fill="${gold}"><path d="M0 0C10-3 19-9 27-7c4 1 6 4 9 4-8 6-20 9-28 5-3-1-5-1-8 0Z"/><path d="M-1-1.5l-9 1v3.4l9-.6Z" fill="${cream}"/></g></g>`+
    text('गोर्खा',left?190:322,160,56,'#5d1015')
}
const five=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M20 8C10 46 24 62 60 50M60 6V52C60 70 66 84 84 94" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`
const claws=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#0c0c0e"><path d="M0 60 34 0 42 0 16 60ZM26 62 60 4 68 4 42 62ZM52 60 84 10 90 10 66 60Z"/></g>`
const art={
  // The tank seen from its right: z ahead to the right, 552 x 222 mm. A cream ridge
  // of peaks carries the name, a long khukuri lies under it. The left side mirrors
  // the field, never the words.
  'gorkha-tank':()=>ridge(false),'gorkha-left':()=>ridge(true),
  'gorkha-side':()=>`<path d="M128 40 196 84 184 164 128 204 72 164 60 84Z" fill="${cream}" stroke="${gold}" stroke-width="7" stroke-linejoin="round"/>`+peaks(88,72,1.35,'#74181c')+
    text('३',98,160,56,'#1b1512')+text('०',158,160,56,'#1b1512')+
    `<path transform="translate(110 123) scale(.42)" d="M20 8C10 46 24 62 60 50M60 6V52C60 70 66 84 84 94" fill="none" stroke="#1b1512" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`,
  // Side views: ahead is to the right on the right flank. Both flanks share a picture
  // and read forwards; every shape is drawn so that it also works the other way round.
  'sathi-tank':()=>`<path d="M22 84 C70 40 150 30 226 44 C242 58 238 84 214 98 C150 110 80 108 22 84Z" fill="#c9ced2"/><path d="M34 84 C78 50 150 40 218 52 C230 62 226 80 206 90 C150 100 84 100 34 84Z" fill="#2f55b5"/>`+text('साथी',134,90,46,'#fff'),
  'sathi-side':()=>`<path d="M30 40H226L200 62H56Z" fill="#c9ced2"/><path d="M48 45H208L196 57H60Z" fill="#2f55b5"/>`+text('१००',128,100,34,'#e8ebee'),
  'baagh-tank':()=>text('बाघ',250,84,66,'#f4f4f2','stroke="#0c0c0e" stroke-width="5" paint-order="stroke"')+claws(326,30,1),
  'baagh-side':()=>`<g fill="#0b0b0d"><path d="M40 128 150 40 180 40 90 128ZM110 128 200 52 222 52 150 128ZM176 128 246 66 262 66 208 128Z"/></g>`+text('२२०',318,92,42,'#f4f4f2','stroke="#0c0c0e" stroke-width="4" paint-order="stroke"'),
  'danfe-shroud':()=>`<path d="M0 128 L150 30 512 0 512 40 210 70 90 128Z" fill="#12151b"/><path d="M96 128 L220 78 512 46 512 62 236 94 160 128Z" fill="#e9a11c"/>`+text('डाँफे',236,62,46,'#f6f6f4','stroke="#12151b" stroke-width="5" paint-order="stroke"'),
  'danfe-side':()=>`<rect x="58" y="22" width="150" height="84" rx="12" fill="#f3f3f0"/>`+text('२',96,84,52,'#12151b')+five(110,46,.42,'#12151b')+text('०',172,84,52,'#12151b'),
  'himal-tank':()=>`<path d="M0 118 48 50 76 70 124 14 162 56 186 38 256 118 230 128H20Z" fill="#1c2024"/><path d="M124 14l38 42-16-5-14 11-17-12-14 5ZM48 50l28 20-16-1-11 7-8-6Z" fill="#f2f3f3"/>`+text('हिमाल',136,98,30,'#f2f3f3'),
  'himal-side':()=>text('२००',140,82,42,'#c8371f','stroke="#f2f3f3" stroke-width="4" paint-order="stroke"')+`<path d="M40 94H216L206 104H50Z" fill="#c8371f"/>`,
  'dial-sport':()=>`<rect width="256" height="256" rx="18" fill="#0b0b0c"/><circle cx="84" cy="128" r="70" fill="#151517" stroke="#777" stroke-width="3"/>`+Array.from({length:11},(_,i)=>{const a=(-135+27*i)*Math.PI/180;return `<path d="M${84+56*Math.sin(a)} ${128-56*Math.cos(a)}L${84+67*Math.sin(a)} ${128-67*Math.cos(a)}" stroke="${i>8?'#e23b22':'#eee'}" stroke-width="4"/>`}).join('')+`<rect x="166" y="76" width="78" height="104" rx="6" fill="#9fb08f"/><text x="205" y="166" font-family="B" font-size="17" fill="#1a2014" text-anchor="middle">km/h</text>`,
  'dial-plain':()=>`<rect width="256" height="128" rx="16" fill="#0c0d0e"/><rect x="14" y="14" width="228" height="100" rx="8" fill="#93a79a"/><text x="190" y="54" font-family="B" font-size="24" fill="#141a16" text-anchor="middle">km/h</text><path d="M150 76h12v18h-12zM168 72h12v22h-12zM186 68h12v26h-12zM204 64h12v30h-12z" fill="#141a16"/>`,
  'dial-classic':()=>dial('#efe9d8','#1c1a18',8,160),
  'plate-a':()=>plate(['बा ७२ प','३४२१']),'plate-b':()=>plate(['बा ८४ प','८०३६']),'plate-c':()=>plate(['ग ११ प','२९७४']),'plate-d':()=>plate(['लु १४ प','६१३८'])
}
const parts=Object.entries(rects).filter(([n])=>art[n]).map(([n,[x,y,w,h]])=>`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art[n](w,h)}</svg>`)
const browser=await openBrowser()
try{
  const page=await browser.newPage({viewport:{width:size[0],height:size[1]}})
  await page.setContent(`<style>@font-face{font-family:Y;src:url(data:font/woff2;base64,${font('devanagari')})}@font-face{font-family:L;src:url(data:font/woff2;base64,${font('latin')})}@font-face{font-family:B;src:url(data:font/woff2;base64,${barlow})}html,body{margin:0;background:transparent}</style><svg width="${size[0]}" height="${size[1]}" style="display:block">${parts.join('')}</svg>`)
  await page.evaluate(()=>document.fonts.ready)
  const png=await page.screenshot({omitBackground:true})
  const out=await sharp(png).webp({quality:88,alphaQuality:90}).toBuffer()
  writeFileSync(process.argv[2]+'/bikes-sheet.webp',out);console.log('bikes-sheet.webp',out.length,'bytes')
}finally{await browser.close()}
