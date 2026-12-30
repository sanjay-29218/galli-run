// Who somebody is: name, community, age, trade, mood and plan, always the same for the same seed.
// The look (`kind`, src/people.js) decides what is possible; the seed picks from that.
const mix=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return (n^n>>>16)>>>0}
export const hash=(...list)=>list.reduce((h,v)=>mix(h^mix((typeof v==='string'?[...v].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0)|0,7):Math.round(v))+0x9e3779b9|0)),11)
const words=text=>text.trim().split(/\s*,\s*/).map(p=>p.split('='))

const given={
  hillMan:words('सुमन=Suman, प्रकाश=Prakash, विवेक=Bibek, सन्तोष=Santosh, दीपक=Dipak, राजु=Raju, अर्जुन=Arjun, नवीन=Nabin, किरण=Kiran, मिलन=Milan, सागर=Sagar, रोशन=Roshan'),
  hillOldMan:words('कृष्णबहादुर=Krishna Bahadur, हर्कबहादुर=Harka Bahadur, रामप्रसाद=Ram Prasad, गोपाल=Gopal, नारायण=Narayan, मोहन=Mohan, पूर्णबहादुर=Purna Bahadur, गणेश=Ganesh'),
  hillWoman:words('सरिता=Sarita, अनिता=Anita, प्रतिभा=Pratibha, सुनिता=Sunita, रेखा=Rekha, कविता=Kabita, सम्झना=Samjhana, बिमला=Bimala, निशा=Nisha, अस्मिता=Asmita, पूजा=Puja, मीना=Mina'),
  hillOldWoman:words('लक्ष्मीमाया=Laxmi Maya, सानुमाया=Sanu Maya, तारादेवी=Tara Devi, चन्द्रमाया=Chandra Maya, हरिमाया=Hari Maya, कमला=Kamala, देवकी=Devaki, रत्नमाया=Ratna Maya'),
  highMan:words('पासाङ=Pasang, दावा=Dawa, निमा=Nima, मिङ्मा=Mingma, फुर्बा=Phurba, टासी=Tashi, लाक्पा=Lakpa, आङ=Ang'),
  highWoman:words('पेमा=Pema, डोल्मा=Dolma, याङ्जी=Yangji, छिरिङ=Tsering, निमा=Nima, दावा=Dawa'),
  monk:words('कर्मा=Karma, सोनाम=Sonam, तेन्जिन=Tenzin, नोर्बु=Norbu, पेम्बा=Pemba, लोब्साङ=Lobsang'),
  plainMan:words('रामबाबु=Ram Babu, सञ्जय=Sanjay, मनोज=Manoj, सुरेश=Suresh, उमेश=Umesh, दिनेश=Dinesh'),
  plainWoman:words('सीता=Sita, गीता=Gita, सुनैना=Sunaina, रञ्जु=Ranju, फूलमती=Phulmati, रीना=Rina'),
  muslim:words('सलीम=Salim, इम्तियाज=Imtiyaz, नसिर=Nasir, रफिक=Rafik, यूसुफ=Yusuf, जावेद=Javed'),
  visitor:words('आना=Anna, एम्मा=Emma, सोफिया=Sofia, क्लेर=Claire, लेना=Lena, हाना=Hana, मार्ता=Marta, ज्युली=Julie'),
  boy:words('आरव=Aarav, प्रिन्स=Prince, सुजल=Sujal, अयुष=Ayush, निश्चल=Nischal, बिहान=Bihan, रोहन=Rohan, आदित्य=Aditya'),
  girl:words('आराध्या=Aaradhya, प्रिन्सा=Prinsa, स्मृति=Smriti, सुहाना=Suhana, अनुष्का=Anushka, दीक्षा=Diksha, एलिसा=Elisa, रिया=Riya')
}
// How often a community is met, its surnames, and which given names go with them.
const peoples={
  newar:[words('श्रेष्ठ=Shrestha, महर्जन=Maharjan, शाक्य=Shakya, तुलाधर=Tuladhar, मानन्धर=Manandhar, डंगोल=Dangol, बज्राचार्य=Bajracharya, प्रजापति=Prajapati'),'hill'],
  khas:[words('अधिकारी=Adhikari, थापा=Thapa, कार्की=Karki, खड्का=Khadka, पौडेल=Paudel, के.सी.=K.C., भण्डारी=Bhandari, बस्नेत=Basnet'),'hill'],
  bahun:[words('भट्टराई=Bhattarai, पौडेल=Paudel, उपाध्याय=Upadhyaya, रिजाल=Rijal, आचार्य=Acharya'),'hill'],
  tamang:[words('तामाङ=Tamang, लामा=Lama, मोक्तान=Moktan, योञ्जन=Yonjan'),'hill'],
  gurung:[words('गुरुङ=Gurung, मगर=Magar, राई=Rai, लिम्बू=Limbu'),'hill'],
  sherpa:[words('शेर्पा=Sherpa'),'high'],
  tarai:[words('साह=Sah, यादव=Yadav, चौधरी=Chaudhary, गुप्ता=Gupta'),'plain'],
  muslim:[words('अन्सारी=Ansari, मियाँ=Miya, खान=Khan, सिद्दिकी=Siddiqui'),'muslim']
}
export const trades={
  veg:['तरकारी बेच्ने','sells vegetables'],shop:['पसल गर्ने','keeps a shop'],tea:['चिया पसल','tea stall'],porter:['भरिया','porter'],
  monk:['भिक्षु','monk'],child:['विद्यार्थी','schoolchild'],student:['कलेजको विद्यार्थी','student'],granny:['हजुरआमा','grandmother'],
  grandpa:['हजुरबुबा','grandfather'],taxi:['ट्याक्सी चालक','taxi driver'],tourist:['पर्यटक','traveller'],mason:['डकर्मी','mason'],
  office:['कर्मचारी','office worker'],priest:['पुजारी','priest'],traffic:['ट्राफिक','directs the traffic'],tailor:['सूचीकार','tailor'],
  home:['गृहिणी','keeps house'],youth:['डेलिभरी','delivery rider'],guide:['पथप्रदर्शक','guide'],teacher:['शिक्षक','teacher']
}
const can={
  M02:['grandpa','grandpa','shop','taxi','grandpa'],M03:['office','teacher','grandpa','office'],M05:['porter'],M07:['youth','mason','taxi','guide','youth'],
  M08:['office','youth','taxi'],M14:['monk'],M15:['tailor'],M17:['guide','taxi','youth','shop'],F02:['student'],F03:['home','teacher','home'],
  F05:['granny'],F06:['tourist'],F08:['office','youth','guide'],F14:['teacher','home','office','shop']
}
const origin={porter:['tamang','gurung','tamang'],monk:['tamang','sherpa'],priest:['bahun'],tailor:['muslim'],veg:['newar','tarai','khas','tarai'],
  mason:['newar','tamang','newar'],guide:['sherpa','gurung','newar','khas']}
const common=['newar','khas','newar','bahun','tamang','gurung','khas','newar','tarai']
const moods=['happy','tired','proud','wistful','busy']
export const selling=new Set(['veg','shop','tea'])

// `at` says how things are where the person stands: {temple, officer, sells} (see game.js).
export function identity(kind,gender,seed,at={}){
  const r=n=>hash(seed,n),of=(list,n)=>list[r(n)%list.length],man=gender!=='female',child=kind[0]==='C'
  let trade=child?'child':of(can[kind]??['home'],1)
  if(at.officer)trade='traffic'
  else if(!child&&at.sells&&!/^(M05|M14|M15|F02|F06)$/.test(kind))trade=at.sells==='tea'?'tea':r(2)%3?'veg':'shop'
  else if(at.temple&&kind==='M02'&&r(3)%3===0)trade='priest'
  const age=child?7+r(4)%7:kind==='F02'?18+r(4)%4:trade==='grandpa'||trade==='granny'?62+r(4)%20:kind==='M02'||kind==='M03'||trade==='priest'?42+r(4)%18:20+r(4)%19
  const community=trade==='tourist'?null:of(origin[trade]??common,5)
  const [family,stock]=peoples[community]??[null,null]
  let list
  if(child)list=man?given.boy:given.girl
  else if(trade==='tourist')list=given.visitor
  else if(trade==='monk')list=given.monk
  else if(stock==='muslim')list=given.muslim
  else if(stock==='high')list=man?given.highMan:given.highWoman
  else if(stock==='plain')list=man?given.plainMan:given.plainWoman
  else list=given[(age>45?'hillOld':'hill')+(man?'Man':'Woman')]
  const first=of(list,6),last=child||trade==='tourist'||!family?null:trade==='monk'?['लामा','Lama']:of(family,7)
  return {seed,kind,trade,age,community,name:last?[first[0]+' '+last[0],first[1]+' '+last[1]]:first,first,mood:of(moods,8),work:trades[trade],goat:r(9)%4===0,plan:r(10)/2**32}
}
