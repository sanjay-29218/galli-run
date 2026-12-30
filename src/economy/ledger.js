// The rules of owning things, with no page and no 3D. `wallet` is {money, pay(n)}: pay takes or
// gives rupees and says whether it could. `state` is what gets saved.
import {vehicles,clothes,homes,trades,tuneCost,PAINT,PLATE,WEEK} from './catalogue.js'
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const share=(n,other)=>Number.isFinite(n)?clamp(n,0,1):other
const whole=(n,a,b,other)=>Number.isInteger(n)&&n>=a&&n<=b?n:other
const cities=['kathmandu','pokhara']
export const MOST=8,LIMP=22/3.6,LOW=.15
// A saved game may be old, or edited, or from a later version: keep what makes sense of it.
export function read(saved){
  const s=saved&&typeof saved==='object'?saved:{},cars=[],home={}
  for(const c of Array.isArray(s.cars)?s.cars:[]){
    const v=Object.hasOwn(vehicles,c?.kind??'')&&vehicles[c.kind]
    if(!v||cars.length>=MOST)continue
    cars.push({id:cars.length+1,kind:c.kind,paint:whole(c.paint,0,v.paints.length-1,0),lot:whole(c.lot,1,99,1),no:whole(c.no,1,9999,1),
      city:cities.includes(c.city)?c.city:cities[0],fuel:share(c.fuel,1),wear:share(c.wear,0),
      tune:Object.fromEntries(['engine','brakes','tyres'].map(k=>[k,whole(c.tune?.[k],0,3,0)]))})
  }
  for(const city of cities){
    const h=s.home?.[city]
    if(!h||!Object.hasOwn(homes,h.id??''))continue
    const own=(Array.isArray(h.own)?h.own:[]).filter(id=>Object.hasOwn(homes,id))
    home[city]={id:h.id,own,clock:clamp(+h.clock||0,0,WEEK),owed:whole(h.owed,0,3,0),paid:Math.max(0,Math.round(+h.paid||0))}
  }
  const owned=(Array.isArray(s.owned)?s.owned:[]).filter(k=>Object.hasOwn(clothes,k)&&k!=='helmet'),wear={}
  for(const slot of ['hat','top','shoes']){
    const k=s.wear?.[slot]
    if(owned.includes(k)&&clothes[k].slot===slot)wear[slot]=k
  }
  const given=(Array.isArray(s.given)?s.given:[]).filter(k=>['scooter','gorkha','taxi'].includes(k))
  return {cars,home,owned,given,wear,dye:Object.fromEntries(['kurta','down'].map(k=>[k,whole(s.dye?.[k],0,3,0)])),
    stall:cities.includes(s.stall?.city)?{city:s.stall.city,till:clamp(+s.stall.till||0,0,trades.stall.most)}:null,
    driver:cars.some(c=>c.kind==='taxi')&&s.driver?{till:clamp(+s.driver.till||0,0,trades.driver.most)}:null,
    start:s.start&&Array.isArray(s.start.at)&&s.start.at.every(Number.isFinite)?s.start:null}
}
export function ledger(saved,wallet,keep=()=>{}){
  const state=read(saved),news=[]
  // Everything bought goes through here: it is paid and saved, or nothing happens.
  function deal(cost,change){
    if(!wallet.pay(-cost))return false
    change();keep();return true
  }
  const value=car=>vehicles[car.kind]
  const next=()=>Math.max(0,...state.cars.map(c=>c.id))+1
  function add(kind,city,random=Math.random){
    const car={id:next(),kind,paint:0,lot:1+Math.floor(random()*98),no:1000+Math.floor(random()*8999),city,fuel:1,wear:0,tune:{engine:0,brakes:0,tyres:0}}
    state.cars.push(car);return car
  }
  function buy(kind,city){
    if(state.cars.length>=MOST||!vehicles[kind])return null
    let car=null
    return deal(vehicles[kind].price,()=>{car=add(kind,city)})?car:null
  }
  // What was bought on Mina's board stands in the garage too, once: sold is sold.
  function inherit(keys,city){
    let got=false
    for(const [key,kind] of [['scooter','chari'],['gorkha','gorkha'],['taxi','taxi']])
      if(keys.includes(key)&&!state.given.includes(key)&&state.cars.length<MOST){add(kind,city);state.given.push(key);got=true}
    if(got)keep()
  }
  const paintCost=car=>value(car).paints.length<2?0:value(car).paints.length===6?PAINT.two:PAINT.four
  const paint=(car,i)=>i!==car.paint&&!!value(car).paints[i]&&deal(paintCost(car),()=>car.paint=i)
  const plate=(car,lot,no)=>Number.isInteger(lot)&&lot>=1&&lot<=99&&Number.isInteger(no)&&no>=1&&no<=9999&&(lot!==car.lot||no!==car.no)&&
    !state.cars.some(c=>c!==car&&c.lot===lot&&c.no===no)&&deal(PLATE,()=>{car.lot=lot;car.no=no})
  const tune=(car,part)=>part in car.tune&&car.tune[part]<3&&deal(tuneCost(car.kind,part,car.tune[part]),()=>car.tune[part]++)
  const repairCost=car=>Math.ceil(value(car).fix*car.wear)
  const repair=car=>car.wear>0&&deal(repairCost(car),()=>car.wear=0)
  const fillCost=car=>Math.ceil(value(car).fill*(1-car.fuel))
  // As much as the money is good for; the pump never sends anybody away with nothing.
  function fill(car){
    const cost=fillCost(car)
    if(cost<1)return 0
    const paid=Math.min(cost,wallet.money),fuel=paid<cost?Math.max(car.fuel,Math.min(1,car.fuel+paid/value(car).fill),LOW):1
    if(!deal(paid,()=>car.fuel=fuel))return 0
    return {paid,full:fuel===1}
  }
  // Somebody brings a can. Without money it goes on the slate, and the slate is never mentioned again.
  const CAN=20
  function can(car){
    if(car.fuel>LOW)return false
    const cost=Math.min(wallet.money,CAN+Math.ceil(value(car).fill*.3))
    return deal(cost,()=>car.fuel=Math.min(1,car.fuel+.3))&&{paid:cost}
  }
  // Sold for half, tuning included for a third.
  const sellPrice=car=>Math.round((value(car).price*.5+Object.entries(car.tune).reduce((s,[p,n])=>s+Array.from({length:n},(_,i)=>tuneCost(car.kind,p,i)).reduce((a,b)=>a+b,0),0)/3)*(1-.4*car.wear)/10)*10
  function sell(car){
    if(!state.cars.includes(car)||car.kind==='taxi'&&state.driver&&state.cars.filter(c=>c.kind==='taxi').length<2)return false
    const got=sellPrice(car)
    return deal(-got,()=>state.cars.splice(state.cars.indexOf(car),1))&&got
  }
  // Metres ridden. Boost drinks double. An empty tank still rolls (LIMP), so nobody is ever stranded.
  function ride(car,metres,boost){
    const before=car.fuel
    car.fuel=Math.max(0,car.fuel-metres*(boost?2:1)/(value(car).tank*1000))
    if(before>LOW&&car.fuel<=LOW)news.push(['low',car])
    if(before>0&&!car.fuel)news.push(['empty',car])
  }
  function bump(car,speed){
    const before=car.wear
    car.wear=clamp(car.wear+Math.max(0,speed-2)*.012,0,1)
    if(before<.5&&car.wear>=.5)news.push(['worn',car])
  }
  function dress(key,on){
    const {slot}=clothes[key]
    state.wear[slot]=on?key:undefined;keep()
  }
  function wearing(key,colour){
    if(!state.owned.includes(key))return false
    if(colour!=null&&clothes[key].colours?.[colour])state.dye[key]=colour
    dress(key,colour!=null||state.wear[clothes[key].slot]!==key);return true
  }
  const cloth=key=>key!=='helmet'&&!state.owned.includes(key)&&deal(clothes[key].price,()=>{state.owned.push(key);state.wear[clothes[key].slot]=key})
  const home=city=>state.home[city]??null
  const mine=(city,id)=>!!home(city)?.own.includes(id)
  function rent(city,id){
    const old=home(city)
    if(old?.id===id||old?.owed)return false
    const own=old?.own??[]
    return deal(own.includes(id)?0:homes[id].rent,()=>state.home[city]={id,own,clock:0,owed:0,paid:own.includes(id)?0:homes[id].rent})
  }
  // Half of the rent paid so far comes off, up to a fifth of the price.
  const homeCost=(city,id)=>homes[id].price-(home(city)?.id===id?Math.min(Math.round(homes[id].price*.2),Math.round(home(city).paid/2)):0)
  function buyHome(city,id){
    const h=home(city)
    if(h?.id!==id||h.owed||h.own.includes(id))return false
    return deal(homeCost(city,id),()=>h.own.push(id))
  }
  const settle=city=>{
    const h=home(city)
    return !!h?.owed&&deal(h.owed*homes[h.id].rent,()=>{h.paid+=h.owed*homes[h.id].rent;h.owed=0})
  }
  const open=city=>!state.stall&&deal(trades.stall.price,()=>state.stall={city,till:0})
  const hire=()=>!state.driver&&state.cars.some(c=>c.kind==='taxi')&&deal(trades.driver.price,()=>state.driver={till:0})
  function dismiss(){if(!state.driver)return false;collect('driver');state.driver=null;keep();return true}
  function collect(what){
    const box=state[what],got=Math.floor(box?.till??0)
    if(got<1)return 0
    box.till-=got;wallet.pay(got);keep();return got
  }
  // The taxi out with the driver is not at home.
  const away=car=>!!state.driver&&state.cars.find(c=>c.kind==='taxi')===car
  let saveIn=20
  function tick(dt,city){
    for(const what of ['stall','driver']){
      const box=state[what]
      if(!box||box.till>=trades[what].most)continue
      box.till=Math.min(trades[what].most,box.till+dt*trades[what].pay/60)
      if(box.till===trades[what].most)news.push(['full',what])
    }
    const h=home(city)
    if(h&&!h.own.includes(h.id)&&h.owed<3&&(h.clock+=dt)>=WEEK){
      h.clock-=WEEK
      const {rent}=homes[h.id]
      // Never evicted: the landlady writes it down, for three weeks at most.
      if(!h.owed&&wallet.pay(-rent)){h.paid+=rent;news.push(['rent',rent])}
      else{h.owed++;news.push(['owed',h.owed*rent])}
      keep()
    }
    if((saveIn-=dt)<0){saveIn=20;keep()}
  }
  return {state,news,buy,inherit,paint,paintCost,plate,tune,repair,repairCost,fill,fillCost,can,sell,sellPrice,ride,bump,
    cloth,wearing,home,mine,rent,buyHome,homeCost,settle,open,hire,dismiss,collect,away,tick}
}
