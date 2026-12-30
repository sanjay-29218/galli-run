// Tourist bus and plane between Kathmandu and Pokhara. Part of the big map's script, which comes
// after Play. Each city is a page of its own (scripts/build.mjs), so one travels by opening the
// other page; the picture of the way covers the change (src/travel-art.js, src/open-start.js).
import {other,here,page,available,unavailable} from './cities.js'
// Where one gets on and, coming the other way, where one gets off: x, z, heading.
export const gates={
  kathmandu:{bus:[40,-3192,1.5,'Gongabu bus park'],plane:[4622,736,2.6,'Tribhuvan airport']},
  pokhara:{bus:[379,1000,.56,'Tourist Bus Park'],plane:[4490,2300,-1,'Pokhara International Airport']}
}
const fares={bus:90,plane:380},hours={bus:7,plane:.5}
export function boarding({job,stop,spend,persist,index}){
  const to=other(),name=to==='pokhara'?'Pokhara':'Kathmandu'
  return Object.entries(gates[here()]).map(([mode,[x,z,,place]])=>{
    const at=index.push(x,z,.8)??[x,z]
    return job('trip-'+mode,'travel',mode==='bus'?'Tourist bus to '+name:'Plane to '+name,place,
      mode==='bus'?'Seven hours along the river, window seat. Keep your money and clothes. Rides stay here.':'Twenty-five minutes beside the white mountains. Keep your money and clothes. Rides stay here.',
      null,at,[stop(at,place)],{price:'Rs '+fares[mode]+' · '+(mode==='bus'?'7 hours':'25 minutes'),
        go({session,notify,hour}){
          const s=session.state()
          if(s.ride||s.airborne){notify('Get off first. Your ride stays here.');return false}
          if(leaving)return false
          leave(mode,to,hour,{session,notify,spend,persist})
          return true
        }})
  })
}
let leaving=false
export async function leave(mode,to,clock=9,{session,notify=message=>alert(message),spend,persist}={}){
  if(leaving)return
  leaving=true
  if(!await available(to)){leaving=false;notify(unavailable());return}
  const s=session?.state()
  if(s?.ride||s?.airborne){leaving=false;return}
  // Only take the fare once the destination is available.
  const free=spend&&!spend(fares[mode])
  const began=performance.now()
  // Nobody is put down at a bus park in the middle of the night.
  let hour=(clock+hours[mode])%24
  if(hour>21.5||hour<5.8)hour=6.3
  document.body.insertAdjacentHTML('beforeend',globalThis.galliTripArt(mode,to,0,free))
  const cover=document.getElementById('trip')
  cover.showPopover?.();cover.animate([{opacity:0},{opacity:1}],450)
  const [x,z,heading]=gates[to][mode]
  setTimeout(()=>{
    // Paid as the bus rolls out: loading the page again before that costs nothing.
    persist?.()
    try{
      localStorage.setItem('galli-city',to)
      sessionStorage.setItem('galli-trip',JSON.stringify({to,at:[x,z,heading],hour,mode,elapsed:(performance.now()-began)/1000,free}))
    }catch{}
    location.assign(page(to)+(location.hash==='#qa'?'?welcome#qa':location.search+'#city='+to))
  },matchMedia('(prefers-reduced-motion: reduce)').matches?600:3600)
}
