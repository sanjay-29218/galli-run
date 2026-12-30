/*city*/import {atHallan} from './pokhara/places/hallan-plan.js'
/*end*/import {inflateSync} from 'fflate'
import {map} from './dressing-map.js'
import {dressMaterial} from './dressing-art.js'

const tiles=new Map(),obstacles=new Map(),key=(i,j)=>i*8192+j
const silk=[0x1e5ad8,0xfff9ea,0xf32434,0x00a668,0xffca14]
const iron=0x343034,gold=0xf6b349
function bucket(table,id,item){
  if(!table.has(id))table.set(id,[])
  table.get(id).push(item)
}
function load(small){
  tiles.clear();obstacles.clear()
  const raw=map?inflateSync(Uint8Array.fromBase64?Uint8Array.fromBase64(map):Uint8Array.from(atob(map),c=>c.charCodeAt(0))):globalThis.galliPack?.dressingMap
  const rows=new Int32Array(raw.buffer,raw.byteOffset,raw.byteLength>>2)
  for(let k=0;k<rows.length;k+=7){
    const t=rows[k],s=rows[k+6]
    if(t&&small&&(s&1))continue
    const x=rows[k+1]/100,z=rows[k+2]/100,X=rows[k+3]/100,Z=rows[k+4]/100
    const d=Math.hypot(X-x,Z-z),u=(X-x)/d,v=(Z-z)/d
    if(!d)continue
/*city*/    // The houses at Hallan Chowk bring their own boards.
    if(globalThis.POKHARA&&t===4&&atHallan(x,z))continue
/*end*/    bucket(tiles,key(Math.floor(x/64),Math.floor(z/64)),{t,x,z,X,Z,u,v,d,h:rows[k+5]/100,s})
    if(t>=6&&t<=9){
      for(const a of [-1,0,1]){
        const r=t===9?.65:.34,off=a*(t===9?.78:.46),p=x+off*v,q=z-off*u
        bucket(obstacles,key(Math.floor(p/16),Math.floor(q/16)),[p,q,r])
      }
    }
  }
}
// Whether anything hangs or stands in a 64 m tile.
export const dressed=(i,j)=>tiles.has(key(i,j))
export function marketStalls(x,z,visit){
  const i=Math.floor(x/64),j=Math.floor(z/64)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)
    for(const s of tiles.get(key(a,b))??[])if(s.t>=6&&s.t<=8)visit(s)
}
export function marketNear(x,z,out,r=1){
  const i=Math.floor(x/16),j=Math.floor(z/16)
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
    for(const p of obstacles.get(key(a,b))??[])if((x-p[0])**2+(z-p[1])**2<(r+p[2])**2){
      if(!out)return true
      out.push(p)
    }
  }
  return false
}
function line(b,p,q,y,h,w=.022,c=iron){
  b.quad([[p,y-w],[q,h-w],[q,h],[p,y]],c)
}
function festoon(b,{t,x,z,u,v,d,h,s},near){
  const roof=t===5,market=t===2,point=(a,k=0)=>[x+u*a-v*k,z+v*a+u*k]
  if(roof){
    for(const a of [0,d])b.drum(...point(a),h-.2,.035,2.5,iron,40,.03,5)
    h+=2.22
  }
  const sag=roof?.42:Math.min(.94,h-5.17,.36+d*.034),y=a=>h-4*sag*a/d*(1-a/d)
  const n=Math.max(4,Math.round(d/(near?.49:.63))),step=d/n
  for(let i=0;i<n;i++){
    const a=i*step,e=a+step,m=(a+e)/2,p=point(a),q=point(e)
    line(b,p,q,y(a),y(e))
    if(market){
      if(i%4===0&&i+3<=n){
        const end=a+step*2.8
        b.quad([[point(a,.09),y(a)-.55],[point(end,.07),y(end)-.55],[point(end),y(end)],[p,y(a)]],0xffffff,79,.99,.99,(s+i)%44+.005)
      }
    }else{
      const len=.43+.11*Math.sin(23*i+s),k=.14+.08*Math.sin(i*5+s),c=silk[(i+s)%5]
      if(!roof&&s%3===0/*city*/&&!globalThis.POKHARA/*end*/){
        b.vert(p,y(a),c,40,0,0);b.vert(q,y(e),c,40,1,0);b.vert(point(m,k),y(m)-len-.1,c,40,.5,1)
      }else{
        const end=e-.051
/*city*/        if(globalThis.POKHARA)b.quad([[point(a+.045,k*.6),y(a)-len],[point(end,k*.6),y(end)-len],[point(end),y(end)],[point(a+.045),y(a)]],c,115,.4,.4)
        else/*end*/
        b.quad([[point(a+.045,k),y(a)-len],[point(end+.04,k+.065),y(end)-len+.04],[point(end),y(end)],[p,y(a)]],c,100,.99,.99,143.005)
      }
    }
    if((t===1||market)&&i%2===0){
      // Only the centre bulb needs a light-field stamp. Fractional ids
      // round to the same emissive surface in the fragment shader.
      const l=y(a)-.65,end=Math.min(d,a+step*2)
      line(b,point(a),point(end),l,y(end)-.65,.018)
      if(!i||!near&&i%4)continue
      b.quad([[point(a-.06),l-.117],[point(a+.06),l-.117],[point(a+.046),l],[point(a-.046),l]],0xffedbe,i===2*Math.floor(n/4)?89:89.1)
    }
  }
  if(market)for(let j=0;j<4;j++){
    const h0=a=>y(a)+.12+j*.13+(.12*j-.29)*Math.sin(Math.PI*a/d)
    for(let i=0;i<6;i++){
      const a=d*i/6,e=d*(i+1)/6
      line(b,point(a),point(e),h0(a),h0(e),j?.026:.06)
    }
  }
}
function rack(b,at,box,t,s){
  const cloth=t===6?s%5<3:t===7?s%4===0:s%2
  if(cloth){
    for(const a of [-.66,.66]){
      box(a,0,.04,.04,.02,1.65,iron)
      box(a,0,.09,.42,.02,.055,iron)
    }
    box(0,0,1.42,.045,1.62,.05,gold)
    if(t===6&&s%5===1){
      for(let i=-1;i<=1;i++){
        const a=.42*i,c=[0xb24330,0x30496a,0x718335][i+1]
        line(b,at(a-.11,0),at(a,0),1.44,1.65,.032)
        line(b,at(a,0),at(a+.11,0),1.65,1.44,.032)
        box(a,0,.37,.28,.84,.62,c)
        box(a,.155,.31,.105,.89,.26,iron)
        box(a,.135,.39,.06,1.32,.09,0xe7ad45)
      }
      return
    }
    if(t===6&&s%5===2){
      // Carved masks hanging from the crossbar.
      for(let i=-1;i<=1;i++){
        const a=i*.43,y=1.24-.13*(i+1)
        line(b,at(a,0),at(a+.01,0),1.65,y,.022)
        b.blob(...at(a,0),y,.185,.235,.105,i?0xb53723:0x255264,40,5)
        for(const k of [-1,1]){
          const x=a+.078*k
          b.wall(at(x-.046,.102),at(x+.046,.102),y,y+.056,0xffecaf)
          b.wall(at(x-.014,.104),at(x+.014,.104),y,y+.046,iron)
          line(b,at(x,.022),at(x+.078*k,.01),y+.16,y+.3,.046,gold)
        }
        b.wall(at(a-.074,.1),at(a+.074,.1),y-.115,y-.08,gold)
      }
      return
    }
    const n=t===8?2:6
    for(let i=0;i<n;i++){
      const a=-.62+i*1.24/n,e=a+1.19/n,c=n===2?0xffffff:silk[(s+i)%5]
      const y=.23+((s+i*7)%8)*.038
      b.quad([[at(a,.12),y],[at(e,.14),y+.02],[at(e,.025),1.66],[at(a,.025),1.66]],c,102,.99,.99,140.005+(s+i)%3)
      b.wall(at(a,.13),at(e,.15),y+.05,y+.09,gold)
    }
  }else if(t===7&&s%4!==1){
    for(let i=-1;i<=1;i++){
      const p=at(i*.47,0),h=s%2?.47:.25
      b.drum(...p,.015,.17,h,0xd6af73,41,.225,8)
      b.drum(...p,h,.195,.115,[0xed9b20,0xa33018,0x8ab535][i+1],40,.066,8)
      if(s%2===0)for(let j=-1;j<=1;j++)b.drum(...at(i*.47+j*.1,.025),h+.07,.07,.1,0x75992c,40,.035,5)
    }
  }else{
    for(const a of [-.59,.59])box(a,0,.06,.39,.02,.68,0x653429)
    box(0,0,1.42,.51,.68,.09,0x763127)
    for(let i=-1;i<=1;i++){
      const p=at(i*.45,0)
      b.lathe(...p,[[.09,.77],[.176,.83],[.196,.96],[0,.82]],gold,56,8)
    }
  }
}
function rickshaw(b,at,box){
  const red=0xbc202a,green=0x087663
  for(const [a,k] of [[-.8,-.53],[-.8,.53],[.87,0]]){
    const p=(i,r)=>[at(a+r*Math.sin(i*Math.PI/9),k),.37+r*Math.cos(i*Math.PI/9)]
    for(let i=0;i<18;i++){
      b.quad([p(i,.35),p(i+1,.35),p(i+1,.295),p(i,.295)],iron)
      const rim=(j,w)=>[at(a+.35*Math.sin(j*Math.PI/9),k+w),.37+.35*Math.cos(j*Math.PI/9)]
      b.quad([rim(i,-.025),rim(i+1,-.025),rim(i+1,.025),rim(i,.025)],iron)
      line(b,at(a,k),p(i,.3)[0],.37,p(i,.3)[1],.012,0xa49e8c)
    }
  }
  const bar=(a,y,c,h,k=0)=>b.beam(at(a,k),at(c,k),y,h,.048,green)
  bar(-.8,.39,.16,.36);bar(.16,.36,.69,.94);bar(.87,.37,.64,1.19);bar(.69,.94,.04,.86);bar(.16,.36,.04,.9)
  box(.64,0,.055,.58,1.15,.05,iron);box(.04,0,.26,.19,.87,.08,iron)
  box(-.76,0,1,.98,.46,.19,green);box(-.92,0,.59,.98,.7,.16,red)
  box(-1.19,0,.11,1,.84,.62,red)
  for(const y of [.51,.86,1.38])box(-1.255,0,.04,1.01,y,.043,gold)
  for(const k of [-.36,.36])box(-1.277,k,.035,.11,.53,.1,red)
  box(-1.255,0,.035,.6,1.01,.21,green)
  for(const k of [-.49,.49]){
    bar(-.45,.6,-.31,1.77,k);bar(-1.22,.65,-1.17,1.8,k)
    box(-.82,k,.82,.075,.96,.068,gold)
  }
  for(let i=0;i<8;i++){
    const a=i*.14-.56,h=k=>1.77+.24*Math.cos(k*2.8)
    b.quad([[at(-1.29,a),h(a)],[at(-.21,a),h(a)],[at(-.21,a+.14),h(a+.14)],[at(-1.29,a+.14),h(a+.14)]],i%2?red:0xffb321)
  }
}
export function dressing(material,small,crops){
  if(material)dressMaterial(material)
  if(crops&&crops!==material)dressMaterial(crops)
  load(small)
  return (b,i,j,near)=>{
    for(const row of tiles.get(key(i,j))??[]){
      const {t,x,z,X,Z,h,u,v,s}=row
      const at=(a,k)=>[x+v*a+u*k,z-u*a+v*k]
      const box=(a,k,w,d,y,H,c)=>b.box(...at(a,k),w,d,y,H,c,Math.atan2(-u,v))
      if(t===0){
        const f=Math.sign(s)
        b.flat([[x,z],[X,Z],[X+v*s*.1,Z-u*s*.1],[x+v*h*f,z-u*h*f]],.026,0xf3e6d5,60,undefined,2.4)
      }else if(t<=3||t===5)festoon(b,row,near)
      else if(t===4){
        for(const y of [h+.18,h+1.43])line(b,at(0,-.05),at(0,1.23),y,y,.062)
        // The two printed faces close the box. A backing plane immediately
        // beneath them fights for depth on lower precision framebuffers.
        const corners=[at(-.075,1.12),at(-.075,2.06),at(.075,2.06),at(.075,1.12)]
        b.flat(corners,h,iron);b.flat(corners,h+1.64,iron)
        for(let k=0;k<4;k++){
          const a=corners[k],p=corners[(k+1)%4]
          if(k%2)b.wall(a,p,h,h+1.64,iron)
          else b.quad([[a,h],[p,h],[p,h+1.64],[a,h+1.64]],0xffffff,79,.99,.99,128.005+s%12)
        }
      }else if(t===10){
        b.quad([[at(-.8,0),h],[at(0,.22),h-1.17],[at(.8,0),h],[at(0,-.18),h+.73]],silk[s%5],101)
        for(let k=0;k<6;k++)b.wall(at(.09*k,.22),at(.09*k+.21,.22),h-1.4-k*.25,h-1.1-k*.25,silk[k%5],101)
      }else if(t===9)rickshaw(b,at,box)
      else if(near)rack(b,at,box,t,s)
    }
  }
}
