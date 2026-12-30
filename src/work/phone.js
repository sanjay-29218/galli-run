import {rating} from './fare.js'
const css=`
#stage:not(.atlas) #money{display:block;top:calc(var(--top) + 52px);left:auto;right:var(--right);font-size:23px;color:#ffe19a;background:#191429cf;padding:4px 9px;border-radius:5px}
#money:after{content:attr(data-gain);position:absolute;top:100%;right:0;font:18px var(--sign);color:#88ffce;white-space:nowrap}
#work{position:absolute;right:var(--right);top:calc(var(--top) + 112px);z-index:2;color:#fff8dd;font:700 14px/1.35 DM,sans-serif;background:#1d1936f5;border:1px solid #9c90cf;border-radius:11px;box-shadow:0 3px 14px #14102b55;overflow:hidden;max-width:min(310px,100vw - 28px);font-variant-numeric:tabular-nums}
#work.full{width:290px;padding:0 12px 12px}
#work button{min-height:43px;padding:0 10px;font-size:14px}
#work kbd{font:800 13px DM;color:#fff8dd;border:1px solid #ffffff66;padding:1px 4px;border-radius:4px}
#work svg,#work b,#work em{color:#7df0ce}
#work b{font:800 21px/1.1 var(--cond)}
#work em{font:18px/1.2 var(--sign)}
#work .row{display:flex;align-items:center;justify-content:space-between;gap:6px}
#work .row>button:first-child{padding-left:0}
#work .row>button:last-child{padding-right:0}
#work .route{border-block:1px dashed #a298c566;padding:7px 0;margin:6px 0;overflow-wrap:anywhere}
#work small{display:block;font:600 13px/1.4 DM;color:#d9d1ee}
#work .buttons{display:flex;gap:6px;margin-top:9px}
#work .buttons button{background:#413958;border-radius:5px;flex:1}
#work .buttons button:first-child{background:#7df0ce;color:#1d1936}
#work .buttons button:first-child kbd{color:inherit;border-color:#17112d55}
#work .speech{margin-top:7px;padding:6px 0 0;border-top:1px solid #a298c566;font:17px/1.3 var(--sign)}
:is(.atlas,.unconscious,.travelling,.playing) #work,#stage:has(#towerLens:not([hidden]),#answers:not([hidden])) #work,.touch #work kbd,.touch:has(#work.full:not([hidden])) #jobOffer,#stage:has(#work.full:not([hidden])) #streetMoment{display:none}
@media(max-width:740px) and (min-height:511px){
 #stage:not(.atlas) #money{font-size:18px;top:calc(var(--top) + 51px)}
 #stage:not(.atlas) #taskHUD,#stage.touch:not(.atlas) #mission{top:calc(var(--top) + 86px)}
 #work{top:calc(var(--top) + 138px)}
 #work.full{top:calc(var(--top) + 138px);width:min(249px,100vw - 110px)}
 #stage.onTask #work.full{top:calc(var(--top) + 196px)}
 #work.running .row:first-child{float:right;margin-left:4px}
 #work.running .row:first-child em,#work.running .tripLength{display:none}
 #work.running .row:nth-child(2){min-height:28px}
 #work.running .row:first-child button{padding:0 3px}
 #work.running .speech{font-size:15px}
 #work.full button{font-size:13px}
 #stage:has(#work.full:not([hidden])) #where{display:none}
}
@media(max-height:510px){
 #work{max-height:calc(100vh - 140px);overflow:auto}
 #work.full{width:245px;font-size:13px}
 .touch #work.full{right:calc(var(--right) + 132px);top:calc(var(--top) + 52px);max-height:calc(100vh - var(--top) - var(--foot) - 56px)}
 .touch #work.running .tripLength,.touch #work.running .row:first-child em{display:none}
 .touch #work.full.running{right:var(--right);top:calc(var(--top) + 87px);max-height:calc(100vh - var(--top) - var(--foot) - 234px)}
 .touch #work.running .row:first-child{float:right;margin-left:4px}
 .touch #work.running .tariff{display:none}
 .touch #work.running .row:nth-child(2){min-height:28px}
 .touch #work.running .speech{font-size:15px}
 #work .route{margin:2px 0;padding:3px 0}
}
`
const cash=n=>'Rs '+n.toLocaleString('en')
const km=m=>m<995?Math.round(m)+' m':(m/1000).toFixed(1)+' km'
const logo='<svg viewBox="0 0 24 24"><path d="m2 16 7-12 7 12M13 10l3-4 6 10H10l-2 4h10"/></svg>'
const btn=(k,title)=>'<button data-key="'+k+'"><kbd>'+(k==='KeyU'?'U':k.at(-1))+'</kbd>'+title+'</button>'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
export function phone(key,initial){
  const style=document.createElement('style');style.textContent=css;document.head.append(style)
  const card=document.createElement('aside'),wallet=document.getElementById('money')
  card.id='work';card.hidden=true;card.ariaLabel='GhumSaathi · Side work'
  document.getElementById('stage').append(card)
  card.onclick=e=>{const code=e.target.closest('button')?.dataset.key;if(code)key(code)}
  let shown=initial,frame,last,flash=0
  function balance(n){
    cancelAnimationFrame(frame)
    const from=shown,start=performance.now()
    function count(t){
      const k=Math.min(1,(t-start)/520)
      wallet.textContent=cash(shown=Math.round(from+(n-from)*(1-(1-k)**3)))
      if(k<1)frame=requestAnimationFrame(count)
    }
    count(start)
  }
  balance(initial)
  function gain(n){
    wallet.dataset.gain='+रू '+n;flash=2.2
  }
  function show({ride,on,mode,offer,left,summary,shift,driver,hire,receipt,active,line,lost}){
    const w=active?.work,q=w?.q??offer
    const title=mode==='taxi'?'Taxi':mode==='delivery'?'Delivery':'Bike taxi'
    const goal=Math.min(driver.count,3)+'/3 today · Rs 100 · '+driver.streak+' streak'
    const stars=driver.ratings.length?rating(driver).toFixed(1)+' ★':'New driver'
    let html='',full=true
    if(summary){
      const fuel=Math.round(shift.fuel)
      html='<div class="row">'+logo+'<em>Shift summary</em>'+btn('KeyU','Close')+'</div>'+
        '<b>'+cash(shift.gross-shift.hire-fuel)+' net</b><div class="route">'+shift.count+(shift.count===1?' trip · ':' trips · ')+(shift.count?(shift.stars/shift.count).toFixed(1):'–')+' ★ · '+km(shift.distance)+
        '<small>Cash '+cash(shift.gross)+' · Tips included '+cash(shift.tips)+'</small><small>Fuel used '+cash(fuel)+' · Hire '+cash(shift.hire)+'</small></div>'+goal
    }else if(hire){
      html='<div class="row">'+logo+'<em>Hire a taxi</em>'+btn('KeyU','Close')+'</div><b>'+cash(hire.cost)+' today</b><small>Until midnight in Nepal. Fuel included.</small><div class="buttons">'+btn('Digit1','Hire & drive')+'</div>'
    }else if(on){
      html='<div class="row"><em lang="ne">घुमसाथी</em>'+btn('KeyU','End shift')+'</div>'
      if(receipt){
        html+='<b>'+cash(receipt.total)+' · '+'★'.repeat(receipt.stars)+'</b><small>Tip '+cash(receipt.tip)+' · Bonus '+cash(receipt.bonus)+'</small>'+goal
      }else if(q){
        const {person,legs}=q,run=w?.run
        html+='<div class="row">'+(q.express?'Priority · ':'')+(q.hot?'Hot food':q.delivery?'Parcel':title)+'<b>'+(mode==='taxi'&&!run?'~':'')+cash(run?.cash??q.fare)+'</b></div>'+
          '<small>'+person.name+' · '+person.mood+(q.luggage?' · Luggage':'')+'</small>'
        if(!w)html+='<div class="route">'+legs.map((l,i)=>(i?'→ ':'● ')+escape(l.stop.name)).join('<br>')+'</div>'
        html+='<small class="tripLength">'+km(q.distance)+(q.factor>1?' · ×'+q.factor:'')+(!w?' · '+km(legs[0].distance)+' to pickup':'')+'</small>'
        if(mode==='taxi')html+='<small class="tariff">Rs 50 + 64/km + 10/min waiting</small>'
        if(w&&active.step>1){
          if(mode==='taxi')html+='<small>'+km(run.metres)+' · '+Math.floor(run.wait)+' s waiting</small>'
          if(q.delivery)html+='<small>'+(q.hot?(run.elapsed<q.target?'Hot for '+Math.ceil(q.target-run.elapsed)+' s':'Cold · base pay safe')+' · ':'')+run.bumps+' bumps</small>'
          if(line)html+='<div class="speech" lang="ne">'+line.ne+'<small lang="en">'+line.en+'</small></div>'
        }
        if(!w)html+='<div class="buttons">'+btn('Digit1','Take · '+Math.ceil(left)+'s')+btn('Digit2','Pass')+'</div>'
      }else html+='<b>'+title+'</b> · '+stars+'<small>'+(lost||'Finding the next request…')+'</small><small>4.5 ★ after 3 trips unlocks priority</small>'
      if(!w&&!receipt)html+='<small>'+goal+'</small>'
      if(!w&&mode!=='taxi'&&!receipt)html+='<div class="row">'+btn('Digit3',mode==='bike'?'Switch to delivery':'Switch to rides')+'<small>'+stars+'</small></div>'
    }else if(!active&&ride){
      full=false;html=btn('KeyU',logo+(ride==='foot'?'Hire taxi':ride==='hire'?'Taxi hire':'On duty'))
    }
    if(html!==last){last=html;card.hidden=!html;card.classList.toggle('full',full);card.classList.toggle('running',!!w);card.innerHTML=html}
  }
  function tick(dt){if(flash>0&&(flash-=dt)<=0)delete wallet.dataset.gain}
  return {show,balance,gain,tick}
}
