export const W=384,H=96
const paints=['80342b fff0c4 eabe69','f6f3da 005541 00834c','e9f5ef 164e78 008885','113c76 fffcef f7ad38',
  'a92219 ffe487 f6ac27','532d20 fff0ca d39049','202850 fde7ae d6ac58','204467 fffff4 8dbabc',
  'f9eac7 7e1522 153a65','113957 effffe 2bccdb','72274c fff1d9 eaa493','17533a fff5cf f3bd31',
  '174780 fff4cc eab834','f0ddad 802826 176768','353433 f7dfa8 db913c','145669 fffbea f6ad37']
const palette=(k,start)=>k===10?[10,13,14,10][start%4]:k||[0,13,14,15][start%4]
// Keep the same fascia colour outside the sign worker's small active radius.
export const signColour=({k,start})=>parseInt(paints[palette(k,start)],16)
export function paint(c,{name,k,start}){
  const [bg,ink,trim]=paints[palette(k,start)].split(' ').map(v=>'#'+v)
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  rect(0,0,W,H,'#362e29');rect(2,2,380,92,bg)
  rect(5,5,374,2,trim);rect(5,86,374,5,trim)
  const icon=[1,2,6,9,10].includes(k),mid=icon?224:192,w=icon?294:354
  if(icon){
    rect(66,14,2,64,trim)
    if(k<=2){rect(26,22,16,48,'#00834c');rect(10,38,48,16,'#00834c')}
    if(k===9){rect(17,17,34,58,trim);rect(20,22,28,41,bg);rect(31,67,6,4,bg)}
    if(k===6||k===10){
      c.fillStyle=trim;c.font='800 56px Barlow';c.textAlign='center'
      c.fillText(k===6?'H':'✂',34,66,46)
      if(k===6)for(let i=0;i<3;i++)rect(20+12*i,73,5,4,trim)
    }
  }
  const line=(s,y,size,color)=>{
    c.textAlign='center';c.fillStyle=color
    c.font=/[\u0900-\u097f]/.test(s)?size*.86+'px Yatra,sans-serif':'800 '+size+'px Barlow,sans-serif'
    c.fillText(s,mid,y,w)
  }
  let [a,b]=name.split('|')
  if(!b&&a.length>22&&a.includes(' ')){
    const cut=a.lastIndexOf(' ',Math.ceil(a.length*.65))
    if(cut>a.length*.26){b=a.slice(cut+1);a=a.slice(0,cut)}
  }
  if(b){
    line(a,44,42,ink)
    rect(mid-w/2,51,w,31,ink);line(b,76,29,bg)
  }else line(a,67,59,ink)
  const gloss=c.createLinearGradient(0,0,0,H)
  gloss.addColorStop(0,'#0003');gloss.addColorStop(.25,'#fff1');gloss.addColorStop(1,'#0001')
  rect(0,0,W,H,gloss)
}
