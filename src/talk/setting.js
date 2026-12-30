// Where, when and in what weather a talk takes place, as the tags the lines ask for (lines.js).
const spots=[
  ['boudha',/Boudha/],['swayambhu',/Swayambhu/],['pashupati',/Pashupati|Guhyeshwari/],['kdurbar',/Hanuman Dhoka|Basantapur|Kumari Ghar|Taleju|Pratap Malla|Jagannath|Kasthamandap|Maju Dega|Kal Bhairav/],
  ['patan',/Patan Durbar|Golden Temple|Kumbheshwar|Mahabauddha|Patan Dhoka|Uku Bahal/],['bhaktapur',/Bhaktapur|Nyatapola|Bhairavnath|Dattatreya|Pottery|Siddha Pokhari|Pujari/],
  ['asan',/^Asan|Annapurna$|Indra Chowk|Seto Machhindranath/],['thamel',/Thamel|Mandala Street|Garden of Dreams|Bhagwan Bahal|Kathesimbhu/],
  ['centre',/Dharahara|Rani Pokhari|Ghantaghar|New Road|Sundhara|Bhadrakali|Civil Mall|Kathmandu Mall|Bir Hospital/],['airport',/International Airport/],['kirtipur',/Bagh Bhairab|Uma Maheshwor|Chilancho|Kirtipur/],
  ['balaju',/Balaju/],['kopan',/Kopan/],['chobhar',/Chobhar|Adinath|Jal Binayak/],['jawalakhel',/Jawalakhel|Central Zoo/],['thimi',/Thimi/],
  ['lakeside',/Lakeside|Phewa|Fewa|Barahi|Baidam/i]
]
const holy=/Temple|Stupa|Taleju|Durga|^Annapurna$|Maju Dega|Shiva Parvati|Mahadev|Nath|nath|Bhairav|Bahal|Monastery|Lokeshwar|Bhagwati|Bhairab|Maheshwor|Kumbheshwar|Mandir/
const near=(p,at)=>Math.hypot(p[0]-at[0],p[1]-at[1])
// `list` are the places of the city: {name, ne, at, radius}. The closest one that is really here, and its
// tags. `corner`: a main road crosses another way close by.
export function where(pos,list,lane,corner){
  const tags=new Set()
  let here=null,best=Infinity
  for(const p of list){
    const reach=Math.min(p.radius??40,220)+26,d=near(pos,p.at)
    if(d>reach)continue
    for(const [tag,test] of spots)if(test.test(p.name))tags.add(tag)
    if(d<Math.min(reach,75)&&holy.test(p.name))tags.add('temple')
    if(/Square|Chowk/.test(p.name))tags.add('square')
    if(d/reach<best){best=d/reach;here=p}
  }
  if(tags.has('asan')||tags.has('thamel'))tags.add('market')
  if(lane){
    if(lane.k===3||/Ring Road/.test(lane.name))tags.add('ringroad')
    if(corner)tags.add('junction')
    else if(lane.k<2&&lane.w<4)tags.add('lane')
  }
  return {here,tags}
}
// Festivals move with the moon: these are the weeks they usually fall in.
const feasts=[['maghe',[1,8],[1,20]],['losar',[2,5],[3,5]],['holi',[3,6],[3,26]],['newyear',[4,8],[4,20]],['teej',[8,24],[9,14]],['indra',[9,10],[9,26]],['dashain',[9,28],[10,24]]]
export function when({hour=12,rain=0,cloud=0,fog=0,tihar=false},date=new Date()){
  const tags=new Set(),month=date.getMonth()+1,day=month*100+date.getDate()
  tags.add(hour<4.5||hour>=20?'night':hour<7?'dawn':hour<11?'morning':hour<14?'noon':hour<17?'afternoon':'evening')
  if(rain>.3)tags.add('rain')
  else if(fog>.4)tags.add('fog')
  else if(cloud>.6)tags.add('cloud')
  tags.add(month>=12||month<=2?'winter':month<=5?'spring':month<=8?'monsoon':'autumn')
  if(tihar)tags.add('tihar')
  for(const [name,[a,b],[c,d]] of feasts)if(day>=a*100+b&&day<=c*100+d)tags.add(name)
  return tags
}
// What the player did lately, oldest forgotten first. Seconds each is remembered by the street.
const lasting={bumped:25,reckless:50,crashed:40,jobdone:90,blood:60,rider:35,flew:45}
export function deeds(){
  const at={}
  return {did(what,now){at[what]=now},
    tags(now,hurt){
      const out=new Set()
      for(const k in lasting)if(now-(at[k]??-1e9)<lasting[k])out.add(k)
      if(hurt)out.add('hurt')
      return out
    },
    clear(){for(const k in at)delete at[k]}}
}
