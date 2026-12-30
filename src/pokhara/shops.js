// Ground floors of Lakeside today: glass, steel shutters, clothes on rails, packs and jackets outside,
// shelves of bottles and crisps, tables. One bay at a time, between the pillars of src/houses-front.js.
import {title} from '../shop-data.js'
const DYE=[0xc23b3b,0x2e6fa8,0xe0a63a,0x3e7d4c,0x7c4a92,0xe7e0cf,0x2b2e33,0xd8743a,0x47a3a3,0xc9628c]
const rnd=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return ((n^n>>>16)>>>0)/4294967296}
const trades=[[/bank|money|exchange|travel|tour|para|airvent|counter|flight/i,'glass'],[/trek|mount|outdoor|gear|sport|climb/i,'trek'],[/garment|shirt|craft|dress|cloth|embroid|wom[ae]n|wear|pashmina|fashion|collection|art/i,'cloth'],
  [/caf|restaur|bar\b|resto|kitchen|coffee|house|bakery|lounge|hotel|crêpe/i,'cafe'],[/store|book|market|pharmac|photo|shop/i,'store']]
const usual=['cloth','glass','trek','shutter','cafe','cloth','store','glass','trek','cloth']
export function trade(tenant,k){
  const name=tenant&&title(tenant)
  if(name)for(const [r,t] of trades)if(r.test(name))return t
  return usual[k%10]
}
export function bays(b,at,angle){
  return (kind,u,v,y,top,g,k,near)=>{
    const w=v-u,wall=(a,c,e,f,d,col,id=42,x=1,h=1)=>b.wall(at(a,d),at(c,d),e,f,col,id,x,h),box=(x,d,W,D,e,h,col,id=42)=>b.box(...at(x,d),W,D,e,h,col,angle,id,id)
    if(top<g)wall(u,v,top,g,0,0xd9d4c8,51,w/3,.2)
    if(kind==='shutter'){wall(u,v,y,top,-.05,[0x3f6f95,0x8d979b,0x9a9d9b,0x5f7d86][k%4],57,w/1.1,2);if(near)box((u+v)/2,-.02,w,.14,top-.2,.2,0x8d9698,56);return}
    if(!near){
      wall(u,v,y,top,-.04,kind==='glass'?0x56707b:kind==='cloth'?0x6b4a44:0x45444a,kind==='glass'||kind==='cafe'?64:42)
      if(kind!=='glass')for(let i=0;i<3;i++)wall(u+w*(.08+i*.3),u+w*(.32+i*.3),y+.5,top-.15,.02,DYE[(k+i*3)%10],115)
      return
    }
    const D=1.5,I=u+.08,O=v-.08
    wall(u,v,y,top,-D,0xd6ccb8,51,1,1);b.quad([[at(u),y],[at(v),y],[at(v,-D),y],[at(u,-D),y]],0xa89e90,48);b.quad([[at(u),top],[at(v),top],[at(v,-D),top],[at(u,-D),top]],0xcfc7b8,51)
    for(const x of [u,v])b.wall(at(x),at(x,-D),y,top,0xbfb5a2,51,.5,1)
    wall(u+w*.25,u+w*.75,top-.09,top-.05,-.7,0xfff2d2,89)
    const hang=(a,c,h,d,n0,l=.75)=>{ // what hangs side by side on a rail
      const n=Math.max(2,Math.round((c-a)/.23));wall(a,c,h+.03,h+.06,d,0xb9bfc2,56)
      for(let i=0;i<n;i++){const x=a+(i+.5)*(c-a)/n,r=rnd(k*31+n0+i);b.quad([[at(x-.11,d-.05),h-l*(.8+.35*r)],[at(x+.1,d+.05),h-l*(.8+.35*r)],[at(x+.1,d+.04),h],[at(x-.11,d-.04),h]],DYE[Math.floor(r*10)],115,.3,.5)}
    }
    const shelves=(a,c,d,rows,low)=>{for(let j=0;j<rows;j++){const h=y+low+j*(top-y-low-.25)/rows;wall(a,c,h-.04,h,d+.02,0xcbb896,30);for(let x=a+.04,i=0;x<c-.12;i++){const r=rnd(k*17+j*7+i),q=.14+.16*r;wall(x,Math.min(c,x+q),h,h+.16+.16*r,d,DYE[Math.floor(r*97)%10]);x+=q+.03}}}
    if(kind==='glass'||kind==='cafe'){
      const n=Math.max(2,Math.round(w/1.1)),c=kind==='cafe'?0x6d4a33:0xd9dcdc
      for(let i=0;i<n;i++)if(i!==(k%n))wall(u+w*i/n,u+w*(i+1)/n,y+.3,top,-.04,0x86a0aa,64)
      for(let i=0;i<=n;i++){const x=Math.min(v-.03,Math.max(u+.03,u+w*i/n));wall(x-.035,x+.035,y,top,-.02,c)}
      wall(u,v,top-.08,top,-.015,c)
      if(kind==='cafe'){for(const x of [u+w*.3,u+w*.72]){box(x,-.85,.7,.6,y+.7,.05,0x8a5f3d,30);box(x,-.85,.07,.07,y,.7,0x4a4038);for(const s of [-.5,.5])box(x+s,-.85,.3,.34,y,.45,0x7a4a35,30);wall(x-.12,x+.12,top-.62,top-.45,-.85,0xffe3a6,89)}}
      else{shelves(I,O,-D+.04,3,.6);wall(u+w*.12,u+w*.36,y+1.1,y+1.75,-.03,DYE[k%8]);wall(u+w*.14,u+w*.34,y+1.2,y+1.3,-.022,0xf4f1e8)}
      return
    }
    if(kind==='cloth'){hang(I,O,top-.15,-D+.12,0);hang(I,O,top-1.2,-D+.12,40);hang(I,u+w*.36,top-.08,.1,80,.95);hang(v-w*.36,O,top-.08,.1,120,.95)
      box(u+w*.22,.42,w*.34,.03,y+1.28,.03,0xb9bfc2,56);for(const x of [u+w*.06,u+w*.38])box(x,.42,.03,.4,y-.1,1.36,0xb9bfc2,56);hang(u+w*.07,u+w*.37,y+1.27,.42,160,.7);return}
    if(kind==='trek'){
      shelves(I,O,-D+.04,4,.4);hang(v-w*.34,O,top-.1,.1,7,.85)
      for(let j=0;j<2;j++)for(let i=0;i<3;i++){const [x,z]=at(u+.2+i*.36,.14),r=rnd(k+i*5+j*11);b.blob(x,z,top-.42-j*.66,.15,.27,.13,DYE[Math.floor(r*10)],115,6)}
      box(u+w*.22,.32,w*.36,.42,y,.5,0x7a5a3d,30);for(let i=0;i<4;i++)box(u+w*.09+i*w*.085,.34,.12,.3,y+.5,.12,DYE[(k+i*3)%10]);return
    }
    shelves(I,O,-D+.04,5,.25);box(u+w*.32,-.3,w*.5,.4,y,.92,0x8a6446,30);for(let i=0;i<5;i++)box(u+w*(.12+i*.09),-.3,.16,.22,y+.92,.2,DYE[(k+i)%10])
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)wall(u+.1+i*.23,u+.29+i*.23,top-.3-j*.27,top-.07-j*.27,.05,DYE[(k+i*3+j*(1+i%2))%10])
    box(v-.42,.28,.62,.5,y-.1,1.75,0xbf2b2b);wall(v-.68,v-.16,y+.25,y+1.45,.535,0x8fb2c0,64)
  }
}
