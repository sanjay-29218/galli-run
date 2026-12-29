import {tint} from './batch.js'
import {mix} from './houses-plan.js'
// Winter field crops for the near strips. The street shader (ids 110-112)
// cuts real blade / leaf silhouettes out of every card using vUV; here we build
// curved, tapered cards with soft bent normals and vary height, turn and tint.
// Five planted kinds match the ground shader's crop-code bands:
//   0..47    cabbage / cauliflower rosettes
//   48..137  leafy greens (saag, radish, spinach)
//   138..163 mustard in yellow bloom
//   164..181 bare tilled earth
//   182..215 rice stubble / straw
//   216..235 young wheat
//   236..255 bare tilled earth

export const kindOf=code=>code<48?0:code<138?1:code<164?2:code<182?3:code<216?4:code<236?5:3
export const planted=code=>kindOf(code)!==3

const PROF={
  1:[.84,.90],
  2:[.74,1.0,.84],
  3:[.62,.97,.96,.66],
  leaf1:[.48,.92],
  leaf2:[.36,.96,.84],
  leaf3:[.30,.86,1.0,.64],
}

// One curved, tapering plant card. `az` is the azimuth (0 = +z south) the card
// leans toward, `tilt` its angle from vertical. UV.y runs base (0) to tip (1)
// so the shader's blade mask follows the bend; UV.x spans `u0..u1` blade ids,
// so a wider card naturally carries a fuller spray of blades.
export function card(b,x,z,y,az,tilt,len,wid,droop,curl,u0,u1,segs,prof,col,id,nAmt){
  const sa=Math.sin(az),ca=Math.cos(az),wx=ca,wz=-sa
  const st=Math.sin(tilt),ct=Math.cos(tilt)
  const nx=sa*nAmt,ny=1,nz=ca*nAmt
  let pl=null
  for(let j=0;j<=segs;j++){
    const t=j/segs
    const out=st*len*t+curl*len*t*t
    const yy=y+Math.max(-.015,ct*len*t-droop*len*t*t)
    const hw=wid*.5*prof[j]
    const cx=x+sa*out,cz=z+ca*out
    const cur={lx:cx-wx*hw,lz:cz-wz*hw,rx:cx+wx*hw,rz:cz+wz*hw,y:yy,t}
    if(pl){
      b.vert([pl.lx,pl.lz],pl.y,col,id,u0,pl.t,[nx,ny,nz])
      b.vert([pl.rx,pl.rz],pl.y,col,id,u1,pl.t,[nx,ny,nz])
      b.vert([cur.rx,cur.rz],cur.y,col,id,u1,t,[nx,ny,nz])
      b.vert([pl.lx,pl.lz],pl.y,col,id,u0,pl.t,[nx,ny,nz])
      b.vert([cur.rx,cur.rz],cur.y,col,id,u1,t,[nx,ny,nz])
      b.vert([cur.lx,cur.lz],cur.y,col,id,u0,t,[nx,ny,nz])
    }
    pl=cur
  }
}

// Everything but cabbage grows as rows. One piece of a row is a pair of long
// cards that lean apart, each carrying many blades, so rows close up as in a
// sown field for a few triangles a metre. Height is that of the longest blade.
const ROWS={
  1:{h:.36,lean:.27,blades:6,id:110,low:0x7fae52,high:0x9cc067},
  2:{h:1.22,lean:.19,blades:10,id:111,low:0x669042,high:0x8da951},
  4:{h:.21,lean:.085,blades:24,id:112,low:0xd9bd84,high:0xeed9a6},
  5:{h:.25,lean:.125,blades:29,id:110,low:0x649745,high:0x91b352},
}
const blend=(a,b,t)=>[16,8,0].reduce((n,s)=>n|Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s,0)
export function rowPiece(b,x0,z0,x1,z1,code,r,far){
  const k=kindOf(code),R=ROWS[k],L=Math.hypot(x1-x0,z1-z0)
  if(!R||L<.3)return
  const ax=(x1-x0)/L,az=(z1-z0)/L,px=-az,pz=ax
  const H=R.h*(far?.84:1)*(.80+((r>>>3)&15)*.026)*(.9+(code*37%16)*.013),y=-.03
  const u=3+(r>>>12)%170,n=Math.max(2,Math.round(L*R.blades*(far?.62:1)))
  for(let side=far?1:-1;side<=1;side+=2){
    const lean=R.lean*(.75+((r>>>(side>0?7:10))&7)*.08)*side,foot=.035*side+(((r>>>5)&7)-3.5)*.014
    const col=blend(R.low,R.high,((r>>>(side>0?14:17))&15)/15),u0=u+(side>0?0:n+3)
    const N=[px*side*.8,1,pz*side*.8],slide=(((r>>>20)&7)-3.5)*.02
    // The front card bends over in two steps, the one behind is straight.
    const steps=far||k===4||side>0?[[0,0],[1,1]]:[[0,0],[.55,.34],[1,1]]
    let last=null
    for(const [t,o] of steps){
      const d=foot+(far?.3:1)*lean*o,s=slide*t,h=y+H*t*(1-.10*o)
      const now=[[x0+px*d+ax*s,z0+pz*d+az*s],[x1+px*d+ax*s,z1+pz*d+az*s],h,t]
      if(last){
        const [P,Q,g,v]=last,[S,T,i,w]=now
        for(const [c,hh,uu,vv] of [[P,g,u0,v],[Q,g,u0+n,v],[T,i,u0+n,w],[P,g,u0,v],[T,i,u0+n,w],[S,i,u0,w]])b.vert(c,hh,col,R.id,k===1?-uu:uu,vv,N)
      }
      last=now
    }
  }
}

// Cabbage and cauliflower stand alone: a low rosette of broad leaves.
export function cabbage(b,x,z,r,far){
  const s=.86+((r>>>3)&15)*.021,H=.40*s,u=3+(r>>>12)%170,a0=(r>>>8)%628/100
  const col=blend(0x7ea57c,0xa3c394,((r>>>5)&15)/15)
  if(far){card(b,x,z,-.03,a0,.9,H,H*1.7,.22,.24,-u,-u-2,1,PROF.leaf1,col,110,.6);return}
  for(let i=0;i<2;i++)card(b,x,z,.016,a0+i*2.9,.28,H*.64,H*.81,.07,.06,-u,-u-1,1,PROF.leaf1,r%3?0xb6c785:0xe2dea8,110,.55)
  for(let i=0;i<4;i++)card(b,x,z,-.025,a0+i*1.571+((r>>(i*3+2))&7)*.04,.74+((r>>(i+1))&3)*.086,H*(.88+((r>>(i+4))&3)*.07),H*1.15,.16,.19,-u-i*3,-u-i*3-1,2,PROF.leaf2,tint(col,.92+i*.035),110,.8)
}

// A straw stack: golden hay-coloured mound with a skirt of drooping straw
// cards, so the silhouette and surface both read as straw.
export function strawStack(b,x,z,a,f){
  const s=.88+((f>>4)&15)*.019,c=tint(0xcfab61,.88+((f>>9)&15)*.011)
  // A stepped, rounded mound: broad skirt, layered thatch tiers and a crown.
  const prof=[[1.14,-.06],[1.06,.06],[.98,.18],[.95,.2],[.9,.4],[.85,.42],[.76,.56],[.68,.58],[.56,.72],[.34,.84],[.15,.93],[0,.99]]
  b.lathe(x,z,prof.map(([r,h])=>[r*s,h*s]),c,63,14,1.25)
  // Fine straw sprays hanging out and down from the skirt and two upper tiers.
  for(let i=0;i<36;i++){
    const r=mix(f+i*97+(i%3)*31),tier=i%3,az=i*6.283/36+((r&15)*.004)
    const rad=(tier===0?1.15:tier===1?.88:.58)*s,hh=(tier===0?.02:tier===1?.42:.72)*s
    const px=x+Math.sin(az)*rad,pz=z+Math.cos(az)*rad
    card(b,px,pz,hh,az,1.32+((r>>4)&7)*.035,(.30+((r>>8)&7)*.02)*s,(.32+(r&7)*.011)*s,.22,.12,3+r%70,9+r%70,1,PROF[1],tint(tier?0xd2b273:0xc2a366,.9+((r>>11)&15)*.011),112,.85)
  }
  // A small loose crown of straw at the apex.
  for(let i=0;i<4;i++){
    const r=mix(f+611+i*53),az=i*1.57+(r&15)*.02
    card(b,x,z,.9*s,az,.2+((r>>3)&7)*.05,.24*s,.26*s,.05,.08,11+r%30,17+r%30,1,PROF[1],tint(0xd9b970,.9+((r>>7)&7)*.012),112,.7)
  }
}
