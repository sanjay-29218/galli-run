// Where the games are played, for the maps and the prompt in the street. The games themselves
// come in a pack after Play (src/games/index.js).
export const spots=[
  {id:'football',name:'Football on Tundikhel',ne:'फुटबल',icon:'football',at:[510,552],heading:1.61,near:27,stop:[492,562],fact:'Five against five on the big lawn. Three minutes, one ball, plenty of advice from the side.'},
  {id:'kite',name:'Kites over Jhochhen',ne:'चङ्गा',icon:'kite',at:[-133.1,298],heading:-.5,near:15,stop:[-141,290],fact:'Dashain wind, a roof and a lattai full of line. Cut theirs before they cut yours, then shout chet!'},
  {id:'carrom',name:'Carrom at the paati',ne:'क्यारमबोर्ड',icon:'carrom',at:[-136,90],heading:0,near:6,stop:[-136,94],fact:'A board, some powder and a grandfather who has not lost since 2041 B.S.'},
  {id:'badminton',name:'Badminton in the courtyard',ne:'ब्याडमिन्टन',icon:'shuttle',at:[-109,-66],heading:1.6,near:10,stop:[-114,-60],fact:'First to seven. The net is borrowed, the arguments are free.'},
  ...[['ring','Ring Road night run','चक्रपथको रात',27.9,-3206.2],['thamel','Thamel alleys','ठमेलका गल्ली',362,-1209.5],['araniko','Araniko to Bhaktapur','अरनिको राजमार्ग',4243.4,3399.1],
    ['swayambhu','Up to Swayambhu','स्वयम्भू उकालो',-476.3,421.6],['durbar','Putalisadak loop','पुतलीसडक फन्को',556.9,-98.1],['patan','Patan scooter cup','पाटन स्कुटर कप',922.5,2274.8],
    ['kirtipur','Kirtipur climb','कीर्तिपुरको उकालो',-1312.5,2314.8],['baneshwor','Baneshwor dash','बानेश्वर दौड',1229,1384.5]]
    .map(([race,name,ne,x,z])=>({id:'race',race,name,ne,icon:'race',at:[x,z],near:14,fact:'A street race with five rivals. The bike is lent, the glory is yours.'}))
].map(p=>({...p,group:'game'}))
