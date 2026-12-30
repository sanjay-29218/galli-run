// The story itself. A chapter is a list of beats (src/story/rules.js): scenes with people and
// words, and goals between them. `if` looks at the choices made so far, texts may be functions of
// them. Positions are metres on the map; scripts/story-check.mjs proves that each can be reached.
//   scene  title, cast [who…], lines [[who,text,gesture]], pick {key,ask,options:[[value,label,reply]]}
//   go [x,z,(y)]   follow, race, chase: a way in paths.js   fight: how many
//   on: vehicle, null = on foot, left out = as you like; only: not another one
//   talk: said on the way; clue: no arrows for a while; care: something that can break; limit: s
export const people={
  Hira:{name:'Hira didi',kind:'F14',role:'Runs the workshop in Naradevi'},
  Sabin:{name:'Sabin',kind:'M07',role:'Friend. Learns Korean on a scooter'},
  Laxman:{name:'Laxman ba',kind:'M03',role:'Landlord, postman for 31 years'},
  Norbu:{name:'Norbu ba',kind:'M17',role:'Paints thangkas in Boudha'},
  Dipak:{name:'Dipak',kind:'M08',role:'Fastest rider at Chituwa Dispatch'},
  Rupa:{name:'Rupa madam',kind:'F02',role:'Owns Chituwa Dispatch'},
  Bikash:{name:'Bikash dai',kind:'M02',role:'Your cousin. Number switched off'},
  Phulmaya:{name:'Phulmaya aama',kind:'F05',role:'Sells marigolds and rice'},
  Sunita:{name:'Captain Sunita',kind:'F03',role:'Flies helicopters, breaks motorbikes'},
  Conductor:{name:'Conductor',kind:'M08'},Shopkeeper:{name:'Dentist',kind:'M02'},Tea:{name:'Tea seller',kind:'F05'},
  Tailor:{name:'Tailor',kind:'M03'},Stranger:{name:'Man in the dark',kind:'M08'},Second:{name:'His friend',kind:'M02'}
}
const shop=[-156,-220],room=[-884,-542],thahiti=[188,-483],boudha=[5204,-1625]
const W='Naradevi'
export const home={room,shop}
export const chapters=[
{id:'bag',title:'One bag',ne:'एउटा झोला',place:'Kalanki',at:[-2700,1440],heading:.6,hour:9.5,pays:120,grants:{friend:'Sabin'},
 blurb:'The night bus from Gorkha stops at Kalanki. You have one bag and a cousin’s phone number.',
 beats:[
  {scene:'The night bus',cast:['Conductor','Phulmaya'],lines:[
    ['Conductor','Kalanki! Kalanki! Everybody down. Whose chicken is this?','wave'],
    ['Phulmaya','Mine. She paid full fare.'],
    ['You','Bikash dai said: ring me when you arrive, I will fetch you.'],
    ['You','“The number you have dialled is switched off.”','shrug'],
    ['Phulmaya','First day in Kathmandu? It shows. You are standing on my rice.','laugh'],
    ['Phulmaya','Fifty kilos, and my nephew is late. My shop is just up the road.']],
   pick:{key:'sack',ask:'It is hot, and the old town is far.',options:[
    ['help','Carry the rice for her','La! Strong back, good heart. Come.'],
    ['hurry','Say sorry and go on','Go, go. Everybody in this city is in a hurry.']]}},
  {if:c=>c.sack==='help',go:[-2638,1352],on:null,r:5,say:'Carry the rice to Phulmaya aama’s shop',talk:[
    ['Phulmaya','My brother lets rooms in Dallu. Grumpy. Tell him I sent you.'],
    ['Phulmaya','Mind the taxi. They do not mind you.']],line:['Phulmaya','Here. Sel roti for the road, and I do not take no.']},
  {scene:'A scooter that coughs',cast:['Sabin'],lines:[
    ['Sabin','Oi! You with the bag. Can you ride a scooter?','wave'],
    ['You','I rode my uncle’s. In a field.'],
    ['Sabin','Kathmandu is a field with horns. My wrist is sprained and Hira didi wants this Chari back.'],
    ['Sabin','You drive, I sit behind and scream. Where do you want to go?','laugh'],
    ['You','Naradevi. My cousin wrote: ask at the workshop.'],
    ['Sabin','Hira didi’s workshop? That is where I work! La, go, go.','thumb']]},
  {go:shop,on:'chari',only:true,r:8,say:'Ride Sabin to the workshop in Naradevi',talk:[
    ['Sabin','Left side! We drive on the left. Mostly.'],
    ['Sabin','In Korean “fast” is ppalli. I learn Korean, for the exam. Ppalli, ppalli!'],
    ['Sabin','That hill with the eyes on top is Swayambhu. The eyes see everything, also red lights.'],
    ['Sabin','Bikash… I know that name. Better you ask Hira didi.'],
    ['Sabin','Slowly now. These lanes are older than the brakes.']]},
  {scene:'The sign says Purna',cast:['Hira','Sabin'],lines:[
    ['Hira','Sabin, who is this, and why does my scooter have no new scratches?'],
    ['Sabin','A miracle, didi. From Gorkha.','point'],
    ['You','Namaste. I am looking for Bikash. I am his cousin.','namaste'],
    ['Hira','Bikash. He slept three months in the back room here. Then one morning only the blanket was there.'],
    ['Hira','The sign says Purna, that was my father. He never sent a guest away hungry. Sit. Dal bhat first, then worries.','namaste']]}
 ]},
{id:'number',title:'Number switched off',ne:'मोबाइल अफ छ',place:W,at:shop,hour:11,pays:160,
 blurb:'Bikash left three weeks ago without a word. The old town has seen him. Ask it.',
 beats:[
  {scene:'What people know',cast:['Hira','Sabin'],lines:[
    ['Hira','In this town nobody disappears. They only move to where you have not asked yet.'],
    ['Sabin','He had a bad tooth. Everybody with a bad tooth goes to Bangemudha.','point'],
    ['You','There is a dentist there?'],
    ['Hira','There is a block of wood with a thousand nails in it. And next to it, forty dentists.','laugh']]},
  {go:[123,-304],on:null,r:6,clue:'East to Bangemudha, where coins are nailed to wood for toothache',say:'Ask at Bangemudha',talk:[
    ['You','Naradevi, then the lane east. Not the one with the goat.']]},
  {scene:'The street of teeth',cast:['Shopkeeper'],lines:[
    ['Shopkeeper','Open wide. No? You only want to ask? Everybody only wants to ask.'],
    ['Shopkeeper','Bikash, yes. Second molar, left. He could not pay, so he brought parcels for me for a week.'],
    ['Shopkeeper','He wore a yellow jacket with a leopard on it. He drank his tea by the stupa at Thahiti.','point']]},
  {go:thahiti,on:null,r:6,clue:'North to Thahiti, where the lane goes round a stupa',say:'Ask at the tea stall at Thahiti'},
  {scene:'Two milk teas behind',cast:['Tea'],lines:[
    ['Tea','Bikash! He owes me for two milk teas.'],
    ['You','I will pay them.'],
    ['Tea','Ah, family. Then I tell you more. Yellow jacket, that is Chituwa Dispatch. They count every minute.'],
    ['Tea','One evening he came without his phone. They had kept it, he said. Then he did not come any more.','shrug'],
    ['Tea','The tailor in Jyatha sews their jackets. He hears a lot. Needles have ears.']]},
  {go:[316,-557],on:null,r:6,say:'Find the tailor in Jyatha'},
  {scene:'Needles have ears',cast:['Tailor'],lines:[
    ['Tailor','Chituwa Dispatch, one hundred yellow jackets. Paid for sixty.'],
    ['Tailor','Your cousin gave his back. Washed, folded. Who does that when he runs away?'],
    ['Tailor','He asked me which bus goes to Kirtipur. That is all I know.']],
   pick:{key:'jacket',ask:'He holds up the folded jacket with Bikash’s name inside.',options:[
    ['take','Take the jacket along','Good. Somebody should bring it to him, not the post.'],
    ['leave','Leave it here for him','As you like. It hangs on the third nail.']]}},
  {go:shop,r:7,say:'Go back and tell Hira didi'},
  {scene:'Dal bhat, twice',cast:['Hira','Sabin'],lines:[
    ['You','He rode for Chituwa. They kept his phone. He asked about Kirtipur.'],
    ['Hira','Chituwa. Since they came, every boy with a scooter rides for them and nobody has time to fix the brakes.','angry'],
    ['Hira','You will need money to look for him, and a roof. I need somebody who can ride and does not lie.'],
    ['Sabin','She means you. That is the longest compliment she has ever made.','laugh']]}
 ]},
{id:'gate',title:'The gate closes at nine',ne:'ढोका नौ बजे बन्द',place:W,at:shop,hour:20.2,pays:0,grants:{room:true},
 blurb:'A room in Dallu, across the Bishnumati. The landlord has rules, and a clock.',
 beats:[
  {scene:'A pot for the landlord',cast:['Hira'],lines:[
    ['Hira','Laxman ba has a room free in Dallu. The gate closes at nine. Not at one past nine.'],
    ['Hira','Bring him this clay water pot. The old one cracked, and a man with cool water is a kind man.'],
    ['Hira','Take the cycle. And bistārai, it is clay.','namaste']]},
  {go:room,on:'cycle',r:7,limit:330,care:'Pot',broken:'The pot is now a puzzle.',late:'Nine o’clock. The gate is shut.',say:'Bring the pot to Dallu before nine',talk:[
    ['You','Over the bridge, then up. Do not think about potholes.'],
    ['You','Tring tring! Excuse me, dai. Clay coming through.']]},
  {scene:'House rules',cast:['Laxman'],lines:[
    ['Laxman',c=>c.Pot>=75?'Eight fifty-something, and the pot is whole. Suspicious.':'Eight fifty-something. The pot has a new crack, so it will feel at home here.'],
    ['Laxman','Rule one, the gate. Rule two, water comes on Tuesdays and Saturdays. Rule three, no drums.'],
    ['You',c=>c.sack==='help'?'Phulmaya aama from Kalanki sent me. I carried her rice.':'I have one bag and no drum.','namaste'],
    ['Laxman',c=>c.sack==='help'?'My sister sent you? She has not sent me anybody in ten years. Then half the deposit.':'Everybody says that. Then comes a cousin with a guitar.'],
    ['Laxman','I carried the post in this city for thirty-one years. I know every door. Pay now, or help me with something later.']],
   pick:{key:'rent',ask:'The room has a bed, a window, and a view of Swayambhu.',options:[
    ['work','“I will help you, ba.”','Good. I have a bag of letters that has been heavy for a long time.'],
    ['cash','“I will pay from my first wage.”','Clean business. The key turns twice to the left.']]}},
  {go:[-868,-528],on:null,r:4,slow:1,hold:1.5,say:'Look at Swayambhu from your new lane',line:['You','A room. A window. One bag looks small in it.']}
 ]},
{id:'parcels',title:'Purna Delivery',ne:'पूर्ण डेलिभरी',place:W,at:shop,hour:10,pays:240,grants:{give:'scooter',note:'The old Chari is yours to use'},
 blurb:'Hira didi’s idea: a delivery service that also fixes your brakes. Day one, three parcels.',
 beats:[
  {scene:'Company meeting',cast:['Hira','Sabin'],lines:[
    ['Hira','I thought about it all night. Everybody wants things brought. Why should only Chituwa bring them?'],
    ['Sabin','Purna Delivery! I made a logo.','clap'],
    ['Hira','That is a potato.'],
    ['Sabin','It is a wheel.','facepalm'],
    ['Hira','Three parcels. Brass lamps to Asan, a wedding blouse to Thamel, and one gear box, very ugly, to Jyatha.']]},
  {go:[324,-151],on:'cargo',r:7,say:'Brass lamps to Asan',talk:[['You','Asan. Six lanes meet here and all of them have an opinion.']],line:['Customer','You counted them? I counted them. Good.']},
  {go:[186,-960],on:'cargo',r:7,limit:300,late:'The bride went out in her old blouse.',say:'The blouse to Thamel, before the bride loses patience',line:['Customer','You saved a marriage. At least until dinner.']},
  {go:[316,-557],on:'cargo',r:7,say:'The gear box to Jyatha',talk:[['Dipak','Oi, potato company! You drive like my grandmother!'],['Dipak','No. She is faster.']]},
  {scene:'The leopard',cast:['Dipak','Tailor'],lines:[
    ['Dipak','Nine minutes from Naradevi. With Chituwa they take money off you for that.'],
    ['You','And your phone?'],
    ['Dipak','…Who told you that?','angry'],
    ['Tailor','Boys, not in front of the silk.'],
    ['Dipak','Tomorrow, Thahiti. Once through the old town to Asan. If you can find it.','point']]},
  {go:shop,on:'cargo',r:7,say:'Bring the scooter back to the workshop'},
  {scene:'Three signatures',cast:['Hira'],lines:[
    ['Hira','Three parcels, three signatures, no tears. My father’s sign has work again.','clap'],
    ['Hira','The old Chari in the back. She coughs, but she is honest. Use her as yours.']]}
 ]},
{id:'race',title:'Once through the old town',ne:'गल्ली दौड',place:'Thahiti',at:thahiti,hour:6.4,pays:260,
 blurb:'Early, before the shutters. Dipak waits at the stupa, and so does half of Chituwa.',
 beats:[
  {scene:'Before the shutters',cast:['Dipak','Sabin'],lines:[
    ['Dipak','You came. I had money on you not coming.'],
    ['Sabin','The way: Chhetrapati, Naradevi, Indra Chowk, Asan. And nobody knocks down a grandmother.'],
    ['Dipak','What do we ride for?'],
    ['You','If I win, you tell me about Bikash.'],
    ['Dipak','And if I win, you paint a leopard on your potato.','laugh']]},
  {race:'alleys',on:'chari',from:thahiti,heading:-1.6,rider:'Dipak',key:'won',speed:8.6,say:'Race Dipak to Asan',talk:[
    ['Dipak','Left at the bandstand, grandma!'],['Sabin','Go, go! He brakes like a cow!'],['Dipak','You are not bad. I hate that.']]},
  {scene:'Asan, out of breath',cast:['Dipak','Sabin'],lines:[
    ['Dipak',c=>c.won?'Fine. Fine! You won. Do not tell the tailor.':'Chituwa! But you were closer than anybody this year.'],
    ['Sabin',c=>c.won?'I will tell the tailor.':'You went round that cow. He went through its breakfast. For me you won.','laugh'],
    ['Dipak','About Bikash. He crashed a parcel in the rain. Forty thousand rupees, Rupa madam said. She keeps the phone until it is paid.'],
    ['Dipak','She keeps mine too, sometimes.','shrug']],
   pick:{key:'hand',ask:'Dipak looks at the ground, then at you.',options:[
    ['shake','Give him your hand','…You are a strange company. See you on the road.'],
    ['boast','“Next time bring stabilisers.”','Laugh while you can, potato.']]}}
 ]},
{id:'painter',title:'The colour of stone',ne:'ढुङ्गाको रङ',place:W,at:shop,hour:14.5,pays:280,grants:{give:'teal'},
 blurb:'A box of ground stone for a painter in Boudha. Blue costs more than the scooter.',
 beats:[
  {scene:'Handle like an egg',cast:['Hira'],lines:[
    ['Hira','Norbu ba paints thangkas. For the blue he grinds azurite. Real stone, and dear.'],
    ['Hira','Every shock lifts the dust out of the paper, and there goes the sky. Take Raju’s old taxi, it is soft.'],
    ['You','How much is in the box?'],
    ['Hira','Do not ask. You will only drive worse.','shrug']]},
  {go:[5229,-1595],on:'taxi',r:9,care:'Blue',broken:'There goes the sky.',say:'Bring the pigment to Boudha, gently',talk:[
    ['You','Easy over the bump. Think of the sky.'],['You','Chabahil. Horns, a cow, a bus. The sky is still in the box.'],['You','There, over the roofs. The white dome.']]},
  {scene:'One hair, one line',cast:['Norbu'],lines:[
    ['Norbu','You drive like somebody who is carrying something. Rare. Come.','namaste'],
    ['Norbu',c=>c.Blue>=75?'All the blue is still in its paper. Good hands.':'A little sky has got out. Never mind. It knows the way up.'],
    ['Norbu','Leave the taxi. Nobody should talk about painting sitting down. We go round once, the dome to our right.']]},
  {go:[5172,-1711],on:null,r:7,say:'Walk the kora with Norbu ba',walks:'Norbu',talk:[
    ['Norbu','I have worked on one painting for two years. It is for the hall in Kamaladi, at Tihar.'],
    ['Norbu','My daughter ground the colours. She writes no letters any more. Or the post lost them.']]},
  {go:[5232,-1769],on:null,r:7,say:'Go on round the north side',walks:'Norbu',talk:[['Norbu','People say I am slow. The stupa is also slow. It has got a lot done.']]},
  {go:[5278,-1716],on:null,r:8,say:'Round the east side',walks:'Norbu'},
  {go:[5230,-1663],on:null,r:7,say:'Back to the south side',walks:'Norbu'},
  {scene:'The unfinished face',cast:['Norbu'],lines:[
    ['Norbu','Here it is. All finished but the eyes. The eyes come last, on a good morning.'],
    ['Norbu','You are young. Your eyes are better than mine. What do you see?']],
   pick:{key:'eyes',ask:'Down in one corner, a cloud has been painted twice.',options:[
    ['honest','“This cloud is not like the others.”','Two years, forty visitors, and nobody told me. Sit. I will make tea.'],
    ['kind','“It is beautiful, ba.”','Hm. Kind words. Kind words are cheap paint.']]}},
  {scene:'Peacock blue',cast:['Norbu'],lines:[
    ['Norbu','This jacket was my daughter’s idea of a birthday present. Peacock blue. On me it looks like a mistake.','laugh'],
    ['Norbu','On you it looks like Boudha. Take it. And come again, also without a parcel.','namaste']]}
 ]},
{id:'exam',title:'Ppalli, ppalli',ne:'कोरियन जाँच',place:W,at:shop,hour:8.3,pays:260,
 blurb:'Sabin’s Korean exam is today in Baneshwor. He has slept two hours and lost one shoe.',
 beats:[
  {scene:'One shoe',cast:['Sabin','Hira'],lines:[
    ['Sabin','They close the door at nine! I cannot find my shoe! What is “shoe” in Korean? I have forgotten “shoe”!'],
    ['Hira','It is on your foot. The other foot.','facepalm'],
    ['Sabin','Drive. I will practise behind you.']]},
  {go:[2789,1898],on:'chari',only:true,r:9,limit:660,late:'The door is closed. Next exam in a year.',say:'Bring Sabin to the exam in Baneshwor',talk:[
    ['Sabin','Mul is water. Bap is rice. Il is work, and also one. One work.'],
    ['Sabin','My brother is in Busan. He makes boats. He has not seen the sea, only the boats.'],
    ['Sabin','Three years and I could buy land for my mother. Or a tractor. Or sleep.'],
    ['Sabin','And who fixes Hira didi’s brakes then? You? You do not even know what a caliper is.'],
    ['Sabin','Admission card… admission card… got it. I was sitting on it.']]},
  {scene:'The door at nine',cast:['Sabin'],lines:[
    ['Sabin','There are eight thousand people in this queue. All of them look cleverer.'],
    ['Sabin','Tell me honestly. If I pass. Should I go?']],
   pick:{key:'sabin',ask:'He is not joking for once.',options:[
    ['go','“Go. We will still be here.”','Then I will bring you back a boat.'],
    ['stay','“I would miss you. Stay.”','…Nobody has said that. They all only ask how much one earns.']]}},
  {go:[2775,1982],on:null,r:6,slow:1,hold:2,say:'Wait at the gate until he has gone in',line:['Sabin','Ppalli, ppalli! Wish me luck!']},
  {scene:'Three hours later',cast:['Sabin'],lines:[
    ['Sabin','Forty questions. One was a picture of a shoe.','laugh'],
    ['Sabin','I knew it! I KNEW it! Sinbal!','dance'],
    ['Sabin','Whatever comes, you have a brother in this city. Ring me and I bring your scooter wherever you are.','thumb']]}
 ]},
{id:'letters',title:'Dead letters',ne:'नपुगेका चिठी',place:'Dallu',at:room,hour:13,pays:320,
 blurb:'Laxman ba retired with one bag he never delivered. It has weighed on him since the earthquake.',
 beats:[
  {scene:'The last bag',cast:['Laxman'],lines:[
    ['Laxman',c=>c.rent==='work'?'You owe me a favour. Here it is. It is heavier than rent.':'You pay on time. So I dare to ask you something.'],
    ['Laxman','In Baisakh 2072 the earth shook. The post office was cracked, the houses were gone, and the people behind the names too.'],
    ['Laxman','Three letters for Patan I could never bring. I went back to the doors. There were no doors.'],
    ['Laxman','Try once more. Doors come back. The cycle knows the way.']]},
  {go:[1210,3085],on:'cycle',r:7,from:[1124,2704],heading:2.9,say:'Take the letters to Patan Dhoka',talk:[['You','Thirty-one years, and three letters keep him awake.']],line:['You','The first one: “The house where the weaver’s loom sings, behind the lion gate.”']},
  {go:[1550,3429],on:null,r:7,clue:'On foot: a lane with a lion gate and a golden temple behind it',say:'Find the weaver by the Golden Temple',line:['Neighbour','The weaver? She is at the new house, she has her loom again. A letter! From before!']},
  {go:[1786,4110],on:null,r:8,clue:'“Across the lane from nine thousand Buddhas made of clay”',say:'Find the house by Mahabauddha',talk:[['You','Brick by brick, and a Buddha on every brick.']],line:['Neighbour','That was my father’s name. Read it to me, please. My glasses are for far away.']},
  {scene:'The third letter',cast:['Phulmaya'],lines:[
    ['You','The third is for… Norbu Lama. Care of a paint shop in Patan that is a bakery now.'],
    ['Phulmaya','You again! I bring marigolds to the bakery. Norbu, the painter? He moved to Boudha after the shaking.'],
    ['You','The sender is Dolma. That is his daughter. He thinks she never wrote.']],
   pick:{key:'letter',ask:'The envelope is torn at one side. One could read it.',options:[
    ['sealed','Bring it as it is','Right. A letter is a door. One knocks.'],
    ['told','Read it first, to spare him bad news','Hm. And if it is bad, will you carry it for him?']]}},
  {go:[5229,-1595],on:'chari',from:[1732,4046],heading:0,r:9,say:'Bring the letter to Boudha',talk:[
    ['You',c=>c.letter==='told'?'“Father, I have a girl now. She has your ears. Write to me.” That was years ago.':'It weighs nothing. It weighs a lot.'],
    ['You','Doors come back, he said.']]},
  {scene:'Dolma’s hand',cast:['Norbu'],lines:[
    ['Norbu','This is her hand. The big D. She always made the D too big.'],
    ['Norbu',c=>c.letter==='told'?'You know what is in it. I see it on your face. …It is all right. Then I do not have to read it alone.':'You did not open it. Thank you. Stay while I do.'],
    ['Norbu','I have a granddaughter. She must be eleven by now! And she has my ears, poor child.','laugh'],
    ['Norbu','There is a telephone number. I have painted a thousand faces and I do not know what to say to one.']]},
  {scene:'An empty bag',where:room,cast:['Laxman'],lines:[
    ['Laxman','All three? …All three.'],
    ['Laxman','Rule one is cancelled for you. The gate stays open. Do not tell the others.','namaste']]}
 ]},
{id:'van',title:'Not in the mirror',ne:'ऐनामा नदेखिने गरी',place:'New Baneshwor',at:[1710,1374],hour:17,pays:340,
 blurb:'Every evening a white van brings the riders’ phones somewhere. Stay behind it. Not too close.',
 beats:[
  {scene:'The white van',cast:['Sabin','Tailor'],lines:[
    ['Tailor','They came for the last forty jackets. No money again. The driver said: ask at the store in Teku.'],
    ['Sabin','That is where the phones go. And the licences. Bikash’s too, I bet.'],
    ['Sabin','That is the van. If he sees you in the mirror he will drive round until midnight.','point']]},
  {follow:'van',on:'chari',lead:32,rider:'van',speed:7.6,near:15,say:'Stay behind the white van',talk:[
    ['You','One bus between us. Good.'],['You','Maitighar. He is not going to the office.'],['You','Thapathali… Tripureshwor. Down to the river.'],['You','Teku. Slowly now.']]},
  {scene:'The store in Teku',cast:['Dipak','Second'],lines:[
    ['Second','Two hundred and six phones. Forty licences. Lock it.'],
    ['Dipak',c=>c.hand==='shake'?'You? Get down! …I will say I saw a dog. Third shelf, blue cover: that one is Bikash’s.':'I see you, potato. I should shout. …I am too tired to shout. Look fast.'],
    ['You','All this for a few late parcels?'],
    ['Dipak','She writes every minute into a book. Everybody owes her. I owe her until 2085.','facepalm']],
   pick:{key:'plan',ask:'You have seen enough. What now?',options:[
    ['rupa','Talk to Rupa madam, alone and politely','Politely! She will charge you for the chair.'],
    ['riders','Tell all the riders what is on these shelves','Two hundred riders at one tea stall. That I want to see.']]}},
  {go:[-350,1330],on:null,r:6,if:c=>c.plan==='rupa',say:'Wait for Rupa madam at the store'},
  {scene:'The book of minutes',if:c=>c.plan==='rupa',cast:['Rupa'],lines:[
    ['Rupa','I began with one bicycle and a loan at thirty-six per cent. Nobody was polite to me.'],
    ['You','Then you know what a debt feels like.'],
    ['Rupa','…Bring me a parcel no rider of mine can bring, on time and whole. Then we will talk about the book.']]},
  {go:[577,1507],on:'chari',if:c=>c.plan==='riders',r:8,say:'Ride to the riders’ tea stall in Tripureshwor'},
  {scene:'Two hundred riders',if:c=>c.plan==='riders',cast:['Tea','Second'],lines:[
    ['Second','Third shelf? Mine has a cracked corner? That is MY phone!','angry'],
    ['Tea','One at a time! And whoever is shouting is paying.'],
    ['Second','If one of us stops, she laughs. If all of us stop, who brings the parcels? Tell us when.']]}
 ]},
{id:'cousin',title:'Steam behind the kitchen',ne:'भान्साको बाफ',place:'Kirtipur',at:[-3179,2955],hour:15.5,pays:260,grants:{friend:'Bikash'},
 blurb:'The tailor said Kirtipur. A boy who washes pots there folds his apron like a yellow jacket.',
 beats:[
  {scene:'Ask for the one who folds',cast:['Tea'],lines:[
    ['Tea','Bikash? We have a Bikash. He washes pots and says sorry to them.'],
    ['Tea','He sees a scooter, he goes out by the back. Look, now he has seen you.','point']]},
  {chase:'cousin',on:null,lead:44,runner:'Bikash',speed:6,say:'Run after Bikash',talk:[
    ['You','Bikash dai! It is me!'],['Bikash','I do not have it! Tell her I do not have it!'],['You','I am not from Chituwa! I am from HOME!']]},
  {scene:'On the steps',cast:['Bikash'],lines:[
    ['Bikash','…You? You were this small. And you run like a goat.'],
    ['Bikash','I told everybody at home I have an office. A chair that turns. Then I told you to come.','facepalm'],
    ['Bikash','Forty thousand rupees, and pots pay nine thousand a month. I could not pick up the phone. I also did not have the phone.'],
    ['You',c=>c.jacket==='take'?'I have brought your jacket. The tailor says nobody folds like you.':'Your jacket hangs on the third nail in Jyatha.']],
   pick:{key:'bikash',ask:'He is waiting for what you will say.',options:[
    ['warm','“Come home to Naradevi. We eat at seven.”','…Is there still that achar?'],
    ['hard','“I stood in Kalanki with one bag. Alone.”','I know. I count that too, every night.']]}},
  {if:c=>c.bikash==='hard',go:[-3212,2958],on:null,r:7,slow:1,hold:2,say:'Sit down with him at the temple of Bagh Bhairab',line:['Bikash','I was ashamed. That is all of it. Will you say something? Even something bad?']},
  {scene:'One sentence',if:c=>c.bikash==='hard',cast:['Bikash'],lines:[
    ['You','You should have rung. Not for money. Just rung.'],['Bikash','I know. Next time I ring first and am ashamed after.'],['You','La. Come. We eat at seven.','thumb']]},
  {go:shop,on:'chari',only:true,from:[-2994,3303],heading:1,r:8,say:'Bring Bikash back to Naradevi',talk:[
    ['Bikash','Do we have to go past Kalanki? I still feel bad about Kalanki.'],['Bikash','Mother asks if you eat properly. She asks ME. I said yes, very well, office canteen.'],['Bikash','Does Hira didi hate me?']]},
  {scene:'The blanket',cast:['Hira','Bikash'],lines:[
    ['Hira','You left the blanket. You did not leave a note.'],
    ['Bikash','Didi, I…'],
    ['Hira','It is washed. It is on the bed. The brakes of the pickup are waiting since the month of Bhadau.','point'],
    ['Bikash','She does not hate me.','laugh']]}
 ]},
{id:'shutters',title:'The shutter at night',ne:'रातको सटर',place:W,at:shop,hour:22.3,pays:300,grants:{give:'shell'},
 blurb:'Purna Delivery has thirty customers now. Somebody does not like that.',
 beats:[
  {scene:'A noise in the lane',cast:['Hira'],lines:[
    ['Hira','Sh. Hear that? That is my shutter, and I am standing here.'],
    ['Hira','They want the scooters. Without scooters no delivery. Not alone, wait for…','facepalm'],
    ['You','I will only talk to them.'],
    ['Hira','You have your talking face on. Take care.']]},
  {go:[-175,-183],on:null,r:5,say:'See who is at the shutter'},
  {scene:'Two men and an iron bar',cast:['Stranger','Second'],lines:[
    ['Stranger','Go home. We only want to see how a scooter sounds without a chain.'],
    ['You','This is home.'],
    ['Second',c=>c.plan==='riders'?'Nobody rides for Rupa madam this week. Somebody has to pay for that.':'Nothing personal. She did not send us. The driver did. He is afraid for his bonus.'],
    ['Dipak',c=>c.hand==='shake'?'Oi! Two against one? In MY old town?':'']],extra:c=>c.hand==='shake'?['Dipak']:[]},
  {fight:c=>c.hand==='shake'?1:2,at:[-175,-183],on:null,say:c=>c.hand==='shake'?'Dipak holds one. Chase off the other':'Chase off both men'},
  {scene:'The iron bar',cast:['Hira'],extra:c=>c.hand==='shake'?['Dipak']:['Sabin'],lines:[
    ['Hira','They have left their bar. Good steel. That will be a stand.'],
    [c=>c.hand==='shake'?'Dipak':'Sabin',c=>c.hand==='shake'?'She did not send them. But she did not ask either. I am finished with Chituwa.':'I came as fast as I could. In both shoes!'],
    ['Hira',c=>c.hand==='shake'?'Can you change a clutch cable? …Everybody can learn it. Six in the morning.':'Tomorrow you both get a helmet. Heads are more expensive than scooters.'],
    ['Hira','And you. Hold still. That is going to be blue. Norbu ba would pay for that colour.','laugh']]}
 ]},
{id:'marigold',title:'Marigolds by air',ne:'आकाशबाट सयपत्री',place:'Tribhuvan airport',at:[4590,840],hour:7.5,pays:520,grants:{give:'saffron'},
 blurb:'Two days to Tihar. The flowers are south of Bhaktapur, the road is full, and a captain owes Hira a favour.',
 beats:[
  {scene:'The captain’s motorbike',cast:['Sunita','Phulmaya'],lines:[
    ['Sunita','Hira has repaired my bike four times and never sent a bill. She sent you. That is worse.'],
    ['Phulmaya','Six thousand garlands in the fields, and the lorry stands in Thimi since yesterday. Flowers do not wait!'],
    ['Sunita','I have an hour before my first patient. You fly, I talk. Gently. She is not a scooter.','thumb']]},
  {go:[5400,900,140],on:'heli',only:true,from:[4910,790],r:150,alt:70,say:'Climb out to the east · 140 m',line:['Sunita','Good. Now do not look at the ground, look at where you want to be.']},
  {go:[11773,3747,150],on:'heli',only:true,r:75,alt:34,slow:5,hold:3,say:'Hover over the fields by Bhaktapur · 150 m',talk:[
    ['Sunita','Below you: every lorry between here and Thimi. They are all waving. Not friendly.'],['Sunita','There. The five roofs, that is Nyatapola. The yellow behind it is not the sun.']],line:['Sunita','Net is on. We smell like a wedding.']},
  {go:[4910,790,0],on:'heli',only:true,r:26,slow:1.5,land:true,say:'Land the flowers at the airport',talk:[
    ['Sunita','Easy. Six thousand garlands do not like corners.'],['Sunita','You could learn this, you know. Properly, with papers.']]},
  {scene:'Everybody smells of flowers',cast:['Sunita','Phulmaya'],lines:[
    ['Phulmaya','Not one petal lost! Well. Bhaktapur has a few.','clap'],
    ['Sunita','Tell Hira we are even. Until I next fall off that bike.','laugh'],
    ['Phulmaya','This jacket is for you. Marigold yellow. At Tihar nobody should look like a rainy day.']]}
 ]},
{id:'thangka',title:'Two years in a tube',ne:'दुई वर्षको चित्र',place:'Boudha',at:[5207,-1622],hour:9,pays:900,grants:{give:'gorkha',note:'The Gorkha 350 is yours'},
 blurb:'The painting has to be in Kamaladi by noon. Rupa madam has bet that Chituwa brings the frame there first.',
 beats:[
  {scene:'The eyes are open',cast:['Norbu','Rupa'],lines:[
    ['Norbu','This morning I painted the eyes. Dolma was on the telephone and I did not even shake.'],
    ['Norbu',c=>c.eyes==='honest'?'And the cloud. I did the cloud again. You were right.':'And I found a cloud that is there twice. You saw it too, no? Next time say it.'],
    ['Rupa',c=>c.plan==='rupa'?'My parcel, you remember. The frame goes with my best man, the painting with you. Whoever is late loses.':'You have taken my riders off the road. One is left. The frame goes with him, the painting with you.'],
    ['Rupa','If you are first and it is whole, the book of minutes is yours. Burn it, eat it, I do not care.'],
    ['Norbu','It is only a picture. Two years of my life, but only a picture. Bistārai.','namaste']]},
  {race:'race',on:'gorkha',only:true,from:[5207,-1622],heading:4.7,rider:'Chituwa',key:'first',speed:11.6,care:'Painting',broken:'The tube is bent. Norbu ba must not see this.',say:'Bring the painting to Kamaladi',talk:[
    ['You','Two years on my back. No pressure.'],['Sabin','I am at Chabahil! Go left of the bus, the right side is dug up!'],['Bikash','Bikash here. New phone! Keep left at the crossing, I used to crash there.'],['You','Do not look at him. Look at where you want to be.'],['Hira','Hira. Brakes good? Of course they are good. I made them.']]},
  {scene:'Kamaladi, before noon',cast:['Rupa','Norbu'],lines:[
    ['Rupa',c=>c.first?'You were first.':'My man was first. By a street.'],
    ['Rupa',c=>c.Painting>=70?'And it is whole. I have looked for a scratch for five minutes. I am good at that.':'And there is a dent in the tube. In the tube, not in the picture. I looked.'],
    ['Norbu',c=>c.first?'Madam, now you owe somebody. How does it feel?':'Madam, your man rode through three red lights with an empty frame. Mine came with the picture.'],
    ['Rupa','…Light. It feels light. Here is the book. Two hundred and six phones go back tonight.']],
   pick:{key:'share',ask:'Rupa madam holds out the book, and a question: “And what will become of Chituwa?”',options:[
    ['together','“One company. It belongs to those who ride.”','Hm. Then I would be… one of two hundred. I can count at least.'],
    ['hira','“Purna stays small, and yours gets honest.”','Two companies, then. And a clean book. Try and catch me.']]}},
  {scene:'What the engine says',cast:['Hira'],lines:[
    ['Hira','My father built this Gorkha up from three broken ones. He said, it is for whoever brings something home whole.'],
    ['Hira','Take the key. Do not say anything. I have oil in my eye.','facepalm']]}
 ]},
{id:'lights',title:'Everybody’s lamps',ne:'सबैको दीपावली',place:W,at:shop,hour:18.1,tihar:true,pays:1500,grants:{give:'sun'},
 blurb:'Laxmi Puja. Marigolds over every door, and everybody you have met is on the way.',
 beats:[
  {scene:'The guest list',cast:['Hira','Sabin','Bikash'],lines:[
    ['Hira','Oil lamps, sel roti, garlands. And the whole family sits in the wrong parts of the city.'],
    ['Sabin',c=>c.sabin==='go'?'I passed! The letter came! In spring I fly to Busan. So tonight I eat for three years.':'I passed! And I told them: ask me again next year. Somebody has to keep an eye on the brakes.','dance'],
    ['Bikash','Mother rings at eight. I shall tell her about the pots. Really, this time.'],
    ['Hira','You have the taxi. Laxman ba says he does not go out. So fetch him first.','point']]},
  {go:room,on:'taxi',r:8,say:'Fetch Laxman ba in Dallu',line:['Laxman','I do not go out. …I only happen to have my good topi on.']},
  {go:[755,-190],on:'taxi',only:true,r:9,say:'Fetch Norbu ba at Rani Pokhari, he has come by bus',talk:[
    ['Laxman','Every one of these doors I know. Yellow door, bad dog. Green door, good tea.'],
    ['Laxman','All the lamps. I always came with bills at Tihar, never with a lamp.'],
    ['Laxman',c=>c.sack==='help'?'My sister comes too, tonight. Because you carried her rice, she says. Ten years, for a sack of rice!':'My sister lives in Kalanki. One should ring her. One should, no?']],
   line:['Norbu','Look, the pond. All the lamps are in it a second time. Is there room? I have brought a video call. Her name is Pema.']},
  {go:shop,on:'taxi',only:true,r:9,say:'Bring them both to Naradevi',talk:[
    ['Norbu','Laxman ji. The man with the letters. For years I wanted to scold you.'],['Laxman','I know. I wanted to scold me too.'],['Norbu','Later. First we eat.'],['Laxman','Not so slowly, child. I do not have to be back by nine.']]},
  {scene:'Deusi re!',cast:['Hira','Bikash','Norbu'],extra:c=>c.hand==='shake'?['Laxman','Dipak']:['Laxman','Sabin'],lines:[
    ['Bikash','She laughed. I said “pots” and mother laughed. She says I should have married a sink.','laugh'],
    [c=>c.hand==='shake'?'Dipak':'Sabin','Deusi re! We came by ourselves! Deusi re! Red mud, slippery path! Deusi re!','dance'],
    ['Laxman','That is rule three. No drums. …Louder! One cannot hear you in Dallu!','clap'],
    ['Norbu','I once thought a picture is finished when the eyes are open. No. It is finished when somebody looks back.'],
    ['Hira',c=>c.share==='together'?'Two hundred riders have signed. Purna and Chituwa. My father would have laughed himself to pieces.':'Thirty-one customers, and Rupa madam sent sweets. She paid for them too. My father would not believe it.']]},
  {go:[533,-215],r:8,say:'Morning. Walk to Rani Pokhari for Bhai Tika',on:null,sunrise:true,talk:[
    ['Hira','I have no brother. And on this one day the temple in the pond opens for people like me.'],
    ['Hira','I came every year alone. Today I had to cook for eleven.']]},
  {scene:'Seven colours',cast:['Hira','Bikash'],extra:c=>c.sack==='help'?['Phulmaya','Laxman']:['Laxman'],lines:[
    ['Hira','Oil round you both, a walnut for whatever wants in. Now hold still. Seven colours, one above the other.'],
    ['Bikash','It tickles.','laugh'],
    ['Hira','That is the point where one does not say anything, Bikash.'],
    ['You','I came with one bag and a number that was switched off.'],
    ['Bikash','It is on now. Ring it. Go on.'],
    ['Hira','Both of you, eat. Then the pickup. Its brakes are STILL waiting.','laugh']]}
 ]}
]
