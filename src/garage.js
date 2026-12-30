// The garage on Mina's board: everything for sale, drawn in code on a lit shop wall. Part of the
// map book, so none of it is loaded before Play. Pictures are 120 x 90 and match the real things
// in the street (jobs-gear.js, the vehicle packs).
const ink='#17110e'
const wheel=(x,y,r,rim='#b9bdc0')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}"/><circle cx="${x}" cy="${y}" r="${r*.62}" fill="${rim}"/><circle cx="${x}" cy="${y}" r="${r*.44}" fill="#5a5450"/><circle cx="${x}" cy="${y}" r="${r*.15}" fill="${rim}"/>`
const shadow=(x,w)=>`<ellipse cx="${x}" cy="83" rx="${w}" ry="3.5" fill="#0006"/>`
export const jacket=(base,shade,light,trim)=>`
<path d="M60 14V10a3.5 3.5 0 1 1 3.5 3.5" fill="none" stroke="#d8cab0" stroke-width="1.8" stroke-linecap="round"/>
<path d="M60 14L38 25H82Z" fill="none" stroke="#c49a4a" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M48 18C40 21 32 23 28 28C23 35 19 54 16 70L29 74L36 50V82H84V50L91 74L104 70C101 54 97 35 92 28C88 23 80 21 72 18L60 24Z" fill="${base}"/>
<path d="M60 24L72 18C80 21 88 23 92 28C97 35 101 54 104 70L91 74L84 50V82H60Z" fill="${shade}"/>
<path d="M16.8 66L30 70L29 74L16 70ZM103.2 66L90 70L91 74L104 70ZM36 78H84V82H36Z" fill="${ink}" opacity=".45"/>
<path d="M48 18C50 13 70 13 72 18L66 27L60 24L54 27Z" fill="${light}"/><path d="M52 17.5C55 15.5 65 15.5 68 17.5L60 23Z" fill="${ink}" opacity=".6"/>
<path d="M36 40H84V45H36Z" fill="${trim}"/><path d="M60 24V82" stroke="${ink}" stroke-width="1.6"/><path d="M60 27V31" stroke="#f4ead2" stroke-width="2.4" stroke-linecap="round"/>
<path d="M42 62L52 59M78 62L68 59" stroke="${ink}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
<path d="M30 30C26 38 23.5 48 21.5 58" fill="none" stroke="${light}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`
const sticker=inside=>`<g transform="rotate(-7 60 46)"><circle cx="61.5" cy="48" r="33" fill="#0005"/><circle cx="60" cy="46" r="33" fill="#f6dc99"/><circle cx="60" cy="46" r="29.5" fill="#a52116"/>${inside}
<path d="M36 23.5A33 33 0 0 1 60 13" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/></g><path d="M52 8L69 6L70 15L53 17Z" fill="#e9dcbc" opacity=".82"/>`
const eight=shape=>Array.from({length:8},(_,i)=>`<g transform="rotate(${i*45} 60 46)">${shape}</g>`).join('')

export const pictures={
  teal:jacket('#17808a','#0f626c','#3fb0b4','#f7b71d'),
  saffron:jacket('#e08a1c','#b9660f','#f9bd55','#a52116'),
  shell:`<ellipse cx="60" cy="79" rx="38" ry="4" fill="#0006"/>
<path d="M22 58C20 30 37 12 62 12C87 12 101 31 100 56L98 66C90 68 84 67 80 63L74 54H25Z" fill="#1c4c70"/>
<path d="M62 12C87 12 101 31 100 56L98 66C90 68 84 67 80 63L76 56C80 38 75 22 62 12Z" fill="#143954"/>
<path d="M20.5 53H75L81 61.5C85 65.5 91 66 98.5 64L97.5 70C89 73 81 71.5 77 67L72 60H21.5Z" fill="#f4ae32"/>
<path d="M21 54L10 59C8.5 60 9 62 11 62L30 60Z" fill="${ink}"/>
<path d="M82 68C80 75 72 79 62 79" fill="none" stroke="#a5825c" stroke-width="3" stroke-linecap="round"/><rect x="58" y="76" width="9" height="6" rx="1.5" fill="#c9cdd0"/>
<path d="M31 40C33 29 41 21 52 18.5" fill="none" stroke="#9cc4dd" stroke-width="3.5" stroke-linecap="round"/>`,
  sun:sticker(eight('<path d="M57.6 27H62.4L61.4 20H58.6Z" fill="#ffbd17"/>')+'<circle cx="60" cy="46" r="13" fill="#ffbd17"/>'),
  flower:sticker(eight('<ellipse cx="60" cy="30" rx="5.2" ry="10" fill="#ffbd17"/>')+'<circle cx="60" cy="46" r="7" fill="#a52116"/><circle cx="60" cy="46" r="4.6" fill="#f6dc99"/>'),
  scooter:shadow(60,44)+wheel(28,71,12)+wheel(94,71,12)+`
<path d="M83 27L79 13" stroke="#8b8f92" stroke-width="2" stroke-linecap="round"/><ellipse cx="78.5" cy="11.5" rx="4" ry="3" fill="${ink}"/>
<path d="M74 27L86 25L91 30L88 35L78 33Z" fill="#2b2522"/><path d="M71 28H78" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>
<path d="M79 33L88 32C93 40 96 47 96 54L87 58L82 70H50L47 64H72C76 55 78 44 79 33Z" fill="SKIN"/><path d="M79 33L82 33C81 46 78 58 73 66H48L47 64H72C76 55 78 44 79 33Z" fill="${ink}" opacity=".45"/>
<path d="M88 38C92 42 94 46 94.5 50L90 49Z" fill="#fbf1cf"/>
<path d="M82 63C84 55 91 53 98 55C104 57 107 61 108 65C101 60 91 59 82 63Z" fill="SKIN"/>
<path d="M14 45C26 41 44 42 55 48L52 68H42C39 60 31 57 20 61Z" fill="SKIN"/><path d="M20 53C31 49 42 53 47 68H42C39 60 31 57 20 61Z" fill="${ink}" opacity=".35"/>
<path d="M20 41C28 36 38 41 46 40C52 39 58 42 57 47C46 48 30 46 20 44Z" fill="#2b2522"/><path d="M12 45L18 44L19 51L13 51Z" fill="#ff8a3c"/>
<path d="M24 73L46 77" stroke="#9a9ea1" stroke-width="5" stroke-linecap="round"/>`.replaceAll('SKIN','#c9301c'),
  gorkha:shadow(60,46)+wheel(27,67,15.5)+wheel(95,67,15.5)+`
<path d="M85 33L95 67" stroke="#c9cdd0" stroke-width="4" stroke-linecap="round"/><path d="M27 67H56M34 50L30 67M44 47L56 66M82 40L75 66" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
<path d="M9 61C9 49 18 44 29 45C36 46 41 50 43 55C36 51 29 50 23 51C16 52 12 56 9 61Z" fill="#7c1a24"/><path d="M81 60C83 51 90 48 97 49C105 50 110 54 112 58C104 54 93 53 81 60Z" fill="#7c1a24"/>
<path d="M57 57H75L78 71H54Z" fill="#46403c"/><circle cx="60" cy="68" r="6.5" fill="#6a625c"/><circle cx="72" cy="68" r="5.5" fill="#6a625c"/>
<path d="M60 44H73V58H60Z" fill="#2b2522"/><path d="M60 47H73M60 50.5H73M60 54H73" stroke="#8b8f92" stroke-width="1.5"/>
<path d="M73 48C82 48 83 58 80 66C78 72 74 74 66 74H52" fill="none" stroke="#c9cdd0" stroke-width="3.2" stroke-linecap="round"/><path d="M17 74H48" stroke="#565b5e" stroke-width="6" stroke-linecap="round"/>
<path d="M39 49L50 47L47 59L42 57Z" fill="#7c1a24"/>
<path d="M50 42C56 34 66 30 76 32C83 34 83 42 78 44H52Z" fill="#8f1f2a"/><path d="M61 35H75C78 36 78 40 75 41H61Z" fill="#1b2340" stroke="#f4ae32" stroke-width="1.2"/><path d="M64 38H73" stroke="#f4ae32" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2.4 2.6"/>
<path d="M34 40C41 38 45 44 53 42V46H38C35 46 33 44 34 40Z" fill="#c9782f"/><path d="M15 36H31C34 36 34 42 31 42H15C12 42 12 36 15 36Z" fill="#c9782f"/><path d="M12 36C10 40 14 45 20 44H40" fill="none" stroke="${ink}" stroke-width="2"/>
<path d="M85 34L79 24H73" fill="none" stroke="#8b8f92" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 24L78 14" stroke="#8b8f92" stroke-width="1.7"/><ellipse cx="78" cy="12" rx="2.8" ry="4" fill="${ink}"/>
<path d="M84 29H93L95 31V38L93 40H86Z" fill="#46403c"/><path d="M95 31C98 33 98 36 95 38Z" fill="#fbf1cf"/>`,
  taxi:shadow(60,52)+`
<path d="M33 27H70" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M38 27V31M52 27V31M66 27V31" stroke="${ink}" stroke-width="1.6"/><path d="M62 26L64 19H76L78 30H62Z" fill="#f7b71d"/><path d="M66 24.5H74" stroke="${ink}" stroke-width="2"/>
<path d="M9 52C9 46 11 45 14 44L24 32C25 30.5 27 30 29 30H72C75 30 77 31 79 33L90 45L107 49C110 50 111 52 111 55V70H8V56Z" fill="#f4efe4"/>
<path d="M8 58H111V70H8Z" fill="#cfc7b8"/><path d="M7 64H22V73H9C7.5 73 7 72 7 71ZM98 64H113V71C113 72.5 112 73 111 73H98Z" fill="#2b2522"/>
<path d="M19 45L27 34.5H33V45ZM36 34.5H55V45H36ZM58 34.5H71C73 34.5 74 35 75 36L83 45H58Z" fill="#33434d"/><path d="M39 45L46 34.5H50L43 45ZM61 45L68 34.5H71L64 45Z" fill="#fff" opacity=".25"/>
<path d="M56.5 31V70M34.5 46V60" stroke="#8d8577" stroke-width="1.2"/><path d="M46 50H52M60 50H66" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/><path d="M104 51L110.5 53V57H105Z" fill="#ffd676"/><path d="M8 52H11V58H8Z" fill="#c9301c"/>
<path d="M15 72A13 13 0 0 1 41 72ZM79 72A13 13 0 0 1 105 72Z" fill="${ink}"/>`+wheel(28,72,10.5)+wheel(92,72,10.5)
}
const cash=n=>'Rs '+n.toLocaleString('en')
const words={coat:['Put on','Take off','On you'],hat:['Put on','Take off','On you'],decal:['Stick on','Peel off','On your bike']}

// One thing on the shelf. The tag says what it costs or whose it is, the button what a press does.
export function good([key,title,price,slot],{owned,wear},money){
  const mine=owned.includes(key),on=wear[slot]===key,short=mine?0:Math.max(0,price-money)
  const el=document.createElement('article')
  el.className='good'+(on?' on':'')+(short?' short':'')
  const tag=on?words[slot][2]:mine?'Yours':cash(price)
  const act=short?'Need '+cash(short)+' more':!mine?'Buy':slot==='ride'?'Call ride':words[slot][on?1:0]
  el.innerHTML=`<div class="pic"><svg viewBox="0 0 120 90" aria-hidden="true">${pictures[key]}</svg><span class="tag${mine?' mine':''}">${tag}</span></div><h4>${title}</h4><button data-item="${key}">${act}</button>`
  const btn=el.lastElementChild
  btn.setAttribute('aria-label',title+' · '+(mine||!short?act+(mine?'':' for '+cash(price)):cash(price)+' · you need '+cash(short)+' more'))
  if(short)btn.setAttribute('aria-disabled','true')
  return {el,btn,mine,on,short}
}

export const boardStyle=`
#jobsOpen{width:100%;min-height:50px;margin:0 0 12px;padding:7px 15px 0;border-radius:3px;font:400 20px/1 var(--sign);color:#fff;background:var(--teeth) repeat-x top/12px 7px,var(--sindoor);border:2px solid var(--haldi)}
#jobBook{width:min(1020px,calc(100% - 24px));max-height:min(94%,calc(100% - 20px));padding:7px 0 0;color:var(--chuna);background:var(--teeth) repeat-x top/12px 7px,var(--lac);border:2px solid var(--brass);border-radius:4px;box-shadow:0 0 0 3px var(--lac),0 20px 60px #000c;font:15px/1.45 DM,sans-serif;scrollbar-color:#6a5442 transparent}
#jobBook::backdrop{background:#140c09b8}
#jobBook :is(h2,h3,h4,p,small){margin:0;padding:0;border:0;text-shadow:none;color:inherit}
#jobBook header{position:sticky;top:-7px;z-index:2;display:flex;align-items:center;justify-content:space-between;padding:8px 10px 8px 24px;background:var(--lac);border-bottom:2px solid #c49a4a66}
#jobBook small{font:800 15px/1.2 var(--cond);letter-spacing:.11em;color:var(--haldi)}
#jobBook button{min-height:44px;border-radius:3px;font:700 15px/1.1 DM,sans-serif;color:var(--chuna)}
#jobBook header button{padding:0 16px}
#jobBook button:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:none}
.board{display:grid;grid-template-columns:minmax(240px,300px) minmax(0,1fr)}
.chapter{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:22px 24px;border-right:2px solid #c49a4a66}
.dots{display:flex;gap:7px}.dots i{width:12px;height:12px;border-radius:50%;box-shadow:inset 0 0 0 2px #8a7861}.dots .done{background:var(--haldi);box-shadow:none}.dots .now{background:var(--sindoor);box-shadow:inset 0 0 0 2px var(--haldi)}
#jobBook .chapter h2{font:400 32px/1.14 var(--sign);color:var(--haldi);text-shadow:1px 1px var(--sindoor),2px 2px var(--sindoor),3px 3px var(--sindoor-deep)}
#jobBook .chapter p{font-size:16px;line-height:1.5}
#jobBook .chapter p b{display:block;font:400 20px/1.3 var(--sign);color:var(--haldi)}
#jobBook #nextChapter{min-height:52px;margin-top:6px;padding:7px 20px 0;border:2px solid var(--haldi);font:400 20px/1 var(--sign);color:#fff;background:var(--teeth) repeat-x top/12px 7px,var(--sindoor)}
.shop{padding:18px 24px 22px}
.shop>div:first-child{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
#jobBook .shop h3{font:400 28px/1.2 var(--sign)}
.shop h3 span{color:var(--haldi)}
.shop strong{font:800 28px/1 var(--cond);color:var(--haldi);white-space:nowrap;font-variant-numeric:tabular-nums}
#jobBook .shop p{margin:2px 0 14px;font-size:14px;color:var(--soft)}
.goods{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 12px}
.good{position:static;display:flex;flex-direction:column}
.pic{position:relative;padding:10px 6px 0;border-bottom:6px solid #6b4526;box-shadow:0 5px 8px -3px #000;background:radial-gradient(75% 70% at 50% 12%,#b98a55,#7a5433 55%,#4d3422)}
.pic svg{width:100%;max-width:170px;height:auto;margin:auto;stroke:none}
.good.on .pic{outline:2px solid var(--haldi);outline-offset:0;background:radial-gradient(75% 70% at 50% 12%,#e8653f,#b32c1b 55%,#7d1c12)}
.good.short .pic svg{opacity:.62}
.tag{position:absolute;left:0;top:0;padding:4px 8px 3px;font:800 16px/1 var(--cond);letter-spacing:.02em;color:var(--lac);background:var(--haldi);font-variant-numeric:tabular-nums}
.tag.mine{color:var(--chuna);background:var(--leaf)}.on .tag{color:#fff;background:var(--sindoor)}
#jobBook h4{margin:12px 0 7px;font:700 15px/1.25 DM,sans-serif}
#jobBook .good button{margin-top:auto;padding:0 6px;border:2px solid var(--brass);background:#2a1f18}
#jobBook .good button[aria-disabled]{border-color:#0000;background:none;color:#ffab94;font-variant-numeric:tabular-nums}
@media(hover:hover){#jobBook .good button:not([aria-disabled]):hover,#jobBook header button:hover{border-color:var(--haldi);color:var(--haldi)}}
#jobBook footer{position:sticky;bottom:0;z-index:2;padding:11px 24px;font-weight:700;color:var(--haldi);background:var(--lac);border-top:2px solid #c49a4a66}
#jobBook footer:empty{padding:0;border:0}
@media(max-width:800px){.board{display:block}.chapter{border-right:0;border-bottom:2px solid #c49a4a66}}
@media(max-width:560px){.goods{grid-template-columns:repeat(2,minmax(0,1fr))}.chapter,.shop{padding-inline:16px}#jobBook header{padding-left:16px}#jobBook footer{padding-inline:16px}#jobBook footer:empty{padding:0}}
@media(max-height:510px){.board{grid-template-columns:250px minmax(0,1fr)}.chapter{padding:14px 16px;gap:7px}#jobBook .chapter h2{font-size:25px}#jobBook .chapter p{font-size:15px;line-height:1.4}.shop{padding:12px 16px 16px}.goods{grid-template-columns:repeat(3,minmax(0,1fr))}}
`
