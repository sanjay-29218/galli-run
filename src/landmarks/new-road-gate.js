import {statue as carve} from '../statues.js'
// Local +v faces east along New Road, +u faces north.
const angle=Math.atan2(-1,.105),C=Math.cos(angle),S=Math.sin(angle)
const P=(u,v)=>[402.42+C*u-S*v,308.23+S*u+C*v]
const supports=[[-10.05,-9.03],[-6.05,-5.55],[5.55,6.05],[9.03,10.05]]
const corners=(a,b,d)=>[P(a,-d),P(b,-d),P(b,d),P(a,d)]
// A shallow segmental arch over the carriageway with tighter shoulders
// over the pavements. Use the same profile for masonry and headroom.
const profile=(x,r,top,drop)=>top-drop*(1-Math.sqrt(Math.max(0,1-(x/r)**6)))
function clearance(x,z){
  const u=Math.abs(C*(x-402.42)+S*(z-308.23))
  return u<5.55?profile(u,5.55,5.3,.59):profile(u-7.54,1.49,3.65,.46)
}
export function gatePassage(b){
  if(b[5]!==29754||Math.abs(b[0][0]-4010)>20||Math.abs(b[0][1]-2987)>20)return
  const walls=[]
  for(const [a,d] of supports){
    const pts=corners(a,d,2.37)
    for(let i=0;i<4;i++)walls.push([pts[i],pts[(i+1)%4]])
  }
  return {walls,gate:true,low:5.3,top:9.35,clearance,outline:corners(-10.05,10.05,2.37)}
}

// Field proportions from Wikimedia Commons, New Road Gate (CC0)
// https://commons.wikimedia.org/wiki/File:New_Road_Gate.jpg
// and https://commons.wikimedia.org/wiki/File:New_Road-kathmandu-06.jpg
// The road and side portals follow the mapped lanes. The guardian figures,
// roof finials and central crest are stylised reliefs, not a measured survey.
const cream=0xfff9eb,stone=0xd2c5ae,wood=0x713f35,gold=0xeac173,blue=0x3a6267
export function newRoadGate(b,lod,mask){
  const box=(u,v,w,d,y,h,c,id=40,shrink=1)=>b.box(...P(u,v),w,d,y,h,c,angle,id+mask,id+mask,shrink)
  const slab=(a,z,d,y,h,c,id=51)=>{
    box((a+z)*.5,0,z-a,d*2,y,h,c,id)
    b.flat(corners(a,z,d),y,stone,49+mask)
  }
  for(const [a,z] of supports){
    const x=(a+z)*.5,w=z-a
    box(x,0,w,4.74,0,5.3,cream,51)
    if(lod){
      box(x,0,w+.035,4.8,0,.61,stone,33)
      box(x,0,w+.07,4.84,.57,.13,cream,49)
      box(x,0,w+.1,4.88,3.23,.15,stone,51)
    }
  }
  function arch(x,r,top,drop){
    const steps=lod===2?20:lod?8:4
    const point=i=>r*Math.sin((i/steps-.5)*Math.PI)
    for(let i=0;i<steps;i++){
      const a=point(i),z=point(i+1),h=profile(a,r,top,drop),k=profile(z,r,top,drop)
      const at=(t,s=1,d=2.37)=>P(x+t,s*d)
      b.quad([[at(a),h],[at(z),k],[at(z,-1),k],[at(a,-1),h]],stone,49+mask)
      for(const f of [-1,1]){
        b.quad([[at(a,f),h],[at(z,f),k],[at(z,f),top],[at(a,f),top]],cream,51+mask)
        if(lod===2)b.quad([[at(a,f,2.393),h],[at(z,f,2.393),k],[at(z,f,2.393),k+.12],[at(a,f,2.393),h+.12]],stone,49)
      }
    }
  }
  for(const s of [-1,1]){
    slab(7.54*s-1.49,7.54*s+1.49,2.37,3.65,1.65,cream)
    arch(7.54*s,1.49,3.65,.46)
  }
  arch(0,5.55,5.3,.59)
  slab(-10.05,10.05,2.37,5.3,1.17,cream)
  box(0,0,20.73,5.64,6.36,.17,wood,30)
  box(0,0,20.97,5.86,6.49,.36,0x987b66,39,.92)
  box(0,0,12.14,4.5,6.75,1,cream,51)
  box(0,0,12.3,4.61,7.69,.11,stone,49)
  for(const s of [-1,1]){
    const x=s*5.8
    box(x,0,1.48,4.53,6.83,1.61,cream,51)
    box(x,0,1.75,4.78,8.31,.15,wood,30)
    box(x,0,2.03,5.01,8.46,.57,0xc39b81,39,.31)
    if(!lod)continue
    for(const v of [-1.73,1.73]){
      b.drum(...P(x,v),8.89,.17,.31,gold,32,.08,8)
      b.drum(...P(x,v),9.2,.085,.15,gold,32,.005,8)
    }
    for(const f of [-1,1]){
      box(x,2.28*f,.89,.09,7.09,1.02,wood,29)
      box(x,2.35*f,1.07,.2,8.06,.12,0x402a29,30)
      box(x,2.35*f,1.06,.2,7.03,.1,0xd6cab7,49)
      // Raised fields on the parapet and painted panels under the eaves.
      for(let i=0;i<4;i++){
        const u=s*(1.5+i*.96)
        box(u,2.27*f,.51,.06,7.06,.44,0x9f9688,49)
        box(u,2.31*f,.39,.06,7.12,.32,cream,51)
      }
      box(s*7.54,2.39*f,2,.1,5.49,.81,blue)
      box(s*7.54,2.46*f,1.85,.06,5.56,.68,0x97aeab,28)
      if(lod<2)continue
      for(const a of [5.88,9.53]){
        const u=a*s
        // Guard in a niche, with a lotus base, blue robe and gilt halo.
        box(u,f*2.44,.57,.27,2.08,.13,stone,33)
        box(u,f*2.44,.48,.19,2.21,.65,blue,29,.74)
        b.drum(...P(u,2.49*f),2.27,.21,.37,0x597f87,40,.145,8)
        b.drum(...P(u,2.5*f),2.64,.115,.2,gold,32,.135,8)
        b.drum(...P(u,2.5*f),2.84,.16,.13,0xb48d42,32,.045,8)
        box(u,2.48*f,.49,.2,2.16,.09,gold,28)
      }
      // Carved projecting lion heads at the springing of the main lintel.
      const lion=5.02*s
      box(lion,2.4*f,.97,.23,5.31,.83,blue,30)
      carve(b,'mask',P(lion,2.43*f),4.64,angle+(f<0?Math.PI:0),.63,0x926b46,56+mask,lod?1:2)
    }
  }
  if(!lod)return
  for(const s of [-1,1]){
    box(0,2.44*s,20.43,.26,6.26,.14,stone,49)
    box(0,2.92*s,20.98,.12,6.4,.13,0x952a24)
    box(0,2.38*s,8.8,.16,5.46,.085,cream,49)
    // Semicircular crown with stepped stucco moulding.
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12,z=a+Math.PI/12
      const at=(t,r,v)=>[P(Math.cos(t)*r,s*v),7.53+Math.sin(t)*r]
      b.quad([at(a,0,2.32),at(a,.89,2.32),at(z,.89,2.32),at(z,0,2.32)],cream,51)
      b.quad([at(a,.73,2.36),at(a,.89,2.36),at(z,.89,2.36),at(z,.73,2.36)],stone,49)
      b.quad([at(a,.89,2.36),at(a,.89,2.08),at(z,.89,2.08),at(z,.89,2.36)],cream,51)
    }
    box(0,s*2.4,.58,.18,7.43,.49,gold,32,.75)
    if(lod===2)for(let i=-12;i<=12;i++){
      b.beam(P(i*.8,2.38*s),P(i*.8,2.76*s),5.96,6.4,.098,wood,30)
    }
  }
}
