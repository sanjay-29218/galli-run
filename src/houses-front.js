import {title} from './shop-data.js'
import {counter,bayCount} from './shop-bays.js'
import {shopDoor} from './life-shops.js'
import {glazing} from './houses-glass.js'
import {tint} from './batch.js'
const iron=[0x323235,0x384646,0x544443,0x30423f,0x34485b]
const awning=[0x37645f,0x973f30,0x425675,0x9d6330,0x6e392b]
const linen=[0xdcbf93,0x683e40,0xe2dacc,0x43526b,0x956063,0x487277,0x9c4832]
// Flex slot -> shop in the original photographed sheets. Crop the old title
// off the entrance, leaving just the counter and shelves below the new sign.
const counters=[11,13,14,9,15,19,20,10,11,13,14,16,15,11,20,18,11,13,14,16,10,19,20,15,11,13,14,23,18,19,20,10,11,13,14,16,15,11,20,18,11,13,14,16]

export function front(batch,plan,p,q,L,n,style,flags,r,detail,glass,mapped){
  const {old,ground:g,h,floors,paint,trim,kind,s,seed}=plan
  const dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L,angle=Math.atan2(dz,dx)
  const at=(u,d=0)=>[p[0]+dx*u+s*dz*d,p[1]+dz*u-s*dx*d]
  const wall=(u,v,a,b,d,c,id=40,x=1,y=1)=>batch.wall(at(u,d),at(v,d),a,b,c,id,x,y)
  const box=(u,d,w,l,a,b,c,id=40,top=id)=>batch.box(...at(u,d),w,l,a,b,c,angle,id,top)
  const ledge=(u,v,d,a,b,c,id=50)=>{
    const A=at(u),B=at(v),C=at(v,d),D=at(u,d)
    batch.wall(D,C,a,b,c,id,(v-u)/3,.12)
    batch.quad([[A,a],[B,a],[C,a],[D,a]],tint(c,.76),id,(v-u)/3,d/3)
    if(detail){
      batch.wall(A,D,a,b,c,id);batch.wall(B,C,a,b,c,id)
      batch.quad([[A,b],[B,b],[C,b],[D,b]],c,48,(v-u)/3,d/3)
    }
  }
  const sign=(u,v,y,height,id,d=.13)=>{
    const a=at(u,d),b=at(v,d)
    batch.quad([[a,y],[b,y],[b,y+height],[a,y+height]],0xfffaf1,79,.998,1,id+.001)
    if(detail)box((u+v)/2,d-.074,v-u+.045,.092,y-.025,height+.05,0x393432)
  }
  const recess=(u,v,a,b,d,c,id,tile=50,cut=0,offset=0)=>{
    const A=at(u),B=at(v),C=at(v,-d),D=at(u,-d)
    batch.quad([[D,a],[C,a],[C,b],[D,b]],c,id,1,1-cut,offset,cut)
    batch.wall(A,D,a,b,paint,tile,.18,.78);batch.wall(C,B,a,b,paint,tile,.18,.78)
    batch.quad([[A,a],[B,a],[C,a],[D,a]],0xbeb7a9,48,1,.14)
    batch.quad([[A,b],[B,b],[C,b],[D,b]],0x998875,49,1,.14)
  }
  const school=kind===2,hospital=kind===3,office=kind===4,flats=kind===5
  const shop=mapped?.length||!school&&!hospital&&!flats&&((flags&12)||office||old&&flags&2)
  const bay=L/n,t=iron[seed%iron.length],grille=seed%4
  const finish=old?30:kind===4||seed%8===2?52:50
  const balcony=L>2.85&&!office&&!hospital&&(school||flats||seed%10<(old?2:7))
  const depth=school?1.36:old?.61:.79+(seed%5)*.09
  const gate=!shop&&!old&&L>5.2&&(flags&16)&&seed%3===1&&!hospital&&!school
  if(shop){
    const count=bayCount(L),w=L/count
    const step=flags&16?.23:.145
    for(let j=0;j<count;j++){
      const u=j*w,v=u+w
      const tenant=mapped?.find(r=>r.j===j&&!r.high)
      const slot=(r+17*j)%44,id=tenant?counter(tenant,tenant.k?null:title(tenant)):mapped?15:(r+j*19)%7===2?10:counters[slot]
      const banner=Math.min(g*.275,w*.245),a=g-banner-.12
      const color=tenant?.k===10?[0xffefea,0xe6eafa,0xf3d5ca,0xe6ede0][slot%4]:id===10||id===15?([0xb4cbd1,0xffc9a9,0xd0e3bb,0xfaeadc])[(j+r)%4]:0xfff7e9
      if(detail){
        if(slot%5===1&&id!==10&&id!==15)shopDoor(at(u+w*.69,.65),s*dz,-s*dx,seed)
        recess(u,v,step,g,id===10||id===15?.15:.38,color,id,finish,.18)
        box(u+.065,.01,.16,.23,step,g-step,old?0xb29781:paint,finish)
      }else wall(u,v,step,g,0,color,id)
      if(mapped){
        if(tenant)box(u+w/2,.16,w-.15,.15,a-.085-(old&&!floors?.12:0),banner+.04,0x393432)
      }else if(!old||slot%3!==0)sign(u+.09,v-.08,a,banner,slot,.255)
      else if(detail)box(u+w/2,.061,w-.08,.22,a+.16,banner-.15,0xc29b81,28)
      if(detail&&g>2.91&&!mapped&&(slot%5===1||slot%7===2)){
        const c=awning[slot%5],d=.86+slot%4*.1
        batch.wall(at(u,.03),at(v,.03),a,a-.38,c,57,w/2,.5,at(u,d),at(v,d))
        wall(u,v,a-.5,a-.38,d,tint(c,.8))
        for(const k of [u+.05,v-.05])batch.beam(at(k),at(k,d),a-.71,a-.41,.03,t)
      }
    }
    if(detail){
      box(L-.067,.015,.16,.24,step,g-step,paint,finish)
      box(L/2,.035,L,.62,0,step,0xd1c5b4,49,48)
    }else wall(0,L,0,step,0,0xbfb4a7,49)
  }else if(office||hospital){
    glazing(batch,p,q,0,g,0xffffff,Math.ceil(L/1.25),1,r%31)
    if(detail&&L>3){
      const mid=L*.5,height=Math.min(2.46,g-.19)
      ledge(mid-1.4,mid+1.4,.76,height,height+.13,0x517889)
      glazing(batch,at(mid-1.09,.086),at(mid+1.09,.086),0,height,0xd3e3ee,2)
      for(const k of [-1,1]){
        box(mid+1.1*k,.085,.088,.17,0,height,0xc6c9c6,49)
        box(mid+.095*k,.16,.045,.08,.82,.58,0xd2dadb,56)
      }
      wall(mid-1.07,mid+1.07,1.17,1.24,.116,0xadc8ce)
    }
  }else{
    const door=seed%n
    for(let j=0;j<n;j++){
      const u=j*bay,v=u+bay
      if(j===door){
        const id=old?12:gate?15:seed%2?25:17
        const pad=gate||old?0:Math.max(0,(bay-2.55)*.5),top=gate||old?g:Math.min(3.02,g)
        if(pad){
          wall(u,u+pad,0,top,0,paint,finish,pad/3,top/3)
          wall(v-pad,v,0,top,0,paint,finish,pad/3,top/3)
        }
        if(top<g)wall(u,v,top,g,0,paint,finish,bay/3,(g-top)/3)
        if(detail)recess(u+pad,v-pad,0,top,.22,0xe5ddce,id,finish)
        else wall(u+pad,v-pad,0,top,0,0xe5ddce,id)
      }else wall(u,v,0,g,0,paint,style)
    }
    if(detail&&gate){
      // Flush compound frontage. Keep the gates on the collision boundary.
      wall(0,L,.12,1.38,.065,trim,50,L/3,.46)
      box(L/2,.08,L,.21,1.36,.1,paint,49)
      const a=door*bay+.12,b=(door+1)*bay-.12
      wall(a,b,.12,2.02,.21,t,57,b-a,1)
      for(const k of [a,b])box(k,.12,.25,.32,0,2.2,trim,52)
      for(const y of [.32,1.58,1.94])wall(a,b,y,y+.048,.24,0xb49062,56)
    }
  }
  const floorH=floors?(h-g)/floors:0
  const slat=(u,v,d,y,c)=>wall(u,v,y,y+.046,d,c)
  if(!detail||old||glass||floors*n>30){
    if(floors){
      if(glass)glazing(batch,p,q,g,h,0xeaf5fa,Math.ceil(L/1.42),floors,r%31)
      else if(old&&style===8){
        for(let j=0;j<floors;j++){
          const y=g+j*floorH
          for(let k=0;k<n;k++){
            const id=(k+j)%3===0?8:j%2?4:0
            wall(k*bay,(k+1)*bay,y,y+floorH,0xf1dfcf,id)
          }
        }
      }
      else batch.quad([[p,g],[q,g],[q,h],[p,h]],paint,style,n,floors,r%31)
    }
  }else{
    for(let j=0;j<floors;j++){
      const y=g+j*floorH,lo=y+floorH*.27,hi=y+floorH*.835
      wall(0,L,y,lo,0,paint,finish,L/3,.28)
      wall(0,L,hi,y+floorH,0,paint,finish,L/3,.18)
      let last=0
      for(let k=0;k<n;k++){
        const u=(k+.19)*bay,v=(k+.81)*bay
        wall(last,u,lo,hi,0,paint,finish,(u-last)/3,.6)
        recess(u,v,lo,hi,.135,0xffffff,74+style-66,finish,0,(r%31)+k+3*(floors-j-1))
        if(!balcony)ledge(u-.086,v+.086,.205,lo-.08,lo+.02,trim)
        last=v
      }
      wall(last,L,lo,hi,0,paint,finish,(L-last)/3,.6)
    }
  }
  for(let j=0;j<floors;j++){
    const y=g+j*floorH
    if(balcony){
      const left=flats?L*.18:.025,right=L-.025
      ledge(left,right,depth,y-.125,y+.066,trim,old?30:50)
      const solid=grille===0||school||flats
      if(solid)wall(left,right,y+.06,y+.79,depth,paint,50,L/3,.27)
      else for(const height of [.23,.53,.79])slat(left,right,depth,y+height,t)
      slat(left,right,depth,y+.99,t)
      if(detail){
        const count=Math.min(50,Math.ceil((right-left)/(grille===1?.22:1.05)))
        for(let i=0;i<=count;i++){
          const u=left+i*(right-left-.044)/count
          wall(u,u+.044,y+.06,y+1,depth+.009,t)
        }
        for(const u of [left,right]){
          batch.wall(at(u),at(u,depth),y+.066,y+(solid?.79:.28),paint,50)
          batch.beam(at(u),at(u,depth),y+1.04,y+1.04,.047,t)
        }
        if(!solid&&r%4===j&&!school){
          for(let i=0;i<4;i++){
            const u=.35+i*.56
            if(u+.52>=L)break
            const len=.47+((i*13+r)%6)*.09
            batch.wall(at(u,depth+.047),at(u+.49,depth+.035),y+1.04-len,y+1.045,linen[(r+i)%7],50,.27,.3,at(u+.02,depth),at(u+.51,depth))
          }
        }
      }
    }else if(detail){
      ledge(.01,L-.01,old?.17:.26,y-.094,y+.07,trim,old?30:finish)
      if(old)for(let k=0;k<n;k++)box((k+.5)*bay,.085,bay*.91,.21,y+floorH*.82,.115,0xd8b7a4,28)
    }else wall(0,L,y-.12,y+.09,.08,trim,finish)
  }
  if(detail){
    const d=balcony&&(school||seed%3===2)?depth-.105:.085
    if(!old&&(office||hospital||balcony||seed%3===1)){
      for(let i=0;i<=n;i++){
        const u=.128+(L-.256)*i/n
        const w=flats&&i===0?L*.16:.225
        const base=shop||d>.5?g:.13
        box(i===0?w/2:u,d,w,.21,base,h-base,trim,finish)
      }
    }
    ledge(0,L,old?.43:balcony?depth+.076:.39,h-.13,h+.055,trim,old?30:50)
    if(old){
      batch.wall(p,q,h+.29,h-.12,0xd5bdab,58,L/2,.52,at(0,.69),at(L,.69))
      box(L/2,.685,L+.08,.08,h-.22,.12,0xcbb29a,30)
    }
    if(seed%3===0)batch.drum(...at(L-.06,.165),0,.062,h+.24,0x606467,40,.062,6)
  }
  if(!mapped&&(office||hospital||school)&&L>3.6){
    const w=Math.min(7.25,L*.89)
    const brand=school?44:hospital?45:[47,20,36,7,23,12,39,47][seed%8]
    const d=school?depth+.22:.56
    sign((L-w)/2,(L+w)/2,h+.34-w*.205,w*.205,brand,d)
    if(detail){
      for(const u of [(L-w)*.5+.24,(L+w)*.5-.24])batch.beam(at(u),at(u,d-.06),h+.12,h+.12,.065,t)
    }
    if(office&&floors>1&&L>6&&seed%3!==0){
      const k=Math.min(4,Math.round(L/4.6))
      for(let i=0;i<k;i++)sign(i*L/k+.06,(i+1)*L/k-.06,g+floorH-.55,.84,(r+11*i+4)%44,.37)
    }
  }
}
