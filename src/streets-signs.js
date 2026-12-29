import {CanvasTexture} from 'three'
// In order around the Ring Road. Pick the next destination in the sign's
// travel direction rather than rotating a random name onto a board.
const stops=[
  [-2708,1408,'कलंकी','Kalanki'],[-1127,-2082,'बालाजु','Balaju'],
  [23,-3207,'गोङ्गबु','Gongabu'],[2310,-3730,'महाराजगञ्ज','Maharajgunj'],
  [3715,-1236,'चाबहिल','Chabahil'],[3383,-196,'गौशाला','Gaushala'],
  [3998,3025,'कोटेश्वर','Koteshwor'],[1549,5236,'सातदोबाटो','Satdobato']
]
export function destination(x,z,dx,dz){
  if(x>4200&&z>3000)return dx>0?15:6
  let best=Infinity,id=0
  for(let i=0;i<stops.length;i++){
    const [a,b]=stops[i],d=Math.hypot(a-x,b-z),ahead=((a-x)*dx+(b-z)*dz)/d
    if(d>95&&ahead>.2&&d<best){best=d;id=i}
  }
  return id
}
const signs=[...stops.map(([, ,ne,en])=>['#075e46',ne,en]),
  ['#144c85','बस बिसौनी','BUS STOP'],['#174178','ट्राफिक प्रहरी','TRAFFIC POLICE'],
  ['#d4382b','झिल्को','JHILKO • COLA'],['#144291','हिमचुली','HIMCHULI  5G'],
  ['#ce5925','मिठो चिया','MITTHO  TEA'],['#12586a','नौलो','NAULO  BANK'],
  ['#205885','आकाशे पुल','FOOTBRIDGE'],['#075e46','भक्तपुर','Bhaktapur'],
  ['#125779','बादल आँगन बैंक','BADAL ANGAN BANK'],['#12756f','उज्यालो डबली क्लिनिक','UJYALO DABALI CLINIC'],
  ['#344774','अक्षर चोक कलेज','AKSHAR CHOWK COLLEGE'],['#923c46','सुनपाखा पार्टी प्यालेस','SUNPAKHA PARTY PALACE']]
export function signTexture(){
  const c=document.createElement('canvas');c.width=1024;c.height=1536
  const g=c.getContext('2d'),tex=new CanvasTexture(c)
  tex.flipY=false;tex.anisotropy=4
  // Fit the extra two rows of commercial boards in the same GPU texture.
  const rows=signs.length/2
  function paint(){
    g.save();g.scale(1,8/rows)
    signs.forEach(([color,ne,en],id)=>{
      const direction=id<8||id===15,ad=id>=10&&id<14||id>=16
      g.save();g.translate((id%2)*512,Math.floor(id/2)*192)
      g.fillStyle=color;g.fillRect(0,0,512,192)
      g.strokeStyle='#faf6ea';g.lineWidth=5;g.beginPath();g.roundRect(10,10,492,172,14);g.stroke()
      if(direction){
        g.fillStyle='#fff';g.fillRect(440,73,13,62)
        g.beginPath();g.moveTo(409,83);g.lineTo(447,43);g.lineTo(484,83);g.lineTo(447,70);g.fill()
      }
      if(ad){
        g.fillStyle='#ffffff20'
        for(let i=0;i<9;i++){g.beginPath();g.arc(428,172,31+i*13,0,Math.PI*2);g.strokeStyle='#ffffff35';g.stroke()}
      }
      g.textAlign='center';g.fillStyle=ad?'#fff19e':'#fff'
      g.font=(id>=16?64:ad?84:64)+'px Yatra, sans-serif';g.fillText(ne,direction?215:256,ad?98:85,direction?356:449)
      g.font='bold '+(ad?43:61)+'px Arial, sans-serif';g.fillStyle='#fff';g.fillText(en,direction?215:256,153,direction?362:443)
      g.restore()
    })
    g.restore()
    tex.needsUpdate=true
  }
  paint();document.fonts.load('64px Yatra','कलंकी').then(paint)
  return tex
}
// p -> q is left to right as seen from the approaching lane.
export function board(b,p,q,y,h,id){
  b.quad([[p,y],[q,y],[q,y+h],[p,y+h]],0xffffff,97,.496,2/signs.length-.004,(id%2)*.5+.002,Math.floor(id/2)*2/signs.length+.002)
}
