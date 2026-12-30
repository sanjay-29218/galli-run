import {metres} from './routes.js'
export const HIRE=150
export const today=()=>Math.floor((Date.now()+20700000)/86400000) // Nepal midnight
export function profile(saved,day=today()){
  const valid=n=>Number.isSafeInteger(n)&&n>0?n:0
  return {float:saved?.float,ratings:Array.isArray(saved?.ratings)?saved.ratings.filter(n=>Number.isInteger(n)&&n>=1&&n<=5).slice(-12):[],
    hire:saved?.hire===day?day:null,day,count:saved?.day===day?valid(saved.count):0,streak:valid(saved?.streak)}
}
export function rating({ratings}){
  return ratings.reduce((a,b)=>a+b,0)/Math.max(1,ratings.length)
}
export function surge({hour,rain}){
  const rush=hour>=8&&hour<10||hour>=16&&hour<19
  return 1+(rush?.2:0)+(rain>.28?.25:0)+(hour>=20||hour<5?.3:0)
}
export const meter=(m,wait=0)=>50+.064*m+Math.min(180,wait)/6
export function request(mode,person,legs,weather,driver,random=Math.random){
  const distance=legs.slice(1).reduce((n,l)=>n+l.distance,0)
  const delivery=mode==='delivery',hot=delivery&&[4,5].includes(legs[0].stop.trade)
  const express=driver.ratings.length>=3&&rating(driver)>=4.5&&random()<.44
  const factor=Math.round(surge(weather)*(express?1.25:1)*100)/100
  const base=mode==='taxi'?meter(distance):delivery?60+distance*.041+(legs.length-2)*32:45+distance*.037
  const luggage=mode==='taxi'&&legs.some(l=>/airport/i.test(l.stop.name))
  return {mode,person,legs,distance,delivery,hot,express,luggage,factor,fare:Math.round(base*factor),
    target:Math.ceil(25+distance/(person.role==='exam'?10:8)+(legs.length-2)*15)}
}
export function settle(driver,q,run){
  const quick=run.elapsed<=q.target,late=run.elapsed>q.target*1.6
  const penalty=run.bumps*1.35+Math.min(2,run.wrong/24)+Math.min(2,run.fright/3)+(quick?0:late||q.hot?1.4:.65)
  const stars=Math.max(1,5-Math.ceil(penalty-.15))
  const tip=q.hot&&!quick?0:Math.round(run.cash*(quick?.22:.11)*Math.max(0,1-penalty*.55))
  driver.ratings.push(stars)
  if(driver.ratings.length>12)driver.ratings.shift()
  driver.count++
  driver.streak=stars>=4?driver.streak+1:0
  const bonus=(driver.count===3?100:0)+(driver.streak&&driver.streak%3===0?45:0)
  return {stars,tip,bonus,fare:run.cash,total:run.cash+tip+bonus}
}
// A transient mission. Hold, vehicle grace, Auto, markers, quit and payment
// all go through the normal mission loop. Nothing in a live fare is saved.
export function trip(q,vehicle,driver,{index,done,say,cancel}){
  const {mode,person,legs,delivery}=q,taxi=mode==='taxi'
  const run={elapsed:0,metres:0,wait:0,bumps:0,wrong:0,fright:0,cash:taxi?Math.round(meter(0)*q.factor):q.fare}
  let last,paid=false,told=false,scared=false,cool=0,check=0,against=false
  const steps=legs.map(({stop},i)=>{
    const photo=i===1&&person.role==='photo'
    const label=!i?delivery?'Collect at counter':'Pick up '+person.name:photo?'Photo stop':delivery?'Hand over':'Drop off'
    return {at:stop.at,radius:stop.hit.lane.w/2+1.8,slow:1.1,hold:photo?3:1.15,instruction:label+' · '+stop.name}
  })
  function tick(s,p,dt){
    const d=last?metres(last,p.pos):0
    if(d>Math.max(18,dt*44))return false // fast travel
    last??=[0,0];last[0]=p.pos[0];last[1]=p.pos[1]
    if(s.step===1)return true
    run.elapsed+=dt
    if(p.vehicle!==vehicle)return true
    run.metres+=d
    if(Math.abs(p.speed)<.6)run.wait+=dt
    if(taxi)run.cash=Math.round(meter(Math.min(run.metres,q.distance*1.22),run.wait)*q.factor)
    if((check-=dt)<=0){
      check=.4
      const h=index.nearest(...p.pos,l=>l.k>0),l=h?.lane
      against=!!l?.way&&h.d<l.w*.5+.3&&l.way*(l.dx*Math.sin(p.heading)-l.dz*Math.cos(p.heading))<-.45*Math.sqrt(l.d2)
    }
    if(against)run.wrong+=d
    cool-=dt
    if(p.crash>2&&cool<=0){run.bumps++;cool=1.2}
    if(p.skid>.47||p.speed>22||p.lift>.23)run.fright+=dt
    if(!scared&&(run.bumps||run.wrong>15||run.fright>2)){
      scared=true
      say(delivery?'सामान जोगाएर है!':'अलि बिस्तारै है!',delivery?'Careful with the box!':'A little slower, please!')
    }else if(!told&&run.elapsed>9&&!scared){told=true;say(person.ne,person.en)}
    return true
  }
  const work={q,run,tick,route:step=>legs[step-1].way,
    stop(s){
      if(s.step===1)say(delivery?'सामान तयार छ।':'नमस्ते, जाऔँ है! ',delivery?'Your order is ready.':'Namaste, let’s go!')
      else if(s.step<legs.length)say(delivery?'अर्को पोको बाँकी छ।':'फोटो कति राम्रो आयो! ',delivery?'One more package to go.':'What a lovely picture!')
    },
    finish(){
      paid=true
      const receipt=settle(driver,q,run)
      done(receipt)
      return receipt.total
    },
    cancel(){if(!paid)cancel()}}
  return {id:'work',work,kind:delivery?'momo':'taxi',vehicle,steps,at:steps[0].at,unlocked:true,generated:true,
    title:taxi?'Meter taxi':delivery?q.hot?'Hot food':'Parcel':'Bike taxi'}
}
