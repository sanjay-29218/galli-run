// Settings > Graphics: every part of the picture by itself, what it asks of this device, and
// the picture's own dials. The level above it stays the simple way: a part follows the level
// until it is given a value of its own.
import {Q,NAMES,mine,customise,advice,strain} from './quality.js'
import {look,NORMAL} from './look.js'
const KEY='galli-graphics',$=id=>document.getElementById(id)
const steps=[['','Auto'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']]
const rows={
  picture:['Picture size',[['','Automatic'],['0.5','50%'],['0.75','75%'],['1','100%']]],
  textures:['Textures',steps],surface:['Walls and ground',steps],shadows:['Shadows',steps],
  edges:['Smooth edges',[['','Auto'],['0','Off'],['2','2×'],['4','4×']]],
  effects:['Glow and soft shade',[['','Auto'],['off','Off'],['on','On']]],
  distance:['View distance',steps],trees:['Trees',steps],people:['People',steps],traffic:['Traffic',steps]
}
const dials={brightness:['Brightness',.6,1.5],contrast:['Contrast',.7,1.4],colour:['Colour',0,1.8],sharpness:['Sharpness',0,1.5],haze:['Haze',0,2.5]}
const cap=s=>s[0].toUpperCase()+s.slice(1)
export function graphicsMenu({changed,redraw}){
  let saved={}
  try{saved=JSON.parse(localStorage.getItem(KEY))??{}}catch{}
  customise(saved.parts??{})
  for(const k in dials){const v=saved.look?.[k];if(Number.isFinite(v))look[k].value=Math.min(dials[k][2],Math.max(dials[k][1],v))}
  const store=()=>{try{localStorage.setItem(KEY,JSON.stringify({parts:mine,look:Object.fromEntries(Object.keys(dials).map(k=>[k,look[k].value]))}))}catch{}}
  const box=$('graphics'),selects={},sliders={}
  const row=(name,control)=>{const l=document.createElement('label');l.append(name,control);return l}
  const partBox=box.querySelector('.parts'),lookBox=box.querySelector('.looks')
  for(const [part,[name,values]] of Object.entries(rows)){
    const s=selects[part]=document.createElement('select')
    s.append(...values.map(([v,text])=>new Option(text,v)));s.value=mine[part]??''
    s.onchange=()=>{customise({...mine,[part]:s.value});store();changed();show()}
    partBox.append(row(name,s))
  }
  for(const [k,[name,min,max]] of Object.entries(dials)){
    const i=sliders[k]=document.createElement('input')
    Object.assign(i,{type:'range',min,max,step:.02});i.value=look[k].value
    i.oninput=()=>{look[k].value=+i.value;redraw()};i.onchange=store
    lookBox.append(row(name,i))
  }
  $('plainGraphics').onclick=()=>{
    customise({});for(const k in dials)sliders[k].value=look[k].value=NORMAL[k]
    for(const k in rows)selects[k].value=''
    store();changed();show()
  }
  const quality=$('quality'),names=Object.fromEntries([...quality.options].map(o=>[o.value,o.textContent]))
  function show(){
    const best=NAMES.indexOf(advice()),level=quality.value==='auto'?Q.name:quality.value,over=NAMES.indexOf(level)-best
    for(const o of quality.options)if(o.value!=='auto'){
      const d=NAMES.indexOf(o.value)-best
      o.textContent=names[o.value]+(d===0?' · recommended':d===1?' · heavy':d>1?' · too heavy':'')
    }
    const load=strain(level),custom=Object.keys(mine).length>0
    // Three steps, in words as well as in colour.
    const state=over>1||load>1.6?'bad':over>0||load>.95?'warn':'good'
    const bar=$('strain');bar.dataset.state=state;bar.firstElementChild.style.width=Math.round(Math.min(1,load/2)*100)+'%'
    $('strainText').textContent=state==='bad'?'Too heavy for this device: expect slow, jumpy pictures.':
      state==='warn'?'Heavy for this device: may not stay smooth.':'Estimated to fit this device.'
    $('qualityWarning').hidden=state==='good'||quality.value==='auto'&&!custom
    const warning=state==='bad'?'Too heavy for this device.':'May run slowly on this device.'
    $('qualityWarning').textContent=state==='good'?'':warning+(over>0?' '+cap(advice())+' is recommended.':
      custom?' Use Back to normal in Graphics to reset custom settings.':'')
    $('deviceNote').textContent=quality.value==='auto'?cap(Q.name)+' graphics · chosen for this device':cap(level)+' graphics'+(over>0?' · heavy for this device':'')
    box.querySelector('summary small').textContent=custom?'Changed by you':''
  }
  quality.addEventListener('change',()=>queueMicrotask(show));addEventListener('galli-level',show);addEventListener('galli-advice',show)
  addEventListener('resize',show)
  show()
  return {show}
}
