// Twelve jobs that only Pokhara can have. They come with the big map (src/map-book.js). Any order.
// A road leg may be done with whatever one has; the vehicle of the job stands ready at the start.
import {ways} from '../../data/pokhara/job-ways.js'
import {docks,launch,field} from './activities.js'
// Machhapuchhre, 28.4950 N 83.9494 E, in the metres of the map.
const fishtail=[-1875,-31630]
const bearing=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
export function lakeJobs({job,stop,places,timing}){
  const list=[],place=name=>places.find(p=>p.name===name)
  const door=(name,n=0)=>{const p=place(name);return p.stops[Math.min(n,p.stops.length-1)].slice(0,2)}
  const add=(m,speaker,ending)=>list.push({...m,chapter:list.length+1,speaker,ending,opening:speaker+' · '+m.blurb})
  const on=(id,n,instruction,extra={})=>{const [x,z,heading,street]=ways[id][0][n];return stop([x,z],instruction,extra.radius??7,{heading,street,by:'any',slow:2.2,...extra})}
  const road=(id,used=ways[id][1].length)=>{const [x,z,heading]=ways[id][0][0];return {at:[x,z],heading,distance:ways[id][1].slice(0,used).reduce((a,b)=>a+b,0),mode:'cab',any:true}}
  const foot=(at,instruction,extra={})=>stop(at,instruction,extra.radius??5,extra)
  const photo=(at,instruction,extra)=>foot(at,instruction,{radius:4,heading:bearing(at,fishtail),photo:true,slow:.65,hold:1.4,...extra})
  const [ghat,isle]=docks,west=ghat.ashore

  const dawn=road('sunrise')
  add(job('sunrise','story','Before the clouds','Sarangkot Road','My guests flew nine hours for one sunrise. The clouds get up early too. Take the jeep!','jeep',dawn.at,[
    on('sunrise',1,'Up the bends to Sarangkot',{radius:12,slow:null,chat:['Left side, please. My guests want to see the drop.'],line:'They’re awake now. All four of them.'}),
    on('sunrise',2,'Stop where the road ends',{chat:['That pink light on the right? Annapurna is waking up.','One of them asks for oat milk. At six o’clock.','Two more bends. Everybody breathe in.'],line:'Leave the jeep. The rest is steps.'}),
    photo(door('Sarangkot View Tower'),'Climb to the view tower · face the Fishtail',{line:'There. Nobody say anything.'})
  ],{...dawn,hour:5.75,deadline:Math.round(dawn.distance/6.4+150),late:'Clouds on the ridge · one gap left, keep going',clouds:true}),
  'Pemba','“They forgot to take a photo. That’s how good it was.”')

  add(job('letter','story','Post for the island','Barahi Ghat','The priest’s sister writes from Butwal every month. The postman can’t swim. Can you row?',null,west,[
    foot(isle.ashore,'to the island temple',{radius:9,trip:'doonga',chat:['Don’t row standing up. I tried it once.'],line:'Mind the pigeons.'}),
    foot(door('Tal Barahi'),'Find the priest at the temple',{radius:4,slow:1.5,hold:1,line:'From my sister! Wait. I’ll write her two lines.'}),
    foot(west,'back to Barahi Ghat',{radius:9,trip:'doonga',chat:['Keep the envelope dry. The last one swam.']})
  ],{any:true}),'Sunita','“Two lines? He filled the envelope.”')

  const fish=road('fish')
  add(job('fish','story','Fish before breakfast','Khapaudi','Still jumping, look! Three cafés want them before the ice melts. My knees want tea.','cargo',fish.at,[
    on('fish',1,'First café · slow down',{line:'Two kilos. And one for the cat.'}),
    on('fish',2,'Second café',{line:'You’re dripping on my floor. Dhanyabad!'}),
    on('fish',3,'Last café by the lake',{chat:['Slowly past the policeman. He likes fish too.']})
  ],{...fish,hour:6.8,deadline:Math.round(fish.distance/4.6+30),late:'The ice is water now · bring them anyway'}),'Bishnu','“Forty years I row. First time the fish took a bicycle.”')

  add(job('tandem','story','Bajai wants to see her roof','Sarangkot','I’m eighty-one. I’ve looked up at these wings for twenty years. Today they look up at me.',null,launch.slice(),[
    foot([-1712,-2520],'Fly over the red roof',{radius:190,by:'tandem',chat:['The pilot says, don’t look down. So I looked down.','An eagle! He’s jealous of our wing.','There’s my school. I still owe them a slate.'],line:'That’s my roof! Who left the washing out?'}),
    foot(field.slice(),'Land on the field by the lake',{radius:75,trip:'tandem',chat:['My husband said people can’t fly. Look who’s right now.','The boats, look. Like rice on a blue plate.','Wave to the buffaloes! They never wave back.'],line:'Again? No. First, tea.'}),
    foot(door('Phewa Landing'),'Walk Bajai to her family',{radius:7,slow:1.6})
  ],{any:true}),'Bajai','“Now I’ve seen it. The goat was on the roof as well.”')

  const trail=[[-1988,391],[-2160,310],[-2233,494],[-2317,757]]
  add(job('dog','story','Kali knows the way','Peace Pagoda trail','Black dog, one white sock. Kali went up the pagoda trail after a German sausage. Listen for her!',null,trail[0],[
    foot(trail[1],'Listen along the trail',{radius:9,line:'Paw prints. And a sausage paper.'}),
    foot(trail[2],'Follow the barking uphill',{radius:9,line:'She stole a sock from the tea house. Only one.'}),
    foot(trail[3],'Nearly there · follow the barking',{radius:9,line:'A black tail, there, between the trees!'}),
    foot(door('World Peace Pagoda'),'Find Kali at the pagoda',{radius:6,slow:1.4,hold:1.5})
  ],{dog:true}),'Sunita','“She does this every full moon. The view, I think.”')

  add(job('fishtail','photo','The mountain nobody climbs','Barahi Ghat','Machhapuchhre is holy, nobody stands on top. So we stand below. Three frames for my studio wall.',null,[-1290,205],[
    photo(west,'From the jetty · face the Fishtail',{line:'Next one with the lake in front. It’s far: take my bicycle, there on the landing.'}),
    photo([-1216,-1288],'From the north shore · face the Fishtail',{ride:true,lend:['cycle',-1290.5,185.4,1.6],chat:['My father took this one every morning. Same bicycle.','Clouds come after nine. The mountain is shy.','My studio has forty walls. All Fishtail.'],line:'Wait for the ripples to stop. There, two mountains.'}),
    photo(door('Phewa Landing'),'From the rice fields · mind the buffaloes',{chat:['If a buffalo walks into the picture, take two.']})
  ],{any:true,hour:7.4}),'Hari','“Three frames, three mountains. Same mountain.”')

  const rain=road('rain')
  add(job('rain','momo','Momo in the rain','Lakeside','Everybody orders when it pours. Lid on, visor down. The road is a river by the third door.','chari',rain.at,[
    on('rain',1,'First door · slow down',{line:'You came! In this?'}),
    on('rain',2,'Second door, by the boats',{line:'Come under the roof a minute.'}),
    on('rain',3,'Last door, up the lake road',{chat:['If the lid rattles, sing louder than the lid.']})
  ],{...rain,hour:17.2,rain:true,deadline:Math.round(rain.distance/6+45),late:'The momo cool down · bring them anyway'}),'Sunita','“Dry momo, wet driver. That’s how it should be.”')

  const bags=road('porter')
  add(job('porter','story','The wrong airport','Prithvi Chowk','Two airports now! The guest landed at the new one, his bags wait to fly from the old one. And my back…','pickup',bags.at,[
    on('porter',1,'Load the bags at the old airport',{slow:1.4,hold:2,chat:['My father carried stones for the old runway. Never got a ticket.','My back says turn left. The map also.'],line:'Four bags. One is only cheese.'}),
    on('porter',2,'Carry them to the guest house',{slow:1.4,chat:['Listen, one bag is ringing. Don’t answer.','He sent a photo. He’s waiting with a very sad face.','Bistārai over the bumps. The cheese is sleeping.']})
  ],{...bags}),'Dorje','“Thirty years I carried on my head. Today I sat. Nice!”')

  const late=road('late')
  add(job('late','story','One boot missing','Lakeside','The eight o’clock bus has my trekkers’ seats. It hasn’t got my trekkers. One is still looking for a boot!','taxi',late.at,[
    on('late',1,'Collect the trekkers',{chat:['Their names are Tom and Tom. Shout “Tom”.'],slow:1.2,hold:1.5,line:'Found it! It was on the other foot.'}),
    on('late',2,'To the Tourist Bus Park',{slow:1.5,chat:['I called the driver. He says one more tea.','He finished the tea. He’s looking at the biscuits.','No biscuits left! Now it’s serious.']})
  ],{...late,hour:7.5,deadline:Math.round(late.distance/6.6+40),late:'The driver waits for his tea · hurry'}),'Sunita','“They waved from the back window. With the boot.”')

  const wed=road('wedding')
  add(job('wedding','story','Marigolds for Bindhyabasini','Mahendra Pul','My cousin marries at the temple today. Eleven garlands, five musicians, one van. Sing if we get stuck.','van',wed.at,[
    on('wedding',1,'Fetch the musicians at Bhimsen Tole',{chat:['Don’t brake hard, I’m wearing nine of the garlands.'],slow:1.2,hold:2,line:'The big horn goes out of the window.'}),
    on('wedding',2,'Stop below the temple hill',{slow:1.4,chat:['The drummer wants the window open. The horn wants it closed.','I can see the hill! Fix my tika, somebody.'],line:'Up the steps with the flowers!'}),
    foot(door('Bindhyabasini'),'Leave the van · to the foot of the stair',{radius:6,line:'Sixty steps. The drummer counts them.'}),
    foot(door('Bindhyabasini',1),'Carry the garlands up to the temple',{radius:5,slow:1.5,hold:1.5})
  ],{...wed,hour:10}),'Asha','“She cried, he cried, the horn player cried. Beautiful.”')

  // A ring of marigolds on the water at each buoy, square to the way in.
  const course=[ghat.water,[-1378,166],[-1460,166],[-1546,238],[-1470,306],[-1385,262]]
  const mark=(at,n)=>stop(at,'Row round the island · buoy '+n,11,{by:'doonga',gate:true,wet:true,heading:bearing(course[n-1],at)})
  add(job('race','story','Once round the goddess','Barahi Ghat','Once round the island, me and you. I’m old and my boat leaks. You’ll still see my back.',null,[-1290,162],[
    ...course.slice(1).map((at,i)=>mark(at,i+1)),
    foot(west,'to the finish at Barahi Ghat',{radius:9,trip:'doonga'})
  ],{any:true,gold:215,silver:245,bronze:360,pace:2.45,
    late:'Bishnu is home and has made tea · row on'}),'Bishnu','“I let you win. Ask anybody.”')

  add(job('night','story','Lakeside after dark','Lakeside','Tonight we play by the water. Suman has the guitar, the drum is at the tea stall, and nobody has the singer.',null,[-938,352],[
    foot([-1005.5,121.9],'Fetch the madal from the tea stall',{radius:6,slow:1.6,chat:['Suman tunes for an hour, then he plays for ten minutes.'],line:'Careful, it’s older than the lake road.'}),
    foot([-1106.9,61.7],'Find Suman and his guitar',{radius:6,slow:1.6,line:'Five strings. The sixth is a surprise.'}),
    foot([-1147,147],'The singer is by the lake path',{radius:6,slow:1.6,line:'I was practising. To the ducks.'}),
    foot(west,'To the jetty · stay for the first song',{radius:9,slow:1,hold:9,chat:['She says she can’t sing. She says it every night.']})
  ],{hour:20.2,concert:true}),'Sunita','“Even the boats stopped to listen.”')
  return list
}
export const speakers=['Pemba','Sunita','Bishnu','Bajai','Hari','Dorje','Asha']
// The sky of a job, or nothing.
export function sky(s,m){
  if(m.rain)return {cloud:1,rain:.85}
  if(m.clouds)return {cloud:Math.min(.9,.12+.78*Math.min(1,s.time/m.deadline)**2),rain:0}
}
const metres=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Small things a job does while it runs; `false` holds the step back.
export function chapterTick(s,m,t,p,say){
  // Whoever rides along has something to say on a long stretch, never just before one arrives.
  if(t.chat){
    if(s.chatStep!==s.step){s.chatStep=s.step;s.chatted=0;s.chatFrom=s.time;s.whole=null}
    if(!s.board){
      const left=metres(p.pos,t.at);s.whole??=left
      const next=t.chat[s.chatted],gone=1-left/Math.max(1,s.whole)
      if(next&&left>70&&gone>=(s.chatted+1)/(t.chat.length+1)*.92&&s.time-s.chatFrom>11){s.chatted++;s.chatFrom=s.time;say(next.includes(' · ')?next:m.speaker+' · '+next)}
    }
  }
  if(m.dog)s.dog={at:t.at,near:Math.max(0,1-metres(p.pos,t.at)/130),found:s.step===s.stepCount&&metres(p.pos,t.at)<14}
  if(m.concert)s.music=s.step===s.stepCount&&metres(p.pos,t.at)<45
  if(m.pace&&s.step<=s.stepCount){
    // Where Bishnu is by now, along the same buoys.
    // He starts a few strokes ahead, so that there is somebody to catch.
    let left=26+Math.max(0,s.time-5)*m.pace,a=docks[0].water,i=1
    for(const g of m.steps){
      const b=g.wet?g.at:docks[0].water,d=metres(a,b)
      if(left<d){const h=bearing(a,b);s.rival=[a[0]+(b[0]-a[0])*left/d+4*Math.cos(h),a[1]+(b[1]-a[1])*left/d+4*Math.sin(h),h];break}
      left-=d;a=b;i++
    }
    if(i>m.steps.length&&!s.beaten){s.rival=[docks[0].water[0]+5,docks[0].water[1]+7,0];s.beaten=true;say('Bishnu’s home first · row on, he’s making tea')}
    s.lead=i<s.step||i===s.step&&s.rival&&metres(s.rival,t.wet?t.at:docks[0].water)>metres(p.pos,t.wet?t.at:docks[0].water)
    if(p.vehicle==='doonga')s.instruction=t.instruction+(s.lead?' · you lead':' · Bishnu leads')
  }
}
