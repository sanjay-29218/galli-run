// The way between the two cities, drawn: the tourist bus on the Prithvi Highway or the small plane
// along the mountains. One string of SVG and CSS, so that the page of the other city can put up the
// very same picture before any of its own code is there. Everything moves by CSS alone, and `--t`
// says how far the picture had come when the page changed.
const W=1600
function dice(seed){let n=seed|0;return ()=>{n=Math.imul(n^n>>>15,0x2c1b3c6d)+0x9e3779b9|0;return ((n^n>>>13)>>>0)/4294967296}}
// A ridge that meets itself again after W.
function ridge(seed,y,high,step,sharp=0){
  const r=dice(seed),n=Math.round(W/step),h=Array.from({length:n},()=>r())
  const at=i=>y-high*(.25+.75*h[(i%n+n)%n]*(sharp?(i&1?1:.42):1))
  let d=`M0 900L0 ${at(0).toFixed(0)}`
  for(let i=0;i<2*n;i++){
    const x=i*step,a=at(i),b=at(i+1)
    d+=sharp?`L${x+step*.38|0} ${(a+(b-a)*.3-high*.05).toFixed(0)}L${x+step*.55|0} ${(a+(b-a)*.62+high*.04).toFixed(0)}L${x+step} ${b.toFixed(0)}`:
      `C${x+step*.45|0} ${a.toFixed(0)} ${x+step*.55|0} ${b.toFixed(0)} ${x+step} ${b.toFixed(0)}`
  }
  return d+`L${2*W} 900Z`
}
// Snow faces: the sunny and the shaded side of each peak.
function peaks(seed,y,high,step){
  const r=dice(seed),n=Math.round(W/step),h=Array.from({length:n},()=>.45+.55*r()),snow=[],shade=[],rock=[]
  for(let i=0;i<2*n;i++){
    const k=h[i%n],x=i*step+step*.5,top=y-high*k,w=step*(.62+.3*k),j=(q,s)=>(q+(r2(i%n,s)-.5)*high*.07).toFixed(0)
    snow.push(`M${x} ${top|0}L${j(x+w*.24,1)} ${j(top+high*k*.36,2)}L${j(x+w*.5,3)} ${j(top+high*k*.62,4)}L${x+w|0} ${y+50}L${x-w|0} ${y+50}L${j(x-w*.55,5)} ${j(top+high*k*.6,6)}L${j(x-w*.22,7)} ${j(top+high*k*.3,8)}Z`)
    shade.push(`M${x} ${top|0}L${j(x+w*.24,1)} ${j(top+high*k*.36,2)}L${j(x+w*.5,3)} ${j(top+high*k*.62,4)}L${x+w|0} ${y+50}L${x+w*.12|0} ${y+50}L${j(x+w*.16,9)} ${j(top+high*k*.66,1)}L${j(x+w*.02,2)} ${j(top+high*k*.4,3)}Z`)
    rock.push(`M${j(x-w*.3,4)} ${j(top+high*k*.62,5)}l${step*.05|0} ${high*.1|0}l${-step*.09|0} ${high*.12|0}Z`)
  }
  return [snow.join(''),shade.join(''),rock.join('')]
  function r2(i,s){const q=Math.sin(i*127.1+s*311.7+seed)*43758.5;return q-Math.floor(q)}
}
const trees=(seed,y,gap,size)=>{
  const r=dice(seed),n=Math.floor(W/gap);let one=''
  for(let i=0;i<n;i++){
    const x=i*gap+r()*gap*.6+20,s=size*(.7+r()*.6),v=y+r()*8
    one+=r()<.35?`M${x|0} ${v|0}q${-s*.55|0} ${-s*.35|0} ${-s*.3|0} ${-s*.75|0}q${s*.02|0} ${-s*.35|0} ${s*.36|0} ${-s*.36|0}q${s*.35|0} 0 ${s*.36|0} ${s*.38|0}q${s*.2|0} ${s*.45|0} ${-s*.3|0} ${s*.73|0}Z`:
      `M${x|0} ${v|0}l${-s*.26|0} 0l${s*.17|0} ${-s*.4|0}l${-s*.1|0} 0l${s*.19|0} ${-s*.75|0}l${s*.19|0} ${s*.75|0}l${-s*.1|0} 0l${s*.17|0} ${s*.4|0}Z`
  }
  return `<path d="${one}"/><path transform="translate(${W})" d="${one}"/>`
}
const layer=(cls,secs,inner)=>`<g class="slide ${cls}" style="animation-duration:${secs}s">${inner}</g>`
const flags=['#2f62b8','#f4ead2','#c9301c','#2e7d4f','#f7b71d']
function prayer(x,y,w,sag,n){
  let s=`<path d="M${x} ${y}q${w/2} ${sag*2} ${w} 0" fill="none" stroke="#3a2b22" stroke-width="1.6"/>`
  for(let i=0;i<n;i++){const t=(i+.5)/n,px=x+w*t,py=y+4*sag*t*(1-t);s+=`<path d="M${px-9|0} ${py|0}h18l-2 21h-15Z" fill="${flags[i%5]}"/>`}
  return s
}
const wheel=(x,y)=>`<g transform="translate(${x} ${y})"><circle r="25" fill="#17110e"/><g class="wheel"><circle r="14" fill="#b9b2a4"/><path d="M-13 0H13M0-13V13M-9-9L9 9M9-9L-9 9" stroke="#5c5348" stroke-width="3"/></g></g>`
function bus(){
  let glass='';for(let i=0;i<6;i++)glass+=`<rect x="${52+i*47}" y="42" width="40" height="42" rx="5" fill="url(#pane)"/>`
  const heads=[70,164,212,258].map((x,i)=>`<path d="M${x-11} 84q0-15 11-15t11 15Z" fill="${['#c9301c','#2e7d4f','#f7b71d','#2f62b8'][i]}"/><circle cx="${x}" cy="62" r="8.500" fill="${['#8d5a3b','#c98f68','#74482f','#a9714d'][i]}"/>`).join('')
  return `<g class="bob"><path d="M40 6h250q10 0 12 8l4 12H30l4-12q2-8 6-8Z" fill="#6b4a32"/>
   ${[[48,-14,46,20,'#2f62b8'],[98,-20,34,26,'#c9301c'],[136,-10,58,16,'#d9c9a9'],[200,-18,30,24,'#2e7d4f'],[234,-12,48,18,'#8a5a24']].map(([x,y,w,h,c])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/><path d="M${x+w*.3|0} ${y}v${h}M${x+w*.7|0} ${y}v${h}" stroke="#0004" stroke-width="2"/>`).join('')}
   <path d="M22 26H345q22 0 31 22l19 47q4 9 4 19v28q0 10-10 10H20q-12 0-12-12V42q0-16 14-16Z" fill="#f6efdf"/>
   <path d="M8 98H396q3 8 3 16v28q0 10-10 10H20q-12 0-12-12Z" fill="#1c6a8e"/><path d="M8 98H396l3 9H8Z" fill="#f7b71d"/>
   <path d="M150 152q30-46 90-45h159v7q0 9 0 28q0 10-10 10Z" fill="#c9301c" opacity=".92"/>
   ${glass}${heads}<path d="M338 42h8q11 0 16 11l14 33h-38Z" fill="url(#pane)"/><path d="M338 36v112" stroke="#0003" stroke-width="2"/>
   <circle cx="388" cy="128" r="8" fill="#fff3b8"/><path d="M394 121l150 26v34Z" fill="#fff3b8" opacity=".17"/><rect x="4" y="122" width="7" height="14" rx="2" fill="#ff5a3c"/>
   <path d="M356 26q8 14 22 16" stroke="#17110e" stroke-width="4" fill="none"/>
   ${prayer(46,30,286,5,14)}</g>${wheel(84,152)}${wheel(306,152)}<ellipse cx="205" cy="180" rx="215" ry="9" fill="#0005"/>`
}
function plane(){
  let panes='';for(let i=0;i<11;i++)panes+=`<rect x="${136+i*25}" y="74" width="12" height="15" rx="5" fill="#26495f"/>`
  return `<g class="bob slow"><path d="M34 62L4 4h34l52 52Z" fill="#c9301c"/><path d="M22 20h30l12 14H29Z" fill="#f7b71d"/>
   <path d="M30 74q24-22 90-24H420q56 2 78 34q8 12-6 17q-40 17-110 17H130Q62 116 30 88q-8-7 0-14Z" fill="#fbf6ea"/>
   <path d="M34 92Q70 114 130 118H382q70 0 110-17q9-3 9-8Q440 101 380 101H120Q70 101 34 92Z" fill="#1c6a8e"/><path d="M34 88Q70 98 120 98H380q70 0 121-9" fill="none" stroke="#f7b71d" stroke-width="4"/>
   ${panes}<path d="M452 62q22 6 32 19h-34q-6-9 2-19Z" fill="#26495f"/>
   <path d="M16 78l60-8h26l-22 14H22Z" fill="#dcd3c0"/>
   <path d="M205 52h105l24-7H190Z" fill="#dcd3c0"/><path d="M226 38h92q20 2 24 12q-6 13-28 13H236q-18-2-22-12Z" fill="#fbf6ea"/><path d="M214 51h127q-6 12-27 12H236q-18-2-22-12Z" fill="#c9301c"/>
   <ellipse cx="345" cy="50" rx="6" ry="9" fill="#17110e"/><ellipse class="prop" cx="348" cy="50" rx="5" ry="50" fill="#fff" opacity=".5"/></g>`
}
const defs=`<defs>
 <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5d8c"/><stop offset=".34" stop-color="#83a9bd"/><stop offset=".56" stop-color="#f3cf9a"/><stop offset=".75" stop-color="#f6a662"/></linearGradient>
 <linearGradient id="high" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15467f"/><stop offset=".45" stop-color="#5d9ccb"/><stop offset=".8" stop-color="#d9ecf2"/></linearGradient>
 <linearGradient id="pane" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe0e6"/><stop offset=".5" stop-color="#4e7f92"/><stop offset="1" stop-color="#26495f"/></linearGradient>
 <linearGradient id="river" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3d6"/><stop offset="1" stop-color="#4f9a97"/></linearGradient>
 <radialGradient id="sun"><stop offset="0" stop-color="#fff6d2"/><stop offset=".16" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
 <filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7"/></filter></defs>`
const cloud=(x,y,k,o=1)=>`<g transform="translate(${x} ${y}) scale(${k})" opacity="${o}"><path d="M-150 30q-30-4-26-30t42-22q8-42 56-42 34 0 48 28 40-22 72 6 14 12 12 28 42-2 46 22-2 26-40 26h-180Z" fill="#fff"/><path d="M-150 30q-18-2-24-14 60 12 130 4t130 2q42 4 98-10-2 20-34 20Z" fill="#c5d6e4"/></g>`
const twice=s=>s+`<g transform="translate(${W})">${s}</g>`
function road(){
  const [snow,shade,rock]=peaks(11,430,215,200)
  let field='';for(let i=0;i<9;i++)field+=`<path d="M0 ${612+i*9}Q400 ${590+i*11} 800 ${611+i*9}T1600 ${612+i*9}T2400 ${611+i*9}T3200 ${612+i*9}" stroke="#e3d57c" stroke-width="1.500" opacity=".34" fill="none"/>`
  const poles=twice([60,900].map(x=>`<path d="M${x} 742V520" stroke="#3a2b22" stroke-width="7"/>`).join('')+prayer(60,528,840,34,34)+prayer(900,528,760,30,31)+
    `<g transform="translate(470 742)"><path d="M-17 0V-38q0-14 17-14t17 14V0Z" fill="#fbf6ea"/><path d="M-17-30v-8q0-14 17-14t17 14v8Z" fill="#f7b71d"/></g>`+
    `<g transform="translate(1290 742)"><path d="M-66 0V-66H66V0Z" fill="#b5713f"/><path d="M-80-64L-62-100H62L80-64Z" fill="#6b7f86"/><path d="M-50 0V-44H-8V0ZM10-20V-46H50V-20Z" fill="#2a1912"/><path d="M8-20H54V-14H8Z" fill="#f4ead2"/><circle cx="26" cy="-28" r="5" fill="#c9301c"/></g>`)
  return `<rect width="${W}" height="900" fill="url(#dawn)"/><circle cx="1180" cy="330" r="420" fill="url(#sun)"/>
   ${layer('',150,`<g opacity=".95"><path d="${snow}" fill="#fff3e2"/><path d="${shade}" fill="#a9b3cf"/><path d="${rock}" fill="#8f94b0" opacity=".6"/></g>`)}
   ${layer('',90,`<path d="${ridge(3,470,92,160)}" fill="#7f9cab"/>`)}
   <rect y="380" width="${W}" height="150" fill="#f9d7a4" opacity=".28" filter="url(#soft)"/>
   ${layer('',52,`<path d="${ridge(7,540,120,200)}" fill="#5b8a78"/>`)}
   ${layer('',32,`<path d="${ridge(19,620,96,266.667)}" fill="#3f7550"/>${field}<g fill="#2c5a3c">${trees(5,640,74,56)}</g>`)}
   <rect y="650" width="${W}" height="60" fill="url(#river)"/>${layer('',15,`<path d="M0 668Q200 660 400 668T800 668T1200 668T1600 668T2000 668T2400 668T2800 668T3200 668M0 688Q200 696 400 688T800 688T1200 688T1600 688T2000 688T2400 688T2800 688T3200 688" stroke="#fff" stroke-width="3" opacity=".45" fill="none"/>`)}
   ${layer('',9,`<path d="M0 900V712Q100 700 200 710T400 709T600 712T800 708T1000 712T1200 708T1400 712T1600 712Q1700 700 1800 710T2000 709T2200 712T2400 708T2600 712T2800 708T3000 712T3200 712V900Z" fill="#6f7d3a"/><g fill="#3e5a2c">${trees(23,726,210,120)}</g>`)}
   <rect y="738" width="${W}" height="162" fill="#4a4542"/><rect y="738" width="${W}" height="7" fill="#d9c9a9"/><rect y="868" width="${W}" height="32" fill="#8a6a43"/>
   ${layer('',3.4,`<path d="M0 806H3200" stroke="#f4ead2" stroke-width="7" stroke-dasharray="80 80" opacity=".85"/>`)}
   ${layer('',5.2,poles)}
   <g transform="translate(520 640) scale(1.18)">${bus()}</g>
   ${layer('',2.7,`<g fill="#2a3a1c" filter="url(#soft)">${trees(31,960,400,200)}</g>`)}`
}
function sky(){
  const [snow,shade,rock]=peaks(29,640,330,228.571),far=peaks(5,560,190,160)
  return `<rect width="${W}" height="900" fill="url(#high)"/><circle cx="330" cy="190" r="380" fill="url(#sun)"/>
   ${layer('',170,`<g opacity=".6"><path d="${far[0]}" fill="#eef4fa"/><path d="${far[1]}" fill="#9fb6d2"/></g>`)}
   ${layer('',88,`<path d="${snow}" fill="#fffaf0"/><path d="${shade}" fill="#8ea6cb"/><path d="${rock}" fill="#6d7f9f" opacity=".55"/>`)}
   ${layer('',60,`<path d="${ridge(13,705,86,177.778)}" fill="#6d93a0"/>`)}
   ${layer('',40,`<path d="${ridge(17,780,84,228.571)}" fill="#3f7a68"/>`)}
   ${layer('',26,twice(cloud(180,720,1.5,.94)+cloud(640,770,2,.96)+cloud(1130,730,1.7,.94)+cloud(1500,790,1.8,.95)))}
   ${layer('',30,twice(cloud(300,190,.7,.8)+cloud(1050,120,.9,.75)))}
   <g transform="translate(520 330) scale(1.12)">${plane()}</g>
   ${layer('',11,`<g filter="url(#soft)">${twice(cloud(260,880,2.6,.95)+cloud(1080,900,3,.96))}</g>`)}`
}
const css=`#trip{--caption:clamp(64px,9vh,96px);position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;z-index:99;overflow:hidden;background:#17110e;color:#f4ead2;transition:opacity .9s;user-select:none}
#trip.gone{opacity:0;pointer-events:none}#trip svg{position:absolute;inset:0;width:100%;height:calc(100% - var(--caption));stroke:none;fill:none}#trip.back svg{scale:-1 1}
#trip .slide{animation:trip-slide linear infinite;animation-delay:var(--t);will-change:transform}
#trip .bob{animation:trip-bob .62s ease-in-out infinite alternate;animation-delay:var(--t)}#trip .slow{animation-duration:2.6s;animation-name:trip-sway}
#trip .wheel{animation:trip-turn .5s linear infinite}#trip .prop{animation:trip-prop .09s linear infinite alternate}
#trip header{position:absolute;left:max(24px,4vw);top:max(20px,5vh);text-shadow:0 2px 5px #000a}
#trip h2{margin:0;padding:0;border:0;font:400 clamp(44px,9vw,120px)/1.15 Yatra,'Kohinoor Devanagari','Noto Sans Devanagari',serif;color:#f7b71d;text-shadow:2px 2px #c9301c,4px 4px #c9301c,6px 6px #7d1a10,0 10px 30px #0009}
#trip h2 b{display:block;font-size:.36em;font-weight:400;letter-spacing:.16em;color:#f4ead2;text-shadow:2px 2px #c9301c,3px 3px #17110e}
#trip footer{position:absolute;left:0;right:0;bottom:0;padding:60px max(24px,4vw) max(22px,3.4vh);background:linear-gradient(0deg,#120c08f0 var(--caption),#120c0800);display:grid;gap:10px}
#trip footer p{margin:0;text-shadow:0 1px 3px #000;font:700 clamp(15px,1.5vw,20px)/1.4 DM,system-ui,sans-serif;display:grid}
#trip footer p span{grid-area:1/1;opacity:0;animation:trip-line 12s linear infinite}
#trip i{display:block;height:5px;border-radius:3px;background:#f4ead240;overflow:hidden}
#trip i::after{content:'';display:block;height:100%;background:#f7b71d;transform-origin:0 50%;animation:trip-way 22s cubic-bezier(.1,.7,.3,1) both;animation-delay:var(--t)}
#trip.gone i::after{animation:none}
@keyframes trip-slide{to{transform:translateX(-1600px)}}@keyframes trip-bob{to{transform:translateY(-3px)}}@keyframes trip-sway{to{transform:translateY(-15px) rotate(-1deg)}}
@keyframes trip-turn{to{transform:rotate(1turn)}}@keyframes trip-prop{from{opacity:.62}to{opacity:.24}}@keyframes trip-way{from{transform:scaleX(0)}to{transform:scaleX(.97)}}
@keyframes trip-line{0%{opacity:0}1%,32%{opacity:1}33.4%,to{opacity:0}}
@media(max-width:670px){#trip{--caption:92px}}
@media(prefers-reduced-motion:reduce){#trip .slide,#trip .bob,#trip .wheel,#trip .prop{animation-play-state:paused}}`
const lines={
  bus:{pokhara:['The bus rolls out over Thankot. The conductor hangs in the door and whistles.','Mugling: ten minutes, dal bhat, everybody out.','There! Behind the ridge. That white is not a cloud.'],
    kathmandu:['Back along the Seti. Somebody shares oranges with the whole bus.','Mugling again: tea, and the driver washes the windscreen.','Up the last bends to Thankot. The valley lights are coming on.']},
  plane:{pokhara:['Twenty-five minutes. Sit on the right-hand side.','Manaslu, Himalchuli, then the Annapurnas, all at the height of the window.','The lake turns up under the wing.'],
    kathmandu:['Twenty-five minutes. This time sit on the left.','The rivers down there are silver threads.','Brick kilns, golden roofs, one very long runway.']}
}
// The whole picture as text. `past` seconds have gone by already.
export function tripArt(mode,to,past=0,free){
  const lake=to==='pokhara',said=[...lines[mode][to]]
  if(free)said[0]='“No money? Pay me on the way back.” '+(mode==='bus'?'The conductor waves you in.':'The clerk stamps the ticket.')
  return `<div id="trip" popover="manual" role="status" aria-label="${mode==='bus'?'By bus':'By plane'} to ${lake?'Pokhara':'Kathmandu'}" class="${lake?'':'back'}" style="--t:${-past.toFixed(2)}s"><style>${css}</style>
  <svg viewBox="0 0 ${W} 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${defs}${mode==='bus'?road():sky()}</svg>
  <header><h2><span lang="ne">${lake?'पोखरा':'काठमाडौँ'}</span><b>${lake?'POKHARA':'KATHMANDU'}</b></h2></header>
  <footer><p>${said.map((l,i)=>`<span style="animation-delay:calc(var(--t) + ${i*4}s)">${l}</span>`).join('')}</p><i></i></footer></div>`
}
