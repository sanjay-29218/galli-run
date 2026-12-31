import {fields,defaults,decodeStyle,encodeStyle} from './profile.js'
import {clothes} from '../economy/catalogue.js'
import {pack,unpack} from '../economy/look.js'

const options=woman=>[
  ['skin','छाला','Skin tone','Deep|Umber|Warm|Honey|Light'],
  ['face','अनुहार','Face','Oval|Broad|Tapered'],
  ['hair','कपाल','Hair',woman?'Open|Braid|Ponytail|Shoulder':'Crop|Side part|Curls|Textured'],
  ['tint','कपालको रङ','Hair colour','Black|Dark brown|Brown|Henna'],
  ['eyes','आँखा','Eyes','Dark brown|Brown|Hazel'],
  woman?['detail','कान','Earrings','None|Gold studs|Hoops']:['detail','दाह्री','Facial hair','Shaved|Stubble|Moustache'],
  ['glasses','चस्मा','Glasses','None|Round|Square'],
  ['tika','टीका','Tika','Off|On'],
  ['build','जीउडाल','Build','Slim|Medium|Sturdy'],
  ['height','उचाइ','Height','Shorter|Medium|Taller'],
  ['top','माथिल्लो लुगा','Top','Plain|Striped'],
  ['coat','माथिल्लो लुगाको रङ','Top colour','Crimson|Forest|Teal|Ochre|Blue|Mulberry'],
  ['trousers','पाइन्ट','Trousers','Indigo|Black|Olive|Khaki'],
  ['shoes','जुत्ता','Trainers','Cream|Charcoal|Brick'],
  ['cap','टोपी','Cap','Off|On'],
  ['bag','झोला','Bag','Off|On']
]
const tabs={Face:['skin','face','eyes','tika'],Hair:['hair','tint','detail'],Clothes:['top','coat','trousers','shoes'],Extras:['glasses','cap','bag','build','height']}
const swatches={skin:'855139 a26649 c38a65 d8a27a eab997',eyes:'422818 774529 9c793c',tint:'1b1713 41271a 6a4027 924329',
  coat:'983041 2b3a34 216968 b27232 425d86 724363',trousers:'303f58 282932 5b6250 866a56',shoes:'e1d9ca 353338 853633'}
const $=id=>document.getElementById(id)

const stored=()=>{try{return JSON.parse(localStorage.getItem('galli-run-1'))}catch{}}
const has=(list,k)=>Array.isArray(list)&&list.includes(k)
// What was bought and is worn, straight from the save: the shop pack comes last of all, and nobody
// should stand in the street without their clothes till then. The rules are its own (economy/ledger.js
// and dress() in economy/index.js), so it finds nothing to change.
export function bought(s=stored()){
  const e=s?.economy,m=s?.wardrobe,mine=k=>k&&has(m?.owned,k)
  const slot=k=>{const c=e?.wear?.[k];return c!=='helmet'&&has(e?.owned,c)&&Object.hasOwn(clothes,c)&&clothes[c].slot===k?c:null}
  const coat=['teal','saffron'].indexOf(mine(m?.wear?.coat)&&m.wear.coat)+1,top=coat?null:slot('top')
  const dye=['kurta','down'].includes(top)?e.dye?.[top]:0,look=k=>k?clothes[k].look:0
  return pack({top:coat?4+coat:look(top),dye:[1,2,3].includes(dye)?dye:0,hat:m?.wear?.hat==='shell'&&mine('shell')?2:look(slot('hat')),shoes:look(slot('shoes'))})
}

// The tailor owns these slots, even if the shop pack is still on its way.
// Opening the mirror never edits the wallet or unlocks an item.
function tailor(kit){
  const s=stored(),owns=k=>k==='helmet'?has(s?.wardrobe?.owned,'shell'):has(s?.economy?.owned,k)
  const paid=kit.tailored??bought(s)
  const {top,hat,shoes}=unpack(paid)
  const list=$('tailorList')
  list.replaceChildren()
  for(const [key,item] of Object.entries(clothes)){
    const row=document.createElement('li'),price=document.createElement('span')
    row.textContent=item.ne+' · '+item.name
    price.textContent=owns(key)?'Owned':'Rs '+item.price
    row.append(price);list.append(row)
  }
  return {paid,covered:{top,coat:top,cap:hat,shoes:shoes||top===1||top===2,trousers:top===1||top===2}}
}

export function panel(world,avatars,save,ready,picture,unavailable){
  const d=document.createElement('dialog')
  d.id='characterPanel';d.setAttribute('aria-labelledby','styleTitle')
  d.innerHTML=`<header><h2 id="styleTitle"><span lang="ne">मेरो रूप</span> Customise</h2><button id="styleCancel">Cancel</button></header>
    <section class="mirror"><canvas id="turntable" tabindex="0" role="img" aria-label="Character preview. Drag or use left and right arrows to turn." width="480" height="600"></canvas>
      <div><button id="turnLeft" aria-label="Turn left">↶</button><button id="zoomFace" aria-pressed="false">Face</button><button id="turnRight" aria-label="Turn right">↷</button></div>
    </section>
    <div class="wardrobe"><div id="styleTabs" role="tablist" aria-label="Customise"></div><p id="styleNotice" role="status"></p>
      <div id="styleFields" role="group" aria-label="Free choices"></div>
      <details><summary><span lang="ne">सिलाइ पसल</span> Tailor · earn in game</summary>
        <p>Buy and wear these at the tailor’s shop. Earn rupees by taking jobs.</p><ul id="tailorList"></ul>
      </details>
    </div>
    <footer><button id="surprise">Surprise me</button><button id="styleReset">Reset</button><button id="styleSave">Save</button></footer>`
  document.body.append(d)
  const canvas=$('turntable'),zoom=$('zoomFace'),fieldsBox=$('styleFields'),notice=$('styleNotice')
  let id,model,angle,face,draft,paid,drag,frame
  const show=()=>{
    if(!model||frame)return
    frame=requestAnimationFrame(()=>{
      frame=0
      model?.paint({angle,face,code:encodeStyle(draft),wear:paid}).catch(()=>{notice.textContent='Preview unavailable.'})
    })
  }
  const turn=delta=>{angle+=delta;show()}
  function edit(){
    for(const b of fieldsBox.querySelectorAll('button'))b.setAttribute('aria-pressed',draft[b.name]===+b.value)
    for(const label of fieldsBox.querySelectorAll('output')){
      const key=label.dataset.key
      label.textContent=fieldsBox.querySelector('button[name="'+key+'"][aria-pressed=true]').title
    }
    show()
  }
  $('turnLeft').onclick=()=>turn(-.47);$('turnRight').onclick=()=>turn(.47)
  zoom.onclick=()=>{face=!face;zoom.setAttribute('aria-pressed',face);zoom.textContent=face?'Full body':'Face';show()}
  canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(drag==null||!canvas.hasPointerCapture(e.pointerId))return
    turn((drag-e.clientX)*5/canvas.clientWidth);drag=e.clientX
  }
  canvas.onlostpointercapture=()=>{drag=null}
  canvas.onkeydown=e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowRight'?.35:-.35)}
  }
  d.onkeydown=e=>e.stopPropagation()
  $('surprise').onclick=()=>{
    for(const s of fieldsBox.querySelectorAll('fieldset:enabled'))draft[s.name]=Math.floor(Math.random()*fields[s.name])
    edit()
  }
  $('styleReset').onclick=()=>{draft=defaults(id);edit()}
  $('styleCancel').onclick=()=>d.close()
  $('styleSave').onclick=()=>{
    avatars[id]=encodeStyle(draft)
    world.courier.customise(avatars[id]);save();d.close()
  }
  d.onclose=()=>{model?.close();model=null;drag=null;cancelAnimationFrame(frame);frame=0}
  const buttons=Object.keys(tabs).map((tab,i)=>{
    const b=document.createElement('button')
    b.id='tab'+tab;b.textContent=tab;b.setAttribute('role','tab')
    b.setAttribute('aria-controls','group'+tab)
    b.onclick=()=>activate(i,true)
    b.onkeydown=e=>{
      const dest={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key]
      if(dest==null)return
      e.preventDefault();buttons[dest].focus();activate(dest,true)
    }
    $('styleTabs').append(b)
    return b
  })
  function activate(i,frame){
    buttons.forEach((b,j)=>{
      b.tabIndex=i===j?0:-1
      b.setAttribute('aria-selected',i===j)
      $(b.getAttribute('aria-controls')).hidden=i!==j
    })
    d.querySelector('.wardrobe').scrollTop=0
    if(frame&&face!==(i<2))zoom.click()
  }
  function choices(shop){
    const woman=id==='heroHood',rows=options(woman)
    for(const [tab,keys] of Object.entries(tabs)){
      const group=document.createElement('div')
      group.id='group'+tab;group.setAttribute('role','tabpanel');group.setAttribute('aria-labelledby','tab'+tab)
      fieldsBox.append(group)
      for(const key of keys){
        const [,ne,en,labels]=rows.find(r=>r[0]===key)
        const row=document.createElement('fieldset'),title=document.createElement('legend')
        row.name=key;row.disabled=!!shop.covered[key]
        title.innerHTML=`<span lang="ne">${ne}</span> ${en} <output data-key="${key}"></output>`
        row.append(title)
        for(const [i,text] of labels.split('|').entries()){
          const b=document.createElement('button')
          b.name=key;b.value=i;b.title=text;b.setAttribute('aria-label',text)
          if(swatches[key]){
            b.className='swatch'
            b.style.setProperty('--ink','#'+swatches[key].split(' ')[i])
          }else{
            b.textContent=text
            if(key==='hair'){
              const image=document.createElement('i')
              image.style.backgroundPosition=(100*i/3)+'% '+(woman?'100%':'0%')
              b.prepend(image)
            }
          }
          b.onclick=()=>{draft[key]=i;edit()}
          row.append(b)
        }
        group.append(row)
      }
    }
    picture('cuts').then(url=>{if(url)fieldsBox.style.setProperty('--cuts','url("'+url+'")')})
    activate(2,false)
  }
  $('customise').disabled=false
  $('customise').onclick=async()=>{
    const trigger=$('customise')
    if(trigger.hasAttribute('aria-busy'))return
    trigger.setAttribute('aria-busy','true')
    try{await ready()}catch{unavailable();return}
    finally{trigger.removeAttribute('aria-busy')}
    if(d.open||!$('customise').closest('dialog[open]'))return
    id=world.character
    const shop=tailor(world.courier)
    draft=decodeStyle(avatars[id]);paid=shop.paid;angle=.17;face=false
    zoom.setAttribute('aria-pressed','false');zoom.textContent='Face'
    fieldsBox.replaceChildren()
    notice.textContent=paid?'Take off purchased pieces in the shop or at Mina’s board to change the clothes underneath.':''
    choices(shop)
    d.querySelector('details').open=false;d.showModal()
    d.querySelector('.wardrobe').scrollTop=0
    delete canvas.dataset.framing
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height)
    model=world.mirror(id,canvas)
    edit()
    world.fineHero(id).then(show)
  }
}
