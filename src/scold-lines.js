// What people say when they are walked into. `ne` is shown and spoken, `en` is the small line under it.
// who: m man, f woman, c child, k monk. The recordings are in assets/runtime/voices.*,
// named id + '-' + voice; a line without one is only shown.
// mood: bump (brushed), hard (knocked), angry (again and again), scared (backs off), crowd (someone watching).
export const LINES=[
  {id:'look',who:'mf',mood:'bump',ne:'ए! देखेर हिँड्नुस् न!',en:'Hey! Watch where you walk!'},
  {id:'eyes',who:'mf',mood:'bump',ne:'आँखा छैन?',en:'No eyes?'},
  {id:'slow',who:'mf',mood:'bump',ne:'बिस्तारै हिँड्नुस् न!',en:'Walk slowly, will you!'},
  {id:'push',who:'mf',mood:'bump',ne:'के हो यो? किन धकेलेको?',en:'What is this? Why push?'},
  {id:'ouch',who:'mf',mood:'hard',ne:'ऐया!',en:'Ouch!'},
  {id:'mad',who:'mf',mood:'hard',ne:'पागल हो कि क्या हो?',en:'Are you mad or what?'},
  {id:'donkey',who:'mf',mood:'hard',ne:'गधा! देख्दैनस्?',en:'Donkey! Can’t you see?'},
  {id:'owl',who:'mf',mood:'hard',ne:'उल्लु कहीँको!',en:'You owl! (fool)'},
  {id:'jatha',who:'mf',mood:'hard',ne:'ओई जाठा!',en:'Oi, you jerk!'},
  {id:'shame',who:'mf',mood:'hard',ne:'लाज लाग्दैन?',en:'Have you no shame?'},
  {id:'again',who:'m',mood:'angry',ne:'फेरि धकेल् त, हेरौँ!',en:'Push me again, let’s see!'},
  {id:'beating',who:'mf',mood:'angry',ne:'पिटाइ खान मन छ?',en:'Do you want a beating?'},
  {id:'wait',who:'mf',mood:'angry',ne:'पख् तँलाई!',en:'Just you wait!'},
  {id:'enough',who:'mf',mood:'angry',ne:'अब त अति भयो!',en:'Now that is too much!'},
  {id:'leave',who:'mf',mood:'scared',ne:'छोड्दिनुस् न!',en:'Leave me alone, please!'},
  {id:'police',who:'mf',mood:'scared',ne:'पुलिस बोलाऊँ?',en:'Shall I call the police?'},
  {id:'what',who:'mf',mood:'crowd',ne:'के भयो? के भयो?',en:'What happened?'},
  {id:'aama',who:'c',mood:'bump',ne:'ऐया! आमा!',en:'Ow! Mummy!'},
  {id:'calm',who:'k',mood:'bump',ne:'बिस्तारै, बाबु।',en:'Gently, child.'}
]
