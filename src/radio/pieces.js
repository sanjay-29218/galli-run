// The record shelf. Every tune was written for this game; none of them is a song that exists.
// One bar per word, one letter per eighth: see melody() in score.js. I is the interlude.
export const PIECES={
  bhanjyang:{station:1,band:'lok',title:'Over the Bhanjyang',np:'भञ्ज्याङ पारि',root:62,scale:'major',bpm:148,grid:6,shape:0,tunes:{
    A:'4-454- 2-12-. 4-5754 4----. 7-754- 5-42-1 2-10f0 0----.',
    B:'7--897 5-75-. 4-5754 2----. 4-457- 5-42-1 2-4210 0----.',
    I:'012454 754542 124575 7-9-7- 9-8757 542124 21f0f0 0---..'}},
  tungna:{station:1,band:'lok',title:'Two Strings and a Hill',np:'दुई तारे टुङ्ना',root:60,scale:'major',bpm:104,grid:8,shape:1,
    parts:{madal:{type:'drum',track:'madal',level:.82,play:['D.tTG.T.','D.tTGtTt'],fill:['DTtTBTBT'],close:'B.......',strokes:'MADAL'},soft:{type:'drum',track:'madal',level:.6,play:['d..tg.n.'],strokes:'MADAL'},
      clap:{type:'drum',play:['..7...7.'],level:.7},cym:{type:'drum',track:'cym',play:['4.3.4.3.'],level:.8,kinds:{cym:'manjira'}},
      bass:{type:'bass',play:['0--00-5-','0--05-51'],level:.8,close:'0-------'},strum:{type:'chords',track:'guitar',play:['d-dud-du','d-udx-du'],level:.5,close:'d-------'},
      pick:{type:'arp',track:'guitar',play:['02314232'],level:.5,close:'0-------'},hold:{type:'chords',track:'harmonium',play:['s-------'],level:.3,from:57,shape:[0,2,4]}},
    tunes:{
      A:'0-224-42 1-1242-. 2-4457-5 4-----.. 7-7574-2 4-4212-. 1-2421f1 0-----..',
      B:'7-7-98-7 5-754-.. 5-5-7542 2-----.. 4-4-5754 2-421-.. 1-2454-1 0-----..',
      I:'42124-5- 75457-.. 98787-5- 4-----.. 57542-4- 2124521- f-01210- 0-----..'}},
  kinara:{station:1,band:'lok',title:'Two Banks, One River',np:'दुई किनार',root:57,scale:'dorian',bpm:132,grid:6,shape:1,tunes:{
    A:'0-234- 4-6432 3-43-2 2----. 4-679- 7-64-3 2-3210 0----.',
    B:'9-9-76 7-764. 6-6-43 4----. 2-3-46 4-3-21 0-2-1g 0----.',
    I:'024679 764-6- 367643 2-4-6- 9-8767 643234 3210g1 0---..'}},
  mela:{station:1,band:'lok',title:'Last Bus to the Mela',np:'मेला जाने अन्तिम बस',root:64,scale:'major',bpm:122,grid:8,shape:0,parts:'tungna',tunes:{
    A:'4445-454 2-2-1-2- 4445-7-5 4-...... 7775-4-5 2-421-.. 0-12-4-1 0-......',
    B:'9-9-8-7- 8-75-... 7-7-5-4- 5-42-... 4-5-7-9- 8-7-5-7- 5-4-2-1- 0---....',
    I:'0124.421 2457.754 4579.975 7-...... 9987.7.5 7754.4.2 1.2.4.1. 0-......'}},
  terrace:{station:1,band:'lok',title:'Millet Terraces',np:'कोदो बारी',root:59,scale:'mixo',bpm:140,grid:6,shape:0,tunes:{
    A:'2-2454 4-2-1- 2-4-54 2----. 5-7-54 4-5-42 1-2-1f 0----.',
    B:'7-8-97 7-5-4- 5-6-54 4----. 7-5-42 4-2-1- 2-1-f1 0----.',
    I:'0-2-45 7-5-42 4-5-79 8----. 9-7-57 5-4-24 1-2-4- 0---..'}},

  diyo:{station:2,band:'bhajan',title:'The First Lamp',np:'साँझको पहिलो दियो',root:58,scale:'yaman',bpm:74,shape:0,tunes:{
    A:'g-0-2--- 1-2-0--- 2-3-4-2- 1------. 2-4-5-4- 3-2-1-2- g-0-1-g- 0------.',
    B:'4-4-6-7- 7-----6- 5-6-4-3- 4------. 6-5-4-2- 3-2-1--- g-1-2-1- 0------.',
    I:'0---2-3- 4-----2- 5-4-3-2- 1------. 2---4-6- 7-6-5-4- 3-2-1-g- 0------.'}},
  bagmati:{station:2,band:'bhajan',title:'Steps by the Bagmati',np:'बागमतीका खुड्किला',root:60,scale:'bhairavi',bpm:92,grid:6,shape:1,
    parts:{tabla:{type:'drum',track:'tabla',level:.8,play:['DNnGTN','DkNGTn'],close:'D.....',strokes:'TABLA'},light:{type:'drum',track:'tabla',level:.6,play:['D..T..','D..Tn.'],strokes:'TABLA'},
      bells:{type:'drum',play:['5..3..'],level:.8,kinds:{bells:'manjira'}},drone:{type:'drone',play:['5-8-8-','0-----'],level:.42,ring:2.6,hold:0,close:'0-----'},
      bass:{type:'bass',play:['0-----'],level:.6},hold:{type:'chords',track:'harmonium',play:['s-----'],level:.26,from:55,shape:[0,2,4]}},tunes:{
    A:'4--5-4 3--2-- 3-4-3- 2----. 1--2-3 2--1-- 0-1-g- 0----.',
    B:'7--7-8 7--5-- 6-5-4- 5----. 4-5-4- 3--2-1 2-1-g- 0----.',
    I:'0--3-4 5--4-- 3-5-4- 4----. 7--6-5 4--3-- 2-1-g- 0----.'}},
  ghanta:{station:2,band:'bhajan',title:'Somebody Rang the Bell',np:'कसले घण्ट बजायो',root:57,scale:'mixo',bpm:82,shape:1,tunes:{
    A:'0-2-3-4- 4---5-4- 3-4-2--- 2------. 3-2-3-5- 4---3-2- 1-2-0-g- 0------.',
    B:'4-6-7--- 7-8-7-6- 5-6-5-4- 4------. 5-4-3-2- 3-5-4--- 3-2-1-g- 0------.',
    I:'2-3-4-6- 7-----6- 5---4-3- 4------. 3---5-4- 3-2-1-2- f-g-1-g- 0------.'}},
  batti:{station:2,band:'bhajan',title:'Seven Wicks',np:'सात बत्ती',root:62,scale:'major',bpm:88,grid:7,shape:0,
    parts:{tabla:{type:'drum',track:'tabla',level:.8,play:['T.nDNDN','T.nDNDk'],close:'D......',strokes:'TABLA'},light:{type:'drum',track:'tabla',level:.6,play:['T..D.D.'],strokes:'TABLA'},
      bells:{type:'drum',play:['5..3.3.'],level:.8,kinds:{bells:'manjira'}},drone:{type:'drone',play:['5--8-8-','0------'],level:.42,ring:2.6,hold:0,close:'0------'},
      bass:{type:'bass',play:['0--5---'],level:.6},hold:{type:'chords',track:'harmonium',play:['s------'],level:.26,from:55,shape:[0,2,4]}},tunes:{
    A:'0--1-3- 4--3-4- 5--4-3- 1-----. 3--4-5- 7--5-4- 3--1-f- 0-----.',
    B:'7--7-8- 7--5-4- 5--7-5- 4-----. 5--4-3- 4--3-1- f--0-1- 0-----.',
    I:'0--3-4- 5---4-- 3--5-7- 8-----. 7--5-4- 5--4-3- 1--3-1- 0-----.'}},

  khalah:{station:3,band:'dhime',title:'The Khalah Sets Out',np:'खलः पिहाँ वल',root:62,scale:'major',bpm:102,shape:0,tunes:{
    A:'4-4-5-4- 2-4-2-1- 2-2-4-5- 4-----.. 7-5-4-5- 4-2-1-2- 4-2-1-f- 0-----..',
    B:'7-8-7-5- 7-5-4-5- 5-5-7-8- 7-----.. 9-8-7-5- 7-5-4-2- 4-2-1-2- 0-----..',
    I:'0-0-2-4- 5-4-2-4- 5-5-4-2- 1-----.. 2-2-4-5- 7-5-4-2- 1-4-2-1- 0-----..'}},
  matra:{station:3,band:'dhime',title:'Count to Seven',np:'न्हय् मात्रा',root:60,scale:'mixo',bpm:112,grid:7,shape:1,
    parts:{dhime:{type:'drum',play:['D.sD.S.','D.sDsSs'],fill:['DsSDSDS'],level:.85,close:'X......',strokes:'DHIME'},other:{type:'drum',play:['..S.S.s','.sS..Ss'],level:.62,close:'B......',strokes:'DHIME'},
      plates:{type:'drum',play:['X..x.x.','X..X.c.'],fill:['X.xXxXx'],level:.75,close:'X......',strokes:'PLATES'},light:{type:'drum',track:'plates',play:['i..j.j.'],level:.7,strokes:'PLATES'},
      walk:{type:'drum',track:'dhime',play:['d..s.s.'],level:.7,strokes:'DHIME'},bells:{type:'drum',play:['4..3.3.'],level:.8,kinds:{bells:'manjira'}}},tunes:{
    A:'4--5-4- 2--4-2- 1--2-4- 2-----. 5--7-5- 4--2-4- 1--2-1- 0-----.',
    B:'7--8-7- 6--5-4- 5--7-8- 7-----. 9--8-7- 5--4-5- 4--2-1- 0-----.',
    I:'0--2-4- 4--5-7- 7--5-4- 5-----. 4--5-4- 2--1-2- g--1-2- 0-----.'}},
  rath:{station:3,band:'dhime',title:'Pull the Ropes',np:'खिपः सालेगु',root:57,scale:'dorian',bpm:122,grid:6,shape:0,
    parts:{dhime:{type:'drum',play:['D.sS.s','D.SD.s'],fill:['DsSDSS'],level:.85,close:'X.....',strokes:'DHIME'},other:{type:'drum',play:['..S..S','.s..sS'],fill:['S.SSSS'],level:.62,close:'B.....',strokes:'DHIME'},
      plates:{type:'drum',play:['X.....','X..x..'],fill:['X..X.X'],level:.75,close:'X.....',strokes:'PLATES'},light:{type:'drum',track:'plates',play:['i..j..'],level:.7,strokes:'PLATES'},
      walk:{type:'drum',track:'dhime',play:['d..s..','d..s.s'],level:.7,strokes:'DHIME'},bells:{type:'drum',play:['4..3..'],level:.8,kinds:{bells:'manjira'}}},tunes:{
    A:'0-0-23 4----. 4-6-43 2----. 4-4-67 6-4-3- 2-3-21 0----.',
    B:'7-7-98 7-6-4- 6-6-76 4----. 7-6-46 4-3-2- 3-2-1g 0----.',
    I:'4-3-23 4-6-7- 9-7-67 4----. 6-4-34 2-3-4- 3-2-g1 0----.'}},
  bihana:{station:3,band:'dhime',title:'Flutes before Breakfast',np:'सुथसिया बाँसुरी',root:64,scale:'major',bpm:94,shape:1,tunes:{
    A:'2-4-5-.. 4-2-1-2- 4-5-7-5- 4-----.. 5-7-8-.. 7-5-4-2- 1-2-4-1- 0-----..',
    B:'9-7-8-7- 5-7-8-.. 7-7-5-4- 5-----.. 4-5-7-8- 7-5-4-.. 2-4-2-1- 0-----..',
    I:'0-1-2-4- 2-4-5-.. 7-5-4-5- 2-----.. 4-4-5-7- 5-4-2-.. f-0-2-1- 0-----..'}},

  ringroad:{station:4,band:'rock',title:'Ring Road, Third Gear',np:'चक्रपथ, तेस्रो गियर',root:57,scale:'minor',bpm:126,shape:0,
    hints:{A:[0,5,2,6],B:[5,6,0,0],I:[0,0,5,6]},tunes:{
    A:'0-0-2-3- 4---2--- 4-4-3-2- 1-----.. 0-0-2-4- 5---4--- 4-3-2-1- 0-----..',
    B:'7---7-6- 8-6---4- 4-4-6-7- 7-----.. 7---9-7- 8-6-4--- 4-3-2-1- 0-----..',
    I:'0.0.2.0. 4.3.2.0. 2.4.5.4. 6-----.. 7.7.6.4. 4.3.2.4. 5.4.3.1. 0-----..'}},
  chiya:{station:4,band:'rock',title:'Chiya Break',np:'एक कप चिया',root:62,scale:'major',bpm:104,shape:1,
    hints:{A:[0,4,5,3],B:[3,4,0,5],I:[0,3,0,4]},tunes:{
    A:'2-2-4--- 4-2-1--- 0-2-2-4- 5---4--- 2-2-4--- 6-5-4--- 5-4-2-1- 0-----..',
    B:'7-7-7-5- 8---6-4- 7-7-9-7- 7---5--- 5-5-7--- 8-7-6-4- 5-4-2-1- 0-----..',
    I:'4-2-4-7- 5---3--- 4-2-0-2- 1-----.. 2-4-7-9- 8---5--- 4-3-2-1- 0-----..'}},
  pahilo:{station:4,band:'rock',title:'First Rain on the Terrace',np:'पहिलो पानी',root:64,scale:'dorian',bpm:92,shape:1,
    hints:{A:[0,3,0,6],B:[2,6,0,3],I:[0,6,3,0]},tunes:{
    A:'4---3-2- 3---5--- 4-3-2-0- 1-----.. 4---6-7- 5---3--- 2-3-2-1- 0-----..',
    B:'9---8-7- 8---6--- 7-7-6-4- 5-----.. 9---B-9- 8---6--- 4-6-4-3- 0-----..',
    I:'0---4--- 6---4--- 5-7-5-3- 4-----.. 7---9--- 8---6--- 5-4-3-1- 0-----..'}},
  sanibar:{station:4,band:'rock',title:'Saturday in Patan',np:'पाटनको शनिबार',root:59,scale:'mixo',bpm:132,shape:0,
    hints:{A:[0,6,3,0],B:[3,0,6,0],I:[0,6,3,0]},tunes:{
    A:'4-4-2-4- 6---4--- 5-5-3-5- 4-----.. 4-4-7-8- 8---6--- 5-4-3-1- 0-----..',
    B:'7-7-5-7- 9---7--- 8-8-6-4- 7-----.. A-A-9-7- 9---7--- 6-4-3-1- 0-----..',
    I:'0.2.4.7. 6.4.1.4. 5.3.5.7. 4-----.. 7.7.9.7. 8.6.4.6. 5.3.1.3. 0-----..'}},

  kinar:{station:5,band:'lofi',title:'Rowing Boat, No Hurry',np:'डुङ्गा, बिस्तारै',root:60,scale:'major',bpm:74,shape:0,
    hints:{A:[3,4,0,5],B:[1,4,0,0],I:[3,0]},tunes:{
    A:'..5-4-2- 4---1-.. ..2-4-6- 4-----.. ..5-7-5- 6---4-.. ..2-1-f- 0-----..',
    B:'3---5-7- 8---6-.. 7-6-4-2- 4-----.. 3---5-8- 6---4-.. 2-4-2-1- 0-----..',
    I:'5-..4-2- 2-..0-.. 5-..7-8- 7-----.. 5-..4-2- 4-..2-.. 1-..f-1- 0-----..'}},
  jhari:{station:5,band:'lofi',title:'Three Days of Jhari',np:'तीन दिनको झरी',root:57,scale:'dorian',bpm:70,shape:1,
    hints:{A:[0,3,6,2],B:[5,6,0,0],I:[0,3]},tunes:{
    A:'0---2-4- 3---5-.. 1---3-6- 4-----.. 4---6-7- 5---3-.. 4-3-1-g- 0-----..',
    B:'7-..9-8- 8---6-.. 7-..6-4- 4-----.. 7-..9-A- 8---6-.. 4-3-2-1- 0-----..',
    I:'..4-6-4- 5---3-.. ..4-2-0- 1-----.. ..4-6-8- 7---5-.. ..3-2-1- 0-----..'}},
  phewa:{station:5,band:'lofi',title:'Fishtail Upside Down',np:'तालमा माछापुच्छ्रे',root:63,scale:'major',bpm:78,shape:0,
    hints:{A:[0,5,3,4],B:[3,4,2,5],I:[0,3]},tunes:{
    A:'4-..7-6- 7---4-.. 5-..4-3- 4-----.. 4-..7-8- 9---7-.. 8-..6-4- 7-----..',
    B:'9---8-7- 8---6-.. 6---5-4- 5-----.. 9---8-7- 8---B-.. 9-8-6-8- 7-----..',
    I:'..2-4-7- 5---4-.. ..3-5-7- 8-----.. ..7-6-4- 5---2-.. ..1-4-6- 7-----..'}},
  momo:{station:5,band:'lofi',title:'Last Plate of Momo',np:'अन्तिम प्लेट मःमः',root:58,scale:'mixo',bpm:82,shape:1,
    hints:{A:[0,6,3,0],B:[3,0,1,4],I:[0,6]},tunes:{
    A:'2-4-..4- 6---4-.. 5-3-..1- 2-----.. 2-4-..7- 8---6-.. 5-4-3-1- 0-----..',
    B:'5---7-5- 4---2-.. 3---5-6- 4-----.. 5---7-9- 7---4-.. 3-4-3-1- 0-----..',
    I:'0-..4-2- 1-..6-4- 5-..3-1- 2-----.. 7-..4-6- 6-..4-1- 3-..1-g- 0-----..'}},

  baaki:{station:6,band:'dance',title:'The Night Is Not Over',np:'रात अझै बाँकी',root:57,scale:'minor',bpm:124,shape:0,
    hints:{A:[0,5,2,6],B:[0,5,2,6],I:[0,5]},tunes:{
    A:'4-4-3-4- 5---4-2- 4-4-6-4- 3-----1- 4-4-3-4- 7---5-4- 4-3-2-1- 0-----..',
    B:'7.77.6.7 9.7.5-.. 4.44.6.4 6.4.3-.. 7.77.9.7 9.7.5-.. 4.6.4.31 0---....',
    I:'0-..4-.. 5-..3-.. 4-..6-.. 6-..4-.. 7-..4-.. 9-..7-.. 6-..3-.. 4-----..'}},
  jatra:{station:6,band:'dance',title:'Jatra on the Third Floor',np:'तेस्रो तलाको जात्रा',root:62,scale:'major',bpm:128,shape:1,
    hints:{A:[0,3,5,4],B:[0,4,5,3],I:[0,3]},tunes:{
    A:'0-2-4-5- 5-4-2--- 4-5-7-5- 4-----.. 7-7-5-4- 5-4-2--- 1-2-4-1- 0-----..',
    B:'7.7.5.7. 8-6-4-.. 7.7.9.7. 5-----.. 7.7.5.7. 8-6-4-.. 5.4.2.1. 0-----..',
    I:'4-5-..4- 5-7-..5- 7-9-..7- 8-----.. 4-5-..4- 5-4-..2- 1-4-..2- 0-----..'}},
  bijuli:{station:6,band:'dance',title:'Bijuli Is Back',np:'बिजुली आयो',root:59,scale:'dorian',bpm:126,shape:0,
    hints:{A:[0,3,0,6],B:[0,2,3,6],I:[0,6]},tunes:{
    A:'0-0-3-2- 3-5---.. 4-4-6-4- 1-----.. 0-0-3-4- 5-7---.. 4-3-2-1- 0-----..',
    B:'4.7.7.6. 9.8.7-.. 5.7.7.5. 8.6.4-.. 4.7.7.6. 9.B.9-.. 8.7.5.3. 4---....',
    I:'0-4-0-4- 1-6-1-4- 0-4-7-4- 8---6-.. 7-4-7-4- 6-4-1-4- 5-3-5-3- 4-----..'}},
  tempo:{station:6,band:'dance',title:'Safa Tempo, Unsafe Tempo',np:'सफा टेम्पो',root:60,scale:'mixo',bpm:130,shape:1,
    hints:{A:[0,6,3,0],B:[0,6,3,6],I:[0,3]},tunes:{
    A:'2-4-2-0- 1-3-1--- 5-5-4-3- 4-----.. 7-7-6-4- 6-6-4--- 5-3-1-3- 0-----..',
    B:'7.4.7.8. 8.6.4-.. 7.5.7.9. 8-----.. 7.4.7.8. 9.8.6-.. 5.5.4.3. 4---....',
    I:'0-2-4-2- 6-4-1-.. 5-3-0-3- 4-----.. 7-4-2-4- 6-4-1-.. 5-4-3-1- 0-----..'}},

  // What the game itself plays.
  fight1:{theme:'fight',band:'fight',root:55,scale:'bhairavi',bpm:112,tunes:{
    A:'0---1-0- g---0-.. 0---3-2- 1-----.. 4---5-4- 3---2-1- 2-1-0-g- 0-----..',B:'7-----8- 7---5--- 4---5-4- 3-----.. 7-----8- 7-5-4--- 3-2-1-g- 0-----..'}},
  fight2:{theme:'fight',band:'fight',root:52,scale:'minor',bpm:120,tunes:{
    A:'0-0---2- 1---g-.. 0-0---4- 3-----.. 4-4---5- 4---2-.. 3-2-1-g- 0-----..',B:'7---6-4- 5-----.. 4---3-2- 3-----.. 7---8-9- 8---6--- 4-3-1-g- 0-----..'}},
  chase1:{theme:'chase',band:'chase',root:57,scale:'minor',bpm:138,tunes:{
    A:'0-2-4-2- 3-2-0-.. 2-4-6-4- 4-----.. 7-6-4-6- 4-3-2-.. 3-2-1-2- 0-----..',B:'7-7-9-7- 8-7-6-.. 6-6-7-6- 4-----.. 7-9-8-7- 6-4-3-.. 2-3-4-1- 0-----..'}},
  chase2:{theme:'chase',band:'chase',root:62,scale:'dorian',bpm:144,tunes:{
    A:'4-4-3-2- 0-2-3-.. 4-4-6-7- 6-----.. 7-7-6-4- 5-4-3-.. 2-3-2-1- 0-----..',B:'9-8-7-6- 7-----.. 8-7-6-4- 5-----.. 9-8-7-9- 8-6-4-.. 5-4-3-1- 0-----..'}},
  flight1:{theme:'flight',band:'flight',root:62,scale:'major',bpm:76,tunes:{
    A:'4------- 5---7--- 8---7--- 4-----.. 5---4--- 2---1--- 2---4--- 1-----..',B:'9------- 8---7--- 5---7--- 8-----.. 7---5--- 4---2--- 1---2--- 0-----..',
    I:'2------- 3------- 4------- 4-----.. 5------- 4------- 1------- 0-----..'}},
  flight2:{theme:'flight',band:'flight',root:57,scale:'yaman',bpm:70,tunes:{
    A:'2---4--- 6------- 5---4--- 2-----.. 4---6--- 8------- 7---6--- 4-----..',B:'7------- 9---8--- 6---5--- 4-----.. 5---4--- 2------- 1---g--- 0-----..',
    I:'4------- 1------- 5------- 4-----.. 2------- 1------- 4------- 0-----..'}},
  done1:{theme:'done',band:'done',root:62,scale:'major',bpm:116,tunes:{A:'4-45-4-5 7-7-9-.. 8-7-5-7- 7-----..'}},
  done2:{theme:'done',band:'done',root:60,scale:'major',bpm:122,tunes:{A:'0-2-4-5- 7-5-7-.. 9-8-7-8- 7-----..'}},
  done3:{theme:'done',band:'done',root:57,scale:'mixo',bpm:112,tunes:{A:'4-4-6-7- 7-5-4-.. 5-7-8-6- 7-----..'}}
}
