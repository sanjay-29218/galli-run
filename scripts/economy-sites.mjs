// Where money can be spent: mapped petrol pumps, motorcycle workshops, tailors and tea shops, and
// the lanes the homes stand in. Every place is a point at the edge of a connected street.
//   node scripts/economy-sites.mjs                          Kathmandu, from this checkout
//   node scripts/economy-sites.mjs <checkout with Pokhara>  Pokhara (its data lies in data/pokhara)
// Writes that city's part of src/economy/sites.js and leaves the other one alone.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {inflateSync} from 'fflate'
const out=new URL('../src/economy/sites.js',import.meta.url),here=new URL('..',import.meta.url).pathname
const root=(process.argv[2]??here).replace(/\/?$/,'/'),city=process.argv[2]?'pokhara':'kathmandu'
if(city==='pokhara'){globalThis.POKHARA=true;process.chdir(root)}
const load=path=>import(pathToFileURL(root+path))
const {decode}=await load('src/valley.js'),{cityIndex}=await load('src/spatial.js')
const {network,field}=await load('src/navigation.js'),{within,margin}=await load('src/survey.js')
const {places}=await load(city==='pokhara'?'src/pokhara/places.js':'src/places/index.js').then(m=>({places:m.places??m.default??[]}))
const {extras}=city==='pokhara'?{}:await load('src/landmarks/index.js')
const data=decode(readFileSync(root+(city==='pokhara'?'data/pokhara/valley.bin':'data/valley.bin')))
if(extras)data.add(extras)
const index=cityIndex(data,places),connected=field(network(data.nodes,data.roads,within(data)),data.stops[0]).cost
// The names on the shop fronts, in the format of src/shop-data.js.
const {packed}=await load(city==='pokhara'?'data/pokhara/shop-map.js':'src/shop-map.js')
const bytes=inflateSync(Buffer.from(packed,'base64')),names=[]
let at=0
const read=()=>{let n=0,k=1,b;do{b=bytes[at++];n+=(b&127)*k;k*=128}while(b&128);return n}
for(let n=0;at<bytes.length;){
  n+=read();read();read()
  const trade=bytes[at++]&15,start=at
  at=bytes.indexOf(0,start)+1
  names.push([n,trade,new TextDecoder().decode(bytes.subarray(start,at-1))])
}
const middle=n=>{
  const p=data.xy.subarray(data.start[n]*2,data.start[n+1]*2)
  let x=0,z=0
  for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}
  // Outlines are in decimetres.
  return [x/p.length/5,z/p.length/5]
}
const round=v=>Math.round(v*10)/10
// The edge of the closest street on the side of the shop, with room to stand and, for vehicles, to stop.
function kerb([x,z],width,reach=70){
  let hit=null
  // Only the 64 m tiles within reach: index.closest() would go on across the whole city.
  for(let i=Math.floor((x-reach)/64);i<=Math.floor((x+reach)/64);i++)for(let j=Math.floor((z-reach)/64);j<=Math.floor((z+reach)/64);j++)
    for(const l of index.lanesIn(i,j)){
      if(!(l.k>=1&&l.w>=width&&Number.isFinite(connected[l.from])))continue
      const t=Math.max(0,Math.min(1,((x-l.a[0])*l.dx+(z-l.a[1])*l.dz)/(l.d2||1)))
      const d=Math.hypot(x-l.a[0]-l.dx*t,z-l.a[1]-l.dz*t)
      if(d<=(hit?.d??reach))hit={lane:l,t,d}
    }
  if(!hit)return null
  const {lane:l,t}=hit,len=Math.sqrt(l.d2),nx=-l.dz/len,nz=l.dx/len
  const cx=l.a[0]+l.dx*t,cz=l.a[1]+l.dz*t,side=Math.sign((x-cx)*nx+(z-cz)*nz)||1
  for(const s of [side,-side])for(let off=l.w*.5-.7;off>0;off-=.4){
    const p=[cx+nx*off*s,cz+nz*off*s]
    if(margin(data,...p)>40&&!index.inside(...p,.7)&&!index.wet(...p)){
      // Facing along the traffic of that side: keep left.
      const h=Math.atan2(l.dx,-l.dz),right=-Math.cos(h)*nx*s-Math.sin(h)*nz*s<0
      return [round(p[0]),round(p[1]),Math.round((right?h+Math.PI:h)*100)/100,l.name||'']
    }
  }
  return null
}
function choose(list,width,apart,most){
  const kept=[]
  for(const p of list){
    const k=kerb(p,width)
    if(k&&kept.length<most&&kept.every(q=>Math.hypot(q[0]-k[0],q[1]-k[1])>apart))kept.push(k)
  }
  return kept
}
const like=(pattern,trades)=>names.filter(([n,t,s])=>pattern.test(s)&&(!trades||trades.includes(t))).map(([n])=>middle(n))
const centre=city==='pokhara'?[900,-1600]:[318,-151]
const near=list=>list.sort((a,b)=>Math.hypot(a[0]-centre[0],a[1]-centre[1])-Math.hypot(b[0]-centre[0],b[1]-centre[1]))
let fuel=like(/./,[12])
if(existsSync(root+'data/pokhara/services.js')&&city==='pokhara')fuel=(await load('data/pokhara/services.js')).services.filter(s=>s[0]==='fuel').map(s=>[s[1],s[2]])
// Homes: [id, close to]. The lane's name becomes the address.
const homes=city==='pokhara'?[['room',[1700,-2900]],['flat',[-250,150]],['house',[600,-6400]]]:[['room',[250,-100]],['flat',[2350,1600]],['house',[-3000,3050]]]
const result={
  pumps:choose(near(fuel),4,120,60),
  workshops:choose(near(like(/motor ?cy?cle? (work|repair)|bike.*(repair|workshop)|auto ?(work|repair)|मोटरसाइकल/i)),3.4,650,30),
  tailors:choose(near(like(/tailor|suiting|टेलर|सुचिकार/i,[10])),2.6,420,45),
  tea:choose(near(like(/chiya|tea (shop|house)|चिया/i)),2.6,1500,3),
  homes:homes.map(([id,p])=>{
    const door=kerb(p,id==='room'?1.8:3,400),park=[],used=[]
    for(let r=0;r<260&&park.length<4;r+=6)for(let a=0;a<6.28&&park.length<4;a+=.7){
      const q=kerb([door[0]+Math.sin(a)*r,door[1]+Math.cos(a)*r],id==='room'?3.2:4.6,20)
      if(q&&used.every(u=>Math.hypot(u[0]-q[0],u[1]-q[1])>7)){used.push(q);park.push(q.slice(0,3))}
    }
    return {id,at:door,park}
  })
}
const before=existsSync(out)?(await import(out)).sites:{}
const sites={...before,[city]:result}
const text=o=>JSON.stringify(o).replaceAll('],[','],\n    [')
writeFileSync(out,'// OpenStreetMap contributors, ODbL. Generated by scripts/economy-sites.mjs: [x, z, heading, street].\nexport const sites={\n'+
  ['kathmandu','pokhara'].filter(c=>sites[c]).map(c=>`  ${c}:{\n`+Object.entries(sites[c]).map(([k,v])=>`    ${k}:${text(v)}`).join(',\n')+'\n  }').join(',\n')+'\n}\n')
const probe=names.find(([,,s])=>/Stupa Tea|Taleju Petrol/.test(s));if(probe)console.log(probe[2],middle(probe[0]).map(Math.round))
console.log(city,Object.entries(result).map(([k,v])=>k+' '+v.length).join(', '))
for(const h of result.homes)console.log(h.id,h.at.join(' '),'· parking',h.park.map(p=>Math.round(Math.hypot(p[0]-h.at[0],p[1]-h.at[1]))+' m').join(', '))
