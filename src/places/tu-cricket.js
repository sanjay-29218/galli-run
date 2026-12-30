import {frame} from './ktm-craft.js'
import {civic} from './civic.js'
import {withStatues} from '../statues.js'

// OSM pitch 200250965. Bearings clockwise from the Pavilion End.
// Keep this small plan in the collision index. The mesh generator arrives with civic.
export const centre=[-1846,3114],ground=frame(...centre)
const rad=Math.PI/180,solids=[],trees=[],parked=[],visitors=[]
const local=(x,z,a=0)=>frame(...ground(x,z),a)
function block(p,x,z,w,d){
  solids.push([p(x-w/2,z-d/2),p(x+w/2,z-d/2),p(x+w/2,z+d/2),p(x-w/2,z+d/2)])
}
const arcs=[[197,12],[111,4]],half=5*rad,front=73,run=.89,rise=.28,rows=24,aisle=1.65
export const depth=j=>front+j*run+(j>=12?aisle:0),back=depth(rows),bays=[]
for(const [start,n] of arcs)for(let i=0;i<n;i++){
  const a=(start+i*10+5)*rad,f=local(0,0,a)
  // x spans [-1,1] across the chord, r is the radius at its ends.
  const p=(x,r)=>f(x*r*Math.sin(half),-r*Math.cos(half))
  const bay={a,p,i,first:i===0,last:i===n-1}
  bays.push(bay)
  solids.push([p(-1,back-.025),p(1,back-.025),p(1,back+.1),p(-1,back+.1)])
  for(const k of [-1,1])if(k<0?bay.first:bay.last)
    solids.push([p(k,front),p(k*.986,front),p(k*.986,back),p(k,back)])
}
export function seat(bay,j,k){
  const r=depth(j)+.51,n=2*Math.floor((r*Math.sin(half)-.87)/.52)
  const x=(2*(k+.5)/n-1)*.87
  return {at:bay.p(x,r),y:(j+1)*rise,yaw:bay.a+Math.PI,n,x}
}
function terrace(x,z){
  const dx=x-centre[0],dz=z-centre[1],d=dx*dx+dz*dz
  if(d<5200||d>back*back)return
  const angle=(Math.atan2(dx,-dz)/rad+360)%360
  let base=0
  for(const [start,n] of arcs){
    const i=Math.floor((angle-start)/10)
    if(i>=0&&i<n){
      const bay=bays[base+i],r=(dx*Math.sin(bay.a)-dz*Math.cos(bay.a))/Math.cos(half)
      if(r<front||r>=back)return
      const j=r>=depth(12)?Math.floor((r-front-aisle)/run):Math.min(11,Math.floor((r-front)/run))
      return {bay,r,j}
    }
    base+=n
  }
}
// Sit only on a chair, never on a radial stair or in the cross aisle.
export function chair(x,z){
  const t=terrace(x,z)
  if(!t||t.r>depth(t.j)+run)return
  const {bay,j,r}=t,n=seat(bay,j,0).n
  const u=((x-centre[0])*Math.cos(bay.a)+(z-centre[1])*Math.sin(bay.a))/(r*Math.sin(half))
  const k=Math.floor((u/.87+1)*n/2)
  return k>=0&&k<n?seat(bay,j,k):null
}
const banks=[[-15,12],[23,21]]
function bank(x,z){
  if(z<72||z>102)return 0
  for(const [u,w] of banks)if(Math.abs(x-u)<w/2)return Math.max(0,Math.min((z-72)*.16,(102-z)*.2,(w/2-Math.abs(x-u))*.32,2))
  return 0
}
function floor(x,z){
  const t=terrace(x,z)
  if(t)return (t.j+1)*rise
  const v=bank(x-centre[0],z-centre[1])
  if(v)return v
  return (x-centre[0])**2+(z-centre[1])**2<72**2?.095:null
}
const masts=[[-130,1,60],[136,-9,60],[-63,-107,45],[65,-111,45],[-61,110,45],[66,110,45]]
for(const [x,z] of masts)block(ground,x,z,2.4,2.4)
export const buildings=[
  [local(-44,-68,-.58),15.6,12,7.2],[local(-21,-88,-.16),17,8,5.9],
  [local(24,-76,.39),20,9,6.6],[local(73,-9,1.47),14,5,6.7],
  [local(6,86,Math.PI-.08),9.4,8,10.4]
]
for(const [p,w,d] of buildings)block(p,0,0,w,d)
const screens=[local(0,-71),local(-1,71,Math.PI)]
for(const p of screens)block(p,0,0,21,.63)
const gallery=[36,47,58,69].map(a=>local(79*Math.sin(a*rad),-79*Math.cos(a*rad),a*rad))
for(const p of gallery)block(p,0,0,14.9,7.4)
const nets=local(108,-53,-.64)
block(nets,0,0,15,46)
for(const x of [-22,-17,-12,-7])block(nets,x,-1,.12,32)
block(nets,-14.5,-17,15,.12)
const gate=local(1,-116,Math.PI),side=local(-114,-43,1.95)
for(const p of [gate,side]){
  for(const k of [-1,1]){
    block(p,k*4.6,0,.76,1.15)
    block(p,k*8,0,5.8,4.2)
  }
  for(const x of [-7,6])visitors.push({x:p(x,3)[0],z:p(x,3)[1],type:'listen',yaw:p.a,night:true})
}
// Short steel wings end before the campus drive and the path to the nets.
const wings=[[gate,-1,9],[gate,1,23],[side,-1,14],[side,1,16]]
for(const [p,k,len] of wings)block(p,k*(10.9+len/2),0,len,.24)
const lot=local(45,-106,.32)
for(const i of [0,1,3,4,6,7,9])parked.push([['hatch','sedan','suv'][i%3],...lot((i-4.5)*3,3),lot.a,i+42])
for(let i=0;i<74;i++){
  const a=i*2.4,r=113+15*Math.sin(i*3.7),x=r*Math.sin(a),z=r*Math.cos(a)
  if(z< -135-.27*x||z< -70&&x> -55||x>72&&z<30||x< -70&&z>65||
    x< -86&&z< -25&&z> -72||Math.abs(x)<12&&z>0||r<101||masts.some(([u,v])=>Math.hypot(x-u,z-v)<4))continue
  trees.push([...ground(x,z),['silkoak','pipal','camphor','eucalyptus'][i%4],.87+.24*Math.cos(i*5)])
}
for(const [x,z] of [[-44,-116],[-34,-121],[-26,-125],[-13,-130],[12,-131],[22,-124],[22,-107],[27,-98],[47,-126],[-42,-101],[-53,-91]])
  trees.push([...ground(x,z),x%3?'camphor':'pipal',.93+.17*Math.sin(z)])
for(const x of [-34,-24,-17,17,25,33])trees.push([...ground(x,96),x<0?'silkoak':'camphor',1.12,bank(x,96)])
const plan={ground,local,bays,seat,depth,rise,run,back,rows,masts,buildings,gallery,screens,nets,gate,side,lot,bank,banks,wings}
const clear=(x,z,r=0)=>(x-centre[0])**2+(z-centre[1])**2<(130+r)**2
export const tuCricket={
  name:'TU International Cricket Ground, Kirtipur',ne:'त्रिवि अन्तर्राष्ट्रिय क्रिकेट मैदान, कीर्तिपुर',group:'sight',icon:'stadium',
  fact:'Kirtipur hosted its first international tournament in 1998. Six new floodlight towers brought night cricket here in 2025.',
  at:centre,radius:142,far:960,solids,trees,visitors,parked,floor,noStreetProps:clear,noTrees:clear,noPoles:clear,
  ids:[780488423,780488424,1164099143,1164099146,1164099147,1164099148,1164099149],
  stops:[[...gate(0,6),'Pavilion gate'],[...side(0,7),'West gate'],[...ground(-12,65),'Chobhar End']],
  draw:withStatues((b,near)=>civic.cricketGround(b,near,plan),60000)
}
