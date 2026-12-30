// What shows in the street that a door can be opened: a small painted board on an iron arm, with
// a plate that says open or closed, and a carved door for the houses. Also the look of the buttons.
import {KINDS,isOpen} from './doors.js'
const REACH=70
export const css=`
#doorBtn,#bedBtn,#roomBtns button{min-height:52px;max-width:400px;display:inline-flex;align-items:center;padding:7px 20px 6px 10px;gap:12px;text-align:left;border-radius:4px;font:400 20px/1.15 var(--sign);color:var(--chuna);background:var(--plate-2);border:2px solid var(--brass)}
:is(#doorBtn,#bedBtn)[hidden]{display:none}#doorBtn.shut{opacity:.86;border-color:#8d8066}
:is(#doorBtn,#bedBtn,#roomBtns) kbd{font:800 14px/1 DM,sans-serif;color:var(--lac);background:var(--chuna);border-radius:4px;border-bottom:3px solid #b9a983;padding:7px 10px 6px}
.touch :is(#doorBtn,#bedBtn,#roomBtns) kbd{display:none}.touch :is(#doorBtn,#bedBtn,#roomBtns button){padding-left:18px}
@media(hover:hover){:is(#doorBtn,#bedBtn,#roomBtns button):hover{border-color:var(--haldi)}}
#actions:has(#doorBtn:not([hidden])) #ride{display:none}
#roomBtns{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:min(940px,100%)}#roomBtns[hidden]{display:none}
#roomBtns button{pointer-events:auto}#roomBtns small{font:800 15px/1 var(--cond);color:var(--haldi);white-space:nowrap}
#roomPad{position:absolute;inset:0;touch-action:none;cursor:grab;z-index:1}
#roomTop{position:absolute;left:var(--left);top:var(--top);z-index:2;padding:8px 14px 6px;border-radius:4px;background:#17110ed4;color:var(--haldi);font:800 20px/1 var(--cond);white-space:pre;pointer-events:none}
#roomFrame{position:absolute;inset:0;pointer-events:none;z-index:1;border:min(7vw,64px) solid #3a2215;border-bottom-width:min(10vw,92px);box-shadow:inset 0 0 0 5px #6a4329,inset 0 0 90px 24px #000a}
#roomStick{position:absolute;left:calc(var(--left) + 74px);bottom:calc(var(--foot) + 74px);width:0;height:0;pointer-events:none;opacity:.75;z-index:1}
#roomStick::before{content:"";position:absolute;inset:-58px;border-radius:50%;background:#17110e59;border:2px solid #f4ead266}
#roomStick i{position:absolute;inset:-25px;border-radius:50%;background:var(--chuna)}#roomStick.on{opacity:1}
:is(#roomPad,#roomTop,#roomFrame,#roomStick)[hidden]{display:none}
.indoors>:not(#world,#overlay,#lower,#curtain,#roomPad,#roomTop,#roomFrame,#roomStick,dialog,.friendChat,#friendNames){display:none!important}
.indoors :is(#actions,#jobsOpen,#storyOpen,#pauseMoneyMenu,#flyBtn,#photoBtn){display:none!important}
.touch.indoors #roomBtns{justify-content:flex-end}
@media(max-width:700px){#roomBtns button,#doorBtn,#bedBtn{min-height:44px;font-size:16px;padding:5px 14px 4px}.touch #roomBtns{gap:7px}}
@media(max-height:480px){.touch #roomBtns button{min-height:40px;font-size:15px}.touch.indoors #lower{left:auto;right:var(--right);translate:0 0;align-items:flex-end;max-width:58%}}
`
const looks={chiya:['#8c2a1c','#ffe9b0'],momo:['#1d4d3c','#fff0c8'],kirana:['#1d4a7c','#ffdf6b'],craft:['#5c1f3f','#f0c860'],mobile:['#20303c','#7fe0ff'],lodge:['#6b3a12','#fff0c8'],home:['#5a3520','#e8c48a']}
// Each face starts with the full unit square. Only the two sides of a hanging sign
// (or the front of a door) take the picture, the other faces take the plain metal.
const plain=[8,456,40,40]
export function signBox(T,w,h,d,art,faces){
  const g=new T.BoxGeometry(w,h,d),a=g.attributes.uv
  for(let i=0;i<a.count;i++){
    const painted=faces.includes(i>>2),[x,y,width,height]=painted?art.at:plain
    let u=a.getX(i),v=a.getY(i)
    if(painted&&art.turned)[u,v]=[v,1-u]
    a.setXY(i,(x+2+u*(width-4))/512,1-(y+2+(1-v)*(height-4))/512)
  }
  return g
}
export function signs(k,doors){
  const {three:T,world,index}=k,kinds=Object.keys(KINDS),canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d'),group=new T.Group();group.visible=false;world.scene.add(group)
  const material=world.gear.material({roughness:.7,metalness:0}),shut={}
  // Cells of 256 x 128 dots: two across, three down for the trades; doors and plates below.
  const cell=n=>[(n%2)*256,Math.floor(n/2)*128,256,128]
  function paint(){
    c.fillStyle='#4a3120';c.fillRect(0,0,512,512)
    kinds.filter(k=>k!=='home').forEach((kind,n)=>{
      const [x,y,w,h]=cell(n),[back,ink]=looks[kind];c.fillStyle='#d9b868';c.fillRect(x+2,y+2,w-4,h-4);c.fillStyle=back;c.fillRect(x+9,y+9,w-18,h-18)
      c.fillStyle=ink;c.textAlign='center';c.font='400 50px Yatra,"Noto Sans Devanagari",sans-serif';c.fillText(KINDS[kind].ne,x+w/2,y+70,w-34)
      c.font='800 23px Barlow,DM,sans-serif';c.fillText(KINDS[kind].name,x+w/2,y+104,w-40)
    })
    ;[['खुला','#1f6b3a'],['बन्द','#8c2a1c']].forEach(([t,s],i)=>{c.fillStyle=s;c.fillRect(i*128,384,128,64);c.fillStyle='#fff4d8';c.textAlign='center';c.font='400 42px Yatra,"Noto Sans Devanagari",sans-serif';c.fillText(t,i*128+64,430)})
    c.fillStyle='#2c2825';c.fillRect(0,448,64,64)
    // A plank door of a brick house, with its frame, studs and ring.
    c.save();c.translate(256,384);c.fillStyle='#3c2415';c.fillRect(0,0,256,128)
    c.translate(256,0);c.rotate(Math.PI/2)
    c.fillStyle='#6b4327';c.fillRect(8,8,112,240);for(let i=0;i<5;i++){c.fillStyle=i&1?'#74492b':'#643e24';c.fillRect(10+i*22,10,21,236)}
    for(const y of [30,120,206]){c.fillStyle='#4a2c19';c.fillRect(10,y,108,14);for(let i=0;i<6;i++){c.fillStyle='#c79a4a';c.beginPath();c.arc(20+i*18,y+7,3,0,7);c.fill()}}
    c.strokeStyle='#c79a4a';c.lineWidth=4;c.beginPath();c.arc(100,150,9,0,7);c.stroke();c.restore()
  }
  const box=(...args)=>signBox(T,...args)
  const shapes={}
  const shape=kind=>shapes[kind]??=box(.035,.27,.52,{at:cell(kinds.filter(k=>k!=='home').indexOf(kind))},[0,1])
  shut.open=box(.02,.1,.2,{at:[0,384,128,64]},[0,1]);shut.closed=box(.02,.1,.2,{at:[128,384,128,64]},[0,1])
  const arm=box(.02,.02,.66,{at:plain},[]),leaf=box(1,1.95,.07,{at:[256,384,256,128],turned:true},[4])
  const ready=(async()=>{
    try{await Promise.all(['400 40px Yatra','800 20px Barlow'].map(f=>document.fonts.load(f,'चिया A')))}catch{}
    paint();material.map=new T.CanvasTexture(canvas);material.map.colorSpace=T.SRGBColorSpace;material.map.anisotropy=4
    if(doors.length){put(doors[0]);await k.warm(world.scene,group)}
  })()
  function put(d){
    const turn=Math.atan2(d.nx,d.nz),y=index.level(...d.at)??0,at=(out,side,up)=>[d.x+d.nx*out+d.nz*side,y+up,d.z+d.nz*out-d.nx*side]
    const add=(g,p)=>{const m=new T.Mesh(g,material);m.position.set(...p);m.rotation.y=turn;m.frustumCulled=false;group.add(m);return m}
    if(d.kind==='home'){
      const plate=add(shut.open,at(.09,0,1.47))
      plate.rotation.y-=Math.PI/2
      d.parts=[add(leaf,at(.04,0,.975)),plate];return
    }
    const side=Math.max(.3,d.width/2-.12)
    d.parts=[add(arm,at(.33,side,2.3)),add(shape(d.kind),at(.36,side,2.13)),add(shut.open,at(.36,side,1.93))]
  }
  // Only visit doors in the nine cells round the player. A long jump can leave
  // the previous cell behind entirely, so hide its signs on a change of cell.
  const byCell=new Map(),key=(i,j)=>i*65536+j
  for(const d of doors){
    const i=Math.floor(d.x/REACH),j=Math.floor(d.z/REACH)
    for(let x=i-1;x<=i+1;x++)for(let z=j-1;z<=j+1;z++){
      const id=key(x,z)
      if(!byCell.has(id))byCell.set(id,[])
      byCell.get(id).push(d)
    }
  }
  const none=[]
  let local=none
  return {ready,update([x,z],hour){
    const here=byCell.get(key(Math.floor(x/REACH),Math.floor(z/REACH)))??none
    if(local!==here){
      for(const d of local)if(d.parts)for(const m of d.parts)m.visible=false
      local=here
    }
    let any=false
    for(const d of local){
      const r=Math.max(Math.abs(d.x-x),Math.abs(d.z-z)),on=r<REACH
      if(on&&!d.parts)put(d)
      if(!d.parts)continue
      for(const m of d.parts)m.visible=on
      if(on){any=true;d.parts.at(-1).geometry=isOpen(d.kind,hour)?shut.open:shut.closed}
    }
    group.visible=any
    return local
  }}
}
