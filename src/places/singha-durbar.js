import {withStatues} from '../statues.js'
import {civic,limewash,rich,visitor} from './civic.js'
import {beside,drawTunnel,tunnel,within} from './tunnel.js'
// Along the western processional axis, from the Prithvi Marg entrance east.
const angle=.229, c=Math.cos(angle), s=Math.sin(angle)
const point=(x,z)=>[1261+x*c-z*s,839.5+x*s+z*c]
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(p=>point(...p))
const sides=[-1,1], white=0xf4f1e9, lime=0xefeae1, stone=0xd5cfc4, slate=0x535558,
  glass=0x505d60,shutter=0x2f5a4c, bronze=0x61574b, gold=0xe8b040, red=0x944a46
const material=col=>col===glass?64:col===gold||col===bronze||col===slate?56:col===stone?52:col===lime?51:50
const scale=id=>id===56?1:id===45?2.5:id>=47&&id<=51?3:2
const court=[[39.5,176.5,13,101],[25.5,132.35,15,12.7],[26,220,14,14],[30,177,6,10.4]]
// The two paths of the south wings (OSM 46063–46074 and 46080–46088) go through them under
// arched carriage openings, three metres wide.
const range=[233,0,18,124],south=[265,54,46,16],corners=([x,z,w,d])=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]]
const ways=[
  tunnel(corners(range),[[230.23,64.67],[230.32,61.51],[230.61,59.38],[231.14,57.13],[232.01,54.62],[232.98,52.49],[233.72,51.18],[235.24,48.93],[236.82,47.06],[237.77,46.09],[239.54,44.54],[241.63,43.04],[245.1,41.2]],1.5),
  tunnel(corners(south),[[270.79,44.8],[272.76,46.61],[274.16,48.17],[275.72,50.31],[276.77,52.05],[278.11,54.98],[278.86,57.31],[279.44,60.12],[279.64,61.74],[280.29,67.95]],1.5)
]
const wayFloor=.1
const wings=[],solids=[rect(-9.5,0,4.6,4.6),...ways.flatMap(t=>t.parts.map(part=>part.map(p=>point(...p)))),rect(132,0,106,12.08),...court.map(a=>rect(...a))]
for(const sign of sides){
  solids.push(rect(20,177+sign*4,.67,.67),rect(222.45,sign*48,3.3,18))
  for(const a of [...sign<0?[[265,-54,46,16]]:[],[288,sign*23,14,46],[13,sign*6.25,8,2.5],[13,sign*12.75,8,2.5],[27,sign*13,4,4],[7,sign*30,1,32]])
    solids.push(rect(...a))
  // Curved colonnade OSM 111965840, with three passages left clear.
  for(let i=0;i<12;i++){
    const end=k=>point(71-56*Math.cos(k*Math.PI/24),sign*(15+63*Math.sin(k*Math.PI/24)))
    const p=end(i),q=end(i+1),dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz)
    wings.push([p,q,l])
    const edge=(a,t)=>[a[0]+t*dz/l,a[1]-t*dx/l]
    solids.push([edge(p,3),edge(p,-3),edge(q,-3),edge(q,3)])
  }
}
for(let i=-3.5;i<=3.5;i++)solids.push(rect(216,i*4.4,1.6,1.45))
// Formal clipped borders and paired avenues.
const trees=[]
for(const k of sides){
  for(let i=0;i<106;i++){
    trees.push([...point(79.5+i,5.56*k),'hedge',1.03,.19,angle])
    trees.push([...point(79.5+i,6.61*k),i%9<5?'rose':'marigold',1+.13*Math.cos(i),.19])
  }
  for(let i=0;i<9;i++){
    trees.push([...point(64+i*15,20*k),'ashoka',.81+.06*Math.sin(i),.19])
    trees.push([...point(63+i*15.4,36*k),'camphor',.91+.1*Math.cos(i),.19])
    if(i<8)for(let j=0;j<10;j++)trees.push([...point(64+j+15*i,k*31),'hedge',.95,.19,angle])
    for(let j=0;j<3;j++)trees.push([...point(62+i*15+j*1.5,27*k),'shrub',.9+.12*j,.19])
  }
}
export const singhaDurbar={
  trees,focus:point(224,0),arrival:1,
  visitors:sides.flatMap(k=>[visitor(point(7.7,k*5.66),angle-1.57,'listen','M07',true),
    visitor(point(213.7,k*6.6),angle-1.57,'listen','M03',true)]),
  name:'Singha Durbar',ne:'सिंहदरबार',at:[1330,1020],radius:365,far:700,
  ids:[111965840,111965827,500033146],solids,
  // Where the camera has to stay under a vault.
  vaults:ways.map(t=>({poly:t.way.map(p=>point(...p)),low:3.75})),
  stops:[[...point(1,0),'West gate'],[...point(189,0),'Singha Durbar']],
  noTrees(x,z){
    const u=(x-1261)*c+(z-839.5)*s,v=(z-839.5)*c-(x-1261)*s
    return u>-45&&u<30&&Math.abs(v)<30
  },
  noPoles(x,z){
    const u=(x-1261)*c+(z-839.5)*s,v=Math.abs((z-839.5)*c-(x-1261)*s)
    return u>-14&&u<215&&v<26||u>200&&u<222&&v<70
  },
  floor(x,z){
    const u=(x-1261)*c+(z-839.5)*s,v=Math.abs((z-839.5)*c-(x-1261)*s)
    if(u>224&&u<288){
      const w=(z-839.5)*c-(x-1261)*s
      return w>40&&w<62.5&&ways.some(t=>within(t.way,u,w))?wayFloor:null
    }
    if(u>=57&&u<=191&&((v>=14.5&&v<=41.5)||(v>=4.72&&v<=10.8)))return .19
    return null
  },
  draw:withStatues(paint,58000)
}
function* paint(b,detail,zone){
    limewash(b,white,lime)

    function box(x,z,w,d,y,h,col,id=material(col),k=1){
      const base=rect(x,z,w,d),top=k===1?base:rect(x,z,w*k,d*k),m=scale(id)
      for(let i=0;i<4;i++){
        const j=(i+1)%4
        b.wall(base[i],base[j],y,y+h,col,id,(i%2?d:w)/m,Math.hypot(h,(1-k)*(i%2?w:d)/2)/m,top[i],top[j])
      }
      b.flat(top,y+h,col,id,undefined,m)
    }
    const drum=(x,z,y,r,h,col,t=r,n=8)=>b.drum(...point(x,z),y,r,h,col,material(col),t,detail?n:Math.min(5,n))
    const face=(x,z,d,y,h,col,id=material(col),u=id===64?Math.max(1,Math.round(d/1.2)):d/scale(id),v=id===64?Math.max(1,Math.round(h/1.3)):h/scale(id))=>b.wall(point(x,z-d/2),point(x,z+d/2),y,y+h,col,id,u,v)
    const beam=(x,z,a,y,h,w,col)=>b.beam(point(x,z),point(x,a),y,h,w,col,material(col))
    const column=(x,z,y,h,r)=>b.lathe(...point(x,z),detail?
      [[r*1.36,y],[r*1.36,y+.2],[r*1.17,y+.32],[r,y+.58],[r*.87,y+h-.69],[r,y+h-.49],[r*1.4,y+h-.22],[r*1.4,y+h]]:[[r,y],[r*.9,y+h]],white,50,detail?14:6,3)
    // A continuous glass plane behind a projecting limestone surround.
    function windowBay(x,z,y,r,h,rise){
      face(x,z,2*r,y,h,glass,64,Math.round(2*r),Math.round(h/1.2))
      if(!detail)return
      const front=x-.49
      for(const k of sides){
        const a=z+k*r
        b.wall(point(x,a),point(front,a),y,y+h,stone,51,.16,h/3)
        face(front,a+k*.105,.21,y,h,white)
        b.wall(point(x,a+k*.21),point(front,a+k*.21),y,y+h,lime,51,.16,h/3)
      }
      const door=y<1&&Math.abs(z)<=12
      // Dark green louvred leaves folded back over the outer panes.
      if(!door&&x>100)for(const k of sides){
        face(x-.09,z+k*r*.7,r*.6,y,h,shutter,41,h*2.4,1)
        face(x-.12,z+k*r*.4,.07,y,h,shutter)
      }
      if(!door)box(x-.25,z,.73,2*r+.63,y-.16,.16,white,52)
      else{
        for(const k of sides)box(x-.22,z+k*(r+.105),.57,.21,0,y,white,52)
        box(x-.31,z,.71,2*r,0,.11,stone,54)
        for(const k of sides){
          box(x-.08,z+k*r*.48,.085,r*.94,.11,2.81,0x704e40,30)
          for(const a of [.29,1.59])box(x-.14,z+k*r*.48,.06,r*.72,a,1.04,0x503c31,30)
          box(x-.2,z+k*.14,.07,.06,1.08,.42,gold)
        }
        box(x-.18,z,.4,r*2,2.92,.15,0x4f433d,30)
      }
      const arc=(i,t=0)=>[z-(r+t)*Math.cos(i*Math.PI/10),y+h+(rise+t)*Math.sin(i*Math.PI/10)]
      for(let i=0;i<10;i++){
        const [a,u]=arc(i),[d,v]=arc(i+1),[e,l]=arc(i,.21),[f,m]=arc(i+1,.21)
        b.quad([[point(front,a),u],[point(front,d),v],[point(x,d),v],[point(x,a),u]],stone,51,.14,.16)
        b.quad([[point(front,e),l],[point(front,f),m],[point(x,f),m],[point(x,e),l]],lime,51,.14,.16)
        b.quad([[point(front,a),u],[point(front,d),v],[point(front,f),m],[point(front,e),l]],white,52,.18,.11)
        for(const [t,q] of [[a,u],[d,v],[z,y+h]])b.vert(point(x,t),q,glass,64,(t-z+r)/r,1-(q-y-h)/rise)
      }
    }
    function gable(x,z,d,y,h){
      for(const sign of sides){
        const end=z+sign*d/2
        b.quad([[point(x,z),y],[point(x,end),y],[point(x,end),y+.1],[point(x,z),y+h]],lime,50,d/6,h/3)
        beam(x-.05,z,end,y+h+.24,y+.24,.37,white)
        if(detail)beam(x-.17,z,end,y+h-.25,y-.25,.12,stone)
      }
      box(x,z,.7,d+.65,y-.2,.33,white)
    }
    function arch(x,z,r,y,h,depth,top){
      const arc=i=>[z-r*Math.cos(i*Math.PI/10),y+h*Math.sin(i*Math.PI/10)]
      for(let i=0;i<10;i++){
        const [a,u]=arc(i),[d,v]=arc(i+1)
        for(const f of [x,x+depth])b.quad([[point(f,a),u],[point(f,d),v],[point(f,d),top],[point(f,a),top]],white,50,(d-a)/3,(top-u)/3,a/3,u/3)
        b.quad([[point(x,a),u],[point(x,d),v],[point(x+depth,d),v],[point(x+depth,a),u]],0xbfc4c2,50,(d-a)/3,depth/3,a/3)
        if(detail)beam(x-.08,a,d,u+.14,v+.14,.14,white)
      }
    }
    function flag(x,z,y,h){
      drum(x,z,y,.075,h,slate)
      if(!detail)return
      for(const [offset,w] of [[0,2.2],[1.3,2.6]]){
        const a=y+h-offset
        for(const k of [1,.87]){
          const f=x-(1-k)*.3
          b.quad([[point(f,z),a-1.82],[point(f,z+w*k),a-1.82],[point(f,z),a-1.82+1.82*k],[point(f,z),a-1.82]],k===1?0x133b81:0xce1738,50)
        }
        for(let i=0;i<12;i++){
          const tip=j=>[point(x-.08,z+.51+.23*Math.cos(j*Math.PI/6)),a-1.23+.23*Math.sin(j*Math.PI/6)]
          b.quad([[point(x-.08,z+.51),a-1.23],tip(i),tip(i+1),[point(x-.08,z+.51),a-1.23]],white)
        }
      }
    }
    function railing(x,z,d,y){
      box(x,z,.32,d,y+.86,.18,white)
      if(!detail)return
      for(let u=-d/2+.25;u<d/2;u+=.5){
        face(x,z+u,.13,y,.9,white)
        face(x,z+u,.24,y+.23,.35,lime)
      }
    }
    if(!zone||zone==='palace'){
    // Palace courtyard and three-storey west range.
    for(const [x,z,w,d] of [[233,0,18,124],...sides.flatMap(k=>[[265,k*54,46,16],[288,k*23,14,46]])]){
      const way=ways[x===233?0:x===265&&z>0?1:-1]
      box(x,z,w,d,way?4.8:0,way?12.8:17.6,lime,50)
      if(way)drawTunnel(b,point,way,{spring:3.02,rise:1.2,top:4.8,full:17.6,wall:lime,trim:white,dado:0xb9b2a4,floor:wayFloor},detail)
      box(x,z,w+.8,d+.8,17.6,.55,white)
      box(x,z,w,d,18.15,2.1,red,57,.77)
      if(detail){
        for(let j=0;j<3;j++){
          const y=1+j*5.45,panes=(a,c,o,n)=>{
            const l=Math.hypot(c[0]-a[0],c[1]-a[1]),at=s=>[a[0]+(c[0]-a[0])*s/l,a[1]+(c[1]-a[1])*s/l]
            // The ground floor glazing stops at the surround of an opening.
            for(let [s,e] of way&&!j?beside(way,a,c,.7):[[0,l]]){
              s=Math.max(1,s);e=Math.min(l-1,e)
              if(e-s<.5)continue
              const [p,q]=[at(s),at(e)].map(([x,z])=>point(x+o[0],z+o[1]))
              b.wall(p,q,y,y+3.15,glass,64,Math.max(1,Math.round((e-s)/n)),n===1.2?2:3)
            }
          }
          panes([x+w/2,z-d/2],[x+w/2,z+d/2],[.04,0],1.2)
          for(const k of sides)panes([x-w/2,z+k*d/2],[x+w/2,z+k*d/2],[0,.04*k],1.3)
        }
      }
    }
    for(const k of sides)box(224,38*k,1,48,0,.65,stone,54)
    for(const [y,h,w] of [[5.45,.46,1.3],[10.87,.28,.8],[16.82,.35,1],[17.4,.48,1.7]])
      box(224,0,w,124,y,h,white)
    for(let i=-15;i<=15;i++){
      if(detail&&i%4===0)yield
      const z=i*4
      if(Math.abs(i)>=10&&Math.abs(i)<=14)continue
      for(let j=0;j<3;j++)windowBay(223.93,z,.7+5.45*j,1.06,3.28,.85)
      if(detail){
        box(223.75,z+1.8,.56,.45,.65,16.2,white)
        for(const y of [5,10.55,16.35])box(223.7,z+1.8,.68,.75,y,.34,white)
      }
    }
    yield
    for(const k of sides){
      const z=k*48
      box(222.6,z,3,18,0,18,lime,50)
      yield
      for(let i=-1;i<=1;i++){
        for(let j=0;j<3;j++)windowBay(221.04,z+i*5,.7+5.45*j,1.25,3.25,1.03)
        if(detail)for(const t of sides)column(220.95,z+i*5+t*1.92,0,17.6,.34)
      }
      gable(220.95,z,18,17.9,2.7)
      railing(223.6,k*30,22,18.13)
    }
    yield
    for(const y of [5.34,13.6]){
      box(219.5,0,9.4,33,y,.66,white)
      if(detail){
        b.flat(rect(219.5,0,9.35,32.9),y-.025,0x788782,50,undefined,3)
        box(214.76,0,.24,33,y+.12,.12,0x92897e)
        for(let i=-29;i<=29;i++)face(214.72,i*.55,.24,y+.24,.13,stone)
      }
      box(219.5,0,9.74,33.5,y+.4,.19,stone)
      railing(215.05,0,33,y+.66)
    }
    yield
    for(let i=-3;i<=3;i++)arch(215.2,i*4.4,1.48,3.08,1.55,1.6,5.34)
    yield
    for(let i=-3.5;i<=3.5;i++){
      const z=i*4.4
      box(216,z,1.6,1.44,0,5.34,lime,50)
      box(216,z,1.92,1.77,0,.45,white)
      box(216,z,1.91,1.82,4.94,.4,white)
      for(const k of sides){
        const a=z+k*.47
        column(215.68,a,6,7.6,.41)
        if(detail){
          box(215.68,a,1.19,.93,13.47,.13,white)
          column(215.16,a,0,4.94,.19)
          drum(215.16,a,4.6,.2,.34,bronze,.32)
        }
      }
    }
    gable(214.68,0,17,14.17,2.9)
    if(detail){
      yield
      for(const z of [-5,0,5]){
        box(225.4,z,2.6,3.1,18.15,1.26,lime)
        face(224.04,z,2.5,18.25,.94,glass)
        face(224,z,.11,18.22,1,white)
        gable(224,z,3.2,19.38,.68)
      }
      yield
      for(const k of sides){
        box(219.4,k*16.31,9.2,.2,6.9,.14,white)
        for(let i=0;i<17;i++)box(215.4+i*.5,k*16.31,.12,.14,6,.92,white)
        for(let i=0;i<5;i++){
          const z=k*(20+i*4)
          box(223.7,z,1.9,3.9,5.64,.24,white)
          railing(222.87,z,4,5.86)
        }
      }
    }
    flag(215,0,16.83,7)
    yield
    if(detail&&rich)yield* civic.colonnade(b,point,angle)
    }
    if(!zone||zone==='gate'){
    // West gate. The two leaves stand open inside the vaulted passage.
    for(const [p,q,l] of wings){
      const a=Math.atan2(q[1]-p[1],q[0]-p[0])
      b.box((p[0]+q[0])/2,(p[1]+q[1])/2,l+.25,6,0,5.3,white,a,51,51)
      b.beam(p,q,5.54,5.54, .47,stone,52)
      if(detail){
        b.beam(p,q,6.35,6.35,.18,white,50)
        for(let i=0;i<12;i++)b.wall([p[0]+(q[0]-p[0])*i/12,p[1]+(q[1]-p[1])*i/12],[p[0]+(q[0]-p[0])*(i+.35)/12,p[1]+(q[1]-p[1])*(i+.35)/12],5.4,6.25,white,50)
      }
    }
    for(const k of sides){
      b.flat(rect(10,k*6.235,22,2.65),.088,white,54,undefined,2)
      b.flat(rect(10,k*12.8,22,2.7),.088,white,54,undefined,2)
      b.flat(rect(33,k*9.45,24,9.07),.089,white,60,undefined,2)
    }
    b.flat(rect(10,0,22,9.82),.086,white,47,undefined,3)
    arch(9,0,5,8.35,2.74,8,11.7)
    box(13,0,8,10,11.7,.2,white)
    gable(8.87,0,11,11.79,2)
    for(const k of sides){
      const z=9.5*k
      yield
      arch(9,z,2,4,1.9,8,7.6)
      for(const a of [6.25*k,12.75*k]){
        box(13,a,8,2.5,0,7.6,lime,50)
        box(13,a,8.6,2.86,0,.62,stone)
        box(13,a,8.7,2.86,7,.59,white)
        for(const u of sides){
          column(8.87,a+u*.56,.62,6.1,.42)
          if(detail)drum(8.87,a+u*.56,6.7,.39,.3,bronze,.56)
        }
        drum(8.94,a,7.58,.46,1.1,gold,.04)
        if(detail){
          box(8.67,a,.56,1.45,7.49,.32,stone)
          drum(8.56,a,7.81,.51,.64,bronze,.3)
          drum(8.56,a,8.45,.31,.71,gold,.05)
          for(let j=0;j<6;j++)face(8.96,a,.48,.75+j*.96,.78,stone)
        }
      }
      box(13,z,8,9,7.6,5.1,lime,50)
      for(const j of [-1,0,1]){
        const u=z+2.49*j,r=j?.58:1.31
        windowBay(8.96,u,8.45,r,1.93,r)
        if(detail)for(let t=-r+.1;t<r;t+=.25)face(8.91,u+t,.05,8.46,1.95,bronze)
      }
      if(detail){
        box(8.93,z,.64,9.2,8.22,.26,white)
        box(8.86,z,.61,9.1,11.99,.18,stone)
        for(let j=-9;j<=9;j++)box(8.79,z+j*.46,.58,.22,12.16,.12,white)
        for(const t of sides)box(8.9,z+t*4.13,.43,.52,8.48,3.51,white)
      }
      box(13,z,8.87,9.69,12.28,.52,white)
      railing(8.77,z,9.61,12.8)
      // Round russet domes on low drums, the gate's best known outline.
      box(13,z,7.6,8.4,12.8,.34,white)
      const r=3.9,H=14.35
      b.lathe(...point(13,z),[[r-.2,13.1],[r-.2,H-.25],[r+.12,H-.2],[r+.12,H],[r,H],[r*.985,H+.8],[r*.9,H+1.75],[r*.73,H+2.6],[r*.48,H+3.2],[r*.2,H+3.5],[.3,H+3.56]],white,51,detail?32:10)
      b.lathe(...point(13,z),[[r+.05,H+.02],[r*.985+.05,H+.82],[r*.9+.05,H+1.77],[r*.73+.05,H+2.62],[r*.48+.05,H+3.23],[r*.2,H+3.54],[.3,H+3.6]],0xa4584a,57,detail?32:10)
      if(detail)for(let i=0;i<16;i++){
        const at=q=>point(13+q*Math.cos(i*Math.PI/8),z+q*Math.sin(i*Math.PI/8))
        for(const [q,h,u,l] of [[1.02,.1,.92,1.78],[.92,1.78,.5,3.22]])b.beam(at(r*q),at(r*u),H+h+.08,H+l+.08,.1,0x7d4036,56)
        b.box(...at(r-.12),.2,.55,13.3,.75,0x3f5a55,angle+i*Math.PI/8,64,64)
      }
      drum(13,z,H+3.56,.36,.3,gold,.5,12)
      drum(13,z,H+3.86,.42,1.1,gold,0,12)
      gable(8.6,z,5.2,6.39,.99)
      if(detail){
        for(let i=0;i<19;i++){
          const x=9.3+i*.25,h=5+.5*Math.sin(i*Math.PI/18)
          box(x,4.81*k,.07,.08,0,h,slate)
          drum(x,4.81*k,h,.085,.21,gold,0,5)
          if(i%2===0)drum(x,4.81*k,1.02,.091,.14,gold,.091,6)
        }
        for(const y of [.38,4.76])box(11.55,4.81*k,4.8,.12,y,.15,gold)
      }
      box(27,k*13,4,4,0,3.17,white)
      face(24.96,k*13,3.6,1,1.69,glass)
      box(27,k*13,4.8,4.8,3.17,1.4,red,57,.16)
      flag(24,k*9,0,12)
      b.flat(rect(10,k*9.5,20,3.88),.087,white,54,undefined,2)
      box(7,30*k,1,32,0,1.46,lime,51)
      for(const y of [1.46,2.71])box(7,30*k,.24,32,y,.16,slate)
      if(detail)for(let i=14;i<=46;i++){
        if(i%4===2)box(7,k*i,1,1,1.46,1.62,white)
        if(i<46)for(let j=0;j<5;j++)face(7,k*(i+j*.2),.065,1.56,1.38,bronze)
      }
    }
    if(detail&&rich)civic.guardhouse(b,point,angle)
    if(rich)civic.shah(b,point,angle,detail)
    }
    if(!zone||zone==='garden'){
    for(const [x,z,w,d,id] of [[33,0,24,9.82,47],[51,0,12,29,60],[68,0,22,10.4,54],[188,0,6,10.4,54],[195,0,8,54,60],[202.5,0,7,54,47],[215,0,18,122,54]])
      b.flat(rect(x,z,w,d),.105,white,id,undefined,scale(id))
    // Formal lawns, canal, sculpture and lamps.
    yield
    for(const k of sides){
      for(const [z,d] of [[28,27],[7.76,6.08]]){
        const lawn=rect(124,z*k,134,d)
        b.flat(lawn,.19,0x9fdc8c,45,undefined,2.5)
        for(let i=0;i<4;i++)b.wall(lawn[i],lawn[(i+1)%4],0,.19,stone,54)
      }
      b.flat(rect(124,12.65*k,134,3.72),.105,white,60,undefined,2)
      box(132,k*4.48,106,.46,0,.56,stone,54)
      box(132,k*4.48,106,.6,.56,.12,white,52)
      if(detail)for(let i=0;i<9;i++){
        const x=62+i*16,z=14.5*k
        drum(x,z,0,.34,.6,slate,.18)
        drum(x,z,.6,.11,3.4,bronze,.07)
        drum(x,z,4,.13,.26,bronze,.36)
        b.drum(...point(x,z),4.26,.31,.48,0xfff3ce,89,.37,8)
        drum(x,z,4.74,.43,.37,bronze,.03)
      }
    }
    b.flat(rect(132,0,106,8.54),.41,0x7fc4ee,44)
    if(detail&&rich)for(const k of sides){
      box(132,4.235*k,106,.05,.34,.34,0x3f86c6,42)
      for(let i=0;i<53;i++)box(80+2*i,4.48*k,1.968,.64,.685,.045,i%3?lime:stone,54)
      for(let j=0;j<8;j++){
        const x=68.5+j*15
        box(x,k*29,10,1.63,.2,.036,stone,60)
        for(const u of [-1,1]){
          box(x+u*.81,k*29,.16,.51,.23,.43,slate,56)
          box(x+u*.81,k*29.2,.11,.13,.57,.66,slate,56)
        }
        for(let i=0;i<4;i++)box(x,k*(28.75+i*.13),2.1,.118,.66,.07,0x976346,30)
        for(let i=0;i<3;i++)box(x,k*29.19,2.1,.083,.83+i*.14,.11,0xa97554,30)
      }
    }
    box(79,0,.47,9,0,.68,white,52)
    yield* civic.cascade(b,point,angle,184.72,detail&&rich)
    function basin(x,r,y){
      const n=detail?24:10
      const edge=i=>point(x+r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n))
      for(let i=0;i<n;i++)for(const p of [point(x,0),edge(i),edge(i+1)]){
        b.vert(p,y,white,44,p[0],p[1])
      }
    }
    for(const x of [85,108,132,156,180]){
      yield
      drum(x,0,.41,1.5,.26,stone,1.32,16)
      drum(x,0,.67,.61,1.35,lime,.31)
      drum(x,0,2.02,.41,.58,stone,1.65,16)
      basin(x,1.58,2.63)
      if(detail)b.lathe(...point(x,0),[[1.5,2.54],[1.66,2.59],[1.67,2.69],[1.57,2.7],[1.54,2.59]],white,52,24)
      if(detail)b.lathe(...point(x,0),[[.51,2.64],[.41,2.87],[.27,3.54],[.23,3.78],[.33,4.04]],white,52,16)
      else drum(x,0,2.67,.43,1.1,stone,.22)
      if(detail){
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3
          drum(x+.23*Math.cos(a),.23*Math.sin(a),2.67,.16,.94,lime,.06)
        }
        b.blob(...point(x+.045,0),4.58,.21,.2,.21,bronze,56,10)
        b.blob(...point(x-.19,0),4.44,.064,.067,.046,stone,52,8)
        b.blob(...point(x,0),4.11,.23,.21,.43,lime,52,10)
      }
      drum(x,0,3.77,.22,.48,white,.44)
      b.blob(...point(x,0),4.46,.215,.275,.21,stone,52,detail?10:5)
      drum(x,0,4.68,.11,.24,lime,.18)
      if(detail)for(const k of sides){
        beam(x,k*.31,k*.72,4.13,4.65,.14,lime)
        beam(x,k*.72,k*.54,4.65,5.1,.14,white)
      }
      drum(x,0,4.92,.57,.23,white,.83)
      if(detail){
        basin(x,.78,5.18)
        b.lathe(...point(x,0),[[.79,5.13],[.85,5.23],[.76,5.23],[.76,5.14]],white,52,16)
        drum(x,0,5.2,.09,.46,0xbadbd7,.02)
        for(const k of sides)for(let j=0;j<5;j++){
          const a=j/5,d=(j+1)/5
          beam(x,k*(.73+.64*a),k*(.73+.64*d),5.19-2.5*a*a,5.19-2.5*d*d,.044,0xb7e2de)
        }
      }
    }
    }
    if(!zone||zone==='court'){
    // Supreme Court, terracotta wings and covered central drop-off.
    for(const [x,z,w,d] of court){
      box(x,z,w,d,0,12,0xd69673,50)
      box(x,z,w+1.7,d+1,12,2.1,0xb88067,58,.68)
      if(detail)for(let j=0;j<3;j++){
        face(x-w/2-.04,z,d-.7,1+j*3.7,2.1,glass,64,Math.round(d/1.3),2)
        for(const k of sides)b.wall(point(x-w/2,z+k*(d/2+.04)),point(x+w/2,z+k*(d/2+.04)),1+j*3.7,3.1+j*3.7,glass,64,Math.round(w/1.3),2)
      }
    }
    box(23,177,8,11,3.65,.51,0xa66047)
    face(26.95,177,6,0,3.64,glass)
    if(detail){
      for(let j=-2;j<=2;j++)box(26.88,177+j*1.5,.14,.1,0,3.64,bronze)
      box(26.87,177,.16,6,2.72,.1,bronze)
      for(const k of sides)box(26.77,177+k*.16,.12,.06,.96,.51,gold)
      box(18.91,177,.22,9,3.69,.78,bronze)
      box(18.78,177,.08,8.8,4.36,.06,gold)
      box(18.78,177,.08,8.8,3.73,.06,gold)
      railing(19.15,177,11,4.16)
      b.flat(rect(19,177,15.8,12),.089,white,60,undefined,2)
    }
    for(const k of sides)box(20,177+k*4,.67,.67,0,3.65,0xbe7050)

    }
}
singhaDurbar.sections=[
  ['palace',252,0,90,33000],['gate',42,0,88,17500],
  ['garden',124,0,110,22000],['court',34,177,58,2500]
].map(([zone,x,z,radius,count])=>({
  name:singhaDurbar.name,at:point(x,z),radius,far:785,
  draw:withStatues((b,d)=>paint(b,d,zone),count)
}))
