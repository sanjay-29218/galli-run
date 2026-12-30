// The counter: one dialog for the workshop, the tailor, homes and business. In the look of Mina's
// board (src/garage.js). Mouse, touch, Tab and the arrow keys all work; B or Esc leaves.
import {vehicles,tuning,tuneCost,PAINT,PLATE,clothes,homes,trades,plateOf} from './catalogue.js'
import {LOW,MOST} from './ledger.js'
import {pictures,jacket} from '../garage.js'
const cash=n=>'Rs '+n.toLocaleString('en'),hex=n=>'#'+n.toString(16).padStart(6,'0')
const far=d=>d<950?Math.round(d/10)*10+' m':(d/1000).toFixed(1)+' km'
const ink='#17110e',wheels='<circle cx="29" cy="72" r="11" fill="#17110e"/><circle cx="29" cy="72" r="6" fill="#b9bdc0"/><circle cx="92" cy="72" r="11" fill="#17110e"/><circle cx="92" cy="72" r="6" fill="#b9bdc0"/>'
const van=c=>`<ellipse cx="60" cy="83" rx="52" ry="3.5" fill="#0006"/><path d="M8 26C8 21 11 19 15 19H82C87 19 90 21 93 26L103 45L110 49C112 50 113 52 113 55V70H8Z" fill="${c}"/><path d="M8 58H113V70H8Z" fill="#0002"/><path d="M69 26H82C85 26 87 27 88 30L95 45H69Z" fill="#33434d"/><path d="M65 20V70M38 20V70" stroke="#0005" stroke-width="1.2"/><path d="M5 65H115V72H5Z" fill="#2b2522"/><path d="M105 52L112 54V59H106Z" fill="#ffd676"/>`+wheels
const jeep=c=>`<ellipse cx="60" cy="83" rx="52" ry="3.5" fill="#0006"/><path d="M12 24H76L85 43L108 46C111 47 112 48 112 51V68H9V28C9 25 10 24 12 24Z" fill="${c}"/><path d="M17 29H42V43H17ZM46 29H73L80 43H46Z" fill="#33434d"/><path d="M14 20H72" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M44 27V67M9 56H112" stroke="#0004" stroke-width="1.2"/><path d="M4 63H116V70H4Z" fill="#2b2522"/><circle cx="106" cy="53" r="3.6" fill="#ffd676"/><path d="M4 38H9V56H4Z" fill="${ink}"/>`+wheels
const two={scooter:c=>pictures.scooter.replaceAll('#c9301c',c),bike:c=>pictures.gorkha.replaceAll('#8f1f2a',c).replaceAll('#7c1a24',c)}
const draw=(kind,i)=>{const c=hex(vehicles[kind].paints[i][2]);return kind==='taxi'?pictures.taxi:kind==='van'?van(c):kind==='jeep'?jeep(c):kind==='chari'?two.scooter(c):two.bike(c)}
const robe=(base,shade,coat)=>`<path d="M46 14C40 17 33 20 29 26C25 34 22 46 20 58L31 61L37 42L34 66H86L83 42L89 61L100 58C98 46 95 34 91 26C87 20 80 17 74 14L60 22Z" fill="${base}"/><path d="M60 22L74 14C80 17 87 20 91 26C95 34 98 46 100 58L89 61L83 42L86 66H60Z" fill="${shade}"/><path d="M40 66H58L55 84H43ZM62 66H80L77 84H65Z" fill="${coat?'#e9dfc8':base}"/>${coat?'<path d="M52 16L60 34L68 16Z" fill="#e9dfc8"/><path d="M60 38V60" stroke="#ba995f" stroke-width="2.4" stroke-dasharray="1 7" stroke-linecap="round"/>':'<path d="M52 17L68 30M54 34L66 42" stroke="#0005" stroke-width="1.6"/>'}`
const shoes=c=>['translate(8 6)','translate(30 20)'].map(t=>`<g transform="${t}"><path d="M12 34C18 34 22 32 26 30C32 38 42 42 56 44C64 45 67 49 67 54H10C9 47 9 40 12 34Z" fill="${c}"/><path d="M10 54H67V58H10Z" fill="${ink}"/><path d="M30 36L38 32M35 39L42 35" stroke="#0007" stroke-width="2"/></g>`).join('')
const cloth={
  topi:()=>`<path d="M26 60C24 42 30 30 40 27C56 21 72 24 84 32C93 38 97 48 95 60C74 68 46 68 26 60Z" fill="#e8d6c8"/>${Array.from({length:7},(_,i)=>`<path d="M${31+i*9} 34L${36+i*9} 43L${31+i*9} 52L${26+i*9} 43Z" fill="${i%2?'#c4556c':'#362129'}"/>`).join('')}<path d="M26 60C46 68 74 68 95 60L94 53C74 61 46 61 26 53Z" fill="#c4556c"/>`,
  helmet:()=>pictures.shell,hoodie:()=>jacket('#6d7075','#54575c','#85888d','#54575c'),
  kurta:i=>{const c=hex(clothes.kurta.colours[i][1]);return robe(c,c)},down:i=>{const c=hex(clothes.down.colours[i][1]);return jacket(c,c,'#0004','#0003')},
  daura:()=>robe('#3b3d4d','#30323f',true),black:()=>shoes('#2a2a2e'),brown:()=>shoes('#7a4a30')
}
const houses={room:`<path d="M20 84V40H72V84Z" fill="#a4523a"/><path d="M14 36H78V42H14Z" fill="#d8cab0"/><path d="M30 36V16H62V36Z" fill="#c9782f"/><path d="M26 16H66V11H26Z" fill="#17110e"/><path d="M42 22H52V36H42Z" fill="#33434d"/><path d="M27 50H39V64H27ZM52 50H64V64H52Z" fill="#33434d"/><rect x="84" y="24" width="18" height="16" rx="3" fill="#17110e"/><path d="M82 42H104V84H82Z" fill="#8a7861"/>`,
  flat:`<path d="M26 84V12H94V84Z" fill="#d8cab0"/>${[18,36,54].map(y=>`<path d="M34 ${y}H54V${y+11}H34ZM66 ${y}H86V${y+11}H66Z" fill="#33434d"/><path d="M30 ${y+12}H58V${y+15}H30ZM62 ${y+12}H90V${y+15}H62Z" fill="#c9782f"/>`).join('')}<path d="M52 72H68V84H52Z" fill="#a52116"/>`,
  house:`<path d="M14 84V46H78V84Z" fill="#e9dcbc"/><path d="M6 48L46 18L86 48Z" fill="#a52116"/><path d="M24 54H38V68H24Z" fill="#33434d"/><path d="M52 56H66V84H52Z" fill="#6b4526"/><circle cx="101" cy="50" r="15" fill="#1d6653"/><path d="M99 60H103V84H99Z" fill="#6b4526"/><path d="M0 84H120" stroke="#1d6653" stroke-width="5"/>`}
const svg=inside=>`<svg viewBox="0 0 120 90" aria-hidden="true">${inside}</svg>`
const TABS=[['workshop','वर्कशप','Workshop'],['tailor','लुगा पसल','Clothes'],['home','घर','Home'],['trade','धन्दा','Business']]

export function counter({ledger:l,wallet,city,here,nearest,guide,call,riding,sleep,startHere,wear,trophies,closed}){
  const dialog=document.createElement('dialog'),style=document.createElement('style')
  dialog.id='bazaar';dialog.setAttribute('aria-label','Workshop, clothes, home and business')
  style.textContent=look;document.head.append(style);document.body.append(dialog)
  let tab='workshop',message='',chosen=0,shop=false
  const acts={}
  // A button that costs something says what is missing instead of going grey without a word.
  function button(key,label,cost,act,{off='',cls='',title=''}={}){
    const short=cost>wallet.money
    acts[key]=()=>{
      if(off){message=off;return}
      if(short){message='You have '+cash(wallet.money)+'. '+cash(cost-wallet.money)+' more to go: jobs and fares pay.';return}
      const said=act();if(typeof said==='string')message=said
    }
    return `<button data-key="${key}" class="${cls}${short&&!off?' short':''}"${off||short?' aria-disabled="true"':''}${title?` aria-label="${title}" title="${title}"`:''}>${label}${cost>0?` <b>${cash(cost)}</b>`:''}</button>`
  }
  const at=what=>here(what)?'':{workshop:'Come to a workshop for that.',tailor:'Come to a tailor for that.',home:'Come to the door for that.',tea:'Come to the stall for that.'}[what]
  function way(what,text){
    const p=nearest(what)
    if(!p)return ''
    if(here(what))return `<p class="where">${text}</p>`
    return `<p class="where">Nearest ${far(p.d)}${p.at[3]?' · '+p.at[3]:''} ${button('way-'+what,'Show the way',0,()=>{guide(what);dialog.close()})}</p>`
  }
  const swatches=(key,list,now,act,cost,off)=>`<div class="swatches">${list.map(([name,,c],i)=>button(key+i,`<i style="background:${hex(c)}"></i>`,0,()=>act(i),{off:i===now?name+' it is.':off||(cost>wallet.money?'Paint costs '+cash(cost)+'.':''),cls:i===now?'on':'',title:name})).join('')}</div>`
  const pips=n=>'<span class="pips">'+[0,1,2].map(i=>`<i class="${i<n?'on':''}"></i>`).join('')+'</span>'
  function workshop(){
    const cars=l.state.cars.filter(c=>c.city===city),car=cars[chosen=Math.max(0,Math.min(chosen,cars.length-1))],no=at('workshop')
    let html=way('workshop','Nima wipes his hands. “What does she need?”')
    if(car){
      const v=vehicles[car.kind],away=l.away(car)&&'Raju’s nephew has it out. Call him back under Business first.',mounted=riding()===car
      html+=`<div class="mine">${cars.length>1?`<div class="row pickCar">${cars.map((c,i)=>button('car'+i,vehicles[c.kind].name,0,()=>{chosen=i;message=''},{cls:i===chosen?'on':''})).join('')}</div>`:''}
      <div class="car"><div class="pic">${svg(draw(car.kind,car.paint))}<span class="plate${v.public?' public':''}" lang="ne">${plateOf(car)}</span></div>
      <div><h3>${v.name}</h3><p>${v.what} · Fuel ${Math.round(car.fuel*100)}% · ${car.wear<.02?'In good order':car.wear<.3?'A few scratches':car.wear<.6?'Rattles':'Needs work, pulls badly'}</p>
      <div class="row">${button('call',mounted?'You’re on it':'Call it here',0,()=>call(car),{off:mounted?'You’re on it already.':away||''})}
      ${car.fuel<=LOW?button('can','Have a can brought',Math.min(wallet.money,20+Math.ceil(v.fill*.3)),()=>{const r=l.can(car);return r.paid?'A boy on a bicycle brings a can. '+cash(r.paid)+'.':'A can arrives. “Pay me in chiya one day.”'},{off:away||''}):''}
      ${button('fix','Repair',l.repairCost(car),()=>{l.repair(car);return 'Straight again. Only the pride is still dented.'},{off:car.wear<.02?'Nothing to repair.':no||away||''})}</div></div></div>
      ${v.paints.length>1?`<h4>Paint · ${cash(l.paintCost(car))}</h4>${swatches('paint',v.paints,car.paint,i=>{l.paint(car,i);wear();return v.paints[i][0]+'. Don’t touch for an hour.'},l.paintCost(car),no||away||'')}`:'<h4>Paint</h4><p>Taxis are white. The transport office has no sense of humour.</p>'}
      <h4>Number plate · ${cash(PLATE)}</h4><div class="row number"><label>Lot <input id="plateLot" inputmode="numeric" maxlength="2" value="${car.lot}"></label><label>Number <input id="plateNo" inputmode="numeric" maxlength="4" value="${car.no}"></label>
      ${button('plate','Have it painted',PLATE,()=>{const lot=+dialog.querySelector('#plateLot').value,n=+dialog.querySelector('#plateNo').value
        return l.plate(car,lot,n)?plateOf(car)+'. Lucky numbers cost the same.':lot===car.lot&&n===car.no?'That is your number already.':'Lot 1 to 99, number 1 to 9999, and not one you have already.'},{off:no||away||''})}</div>
      <h4>Tuning</h4><div class="tune">${Object.entries(tuning).map(([part,t])=>{const n=car.tune[part];return `<div><b>${t.name}</b>${pips(n)}<span>${n<3?t.note[n]:'All done'}</span>${n<3?button('tune-'+part,'Fit',tuneCost(car.kind,part,n),()=>{l.tune(car,part);wear();return t.note[n]+'. You’ll feel it, a little.'},{off:no||away||''}):''}</div>`}).join('')}</div>
      <div class="row end">${button('sell','Sell for '+cash(l.sellPrice(car)),0,()=>{if(message!=='Sure? Press Sell again.')return 'Sure? Press Sell again.';const got=call.sell(car);return got?'Sold for '+cash(got)+'. It looks back once.':'It is needed for the driver.'},{off:mounted?'Get off first.':no||away||'',cls:'quiet'})}</div></div>`
    }
    html+=`<h3 class="line">For sale <small>second-hand, honest, washed yesterday</small></h3><div class="goods">${Object.entries(vehicles).map(([kind,v])=>`<article><div class="pic">${svg(draw(kind,0))}<span class="tag">${cash(v.price)}</span></div><h4>${v.name}</h4><p>${v.blurb}</p>${button('buy-'+kind,'Buy',v.price,()=>{const c=l.buy(kind,city);chosen=cars.length;dialog.scrollTop=0;return v.name+' is yours. '+plateOf(c)+(l.home(city)?'. It will stand at home, or call it here.':'. Call it whenever you like.')},{off:no||(l.state.cars.length>=MOST?'Eight is enough. Sell one first.':'')})}</article>`).join('')}</div>`
    return html
  }
  function tailor(){
    const no=at('tailor'),worn=l.state.wear,helmet=wallet.goods?.wear.hat==='shell'
    return way('tailor','The tailor looks you up and down, twice. “Hajur, sit, sit.”')+`<div class="goods">${Object.entries(clothes).map(([key,c])=>{
      const mine=key==='helmet'?!!wallet.goods?.owned.includes('shell'):l.state.owned.includes(key),on=key==='helmet'?helmet:worn[c.slot]===key,dye=l.state.dye[key]??0
      return `<article class="${on?'on':''}"><div class="pic">${svg(cloth[key](dye))}<span class="tag${mine?' mine':''}">${on?'On you':mine?'Yours':cash(c.price)}</span></div><h4>${c.name} <span lang="ne">${c.ne}</span></h4><p>${c.note}</p>
      ${mine&&c.colours?swatches(key,c.colours.map(([n,s])=>[n,0,s]),on?dye:-1,i=>{l.wearing(key,i);wear(key);return c.colours[i][0]+' suits you.'},0,''):''}
      ${mine?button('wear-'+key,on?'Take off':'Put on',0,()=>{wear.toggle(key,!on);return on?c.name+' folded away.':c.name+' on. Very good.'}):button('cloth-'+key,'Buy',c.price,()=>{wear.buy(key);return c.name+' · fits as if made for you. It was.'},{off:no||''})}</article>`}).join('')}</div>`
  }
  function home(){
    const h=l.home(city),done=trophies(),medals=['gold','silver','bronze'].map(m=>[m,done.filter(t=>t.medal===m).length])
    let html=''
    if(h){
      const x=homes[h.id],own=l.mine(city,h.id),no=at('home'),left=Math.ceil((1800-h.clock)/60)
      html+=way('home','The key turns, as always, only the second time.')+`<div class="car"><div class="pic">${svg(houses[h.id])}</div><div><h3>${x.name}</h3><p>${own?'Yours. The tax office knows.':h.owed?h.owed+' week'+(h.owed>1?'s':'')+' of rent open. Didi is patient, the plants are not.':'Rent '+cash(x.rent)+' a week, next in '+left+' min of play.'}<br>Room for ${x.park} vehicle${x.park>1?'s':''} outside.</p>
      <div class="row">${button('sleep','Sleep till morning',0,()=>{const said=sleep();if(!said)dialog.close();return said},{off:no})}
      ${button('start',l.state.start?.id===h.id&&l.state.start.city===city?'You wake up here':'Always start here',0,()=>startHere(h.id)?'From now on the game begins at your door.':'The usual start again.')}
      ${h.owed?button('owed','Pay the rent',h.owed*x.rent,()=>{l.settle(city);return 'Didi counts it twice and brings tea.'}):''}
      ${own||h.owed?'':button('own','Buy it',l.homeCost(city,h.id),()=>{l.buyHome(city,h.id);return x.name+' is yours. No more rent, ever.'},{off:no})}</div></div></div>
      <h3 class="line">Trophies <small>${done.length?medals.filter(m=>m[1]).map(([m,n])=>n+' '+m).join(' · '):'the shelf is ready'}</small></h3>
      ${done.length?`<ul class="shelf">${done.slice(0,40).map(t=>`<li class="${t.medal}"><i></i><span>${t.title}</span></li>`).join('')}</ul>`:'<p>Finish a job and it gets a place on the shelf.</p>'}`
    }
    html+=`<h3 class="line">${h?'Move':'To rent'} <small>a week is half an hour of play</small></h3><div class="goods wide">${Object.entries(homes).filter(([id])=>id!==h?.id).map(([id,x])=>{
      const p=nearest('door-'+id),own=l.mine(city,id)
      return `<article><div class="pic">${svg(houses[id])}<span class="tag${own?' mine':''}">${own?'Yours':cash(x.rent)+' a week'}</span></div><h4>${x.name} <span lang="ne">${x.ne}</span></h4><p>${x.note}<br>${p.at[3]?p.at[3]+' · ':''}${far(p.d)} · to buy ${cash(x.price)}</p>
      ${here('door-'+id)?button('rent-'+id,own?'Move back in':'Rent',own?0:x.rent,()=>{l.rent(city,id);return 'Shoes off at the door. Welcome home.'},{off:h?.owed?'Pay the open rent first.':''}):button('see-'+id,'Go and see it',0,()=>{guide('door-'+id);dialog.close()})}</article>`}).join('')}</div>`
    return html
  }
  function trade(){
    const {stall,driver}=l.state,box=(what,b)=>`<div class="till"><i style="width:${b.till/trades[what].most*100}%"></i></div>`
    const S=trades.stall,D=trades.driver
    return `<p>Money that comes in while you play. Not much, and only until the box is full.</p><div class="goods wide">
    <article><div class="pic">${svg('<path d="M14 84V36H106V84" fill="#6b4526"/><path d="M8 36L20 16H100L112 36Z" fill="#a52116"/><path d="M31 36L38 16H54L52 36ZM71 36L68 16H84L91 36Z" fill="#f4ead2"/><path d="M14 58H106V64H14Z" fill="#c9782f"/><path d="M46 58V50C46 46 50 44 56 44H62C68 44 70 47 70 50V58Z" fill="#b9bdc0"/><path d="M70 50L78 46" stroke="#b9bdc0" stroke-width="4"/><path d="M84 50H92V58H84ZM26 50H34V58H26Z" fill="#e0a05a"/>')}<span class="tag${stall?' mine':''}">${stall?cash(Math.floor(stall.till))+' in the box':cash(S.price)}</span></div>
    <h4>${S.name} <span lang="ne">${S.ne}</span></h4><p>${S.note} Rs ${S.pay} a minute, up to ${cash(S.most)}.</p>${stall?box('stall',stall):''}
    ${stall&&stall.city!==city?'<p>It stands in the other city.</p>':!here('tea')?button('way-tea',stall?'Fetch the money':'Go and see it',0,()=>{guide('tea');dialog.close()}):stall?button('take','Empty the box',0,()=>{const n=l.collect('stall');return n?cash(n)+' and a glass of milk tea.':'Give it a minute. The milk is still boiling.'}):button('open','Buy the stall',S.price,()=>{l.open(city);return 'Yours. The first glass is on the house, and the house is you.'})}</article>
    <article><div class="pic">${svg(pictures.taxi)}<span class="tag${driver?' mine':''}">${driver?cash(Math.floor(driver.till))+' earned':cash(D.price)}</span></div>
    <h4>${D.name}</h4><p>${D.note} Rs ${D.pay} a minute, up to ${cash(D.most)}.</p>${driver?box('driver',driver):''}
    ${driver?button('fares','Have it sent',0,()=>{const n=l.collect('driver');return n?cash(n)+' sent to your phone.':'He has only just found a passenger.'})+button('back','Call the taxi back',0,()=>{l.dismiss();return 'Back home, with the seat moved all the way forward.'},{cls:'quiet'}):
      button('hire','Hire him',D.price,()=>{const taxi=l.state.cars.find(c=>c.kind==='taxi');if(riding()===taxi)return 'Get out of the taxi first.';l.hire();call.remove(taxi);return 'He starts at once. “Ring Road is mine now, dai.”'},{off:l.state.cars.some(c=>c.kind==='taxi')?'':'You need a taxi of your own first.'})}</article></div>`
  }
  function render(focus){
    const y=dialog.scrollTop
    for(const k in acts)delete acts[k]
    dialog.innerHTML=`<header><nav role="tablist">${TABS.map(([id,ne,en])=>`<button role="tab" data-tab="${id}" aria-selected="${id===tab}"><span lang="ne">${ne}</span>${en}</button>`).join('')}</nav><strong>${cash(wallet.money)}</strong><button data-close aria-label="Close">Close</button></header>
      <main>${{workshop,tailor,home,trade}[tab]()}</main><footer role="status"></footer>`
    dialog.querySelector('footer').textContent=message
    dialog.scrollTop=y
    if(focus)(dialog.querySelector(`[data-key="${focus}"]`)??dialog.querySelector('[aria-selected=true]')).focus({preventScroll:true})
  }
  function choose(id){tab=id;message='';render();dialog.scrollTop=0;dialog.querySelector('[aria-selected=true]').focus({preventScroll:true})}
  dialog.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if('close' in b.dataset)dialog.close()
    else if(b.dataset.tab)choose(b.dataset.tab)
    else if(acts[b.dataset.key]){acts[b.dataset.key]();if(dialog.open)render(b.dataset.key)}
  }
  // The game's own keys must not hear what is typed here.
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const typing=e.target.tagName==='INPUT'
    if(e.code==='KeyB'&&!typing){e.preventDefault();dialog.close();return}
    const n=typing?-1:['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code)
    if(n>=0){choose(TABS[n][0]);return}
    if(typing&&e.key==='Enter'){acts.plate?.();render('plate');return}
    if(!/^Arrow/.test(e.code)||typing)return
    e.preventDefault()
    // To the closest button in that direction, as one sees it.
    const from=document.activeElement.getBoundingClientRect(),[dx,dy]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code]
    let best=null,score=Infinity
    for(const b of dialog.querySelectorAll('button,input')){
      if(b===document.activeElement)continue
      const r=b.getBoundingClientRect(),x=r.left+r.width/2-from.left-from.width/2,y=r.top+r.height/2-from.top-from.height/2
      const along=x*dx+y*dy,across=Math.abs(x*dy)+Math.abs(y*dx)
      if(along>4&&along+across*2.5<score){score=along+across*2.5;best=b}
    }
    best?.focus();best?.scrollIntoView({block:'nearest'})
  }
  dialog.onkeyup=e=>e.stopPropagation()
  dialog.addEventListener('close',closed)
  return {get open(){return dialog.open},show(id=tab){tab=id;message='';render();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;dialog.querySelector('[aria-selected=true]').focus({preventScroll:true})}}
}
const look=`
#bazaar{width:min(1060px,calc(100% - 24px));max-height:min(94%,calc(100% - 20px));padding:7px 0 0;color:var(--chuna);background:var(--teeth) repeat-x top/12px 7px,var(--lac);border:2px solid var(--brass);border-radius:4px;box-shadow:0 0 0 3px var(--lac),0 20px 60px #000c;font:15px/1.45 DM,sans-serif;scrollbar-color:#6a5442 transparent;user-select:none;-webkit-user-select:none}
#bazaar::backdrop{background:#140c09b8}
#bazaar :is(h3,h4,p,small){margin:0;padding:0;border:0;text-shadow:none;color:inherit}
#bazaar header{position:sticky;top:-7px;z-index:2;display:flex;align-items:center;gap:12px;padding:8px 12px 8px 16px;background:var(--lac);border-bottom:2px solid #c49a4a66}
#bazaar nav{display:flex;gap:4px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}
#bazaar button{min-height:44px;padding:0 14px;border:2px solid var(--brass);border-radius:3px;font:700 15px/1.1 DM,sans-serif;color:var(--chuna);background:#2a1f18}
#bazaar nav button{flex:none;flex-direction:column;gap:1px;border-color:transparent;background:none;font-size:13px}
#bazaar nav span{font:400 19px/1.25 var(--sign);color:var(--haldi)}
#bazaar nav [aria-selected=true]{background:var(--sindoor);border-color:var(--haldi)}#bazaar nav [aria-selected=true] span{color:#fff}
#bazaar strong{font:800 28px/1 var(--cond);color:var(--haldi);white-space:nowrap;font-variant-numeric:tabular-nums}
#bazaar button b{color:var(--haldi);font-variant-numeric:tabular-nums}
#bazaar button:focus-visible,#bazaar input:focus-visible{outline:3px solid #fff;outline-offset:2px;box-shadow:none}
#bazaar button[aria-disabled]{border-color:#c49a4a55;color:var(--soft)}#bazaar button.short b{color:#ffab94}
#bazaar button.on{background:var(--sindoor);border-color:var(--haldi)}
#bazaar button.quiet{border-color:transparent;background:none;color:var(--soft)}
@media(hover:hover){#bazaar button:not([aria-disabled],.on,[aria-selected=true]):hover{border-color:var(--haldi);color:var(--haldi)}}
#bazaar main{padding:16px 24px 24px}
#bazaar h3{font:400 28px/1.2 var(--sign)}#bazaar h3.line{margin:26px 0 12px;padding-top:16px;border-top:2px solid #c49a4a66}
#bazaar h3 small{display:inline;font:700 14px DM,sans-serif;letter-spacing:0;color:var(--soft)}
#bazaar h4{margin:16px 0 8px;font:700 15px/1.3 DM,sans-serif}#bazaar h4 span{font:400 16px/1 var(--sign);color:var(--haldi)}
#bazaar p{font-size:14px;color:var(--soft)}#bazaar .where{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;margin-bottom:16px;font-size:16px;color:var(--chuna)}
#bazaar .row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}#bazaar .row.end{justify-content:flex-end;margin-top:8px}#bazaar .pickCar{margin-bottom:14px}
#bazaar .car{display:grid;grid-template-columns:minmax(150px,260px) minmax(0,1fr);gap:20px;align-items:center}#bazaar .car p{margin:4px 0 12px}
#bazaar .pic{position:relative;padding:12px 8px 0;border-bottom:6px solid #6b4526;box-shadow:0 5px 8px -3px #000;background:radial-gradient(75% 70% at 50% 12%,#b98a55,#7a5433 55%,#4d3422)}
#bazaar .pic svg{width:100%;max-width:190px;height:auto;margin:auto;stroke:none}
#bazaar .plate,#fuel .plate{font:400 17px/1 var(--sign);padding:5px 9px 2px;border:2px solid #fff;border-radius:3px;color:#fff;background:#b3121d;white-space:nowrap}
#bazaar .plate{position:absolute;left:50%;bottom:-15px;translate:-50% 0}#bazaar .plate.public,#fuel .plate.public{background:#111}
#bazaar .tag{position:absolute;left:0;top:0;padding:4px 8px 3px;font:800 16px/1 var(--cond);color:var(--lac);background:var(--haldi);font-variant-numeric:tabular-nums}
#bazaar .tag.mine{color:var(--chuna);background:var(--leaf)}#bazaar .on .tag{color:#fff;background:var(--sindoor)}#bazaar .on>.pic{outline:2px solid var(--haldi)}
#bazaar .goods{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px 14px}#bazaar .goods.wide{grid-template-columns:repeat(2,minmax(0,1fr))}
#bazaar article{display:flex;flex-direction:column}#bazaar article h4{margin:12px 0 3px}#bazaar article p{margin-bottom:10px;font-size:13px;line-height:1.4}#bazaar article>button{margin-top:auto}#bazaar article>button+button{margin-top:6px}
#bazaar .swatches{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}#bazaar .swatches button{width:44px;padding:0}#bazaar .swatches i{width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1px #fff5,inset 0 -5px 8px #0004}
#bazaar input{width:84px;min-height:44px;padding:0 10px;border:2px solid var(--brass);border-radius:3px;font:800 22px var(--cond);color:var(--chuna);background:#2a1f18;user-select:text;-webkit-user-select:text}
#bazaar label{display:flex;align-items:center;gap:8px;font-weight:700}
#bazaar .tune>div{display:grid;grid-template-columns:74px 62px minmax(0,1fr) auto;align-items:center;gap:12px;min-height:52px;border-top:1px solid #c49a4a44}#bazaar .tune span{font-size:14px;color:var(--soft)}
#bazaar .pips{display:flex;gap:5px}#bazaar .pips i{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 2px #8a7861}#bazaar .pips .on{background:var(--haldi);box-shadow:none}
#bazaar .shelf{display:flex;flex-wrap:wrap;gap:8px 18px;margin:0;padding:0;list-style:none}#bazaar .shelf li{display:flex;align-items:center;gap:8px;font-size:14px}
#bazaar .shelf i{width:18px;height:18px;border-radius:50%;background:#f7b71d;box-shadow:inset 0 0 0 3px #0003}#bazaar .silver i{background:#c3c8cc}#bazaar .bronze i{background:#b9713a}
#bazaar .till{height:8px;margin-bottom:10px;background:#3a2b22}#bazaar .till i{display:block;height:100%;background:var(--haldi)}
#bazaar footer{position:sticky;bottom:0;z-index:2;padding:11px 24px;font-weight:700;color:var(--haldi);background:var(--lac);border-top:2px solid #c49a4a66}#bazaar footer:empty{display:none}
#bazaar main>p+.goods{margin-top:12px}
@media(max-width:800px){#bazaar .goods{grid-template-columns:repeat(2,minmax(0,1fr))}#bazaar main{padding-inline:14px}}
@media(max-width:560px){#bazaar .car{grid-template-columns:1fr}#bazaar .tune>div{grid-template-columns:64px 58px 1fr}#bazaar .tune>div span:not(.pips){grid-column:1/-1;grid-row:2;padding-bottom:8px}#bazaar header{flex-wrap:wrap;gap:6px}#bazaar nav{order:3;flex-basis:100%}#bazaar strong{flex:1}#bazaar nav{gap:2px}#bazaar nav button{flex:1 0 auto;padding:0 5px}#bazaar nav span{font-size:17px}}
#spend{min-height:52px;max-width:330px;padding:7px 20px 6px 10px;gap:12px;text-align:left;border-radius:4px;font:400 21px/1.15 var(--sign);color:var(--chuna);background:var(--plate-2);border:2px solid var(--haldi)}
#spend small{display:block;font:700 13px/1.35 DM,sans-serif}#spend kbd{font:800 14px/1 DM,sans-serif;color:var(--lac);background:var(--chuna);border-radius:4px;border-bottom:3px solid #b9a983;padding:7px 10px 6px}.touch #spend kbd{display:none}.touch #spend{padding-left:18px}
#fuel{order:-1;align-self:flex-end;display:flex;flex-direction:column;align-items:flex-end;gap:7px;margin-right:12px;text-shadow:none}#fuel .plate{font-size:15px}
#fuel .gauge{display:flex;align-items:center;gap:6px}#fuel .gauge svg{width:17px;height:17px;color:var(--chuna);filter:drop-shadow(0 1px 2px #000)}#fuel .gauge i{display:block;width:84px;height:7px;background:#17110eb0;box-shadow:0 0 0 1px #0006}#fuel .gauge b{display:block;height:100%;font-size:0;background:var(--haldi);transform-origin:0 0}
#fuel.low .gauge svg{color:#ff8b6b}#fuel.low .gauge b{background:#e8432c}
#shopSign{position:absolute;left:0;top:0;padding:6px 12px 3px;border-radius:3px;font:400 18px/1.15 var(--sign);text-align:center;color:#fff;background:var(--sindoor);border:2px solid var(--haldi);pointer-events:none;will-change:transform}#shopSign small{display:block;font:700 12px/1.3 DM,sans-serif}
.atlas :is(#shopSign,#spend,#fuel){display:none}
#pauseMoneyMenu{width:100%;min-height:50px;margin:0 0 12px;padding:7px 15px 0;border-radius:3px;font:400 20px/1 var(--sign);color:#fff;background:var(--teeth) repeat-x top/12px 7px,var(--leaf);border:2px solid var(--haldi)}
`
