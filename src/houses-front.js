/*city*/import {trade} from './pokhara/shops.js'
/*end*/import {bayFront} from './houses-modern.js'
import {board} from './streets-signs.js'
import {services,dish,planter} from './houses-fittings.js'
import {signColour} from './shop-art.js'
import {title} from './shop-data.js'
import {counter,bayCount} from './shop-bays.js'
import {shopDoor} from './life-shops.js'
import {glazing} from './houses-glass.js'
import {opening} from './houses-style.js'
import {tint} from './batch.js'
import {quiet} from './towns.js'
const iron=[0x323235,0x384646,0x544443,0x30423f,0x34485b]
const awning=[0x37645f,0x973f30,0x425675,0x9d6330,0x6e392b]
const linen=[0xdcbf93,0x683e40,0xe2dacc,0x43526b,0x956063,0x487277,0x9c4832]
// Flex slot -> shop in the original photographed sheets. Crop the old title
// off the entrance, leaving just the counter and shelves below the new sign.
const counters=[11,13,14,9,15,19,20,10,11,13,14,16,15,11,20,18,11,13,14,16,10,19,20,15,11,13,14,23,18,19,20,10,11,13,14,16,15,11,20,18,11,13,14,16]

export function front(batch,plan,p,q,L,n,style,flags,r,lod,glass,mapped,mask,retail){
  const calm=quiet(plan.x,plan.z)
  if(retail===2&&calm)retail=1
  const family=plan.family,modern=family>=0
  const detail=lod===2&&(!modern||globalThis.galliLevel!==0)
  const {old,rana,ground:g,h,floors,paint,trim,kind,s,seed}=plan
  const dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L,angle=Math.atan2(dz,dx)
  const at=(u,d=0)=>[p[0]+dx*u+s*dz*d,p[1]+dz*u-s*dx*d]
  const wall=(u,v,a,b,d,c,id=40,x=1,y=1)=>batch.wall(at(u,d),at(v,d),a,b,c,id+mask,x,y)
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
    batch.quad([[a,y],[b,y],[b,y+height],[a,y+height]],0xfffaf1,79+mask,.998,1,id+.001)
    if(detail)backing(u,v,d,y,height)
  }
  const backing=(u,v,d,y,height)=>{
    // The bottom return and the angle irons are visible from the pavement.
    box((u+v)/2,d-.076,v-u+.045,.104,y-.025,height+.05,0x393432)
    batch.flat([at(u,d-.13),at(v,d-.13),at(v,d),at(u,d)],y-.025,0x736f67)
    for(const x of [u+.22,v-.22])batch.wall(at(x,-.04),at(x,d-.09),y+.055,y+.118,0x343638)
  }
  const recess=(u,v,a,b,d,c,id,tile,cut=0)=>{
    const A=at(u),B=at(v),C=at(v,-d),D=at(u,-d)
    batch.quad([[D,a],[C,a],[C,b],[D,b]],c,id,1,1-cut,0,cut)
    batch.wall(A,D,a,b,paint,tile,.18,.78);batch.wall(C,B,a,b,paint,tile,.18,.78)
    if(d>.275)batch.quad([[at(u,-.275),a],[at(v,-.275),a],[C,a],[D,a]],0xbeb7a9,48,1,.14)
    batch.quad([[A,b],[B,b],[C,b],[D,b]],0x998875,49,1,.14)
  }
  const school=kind===2,hospital=kind===3,office=kind===4,flats=kind===5
  const shop=retail||mapped?.length||!school&&!hospital&&!flats&&((flags&12)||office||old&&flags&2)
  const commercial=plan.avenue&&!calm&&flags&32&&L>=6&&!mapped?.length&&(globalThis.galliLevel??2)>0
  const glazingTint=commercial?[0xa8d1de,0xb1d6cd,0xd9c9bc,0xbdc7df][plan.tone%4]:0xeaf5fa
  // Below 32 up to the last window: the shader reads more as another kind of wall.
  const phaseSeed=(modern?r%4:r%Math.max(1,32-n))+64*plan.layout
  const bay=L/n,t=iron[seed%iron.length],grille=family===0?1:family===1?0:family===4?2:seed%4
  const finish=old?30:rana?51:kind===4||seed%8===2?52:50
  const unfinished=!plan.deck&&family===5&&floors>=2&&!glass
  const splayed=family===2&&!!(flags&32)&&L>4.5&&L<15&&!glass&&!mapped?.length&&!(flags&12)&&g>=2.8
  const balcony=!splayed&&!rana&&L>2.85&&!office&&!hospital&&(modern?g>=2.75:school||flats||seed%10<(old?2:7))
  const depth=school?1.36:old?.61:modern?.91+(seed%5)*.072:.79+(seed%5)*.09
  const floorH=floors?(h-g)/floors:g
  // Galleries that change from storey to storey have no pillars standing in front of them.
  const part=modern&&!school&&!flats&&!plan.deck&&n>1&&L>4.4?(seed>>>9)%7:0,whole=part===0||part===6
  const doorPaint=old?0xdbc8b8:[0xe1ddd4,0xb3c5c6,0xc5d0b4,0xceafa1][(seed>>>5)%4]
  const gate=!shop&&!old&&L>5.2&&(flags&16)&&(modern?seed%3!==0:seed%3===1)&&!hospital&&!school
  // The distant tile can contain thousands of elevations. Extend the
  // window grid over the parapet, and stop at the shop lintel. A street
  // entrance then needs only one quad, even on a tall building.
  if(splayed)bayFront(batch,at,L,g,h,floors,n,paint,trim,style,mask,lod)
  if(!lod){
    const bottom=shop||office||hospital?g:0,top=floors?h+plan.cap:h
    if(glass){
      if(floors)glazing(batch,p,q,g,h,glazingTint,Math.ceil(L/1.42),floors,phaseSeed,mask)
    }else if(splayed){
      batch.wall(p,q,h,h+plan.cap,paint,50+mask)
      if(!shop)batch.wall(p,q,0,g,paint,style+mask,n,1)
    }else if(h>bottom){
      const over=Math.round((top-h)/floorH*64)/64
      const end=unfinished?h-floorH:top
      if(unfinished)batch.wall(p,q,end,top,0xffd7c0,78+mask,n,1)
      batch.quad([[p,bottom],[q,bottom],[q,end],[p,end]],paint,style+mask,n,Math.round((h-bottom)/floorH*64)/64+(unfinished?-1:over),phaseSeed+(balcony&&!old?grille===0||school||flats?512:256:0),unfinished?1:-over)
    }
    if(!shop){
      if(office||hospital)glazing(batch,p,q,0,g,0xffffff,Math.ceil(L/1.25),1,phaseSeed,mask)
      else{
        const u=seed%n*bay,pad=gate||old?0:Math.max(0,(bay-2.55)*.5)
        wall(u+pad,u+bay-pad,0,gate||old?g:Math.min(3.02,g),.062,doorPaint,old?12:gate?15:seed%2?25:17)
      }
      return
    }
  }
  if(shop){
    const count=bayCount(L),w=L/count
    const step=!retail&&flags&16?.23:.145
    for(let j=0;j<count;j++){
      const u=j*w,v=u+w
      const tenant=mapped?.find(r=>r.j===j&&!r.high)
      const slot=(r+17*j)%44
      const original=tenant?counter(tenant,tenant.k?null:title(tenant)):mapped?15:(r+j*19)%7===2?10:counters[slot]
      const named=tenant||!retail&&mapped
      const id=retail&&(original===15||original===10)&&slot%6!==0?tenant?tenant.k?original:[11,13,14,19,20,18,16][slot%7]:counters[slot]:original
      if(!lod){
        // Encode the exact counter and board in the integer parts of UV.
        const A=at(u),B=at(v)
        batch.quad([[A,0],[B,0],[B,g],[A,g]],tenant?signColour(tenant):0xffffff,114+mask,1,1,id,mapped?tenant?48:49:old&&slot%3===0?49:slot)
        continue
      }
      const banner=Math.min(g*.275,w*.245),a=g-banner-.12
      const color=tenant?.k===10?[0xffefea,0xe6eafa,0xf3d5ca,0xe6ede0][slot%4]:id===10||id===15?([0xb4cbd1,0xffc9a9,0xd0e3bb,0xfaeadc])[(j+r)%4]:0xfff7e9
      const closed=id===10||id===15,door=id===17||id===25||id===12
      const lintel=named&&!tenant?g:a-(tenant?(old&&!floors?.19:.07):0),drop=closed?lintel-step:door?0:Math.min(.39,Math.max(.06,lintel-2.07))
      const shutter=retail&&closed?[0x326987,0xb95236,0x43897c,0xb67b33][(r+j)%4]:id===15?[0x68737e,0x7c7975,0x71808b][slot%3]:id===10?[0x879f96,0x7f9295,0x7e887d][slot%3]:iron[(slot+1)%5]
/*city*/      if(plan.bay)plan.bay(trade(tenant,slot+j),u,v,step,lintel,a,slot+j*3,detail);else
/*end*/      if(detail){
        if(slot%5===1&&!closed)shopDoor(at(u+w*.69,.65),s*dz,-s*dx,seed)
        if(closed)wall(u,v,step,g,-.055,0x77736c,49)
        else recess(u,v,step,g,door?.22:.66,color,id,finish,door?0:.18)
        box(u+.065,.01,.16,.23,step,g-step,old?0xb29781:paint,finish)
        if(!door){
          for(const x of [u+.16,v-.16])wall(x-.036,x+.036,step,lintel,.021,0x555858,49)
          if(!closed){
            // Half-open roller with the goods behind a lit lintel.
            const light=lintel-drop-.055
            batch.wall(at(u+w*.3,-.22),at(u+w*.7,-.22),light,light+.033,0xffedc7,89)
            if(slot%2){
              box(u+w*.25,-.31,w*.34,.5,step,.64,0xb39877,30,49)
              if(retail===2&&id!==13){
                for(let k=0;k<6;k++){
                  const x=u+w*(.124+.05*k),y=step+.64
                  const top=y+.14+.035*((k+slot)%4)
                  box(x,-.265,.043*w,.24,y,top-y,awning[(slot+(k>>1))%5])
                  wall(x-.021*w,x+.021*w,y+.045,y+.094,-.138,0xeedcb5)
                }
              }
            }
          }
        }
      }else if(closed)wall(u,v,step,g,0,0x77736c,49)
      else{
        const A=at(u),B=at(v),cut=door?0:.18
        batch.quad([[A,step],[B,step],[B,g],[A,g]],color,id+mask,1,1-cut,0,cut)
      }
      if(drop>0/*city*/&&!plan.bay/*end*/){
        const A=at(u+.155,.011),B=at(v-.155,.011)
        batch.quad([[A,lintel-drop],[B,lintel-drop],[B,lintel],[A,lintel]],shutter,87+mask,1,drop)
        if(detail)wall(u+.14,v-.14,lintel-drop,lintel-drop+.063,.04,0x3c4041,49)
      }
      if(named){
        if(tenant){
          if(detail){
            backing(u+.105,v-.105,.265,lintel,banner)
            if(mapped.some(t=>t.j===j&&t.high))backing(u+.105,v-.105,.265,g+(h-g)/floors-.28-banner,banner)
          }
          wall(u+.105,v-.105,lintel,lintel+banner,.248,signColour(tenant))
        }
      }else if(!old||slot%3!==0)sign(u+.09,v-.08,a,banner,slot,.255)
      else if(detail)box(u+w/2,.061,w-.08,.22,a+.16,banner-.15,0xc29b81,28)
      if(detail&&(retail===2?a>2.22&&slot%3!==0:g>2.91&&!mapped&&(slot%5===1||slot%7===2))){
        const c=awning[slot%5],d=.86+slot%4*.1
        if(retail===2){
          // The printed valance sits below the lintel. Short braces
          // and a shallow pitch keep the pavement open below it.
          batch.wall(at(u,.04),at(v,.04),a,a-.12,c,57,w/2,.5,at(u,d),at(v,d))
          wall(u,v,a-.21,a-.12,d,tint(c,.8))
          wall(u,v,a-.21,a-.19,d+.005,0xead2a2)
          for(const k of [u+.05,v-.05])batch.beam(at(k),at(k,d),a-.22,a-.12,.032,t)
          continue
        }
        batch.wall(at(u,.03),at(v,.03),a,a-.38,c,57,w/2,.5,at(u,d),at(v,d))
        wall(u,v,a-.5,a-.38,d,tint(c,.8))
        for(const k of [u+.05,v-.05])batch.beam(at(k),at(k,d),a-.71,a-.41,.03,t)
      }
    }
    if(!commercial&&retail&&floors&&L>4&&!mapped?.some(t=>t.high)){
      const width=Math.min(8.6,L-.34),left=(L-width)*.5
      if(!office||floors>1)sign(left,left+width,g+.09,Math.min(1.32,width*.24),(r>>>8)%44,balcony?depth+.08:.36)
      if(retail===2&&floors>1&&!office){
        const y=g+floorH+.09,d=balcony?depth+.09:.39
        if(r%3===0)sign(left,left+width,y,Math.min(1.63,width*.29),(r>>>15)%44,d)
        else board(batch,at(s>0?L-left:left,d),at(s>0?left:L-left,d),y,Math.min(1.72,width*.31),10+(r>>>9)%4)
      }
      if(retail===2&&!office&&L>5.7&&r%3===1&&flags&32){
        const y=h+plan.cap+.24
        for(const x of [left+.34,L-left-.34])box(x,-.16,.094,.098,h,y-h+width*.2,t)
        sign(left,left+width,y,width*.21,(r>>>13)%44,-.06)
      }
    }
    if(detail){
      box(L-.067,.015,.16,.24,step,g-step,paint,finish)
      box(L/2,retail?-.26:.035,L,.62,0,step,0xd1c5b4,49,48)
      if(step>.2)box(L*.5,.419,L,.25,0,.11,0xafa79e,49,48)
    }else if(lod)wall(0,L,0,step,0,0xbfb4a7,49)
  }else if(office||hospital){
    glazing(batch,p,q,0,g,0xffffff,Math.ceil(L/1.25),1,phaseSeed,mask)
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
        const base=gate?0:flags&16?.24:.14
        if(detail){
          recess(u+pad,v-pad,base,top,.24,doorPaint,id,finish)
          if(base){
            box(u+bay*.5,.016,bay-pad*2+.12,.53,0,base,0xbab2a8,49,48)
            if(base>.18)box(u+bay*.5,.36,bay-pad*2+.18,.26,0,.115,0xaaa298,49,48)
            for(const x of [u+pad+.066,v-pad-.066])box(x,-.075,.132,.24,base,top-base,old?0xc7ab90:trim,old?27:finish)
            const pull=u+bay*.5+.044
            wall(pull-.036,pull+.036,base+.844,base+1.165,-.235,0x473f31,49)
            box(pull,-.166,.023,.027,base+.89,.24,0xb8aa82,56)
            for(const y of [.89,1.104])batch.beam(at(pull,-.24),at(pull,-.156),base+y+.026,base+y+.026,.026,0xb8aa82,56)
          }
        }else wall(u+pad,v-pad,0,top,0,doorPaint,id)
      }else{
        if(detail&&!old)cutRow(u,0,g,1,phaseSeed+j,floors,true)
        else windows(u,0,g,1,1,phaseSeed+j,floors)
        if(modern&&!gate){
          wall(u,v,.012,.4,.026,0x98897a,53,bay/2,.23)
          wall(u,v,.4,.47,.028,trim,49,bay/2,.07)
        }
      }
    }
    if(gate){
      // Flush compound frontage. Keep the gates on the collision boundary.
      wall(0,L,.12,1.38,.065,trim,50,L/3,.46)
      box(L/2,.08,L,.21,1.36,.1,paint,49)
      const a=door*bay+.12,b=(door+1)*bay-.12
      wall(a,b,.12,2.02,.21,t,57,b-a,1)
      if(detail)for(const k of [a,b])box(k,.12,.25,.32,0,2.2,trim,52)
      for(const y of [.32,1.58,1.94])wall(a,b,y,y+.048,.24,0xb49062,56)
    }
  }
  if(!lod)return
  const slat=(u,v,d,y,c)=>wall(u,v,y,y+.046,d,c)
  // Full elevations use one continuous UV grid. Retain the same grid on
  // the strips around cut openings so stains, drapes and night lights align.
  function windows(u,y,top,count,levels,phase,offsetY=0){
    const a=at(u),b=at(u+count*bay)
    batch.quad([[a,y],[b,y],[b,top],[a,top]],paint,style+mask,count,levels,phase,offsetY)
  }
  function cutRow(u,y,height,count,phase,row,grille){
    // One strip under and over all windows, unless their sizes change along the wall.
    const same=plan.layout!==3
    if(same){
      const [,sill,head]=opening(plan.layout,phase)
      windows(u,y,y+height*sill,count,sill,phase,row+1-sill)
      windows(u,y+height*head,y+height,count,1-head,phase,row)
    }
    for(let j=0;j<count;j++){
      const [half,sill,head]=opening(plan.layout,phase+j),lo=y+height*sill,hi=y+height*head
      const a=u+(j+.5-half)*bay,b=u+(j+.5+half)*bay
      if(!same){
        windows(u+j*bay,y,lo,1,sill,phase+j,row+1-sill)
        windows(u+j*bay,hi,y+height,1,1-head,phase+j,row)
      }
      windows(u+j*bay,lo,hi,.5-half,head-sill,phase+j,row+1-head)
      windows(b,lo,hi,.5-half,head-sill,phase+j+.5+half,row+1-head)
      const A=at(a,-.16),B=at(b,-.16),P=at(a),Q=at(b)
      batch.quad([[A,lo],[B,lo],[B,hi],[A,hi]],0xffffff,style+8,1,1,phase+j,row)
      batch.wall(P,A,lo,hi,paint,finish,.065,.56)
      batch.wall(B,Q,lo,hi,paint,finish,.065,.56)
      batch.flat([P,Q,B,A],lo,trim,48)
      batch.flat([P,Q,B,A],hi,paint,finish)
      if(grille){
        for(let i=1;i<=3;i++)wall(a,b,lo+i*(hi-lo)*.21,lo+i*(hi-lo)*.21+.022,-.046,t)
        for(let i=1;i<=5;i++){
          const x=a+(b-a)*i/6
          wall(x-.011,x+.011,lo,hi,-.044,t)
        }
      }
    }
  }
  if(floors&&!splayed){
    if(glass)glazing(batch,p,q,g,h,glazingTint,Math.ceil(L/1.42),floors,phaseSeed,mask)
    else if(unfinished){
      windows(0,g,h-floorH,n,floors-1,phaseSeed,1)
      wall(0,L,h-floorH,h,0,0xffd7c0,78,n,1)
      if(detail)for(let i=0;i<=n;i++){
        const x=.14+(L-.28)*i/n
        for(const d of [-.043,.043])wall(x+d,x+d+.026,h+plan.cap,h+plan.cap+.85+.09*(i%4),0,0x704637)
      }
    }else if(detail&&!old&&n<=5){
      cutRow(0,g,floorH,n,phaseSeed,floors-1,false)
      if(floors>1)windows(0,g+floorH,h,n,floors-1,phaseSeed)
    }else windows(0,g,h,n,floors,phaseSeed)
  }
  // The shader supplies reveals on the upper floors. Projecting sills
  // and carved timber surrounds need silhouettes on the lower storeys.
  function surround(u,y,height,k){
    const [half,sill,head]=opening(plan.layout,phaseSeed+k)
    const a=u+bay*(old?.095:.47-half),b=u+bay-(a-u)
    const bottom=y+height*(old?.15:sill),top=y+height*(old?.875:head)
    if(old){
      ledge(a-.054,b+.054,.254,top-.045,top+.116,0xd3bca1,28)
      for(const x of [a,b]){
        wall(x-.074,x+.074,bottom,top,.127,0xe4ccb9,27,1,6)
        for(const side of [-.074,.074])batch.wall(at(x+side),at(x+side,.127),bottom,top,0xc9b2a2,30,.16,2)
      }
    }
    if(!balcony||old||y===0)ledge(a,b,old?.19:.174,bottom-.092,bottom+.012,trim,old?30:finish)
    if((family===3||family===7||seed%3===0)&&y>0)ledge(a-.12,b+.12,.54,top,top+.13,trim,50)
    if(rana)ledge(a-.08,b+.08,.189,top,top+.125,trim,51)
  }
  if(detail&&!splayed&&!glass&&n<10){
    if(!shop&&!office&&!hospital)for(let k=0;k<n;k++)if(k!==seed%n)surround(k*bay,0,g,k)
    for(let j=0;j<Math.min(floors-(unfinished?1:0),old?3:2);j++)for(let k=0;k<n;k++)surround(k*bay,g+j*floorH,floorH,k)
  }
  for(let j=0;!splayed&&j<floors;j++){
    const y=g+j*floorH
    if(balcony){
      if(modern&&!plan.deck&&j===floors-1&&lod&&globalThis.galliLevel!==0){
        wall(0,L,h+plan.cap,h+plan.cap+.068,.01,t)
        wall(0,L,h+plan.cap+.36,h+plan.cap+.415,.01,t)
        for(let i=0;i<=n;i++){
          const u=(L-.057)*i/n
          wall(u,u+.057,h+plan.cap,h+plan.cap+.41,.01,t)
        }
      }
      if(modern&&!school&&!glass&&!unfinished&&bay>2.6&&family!==4){
        const centre=(seed%n+.5)*bay,w=Math.min(.62,bay*.32)
        wall(centre-w,centre+w,y+.068,Math.min(y+2.27,y+floorH*.87),.042,doorPaint,seed%2?25:17)
        if(detail){
          for(const u of [centre-w,centre+w])wall(u-.051,u+.051,y+.07,y+floorH*.88,.059,t,50)
        }
      }
      const inset=family===4&&L>5?Math.min(L*.36,bay):0
      // Not every storey has the whole gallery: some keep half of it, or change sides on the way up.
      const cutAt=Math.max(1,Math.round(n*.5))*bay,odd=part===1||part===3&&j%2===1||part===5&&j===0
      const even=part===2||part===3&&j%2===0
      if(part===4&&j===floors-1&&floors>1)continue
      const left=odd?L-cutAt:flats?L*.18:seed&1?inset+.025:.025,right=even?cutAt:L-.025-(seed&1?0:inset)
      ledge(left,right,depth,y-.125,y+.066,trim,old?30:50)
      const solid=grille===0||school||flats
      if(solid){
        wall(left,right,y+.06,y+.79,depth,paint,50,L/3,.27)
        if(modern){
          wall(left,right,y+.68,y+.79,depth+.012,trim,50)
          if(detail)for(let i=0;i<n;i++){
            const x=left+(i+.5)*(right-left)/n,d=(right-left)/n*.38
            wall(x-d,x+d,y+.19,y+.55,depth+.018,family===6?0x507c89:tint(paint,.76),50)
          }
        }
      }
      else for(const height of [.23,.53,.79])slat(left,right,depth,y+height,t)
      if(detail){
        batch.wall(at(left,depth-.034),at(right,depth-.034),y+1.036,y+1.036,t,40,1,1,at(left,depth+.034),at(right,depth+.034))
      }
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
        if(!school&&j===(r>>>3)%floors&&depth>.72){
          planter(batch,at,right-.49,depth-.248,y+.066,r)
          if(r&4)planter(batch,at,right-.93,depth-.248,y+.066,r+3)
        }
        if(!solid&&r%4===j&&!school){
          for(let i=0;i<4;i++){
            const u=(modern?left+.325:.35)+i*.56
            if(u+.52>=(modern?right:L))break
            const len=.47+((i*13+r)%6)*.09
            // Two folds across the rail, with a loose, uneven lower edge.
            const c=linen[(r+i)%7]
            const hem=k=>[at(u+k*.166-.018,depth+.061+(k%2)*.066),y+1.04-len+.028*((i+k)%3)]
            const pin=k=>[at(u+k*.166,depth+.038),y+1.047]
            for(let k=0;k<3;k++)batch.quad([hem(k),hem(k+1),pin(k+1),pin(k)],c,115,.333,1,k/3)
          }
        }
      }
    }else if(detail){
      ledge(.01,L-.01,old?.17:.26,y-.094,y+.07,trim,old?30:finish)
    }else wall(0,L,y-.12,y+.09,.08,trim,finish)
  }
  if(detail){
    const d=balcony&&floors&&whole&&(school||family!==4&&seed%3===2)?depth-.105:.085
    // Contrast the vertical piers with the plaster and cast a deep shadow
    // under the header. The posts start on the slab above the shop.
    if(modern&&!splayed&&floors&&g>=2.8&&L>=3.4){
      const colour=family===5?0xad9d8c:trim
      const w=Math.min(.43,L*.06)
      for(const u of [w/2,L-w/2]){
        wall(u-w/2,u+w/2,g,h,.128,colour,50,1,floors)
        if(family===0||family===1)wall(u-.039,u+.039,g,h,.134,t,50)
      }
      if(family===7)for(let i=1;i<n;i++)wall(i*bay-.09,i*bay+.09,g,h,.172,0x465868,56)
    }
    if(!splayed&&!old&&(rana||office||hospital||balcony||family===5||seed%3===1)&&(!shop||floors)){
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
    if(L>2.8&&flags&32){
      services(batch,at,box,wall,L,h,g,plan.cap,r,shop,old)
      if(!old&&!plan.deck&&floors&&seed%5===1)dish(batch,at,L*.27,h+plan.cap)
    }
  }
  if(commercial){
    const brand=plan.tone%4
    const metal=[0x286077,0x277d7c,0x3c5171,0x9b4d49][brand]
    const span=Math.min(9.6,L*.88),left=(L-span)/2
    const panel=Math.min(2.2,L*(seed%2?.18:.12))
    const u=seed&2?.08:L-panel-.08
    // A folded aluminium pier, with dark joints at the floor lines.
    wall(u,u+panel,g,h+.32,.32,metal,56,2,floors)
    if(detail)for(const x of [u,u+panel])batch.wall(at(x),at(x,.32),g,h+.32,0xc2c5c6,56)
    for(let j=1;j<floors;j++){
      const y=g+j*floorH
      wall(.04,L-.04,y-.31,y+.18,.33,j%2?0xd4d6d2:metal,56,n,1)
      wall(u,u+panel,y-.05,y+.015,.34,0x343941)
    }
    // One in three has a hoarding on the roof, one in three a board over the top floor.
    const rooftop=seed%3===0
    if(rooftop||seed%3===1){
      const y=rooftop?h+plan.cap+.22:h-1.76
      const height=Math.min(2.65,span*.31),d=rooftop?-.12:.48
      if(rooftop){
        // Bare sheet metal from behind, not the writing in reverse.
        wall(left,L-left,y-.03,y+height+.03,d-.05,0x7d8082,56)
        for(const x of [left+.45,L-left-.45]){
          wall(x-.06,x+.06,h,y+height,d-.09,t)
          if(detail)batch.beam(at(x,d-1.2),at(x,d-.1),h,y+height*.7,.08,t)
        }
      }
      board(batch,at(s>0?L-left:left,d),at(s>0?left:L-left,d),y,height,16+brand)
    }
    sign(left,L-left,g+.11,Math.min(1.36,span*.21),[12,22,23,32][brand],.45)
    if(floors>=4)sign(.16,Math.min(L-.16,6.8),g+floorH*2-.53,1.06,[20,6,31,7][brand],.48)
    return
  }
  if(!mapped&&(office&&!calm||hospital||school)&&L>3.6){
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
