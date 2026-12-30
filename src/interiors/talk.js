// What is sold, for how much, and what people say. Prices in rupees as on the wall of such a shop.
export const goods={
  chiya:[
    {name:'Milk tea',ne:'दूध चिया',price:25,heal:12,takes:8,cup:true,gift:true,say:'Hot, careful. The glass has no handle for a reason: it teaches patience.'},
    {name:'Black tea',ne:'कालो चिया',price:15,heal:8,takes:8,cup:true,say:'With a little pepper and lemon. Good for the throat in this dust.'},
    {name:'Sel roti',ne:'सेल रोटी',price:30,heal:14,takes:7,dish:'sel',say:'Made this morning. My mother-in-law says hers are rounder.'}],
  momo:[
    {name:'Buff momo, 10 pieces',ne:'बफ मःमः',price:150,heal:45,takes:10,dish:'momo',say:'Ten pieces. Count them before your friends arrive.'},
    {name:'Veg momo, 10 pieces',ne:'भेज मःमः',price:120,heal:38,takes:10,dish:'momo',say:'Cabbage, paneer and coriander. The achar is the hot one.'},
    {name:'Thakali khana set',ne:'थकाली खाना सेट',price:350,heal:80,takes:12,dish:'thali',say:'Dal, rice and greens are refilled until you give up.'},
    {name:'Milk tea',ne:'दूध चिया',price:30,heal:12,takes:8,cup:true,say:'Tea after momo, very good.'}],
  kirana:[
    {name:'Water, 1 litre',ne:'पानी',price:25,heal:10,sip:true,say:'Cold one from the fridge. Bring the bottle back if you pass again.'},
    {name:'Glucose biscuits',ne:'बिस्कुट',price:20,heal:8,sip:true,say:'Best with tea. Dip for two seconds, not three.'},
    {name:'Dry noodles, eaten raw',ne:'चाउचाउ',price:25,heal:12,sip:true,say:'Crush, add the masala, shake. You know how it goes.'}],
  home:[{name:'Tea with the family',ne:'चिया',price:0,heal:15,takes:8,cup:true,say:'Money? Put that away. A guest is a guest.'},
    {name:'Beaten rice and potatoes',ne:'चिउरा आलु',price:0,heal:35,takes:10,dish:'baji',say:'Chiura, alu and a little achar. Take more, you are thin.'}],
  lodge:[{name:'Tea on the room',ne:'चिया',price:30,heal:12,takes:8,cup:true,say:'Tea is on the table.'}]
}
export const names={chiya:'Sahuni',momo:'Sahuji',kirana:'Sahuji',craft:'Sahuji',mobile:'Bhai',home:'Aama',lodge:'Room'}
// Said on coming in, then one after the other on Talk.
export const hello={
  chiya:'Aunus, aunus! Sit anywhere the bench holds.',momo:'Namaste! Table by the wall is free.',kirana:'Namaste. What do you need?',
  craft:'Namaste. Look with your eyes first, then with your ears.',mobile:'Broken screen? Battery? Tell me the sad story.',home:'Come in, come in. Have you eaten?',lodge:'Your room for tonight. The key sticks, lift the door a little.'}
export const lines={
  chiya:['First pot at five thirty. The taxi drivers come before the sun does.','Milk went up again, tea did not. Do not tell my husband.','You want news? Sit. By the second glass you know everything.','That one has been reading the same page for an hour.'],
  momo:['The secret is cold water in the filling. Now you know, so tip well.','Friday evening you wait forty minutes here. People wait.','In Mustang my father cooked this on yak dung. Gas is easier.','Red achar is hot. The other red achar is hotter.'],
  kirana:['Credit today? See the sign. Credit tomorrow.','Rice, oil, salt, candles. The four corners of the house.','Children come with ten rupees and big plans.','When the power goes, I sell more candles than biscuits.'],
  craft:['This mandala took four months. The man who painted it now wears glasses.','A good bowl sings longer than the customer talks.','You start from the edge of the picture and walk to the middle. In your mind.','You want to bargain? Good, I was getting bored.'],
  mobile:['Water damage. It is always momo soup, they always say rain.','I can fix everything except the person who drops it.','Original screen, almost original, and very cheap. I tell people which is which.','Back it up. One day you will thank me.'],
  home:['Shoes stay by the stairs. The kitchen is the cleanest place in the house, so it is on top.','My grandfather built this wall. The earthquake asked twice, it stayed.','Baa pretends to read. He is listening.','On Saturday everyone comes. Then you will see what noise is.'],
  lodge:['Hot water from six to eight, if the sun was out.','The dogs stop at two. Usually.','Checkout is at noon, nobody checks.']
}
export const chat=(kind,n)=>lines[kind][n%lines[kind].length]
export const poor='That is more than you have. A job or a fare first, then come back.'
export const gift='No money on you? First glass is mine. The second one is yours.'
// Buys through `pay(cost)`, which says whether there was enough. `past` remembers the one free tea.
export function spend(item,pay,past){
  if(!item.price||pay(item.price))return 'paid'
  if(item.gift&&!past.gift){past.gift=true;return 'gift'}
  return 'short'
}
