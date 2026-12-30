// What the stations say between two songs: written lines, shown and never spoken.
// A line may depend on the hour, the weather and the junctions; {j} {k} are junctions, {t} the time.
import {dice} from './synth.js'
const LINES={
  1:[
    'Namaste from Juhari. Two teams, one question, nobody admits defeat.',
    'In real dohori the loser has to marry the winner. Our legal team asks you to hum along instead.',
    'A listener from Okhaldhunga wants something for his mother. Aama, he says he has eaten.',
    'Bimala here. The sarangi player has arrived. The sarangi is still on the bus.',
    'The bansuri asked a question. The sarangi will answer after tea.',
    'If you know the reply to this verse, sing it out of the window. Somebody will answer.'],
  2:[
    'Light the lamp first, then answer the phone.',
    'This is Sanjhbatti. We play slowly, because you drove here quickly.',
    'Hari uncle has tuned the harmonium. It took him eleven years.',
    'Whoever has borrowed the small bells from the studio: the gods know, and so do we.',
    'A seat by the river costs nothing. Take off your shoes, not your neighbour’s.',
    'For everybody who is still in the shop, the kitchen or the traffic: this one is yours.'],
  3:[
    'Jwajalapa! Dhime Khalah, for all who carry their drum on the outside.',
    'Rajan says: the dhime is learned on the lap of an uncle and paid for by the neighbours.',
    'Practice is at six in the courtyard. If you live nearby, practice is at six for you too.',
    'The cymbal players ask us to say that they can count. They simply disagree.',
    'Today’s feast has twelve dishes. Rajan has counted to nine and lost his voice.',
    'When the chariot is stuck, everybody is an engineer.'],
  4:[
    'Jhyal FM, the window is open. Prakriti at the controls, the landlord at the door.',
    'Our guitarist has written a song about load-shedding. It stops in the middle.',
    'Band practice is over when the pressure cooker says so.',
    'Prakriti reads your messages: “First time here, great songs.” Thank you, Mum.',
    'Exams next week? This song has four minutes of no chemistry.',
    'We asked for a drummer who can keep time. He came at three instead of two.'],
  5:[
    'Tal Kinar. The boats are tied up. So are we.',
    'Nothing is happening on the lake. We will keep you informed.',
    'This recording has some dust on it. The dust is from Pokhara and may stay.',
    'If the mountain is out, look at it. The song will wait.',
    'A dog has fallen asleep in front of the studio door. The next song will be longer.',
    'Tea, a window, rain. That was the programme for tonight.'],
  6:[
    'Raat Baki! DJ Bijuli is on, and so is the power.',
    'To the gentleman dancing on the water tank: we can see you. Nice shoes.',
    'The neighbours complained that it was too quiet. We take complaints seriously.',
    'The madal was here before the drum machine and it will be here after it.',
    'The hall is on the third floor. The stairs count as warming up.',
    'Drink some water. Not from the tap.']
}
const ADVERTS=[
  'Advert: Thulo Kancha Tyres. Round since 2041.',
  'Advert: Didi’s Momo, behind the other Didi’s Momo. Ten pieces, Rs 150. The achar is free, and it knows it.',
  'Advert: Dherai Baliyo Cement. The name means very strong. The cement is also all right.',
  'Advert: Hawa Mobile Repair. We blow on it first. Rs 50.',
  'Advert: Aaja Hoina Bholi Consultancy. Study abroad, or at least fill in the form. Rs 500.',
  'Advert: Bhok Lagyo Khaja Ghar. Dal bhat Rs 220, second helping by law.',
  'Advert: Ek Chin Tailors. Ready in one moment. The moment is on Thursday.',
  'Advert: Kukur Security. He sleeps in front of your gate. Nobody steps over him.',
  'Advert: Pani Aayo Tankers. 7,000 litres of hope for Rs 2,200.',
  'Advert: Himal View Rooms. The view is at the neighbour’s. Rs 900 with breakfast.',
  'Advert: Naya Purano Sweaters. New ones, and the good old ones. From Rs 650.',
  'Advert: Seto Dant Dental. You will laugh again, on both sides.']
const JOKES=[
  'What is faster than a microbus? The conductor’s arithmetic.',
  '“Five minutes” is not a time. It is a feeling.',
  'A man asked the way to Kalanki. He was in Kalanki. That is how bad it was.',
  'Doctor: do you do any sport? Patient: I cross the road.',
  'My cousin bought an umbrella, and the monsoon went home out of respect.',
  'A cow in the road has the right of way, and the left.',
  'Lost: one glove, right hand, on a motorcycle. Found: one glove, right hand. Two people are not happy.']
const time=h=>{const m=Math.floor(h*60)%1440,q=Math.floor(m/60);return (q%12||12)+':'+String(m%60).padStart(2,'0')+(q<12?' am':' pm')}

// c: {hour, rain, fog, cloud, festival, junctions:[names]}
export function weather(c){
  if(c.rain>.6)return c.hour>=20||c.hour<5?'Weather: heavy rain all night. The gutters are doing their best.':'Weather: heavy rain over the valley. Take the big umbrella, and somebody tall.'
  if(c.rain>.12)return 'Weather: light rain. Enough to wet the washing, not enough to wash the car.'
  if(c.fog>.35)return 'Weather: fog in the valley. If you can see the car in front, you are too close.'
  if(c.cloud>.6)return 'Weather: cloudy. The mountains are there. You have our word.'
  if(c.hour<5||c.hour>=21)return 'Weather: a clear, quiet night. The dogs have the news in detail.'
  return c.hour<10?'Weather: clear. The mountains are out, so go up on the roof before the dust does.':'Weather: dry and sunny. Dusty where they are digging, and they are digging.'
}
export function traffic(c,random=Math.random){
  const list=c.junctions
  if(!list?.length)return ''
  const j=list[Math.floor(random()*list.length)],others=list.filter(x=>x!==j),k=others[Math.floor(random()*others.length)]??j
  const pick=a=>a[Math.floor(random()*a.length)],h=c.hour
  const text=h>=8.5&&h<10.5?pick(['office traffic at {j}. {k} is no better, only different.','{j} is full of people who left in good time.','school buses at {j}. Please give way to those with homework.']):
    h>=16.5&&h<18.5?pick(['everybody is going home through {j}. All at once.','{j} is moving by the metre. {k} sends its greetings and does not move at all.','a truck and a bus are discussing something at {j}.']):
    h>=22||h<5?pick(['{j} is empty. That is not a reason to test it.','one taxi at {j}. He wants double, it is night.']):
    c.rain>.4?pick(['water on the road at {j}. Nobody knows how deep the hole is.','{j} is wet and slow, and the potholes have become lakes.']):
    pick(['{j} is moving. We are as surprised as you are.','a cow is lying down near {j}. She has time.','smooth at {j}, normal at {k}. Normal means no.'])
  return 'Traffic at '+time(h)+': '+text.replace('{j}',j).replace('{k}',k)
}
export function host(station,seed=1){
  const random=dice(seed*131+station),decks={}
  const deal=(name,list)=>{
    const d=decks[name]??=[]
    if(!d.length){d.push(...list);for(let i=d.length;i>1;){const j=random()*i--|0;[d[i],d[j]]=[d[j],d[i]]}}
    return d.pop()
  }
  let turn=Math.floor(random()*5)
  return c=>{
    const what=['own','traffic','advert','weather','joke'][turn++%5]
    return (what==='own'?c.festival&&random()<.5?'Happy Tihar from all of us. Mind the oil lamps on the steps.':deal('own',LINES[station]):
      what==='traffic'?traffic(c,random):what==='weather'?weather(c):deal(what,what==='advert'?ADVERTS:JOKES))||deal('own',LINES[station])
  }
}
