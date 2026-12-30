// Stable mixed-radix digits. The wardrobe bought with rupees has its own nine bits.
// Keep the first two rig ids on the wire for older rooms and pages.
export const fields={skin:5,hair:4,tint:4,face:3,eyes:3,build:3,height:3,top:2,coat:6,trousers:4,shoes:3,glasses:3,cap:2,bag:2,tika:2,detail:3}
export const combinations=Object.values(fields).reduce((n,v)=>n*v,1)
export const validStyle=n=>Number.isInteger(n)&&n>=0&&n<combinations
export function encodeStyle(values){
  let n=0,unit=1
  for(const [name,size] of Object.entries(fields)){
    const x=values[name]
    if(!Number.isInteger(x)||x<0||x>=size)throw RangeError(name)
    n+=unit*x;unit*=size
  }
  return n
}
export function decodeStyle(n){
  if(!validStyle(n))throw RangeError('style')
  const result={}
  for(const [key,size] of Object.entries(fields)){result[key]=n%size;n=Math.floor(n/size)}
  return result
}
export function defaults(id){
  const woman=id==='heroHood'
  return {...decodeStyle(0),skin:2,height:1,build:1,coat:woman?2:1,bag:0,detail:1}
}
export function migrate(s){
  const old=s?.character
  const id=old==='heroHood'?'heroHood':'hero'
  const avatars={}
  for(const key of ['hero','heroHood']){
    const code=s?.avatars?.[key],p=defaults(key)
    if(!s?.avatars&&old&&key===id){
      if(old==='heroDenim'||old==='heroHood')p.coat=1
      if(old==='hero')p.coat=0
      if(['hero','heroDenim','heroHood'].includes(old))p.bag=1
    }
    avatars[key]=validStyle(code)?code:encodeStyle(p)
  }
  return {character:id,avatars}
}
export function saved(){
  try{return migrate(JSON.parse(localStorage.getItem('galli-settings')))}catch{return migrate()}
}
// Five ASCII bytes in an occasional JSON control message. Never pad movement frames.
const digits='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
// Bit 29 selects the rig, leaving the existing look id for older clients.
const woman=1<<29
export const wireRig=s=>digits.indexOf(s[0])>=32?'heroHood':'hero'
export function toWire(n,id){
  if(!validStyle(n))return null
  if(id==='heroHood')n+=woman
  let s=''
  for(let i=0;i<5;i++){s=digits[n%64]+s;n=Math.floor(n/64)}
  return s
}
export function fromWire(s){
  if(typeof s!=='string'||s.length!==5)return
  let n=0
  for(const c of s){
    const v=digits.indexOf(c)
    if(v<0)return
    n=n*64+v
  }
  if(n>=woman)n-=woman
  if(validStyle(n))return n
}
