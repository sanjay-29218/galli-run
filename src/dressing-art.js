import {CanvasTexture} from 'three'

// Portrait light boxes, brocades and printed cloth share a 4 x 4 sheet.
const boards=[
  ['पदयात्रा','GUIDED','TREKS','#134552','#ffda62'],
  ['भान्सा','HOT','MOMO','#ad2226','#ffe490'],
  ['सङ्गीत','LIVE','MUSIC','#301831','#ff577b'],
  ['लज','ROOMS','LODGE','#16366a','#71f3fa'],
  ['सटही','MONEY','CHANGE','#075244','#f9e75a'],
  ['कफी','COFFEE','CAFÉ','#723127','#ffce88'],
  ['पदयात्रा','TRAIL','GEAR','#c04719','#fff69b'],
  ['रेशम','SILK','HOUSE','#651a43','#ffb897'],
  ['चिया','TEA','ROOM','#294e31','#ffd190'],
  ['सराय','LOCAL','INN','#472665','#ceaeff'],
  ['सङ्गीत','JAZZ','BAR','#16192f','#ff854a'],
  ['सामान','ALPINE','KIT','#1d4361','#bcffff']
]
function sheet(){
  const c=document.createElement('canvas');c.width=1536;c.height=1280
  const g=c.getContext('2d'),tex=new CanvasTexture(c)
  tex.flipY=false
  function draw(){
    for(let i=0;i<16;i++){
      g.save();g.translate(i%4*192,Math.floor(i/4)*320)
      const [name,a,b,bg,fg]=boards[i%12]
      g.fillStyle=i===15?'#f3eade':bg;g.fillRect(0,0,192,320)
      g.strokeStyle=i===15?'#443736':fg;g.lineWidth=4;g.strokeRect(8,8,176,304)
      g.fillStyle=fg;g.textAlign='center'
      if(i<12){
        g.font='50px Yatra,sans-serif';g.fillText(name,96,74,158)
        g.fillRect(22,90,148,3)
        g.font='900 64px Arial';g.fillText(a,96,170,162)
        g.fillStyle='#fff6dd';g.font='900 56px Arial';g.fillText(b,96,228,161)
        g.fillStyle=fg;g.fillRect(22,250,148,3)
        g.font='bold 31px Arial';g.fillText(['▲  ▲  ▲','✦  ✦  ✦','♫  ♪  ♫','★  ★  ★','$  €  ¥','•  ◆  •'][i%6],96,292,154)
      }else{
        const ink=i===15?'#534336':'#edd18b'
        g.strokeStyle=ink;g.lineWidth=1.6
        for(let y=19;y<308;y+=7)for(let x=16;x<174;x+=6){
          if(Math.hypot(x-96,y-160)<77)continue
          g.fillStyle=ink;g.fillRect(x,y,5,1);g.fillRect(x+2,y,1,2+(x*y%4))
        }
        g.translate(96,160)
        for(let j=0;j<24;j++){
          g.rotate(Math.PI/12)
          g.beginPath();g.ellipse(0,42,7,35,0,0,Math.PI*2);g.stroke()
          g.fillStyle=j%2?'#d68437':'#258285';g.fillRect(-3,47,6,12)
        }
        for(let r=13;r<=70;r+=14){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
      }
      g.restore()
    }
    for(let i=0;i<16;i++){
      g.save();g.beginPath();g.rect(768+i%4*192,Math.floor(i/4)*320,192,320);g.clip()
      g.translate(768+i%4*192,Math.floor(i/4)*320);g.clearRect(0,0,192,320)
      goods(g,i);g.restore()
    }
    tex.needsUpdate=true
  }
  draw();document.fonts.load('50px Yatra','पदयात्रा').then(draw)
  return tex
}

// What hangs, sticks and is written in the lanes (slots 16 to 31, src/lanes-goods.js and the
// roller shutters). All names and notices are made up.
const dice=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)}
function goods(g,i){
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const text=(s,x,y,font,c,w=170)=>{g.font=font;g.fillStyle=c;g.fillText(s,x,y,w)}
  const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  g.textAlign='center'
  if(i<3){
    // Painted scrolls in a brocade mount: a mandala, the enlightened one, a wheel of petals.
    fill(['#6b1b22','#1d3557','#5c2a12'][i],0,0,192,320)
    for(let y=6;y<320;y+=16)for(let x=6+(y>>4)%2*8;x<192;x+=16){disc(x,y,2.6,'#c99a3f');fill('#c99a3f66',x-6,y,12,1)}
    fill('#d8a940',22,36,148,240);fill('#8d2a20',26,40,140,232);fill(['#e9dcbb','#224a63','#efe0c0'][i],31,45,130,222)
    g.translate(96,150)
    if(i===1){
      for(let y=0;y<9;y++){fill(y<5?'#2f6f8f':'#4c7d4a',-65,-105+y*24,130,25)}
      disc(0,-14,48,'#d9b35a');disc(0,-14,44,'#2f6b57');disc(0,-46,20,'#e8bd55');disc(0,-46,17,'#7a2f2a')
      g.fillStyle='#d99c62';g.beginPath();g.ellipse(0,-42,9,12,0,0,7);g.fill()
      disc(0,-55,7,'#25304e');g.fillStyle='#b8431f'
      g.beginPath();g.moveTo(-12,-30);g.quadraticCurveTo(-34,-22,-30,18);g.lineTo(30,18);g.quadraticCurveTo(34,-22,12,-30);g.fill()
      g.beginPath();g.ellipse(0,22,46,13,0,0,7);g.fill()
      g.fillStyle='#d99c62';g.beginPath();g.moveTo(10,-28);g.lineTo(26,-14);g.lineTo(20,12);g.lineTo(6,2);g.fill()
      for(let k=-5;k<=5;k++){g.fillStyle=k%2?'#e58ca0':'#f3d9c5';g.beginPath();g.ellipse(k*9,40,6,12,k*.1,0,7);g.fill()}
      for(const k of [-1,1])for(let j=0;j<3;j++)disc(k*(44+j*5),-88+j*18,10-j*2,'#f1eee2')
    }else{
      const ring=(r,c)=>disc(0,0,r,c),n=i?12:32
      ring(62,'#23405e');ring(58,'#d2a13c');ring(54,i?'#a63a26':'#2f6d58');ring(47,'#ecd9a8');ring(44,i?'#23405e':'#a8321f')
      for(let k=0;k<n;k++){g.save();g.rotate(k*2*Math.PI/n);g.fillStyle=k%2?'#efd38a':i?'#d8653a':'#7fb0a0';g.beginPath();g.ellipse(0,-(i?34:50),i?7:3.4,i?11:5,0,0,7);g.fill();g.restore()}
      if(!i){g.save();for(const [r,c] of [[31,'#d9b14c'],[28,'#2f5f86'],[22,'#d9b14c'],[19,'#5a8f5c'],[13,'#d9b14c'],[10,'#b23a2a']])fill(c,-r,-r,2*r,2*r);g.restore();for(let k=0;k<4;k++){g.save();g.rotate(k*Math.PI/2);fill('#d9b14c',-6,-40,12,10);g.restore()}}
      ring(i?16:6,'#e9c25c');ring(i?12:4,'#8d2a20')
      for(const [x,y] of [[-48,-88],[48,-88],[-48,92],[48,92]]){disc(x,y,13,'#c89738');disc(x,y,10,i?'#3f7566':'#365f86');disc(x,y,4,'#e9d29a')}
    }
  }else if(i<6){
    const [bg,ink,a,b,d]=[['#f0c93a','#7d1420','साँझको','सङ्गीत','२७ गते · डबली'],['#f3efe6','#b01f24','रक्तदान','शिविर','शनिबार · बिहान ७ बजे'],['#2a5b8c','#ffffff','भाषा','कक्षा','नयाँ समूह खुल्यो']][i-3]
    fill('#efe9da',0,0,192,320);fill(bg,7,7,178,306)
    text(a,96,72,'46px Yatra',ink);text(b,96,122,'46px Yatra',ink);fill(ink,20,138,152,3)
    if(i===3){for(let k=0;k<9;k++)disc(26+k*17,206+12*Math.sin(k*2),9,k%2?'#d6582b':'#7d1420');fill('#7d1420',92,160,8,92);disc(96,252,24,'#7d1420');disc(96,252,10,bg)}
    else if(i===4){g.fillStyle=ink;g.beginPath();g.moveTo(96,152);g.quadraticCurveTo(142,216,96,244);g.quadraticCurveTo(50,216,96,152);g.fill();fill('#fff',90,196,12,32);fill('#fff',80,206,32,12)}
    else{text('अ क ख',96,204,'44px Yatra','#ffd76a');text('A B C',96,244,'900 34px Arial','#cfe3f5')}
    text(d,96,288,'20px Yatra',ink,160)
    for(let k=0;k<26;k++)fill('#00000012',dice(k+i*9)*192,dice(k+40)*320,3+dice(k)*40,1+dice(k+7)*2)
  }else if(i===6){
    // Strips of small packets, as they hang in front of a grocer.
    fill('#2b2119',0,0,192,320)
    for(let x=0;x<6;x++)for(let y=0;y<9;y++){
      const h=[12,38,96,205,350,30,28][(x*3+(y>>2)*(x%2))%7]
      fill(`hsl(${h} 46% ${34+9*dice(x+y*7)}%)`,x*32+2,y*36,28,33);fill('#ffffff55',x*32+4,y*36+2,24,3);fill('#ffffff44',x*32+4,y*36+29,24,2)
      disc(x*32+16,y*36+17,8,`hsl(${(h+25)%360} 50% 60%)`);fill('#e9e2d2',x*32+7,y*36+14,18,5);fill('#ffffff38',x*32+6+dice(x*y)*12,y*36+4,3,25)
    }
  }else if(i<9){
    // Fine wool shawls: soft stripes, a paisley border, a fringe.
    const hue=i===7?345:28
    fill(`hsl(${hue} 45% 78%)`,0,0,192,320)
    for(let x=0;x<192;x+=4)fill(`hsl(${hue+(i===7?0:180)*(x%48<16)} ${38+30*dice(x)}% ${46+34*dice(x+3)}%)`,x,0,4,284)
    for(let y=0;y<284;y+=3)fill('#ffffff14',0,y,192,1)
    for(let k=0;k<6;k++){const x=16+k*32;g.fillStyle=k%2?'#7a1f34':'#214b5c';g.beginPath();g.ellipse(x,250,9,16,.4,0,7);g.fill();disc(x,254,4,'#e9c987')}
    fill('#7a1f34',0,222,192,4);fill('#7a1f34',0,274,192,4)
    fill('#3a2c26',0,284,192,36);for(let x=0;x<192;x+=5)fill(`hsl(${hue} 40% ${60+20*dice(x)}%)`,x,284,3,28+6*dice(x+1))
  }else if(i===9){
    // Written on roller shutters with a stencil; only the alpha counts.
    const ink='#fff'
    text('क–२७',96,62,'62px Yatra',ink);g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(14,8,164,66)
    text('भाडामा',96,136,'52px Yatra',ink)
    text('टाँस्न मनाही छ',96,214,'34px Yatra',ink,176);fill(ink,14,226,164,4)
    text('गोदाम ➜',96,292,'48px Yatra',ink)
  }else if(i===10){
    // Stickers and what is left of old ones.
    for(let k=0;k<8;k++){
      const w=30+22*dice(k),h=36+30*dice(k+5),x=(192-w)*dice(k*3+2),y=(320-h)*dice(k*5+7)
      g.save();g.translate(x+w/2,y+h/2);g.rotate((dice(k+9)-.5)*.5)
      fill(['#e3dac6','#a8564b','#c9ac62','#5f7f9c','#ddd6c8','#6d8f79'][k%6],-w/2,-h/2,w,h)
      if(k%6===0||k%6===4)for(let j=0;j<6;j++)fill('#4a4a4a',-w/2+4,-h/2+7+j*7,(w-8)*(.5+.5*dice(k+j)),2)
      else{disc(0,-h*.12,w*.24,'#fff');fill('#fff',-w*.36,h*.22,w*.72,5)}
      g.globalCompositeOperation='destination-out';for(let j=0;j<4;j++)disc((dice(k*5+j)-.5)*w*1.2,(dice(k*7+j)-.2)*h,4+9*dice(k+j),'#000')
      g.restore()
    }
  }else if(i===11){
    fill('#e9e2cc',0,0,192,320);for(let y=0;y<320;y+=4)fill('#00000010',0,y,192,1);for(let x=0;x<192;x+=4)fill('#0000000c',x,0,1,320)
    fill('#2f7a3b',0,24,192,16);fill('#2f7a3b',0,280,192,16);text('चामल',96,128,'70px Yatra','#b3261e')
    g.strokeStyle='#2f7a3b';g.lineWidth=5;for(const k of [-1,1])for(let j=0;j<6;j++){g.beginPath();g.ellipse(96+k*(18+j*7),232-j*13,5,11,k*.7,0,7);g.stroke()}
    text('३० के.जी.',96,268,'28px Yatra','#22364f')
  }else if(i===12){
    for(let k=0;k<12;k++){
      const x=k%3*64,y=Math.floor(k/3)*80,h=[8,210,46,130,350,265][k%6]
      fill('#201a16',x,y,64,80);fill(`hsl(${h} 55% ${40+20*dice(k)}%)`,x+3,y+3,58,73);fill('#fff8',x+3,y+3,58,16);fill(`hsl(${(h+160)%360} 40% 30%)`,x+8,y+7,46,8)
      disc(x+32,y+44,13,`hsl(${(h+30)%360} 50% 75%)`);for(let j=0;j<3;j++)fill('#fffb',x+8,y+61+j*4,20+24*dice(k+j),2)
    }
  }else if(i===13){
    // Enamel number plates and a dented meter face.
    for(let k=0;k<4;k++){fill('#e8e4d6',0,k*80,192,80);fill(['#1c4f86','#1f6a4a','#8a1f22','#1c4f86'][k],5,k*80+5,182,70);text(['१२/३४७','टोल ८','५१६','२१/०९'][k],96,k*80+57,'48px Yatra','#fff');for(const x of [14,178]){disc(x,k*80+40,4,'#6b4a35')}for(let j=0;j<5;j++)disc(dice(j+k*8)*192,k*80+dice(j+k*3)*80,1+4*dice(j),'#6b4a3588')}
  }else if(i===14){
    // Knitted wool from the hills.
    fill('#7c3440',0,0,192,320)
    for(let y=0;y<320;y+=40){fill(['#7c3440','#2c4a63','#c9b48c','#38594a'][y/40%4],0,y,192,40);for(let x=0;x<192;x+=24){g.fillStyle=['#e7d6a8','#c65b38','#7c3440','#e7d6a8'][y/40%4];g.beginPath();g.moveTo(x+12,y+6);g.lineTo(x+22,y+20);g.lineTo(x+12,y+34);g.lineTo(x+2,y+20);g.fill()}}
    for(let y=0;y<320;y+=5)for(let x=y%2*3;x<192;x+=6)fill('#0000001c',x,y,3,4)
  }else{
    // A rack of slippers and cloth shoes, seen from the front.
    fill('#3a2b22',0,0,192,320)
    for(let y=0;y<5;y++){fill('#8a6a4c',0,y*64+56,192,8);for(let x=0;x<4;x++){const c=['#22252b','#7d2f2b','#c7a06a','#2f4f77','#d9d5cb','#5a3a26'][(x*2+y*3)%6];for(const k of [0,1]){g.fillStyle=c;g.beginPath();g.ellipse(x*48+13+k*21,y*64+42,9.5,15,0,0,7);g.fill();g.fillStyle='#0008';g.beginPath();g.ellipse(x*48+13+k*21,y*64+35,6,8,0,0,7);g.fill();fill('#ffffff55',x*48+7+k*21,y*64+46,12,3)}}}
  }
}

// Extend only the near city material. Keep the usual irradiance, lens fade,
// shadow, wet weather, emissive sign pass and fog, including the lamp field.
export function dressMaterial(mat){
  mat.uniforms.bazaar??={value:sheet()}
  mat.vertexShader='uniform float time,night; uniform vec3 sunDir;\n'+mat.vertexShader.replace('vP=position;',`
    vP=position;
    if(tile==100.)vP.xz+=vec2(.09,.05)*uv.y*sin(time*2.7+position.x*2.+position.z);
    if(tile==101.){
      if(night>.1||sunDir.x>-.06)vP.y=-500.;
      else vP+=vec3(1.4,.8,.45)*sin(time*.75+floor(position.y/10.));
    }`)
  mat.fragmentShader=`uniform sampler2D bazaar;
  vec4 ware(float slot,vec2 p,vec2 dx,vec2 dy){
    vec2 cell=vec2(mod(slot,4.)+4.*step(16.,slot),floor(mod(slot,16.)*.25));
    return textureGrad(bazaar,(cell+.012+.976*p)*vec2(.125,.25),dx*vec2(.122,.244),dy*vec2(.122,.244));
  }
`+mat.fragmentShader.replace('if(id==44.||id==64.)col=tex*mix(',`
    if(id==119.){
      // Printed and painted things that never light up by themselves.
      col=ware(floor(vUV.x)-128.,vec2(gl_FrontFacing?st.x:1.-st.x,st.y),ux,uy).rgb*vTint;
      #if LEVEL == 2
      if(dist<20.)col*=.93+.14*noise(vec2(vP.x+vP.z,vP.y)*37.);
      #endif
    }
    if(id==118.){
      // A roller shutter with a past. The whole part of u says which one and how wide it is.
      float code=floor(vUV.x),seed=mod(code,64.),wide=floor(code/64.)*.1;
      vec2 m=vec2((gl_FrontFacing?st.x:1.-st.x)*wide,above),gx=vec2(ux.x*wide,uy.x*wide),gy=vec2(ux.y,uy.y);
      vec4 pick=fract(vec4(seed)*vec4(.618,.327,.731,.459));
      float pressed=0.;
      #if LEVEL > 0
      if(dist<30.){
        // Knocks of handcarts and motorbikes bend whole groups of slats.
        vec2 hit=(m-vec2(wide*(.2+.6*pick.x),.55+.5*pick.y))*vec2(2.1,3.3);
        pressed=exp(-dot(hit,hit))*step(.45,pick.z);
        pressed+=.5*(noise(vec2(m.x*2.6+seed*9.,m.y*3.1))-.5);
      }
      #endif
      float rib=fract(vUV.y*12.+.32*pressed),fade=1.-smoothstep(.009,.061,abs(gy.x)+abs(gy.y));
      float roll=smoothstep(.0,.21,rib)-.65*smoothstep(.48,.98,rib);
      col=vTint*.93;
      #if LEVEL == 2
      if(dist<30.){
        vec2 p=vec2(m.x+seed*3.7,m.y);
        float fleck=noise(p*67.),soot=noise(vec2(p.x*7.,p.y*.8)),cloudy=noise(p*2.3);
        col*=.80+.22*cloudy+.12*soot;
        // Paint gives way to grey primer and rust, first at the foot and on the beads.
        float low=1.-smoothstep(.1,.95,m.y),bare=.42*noise(p*vec2(9.,14.))+.30*noise(p*31.)+.28*cloudy;
        col=mix(col,vec3(.50,.51,.50)*(.8+.3*fleck),smoothstep(.70,.80,bare+.16*low+.07*step(.82,rib)));
        col=mix(col,vec3(.41,.245,.15)*(.7+.5*fleck),smoothstep(.79,.90,bare+.23*low));
        col=mix(col,vec3(.40,.35,.29),low*low*(.35+.35*soot));
      }
      #endif
      #if LEVEL > 0
      if(dist<34.){
        // One line in stencil, and stickers round the edge.
        vec2 q=(m-vec2(wide*.5-.62+.3*(pick.w-.5),1.52+.25*pick.y))/vec2(1.24,-.52);
        if(pick.x<.62&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
          vec2 k=vec2(1./1.24,.25/.52);
          float ink=ware(25.,vec2(q.x,(q.y+floor(pick.z*3.99))*.25),gx*k.x,gy*k.y).a;
          vec3 dye=dot(vTint,vec3(.33))>.52?vec3(.13,.15,.2):vec3(.86,.84,.76);
          col=mix(col,dye,ink*(.55+.35*noise(m*19.+seed)));
        }
        vec2 s=(m-vec2(wide*(pick.z<.5?.04:.96)-(pick.z<.5?0.:.52),1.72))/vec2(.52,-.86);
        if(fract(seed*.137)>.62&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){
          vec4 paper=ware(26.,s,gx/.52,gy/.86);
          col=mix(col,mix(vec3(dot(paper.rgb,vec3(.33))),paper.rgb,.55)*(.60+.26*noise(m*23.)),paper.a*smoothstep(.22,.40,noise(m*8.+seed)));
        }
      }
      #endif
      col*=.90+fade*(.55*roll-.30)-.10*pressed;
      col*=.66+.34*smoothstep(0.,.05,min(m.x,wide-m.x));
      // The bottom rail, its handle and the lock on the hasp.
      float rail=vUV.y;
      vec2 lock=vec2(m.x-wide*.5,m.y-.36);
      if(abs(lock.x)<.16&&abs(lock.y+.02)<.012)col=vec3(.33,.32,.30);
      if(pick.w<.8){
        float body=max(abs(lock.x)-.036,abs(lock.y)-.03);
        float bow=abs(length(vec2(lock.x,max(0.,lock.y-.045)))-.026)-.006;
        if(lock.y>.03&&bow<0.)col=vec3(.62,.62,.6);
        if(body<0.)col=mix(vec3(.55,.42,.17),vec3(.86,.70,.33),smoothstep(-.03,.03,lock.x+lock.y));
        if(length(lock+vec2(0.,.006))<.007)col=vec3(.07);
      }
      n=normalize(n+vec3(.25*pressed,fade*(roll-.48)*.71+.3*pressed,.25*pressed));
      rough=.74;shine=.05;
    }
    if(id==44.||id==64.)col=tex*mix(`).replace('else if(id==79.){',`
    else if((id==79.&&vUV.x>=128.)||id==100.||id==102.){
      float slot=floor(vUV.x)-128.;
      vec2 p=vec2((id==79.&&!gl_FrontFacing)?1.-st.x:st.x,st.y);
      col=ware(slot,p,ux,uy).rgb*vTint;
      if(id==79.){shop=true;tex=col*.65;}
    }else if(id==79.){`)
}
