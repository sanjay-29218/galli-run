/*city*/import {lakeFacts} from './pokhara/facts.js'
import {lakeJobs,chapterTick} from './pokhara/jobs.js'
/*end*/// Map bake
const chapters={"steam":[[1385,42,-86,567],[139,248,171]],"parcel":[[995,997,1015,1006,1],[107,242,261,172]],"brass":[[93821,93825,94582,-94265],[194,177,540]],"spark":[[11643,11648,13145],[103,109]],"shower":[[-54036,53668,45081],[481,1064]],"lamps":[[-109128,-109124,-135451,-135443],[129,869,385]],"bus":[[996],[1542,1012,1013,1014],[1016,1017,1018,1019,1008,1009,1010,1011],[1007,2059]]}
// End bake

// Bhaktapur and the highway east. Stops use the same signed lane references
// and travel rules as the old-town jobs.
function bhaktapur({index,places,spot,taxis,lanePoint,job,stop,bearing,timing}){
  const airport=places[8]
  const nyat=places[24],bhai=places[25],palace=places[26],datt=places[29],pujari=places[30],pokhari=places[32]
  const directions=['north','north-east','east','south-east','south','south-west','west','north-west']
  const dir=h=>directions[(Math.round(h*4/Math.PI)+8)%8]
  const lane=n=>lanePoint(index,n)
  const startJuju=lane(163937),endJuju=lane(taxis[0])
  const startPots=lane(163798),endPots=lane(153372)
  const busLanes=[49995,65646,67284,152783,151048,-163443]
  const busNames=[['Jadibuti','Jadibuti! Aau, aau.'],['Kaushaltar','Kaushaltar! Room inside.'],
    ['Thimi · Gatthaghar','Sano Thimi! Bhaktapur next.'],['Sallaghari','Sallaghari! Hold tight.'],
    ['Drop off in Bhaktapur','Bhaktapur pugyo! Dhanyabad.']]
  const startBus=lane(busLanes[0])
  const busSteps=busLanes.slice(1).map((n,i)=>{
    const p=lane(n),[instruction,line]=busNames[i]
    return stop(p.at,instruction,10,{...p,line,slow:.9,hold:1.4})
  })
  const oldLane=lane(-163288)
  const shots=[
    [nyat.stops[1],nyat.at,'Nyatapola’s five tiers'],
    [palace.stops[1],[11790.61,3747.3],'the 55 windows'],
    [datt.stops[0],[12463.05,3603.64],'Dattatreya’s carvings'],
    [pujari.stops[0],[12479.76,3609.96],'the Peacock Window']
  ]
  const photoSteps=shots.map(([p,look,name])=>{
    const at=p.slice(0,2),heading=bearing(at,look)
    return stop(at,'Stand still facing '+dir(heading)+' · '+name,3,{heading,photo:true,hold:1,slow:.65})
  })
  const pad=[4910,790]
  const hover=(x,z,y,name)=>stop([x,z,y],'Hover at '+y+' m · '+name,66,{slow:5,hold:2.5,alt:32})
  return [
    job('juju','story','Juju dhau to New Road','Taumadhi','Bhaktapur’s juju dhau, straight from Taumadhi to New Road before it warms.','baagh',startJuju.at,[
      stop(startJuju.at,'Load the juju dhau at Taumadhi',6.5,{...startJuju,slow:1.5,line:'Set firm in its clay pot. Keep it steady to New Road.'}),
      stop(endJuju.at,'Deliver to New Road · '+endJuju.street,6.5,{...endJuju,slow:1.5,line:'Dhanyabad! Still cool.'})
    ],{...startJuju,distance:17831,mode:'cab',...timing('baagh',17831,.7,6,13565)}),
    job('pottery-run','story','Clay pots for Thimi','Pottery Square','A gentle run from Pottery Square to a shop in Thimi. Not one pot should crack.','tempo',startPots.at,[
      stop(startPots.at,'Load the clay pots at Pottery Square',6,{...startPots,slow:1.6,line:'Pots stacked. Bistārai, please.'}),
      stop(endPots.at,'Stop gently at the Thimi shop',6,{...endPots,slow:2.2,line:'Dhanyabad. Not a single crack.'})
    ],{...startPots,distance:7983,mode:'cab',...timing('tempo',7983,.65,8,4865)}),
    job('micro-bhaktapur','story','Bhaktapur microbus','Koteshwor','A morning shift on the Araniko Highway, calling at every stop to Bhaktapur.','micro',startBus.at,busSteps,
      {...startBus,distance:7641,mode:'cab',...timing('micro',7641,.62,16)}),
    job('photo-bhaktapur','photo','Four Bhaktapur frames','Bhaktapur','A slow photo walk to Nyatapola, the 55-Window Palace, Dattatreya and the Peacock Window.',null,photoSteps[0].at,photoSteps),
    job('dawn-bhaktapur','story','Sayapatri at dawn','Siddha Pokhari','Carry sayapatri from Siddha Pokhari through the old lanes to Bhairavnath and Dattatreya.',null,spot(pokhari,1),[
      stop([...oldLane.at],'Follow the old lane east',5,{line:'The shutters are just opening.'}),
      stop(bhai.stops[0].slice(0,2),'Leave flowers at Bhairavnath',6,{line:'Baje hangs the first garland.'}),
      stop(datt.stops[0].slice(0,2),'Bring the last bunch to Dattatreya',6,{line:'The morning puja can begin.'})
    ],{hour:6.25}),
    job('heli-bhaktapur','flight','Bhaktapur sky charter',airport.name,'Fly from Kathmandu airport to circle Bhaktapur’s temples, then land back at the apron.','heli',[4640,840],[
      hover(11873,3831,160,'Nyatapola'),
      hover(11773,3747,150,'Bhaktapur Durbar Square'),
      stop([...pad,0],'Land and stop on the apron',26,{land:true,slow:1.5})
    ],{spawn:pad})
  ]
}

const facts=[
  'The eastern staircase climbs 365 steps to the stupa.',
  'The path around the stupa is called a kora. Walk clockwise with the pilgrims.',
  'The temple stands on the west bank of the Bagmati.',
  'Look for the remains of the older tower beside the new one.',
  'A narrow causeway leads to the temple in the middle of the pond.',
  'Look for the stone spires of Krishna Mandir among the tiered roofs.',
  'The former royal palace is now a museum.',
  'The name Singha Durbar means Lion Palace.',
  'The runway stretches more than three kilometres from end to end.',
  'The stadium has an oval running track around its football pitch.',
  'The garden has a small amphitheatre with grassy terraces.',
  'Look for the painted petals of a lotus on the traffic island.',
  'The broad forecourt faces New Baneshwor.',
  'Two stone lions keep watch at the entrance to this monastery.',
  'Look up to count the five tiers of the temple roof.',
  'The stupa sits in a courtyard just off the busy streets of Chabahil.',
  'Ghantaghar means clock tower. Look west for Rani Pokhari.',
  'The temple sits beside the open ground of Tundikhel.',
  'A tall wooden chariot carries the deity through Patan during the jatra.',
  'Look for the swords hanging under the temple roof.',
  'A pair of elephants guards the steps on the Kirtipur ridge.',
  'Four small chaityas stand around the central stupa.',
  'Bais means twenty-two. Count the spouts beside the pool.',
  'The monastery looks south over Boudha from Kopan hill.'
]

// The rides cost what the workshop asks for them.
import {PRICE} from './economy/prices.js'
export const stock=[
  ['teal','Peacock jacket',125,'coat'],['saffron','Marigold jacket',125,'coat'],
  ['shell','Midnight helmet',180,'hat'],['sun','Sunburst sticker',60,'decal'],['flower','Petal sticker',60,'decal'],
  ['scooter','Chari 110 scooter',PRICE.chari,'ride'],['gorkha','Gorkha 350',PRICE.gorkha,'ride'],['taxi','Maya 800 taxi',PRICE.taxi,'ride']
]
function thread({job,stop,index,lanePoint,places,spot}){
  const chain=[]
  function add(m,speaker,ending){
    const chapter=chain.length+1
    chain.push({...m,chapter,speaker,ending,opening:speaker+' · '+m.blurb,requires:chain.at(-1)?.id})
  }
  function road(id,title,place,blurb,vehicle,labels,extra={}){
    const [lanes,ds]=chapters[id],first=lanePoint(index,lanes[0])
    const steps=lanes.slice(1).map((n,i)=>{
      const p=lanePoint(index,n),[instruction,line,rules]=labels[i]
      const bus=id==='parcel'?[...(chapters.bus?.[i]??[]).map(r=>lanePoint(index,r).at),p.at]:null
      return stop(p.at,instruction,vehicle?8:6,{...p,line,bus,...rules})
    })
    return job(id,'story',title,place,blurb,vehicle,first.at,steps,
      {...first,distance:ds.reduce((x,y)=>x+y),mode:vehicle&&id!=='spark'?'cab':'local',...extra})
  }
  add(road('steam','The shop with no sign','Asan','Namaste! My sign’s gone for paint. Follow your nose. Or my directions.',null,[
    ['NW to Chittadhar Marg · 125 m','Now take the lane north-west.',{clue:true}],
    ['Find Chandraman Maskey Marg · NW','Last turn. Look for the steam!',{clue:true}],
    ['North to Swa Chapu Marg · 145 m',null,{clue:true,hold:.6,slow:1}]
  ]),'Mina','“Found me! Now help find my steamer.”')
  add(road('parcel','Up on the roof','Sundhara','My steamer went north on a bus. Red thread on the handle. Follow the roof signs!','chari',[
    ['Trail the bus up Kanti Path','There! Beside the blue sack.'],
    ['Keep the roof in sight','The conductor saw us.'],
    ['Stay behind to the pond','He’ll pass it down at the stop.'],
    ['Stop to take the steamer',null,{slow:1.5,hold:1}]
  ]),'Mina','“That’s a drum. Where’s the wedding band?”')
  add(road('brass','A very small orchestra','Durbar Marg','My old Maya 800 seats four. Today that includes the drum. Mind the jam.','taxi',[
    ['Stop for the drummer','He says the drum needs a window seat.',{slow:1,hold:1.2}],
    ['Wait for the wedding party to cross','La, go ahead. They’re waving us through.',{slow:.9,hold:3}],
    ['Ease into Baghbazar',null,{slow:1.6}]
  ]),'Raju','“The bride sent back Mina’s steamer!”')
  add(road('spark','Second gear','Kirtipur','Flat battery. Roll my Gorkha down the slope. Hit 16 km/h, then coast.','gorkha',[
    ['Roll downhill · reach 16 km/h','Listen to that! Now ease off.'],
    ['Coast to the workshop',null,{slow:3}]
  ]),'Nima','“That cough means it likes you.”')
  add(road('shower','No lid, no problem','Baneshwor','The lid’s still at the wedding. Get these flour sacks under cover before the rain.','pickup',[
    ['Cross the Dhobikhola','I can smell the rain from here.'],
    ['Park under cover by Maitighar',null,{slow:2}]
  ],{deadline:175,hour:16}),'Mina','“Enough flour for the whole tole.”')
  add(road('lamps','Before the first flame','Chabahil','A visitor wants to see the butter lamps being lit. My taxi knows the way.','taxi',[
    ['Stop for the visitor','She’s brought a scarf for Aama.',{slow:1,hold:1}],
    ['East on the Boudha road','Bistārai. We have time.'],
    ['Drop off outside the gate',null,{slow:1.5}]
  ],{deadline:155,hour:17.8}),'Raju','“She knew Aama from school!”')
  const dome=places[1]
  add(job('round','walk','The long way round','Boudha','One quiet turn, with the dome to our right. I’ll tell you who taught Raju to drive.',null,[5230,-1663],[
    stop(spot(dome,2),'Walk clockwise to the west side',8,{line:'Raju drove me to school for thirty years.'}),
    stop(spot(dome,1),'Pause by the shrine',7,{slow:.7,hold:2,line:'The first week, I had to steer.'}),
    stop([5278,-1716],'Continue round the east side',8),
    stop([5211,-1662],'Join Aama at the south side',8,{slow:1.2})
  ],{hour:18.3}),'Aama','“My old pupil is a doctor now.”')
  add(job('doctor','flight','Room for one more','Tribhuvan airport','Take my friend up to the hill clinic. Mina packed lunch. For the entire village.','heli',[4614,840],[
    stop([5070,-1350,165],'Climb north · 165 m',115,{alt:55,line:'See the ridge beyond the dome?'}),
    stop([5340,-3920,125],'Hover by Kopan · 125 m',65,{slow:5,hold:3,alt:28,line:'Doctor down. One last basket.'}),
    stop([5340,-3920,92],'Lower the lunch · 92 m',55,{slow:4,alt:14,hold:2})
  ],{spawn:[4910,790]}),'Aama','“And this time we’ve got the lid.”')
  return chain
}

// A pass counts only after a moving vehicle has gone from ahead to behind.
// Ignore oncoming traffic, parked cars, repeat crossings and low-speed shuffling.
function passes(s,p){
  if(p.crash){s.passPay=0;s.combo=0;s.near=new WeakMap();return}
  if(s.time>s.until)s.combo=0
  if(!p.cars||p.speed<4)return
  const x=Math.sin(p.heading),z=-Math.cos(p.heading)
  for(const c of p.cars){
    const dx=c.x-p.pos[0],dz=c.z-p.pos[1],along=dx*x+dz*z
    const gap=Math.abs(dx*z-dz*x)-(c.k?.width??.7)*.5-(p.width??.7)*.5
    if(Math.abs(along)>10||gap<.25||gap>1.65||c.speed<1||c.fx*x+c.fz*z<.75||p.speed<c.speed+1)continue
    if(along>2&&!s.passed.has(c))s.near.set(c,s.time)
    if(along< -2&&s.time-s.near.get(c)<4){
      s.near.delete(c);s.passed.add(c);s.until=s.time+12
      s.combo=Math.min(5,s.combo+1);s.passPay=Math.min(150,s.passPay+5*s.combo)
    }
  }
}
const diversions=[
  ['Puncture · pull over for a quick patch',.5,2,'Nima · Good as new!'],
  ['Raju’s waving · slow down to say hello',4,1,'Raju · Chiya later?'],
  ['Procession crossing · wait here',.8,2.5,'The last drummer waves you on.'],
  ['Lane blocked · crawl past the handcart',2.5,1.5,'Clear road ahead.']
]
export function neighbourhood(ctx){
  const {saved,events,spend,persist}=ctx,wardrobe={owned:[],wear:{}}
  for(const [key,,,slot] of stock)if(Array.isArray(saved.wardrobe?.owned)&&saved.wardrobe.owned.includes(key)){
    wardrobe.owned.push(key)
    if(saved.wardrobe.wear?.[slot]===key)wardrobe.wear[slot]=key
  }
  function buy(key){
    const item=stock.find(row=>row[0]===key)
    if(!item)return false
    const [,,price,slot]=item
    if(!wardrobe.owned.includes(key)){
      if(!spend(price))return false
      wardrobe.owned.push(key)
    }
    if(slot!=='ride')wardrobe.wear[slot]=wardrobe.wear[slot]===key?null:key
    persist();return true
  }
  const say=line=>events.push(['say','Street',line])
  function start(s,m){
    Object.assign(s,{near:new WeakMap(),passed:new WeakSet(),combo:0,passPay:0,extra:0,chapter:m.chapter,
      deadline:m.deadline,nextEvent:36,variant:Math.abs((m.lane??0)+(saved.seed??0)+(saved.rides??0))%4})
    if(m.resume){
      s.fired=m.resume.fired===true
      s.trail=Number.isFinite(m.resume.trail)?Math.max(0,m.resume.trail):0
      s.passPay=Number.isInteger(m.resume.passPay)?Math.max(0,Math.min(150,m.resume.passPay)):0
    }
    if(m.deadline)s.timeLeft=m.deadline
  }
  function tick(s,m,t,p,dt,inside,hit){
/*city*/    if(globalThis.POKHARA&&chapterTick(s,m,t,p,say)===false)return false
/*end*/    if(m.vehicle&&m.kind!=='flight'&&(p.crash||s.passPay<150&&!hit))passes(s,p)
    if(m.deadline){
      s.timeLeft=Math.max(0,m.deadline-s.time)||null
      if(!s.timeLeft&&!s.late){s.late=true;say(/*city*/m.late?m.late:/*end*/m.id==='lamps'?'Lamps lit · finish for the fare':'Rain! Deliver for base pay')}
    }
    if(t.clue){
      s.hidden=s.time-s.since<30&&!s.auto
      if(!s.hidden)s.instruction='Mina sent directions · follow the arrows'
    }
    if(m.id==='spark'&&s.step===1&&!s.fired){
      if(p.speed>=4.45){s.fired=true;say('Engine caught! · Rs 50')}
      else if(inside){
        s.instruction='Nima gives a push · hold still'
        if((s.push=(s.push??0)+dt)<2)return false
        s.fired='help'
      }
    }
    if(m.id==='parcel'){
      const path=t.bus
      let left=(s.time-s.since)*7,a=(m.steps[s.step-2]??m).at
      for(const b of path){
        const len=Math.hypot(b[0]-a[0],b[1]-a[1])
        if(left<len){
          const u=left/len
          s.roof=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
          break
        }
        left-=len;a=b;s.roof=b
      }
      const gap=Math.hypot(p.pos[0]-s.roof[0],p.pos[1]-s.roof[1])
      if(!inside)s.instruction='Follow 9–38 m back · '+Math.round(gap)+' m'
      if(gap<38&&gap>9&&p.speed>1&&!inside){
        const old=s.trail??0
        s.trail=old+dt
        if(old<=20&&s.trail>20)say('Kept sight of the parcel · Rs 50')
      }
      if(gap>50)s.instruction='Catch up · bus waits at the stop'
      if(inside&&s.roof!==t.at){
        s.instruction='Ahead of the bus · wait here'
        s.waitBus=(s.waitBus??0)+dt
        if(s.waitBus<2)return false
      }else s.waitBus=0
    }
    s.aside=null
    if(!m.chapter&&!m.intro&&['story','taxi','momo'].includes(m.kind)&&m.vehicle&&m.distance&&s.time>=s.nextEvent&&!inside){
      const [prompt,limit,duration,thanks]=diversions[s.variant]
      if(!s.event){s.event=s.time;s.pause=0}
      s.instruction=prompt
      s.pause=Math.abs(p.speed)<=limit?s.pause+dt:0
      s.aside={left:1-(s.time-s.event)/10,held:Math.min(1,s.pause/duration)}
      if(s.pause>=duration||s.time-s.event>10){
        if(s.pause>=duration){s.extra+=30;say(thanks+' · Rs 30')}
        s.variant=(s.variant+1)%4;s.event=0;s.aside=null;s.nextEvent=s.time+65
      }
    }
  }
  function tips(s,m,hit){
    return s.extra+(hit?0:s.passPay)+(s.fired===true||s.trail>20||m.deadline&&!s.late?50:0)
  }
  const jobs=/*city*/globalThis.POKHARA?lakeJobs(ctx):/*end*/[...thread(ctx),...bhaktapur(ctx)]
  const resume=saved.checkpoint
  const m=jobs.find(m=>m.chapter&&m.id===resume?.id)
  if(m&&Number.isInteger(resume.step)&&resume.step>0&&resume.step<m.steps.length&&
      Number.isFinite(resume.time)&&resume.time>=0)m.resume=resume
  function checkpoint(m,s,hit){
/*city*/    // Only from where one can stand and the vehicle of the job can too.
    if(globalThis.POKHARA&&s.step<s.stepCount&&(m.steps[s.step-1].wet||m.vehicle&&!m.steps[s.step-1].by||m.steps[s.step].trip))return
/*end*/    saved.checkpoint=m.resume=s.step===s.stepCount?null:{
      id:m.id,step:s.step,time:s.time,hit,fired:s.fired,trail:s.trail,passPay:s.passPay
    }
    if(m.resume)persist()
  }
  return {jobs,start,tick,tips,wardrobe,buy,checkpoint,facts:/*city*/globalThis.POKHARA?lakeFacts:/*end*/facts}
}
