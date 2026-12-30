// Everything flat on the walls, painted here: price boards, calendars, landscapes, thangkas, notes.
// One sheet of 2048 x 1024 per room kind; `sheet` returns the canvas and where each card is on it.
import {goods} from './talk.js'
import {mix} from './doors.js'
const W=2048,H=1024,deva="Yatra,'Noto Sans Devanagari',sans-serif",latin='Barlow,DM,sans-serif'
const digits=n=>String(n).replace(/\d/g,d=>'०१२३४५६७८९'[d])
export function sheet(kind,cards,seed,make=()=>document.createElement('canvas')){
  const canvas=make();canvas.width=W;canvas.height=H
  const c=canvas.getContext('2d'),places=[]
  c.fillStyle='#fff';c.fillRect(0,0,W,H)
  // The first 16 dots stay white for lamps. Cards go into rows, 430 dots to the metre at most.
  let x=24,y=8,row=0
  for(const [name,,,,,w,h] of cards){
    const k=Math.min(520/Math.max(w,h),520),cw=Math.round(w*k),ch=Math.round(h*k)
    if(x+cw+8>W){x=8;y+=row+8;row=0}
    if(y+ch>H){places.push([0,0,8,8]);continue}
    c.save();c.beginPath();c.rect(x,y,cw,ch);c.clip();c.translate(x,y)
    ;(art[name.replace(/\d$/,'')]??art.calendar)(c,cw,ch,{kind,seed,n:+(name.match(/\d$/)?.[0]??0)})
    c.restore();places.push([x+1,y+1,cw-2,ch-2]);x+=cw+8;row=Math.max(row,ch)
  }
  return {canvas,places,size:[W,H]}
}
const fill=(c,x,y,w,h,s)=>{c.fillStyle=s;c.fillRect(x,y,w,h)}
const write=(c,text,x,y,size,color,align='left',font=/[\u0900-\u097f]/.test(text)?deva:latin,most)=>{
  c.font=(font===latin?'800 ':'400 ')+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(text,x,y,most)
}
function board(c,w,h,{kind},paper,ink,head){
  fill(c,0,0,w,h,'#4a2f1d');fill(c,8,8,w-16,h-16,paper)
  fill(c,8,8,w-16,h*.15,ink);write(c,head,w/2,h*.125,h*.085,paper,'center',undefined,w-40)
  const list=goods[kind]??[],step=(h*.8-20)/Math.max(4,list.length)
  list.forEach((g,i)=>{
    const y=h*.17+step*(i+.52)
    write(c,g.ne,w*.07,y,Math.min(step*.42,h*.07),ink,'left',deva,w*.6)
    write(c,g.name.split(',')[0],w*.07,y+step*.32,Math.min(step*.26,h*.04),ink+'bb','left',latin,w*.6)
    write(c,'रु '+digits(g.price),w*.93,y+step*.08,Math.min(step*.42,h*.07),ink,'right',deva,w*.3)
  })
}
function peaks(c,w,h,seed,sky,snow){
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,sky[0]);g.addColorStop(.62,sky[1]);fill(c,0,0,w,h,g)
  for(let k=0;k<3;k++){
    c.beginPath();c.moveTo(0,h)
    let top=[]
    for(let i=0;i<=24;i++){
      const r=mix(seed+k*100+i)%100/100,mid=k===0?Math.exp(-(((i-11-seed%4)/4.5)**2))*.42:0
      const y=h*(.52+k*.14-r*(.13-.03*k)-mid);c.lineTo(w*i/24,y);top.push([w*i/24,y])
    }
    c.lineTo(w,h);c.closePath();c.fillStyle=[snow,'#4d6a78','#38563a'][k];c.fill()
    if(!k)for(let i=1;i<top.length;i++){c.beginPath();c.moveTo(...top[i]);c.lineTo(top[i][0]+w*.03,h*.75);c.lineTo(top[i][0]-w*.004,h*.72);c.closePath();c.fillStyle='#7f93ad77';c.fill()}
  }
}
const art={
  prices:(c,w,h,o)=>board(c,w,h,o,'#f4e9cf','#7a1f1a','मूल्य सूची'),
  menu:(c,w,h,o)=>board(c,w,h,o,'#17352c','#f3e7c4','खानेकुरा'),
  repair(c,w,h){
    fill(c,0,0,w,h,'#15467a');write(c,'मोबाइल मर्मत',w/2,h*.14,h*.1,'#ffd84a','center')
    ;[['स्क्रिन','Screen','१५००'],['ब्याट्री','Battery','९००'],['चार्जिङ पोर्ट','Charging port','५००'],['पानी पसेको','Water damage','हेरेर']].forEach(([ne,en,p],i)=>{
      const y=h*(.3+i*.17);write(c,ne,w*.06,y,h*.075,'#fff');write(c,en,w*.06,y+h*.055,h*.045,'#bcd8f4');write(c,/हे/.test(p)?p:'रु '+p,w*.94,y+h*.02,h*.075,'#ffd84a','right')
    })
  },
  calendar(c,w,h,{seed}){
    fill(c,0,0,w,h,'#fbf6ea');c.save();c.beginPath();c.rect(6,6,w-12,h*.42);c.clip();peaks(c,w,h*.5,seed,['#4d8fc9','#cfe4f2'],'#f6f8fb');c.restore()
    // Poush, the month of late December and early January; Saturday is the day off, in red.
    write(c,'पुस',w/2,h*.53,h*.1,'#a8231c','center')
    const days=['आ','सो','मं','बु','बि','शु','श'],start=2
    days.forEach((d,i)=>write(c,d,w*(.1+i*.133),h*.6,h*.045,i===6?'#c22':'#333','center'))
    for(let d=1;d<=30;d++){const i=d+start-1;write(c,digits(d),w*(.1+i%7*.133),h*(.67+Math.floor(i/7)*.065),h*.043,i%7===6?'#c22':'#222','center')}
    fill(c,0,0,w,5,'#a8231c')
  },
  mountain(c,w,h,{seed}){fill(c,0,0,w,h,'#6b4327');c.save();c.beginPath();c.rect(9,9,w-18,h-18);c.clip();peaks(c,w,h,seed+9,['#2f6fb4','#f0d9b8'],'#fbf3ea');c.restore();write(c,'माछापुच्छ्रे',w-18,h-18,h*.07,'#fff','right')},
  newspaper(c,w,h,{seed}){
    for(let k=0;k<4;k++){const x=(k%2)*w/2,y=(k>>1)*h/2;fill(c,x,y,w/2,h/2,['#e9e2cf','#e3dac3','#ece6d6','#ddd4bd'][k]);fill(c,x+10,y+12,w/2-20,h*.05,'#40392f')
      for(let j=0;j<11;j++)for(let i=0;i<3;i++)fill(c,x+12+i*(w/6-6),y+h*.1+j*h*.034,w/6-18-(mix(seed+j+i*9+k)%4?0:22),2,'#6f675a');fill(c,x+12,y+h*.3,w/6-14,h*.14,'#9a917f')}
  },
  clock(c,w,h){
    const r=w*.47;fill(c,0,0,w,h,'#e9e2d2');c.translate(w/2,h/2);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle='#8c2f2a';c.fill();c.beginPath();c.arc(0,0,r*.88,0,7);c.fillStyle='#fffdf5';c.fill()
    for(let i=1;i<=12;i++){const a=i*Math.PI/6;write(c,digits(i),Math.sin(a)*r*.7,-Math.cos(a)*r*.7+r*.09,r*.25,'#222','center')}
    const t=globalThis.galliRoomHour??10.15,hand=(a,l,b)=>{c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(a)*l,-Math.cos(a)*l);c.lineWidth=b;c.strokeStyle='#1d1a18';c.stroke()}
    hand(t%12*Math.PI/6,r*.45,8);hand(t%1*Math.PI*2,r*.68,5)
  },
  wash(c,w,h){fill(c,0,0,w,h,'#1f6f8b');write(c,'हात धुनुहोस्',w/2,h*.72,h*.62,'#fff','center',deva,w*.9)},
  noodle(c,w,h){fill(c,0,0,w,h,'#d9281c');fill(c,0,h*.72,w,h*.28,'#ffd23c');write(c,'चाउचाउ',w/2,h*.5,h*.4,'#fff6d8','center');write(c,'रु २५ मात्र',w/2,h*.92,h*.19,'#8c1712','center')},
  credit(c,w,h){fill(c,0,0,w,h,'#fdf6e2');fill(c,0,0,w,8,'#a8231c');write(c,'आज नगद, भोलि उधारो',w/2,h*.52,h*.3,'#a8231c','center',deva,w*.94);write(c,'Cash today, credit tomorrow',w/2,h*.84,h*.19,'#333','center',latin,w*.9)},
  wifi(c,w,h,{kind}){fill(c,0,0,w,h,'#f7f3e6');write(c,'Wi-Fi',w/2,h*.36,h*.3,'#15467a','center');write(c,kind==='lodge'?'password: chhitosuta':'password: pahilachiya',w/2,h*.72,h*.16,'#222','center',latin,w*.9)},
  rules(c,w,h){
    fill(c,0,0,w,h,'#fdf8ea');write(c,'नियम · House rules',w/2,h*.12,h*.07,'#7a1f1a','center',deva,w*.9)
    ;['Gate closes at 11 pm.','Knock loudly after that.','Hot water 6 to 8 am.','No cooking in the room.','No washing shoes in','the basin. Yes, you.','Breakfast on the roof.'].forEach((t,i)=>write(c,t,w*.09,h*(.25+i*.1),h*.055,'#2b2622','left',latin,w*.84))
  },
  blessing(c,w,h){
    // Printed cloth flags in their fixed order: sky, wind, fire, water, earth.
    c.fillStyle='#f3e6cf';c.fillRect(0,0,w,h)
    ;['#2f62a8','#f4f1e8','#c2322a','#2f8a4a','#e8b92e'].forEach((s,i)=>{fill(c,w*i/5+4,h*.12,w/5-8,h*.8,s);for(let j=0;j<6;j++)fill(c,w*i/5+14,h*(.24+j*.1),w/5-28,3,'#0006');c.beginPath();c.arc(w*(i+.5)/5,h*.52,h*.12,0,7);c.strokeStyle='#0008';c.lineWidth=3;c.stroke()})
    fill(c,0,h*.08,w,4,'#6b4327')
  },
  family(c,w,h){
    // An old photograph: grandparents on chairs in front of the brick house.
    fill(c,0,0,w,h,'#5b3a22');fill(c,14,14,w-28,h-28,'#cbb793');fill(c,14,14,w-28,h*.5,'#a78f6a')
    for(const [x,k,s] of [[.3,1,'#4a3a2a'],[.5,1.06,'#5a4632'],[.7,.96,'#3d3226']]){c.fillStyle=s;c.beginPath();c.ellipse(w*x,h*.8,w*.095,h*.34*k,0,Math.PI,0);c.fill();c.fillStyle='#d8b48a';c.beginPath();c.arc(w*x,h*(.44-.04*(k-1)*9),h*.075,0,7);c.fill();c.fillStyle='#231a12';c.beginPath();c.arc(w*x,h*(.425-.04*(k-1)*9),h*.075,Math.PI,0);c.fill()}
  },
  // A mandala in its silk frame: rings of lotus petals round a palace with four gates.
  thangka(c,w,h,{n,seed}){
    const silk=[['#8c1f2a','#d8a840'],['#1f3f6e','#d8a840'],['#5a2a5e','#e0b456'],['#7a4a22','#d9b36a']][n%4]
    fill(c,0,0,w,h,silk[0]);for(let i=0;i<26;i++)for(let j=0;j<34;j++)if((i+j)%2)fill(c,i*w/26,j*h/34,3,3,silk[1]+'66')
    const m=w*.12,iw=w-2*m,ih=h*.72,top=h*.1;fill(c,m-8,top-8,iw+16,ih+16,silk[1]);fill(c,m-3,top-3,iw+6,ih+6,'#a8231c')
    const g=c.createLinearGradient(0,top,0,top+ih);g.addColorStop(0,'#1f4f7a');g.addColorStop(.55,'#4f8fae');g.addColorStop(1,'#2f6a45');fill(c,m,top,iw,ih,g)
    for(let i=0;i<9;i++){c.fillStyle='#f0ead8aa';c.beginPath();c.ellipse(m+iw*(mix(seed+i+n*31)%100/100),top+ih*(.04+.9*(i%3===0?mix(seed+i)%20/100:.02)),iw*.09,ih*.018,0,0,7);c.fill()}
    c.save();c.translate(w/2,top+ih/2)
    const R=iw*.47,ring=(r,s)=>{c.beginPath();c.arc(0,0,R*r,0,7);c.fillStyle=s;c.fill()}
    ring(1,'#1c1a24');for(let i=0;i<40;i++){c.save();c.rotate(i*Math.PI/20);c.fillStyle=['#d8402c','#e8b030','#2f8a5a','#2f6fae'][i%4];c.beginPath();c.moveTo(-R*.07,-R*.84);c.quadraticCurveTo(0,-R*1.08,R*.07,-R*.84);c.fill();c.restore()}
    ring(.84,'#e0ac48');ring(.815,'#16324f');for(let i=0;i<24;i++){c.save();c.rotate(i*Math.PI/12);c.fillStyle=i%2?'#e78a9a':'#f1d9c8';c.beginPath();c.ellipse(0,-R*.74,R*.075,R*.07,0,0,7);c.fill();c.restore()}
    ring(.665,'#e0ac48');ring(.645,'#7a1f2a')
    const q=R*.44;['#f1ead8','#2f6fae','#e0ac48','#2f8a4a'].forEach((s,i)=>{c.save();c.rotate(i*Math.PI/2);c.fillStyle=['#d8a840','#b23a2c','#2f6a45','#f1ead8'][i];c.beginPath();c.moveTo(0,0);c.lineTo(-q,-q);c.lineTo(q,-q);c.fill();c.fillStyle='#e0ac48';c.fillRect(-R*.09,-q-R*.1,R*.18,R*.1);c.fillStyle=s;c.fillRect(-R*.055,-q-R*.075,R*.11,R*.08);c.restore()})
    c.strokeStyle='#e0ac48';c.lineWidth=3;c.strokeRect(-q,-q,2*q,2*q);c.strokeRect(-q*.72,-q*.72,q*1.44,q*1.44)
    ring(.24,'#e0ac48');ring(.225,'#2a4f8a');for(let i=0;i<8;i++){c.save();c.rotate(i*Math.PI/4);c.fillStyle=i%2?'#d8402c':'#f1d9a8';c.beginPath();c.ellipse(0,-R*.135,R*.045,R*.075,0,0,7);c.fill();c.restore()}
    ring(.075,'#f0c050');c.restore();fill(c,w*.04,h*.93,w*.92,h*.022,'#3b2415');for(const x of [.03,.94])fill(c,w*x,h*.922,w*.03,h*.038,silk[1])
  }
}
