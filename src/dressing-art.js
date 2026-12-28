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
  const c=document.createElement('canvas');c.width=768;c.height=1280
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
    tex.needsUpdate=true
  }
  draw();document.fonts.load('50px Yatra','पदयात्रा').then(draw)
  return tex
}

// Extend only the near city material. Keep the usual irradiance, lens fade,
// shadow, wet weather, emissive sign pass and fog, including the lamp field.
export function dressMaterial(mat){
  mat.uniforms.bazaar={value:sheet()}
  mat.vertexShader='uniform float time,night; uniform vec3 sunDir;\n'+mat.vertexShader.replace('vP=position;',`
    vP=position;
    if(tile==100.)vP.xz+=vec2(.09,.05)*uv.y*sin(time*2.7+position.x*2.+position.z);
    if(tile==101.){
      if(night>.1||sunDir.x>-.06)vP.y=-500.;
      else vP+=vec3(1.4,.8,.45)*sin(time*.75+floor(position.y/10.));
    }`)
  mat.fragmentShader='uniform sampler2D bazaar;\n'+mat.fragmentShader.replace('else if(id==79.){',`
    else if((id==79.&&vUV.x>=128.)||id==100.||id==102.){
      float slot=floor(vUV.x)-128.;
      vec2 p=vec2((id==79.&&!gl_FrontFacing)?1.-st.x:st.x,st.y);
      vec2 uv=(vec2(mod(slot,4.),floor(slot*.25))+.012+.976*p)*.25;
      col=textureGrad(bazaar,uv,ux*.244,uy*.244).rgb*vTint;
      if(id==79.){shop=true;tex=col*.65;}
    }else if(id==79.){`)
}
