// WIND AND WATER, Pokhara's long story in ten chapters. Places, words and rules of each chapter; what
// the rules do is in rules.js, how a scene looks in scene.js. Everybody here is invented.
// A step is a step of src/missions.js (`by`, `trip`, `photo`, `hold`, `slow`, `line`) and may also have
//   load  what one carries on the way there      ask   a question put before the step begins
//   hunt  no arrow at first, one goes by ear      deep  below the ground, not above it
//   rest  one gets one's breath back              lamp  a lamp stays here
import {docks,launch,field,zipTop,zipEnd} from '../activities.js'
export const shelf='Wind and Water'
// Who they are, and which body of the crowd plays them.
export const cast={'Man Bahadur':'M02',Muna:'F14',Dilmaya:'F05','Captain Tek':'M17',Anu:'F06'}
const fishtail=[-1875,-31630]
export const bearing=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1])
export function chapters({job,stop,places,index}){
  const list=[],[ghat,isle,anadu]=docks,west=ghat.ashore
  const door=(name,n=0)=>{const s=places.find(p=>p.name===name).stops;return s[Math.min(n,s.length-1)].slice(0,2)}
  const foot=(at,instruction,extra)=>stop(at,instruction,extra?.radius??5,extra)
  // A point of the street itself, for whatever one drives.
  const road=(at,instruction,extra)=>{
    const {lane:l,t}=index.closest(...at,l=>l.k>=1&&l.w>=3)
    return stop([l.a[0]+l.dx*t,l.a[1]+l.dz*t],instruction,extra?.radius??8,{street:l.name,by:'any',slow:2.4,...extra})
  }
  const wet=(at,instruction,extra)=>stop(at,instruction,13,{by:'doonga',wet:true,...extra})
  const photo=(at,instruction,extra)=>foot(at,instruction,{radius:5,heading:bearing(at,fishtail),photo:true,slow:.65,hold:1.5,...extra})
  function add(id,title,place,speaker,blurb,vehicle,at,steps,extra){
    const build=typeof steps==='function'?steps:null
    const m=job('saga-'+id,'story',title,place,blurb,vehicle,at,build?build({}):steps,
      {saga:true,any:true,shelf,part:list.length+1,speaker,build,requires:list.at(-1)?.id,...extra})
    if(m.limit)m.deadline=m.limit
    if(m.light)m.hour=m.light[0]
    if(at)m.heading??=bearing(at,m.steps[0].at)
    list.push(m)
  }

  add('boat','A boat without a name','Lakeside Fishers','Man Bahadur','A boat needs three things: sal wood, patience and a name. I have two of them.',null,door('Lakeside Fishers'),[
    foot([-1106.9,61.7],'Fetch the last planks from the timber cart',{slow:1.6,line:'Muna · Baba ordered three. The third is for his mistakes.'}),
    foot(door('Barahi Ghat'),'Carry the planks to the jetty',{load:'planks',slow:1.6,line:'Man Bahadur · Sal wood. It will still float when I don’t.'}),
    foot(isle.ashore,'to the island · her first time on the water',{radius:9,trip:'doonga',ask:'name',line:'Muna · She goes straight! Baba, she goes straight!'}),
    foot(door('Tal Barahi'),'Ring the bell for the new boat',{radius:4,slow:1.2,hold:1.5}),
    foot(west,'back to Barahi Ghat',{radius:9,trip:'doonga'})
  ],{hour:7.2,scene:[
    ['Anu','Dunga FM, good morning, Pokhara! Day nineteen without a sunrise. Tomorrow, surely.','on the radio'],
    ['Man Bahadur','She says that every day. Hold this plank.'],
    ['Muna','Baba, from up there the whole lake must look like your workbench.','looks up at the paragliders'],
    ['Man Bahadur','From up there you can’t smell the wood. You, friend! Two strong arms. Will you help?']
  ],asks:{name:{who:'Man Bahadur',text:'What shall we paint on her bow?',options:[
    ['hawa','Hāwā','“Wind”. She’ll be quick.','Muna · Wind. That’s me, Baba. That’s my name for her.'],
    ['machhi','Sāno Māchhā','“Little fish”. She’ll be steady.','Man Bahadur · Little fish. My mother called me that.']
  ]}},ending:'“She has a name now. So she has to come home.”',
  gift:['The builder’s oar','Every doonga you row is quicker']})

  add('eggs','Twelve eggs for the ridge','Sarangkot','Dilmaya','My guests want omelette. My hens want a holiday. And the stairs want your knees.',null,[-1582.2,-3241.6],[
    foot([-1661.3,-3331.7],'Up the mapped steps with the basket',{load:'doko',line:'Dilmaya · Walk like a cow, not like a goat. Then the eggs live.'}),
    foot([-1810.7,-3426.7],'On up the hill · don’t shake the eggs',{load:'doko'}),
    foot([-1858.5,-3655],'Rest the basket for a moment',{load:'doko',slow:.8,hold:2.5,rest:true,line:'Dilmaya · Look back. That’s how far down the lake is. Now you know why I buy eggs only once.'}),
    foot([-1964,-3787],'Past the last houses',{load:'doko'}),
    foot(door('Sarangkot View Tower'),'Bring the basket to Dilmaya’s terrace',{load:'doko',slow:1.5,hold:1})
  ],{hour:15.6,eggs:12,scene:[
    ['Dilmaya','You’re the one with the arms! Man Bahadur telephoned. He never telephones.'],
    ['Dilmaya','Twelve eggs, two cabbages, one kilometre of hill. Running breaks eggs. I count them at the top.'],
    ['Dilmaya','Muna comes up here every Saturday, you know. She holds the wings for the pilots. Not a word to her father.']
  ],ending:'“Sit. The omelette is for you. The guests can have cabbage.”',
  gift:['A bed on the ridge','Wake up at Sarangkot before the sun']})

  add('medals','Six o’clock means five to six','Lakeside','Captain Tek','Twenty-two years a Gurkha, never late once. Today my own tin of medals is late. Drive!','jeep',null,[
    road([-485,593],'Along the lake road · slow down at the tailor’s',{line:'Captain Tek · New ribbons. The moths ate the old ones. The moths are braver than some officers.'}),
    road([1702,0],'To Prithvi Chowk · the photographer has the old picture',{line:'Captain Tek · That’s my father, 1944. Same nose. Better posture.'}),
    road([2009.9,-3960],'To the gate by K.I. Singh Pul',{slow:1.6,line:'Captain Tek · Park straight. Straighter. Good.'}),
    foot(door('Gurkha Memorial Museum'),'Bring the tin to the museum',{load:'tin',slow:1.4,hold:1.5,line:'Captain Tek · They put him by the window. He’d like that. He liked weather.'}),
    photo(door('K.I. Singh Pul'),'One picture for the Captain’s wall · face the Fishtail',{})
  ],{hour:8.4,limit:860,late:'Captain Tek looks at his watch and says nothing. That is worse.',from:[-920,339],scene:[
    ['Captain Tek','Trekking office, Tek Gurung, retired captain. You’re four minutes early. Good. That’s nearly on time.'],
    ['Captain Tek','The museum opens a case for my father today. His medals are in this tin. The ribbons aren’t.'],
    ['Captain Tek','Three stops. We drive on the left, we don’t shout, and we arrive.']
  ],ending:'“In the regiment we’d say: not bad. That is the highest one.”',
  gift:['The Captain’s boots','Hills cost you half the breath']})

  add('radio','The sounds of a town','Lakeside','Anu','People abroad write to me: Anu, play us home. Not a song. Home. Help me catch it.','chari',null,[
    foot(door('Lakeside Pasture'),'Record the buffaloes by the lake · stand still',{radius:6,slow:.5,hold:4,line:'Anu · Perfect. That one is the chairman, I think.'}),
    foot(door('Devi’s Falls'),'Record the water that falls into the ground',{radius:6,slow:.5,hold:4,line:'Anu · Patale Chhango! A river that goes down a hole and doesn’t complain.'}),
    foot(door('Pokhara Airport',2),'Record people coming home',{radius:7,slow:.5,hold:4,line:'Anu · Did you hear? She said only “you’ve got thin”. They all say that.'}),
    road([964,1724],'To the van with the aerial at Mustang Chowk',{ask:'story',slow:1.4,line:'Anu · We’re on in ten seconds. Breathe.'})
  ],{hour:10.5,from:[-1055,-489],scene:[
    ['Anu','You’re the voice in the background of my buffalo tape! I need your ears.'],
    ['Anu','Three sounds. Stop the engine, stand still, and don’t say “is it recording”.'],
    ['Anu','And I’ve met a girl who sells boats and dreams of wings. What a story. Or is it a secret?']
  ],asks:{story:{who:'Anu',text:'Muna’s story is good radio. Her father listens every day. Do I tell it?',options:[
    ['radio','Tell it','All Pokhara will know. Her father too.','Anu · Without her name. But he knows his own workbench when he hears it.'],
    ['quiet','Let her tell him','It is hers to say.','Anu · You’re right. Some things need a kitchen, not an aerial.']
  ]}},ending:'“Eleven letters already. One from Qatar. He says he could smell the buffalo.”',
  gift:['Anu’s weather line','Ask Dunga FM for sun, cloud or rain']})

  const cave=places.find(p=>p.name==='Mahendra Cave'),hall=k=>{const st=cave.cave.st,q=st[Math.floor((st.length-1)*k)];return [q.x,q.z]}
  add('bhunte','Bhunte!','Mahendra Pul','Dilmaya','Small, round, one ear up. He barks at drums, thunder and cabbages. And now he’s gone!','chari',null,[
    foot([2199.3,-3424],'Ask at the campus gate',{radius:7,slow:1.8,line:'Dilmaya · A student gave him a samosa. Then a second one. He went on along the gorge.'}),
    foot([1983.1,-3633.3],'Listen along the Seti gorge',{radius:9,hunt:true,line:'Dilmaya · A samosa paper! And he can’t read, so he didn’t need it.'}),
    foot(door('K.I. Singh Pul'),'Listen by the bridge · keep off the edge',{radius:7,hunt:true,slow:1.6,line:'Dilmaya · Gone again? The jeep driver says: a round dog, on the seat, like a guest. To Mahendra Cave!'}),
    foot(door('Mahendra Cave'),'Follow him to Mahendra Cave',{radius:7,slow:1.8,line:'Dilmaya · I hear him! Under the ground. Bhunte, you’re not a bat!'}),
    foot(cave.F(1,.6),'Take the stairs down',{radius:2.4}),
    foot(cave.F(cave.D,.5),'Into the dark · mind your head',{radius:2.6,deep:true}),
    foot(hall(.45),'Go by ear',{radius:4,hunt:true,deep:true}),
    foot(hall(.8),'Deeper · he’s sitting in the dark',{radius:4,hunt:true,deep:true,slow:1.2,hold:2,line:'Dilmaya · There you are. All that way, to bark at your own echo.'})
  ],{hour:14,from:[2262,-1540],scene:[
    ['Dilmaya','Last night it thundered. This morning the basket is empty. Bhunte has never missed a breakfast!'],
    ['Dilmaya','He rode down with the milk jeep. Somebody saw him near the campus, by the gorge.'],
    ['Dilmaya','Go by your ears. When he’s near you’ll know. All of Pokhara knows when he’s near.']
  ],ending:'“He’s eaten five omelettes. I think he missed me.”',
  gift:['Bhunte’s nose','He finds the next prayer flags for you']})

  const guests=[wet([-1650,120],'To the drifting boat · keep the bow to the wind',{line:'Man Bahadur · Take the rope! Sit down, sir. Yes, also for the photograph.'})]
  const goat=[foot(anadu.ashore,'to the Anadu shore · the boy and his goat',{radius:9,trip:'doonga',line:'Muna · He won’t come without her. She won’t come without him. So: both.'})]
  add('storm','Storm on Phewa','Barahi Ghat','Man Bahadur','The wind has turned and two boats aren’t home. The motorboat has no petrol. It never has.',null,door('Barahi Ghat'),c=>[
    wet([-1480,150],'Row out past the jetty',{}),
    ...(c.first==='goat'?[{...goat[0],ask:'first'},...guests]:[{...guests[0],ask:'first'},...goat]),
    foot(west,'home to Barahi Ghat',{radius:9,trip:'doonga',line:'Man Bahadur · Everybody? Everybody. Good. Now my hands may shake.'}),
    foot(door('Lakeside Fishers'),'Bring them to the fire at the boat shed',{radius:6,slow:1.6})
  ],{hour:16.3,storm:true,scene:[
    ['Anu','A warning for Phewa: wind from the south-west, strong. Please stay ashore. I mean you, cousin.','on the radio'],
    ['Man Bahadur','A couple with a camera, off the island. And little Suraj on the far shore, with the goat.'],
    ['Muna','I’ll call the wind for you, Baba taught me the water. When a gust comes, don’t fight it. Lean, then row.']
  ],asks:{first:{who:'Muna',text:'Two boats’ worth of trouble. Who first?',options:[
    ['guests','The drifting boat','They have no oar left.','Muna · Straight on, then. The goat can wait. She’s a goat.'],
    ['goat','The boy at Anadu','He is nine years old.','Muna · Across the lake, then. The others can sing until we come.']
  ]}},ending:'“You rowed badly, and you came back with everybody. That’s the right way round.”',
  gift:['Keys to the jetties','Start a boat from any shore of Phewa']})

  add('wings','The first wings','Sarangkot','Muna','I’ve packed other people’s wings for three years. Today one of them is mine.',null,door('Sarangkot Takeoff'),c=>[
    ...(c.story==='radio'?[]:[
      foot([-1699.5,-3910.7],'Fetch Man Bahadur · he stopped on the lane above',{slow:1.5,line:'Man Bahadur · She told me in the kitchen. I said no. Then I burnt the rice. Then I came.'}),
      foot(door('Sarangkot Takeoff'),'Walk him to the launch',{radius:8,line:'Man Bahadur · It’s only cloth! Muna. It’s only cloth and string.'})]),
    foot([-1712,-2520],'Fly out over the red roofs',{radius:200,by:'tandem',line:c.story==='radio'?'Muna · Half the town is waving. Thank you, Anu!':'Muna · He’s waving! With both hands! He never lets go of a thing with both hands.'}),
    foot([-1900,-900],'On to the lake · let her carry you',{radius:330,by:'tandem',line:'Muna · The lake is exactly like his workbench. I was right.'}),
    foot(field.slice(),'Land on the grass by the water',{radius:75,trip:'tandem'}),
    foot(door('Phewa Landing'),'Walk to the family',{radius:7,slow:1.6,line:c.story==='radio'?'Man Bahadur · I heard a story on the radio. About a man who didn’t look up. I’ve looked up now.':'Man Bahadur · You were very small. And then you were my daughter again.'})
  ],{hour:11.2,scene:[
    ['Muna','My instructor sits behind us. He only touches the lines if I do something stupid.'],
    ['Muna','I’ve told him I never do anything stupid. You came, so now I have a witness.'],
    ['Muna','Run until the ground is gone. It sounds easy. It is easy. That’s what frightens me.']
  ],ending:'“Again. Baba, did you see? Again!”',
  gift:['Muna’s seat','Go straight to the launch, wing unpacked']})

  add('race','Beat the Captain to Hemja','Sarangkot','Captain Tek','My motorbike, eleven kilometres of road. Your legs and that washing line. Loser buys the momo.',null,door('Sarangkot View Tower'),[
    foot([-2062.5,-4139.4],'Run along the ridge',{radius:7}),
    foot([-2298.4,-4276.8],'Keep to the ridge path',{radius:7,line:'Captain Tek · First bend! I hear no footsteps behind me. Naturally.'}),
    foot([-2531.7,-4477.2],'The cable is just ahead',{radius:7}),
    foot(zipEnd.slice(),'to Hemja · let go of nothing',{radius:20,trip:'zip',line:'Muna · A hundred kilometres an hour! That isn’t transport, that’s a thunderbolt.'}),
    foot([-1076.3,-5384.9],'Run to the milestone on the road',{radius:6,line:'Captain Tek · My chain came off. I want that written down.'})
  ],{hour:9.5,rival:{name:'the Captain',metres:4200,pace:11},limit:382,late:'The Captain is there first, and has already ordered · finish anyway',scene:[
    ['Captain Tek','A bet. Dilmaya says the zip line is faster than the regiment. I say nothing is faster than the regiment.'],
    ['Dilmaya','Take the ridge path. And tie your laces, I’ve seen your laces.'],
    ['Captain Tek','I’m on the road already, seven kilometres down. In the regiment that’s called preparation. Go!','on the telephone']
  ],ending:'“Buff or veg? I pay. I say it only once.”',
  gift:['The Captain’s second scooter','A Chari 110 in your garage']})

  const lamp=(at,n,line)=>foot(at,'Up through the forest · lamp '+n+' of 5',{load:'lamps',slow:.9,hold:1.4,lamp:true,line})
  add('lamps','Five lamps up the hill','Barahi Ghat','Dilmaya','The path to the Peace Pagoda is dark, and the old ones want to walk it for the sunrise.',null,door('Barahi Ghat'),[
    foot(anadu.ashore,'across to the Anadu shore',{radius:9,trip:'doonga',load:'lamps',line:'Man Bahadur · The old ferry line. My father rowed it for two rupees and gossip.'}),
    lamp([-2127.2,294.9],1,'Dilmaya · One. That’s for my mother. She counted steps aloud.'),
    lamp([-2226.3,392.3],2),
    lamp([-2281,585.4],3,'Muna · You can see it from the water already. Like a necklace.'),
    lamp([-2314.9,781.5],4),
    lamp([-2214.9,933.3],5,'Dilmaya · Five. Now nobody has an excuse.'),
    foot(door('World Peace Pagoda'),'Up to the white stupa · quietly',{slow:1.3,hold:2,rest:true}),
    photo([-2271.3,971.4],'The lake at night · face the Fishtail',{hold:2})
  ],{light:[17.7,19.4],scene:[
    ['Dilmaya','Solar lamps. The youth club paid with a football match. They lost, but the tickets were sold.'],
    ['Man Bahadur','Cross with the last light, then up from Anadu. I’ll mind the boat. My knees will mind me.'],
    ['Anu','Day fifty-two, dear listeners. The weather office uses the word “perhaps”. That is new!','on the radio']
  ],ending:'“My mother would have walked it twice.”',
  gift:['The lit path','Go up to the Peace Pagoda at dusk']})

  add('sunrise','The sunrise everybody waits for','Sarangkot Road','Muna','Fifty-three mornings of cloud. Everybody’s going up anyway. Get the jeep!','jeep',null,c=>[
    road([-1034.8,-3799.7],'Pick up Anu, with aerial',{slow:1.6,line:'Anu · We are live. If it’s cloudy again I’ll describe it from memory.'}),
    road([-1921,-3846],'Stop where the road ends',{slow:1.6,line:'Captain Tek · Zero five eighteen, two minutes early. Everybody. I may cry later, not now.'}),
    foot(door('Sarangkot View Tower'),'Carry the tea up the steps',{load:'doko',line:'Dilmaya · Tea first. The sun can wait, it has practice.'}),
    foot(door('Sarangkot View Tower',1),'Stand with them · face the Fishtail',{radius:8,photo:true,heading:bearing(door('Sarangkot View Tower',1),fishtail),slow:.65,hold:7,dawn:true,
      line:c.first==='goat'?'Man Bahadur · Look at it. Even Suraj’s goat is looking.':'Man Bahadur · Look at it. Fifty-three days. It was there the whole time.'}),
    ...(c.last==='stay'?[
      foot(door('Sarangkot Takeoff'),'Down to the launch with her father',{radius:8,ask:'last',line:'Muna · Nobody behind me this time. Baba, hold the wing. Now let go.'}),
      foot([-1668,-3790],'Watch her until she’s over the water',{radius:14,slow:.6,hold:6,line:'Man Bahadur · She’s over '+(c.name==='machhi'?'Sāno Māchhā':'Hāwā')+'. My boat and my girl, one above the other.'})
    ]:[
      foot([-1712,-2520],'Take off into the morning',{radius:200,by:'tandem',ask:'last',line:'Muna · Look left. No, don’t look at me. LOOK LEFT.'}),
      foot(field.slice(),'Down to the lake, as slowly as you like',{radius:75,trip:'tandem',line:'Muna · There, on the water. '+(c.name==='machhi'?'Sāno Māchhā':'Hāwā')+'. He rowed out to see us land.'}),
      foot(door('Phewa Landing'),'Breakfast. Everybody’s bringing something',{radius:7,slow:1.6})
    ])
  ],{light:[4.7,6.35],dawn:true,from:[-578,-3901],scene:[
    ['Anu','Dunga FM, day fifty-three, twenty to five. I should be asleep. So should you. Nobody is.'],
    ['Muna','I have my own licence since yesterday. If there’s a gap in the cloud, one gap, I’ll fly it.'],
    ['Muna','Baba’s awake too. He says he’s only going up to check the string.']
  ],asks:{last:{who:'Muna',text:'I’m going. Now, while it’s gold. Are you coming?',options:[
    ['fly','Fly with her','Two wings of colour over the lake.','Muna · Then hold on to nothing. That’s how it works.'],
    ['stay','Stay with her father','Somebody has to hold his other hand.','Man Bahadur · Good. I’d have fallen over the edge, alone.']
  ]}},ending:'“Good morning, Pokhara. That’s all. Just: good morning.”',
  gift:['Any sunrise you like','Call up that clear morning whenever you want']})

  for(const m of list)if(m.from){
    // The vehicle stands on the left of its street, looking the way it will go.
    const {lane:l,t}=index.closest(...m.from,l=>l.k>=1&&l.w>=3),n=Math.sqrt(l.d2),to=m.steps[0].at
    let u=l.dx/n,v=l.dz/n
    const at=[l.a[0]+l.dx*t,l.a[1]+l.dz*t]
    if(u*(to[0]-at[0])+v*(to[1]-at[1])<0){u=-u;v=-v}
    m.at=[at[0]+v*Math.min(1.3,l.w*.2),at[1]-u*Math.min(1.3,l.w*.2)];m.heading=Math.atan2(u,-v)
  }
  return list
}
