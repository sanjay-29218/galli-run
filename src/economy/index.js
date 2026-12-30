import {work} from '../work/index.js'
// What the money is for: ties the rules (ledger.js) to the street, the player and the menu.
// Loaded after Play as the pack `economy` (open.js). Another city needs only its part of sites.js.
import {vehicles,clothes,homes,setup,plateOf} from './catalogue.js'
import {ledger,LIMP,LOW} from './ledger.js'
import {sites} from './sites.js'
import {pack} from './look.js'
import {counter} from './menu.js'
const $=id=>document.getElementById(id),cash=n=>'Rs '+n.toLocaleString('en')
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const PUMP='<svg viewBox="0 0 24 24"><path d="M4 21V4h9v17M2 21h13M6 7h5v4H6zM13 11h2v6a2 2 0 0 0 4 0V9l-3-3"/></svg>'
// How close one has to come, on foot and with a vehicle.
const REACH={pump:9,workshop:10,tailor:7,tea:7,home:8}
const SIGNS={pump:['पेट्रोल पम्प','Petrol pump'],workshop:['वर्कशप','Workshop'],tailor:['सूचीकार','Tailor'],tea:['चिया पसल','Tea stall'],home:['घर','Home']}

export function economy({session,world,index,jobs,notify,way,audio,release,fight,resume,online,city=globalThis.POKHARA?'pokhara':'kathmandu'}){
  const wallet=jobs.wallet,here=sites[city],l=ledger(wallet.saved,wallet,()=>wallet.keep(l.state)),{state}=l
  const duty=work({world,index,session,jobs,way,audio,fight,notify,online,city})
  jobs.work=duty
  // One list of places to look through a few times a second: [kind, at, home id].
  const spots=[]
  for(const [kind,list] of [['pump',here.pumps],['workshop',here.workshops],['tailor',here.tailors],['tea',here.tea]])for(const at of list)spots.push({kind,at})
  for(const h of here.homes)spots.push({kind:'home',at:h.at,home:h.id,park:h.park})
  const doorOf=id=>spots.find(p=>p.home===id)
  let boosting=false,s=session.state(),near=null,car=null,last=null,look=0,check=0,shown='',fuel=-1,placed=null

  // ---------- own vehicles ----------
  const body=c=>({colour:vehicles[c.kind].paints[c.paint][1],load:0,mine:{id:c.id,name:vehicles[c.kind].name,tune:setup(c)}})
  const inStreet=c=>world.cars().find(o=>o.mine?.id===c.id)
  const ridden=()=>{const id=s.ride?.fleet?.mine?.id;return id==null?null:state.cars.find(c=>c.id===id)??null}
  const clearAway=c=>{const o=inStreet(c);if(o)world.take(o)}
  function call(c){
    s=session.state()
    if(jobs.state())return 'Finish the job first.'
    if(s.ride)return 'Get off this one first.'
    if(s.airborne||s.onRoof||s.water||s.interior||fight?.incapacitated())return 'Stand on the street first.'
    clearAway(c)
    const kind=c.kind,place=session.spot(kind,s.pos,s.heading)
    session.mount(kind,place.at,place.heading,undefined,body(c));world.recenter(place.heading)
    audio.play(session.state().ride.type==='bike'?'mount':'doorClose')
    menu.close();notify('Raju’s boys brought it round · '+plateOf(c),3200)
    return ''
  }
  // The mechanic already collected payment. Clear the saved wear without another sale.
  function serviced(id){
    const c=state.cars.find(c=>c.id===id)
    if(c){c.wear=0;refresh();wallet.keep(state)}
  }
  const repair=l.repair
  l.repair=c=>{
    if(!repair(c))return false
    world.damage?.serviced(c.id);refresh();return true
  }
  call.sell=c=>{const got=l.sell(c);if(got)clearAway(c);return got}
  call.remove=clearAway
  // At home they stand outside, from the first moment one comes near.
  function parkAtHome(){
    const h=l.home(city),door=h&&doorOf(h.id)
    if(!door){placed=null;return}
    if(placed?.id!==h.id)placed={id:h.id,cars:new Set()}
    const d=distance(s.pos,door.at)
    if(d>220){placed.cars.clear();return}
    if(d>130||!world.cars().length)return
    let n=0
    for(const c of state.cars){
      if(n>=homes[h.id].park)break
      if(c.city!==city||l.away(c)||placed.cars.has(c.id)||c===ridden()||inStreet(c))continue
      const place=door.park.find(p=>distance(p,s.pos)>2.5&&!world.cars().some(o=>distance([o.x,o.z],p)<5.5))
      if(!place)break
      world.park(c.kind,place[0],place[1],Math.PI-place[2],0,0,body(c));placed.cars.add(c.id);n++
    }
  }
  function refresh(){
    const r=s.ride
    if(car&&r?.fleet){r.fleet.mine.tune=setup(car);r.fleet.colour=vehicles[car.kind].paints[car.paint][1]}
    for(const c of state.cars){
      if(c===car)continue
      const o=inStreet(c)
      if(o){o.mine.tune=setup(c);o.colour=vehicles[c.kind].paints[c.paint][1]}
    }
  }

  // ---------- clothes ----------
  // The newest choice counts: what was put on at Mina's board since takes the bought piece off.
  let worn=0
  function dress(){
    const m=wallet.goods?.wear??{}
    if(m.coat&&state.wear.top)state.wear.top=undefined
    if(m.hat&&state.wear.hat)state.wear.hat=undefined
    const {top,hat,shoes}=state.wear
    worn=pack({top:m.coat?m.coat==='teal'?5:6:top?clothes[top].look:0,dye:top&&!m.coat?state.dye[top]??0:0,hat:m.hat?2:hat?1:0,shoes:shoes?clothes[shoes].look:0})
  }
  function wear(key){
    refresh()
    const slot=clothes[key]?.slot,m=wallet.goods
    if(m&&slot==='top'&&state.wear.top&&m.wear.coat)wallet.buy(m.wear.coat)
    if(m&&slot==='hat'&&state.wear.hat&&m.wear.hat)wallet.buy('shell')
    dress();audio.play('tap',{gain:.3})
  }
  wear.toggle=(key,on)=>{
    if(key==='helmet'){if(on)state.wear.hat=undefined;wallet.buy('shell')}
    else l.wearing(key)
    wear(key);wallet.keep(state)
  }
  wear.buy=key=>{
    if(key==='helmet'){state.wear.hat=undefined;wallet.buy('shell')}
    else l.cloth(key)
    audio.play('cash');wear(key)
  }

  // ---------- home ----------
  const curtain=(what,then)=>{
    const stage=$('stage');stage.classList.add('travelling')
    setTimeout(()=>{what();setTimeout(()=>{stage.classList.remove('travelling');then?.()},420)},260)
  }
  function sleep(){
    if(jobs.state())return 'Finish or drop the job first. Nobody sleeps on the clock.'
    if(s.ride)return 'Park first. The stairs are narrow.'
    // In a room the hour belongs to everybody.
    const together=online()
    curtain(()=>{fight?.reset();if(!together)world.setTime(6.4,'cycle',true);world.recenter(s.heading);wallet.keep(state)},
      ()=>notify(together?'Rested. Your friends didn’t even notice.':'6:24. Pigeons, pressure cookers, a bell. Good morning.',4200))
    return ''
  }
  const LOBBY=city==='pokhara'?'galli-lobby-pokhara':'galli-lobby'
  function startHere(id){
    const p=doorOf(id),off=state.start?.id===id&&state.start.city===city
    state.start=off?null:{id,city,en:homes[id].name,at:p.at.slice(0,2),heading:p.at[2]}
    wallet.keep(state)
    try{
      const old=JSON.parse(localStorage.getItem(LOBBY))??{}
      localStorage.setItem(LOBBY,JSON.stringify({...old,place:off?'basantapur':'home'}))
    }catch{}
    return !off
  }

  // ---------- places ----------
  const atSpot=(p,r=REACH[p.kind])=>distance(p.at,s.pos)<r
  const matches=(p,what)=>what==='home'?p.kind==='home'&&p.home===l.home(city)?.id:what.startsWith('door-')?p.home===what.slice(5):p.kind===what&&(what!=='tea'||p===teaPlace)
  // The stall is the tea place closest to the old town.
  const teaPlace=spots.find(p=>p.kind==='tea')
  function nearest(what){
    let best=null
    for(const p of spots)if(matches(p,what)){const d=distance(p.at,s.pos);if(!best||d<best.d)best={d,at:p.at}}
    return best
  }
  const isHere=what=>{s=session.state();return s.speed<3&&spots.some(p=>matches(p,what)&&atSpot(p,REACH[p.kind]+3))}
  const guide=what=>{const p=nearest(what);if(p)way.mark(p.at.slice(0,2),SIGNS[what.startsWith('door-')?'home':what][1])}
  const menu=counter({ledger:l,wallet,city,here:isHere,nearest,guide,call,riding:ridden,sleep,startHere,wear,
    trophies:()=>jobs.list().filter(m=>m.medal).map(m=>({title:m.title,medal:m.medal})),
    closed(){resume()}})
  menu.close=()=>{const d=$('bazaar');if(d.open)d.close()}
  function show(tab){release();$('guide').close();menu.show(tab)}

  // ---------- on the screen ----------
  const offer=document.createElement('button'),sign=document.createElement('div'),gauge=document.createElement('div'),pause=document.createElement('button')
  offer.id='spend';offer.hidden=true;offer.innerHTML='<kbd>B</kbd><span><b></b><small></small></span>'
  sign.id='shopSign';sign.hidden=true;sign.innerHTML='<span lang="ne"></span><small></small>'
  gauge.id='fuel';gauge.hidden=true;gauge.innerHTML=`<span class="plate" lang="ne"></span><span class="gauge" role="img">${PUMP}<i><b></b></i></span>`
  pause.id='pauseMoneyMenu';pause.innerHTML='<span lang="ne">बजार</span>&nbsp; Workshop · Clothes · Home'
  $('actions').append(offer);$('stage').append(sign);$('speed').append(gauge);$('pauseTools').before(pause)
  pause.onclick=()=>show(tabFor())
  offer.onclick=()=>use()
  const tabFor=()=>({workshop:'workshop',tailor:'tailor',home:'home',tea:'trade'})[near?.kind]??(state.cars.length||!state.owned.length?'workshop':'tailor')
  function fillUp(){
    const got=l.fill(car)
    if(!got){notify('The tank is full.',1500);return}
    audio.play('cash');notify(got.full?'Full · '+cash(got.paid):got.paid?'For '+cash(got.paid)+', a little splash. Every drop counts.':'“Pay next time, bhai.” Enough to get home.',2600)
  }
  // B: what is to be done here, or else the menu.
  function use(){
    if(!world||fight?.incapacitated())return
    if(near?.kind==='pump'&&car&&car.fuel<.97){Math.abs(s.speed)<2.5?fillUp():notify('Stop at the pump first.',1500);return}
    show(tabFor())
  }
  function prompt(){
    let text='',small=''
    if(near&&atSpot(near)&&!jobs.offer){
      const {kind}=near
      if(kind==='pump'){if(car&&car.fuel<.97){text='Fill up';small=l.fillCost(car)>wallet.money?'for what you have':cash(l.fillCost(car))}}
      else if(kind==='workshop'){text='Workshop';small='Buy, paint, tune, repair'}
      else if(kind==='tailor'&&!s.ride){text='Tailor';small='Topi, kurta, daura suruwal'}
      else if(kind==='home'){const h=l.home(city),mine=h?.id===near.home;text=homes[near.home].name;small=mine?'Sleep, trophies':l.mine(city,near.home)?'Yours':'To rent · '+cash(homes[near.home].rent)+' a week'}
      else if(kind==='tea'&&near===teaPlace&&!s.ride){text='Tea stall';small=state.stall?cash(Math.floor(state.stall.till))+' in the box':'For sale'}
    }
    const key=text+small
    if(key===shown)return
    shown=key;offer.hidden=!text
    offer.querySelector('b').textContent=text;offer.querySelector('small').textContent=small
  }
  function gaugeHud(){
    const on=!!car
    if(gauge.hidden===on)gauge.hidden=!on
    if(!on){fuel=-1;return}
    const n=Math.round(car.fuel*50)+car.id*100+car.lot*1e5+car.no*1e7
    if(n===fuel)return
    fuel=n
    gauge.querySelector('b').style.transform='scaleX('+Math.round(car.fuel*50)/50+')'
    gauge.querySelector('[role=img]').setAttribute('aria-label','Fuel '+Math.round(car.fuel*100)+' percent')
    gauge.classList.toggle('low',car.fuel<=LOW)
    const plate=gauge.firstChild;plate.textContent=plateOf(car);plate.classList.toggle('public',!!vehicles[car.kind].public)
  }
  // A painted sign over the place one is near, nothing else.
  const place=[0,0]
  let signed=null
  function drawSign(){
    const p=near&&!s.map&&(near.kind!=='tea'||near===teaPlace)&&(near.kind!=='pump'||car)?near:null
    let pt=null
    if(p){place[0]=p.at[0];place[1]=p.at[1];pt=world.project(place,2.9,true)}
    const on=!!pt&&pt[0]>0&&pt[0]<innerWidth&&pt[1]>0&&pt[1]<innerHeight
    if(sign.hidden===on)sign.hidden=!on
    if(!on)return
    if(signed!==p){signed=p;const [ne,en]=p.home?[homes[p.home].ne,homes[p.home].name]:SIGNS[p.kind];sign.firstChild.textContent=ne;sign.lastChild.textContent=en}
    sign.style.transform='translate('+Math.round(pt[0])+'px,'+Math.round(pt[1])+'px) translate(-50%,-100%)'
  }
  function news(){
    while(l.news.length){
      const [what,a]=l.news.shift()
      if(what==='low'){const p=nearest('pump');notify('Low on petrol'+(p?' · a pump '+(p.d<950?Math.round(p.d/10)*10+' m':(p.d/1000).toFixed(1)+' km')+' away':'')+'. B for a can.',4200)}
      if(what==='empty')notify('Empty. She still rolls, slowly. B: have a can brought.',5200)
      if(what==='worn')notify('That rattle is new. A workshop could help.',3600)
      if(what==='rent')notify('Rent paid · '+cash(a),2600)
      if(what==='owed')notify('Didi wrote it down: '+cash(a)+' of rent open. No hurry, she says.',4200)
      if(what==='full')notify(a==='stall'?'The box at your tea stall is full. Go and empty it.':'Your driver’s pocket is full. Have it sent under Business.',4200)
    }
  }
  // Every bump the street reports also leaves its mark on an own vehicle.
  const crash=jobs.crash
  jobs.crash=v=>{crash(v);if(car&&v>2)l.bump(car,v)}
  function update(dt,state_){
    s=state_
    const now=ridden()
    if(now!==car){car=now;last=null}
    const before=car?.fuel
    if(car){
      if(last){const d=distance(last,s.pos);if(d<20)l.ride(car,d,boosting)}
      ;(last??=[0,0])[0]=s.pos[0];last[1]=s.pos[1]
    }
    l.tick(dt,city)
    duty.update(dt,s,car?(before-car.fuel)*vehicles[car.kind].fill:0)
    if(l.news.length)news()
    if((look-=dt)<0){
      look=.2
      let best=null,d=45
      for(const p of spots){const at=distance(p.at,s.pos);if(at<d){d=at;best=p}}
      near=best;prompt();gaugeHud();dress()
    }
    if((check-=dt)<0){check=1;if(car&&s.ride.fleet)s.ride.fleet.mine.tune=setup(car);if(state.cars.length)parkAtHome()}
    const kit=world.courier
    if(kit&&(kit.tailored??0)!==worn)kit.wear(worn)
    drawSign()
  }
  // An empty tank: walking pace for a machine, never a stop.
  function bars(b){
    boosting=!!b?.boost&&b.throttle>0
    if(!car||car.fuel>0||!b)return
    b.boost=false
    if(s.ride?.v>LIMP&&b.throttle>0)b.throttle=0
  }
  // Mina's board and the workshop call the same vehicle. Otherwise a taxi
  // bought at the board loses its ownership, fuel and tuning when mounted.
  wallet.callRide=key=>{
    if(!wallet.goods?.owned.includes(key))return 'Buy the vehicle first.'
    l.inherit(wallet.goods.owned,city)
    const kind=key==='scooter'?'chari':key
    const c=state.cars.find(c=>c.city===city&&c.kind===kind&&!l.away(c))
    return c?call(c):'No vehicle available. Check the workshop.'
  }
  if(wallet.goods)l.inherit(wallet.goods.owned,city)
  dress()
  return {update,bars,use,show,serviced,ledger:l,call,nearest,get open(){return menu.open},get near(){return near},get car(){return car}}
}
