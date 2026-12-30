// Who plays what on each station. A pattern string fills one bar.
//   leads   role: [track, octave, level, steps above the tune, who takes turns]
//   parts   role: what it plays in ordinary bars, before a new section, and in the last bar
//   forms   the order of things: [tune, roles, force]
const drum=(play,fill,strokes,level=.8,more)=>({type:'drum',play,fill,strokes,level,...more})
const MADAL={D:[['dhin',1]],d:[['dhin',.62]],G:[['ghe',.95]],g:[['ghe',.55]],T:[['tin',.85]],t:[['ta',.5]],K:[['khat',.6]],n:[['tin',.42]],
  B:[['ghe',.9],['tin',.7]]}
const TABLA={D:[['bayan',.95],['na',.75]],d:[['bayan',.6],['tun',.6]],N:[['na',.72]],n:[['na',.4]],T:[['tun',.75]],G:[['bayan',.75]],k:[['te',.42]],K:[['te',.65]]}
const DHIME={D:[['dhime',1]],d:[['dhime',.6]],S:[['stick',.85]],s:[['stick',.45]],B:[['dhime',1],['stick',.8]],r:[['rim',.5]],
  X:[['dhime',1.05],['bhusya',.6]]}
const PLATES={X:[['bhusya',.75]],x:[['bhusya',.42]],c:[['choke',.6]],j:[['jhyali',.55]],i:[['jhyali',.3]]}

export const HANDS={MADAL,TABLA,DHIME,PLATES}
export const BANDS={
  // Two sides of a hill sing at each other: the sarangi asks, the bansuri answers.
  lok:{
    studio:{room:[1.3,.48]},grid:6,loose:9,late:{bow:16,flute:12,harmonium:4,bass:3},tremolo:['tungna'],close:1.22,
    tracks:{
      bow:{kind:'sarangi',gain:.95,pan:-.22,send:.26},flute:{kind:'bansuri',gain:.92,pan:.24,send:.32},
      harmonium:{gain:.5,pan:.1,send:.16,most:9},tungna:{gain:.8,pan:-.45,send:.16},guitar:{gain:.55,pan:.42,send:.14,most:7},
      bass:{gain:.95,send:.03,most:2},madal:{gain:1,pan:.04,send:.14,most:9},cym:{gain:.5,pan:.5,send:.3},clap:{gain:.42,pan:-.3,send:.35}
    },
    leads:{bow:['bow',0,.8],flute:['flute',1,.72],ask:['bow',0,.8,0,'ask'],answer:['flute',1,.74,0,'answer'],reed:['harmonium',0,.62],
      pluck:['tungna',0,.8],high:['tungna',1,.6],third:['flute',0,.42,2]},
    parts:{
      madal:drum(['D.tT.t','D.TG.t','DntTgt','D.tTKt'],['DntTgT','DtTBTT'],MADAL,.82,{track:'madal',close:'B.....'}),
      soft:drum(['d..n.t','d..g.t'],null,MADAL,.6,{track:'madal'}),
      clap:drum(['...7..'],null,null,.8,{kinds:{clap:'clap'}}),
      cym:drum(['3.24.2'],['3.2457'],null,.8,{track:'cym',kinds:{cym:'manjira'}}),
      bass:{type:'bass',play:['0--5--','0--0-1','0--5-8'],level:.8,close:'0-----'},
      strum:{type:'chords',track:'guitar',play:['d.ud.u','d.udxu'],level:.5,close:'d-----'},
      pick:{type:'arp',track:'guitar',play:['021324','031425'],level:.5,close:'0-----'},
      hold:{type:'chords',track:'harmonium',play:['s-----'],level:.3,from:57,shape:[0,2,4],gap:.004,close:'s-----'}
    },
    forms:[
      [['I','pluck pick soft hold',.62],['A','ask answer madal bass pick hold',.78],['B','flute reed madal bass strum cym clap',.95],['A','ask answer madal bass strum hold third',.84],
        ['I','pluck madal bass strum cym',.86],['B','bow flute madal bass strum cym clap',1],['I','flute pick soft cym hold',.7],['A','bow third madal bass strum hold',.86],['A','ask answer madal bass pick hold half',.8],['B','flute bow reed madal bass strum cym clap high',1.02]],
      [['I','flute hold soft',.62],['A','bow madal bass strum',.8],['A','flute madal bass strum hold cym',.86],['B','bow flute reed madal bass strum clap cym',1],
        ['I','pluck high madal bass strum',.84],['A','ask answer madal bass pick hold',.84],['I','bow pick soft hold',.7],['B','reed high madal bass strum cym',.9],['B','flute bow madal bass strum clap cym high',1.03]]
    ]
  },
  // Lamps are lit, somebody pumps the harmonium, nobody is in a hurry.
  bhajan:{
    studio:{room:[2.7,.36]},grid:8,loose:11,late:{flute:18,bow:20,harmonium:6},close:1.3,tail:4.5,
    tracks:{
      harmonium:{gain:.62,pan:-.14,send:.22,most:9},flute:{kind:'bansuri',gain:.82,pan:.22,send:.4},bow:{kind:'sarangi',gain:.78,pan:.3,send:.4},
      drone:{kind:'tanpura',gain:.62,pan:-.3,send:.3,most:8},tabla:{gain:1,pan:.08,send:.18,most:9},bells:{gain:.42,pan:-.42,send:.45},temple:{gain:.3,pan:.4,send:.6},
      bass:{gain:.7,send:.06,most:2}
    },
    leads:{reed:['harmonium',0,.78],flute:['flute',1,.7],bow:['bow',0,.74],ask:['harmonium',0,.8,0,'ask'],answer:['bow',0,.74,0,'answer'],over:['flute',1,.5]},
    parts:{
      tabla:drum(['DGNkNkdN','D.NnGkdN'],['DGNkNKDk'],TABLA,.8,{close:'D.......'}),
      light:drum(['D...N...','d.n.T.n.'],null,TABLA,.6,{track:'tabla'}),
      bells:drum(['5...3...','5.2.4.2.'],null,null,.8,{kinds:{bells:'manjira'}}),
      drone:{type:'drone',play:['5.8.8.0.'],level:.42,ring:3.2,close:'0.......'},
      bass:{type:'bass',play:['0-------','0---5---'],level:.6},
      hold:{type:'chords',track:'harmonium',play:['s-------'],level:.26,from:55,shape:[0,2,4],gap:.004}
    },
    extra(song,now,force,closing){
      if(!now.bar&&now.key==='B'||closing)song.play('temple',0,.7*force,{kind:closing?'temple':'small',tune:closing?.75:1})
    },
    forms:[
      [['I','flute drone',.6],['A','reed drone light bells',.72],['A','ask answer drone tabla bells hold',.8],['B','reed flute drone tabla bells bass',.94],
        ['I','bow drone tabla hold',.76],['B','bow reed drone tabla bells bass over',.98],['A','flute drone light hold',.7]],
      [['I','bow drone hold',.6],['A','ask answer drone light bells',.74],['B','reed drone tabla bells hold',.86],['A','flute drone tabla hold bass',.8],['B','reed bow drone tabla bells bass over',.98],['A','reed drone light bells half',.66]]
    ]
  },
  // The whole quarter walks behind the big drums.
  dhime:{
    studio:{room:[.85,.55]},grid:8,loose:13,late:{horn:10,flute:10,low:14},close:1.12,tail:3,
    tracks:{
      horn:{kind:'muhali',gain:.42,pan:-.2,send:.3},low:{kind:'muhali',gain:.3,pan:.3,send:.3},flute:{kind:'bansuri',gain:.8,pan:.22,send:.3},pair:{kind:'bansuri',gain:.6,pan:-.3,send:.3},
      dhime:{gain:1.05,pan:-.06,send:.2,most:8},other:{gain:.72,pan:.34,send:.28,most:7},plates:{gain:.55,pan:.42,send:.3,most:5},bells:{gain:.36,pan:-.4,send:.3}
    },
    leads:{horn:['horn',0,.8],low:['low',-1,.62],flute:['flute',1,.8],pair:['pair',1,.66,-2],ask:['horn',0,.82,0,'ask'],answer:['flute',1,.84,0,'answer']},
    parts:{
      dhime:drum(['D.sSD.S.','D.sSdDS.','DsS.D.Ss'],['DsSsDDSS','B.SsBSBS'],DHIME,.85,{close:'X.......'}),
      other:drum(['..S.s.S.','.sS..sSs'],['S.S.SSSS'],DHIME,.62,{close:'B.......'}),
      plates:drum(['X...x...','X.x.X.c.'],['X.x.XxXx'],PLATES,.75,{close:'X.......'}),
      light:drum(['i.j.i.j.'],null,PLATES,.7,{track:'plates'}),
      walk:drum(['d...s...','d..sd.s.'],['D.s.DsS.'],DHIME,.7,{track:'dhime'}),
      bells:drum(['4.3.4.3.'],null,null,.8,{kinds:{bells:'manjira'}})
    },
    forms:[
      [['I','walk bells',.62],['A','flute walk bells light',.74],['A','horn dhime light',.86],['B','horn flute low dhime other plates',1],['I','dhime other plates',.98],
        ['A','ask answer dhime other light',.9],['B','horn flute pair low dhime other plates',1.03]],
      [['I','flute pair bells',.6],['A','flute pair walk bells',.74],['B','horn walk light bells',.84],['I','dhime other light',.9],['A','horn low dhime other plates',.97],['B','ask answer dhime other plates',.96],['A','horn flute low dhime other plates',1.03]]
    ]
  },
  // Four friends, two amplifiers and a landlord who is out until six.
  rock:{
    studio:{room:[1.1,.5]},grid:8,loose:6,late:{solo:8,flute:12,bass:2,snare:4},close:1.1,
    tracks:{
      guitar:{gain:.6,pan:-.42,send:.12,most:7},electric:{gain:.36,pan:.44,send:.16,drive:3.2,most:8},solo:{kind:'electric',gain:.5,pan:.12,send:.28,drive:2.6,most:2},
      mute:{gain:.6,pan:.5,send:.1,most:6},flute:{kind:'bansuri',gain:.72,pan:.2,send:.3},bow:{kind:'sarangi',gain:.8,pan:-.15,send:.28},
      bass:{gain:1,send:.03,most:2},kick:{gain:1,send:.05,most:2},snare:{gain:.72,pan:.05,send:.24,most:3},hat:{gain:.5,pan:.32,send:.08,most:3},
      open:{gain:.4,pan:.32,send:.14,most:2},tom:{gain:.7,pan:-.25,send:.2,most:4},madal:{gain:.75,pan:-.3,send:.16,most:6},pad:{gain:.3,send:.3,most:8}
    },
    leads:{solo:['solo',0,.8],flute:['flute',1,.78],bow:['bow',0,.84],pick:['guitar',0,.95],double:['solo',0,.4,2]},
    parts:{
      kit:drum([{kick:'9...8...',snare:'..8...8.',hat:'74746474'},{kick:'9..58...',snare:'..8...8.',hat:'74746473'},{kick:'9...8..6',snare:'..8...8.',hat:'74746474'}],
        [{kick:'9...8...',snare:'..8.6789',hat:'7474....',tom:'......87'}],null,.85,{hold:0,close:{kick:'9.......',open:'8.......'}}),
      big:drum([{kick:'9.6.85..',snare:'..9...9.',open:'6.5.6.5.'},{kick:'9..685..',snare:'..9...9.',open:'6.5.6.5.'}],[{kick:'9.6.9.9.',snare:'..9.7899',tom:'....9.87',open:'6.5.....'}],null,.9,{hold:0,close:{kick:'9.......',open:'9.......'}}),
      tick:drum([{hat:'5.4.5.4.',kick:'7.......'}],null,null,.8),
      madal:drum(['D.tTG.T.','DntTGtT.'],['DntTBTTT'],MADAL,.75),
      bass:{type:'bass',play:['0-0-0-01','0-0-5-51'],level:.8,floor:31,close:'0-------'},
      drive:{type:'bass',track:'bass',play:['00000005','00000001'],level:.76,floor:31,close:'0-------'},
      strum:{type:'chords',track:'guitar',play:['d-d-xudu','d-dud-du'],level:.62,close:'d-------'},
      pickings:{type:'arp',track:'guitar',play:['02143142','03142413'],level:.72,close:'0-------'},
      power:{type:'chords',track:'electric',play:['d---d---','d-----d-'],level:.55,shape:[0,4,7],from:43,ring:.98,close:'d-------'},
      chug:{type:'chords',track:'mute',play:['dddddddd'],level:.6,shape:[0,4],from:43,ring:.6},
      pad:{type:'chords',play:['s-------'],level:.6,shape:[0,2,4,7],from:55}
    },
    forms:[
      [['I','pick pickings pad tick',.66],['A','flute pickings bass kit pad',.78],['A','flute strum bass kit chug',.84],['B','solo flute strum power drive big',1],['I','solo chug bass kit strum',.86],
        ['A','bow strum bass kit pad',.84],['B','solo double bow strum power drive big',1.04]],
      [['I','flute strum madal',.68],['A','bow strum madal bass',.78],['B','flute strum madal bass kit',.9],['A','bow strum bass kit chug pad',.86],['I','solo power drive kit',.94],['B','flute solo strum power drive big',1.03],['I','flute strum madal half',.7]]
    ]
  },
  // Rain on the lake, tea going cold, the tape a little too old.
  lofi:{
    studio:{room:[1.9,.4],tape:1,pump:.28},grid:8,loose:12,late:{snare:14,flute:20,keys:8,nylon:10,bell:6},swing:.58,swingOf:.5,close:1.18,
    tracks:{
      keys:{gain:.72,pan:-.18,send:.26,most:10,duck:.8},nylon:{gain:.85,pan:.3,send:.24},flute:{kind:'bansuri',gain:.66,pan:.16,send:.42},bow:{kind:'sarangi',gain:.6,pan:-.2,send:.42},
      bell:{kind:'bellkey',gain:.4,pan:.36,send:.4},pad:{gain:.34,send:.35,most:8,duck:1},sub:{gain:.85,send:.02,most:2},
      kick:{gain:1,send:.03,most:2},snare:{gain:.62,pan:.04,send:.22,most:3},hat:{gain:.34,pan:.3,send:.1,most:3},madal:{gain:.55,pan:-.32,send:.24,most:5},water:{gain:.3,send:.2}
    },
    leads:{keys:['keys',1,.62],nylon:['nylon',0,.85],flute:['flute',0,.74],bow:['bow',0,.7],bell:['bell',1,.55],echo:['bell',1,.35,0,'answer']},
    parts:{
      beat:drum([{kick:'8.....5...7.....',snare:'....7.......7..2',hat:'5.3.5.3.5.3.5.32'},{kick:'8.....5..67.....',snare:'....7..2....7...',hat:'5.3.5.325.3.5.3.'}],null,null,.8,{hold:0,kinds:{kick:'softkick',snare:'brush'},close:{kick:'7...............'}}),
      hats:drum([{hat:'4...3...4...3..2'}],null,null,.7),
      madal:drum(['d..n..t.g..n..t.','d..n.tt.g..n....'],null,MADAL,.6,{hold:0}),
      chords:{type:'chords',track:'keys',play:['s-----s-','s---s---'],level:.42,shape:[0,2,4,6],from:52,gap:.022,close:'s-------'},
      comp:{type:'arp',track:'nylon',play:['0.2.3.1.','0.23.1.2'],level:.5,shape:[0,2,4,6],from:52,ring:2.6},
      sub:{type:'bass',play:['0-----5-','0---0-1-'],level:.72,floor:31,close:'0-------'},
      pad:{type:'chords',play:['s-------'],level:.6,shape:[0,2,4,6],from:55}
    },
    forms:[
      [['I','chords pad',.66],['A','keys chords sub hats pad',.76],['A','nylon chords beat sub',.84],['B','flute chords beat sub pad echo',.92],['I','bell comp beat sub',.8],['A','bow chords madal beat sub pad',.88],['B','flute keys chords beat sub madal pad',.94],['I','nylon chords pad half',.62]],
      [['I','nylon pad',.66],['A','flute comp chords hats sub',.78],['B','keys chords beat sub pad',.88],['A','flute echo chords beat sub madal',.9],['I','nylon beat sub chords',.8],['B','bow keys chords beat sub pad',.94],['A','bell comp pad half',.62]]
    ]
  },
  // The upstairs hall is full. The neighbours have been invited, to be on the safe side.
  dance:{
    studio:{room:[1.4,.5],pump:.62},grid:8,loose:3,late:{bow:6,flute:6},close:1,tail:2.2,
    tracks:{
      saw:{gain:.62,pan:-.1,send:.24,most:9,duck:.6},stab:{kind:'saw',gain:.44,pan:.28,send:.26,most:9,duck:.9},sub:{gain:.95,most:2,duck:.9},pad:{gain:.4,send:.32,most:8,duck:1},
      bow:{kind:'sarangi',gain:.85,pan:-.12,send:.3},flute:{kind:'bansuri',gain:.8,pan:.16,send:.34},bell:{kind:'bellkey',gain:.42,pan:.36,send:.4},
      kick:{gain:1.1,send:.02,most:2},clap:{gain:.6,pan:.03,send:.28,most:2},hat:{gain:.36,pan:.25,send:.06,most:3},open:{gain:.36,pan:-.25,send:.1,most:2},snare:{gain:.5,send:.26,most:4},
      madal:{gain:.75,pan:-.28,send:.14,most:7},cym:{gain:.36,pan:.4,send:.4}
    },
    leads:{bow:['bow',0,.84],flute:['flute',1,.78],saw:['saw',0,.72],bell:['bell',1,.7],top:['saw',1,.36]},
    parts:{
      four:drum([{kick:'9.8.9.8.',clap:'..8...8.',open:'.6.6.6.6',hat:'3232323232323232'}],[{kick:'9.8.9...',clap:'..8...89',snare:'........5.6.7899'}],null,.9,{hold:0,close:{kick:'9.......'}}),
      kick:drum([{kick:'9.8.9.8.',hat:'4.4.4.4.'}],null,null,.85),
      rise:drum([{snare:'5.4.5.4.'},{snare:'5.4.5.4.'},{snare:'54545454'},{snare:'5555666677778899'}],null,null,.7,{hold:0}),
      madal:drum(['D.tTG.TtD.nTG.T.','DntTG.TtDtnTGtTt'],['D.tTG.TtBTBTBTBT'],MADAL,.72),
      break:drum(['D.tTG.T.'],['DntTBTBT'],MADAL,.8,{track:'madal'}),
      sub:{type:'bass',play:['.0.0.0.0','.0.0.0.8'],level:.85,floor:29,close:'0-------'},
      roll:{type:'bass',track:'sub',play:['.000.000.000.008'],level:.8,floor:29,close:'0-------'},
      stab:{type:'chords',play:['..s..s..','s..s..s.'],level:.5,shape:[0,2,4],from:57,ring:.55,gap:.002,close:'s-------'},
      arp:{type:'arp',track:'bell',play:['0213243541321021'],level:.5,ring:1.2},
      pad:{type:'chords',play:['s-------'],level:.7,shape:[0,2,4,7],from:55}
    },
    forms:[
      [['I','kick arp',.7],['A','bow kick pad sub',.8],['B','saw four madal sub stab',.97],['A','flute pad arp break',.72],['I','rise pad saw',.8],['B','saw bow four madal roll stab',1.02],['A','bow flute four sub stab',.92],['B','saw top four madal roll stab arp',1.03],['I','kick arp half',.7]],
      [['I','break flute',.7],['A','flute kick madal sub',.82],['B','bow four madal sub stab',.96],['I','pad arp bell',.68],['A','saw rise pad',.8],['B','saw bow four madal roll stab',1.03],['A','flute saw four madal sub stab',.95],['I','kick madal half',.72]]
    ]
  },

  // Music that follows the game. `from` says at which excitement (0 to 1) a player joins in.
  fight:{
    loop:true,studio:{room:[1.1,.5]},grid:8,loose:6,from:{plates:.55,ostinato:.35,bow:.6,horn:.8,other:.5},
    tracks:{dhime:{gain:1.1,send:.2,most:8},other:{gain:.7,pan:.4,send:.3,most:6},plates:{gain:.45,pan:-.35,send:.3,most:4},sub:{gain:.8,most:2},
      mute:{gain:.8,pan:-.3,send:.12,most:6},bow:{kind:'sarangi',gain:.75,pan:.15,send:.3},horn:{kind:'muhali',gain:.34,pan:-.1,send:.35}},
    leads:{bow:['bow',0,.8],horn:['horn',0,.8]},
    parts:{dhime:drum(['D..dS.d.','D..dS.Dd'],['DdSdDDSS'],DHIME,.9),other:drum(['..s.S.s.','.s.sS.ss'],['SsSsSSSS'],DHIME,.7),
      plates:drum(['X.......','X...c.c.'],null,PLATES,.7),sub:{type:'bass',play:['0--0--0-'],level:.7,floor:29},
      ostinato:{type:'arp',track:'mute',play:['0020102001201020'],level:.8,from:45,ring:.8}},
    forms:[[['A','dhime sub ostinato other plates bow',.9],['B','dhime sub ostinato other plates horn',.95]]]
  },
  chase:{
    loop:true,studio:{room:[.9,.5],pump:.3},grid:8,loose:5,from:{hat:.3,strum:.45,bow:.55,top:.8},
    tracks:{madal:{gain:.95,pan:-.12,send:.14,most:9},kick:{gain:.95,most:2},hat:{gain:.36,pan:.3,most:3},snare:{gain:.5,send:.2,most:3},bass:{gain:1,most:2},
      mute:{gain:.8,pan:.34,send:.1,most:6},tungna:{gain:.8,pan:-.36,send:.16},bow:{kind:'sarangi',gain:.8,pan:.1,send:.24},flute:{kind:'bansuri',gain:.7,pan:-.1,send:.3}},
    tremolo:['tungna'],leads:{bow:['bow',0,.8],top:['flute',1,.7],pluck:['tungna',0,.8]},
    parts:{madal:drum(['DntTGtTtDntTGtTT','DtnTGtTtDTnTGnTt'],['DTDTGTGTBTBTBTBT'],MADAL,.8),hat:drum([{hat:'6464646464646464',snare:'..6...6.',kick:'8.8.8.8.'}],null,null,.8),
      bass:{type:'bass',play:['00500050','00500081'],level:.85,floor:31},strum:{type:'chords',track:'mute',play:['d.dud.du'],level:.7,shape:[0,2,4],from:52,ring:.5}},
    forms:[[['A','madal bass hat strum pluck',.88],['B','madal bass hat strum bow top',.95]]]
  },
  // Wide and slow, with room for the wind.
  flight:{
    loop:true,rounds:2,tail:5,studio:{room:[3.4,.34]},grid:8,loose:14,late:{flute:20},from:{comp:.25,drums:.6,bow:.7},
    tracks:{pad:{gain:.6,send:.5,most:10},flute:{kind:'bansuri',gain:.75,pan:.14,send:.55},bow:{kind:'sarangi',gain:.5,pan:-.2,send:.5},tungna:{gain:.6,pan:-.35,send:.4},sub:{gain:.6,most:2},drum:{gain:.8,send:.4,most:4}},
    leads:{flute:['flute',1,.72],bow:['bow',0,.6]},
    parts:{pad:{type:'chords',play:['s-------'],level:.75,shape:[0,2,4,8],from:52},comp:{type:'arp',track:'tungna',play:['0.2.4.3.','0.3.1.4.'],level:.55,ring:2},
      sub:{type:'bass',play:['0-------'],level:.6,floor:31},drums:drum(['7.....4.','7...5...'],null,null,.7,{track:'drum',kinds:{drum:'dhime'}})},
    forms:[[['A','pad sub comp flute drums',.8],['I','pad sub comp',.7],['B','pad sub comp flute bow drums',.86],['I','pad sub comp drums',.72]]]
  },
  // A job is done: eight seconds of a small brass-free fanfare.
  done:{
    studio:{room:[1.4,.45]},grid:8,loose:6,close:1.05,tail:2.4,tremolo:['tungna'],
    tracks:{tungna:{gain:.85,pan:-.3,send:.2},flute:{kind:'bansuri',gain:.8,pan:.2,send:.3},bow:{kind:'sarangi',gain:.75,pan:-.1,send:.26},guitar:{gain:.6,pan:.35,send:.15,most:10},bass:{gain:.95,most:2},
      madal:{gain:1,send:.16,most:8},bells:{gain:.4,pan:.4,send:.4}},
    leads:{pluck:['tungna',1,.75],flute:['flute',1,.78],bow:['bow',0,.74]},
    parts:{madal:drum(['D.tTG.TT'],['DTTTBTBT'],MADAL,.9,{close:'B.......'}),bass:{type:'bass',play:['0-5-0-5-'],level:.8,close:'0-------'},strum:{type:'chords',track:'guitar',play:['d-dud-du'],level:.6,close:'d-------'},
      bells:drum(['7.......'],null,null,.8,{kinds:{bells:'small'},close:'9.......'})},
    forms:[[['A','pluck flute bow madal bass strum bells',.95]]]
  }
}
