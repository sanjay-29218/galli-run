// Three trekking days on footpaths that are on the map. No clock: one walks, rests, drinks tea and hears
// what a guide would tell. `up` is the height above the lake in metres, for the breath and the display.
import {bearing} from './chapters.js'
export const shelf='Trekking days'
const fishtail=[-1875,-31630]
export function treks({job,stop,places}){
  const door=(name,n=0)=>places.find(p=>p.name===name).stops[n].slice(0,2)
  const list=[]
  const walk=(at,up,instruction,line,extra)=>stop(at,instruction,6,{up,line:line&&'Captain Tek · '+line,...extra})
  const tea=(at,up,instruction,line)=>walk(at,up,instruction,line,{slow:.8,hold:3,rest:true})
  const view=(at,up,instruction,line)=>walk(at,up,instruction,line,{slow:.65,hold:2,photo:true,rest:true,heading:bearing(at,fishtail)})
  function add(id,title,place,blurb,up,at,steps,extra){
    list.push(job('trek-'+id,'walk',title,place,blurb,null,at,steps,
      {saga:true,trek:true,any:true,shelf,part:'Day '+(list.length+1),speaker:'Captain Tek',up,heading:bearing(at,steps[0].at),hour:extra.light[0],...extra}))
  }
  add('stairs','Sarangkot before the sun','Above Khapaudi','2.7 km of steps and lanes, 600 m up. We start in the dark and arrive with the light.',154,[-1510.6,-2311.4],[
    walk([-1506.3,-2439],220,'Follow the steps uphill','Small steps, same speed. Who sprints now sits down later.'),
    walk([-1568,-2527.2],240,'Through the terraces','These terraces carry rice in the monsoon and millet after it. The walls are repaired by hand, every year.'),
    tea([-1501.6,-2722.8],285,'Tea at the first houses · stand still','Two cups. In the hills nobody asks whether you want sugar.'),
    walk([-1507.1,-2881.4],356,'Up the long flight','A doko hangs from the forehead, on a strap called namlo. The neck does the work, the hands stay free.'),
    walk([-1546.5,-3183.1],449,'On through the trees','Hear that? A barbet. It will say the same thing until June.'),
    tea([-1661.3,-3331.7],522,'Rest at the chautari · stand still','A stone bench under a tree, at the height of a load. Somebody built it so that a stranger could put down his basket.'),
    walk([-1810.2,-3511.7],613,'Steep again','Halfway in the legs. Nearly there in the head.'),
    walk([-1957.7,-3710.3],682,'Past the jeep road','The others come up by jeep. We don’t say anything. We only breathe loudly.'),
    walk([-1974.2,-3946.1],752,'The last steps','Stay on the steps. The edge is soft after rain.'),
    view(door('Sarangkot View Tower',1),757,'Stand still and face the Fishtail','Dhaulagiri far left, 8,167 metres. Then the Annapurnas. The first of them was climbed in 1950, before anybody had climbed Everest.')
  ],{light:[4.7,6.2],scene:[
    ['Captain Tek','Trekking day one. Water? Laces? Good. The stars are still on, so talk softly.'],
    ['Captain Tek','You walk, I tell. When you’re out of breath, stop. The mountain has never left early.']
  ],ending:'“That was a hill. The Himalaya begins behind it.”'})
  add('forest','Through the Queen’s Forest','Raniban','2.8 km through Raniban to the World Peace Pagoda. Shade, leaves, and suddenly the lake.',78,[-228.3,1424.6],[
    walk([-390.3,1518.8],86,'Into the forest','Raniban, the Queen’s Forest. Mostly chilaune and katus. Remember the names, there’s no exam.'),
    walk([-629.4,1278],107,'Follow the foot track','Quiet feet. The forest hears you long before you hear it.'),
    tea([-809.3,1225.1],123,'A rest under the trees · stand still','Drink. If something itches, it’s a leech, and it’s only after the rain. A pinch of salt, no shouting.'),
    walk([-1171.3,1182.7],139,'On along the ridge','Phewa is down there on the right. Long ago it was a good deal bigger. The rivers bring soil and the lake gets smaller.'),
    walk([-1479.7,957.5],187,'The path climbs','People from Anadu carry grass home along here. Whoever carries has the right of way.'),
    tea([-1748.8,863.9],241,'Tea with a view · stand still','Milk tea, and the biscuit that every tea house in Nepal has.'),
    walk([-2094.8,1037.9],238,'Towards the white dome','You see it, you lose it, you see it again. That’s the forest having fun.'),
    walk([-2271.3,971.4],296,'Up to the gate','Shoes off on the terraces, and quiet, please. People sit here to think.'),
    walk(door('World Peace Pagoda'),293,'Stand before the stupa','Monks of Nipponzan Myohoji, a Japanese order, built it with the villagers. Begun in 1973, stopped, torn down, begun again, finished in 1999.',{slow:1,hold:2,rest:true})
  ],{light:[14.2,17.6],scene:[
    ['Captain Tek','Trekking day two. No snow, no heroes. A forest, and at the end of it peace.'],
    ['Captain Tek','The marks on the trees show the path. If you see no marks, you see me.']
  ],ending:'“Twenty-two years a soldier, and this is the one I like best.”'})
  add('gorge','The river under the town','Ramghat','4 km along the Seti. The river that cuts through Pokhara, and hardly anybody sees it.',68,[2300,-1012],[
    walk([2290.7,-1127.4],74,'Leave Ramghat by the river lane','Ramghat. Families bring their dead here. We walk past slowly and don’t take pictures.'),
    walk(door('Mahendra Pul'),84,'To Mahendra Pul · listen over the rail','In some places the gorge is only a few steps wide and deeper than a ten-storey house. So one hears the Seti first.',{slow:1.4,hold:2}),
    walk([2199.6,-1751.8],94,'North through the bazaar','Seti means white. It’s the stone it carries, ground fine as flour.'),
    walk([1889.5,-2151.7],107,'On to the old town','Ground like this is gravel stuck together, from huge floods centuries ago. The river simply cut it like cake.'),
    tea(door('Old Bazaar · Bhimsen Tole'),112,'Tea in Bhimsen Tole · stand still','Newar traders from the Kathmandu Valley settled here. Salt came down from Tibet by mule, cloth went up.'),
    walk([1696,-2759.3],125,'Up the stone street','Look at the windows. Brick below, carved wood above, and a satellite dish on top.'),
    walk([1840.8,-3308.5],128,'Back towards the river','Do you hear it? No? Then we’re not close enough.'),
    tea(door('Prithvi Narayan Campus',1),117,'By the butterfly museum · stand still','The campus keeps a collection of butterflies. More kinds than I have relatives, and that says something.'),
    walk([2070.1,-3597.7],123,'Along the edge of the gorge','Three metres from the edge, always. The grass hangs over.'),
    walk(door('K.I. Singh Pul'),127,'Into the gorge park',"There. White water, far down in the dark, under a whole town that’s busy with other things.",{slow:1,hold:2.5,rest:true})
  ],{light:[8.2,11.4],scene:[
    ['Captain Tek','Trekking day three. The flat one, says everybody. Wait till you look over the rail.'],
    ['Captain Tek','The Seti comes from below Machhapuchhre. When it reaches the town it goes underneath.']
  ],ending:'“Now you know what’s under the traffic.”'})
  return list
}
