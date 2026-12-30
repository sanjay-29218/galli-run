// Pokhara's own sign sheet. The left half keeps the slots of src/streets-signs.js (destinations,
// bus stop, hoardings), the right half holds shop boards, the foot of the sheet the posters.
// All names of businesses are invented.
import {CanvasTexture} from 'three'
const stops=[[-1080,-130,'लेकसाइड','Lakeside'],[2100,-1510,'महेन्द्रपुल','Mahendra Pul'],[1690,0,'पृथ्वी चोक','Prithvi Chowk'],[1790,-4380,'बगर','Bagar'],
  [-2190,-3550,'सराङकोट','Sarangkot'],[-1080,-5390,'हेम्जा','Hemja'],[980,1130,'विमानस्थल','Airport'],[-890,2130,'छोरेपाटन','Chhorepatan']]
export function destination(x,z,dx,dz){
  let best=Infinity,id=0
  stops.forEach(([a,b],i)=>{const d=Math.hypot(a-x,b-z);if(d>140&&((a-x)*dx+(b-z)*dz)/d>.35&&d<best){best=d;id=i}})
  return id
}
const signs=[...stops.map(([,,ne,en])=>['#0b5c49',ne,en]),
  ['#144c85','बस बिसौनी','BUS STOP'],['#174178','ट्राफिक प्रहरी','TRAFFIC POLICE'],
  ['#1d6f8f','आकाश हाँस','SKY SWAN PARAGLIDING'],['#1b7a4b','हरियो बिहान चिया','GREEN DAWN TEA'],
  ['#b8431f','फेवा बेकरी','FEWA LOTUS BAKERY'],['#5a3b86','हिउँचुली','HIUNCHULI  5G'],
  ['#205885','आकाशे पुल','FOOTBRIDGE'],['#0b5c49','तालचोक','Talchowk'],
  ['#125779','सेती विकास बैंक','SETI RIVER BANK'],['#12756f','पञ्चासे क्लिनिक','PANCHASE CLINIC'],
  ['#344774','माछापुच्छ्रे छाया कलेज','FISHTAIL SHADE COLLEGE'],['#923c46','गुराँस पार्टी प्यालेस','GURANS PARTY PALACE']]
// background, ink, trim, Nepali, English, picture
const boards=[
  ['#12413a','#ffd65a','#e9573d','हिउँबाटो ट्रेक पसल','HIUNBATO TREK GEAR','peak'],['#5a2d1c','#ffe3b0','#e9a13a','तालको बिहान','LAKE DAWN CAFÉ','cup'],
  ['#b5402c','#fff3d8','#ffd05c','कमल बेकरी','LOTUS BAKERY','bread'],['#1d3f66','#fff','#8fd0e8','पाना र पहाड','PAGE & PEAK BOOKS','book'],
  ['#6b1b25','#ffdf8a','#d99b2f','कमल थाङ्का','LOTUS THANGKA ART','wheel'],['#e8f1e6','#1f6b57','#c96a8f','आराम मसाज','ARAAM MASSAGE & SPA','leaf'],
  ['#0d5a3f','#fff','#ffd94f','मुद्रा सटही','MONEY EXCHANGE','coin'],['#143d74','#ffe27a','#e25b34','सेतो हिमाल पदयात्रा','SETO HIMAL TREKS','peak'],
  ['#1b86b8','#fff','#ffd23f','आकाश हाँस','SKY SWAN PARAGLIDING','wing'],['#fbf3df','#7c2a1f','#c78a2c','होटल ताल चम्पा','HOTEL LAKE CHAMPA','star'],
  ['#274c3b','#f8edc8','#d6a84b','बर्खा अतिथि गृह','BARKHA GUEST HOUSE','star'],['#f3c532','#1d2a3a','#c23b2b','साइकल भाडामा','BICYCLE & SCOOTER RENT','bike'],
  ['#a51f26','#ffe7a0','#fff','मःमः चौतारी','MOMO CHAUTARI','cup'],['#5e2350','#ffd9ec','#f0a1c4','पश्मिना र याक ऊन','PASHMINA & YAK WOOL','leaf'],
  ['#e0561f','#fff','#ffe06b','जिपलाइन · बन्जी','ZIP · BUNGEE · RAFT','wing'],['#e9f4f8','#17648c','#e0803a','लुगा धुलाइ','LAUNDRY & JUICE','drop'],
  ['#7b2316','#ffe9b8','#dba23c','थकाली भान्छा','THAKALI KITCHEN','cup'],['#23232b','#e8d6a2','#5fb6b0','चाँदी र पत्थर','SILVER & STONE','coin'],
  ['#141418','#ff5f4c','#fff','हिमाल ट्याटु','TATTOO HIMAL','wheel'],['#1c1d4a','#7ee0ff','#ff6fae','नीलो जून','BLUE MOON · LIVE MUSIC','drop'],
  ['#1f7d3c','#fff','#ffe14d','बैदाम मार्ट','BAIDAM MART','leaf'],['#3a241a','#f1d3a0','#b8763a','पहाडी कफी','HILLSIDE COFFEE ROASTERS','cup'],
  ['#efe3f4','#5b3a8c','#e59ab8','योग आँगन','YOGA AANGAN','wheel'],['#1d5b50','#ffeec2','#e39a35','चिया र मसला','TEA & SPICES','leaf'],
  ['#9c1f5a','#fff','#ffd76b','रूपा साडी सेन्टर','RUPA SAREE CENTRE','leaf'],['#0f4aa1','#fff','#44d0ff','मोबाइल घर','MOBILE GHAR','coin'],
  ['#5b1017','#ffd970','#f3b13a','सुन कमल ज्वेलर्स','SUN KAMAL JEWELLERS','coin'],['#f6f1e4','#b3261e','#1d3f66','पाइला जुत्ता','PAILA SHOES','star'],
  ['#e8f6ef','#0d7a4d','#d3352c','सेती फार्मेसी','SETI PHARMACY','plus'],['#b8321f','#fff3c4','#ffd23f','गण्डकी किराना','GANDAKI KIRANA & COLD STORE','leaf'],
  ['#2f4157','#ffd23f','#e2622c','हार्डवेयर','HARDWARE & PAINTS','star'],['#d9812b','#4a1508','#fff1c9','मिठाई घर','MITHAI GHAR','cup']]
const posters=[['#4fb0e0','प्याराग्लाइडिङ','PARAGLIDING','SARANGKOT','wing'],['#24466e','अन्नपूर्ण पदयात्रा','ANNAPURNA','BASE CAMP TREK','peak'],
  ['#1d8a63','जिपलाइन','ZIPLINE','1.8 KM','wing'],['#1573a5','सेतीमा र्‍याफ्टिङ','RAFTING','SETI RIVER','drop'],
  ['#f0903a','सूर्योदय','SUNRISE','SARANGKOT 5 AM','sun'],['#fbf3df','आजको खाना','MENU','DAL BHAT · MOMO · PIZZA','cup'],
  ['#f3c532','भाडामा','FOR RENT','SCOOTER · BICYCLE · KAYAK','bike'],['#7a2a5c','साँझको नाच','CULTURE SHOW','EVERY EVENING 7 PM','wheel']]
function icon(g,kind,x,y,r,c,d){
  g.save();g.translate(x,y);g.fillStyle=g.strokeStyle=c;g.lineWidth=r*.14;g.lineCap='round';g.beginPath()
  const dot=(a,b,q,col=c)=>{g.fillStyle=col;g.beginPath();g.arc(a,b,q,0,7);g.fill()}
  if(kind==='peak'){g.moveTo(-r,r*.7);g.lineTo(-r*.1,-r*.9);g.lineTo(r*.2,-r*.4);g.lineTo(r*.42,-r*.62);g.lineTo(r,r*.7);g.fill();g.fillStyle=d;g.beginPath();g.moveTo(-r*.1,-r*.9);g.lineTo(-r*.42,-r*.22);g.lineTo(-r*.1,-r*.42);g.lineTo(r*.1,-r*.16);g.lineTo(r*.2,-r*.4);g.fill()}
  else if(kind==='wing'){g.moveTo(-r,-.1*r);g.quadraticCurveTo(0,-r*1.5,r,-.1*r);g.quadraticCurveTo(0,-r*.62,-r,-.1*r);g.fill();g.lineWidth=r*.05;for(const k of [-.9,-.4,.4,.9]){g.beginPath();g.moveTo(k*r,-.3*r);g.lineTo(0,r*.6);g.stroke()}dot(0,r*.68,r*.17)}
  else if(kind==='cup'){g.fillRect(-r*.7,-r*.2,r*1.1,r*.8);g.beginPath();g.arc(r*.45,r*.15,r*.28,-1.5,1.6);g.stroke();for(const k of [-.45,-.1,.2]){g.beginPath();g.moveTo(k*r,-r*.4);g.quadraticCurveTo((k+.2)*r,-r*.65,k*r,-r*.95);g.stroke()}}
  else if(kind==='bread'){g.ellipse(0,0,r,r*.55,0,0,7);g.fill();g.strokeStyle=d;for(const k of [-.45,0,.45]){g.beginPath();g.moveTo(k*r-r*.1,-r*.3);g.lineTo(k*r+r*.1,r*.3);g.stroke()}}
  else if(kind==='book'){g.fillRect(-r*.9,-r*.6,r*.8,r*1.2);g.fillRect(r*.1,-r*.6,r*.8,r*1.2)}
  else if(kind==='coin'){dot(0,0,r*.85);dot(0,0,r*.62,d);dot(0,0,r*.4)}
  else if(kind==='wheel'){g.arc(0,0,r*.8,0,7);g.stroke();for(let i=0;i<8;i++){g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(i*.785)*r*.8,Math.sin(i*.785)*r*.8);g.stroke()}}
  else if(kind==='leaf'){for(let i=0;i<5;i++){g.save();g.rotate((i-2)*.62);g.beginPath();g.ellipse(0,-r*.45,r*.24,r*.62,0,0,7);g.fill();g.restore()}}
  else if(kind==='star'||kind==='sun'){dot(0,0,r*.45);for(let i=0;i<12;i++){g.beginPath();g.moveTo(Math.cos(i*.524)*r*.6,Math.sin(i*.524)*r*.6);g.lineTo(Math.cos(i*.524)*r*.95,Math.sin(i*.524)*r*.95);g.stroke()}}
  else if(kind==='bike'){for(const k of [-.6,.6]){g.beginPath();g.arc(k*r,r*.35,r*.4,0,7);g.stroke()}g.beginPath();g.moveTo(-r*.6,r*.35);g.lineTo(-r*.2,-r*.35);g.lineTo(r*.4,-r*.35);g.lineTo(0,r*.35);g.lineTo(-r*.6,r*.35);g.moveTo(r*.6,r*.35);g.lineTo(r*.35,-r*.6);g.stroke()}
  else if(kind==='plus'){g.fillRect(-r*.28,-r*.85,r*.56,r*1.7);g.fillRect(-r*.85,-r*.28,r*1.7,r*.56)}
  else{g.moveTo(0,-r);g.quadraticCurveTo(r*1.1,r*.3,0,r*.85);g.quadraticCurveTo(-r*1.1,r*.3,0,-r);g.fill()}
  g.restore()
}
const DEVA='Yatra, sans-serif',LATIN='Barlow, Arial, sans-serif'
export function signTexture(){
  const c=document.createElement('canvas');c.width=c.height=2048
  const g=c.getContext('2d'),tex=new CanvasTexture(c)
  tex.flipY=false;tex.anisotropy=4
  const text=(s,x,y,size,color,w,font=LATIN)=>{g.textAlign='center';g.fillStyle=color;g.font=(font===LATIN?'800 ':'')+size+'px '+font;g.fillText(s,x,y,w)}
  function paint(){
    g.save();g.scale(1,.8)
    signs.forEach(([color,ne,en],id)=>{
      const way=id<8||id===15,ad=id>=10&&id<14||id>=16
      g.save();g.translate(id%2*512,(id>>1)*192)
      g.fillStyle=color;g.fillRect(0,0,512,192);g.strokeStyle='#faf6ea';g.lineWidth=5;g.strokeRect(10,10,492,172)
      if(way){g.fillStyle='#fff';g.fillRect(440,73,13,62);g.beginPath();g.moveTo(409,83);g.lineTo(447,43);g.lineTo(484,83);g.lineTo(447,70);g.fill()}
      if(ad)icon(g,['wing','leaf','bread','wheel','drop','coin','plus','book','star','leaf'][id-10]??'star',452,60,30,'#ffffff66',color)
      text(ne,way?215:ad?235:256,ad?96:85,ad?60:64,ad?'#fff19e':'#fff',way?356:ad?390:449,DEVA)
      text(en,way?215:256,153,ad?46:60,'#fff',way?362:460);g.restore()
    })
    g.restore()
    boards.forEach(([bg,ink,trim,ne,en,pic],i)=>{
      g.save();g.translate(1024+(i%2)*512,(i>>1)*128)
      g.fillStyle=bg;g.fillRect(0,0,512,128)
      const shade=g.createLinearGradient(0,0,0,128);shade.addColorStop(0,'#ffffff22');shade.addColorStop(1,'#00000030');g.fillStyle=shade;g.fillRect(0,0,512,128)
      g.fillStyle=trim;g.fillRect(0,0,512,6);g.fillRect(0,122,512,6);g.fillRect(112,20,4,88)
      icon(g,pic,58,64,36,trim,bg)
      const big=i%3!==0
      if(big){text(en,316,66,50,ink,372);text(ne,316,106,34,trim,360,DEVA)}else{text(ne,316,66,52,ink,372,DEVA);text(en,316,107,32,trim,372)}
      g.restore()
    })
    posters.forEach(([bg,ne,en,sub,pic],i)=>{
      g.save();g.translate(i%4*256,1536+(i>>2)*256)
      g.fillStyle=bg;g.fillRect(0,0,256,256);const dark=i===5||i===6,ink=dark?'#402214':'#fff',sun=dark?'#b8431f':'#ffe27a'
      // Hills and the white peaks along the foot of every picture.
      if(!dark){g.fillStyle='#ffffffd8';g.beginPath();g.moveTo(0,190);for(const [x,y] of [[30,150],[52,168],[96,112],[122,150],[150,132],[190,170],[226,140],[256,176]])g.lineTo(x,y);g.lineTo(256,256);g.lineTo(0,256);g.fill();g.fillStyle='#1f4a3a';g.beginPath();g.moveTo(0,206);g.quadraticCurveTo(70,176,140,204);g.quadraticCurveTo(200,224,256,192);g.lineTo(256,256);g.lineTo(0,256);g.fill()}
      icon(g,pic,128,dark?150:104,dark?36:32,sun,bg)
      text(en,128,52,40,ink,238);text(ne,128,84,25,sun,230,DEVA);text(sub,128,240,24,dark?ink:'#fff',240)
      g.strokeStyle='#0005';g.lineWidth=4;g.strokeRect(2,2,252,252);g.restore()
    })
    tex.needsUpdate=true
  }
  paint();Promise.allSettled([document.fonts.load('64px Yatra','कलंकी'),document.fonts.load('800 44px Barlow')]).then(paint)
  return tex
}
// All of them: p -> q is left to right as the reader sees it.
const put=(b,p,q,y,h,x,z,w,d,tone=0xffffff)=>b.quad([[p,y],[q,y],[q,y+h],[p,y+h]],tone,97,w/2048,d/2048,x/2048,z/2048)
export function board(b,p,q,y,h,id){put(b,p,q,y,h,(id%2)*512+3,(id>>1)*153.6+3,506,147.6)}
export function fascia(b,p,q,y,h,k){put(b,p,q,y,h,1025+(k%2)*512,(k>>1)*128+1,510,126)}
export function poster(b,p,q,y,h,k){put(b,p,q,y,h,k%4*256+1,1536+(k>>2)*256+1,254,254)}
