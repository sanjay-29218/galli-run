// Ordered by bearing, in the game's east/south metres. Height is relative to
// local terrain. The target is the object itself, not the map's arrival stop.
export const sights=[
  ['वीर अस्पताल','Bir Hospital',433,124,17],
  ['रानी पोखरी','Rani Pokhari',624,-200,7],
  ['रत्नपार्क','Ratna Park',618,-12,6],
  ['टुँडिखेल','Tundikhel',604,342,1],
  ['विमानस्थल','Tribhuvan Airport',4740,680,14],
  ['सिंहदरबार','Singha Durbar',1492,894,19],
  ['दशरथ रंगशाला','Dasharath Stadium',580,1217,12],
  ['पाटन दरबार','Patan Durbar',1574,3588,20],
  ['स्वयम्भू','Swayambhu',-1835,-990,101],
  ['वसन्तपुर','Basantapur',-189,229,26]
]
export function lookout(){
  let overlay,badge,reticle,labels,active,focus,held=0
  const leave={kind:'leave',label:'Step back · फर्कनुहोस्'}
  const lean={kind:'lean',label:'Lean on railing · दृश्य हेर्नुहोस्'}
  function create(){
    const el=(type,parent,style,text)=>{
      const node=document.createElement(type)
      node.style.cssText=style
      if(text)node.textContent=text
      parent.append(node)
      return node
    }
    const stage=document.getElementById('stage')
    overlay=el('div',stage,'position:absolute;inset:0;pointer-events:none;overflow:hidden')
    overlay.id='towerLens'
    stage.insertBefore(overlay,document.getElementById('overlay'))
    reticle=el('div',overlay,'position:absolute;top:50%;left:50%;width:16px;height:16px;border:1px solid #fff6de;border-radius:50%;box-shadow:0 0 2px #201c18;transform:translate(-50%,-50%)')
    badge=el('span',overlay,'position:absolute;left:50%;bottom:23%;transform:translateX(-50%);font:600 14px DM,sans-serif;text-align:center;text-shadow:0 1px 4px black;color:#fff4d8;white-space:pre-line')
    labels=sights.map(([ne,en])=>{
      const node=el('div',overlay,'position:absolute;text-align:center;font:600 12px DM,sans-serif;white-space:nowrap;transform:translate(-50%,-100%);text-shadow:0 1px 3px black,0 0 7px #1a100d;background:#17161299;border-radius:3px;padding:3px 7px;color:#fff9e8')
      el('div',node,'font:16px var(--sign)',ne).lang='ne'
      el('span',node,'',en)
      const line=el('i',node,'position:absolute;top:100%;left:50%;width:1px;background:#ffe4aa')
      el('i',line,'position:absolute;bottom:-2px;left:-2px;width:5px;height:5px;border-radius:50%;background:#ffdf92')
      return {node,line}
    })
  }
  function end(kit){
    if(active)kit.lens(null)
    active=null;held=0
    if(overlay)overlay.hidden=true
  }
  function prompt(s,busy,a,kit){
    if(busy||s.interior!=='Dharahara'||s.airborne||s.lift){
      end(kit)
      return s.lift?null:a
    }
    if(active)return leave
    if(!a&&s.y>62&&kit.rim(s.pos))return lean
    return a
  }
  function use(a,kit){
    if(a===leave){end(kit);return true}
    if(a.kind==='glasses'||a===lean){
      active=a
      kit.lens(a)
      kit.play('tap')
      return true
    }
    if(a.trip){
      if(kit.lift(a)){kit.play('tap');kit.notify(a.label,1600)}
      return true
    }
    return false
  }
  function draw(s,kit,world,width,height,dt){
    if(!active&&!s.lift){if(overlay)overlay.hidden=true;return}
    if(!overlay)create()
    overlay.hidden=false
    const lens=active?.kind==='glasses'
    reticle.hidden=!lens
    overlay.style.background=lens?'radial-gradient(ellipse closest-side,#0000 72%,#090e16aa 97%,#05070c 116%)':s.lift?'linear-gradient(90deg,#10161a 1%,#6a797f 2%,transparent 3% 97%,#6a797f 98%,#10161a 99%)':''
    const found=kit.record()
    let best=-1,distance=.077*height
    const placed=[]
    labels.forEach(({node,line},i)=>{
      const [,,x,z,h]=sights[i],q=lens&&world.project([x,z],h)
      node.hidden=!q||q[0]<56||q[0]>width-56||q[1]<68||q[1]>height*.88
      if(node.hidden)return
      const [u,v]=q,d=Math.hypot(u-width/2,v-height/2)
      if(d<distance){best=i;distance=d}
      let top=v-19
      while(placed.some(([x,y])=>Math.abs(u-x)<142&&Math.abs(top-y)<48))top-=48
      if(top<44){node.hidden=true;return}
      placed.push([u,top])
      node.style.left=u+'px';node.style.top=top+'px';line.style.height=v-top+'px'
      node.style.color=found.includes(i)?'#ffdc92':'#fff'
    })
    if(best!==focus){held=0;focus=best}
    if(best>=0&&!found.includes(best)&&(held+=dt)>.5){
      kit.record(best,sights.length)
      kit.play('tap')
    }
    if(lens){
      const n=kit.record().length
      badge.textContent=world.magnification.toFixed(1)+'×   ·   '+n+' / '+sights.length+'\nCentre a landmark · Scroll or pinch to zoom'
    }else badge.textContent=s.lift?'धरहरा   '+(s.lift.to>s.lift.from?'↑':'↓')+'   '+Math.round((s.y-2.38)/3):''
  }
  return {use,prompt,draw}
}
