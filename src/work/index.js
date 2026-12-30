import {kathmandu} from './kathmandu.js'
import {pokhara} from './pokhara.js'
import {customer} from './people.js'
import {dispatch,itinerary,metres,quote} from './routes.js'
import {HIRE,profile,request,today,trip} from './fare.js'
import {phone} from './phone.js'
import {streetView} from './view.js'
import {notes,pockets} from './cash.js'

const bike=r=>r?.type==='bike'&&['scooter','moto','cargo'].includes(r.family??r.kind)
export function work({world,index,session,jobs,way,audio,fight,notify,online,city}){
  const wallet=jobs.wallet,driver=profile(wallet.work),save=()=>wallet.saveWork(driver)
  const screen=phone(key,wallet.money),streetDraw=streetView(world,index),money=notes(world)
  const street=pockets({index,driver,save,online,collect(n){wallet.pay(n);screen.gain(n);audio.play('cash')}})
  const state={driver,on:false,mode:'bike',summary:false}
  const book=city==='pokhara'?pokhara:kathmandu
  let map,building,search,previous,last,screenIn=0,delay=0,away=0
  function day(){
    const now=today()
    if(driver.day!==now){driver.count=0;driver.day=now;driver.hire=null;save()}
  }
  function kind(r){
    if(!r)return 'foot'
    if(bike(r))return 'bike'
    if(r.kind==='taxi')return r.fleet?.mine||driver.hire===driver.day?'taxi':'hire'
  }
  function draw(active,s,hide){
    streetDraw(active,s,hide,state.goodbye)
  }
  function show(){
    state.active=jobs.state()
    const s=session.state()
    state.ride=s.water||s.interior?null:kind(s.ride)
    screen.show(state)
  }
  function pass(seconds=1){
    search=state.offer=state.line=null;delay=seconds
  }
  function begin(mode,fee=0){
    day();pass(0);away=0;last=null
    Object.assign(state,{mode,on:true,goodbye:null,hire:null,receipt:null,summary:false,lost:'',
      shift:{gross:0,tips:0,stars:0,distance:0,fuel:0,hire:fee,count:0}})
    save()
  }
  function end(quiet=false){
    if(!state.on){state.summary=false;state.hire=null;show();return}
    if(jobs.state()?.work)jobs.quit()
    pass();state.on=false;state.summary=!quiet;state.receipt=null;save()
    if(quiet)notify('Shift closed · '+state.shift.count+(state.shift.count===1?' trip · Rs ':' trips · Rs ')+state.shift.gross)
    show()
  }
  function accept(r){
    const q=state.offer
    if(!q||!r||kind(r)!==(q.mode==='taxi'?'taxi':'bike'))return
    const m=trip(q,r.kind,driver,{index,
      say(ne,en){state.line={ne,en,left:7}},
      done(receipt){
        const a=state.shift
        a.count++;a.stars+=receipt.stars;a.gross+=receipt.total;a.tips+=receipt.tip
        const final=q.legs.at(-1).stop
        state.goodbye={person:q.person,stop:final,luggage:q.luggage,left:4}
        state.receipt=receipt;pass(5)
      },
      cancel(){pass(2);state.lost='Trip dropped · still on duty'}
    })
    if(jobs.shift(m))pass()
  }
  function hire(s){
    if(s.ride&&s.ride.kind!=='taxi'||s.airborne||s.onRoof||s.water||s.interior)return
    const fee=driver.hire===driver.day?0:HIRE
    if(!wallet.pay(-fee)){notify('Need Rs '+fee+' · a scooter earns from the first trip.');return}
    if(!s.ride){
      const q=session.spot('taxi',s.pos,s.heading)
      session.mount('taxi',q.at,q.heading);world.recenter(q.heading)
    }
    driver.hire=driver.day;begin('taxi',fee)
  }
  function key(code){
    if(fight?.incapacitated()||jobs.state()&&!jobs.state().work)return false
    if(!['KeyU','Digit1','Digit2','Digit3'].includes(code))return false
    day()
    const s=session.state(),type=kind(s.ride)
    if((s.water||s.interior/*city*/||s.excursion/*end*/)&&!state.on&&!state.hire&&!state.summary)return false
    if(code==='KeyU'){
      if(state.on||state.summary||state.hire)end()
      else if(type==='foot'||type==='hire')state.hire={cost:driver.hire===driver.day?0:HIRE}
      else if(type)begin(type)
      else notify('Use a motorbike, scooter or taxi. On foot, U hires a cab.')
    }else if(code==='Digit1'&&state.hire)hire(s)
    else if(!state.on||jobs.state())return false
    else if(code==='Digit1')accept(s.ride)
    else if(code==='Digit2')pass()
    else if(code==='Digit3'&&state.mode!=='taxi'){state.mode=state.mode==='bike'?'delivery':'bike';pass(0)}
    show();return true
  }
  function* find(at){
    const person=customer(state.mode,world.clock().hour,previous)
    previous=person.id
    const stops=itinerary(map,at,state.mode,person)
    const legs=yield* quote(map,at,stops)
    return request(state.mode,person,legs,world.clock(),driver)
  }
  function poll(s){
    // Same frame budget for preparing the graph and pricing each offer.
    const until=performance.now()+1.6
    do{
      if(!map){
        building??=dispatch(index,session.graph.nodes,way.route,book)
        const part=building.next()
        if(!part.done)continue
        map=part.value;building=null
      }
      if(!search){
        const hit=index.nearest(...s.pos,map.allowed)
        if(!hit||hit.d>hit.lane.w/2+4){state.lost='Reach a through street to collect fares';return}
        state.lost='';search=find(s.pos.slice())
      }
      const step=search.next()
      if(!step.done)continue
      state.offer=step.value;state.left=23;search=null
      audio.play('tap');return
    }while(performance.now()<until)
  }
  function update(dt,s,fuel){
    if(state.goodbye&&(state.goodbye.left-=dt)<=0)state.goodbye=null
    screen.tick(dt);street.update(dt,s);money(street.piles)
    if(state.on){
      const r=s.ride,shift=state.shift
      if(state.line&&(state.line.left-=dt)<=0)state.line=null
      if(r){
        if(last){const d=metres(last,s.pos);if(d<20)shift.distance+=d}
        last??=[0,0];last[0]=s.pos[0];last[1]=s.pos[1];shift.fuel+=fuel
      }else last=null
      if(!jobs.state()){
        if((delay-=dt)<=0){
          state.receipt=null;day()
          if(kind(r)!==(state.mode==='taxi'?'taxi':'bike')){
            pass(0);state.lost='Get back on to continue'
            if((away+=dt)>15||r)end()
          }else{
            away=0
            if(state.offer){if((state.left-=dt)<=0)pass()}
            else poll(s)
          }
        }
      }
    }
    if((screenIn-=dt)<=0){screenIn=.12;show()}
  }
  return {update,end,draw,key,state,road:p=>map?.snap(p),drop:street.drop,piles:street.piles,balance:screen.balance,get on(){return state.on}}
}
