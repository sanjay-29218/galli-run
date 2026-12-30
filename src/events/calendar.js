// The festivals one can choose or meet by date. Pure data and sums, before Play; everything that
// draws them comes with the pack `events` (src/events/index.js).
// `days` are [first, last] days as year*10000+month*100+day. They follow the lunar calendar, so
// each year is written out; Bisket Jatra goes by the solar one and is the same every year.
export const festivals=[
  {id:'indra',ne:'इन्द्र जात्रा · येँयाः',name:'Indra Jatra',where:'Hanuman Dhoka, Kathmandu',at:[-254,209],hour:16.5,
    say:'Kumari’s chariot leaves Basantapur, and Majipa Lakhe is dancing in the square.',
    days:[[20250904,20250911],[20260923,20260930],[20270912,20270919],[20280831,20280907]]},
  {id:'rato',ne:'रातो मच्छिन्द्रनाथ जात्रा',name:'Rato Machhindranath',where:'Pulchowk to Gabahal, Patan',at:[1250,3543],hour:16,
    say:'The tall chariot of Bunga Dyah is on its way through Patan. Mind the ropes.',
    days:[[20250429,20250531],[20260418,20260516],[20270507,20270606],[20280425,20280526]]},
  {id:'bisket',ne:'बिस्केट जात्रा',name:'Bisket Jatra',where:'Taumadhi, Bhaktapur',at:[11848,3853],hour:16.5,
    say:'Upper town and lower town are pulling Bhairav’s chariot at Taumadhi.',yearly:[410,418]},
  {id:'holi',ne:'फागु पूर्णिमा · होली',name:'Holi',where:'Basantapur, Kathmandu',at:[-249,202],hour:11.5,
    say:'Holi hai! Nobody walks through Basantapur in a clean shirt today.',
    days:[[20250313,20250313],[20260302,20260302],[20270321,20270321],[20280310,20280310]]},
  {id:'dashain',ne:'बडा दशैँ',name:'Dashain',where:'swings at Tundikhel and below Swayambhu, kites everywhere',at:[650,432],hour:10.5,
    say:'Dashain: tika and jamara from the elders, a bamboo ping, and kites over every roof.',
    days:[[20250922,20251007],[20261011,20261026],[20270930,20271015],[20280919,20281004]]},
  {id:'losar',ne:'ल्होसार',name:'Losar',where:'Boudhanath',at:[5213,-1671],hour:9,
    say:'Losar tashi delek! New flags and butter lamps round the stupa.',
    days:[[20250228,20250302],[20260218,20260220],[20270207,20270209],[20280226,20280228]]},
  {id:'shivaratri',ne:'महा शिवरात्रि',name:'Maha Shivaratri',where:'Pashupatinath',at:[3800,-506],hour:18.5,
    say:'Shiva’s great night. Pilgrims queue for darshan and keep warm by the fires.',
    days:[[20250226,20250226],[20260215,20260215],[20270306,20270306],[20280223,20280223]]},
  {id:'buddha',ne:'बुद्ध जयन्ती',name:'Buddha Jayanti',where:'Swayambhu',at:[-1545,-932],hour:7,
    say:'Full moon of Baisakh, the Buddha’s birthday. Swayambhu is awake since four.',
    days:[[20250512,20250512],[20260501,20260501],[20270520,20270520],[20280509,20280509]]}
]
export const festivalOf=id=>festivals.find(f=>f.id===id)??null
// The day in Kathmandu (UTC+5:45) as one number.
export function nepalDay(ms){
  const d=new Date(ms+345*60000)
  return d.getUTCFullYear()*10000+(d.getUTCMonth()+1)*100+d.getUTCDate()
}
// Two at once: the shorter one, as Buddha Jayanti in the weeks of Rato Machhindranath.
export function festivalOn(day){
  let best=null,least=1e9
  for(const f of festivals)for(const [a,b] of f.yearly?[f.yearly.map(d=>d+Math.floor(day/10000)*10000)]:f.days)if(day>=a&&day<=b&&b-a<least){best=f;least=b-a}
  return best
}
