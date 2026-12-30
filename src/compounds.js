import {reserved} from './land-reserve.js'
import {inflateSync} from 'fflate'
import {compounds} from './land-map.js'
import {plotSolids,plotDress,plotted,onPlot} from './plots.js'
import {kilnSolids} from './land-kiln.js'
import {card} from './crops.js'
import {mix} from './houses-plan.js'

// A plot is stored as centre, rotation, half extents and finish. Both the
// collision index and the city mesh use exactly these five runs and two posts.
const tiles=new Map(),yards=new Map()
let rows=null
function ensure(){
  if(rows)return
  const raw=compounds?inflateSync(Uint8Array.fromBase64?Uint8Array.fromBase64(compounds):Uint8Array.from(atob(compounds),c=>c.charCodeAt(0))):globalThis.galliPack?.landMap
  if(!raw)return
  rows=new Int32Array(raw.buffer,raw.byteOffset,raw.byteLength>>2)
  for(let k=0;k<rows.length;k+=6){
    const key=Math.floor(rows[k]/6400)*8192+Math.floor(rows[k+1]/6400)
    const x=rows[k]/100,z=rows[k+1]/100,a=rows[k+2]/10000,w=rows[k+3]/100,d=rows[k+4]/100
    const yard={x,z,w,d,u:Math.cos(a),v:Math.sin(a)},r=Math.hypot(w,d)+2
    if(reserved(x-r,z-r,x+r,z+r))continue
    if(!tiles.has(key))tiles.set(key,[])
    tiles.get(key).push(k)
    for(let i=Math.floor((x-r)/64);i<=Math.floor((x+r)/64);i++)for(let j=Math.floor((z-r)/64);j<=Math.floor((z+r)/64);j++){
      const id=i*8192+j
      if(!yards.has(id))yards.set(id,[])
      yards.get(id).push(yard)
    }
  }
}
export function inYard(x,z,r=0){
  ensure()
  if(onPlot(x,z,r))return true // plots
  const plots=yards.get(Math.floor(x/64)*8192+Math.floor(z/64))
  return plots?.some(p=>Math.abs((x-p.x)*p.u+(z-p.z)*p.v)<p.w+r&&Math.abs((z-p.z)*p.u-(x-p.x)*p.v)<p.d+r)
}
export const enclosed=(i,j)=>{ensure();return tiles.has(i*8192+j)||plotted(i,j)}
function plot(k,emit){
  const x=rows[k]/100,z=rows[k+1]/100,a=rows[k+2]/10000,w=rows[k+3]/100,d=rows[k+4]/100,s=rows[k+5]
  const u=Math.cos(a),v=Math.sin(a),h=1.5+(s%4)*.1
  const at=(m,t)=>[x+u*m-v*t,z+v*m+u*t]
  const run=(m,t,l,r,post=false)=>{
    const p=[at(m-l,t-r),at(m+l,t-r),at(m+l,t+r),at(m-l,t+r)]
    emit(p,h+(post?.3:0),s,post)
  }
  run(0,-d,w+.11,.11)
  for(const sign of [-1,1]){
    run(w*sign,0,.11,d-.11)
    run(sign*(w+1.78)*.5,d+(sign>0?.065:0),(w-1.56)*.5,sign>0?.175:.11)
    run(1.71*sign,d,.18,.18,true)
  }
  return {at,s,h,w,a}
}
export function compoundSolids(block){
  ensure()
  kilnSolids(block)
  for(const list of tiles.values())for(const k of list)plot(k,(poly,h)=>block(poly,{b:{2:Math.round(h*10)}}))
  plotSolids(block) // plots
}
const finish=[0xffecdd,0xf1dac0,0xf9d6bb,0xe7e2d3,0xe5d0a3,0xd2dad3]
// What is returned draws the plants, which come after everything that casts a shadow.
export function compoundsIn(b,i,j,lod,dress){
  ensure()
  const late=[plotDress(b,i,j,lod,!dress)],plants=()=>{for(const f of late)f?.()} // plots
  const list=tiles.get(i*8192+j)
  if(!list)return plants
  function run(p,h,s,post){
    const red=!post&&s%3===0,c=red?0xffecdc:finish[s%finish.length]
    const cap=s%2?0x8d7569:0xcac2af
    for(let k=0;k<4;k++){
      const q=p[k],r=p[(k+1)%4],len=Math.hypot(r[0]-q[0],r[1]-q[1])
      const wall=(lo,hi,tint,id)=>b.cut([[...q,lo,0,hi-lo],[...r,lo,len/2,hi-lo],[...r,hi,len/2,0],[...q,hi,0,0]],tint,id)
      wall(-.035,h-.10,c,red?59:50)
      wall(h-.10,h,cap,49)
    }
    b.cut(p.map(q=>[...q,h,q[0]/2,q[1]/2]),cap,49)
  }
  for(const k of list){
    const {at,s,h,w,a}=plot(k,run)
    const d=rows[k+4]/100,iron=s%2?0x543732:0x324246
    const paving=(l,t,z,Z,y,c,id)=>b.cut([at(l,z),at(t,z),at(t,Z),at(l,Z)].map(p=>[...p,y,p[0]/2,p[1]/2]),c,id)
    paving(-w,w,-d,d,.012,0xe5dfd8,46)
    paving(-1.49,1.49,d-3.5,d+.83,.022,0xe6d7c5,s%2?60:55)
    if(!lod)continue
    dress?.(b,at,w,d,a,s)
    if(dress)late.push(()=>climb(b,at,w,d,h,s)) // plots: leaves after what is solid
    // A sliding gate is parked against the outside of the right-hand wall.
    const L=Math.min(w-1.94,3.09)
    const bar=(x,y,width,height,c)=>b.box(...at(x,d+(c===iron?.25:width<.1?.278:.289)),width,.052,y,height,c,a)
    bar(1.91+L/2,.09,L,h-.23,iron)
    for(const y of [.19,h-.25,h+.10])bar(1.91+L/2,y,L,.062,0x25262a)
    for(let m=0;m<=20;m++)bar(1.91+m*L/20,.12,.027,h+.065,0x2c2424)
  }
  return plants
}
// What grows on and along a garden wall: bougainvillea or a plain creeper hanging over
// the coping, and weeds, moss and blown leaves at the foot, where no broom reaches.
function climb(b,at,w,d,h,s){
  // Both flanks, the back, and the two pieces of the front beside the gate.
  const sides=[[1,0,w+.11,d,0],[-1,0,w+.11,d,0],[0,-1,d+.11,w,0],[0,1,d+.18,(w-1.95)*.5,(w+1.95)*.5],[0,1,d+.12,(w-1.95)*.5,-(w+1.95)*.5]]
  for(const [n,[u,v,off,half,mid]] of sides.entries()){
    // The gate is parked in front of the right-hand piece.
    if(half<.5||n===3)continue
    const f=mix(s*13+n*101)
    // A point `t` along the outside of this wall, `o` in front of it.
    const on=(t,o)=>u?at(u*(off+o),mid+t):at(mid+t,v*(off+o))
    const p=on(0,0),q=on(0,1),out=Math.atan2(q[0]-p[0],q[1]-p[1])
    if(f%5<2&&half>1.6){
      const bloom=f%5===0,middle=((f>>4&15)/15-.5)*(half-1),wide=1.1+(f>>8&7)*.17,many=bloom?130:104
      for(let k=0;k<many;k++){
        const g=mix(f+k*37),e=((g&255)/127.5-1),t=middle+e*wide,fall=(g>>8&127)/127
        // Thick on the coping, thinning into strands that hang down the face.
        const y=h+.22*(1-e*e)-fall*fall*(1.25-.8*Math.abs(e)),o=.05+.16*(1-fall)*(g>>15&3)/3
        const red=bloom&&(g>>17)%5<3
        const c=red?[0xb23a78,0xc65490,0x9c2f6b][g%3]:[0x55703c,0x688148,0x4a6335][g%3]
        const l=-(3+g%90)
        // Leaves lie like tiles on the face and stand up a little on the coping.
        card(b,...on(t,o),y-.1,out+((g>>20&7)/7-.5)*1.5,.2+(g>>3&3)*.17,.17+(g>>12&3)*.02,.27,.08,.02,l,l-3,1,[.8,1],c,110,.8)
      }
    }
    for(let k=0;k<half*2.6;k++){
      const g=mix(f+k*53+7)
      if(g%5<2)continue
      const t=((g>>3&255)/127.5-1)*half,dry=(g>>11&7)/7,tall=.10+(g>>14&7)*.022
      card(b,...on(t,.05+(g>>17&3)*.03),-.02,out+((g>>19&7)/7-.5)*2.2,.18+(g>>6&3)*.14,tall,.24+(g>>9&3)*.05,.03,.04,3+g%120,9+g%120,1,[.8,1],dry>.5?0xb3a26b:0x71874b,dry>.5?112:110,.5)
    }
  }
}
