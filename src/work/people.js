// Text messages and the passenger's own words. The second line sits below the first.
const cast=[
 ['Anu','Late for an exam','परीक्षा सुरु हुन लाग्यो, कलम त छ नि!','The exam’s about to start. At least I’ve got a pen!','exam'],
 ['Bire','Proud','कुखुराले पनि भाडा तिर्नुपर्छ र?','Does the chicken need a ticket too?','chicken'],
 ['Sarita','Wedding guest','जन्ती त हिँडिसकेछ, म नाच्न भ्याउँछु होला नि?','The wedding procession’s off! Think I’ll catch the dancing?','wedding'],
 ['Ken','Sightseeing','एकछिन रोकौँ है, एउटा फोटो खिच्छु।','Could we stop for a moment? Just one photo.','photo'],
 ['Muna','Night nurse','रातिको ड्युटी हो, चिया पिएरै आएँ।','Night shift. I’ve had my tea already.','nurse'],
 ['Roshan','Excited','आज त छोरीले पहिलो गोल हानिछे!','My daughter scored her first goal today!'],
 ['Laxmi','Careful','बिस्तारै है, काखमा केक छ।','Easy on the bends, there’s a cake on my lap.'],
 ['Sujan','Amused','साथीले पाँच मिनेट भन्यो, चिया खान भ्याइन्छ।','My friend said five minutes. Plenty of time for tea.'],
 ['Pratima','Curious','यो बाटो त म पहिलो पटक आएँ।','It’s my first time down this road.'],
 ['Hari','Hungry','गुन्द्रुकको अचार सम्झेरै मुखमा पानी आयो।','Just thinking of that gundruk pickle makes my mouth water.'],
 ['Nima','Relaxed','हावा कस्तो मिठो चल्यो है!','Lovely breeze, isn’t it?'],
 ['Suraj','In a hurry','बस छुट्यो भने फेरि तपाईँलाई नै बोलाउँछु।','If I miss the bus, I’ll call you again.'],
 ['Pema','Cheerful','आज आमालाई नभनी घर जाँदै छु।','I’m going home to surprise Mum.'],
 ['Kiran','Sleepy','निदाएँ भने उठाइदिनुस् है।','Wake me if I doze off, please.'],
 ['Binita','Hopeful','अन्तर्वार्ता छ, अलिकति डर लाग्दै छ।','Job interview today. A few butterflies.'],
 ['Deepak','Playful','मेरो छाता पनि घुम्न निस्क्यो, पानी परेन।','My umbrella came out for a ride. No rain!'],
 ['Sita','Content','आज त बजारमा राम्रो साग पाएँ।','I found such good greens at the market today.'],
 ['Umesh','Nervous','पहिलो पटक मञ्चमा गाउँदै छु।','I’m singing on stage for the first time.'],
 ['Asha','Delighted','नातिले आज हजुरआमा भन्यो!','My grandson said Grandma today!'],
 ['Milan','Chatty','यो चोकमा पहिले एउटा मात्र पसल थियो।','There used to be just one shop at this junction.'],
 ['Rupa','Thoughtful','फर्कँदा बाबालाई जलेबी लानुपर्छ।','Must take Dad some jalebi on the way back.'],
 ['Pasang','Eager','भोलि त डाँडा चढ्ने हो!','Tomorrow we’re hiking up the hill!']
]
const customers=[
 ['Gita','Hungry','अचार छुटेन नि?','You remembered the pickle, right?'],
 ['Ram','Patient','हतार छैन, म बाहिरै छु।','No rush, I’m right outside.'],
 ['Sumi','Hosting','पाहुना आइसक्नुभयो, धन्न!','Our guests are here already. What a relief!'],
 ['Manoj','Curious','बाटो भेट्नुभयो? म हात हल्लाउँछु है।','Found the way? I’ll wave.'],
 ['Maya','Cheerful','ढोकामै भेटौँला है।','I’ll meet you at the door.'],
 ['Raju','Excited','यो त बहिनीको जन्मदिनको उपहार हो।','It’s my sister’s birthday present.'],
 ['Kala','Busy','पसल बन्द गर्नै लागेको थिएँ।','I was just about to close up shop.'],
 ['Nabin','Relieved','आज त खाजा खाने फुर्सद बल्ल मिल्यो।','Finally got time for a snack.']
]
export const people=[...cast,...customers].map(([name,mood,ne,en,role],id)=>({id,name,mood,ne,en,role,customer:id>=cast.length}))
export function customer(mode,hour,previous,random=Math.random){
  const list=people.filter(p=>p.id!==previous&&p.customer===(mode==='delivery')&&(p.role!=='nurse'||hour>=19||hour<6))
  return list[Math.floor(random()*list.length)]
}
