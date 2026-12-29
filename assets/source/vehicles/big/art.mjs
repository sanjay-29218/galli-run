// Original painted inscriptions, inscriptions on black public plates, and
// protective motifs. Render the art proof with the game's own bundled font.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {openBrowser} from '../../../../scripts/headless.mjs'
mkdirSync('checks/pro-big',{recursive:true})
const b=await openBrowser()
try{
  const page=await b.newPage()
  const sources=['devanagari','latin'].map(n=>readFileSync('node_modules/@fontsource/yatra-one/files/yatra-one-'+n+'-400-normal.woff2').toString('base64'))
  const data=await page.evaluate(async fonts=>{
    for(const [j,f] of fonts.entries())document.fonts.add(await new FontFace('sign'+j,'url(data:font/woff2;base64,'+f+')').load())
    const c=document.createElement('canvas');c.width=1024;c.height=2048
    const p=c.getContext('2d')
    const red='#ca241d',yellow='#ffcf38',white='#fffbe5',gold='#ffad25',blue='#143e72',black='#0d1216'
    function text(t,y,fg,bg,size=101){
      if(bg){p.fillStyle=bg;p.fillRect(0,y*128,1024,128)}
      p.font=size+'px sign0,sign1';p.textBaseline='middle';p.textAlign='center';p.fillStyle=fg
      if(!bg){p.shadowColor='#17231b';p.shadowOffsetX=3;p.shadowOffsetY=4}
      p.fillText(t,512,y*128+72,968);p.shadowColor='transparent'
    }
    text('लगनखेल • रत्नपार्क • गोंगबु',0,gold,black,97)
    text('कोटेश्वर • चाबहिल • बालाजु',1,blue,white,96)
    text('पीपल यातायात',2,white);text('नील आकाश यातायात',3,white)
    text('बा ३ ख ७२९४',4,white,black,108)
    text('फेरि भेटौँला',5,white,blue);text('हर्न प्लिज',6,yellow,red)
    text('जय पशुपतिनाथ',7,white,red)
    text('स्वयम्भू   १२   रत्नपार्क',8,red,white,94)
    text('शुद्ध पिउने पानी',9,white,blue)
    function path(c,d){p.fillStyle=c;p.fill(new Path2D(d))}
    const disc=(x,y,r,c)=>{p.fillStyle=c;p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fill()}
    function flower(x,y,r){
      for(let i=0;i<9;i++){
        const a=i*2*Math.PI/9
        disc(x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),r*.33,i%2?gold:yellow)
      }
      disc(x,y,r*.36,red);disc(x,y,r*.2,white)
    }
    p.save();p.translate(0,1280)
    p.fillStyle='#147780';p.fillRect(0,0,1024,128)
    for(let i=0;i<10;i++)flower(i*103+50,64,52)
    p.restore()
    p.save();p.translate(0,1408)
    for(let j=0;j<2;j++){
      p.save();if(j){p.translate(1024,0);p.scale(-1,1)}
      path(black,'M39 12 Q157 -4 270 21 T468 38 Q426 84 304 107 Q180 124 120 49 Z')
      path(white,'M116 37 Q203 8 300 38 L416 51 Q244 158 116 37')
      disc(245,60,39,blue);disc(245,60,28,black);disc(234,48,10,white)
      p.restore()
    }
    disc(512,28,22,red);p.restore()
    text('पहाडी मालवाहक',12,white,blue)
    text('बा १ ह ४८१६',13,white,black)
    // The offline passenger bake fills rows 14 and 15 with the six skin tiles.
    return c.toDataURL().split(',')[1]
  },sources)
  writeFileSync('checks/pro-big/art.json',JSON.stringify(data))
  writeFileSync('checks/pro-big/art.png',Buffer.from(data,'base64'))
}finally{await b.close()}
