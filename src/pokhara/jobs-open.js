// What Pokhara's jobs need before the big map is there: taxi duty, the momo rush, the album
// and the prayer flags. missions.js asks for them in place of Kathmandu's catalogue.
import {doors,gaps,rank,fares} from '../../data/pokhara/job-ways.js'
import {docks,launch,zipTop} from './activities.js'
export {rank}
// Saved albums count by this order: new places go to the end.
const album=['Barahi Ghat','Tal Barahi','Bindhyabasini','Bindhyabasini Fountain','Old Bazaar · Bhimsen Tole','Bhimsen Mandir','Mahendra Pul',
  'K.I. Singh Pul','Gurkha Memorial Museum','International Mountain Museum','Mountaineers’ Memorial','Devi’s Falls','Gupteshwor Mahadev',
  'World Peace Pagoda','Pumdikot Shiva','Phewa Landing','Sarangkot Takeoff','Sarangkot View Tower','Sarangkot Zipline','Hemja Zipline',
  'Bat Cave','Mahendra Cave','Tourist Bus Park','Pokhara Airport','Pokhara International Airport']
const strings=['Tal Barahi','Bindhyabasini','Bhimsen Mandir','Gupteshwor Mahadev','World Peace Pagoda','Pumdikot Shiva','Sarangkot Takeoff',
  'Sarangkot View Tower','Mountaineers’ Memorial','Phewa Landing','Mahendra Cave','Barahi Ghat']
const lines=['Namaste! Is the mountain out today?','Slowly past the lake, please. I’m only here till Sunday.','My boots are wet, sorry about the seat.',
  'I walked ten days. Today I take a taxi.','Bistārai, please. I’m holding a cake.']
const at=p=>p.stops[0].slice(0,2)
export function opening({places,job,stop,momo,facts}){
  const find=name=>places.find(p=>p.name===name)
  const pages=[...album.map(find).filter(Boolean),...places.filter(p=>!album.includes(p.name))]
  const tokens=strings.map((name,slot)=>{const p=find(name);return p&&stop(at(p),p.name,3.2,{token:true,slot})}).filter(Boolean)
  return [
    job('wonders','wonders','Lake and mountain album','Barahi Ghat','Visit all '+pages.length+' places. Collect stamps as you explore or follow this trail.',null,
      at(find('Barahi Ghat')??pages[0]),pages.map(p=>stop(at(p),p.name,9,{page:p.name,name:p.name,fact:p.stops[0][2]}))),
    job('flags','flags','Wind horses','Bindhyabasini','Find '+tokens.length+' strings of prayer flags on foot, by the lake and on the hills.',null,
      at(find('Bindhyabasini Fountain')??pages[0]),tokens,{tokens,slots:strings.length})
  ]
}
// Some lanes by the lake are mapped with a bare number for a name.
const named=street=>/[^\d\s]/.test(street??'')?' · '+street:''
export function momo(job,stop,timing,random,seed=0){
  const rand=random(seed^0x51ed270b),count=3+rand(3),down=rand(2)===0
  const first=down?rand(doors.length-count):doors.length-1-rand(doors.length-count)
  let distance=0
  const steps=[]
  for(let k=1;k<=count;k++){
    const i=first+(down?k:-k),[x,z,heading,street]=doors[i][down?0:1]
    distance+=gaps[down?i-1:i]
    steps.push(stop([x,z],'Slow to deliver'+named(street),5,{heading,street,slow:3.8}))
  }
  const [x,z,heading]=doors[first][down?0:1]
  return job('special','momo','Lakeside rush #'+(seed+1),'Lakeside',count+' hot plates along the lake.','cargo',[x,z],steps,
    {heading,...timing('cargo',distance,.72,4+count*4),generated:true})
}
// Three or four minutes at the wheel. One fare in eight goes wherever it likes, up to the far end of
// the valley, and pays for it.
export function taxi(job,stop,random,seed,i){
  const rand=random(seed),others=rank.map((_,j)=>j).filter(j=>j!==i).sort((a,b)=>fares[i][a]-fares[i][b])
  const town=others.filter(j=>fares[i][j]>800),near=town.filter((j,n)=>n<4||fares[i][j]<3300),from=rand(8)?near:others
  const j=from[rand(from.length)],distance=fares[i][j]
  const step=(n,verb)=>{const [x,z,heading,street,name]=rank[n];return stop([x,z],verb+' '+name+named(street),7,{heading,street,lane:n,slow:1.2})}
  const a=step(i,'Stop at'),b=step(j,'Drop off at')
  return job('taxi','taxi','Taxi duty',rank[i][4],'Stop for a passenger. A smooth, quick ride earns a tip.','taxi',a.at,[a,b],
    {heading:a.heading,distance,generated:true,line:lines[rand(lines.length)]+' '+rank[j][4][0].toUpperCase()+rank[j][4].slice(1)+', please.',
      fare:50+Math.round(distance*.064),tipTime:12+distance/11})
}
// Extra rules of a step here. `by` is what the step is done with: 'foot', a trip ('doonga'), or
// 'any'. `trip` is a ride one must have taken on this step and stepped out of again.
const trips={doonga:['Row a doonga from the jetty','Row on'],tandem:['Take off from the launch','Fly on'],zip:['Ride the cable','Hold on']}
const boarding={doonga:p=>docks.map(d=>d.ashore).sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1]))[0],tandem:()=>launch,zip:()=>zipTop}
export function rule(goal,p,s){
  s.photo=!!goal.photo;s.afoot=!goal.by&&!!p.vehicle&&!trips[p.vehicle]&&!(goal.ride&&Math.hypot(p.pos[0]-goal.at[0],p.pos[1]-goal.at[1])>25)
  if(s.tripStep!==s.step){s.tripStep=s.step;s.rode=null;s.lend=goal.lend??null}
  if(trips[p.vehicle])s.rode=p.vehicle
  // Not aboard yet: the way leads to where one gets on.
  const needs=goal.trip??(trips[goal.by]?goal.by:null)
  const waited=s.board
  s.board=!!needs&&p.vehicle!==needs&&!(goal.trip&&s.rode===needs)
  s.target=s.board?boarding[needs](p.pos):goal.at
  // Getting in is not yet being there.
  if(waited&&!s.board)return goal.instruction
  if(goal.trip){
    if(p.vehicle===goal.trip)return goal.trip==='doonga'?'Row to the jetty · step ashore':goal.instruction
    if(s.rode!==goal.trip)return trips[goal.trip][0]+' · '+goal.instruction
    if(p.vehicle)return 'Get off · on foot from here'
  }
  if(trips[goal.by]&&p.vehicle!==goal.by)return trips[goal.by][0]
  // Whoever rides there is told to get off when it is time.
  if(!goal.by&&p.vehicle&&!goal.trip)return Math.hypot(p.pos[0]-goal.at[0],p.pos[1]-goal.at[1])>45?goal.instruction:goal.photo?'Get off to take the picture':'Get off · on foot from here'
}
