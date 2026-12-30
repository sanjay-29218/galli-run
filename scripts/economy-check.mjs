// What money is for: prices against pay, the rules of owning, tuning on the real handling, old
// saved games and the places in the street. Prints how long each thing takes to earn.
//   node scripts/economy-check.mjs
import assert from 'node:assert/strict'
import {vehicles,clothes,homes,trades,tuning,tuneCost,setup,plateOf,SEEDS,WEEK} from '../src/economy/catalogue.js'
import {ledger,read,LOW,MOST} from '../src/economy/ledger.js'
import {sites} from '../src/economy/sites.js'
import {handling} from '../src/handling.js'
import {BIKES,mountUp,rideStep} from '../src/ride.js'
import {CARS,driveUp,driveStep} from '../src/car.js'
import {FINISHES,paintOf} from '../src/bikes-pro.js'
import '../src/scooters-pro.js'
import {stock} from '../src/jobs-story.js'

// What the jobs pay: [name, metres, seconds riding at silver pace, extra seconds between jobs].
// The formulas are those of finish() in src/missions.js: 100 + 4.5 a hundred metres, medal, clean bonus;
// a fare is 50 + 6.4 a hundred metres with a quarter on top.
const job=(m,medal=1.25)=>Math.round((100+m*.045)*medal)+35,fare=m=>Math.round((50+m*.064)*1.25)
const jobs=[['Momo round',2074,215,60],['Gully dash',1089,220,45],['Taxi fare',2330,230,70],['Juju dhau to New Road',17831,1050,90],['Long momo run',4481,480,60]]
const pay=jobs.map(([name,m,ride,between])=>({name,rupees:name==='Taxi fare'?fare(m):job(m),minutes:(ride+between)/60}))
const rate=pay.reduce((s,p)=>s+p.rupees,0)/pay.reduce((s,p)=>s+p.minutes,0)
console.log('Jobs pay');for(const p of pay)console.log('  '+p.name.padEnd(24),'Rs',String(p.rupees).padStart(4),'in',p.minutes.toFixed(1),'min')
console.log('  on average Rs',rate.toFixed(0),'a minute\n')
const time=n=>{const m=n/rate;return m<60?m.toFixed(0)+' min':(m/60).toFixed(1)+' h'}
const rows=[]
for(const v of Object.values(vehicles))rows.push([v.name,v.price])
for(const [kind,label] of [['chari','a scooter'],['jeep','a jeep']])rows.push(['All tuning for '+label,Object.keys(tuning).flatMap(p=>[0,1,2].map(i=>tuneCost(kind,p,i))).reduce((a,b)=>a+b)])
for(const c of Object.values(clothes))rows.push([c.name,c.price])
for(const h of Object.values(homes))rows.push([h.name+', a week',h.rent],[h.name+', bought',h.price])
for(const t of Object.values(trades))rows.push([t.name,t.price])
console.log('Takes to earn');for(const [n,p] of rows)console.log('  '+n.padEnd(34),'Rs',p.toLocaleString('en').padStart(6),' ',time(p))
for(const [n,t] of Object.entries(trades))console.log('  '+t.name.padEnd(34),'earns back its price in',(t.price/t.pay/60).toFixed(1),'h; box full after',(t.most/t.pay).toFixed(0),'min')
assert(rate>40&&rate<160,'the pay per minute moved: look at the prices again')
assert(vehicles.chari.price/rate<20,'the first machine takes too long')
assert(homes.house.price/rate<60*8,'the house takes too long')
for(const h of Object.values(homes))assert(h.rent/(WEEK/60)<rate*.15,'rent eats too much')
for(const t of Object.values(trades))assert(t.pay<rate*.25,'income without work beats work')
for(const v of Object.values(vehicles))assert(v.fill/v.tank<=7,'fuel per kilometre')

// The same price on Mina's board and in the workshop.
for(const [key,kind] of [['scooter','chari'],['gorkha','gorkha'],['taxi','taxi']])assert.equal(stock.find(r=>r[0]===key)[2],vehicles[kind].price)
assert.equal(stock.find(r=>r[0]==='shell')[2],clothes.helmet.price)
// The paint one chooses is the paint one gets.
SEEDS.forEach((n,i)=>assert.equal(paintOf(n),i))
for(const [kind,v] of Object.entries(vehicles)){
  assert(BIKES[kind]||CARS[kind],kind)
  if(FINISHES[kind])v.paints.forEach(([,seed,swatch],i)=>assert(FINISHES[kind][i].includes(swatch),kind+' '+i))
  if(kind==='van')for(const [,c] of v.paints)assert.notEqual(c,0xaeb5b5,'that is the ambulance')
}

// Rules.
const purse=money=>({money,pay(n){if(this.money+n<0)return false;this.money+=n;return true}})
{
  const w=purse(1000),l=ledger(null,w)
  assert.equal(l.buy('jeep','kathmandu'),null);assert.equal(w.money,1000)
  const car=l.buy('chari','kathmandu');assert(car);assert.equal(w.money,100)
  assert.match(plateOf(car),/^बा [०-९]+ प [०-९]{4}$/)
  assert(!l.paint(car,2),'no money for paint');w.money=5000
  assert(l.paint(car,2)&&!l.paint(car,2)&&!l.paint(car,9))
  assert(l.plate(car,7,1234)&&!l.plate(car,7,1234)&&!l.plate(car,0,5)&&!l.plate(car,3,10000)&&!l.plate(car,1.5,2))
  for(let i=0;i<3;i++)assert(l.tune(car,'engine'));assert(!l.tune(car,'engine')&&!l.tune(car,'wings'))
  // Fuel: the gauge ends at zero, says so once at each mark, and every way out works without a rupee.
  l.ride(car,vehicles.chari.tank*1000*.9);assert(car.fuel>0&&car.fuel<LOW);l.ride(car,1e6);assert.equal(car.fuel,0);l.ride(car,1e6)
  assert.deepEqual(l.news.map(n=>n[0]),['low','empty'])
  w.money=0;const can=l.can(car);assert(can&&can.paid===0&&car.fuel>.25);assert(!l.can(car),'only when low')
  car.fuel=0;assert(l.fill(car).paid===0&&car.fuel>=LOW);w.money=10;car.fuel=.2
  const some=l.fill(car);assert(some.paid===10&&!some.full&&car.fuel>.2&&w.money===0)
  w.money=500;assert(l.fill(car).full&&car.fuel===1);assert.equal(l.fill(car),0)
  for(let i=0;i<200;i++)l.bump(car,12);assert.equal(car.wear,1)
  assert(l.repair(car)&&car.wear===0&&!l.repair(car))
  const got=l.sell(car);assert(got>0&&got<vehicles.chari.price);assert.equal(l.state.cars.length,0)
  w.money=1e6;for(let i=0;i<MOST+3;i++)l.buy('chari','pokhara');assert.equal(l.state.cars.length,MOST)
  assert.equal(new Set(l.state.cars.map(c=>c.id)).size,MOST);assert.match(plateOf(l.state.cars[0]),/^ग /)
}
{
  const w=purse(3000),l=ledger(null,w)
  assert(l.cloth('topi')&&!l.cloth('topi')&&!l.cloth('helmet'));assert.equal(l.state.wear.hat,'topi')
  l.wearing('topi');assert(!l.state.wear.hat);assert(!l.wearing('daura'))
  assert(l.cloth('kurta')&&l.wearing('kurta',2)&&l.state.dye.kurta===2&&l.state.wear.top==='kurta')
  assert(l.cloth('down')&&l.state.wear.top==='down')
}
{
  // Rent: paid by itself, written down when there is nothing, three weeks at most, never evicted.
  const w=purse(60),l=ledger(null,w);assert(!l.rent('kathmandu','flat'));assert(l.rent('kathmandu','room'))
  for(let t=0;t<WEEK*6;t+=10)l.tick(10,'kathmandu')
  const h=l.home('kathmandu');assert.equal(h.owed,3);assert.equal(h.id,'room');assert(!l.rent('kathmandu','flat')&&!l.buyHome('kathmandu','room')&&!l.settle('kathmandu'))
  w.money=20000;assert(l.settle('kathmandu')&&h.owed===0);const cost=l.homeCost('kathmandu','room');assert(cost<homes.room.price)
  assert(l.buyHome('kathmandu','room')&&w.money===20000-3*homes.room.rent-cost);const m=w.money
  for(let t=0;t<WEEK*3;t+=10)l.tick(10,'kathmandu');assert.equal(w.money,m,'an own home costs no rent')
  assert(l.rent('kathmandu','flat')&&l.mine('kathmandu','room')&&l.rent('kathmandu','room'),'back into the own home');assert.equal(l.home('pokhara'),null)
}
{
  const w=purse(9000),l=ledger(null,w);assert(!l.hire(),'needs a taxi');const taxi=l.buy('taxi','kathmandu')
  assert(l.open('kathmandu')&&!l.open('pokhara')&&l.hire()&&l.away(taxi)&&!l.sell(taxi));const m=w.money
  for(let i=0;i<600*60;i++)l.tick(1/10,'kathmandu')
  assert.equal(l.collect('stall'),trades.stall.most);assert.equal(l.collect('driver'),trades.driver.most)
  assert.equal(w.money,m+trades.stall.most+trades.driver.most);assert.equal(l.collect('stall'),0);assert(l.dismiss()&&!l.away(taxi))
  // Saved and read again, it is the same; nonsense is left out.
  assert.deepEqual(read(JSON.parse(JSON.stringify(l.state))),JSON.parse(JSON.stringify({...l.state,wear:{}})))
}
for(const junk of [undefined,null,5,'x',[],{cars:5},{cars:[null,{kind:'toString'},{kind:'jeep',fuel:'x',tune:{engine:99}}],home:{kathmandu:{id:'constructor'}},owned:['x','topi'],wear:{hat:'daura',top:'topi'},stall:{},driver:{till:9},start:{at:['a']}}]){
  const s=read(junk);assert(s.cars.length<2&&!s.wear.hat&&!s.driver&&!s.start&&!s.stall)
}
{const l=ledger(null,purse(0));l.inherit(['teal','scooter','taxi'],'kathmandu');l.inherit(['scooter'],'kathmandu');assert.deepEqual(l.state.cars.map(c=>c.kind),['chari','taxi'])}
// Sold is sold: the board's machine must not come back with the next visit.
{const w=purse(0),a=ledger(null,w);a.inherit(['scooter'],'kathmandu');a.sell(a.state.cars[0]);const had=w.money,b=ledger(JSON.parse(JSON.stringify(a.state)),w);b.inherit(['scooter'],'kathmandu');assert.equal(b.state.cars.length,0);assert.equal(w.money,had)}

// Tuning, on the real physics: every step helps a little, all of it together not much, and
// a machine that is nobody's drives to the last digit as it did.
const open=(x,z)=>[x,z]
function trial(kind,tune,wear=0,wet=0){
  const bike=!!BIKES[kind],r=(bike?mountUp:driveUp)(kind,[0,0],0),step=bike?rideStep:driveStep
  if(tune)r.fleet={mine:{tune:setup({kind,tune,wear})}}
  const ground=wet?'stone':'asphalt';let t=0,reach=0
  while(Math.hypot(...r.pos)<120&&t<60){step(r,1/60,{throttle:1,wet,ground},open);t+=1/60}
  for(let i=0;i<900;i++)step(r,1/60,{throttle:1,wet,ground},open)
  const top=r.v,from=r.pos.slice();while(r.v>.5&&reach<9){step(r,1/60,{throttle:-1,wet,ground},open);reach+=1/60}
  const stop=Math.hypot(r.pos[0]-from[0],r.pos[1]-from[1])
  r.v=top*.8;let h=r.heading;for(let i=0;i<60;i++){step(r,1/60,{throttle:.5,steer:1,wet,ground},open)}
  return {t,top,stop,turn:Math.abs(r.heading-h)}
}
console.log('\nTuning, plain to all steps: 120 m, top speed, stopping')
for(const kind of Object.keys(vehicles)){
  const none={engine:0,brakes:0,tyres:0},base=trial(kind,null),same=trial(kind,none)
  assert.deepEqual(same,base,kind+' without tuning is untouched')
  let was=base
  for(let i=1;i<=3;i++){const now=trial(kind,{...none,engine:i});assert(now.t<was.t+1e-9&&now.top>was.top,kind+' engine '+i);was=now}
  was=base;for(let i=1;i<=3;i++){const now=trial(kind,{...none,brakes:i});assert(now.stop<was.stop,kind+' brakes '+i);was=now}
  was=trial(kind,none,0,1);for(let i=1;i<=3;i++){const now=trial(kind,{...none,tyres:i},0,1);assert(now.stop<was.stop,kind+' tyres in the wet '+i);was=now}
  const all=trial(kind,{engine:3,brakes:3,tyres:3}),worn=trial(kind,none,1)
  assert(all.top/base.top<1.1&&all.t/base.t>.85&&all.stop/base.stop>.7,kind+' stays believable')
  assert(worn.top<base.top&&worn.top>base.top*.85,kind+' worn')
  console.log('  '+vehicles[kind].name.padEnd(16),`${base.t.toFixed(1)} → ${all.t.toFixed(1)} s · ${(base.top*3.6).toFixed(0)} → ${(all.top*3.6).toFixed(0)} km/h · ${base.stop.toFixed(0)} → ${all.stop.toFixed(0)} m`)
}
assert(handling.car&&handling.bike)
// Even a saved game with silly numbers cannot make a rocket.
{const r=mountUp('chari',[0,0],0);r.fleet={mine:{tune:{power:50,top:50,brake:50,grip:50,rough:50}}};for(let i=0;i<2400;i++)rideStep(r,1/60,{throttle:1},open);assert(r.v<BIKES.chari.top*1.1)}

// Places: enough of them, apart from each other, homes with their parking.
for(const [city,s] of Object.entries(sites)){
  assert(s.pumps.length>=10&&s.workshops.length>=8&&s.tailors.length>=8&&s.tea.length,city)
  for(const list of [s.pumps,s.workshops,s.tailors,s.tea])for(const p of list)assert(p.slice(0,3).every(Number.isFinite))
  assert.deepEqual(s.homes.map(h=>h.id),Object.keys(homes));for(const h of s.homes)assert(h.park.length>=homes[h.id].park,city+' '+h.id)
}
assert(sites.kathmandu&&sites.pokhara)
console.log('\nEconomy check passed')
