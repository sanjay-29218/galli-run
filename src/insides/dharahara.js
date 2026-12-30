// One turn rises two storeys. Slots 0–3 of each flight are the landing.
// Use the very same angular cuts for the mesh, the rails and the walk.
import {inside} from './kit.js'
export const X=312.53,Z=604.30,BASE=2.38,DECK=62.38,ARC=Math.PI/24
export const polar=(i,r)=>[X+r*Math.sin(i*ARC),Z-r*Math.cos(i*ARC)]
export const slot=(x,z)=>(48+Math.atan2(x-X,Z-z)/ARC)%48
export const tread=i=>BASE+3*Math.floor(i/24)+.15*Math.max(0,i%24-3)
export const radial=(x,z)=>Math.hypot(x-X,z-Z)
export const glasses=[0,12,24,36]
export const tower=inside('Dharahara',X,Z,0,8)
const k=tower
k.open(0,0)
k.room(0,0,14.6,14.6,7.4)
k.ground((u,v,y=0)=>{
  const r=Math.hypot(u,v)
  if(r>7.6)return null
  if(r>4.55)return y>DECK-2?DECK:BASE
  const i=Math.floor(slot(X+u,Z+v)),h=tread(i)
  // At the two ends, the hall extends under the second half turn and
  // the upper lobby extends over the penultimate flight.
  if(i>=24&&y<BASE+1.4)return BASE
  if(i<24&&y>DECK-1.4)return DECK
  return Math.min(DECK,Math.max(BASE,h+6*Math.round((y-h)/6)))
})
const ring=(r,i,j,enabled)=>{
  for(;i<j;i+=2){
    const poly=[polar(i,r),polar(i+2,r),polar(i+2,r+.24),polar(i,r+.24)]
    poly.enabled=enabled;k.solids.push(poly)
  }
}
k.solids.push(Array.from({length:24},(_,i)=>polar(i*2,2.08)))
ring(7.18,2,46,y=>y<BASE+2)
ring(4.5,4,24,y=>y<DECK-1)
ring(4.5,24,48,y=>y>BASE+1&&y<DECK-1)
ring(4.5,0,4,y=>y>BASE+1&&y<DECK-1)
// Stops at both ends of the stairwell. The last flight remains open from the lobby.
k.wall(0,3.24,.14,2.54);k.solids.at(-1).enabled=y=>y<BASE+1||y>DECK-1
for(const [i,j] of [[4,8],[12,16],[20,48]])ring(4.73,i,j,y=>y>=DECK-1)
ring(7.26,0,48,y=>y>=DECK-1)
k.wall(-3.48,-4.04,2.2,.76);k.solids.at(-1).enabled=y=>y<BASE+2
k.person(-3.48,-3.12,-3.48,-6,'talk',{night:true,kind:'F05',level:BASE})
k.act('ticket',-3.48,-4.69,BASE,'Free ticket · टिकट','नमस्ते! टिकट निःशुल्क छ। माथिबाट सहर हेर्नुहोस्।\nWelcome! Your ticket is free. Enjoy the view from the top.',2.25)
for(const y of [BASE,DECK]){
  const a=k.act('lift',.55,-2.85,y,y===BASE?'Lift to floor 20 · लिफ्ट':'Lift to ground · भुइँतला','',1.65)
  a.trip={from:y,to:y===BASE?DECK:BASE,door:polar(2,3.25),cab:polar(2,1.3),heading:2*ARC}
}
for(const i of glasses){
  const [x,z]=polar(i,6.8)
  const a=k.act('glasses',x-X,z-Z,DECK,'Viewing glasses · दूरबिन','',1.65)
  a.heading=i*ARC
}
for(const [i,type,kind] of [[6,'point','M03'],[18,'photo','F03'],[32,'selfie','F05'],[41,'photo','M02']]){
  const [x,z]=polar(i,6.51),[u,v]=polar(i,type==='selfie'?3:8)
  k.person(x-X,z-Z,u-X,v-Z,type,{kind,level:DECK,night:i!==41})
}
for(const visitor of k.visitors)visitor.fixed=true
// A save during a ride resumes on the nearer landing. Clamp stale locations
// to the stair, never to the side of the shaft or outside the gallery.
k.restore=(x,z,y)=>{
  const r=radial(x,z)
  if(r<2.3)return {at:polar(2,3.25),y:y>(BASE+DECK)/2?DECK:BASE}
  const at=y>BASE+1&&y<DECK-1?polar(slot(x,z),3.3):[x,z]
  return {at,y:k.floor(...at,y)??BASE}
}
