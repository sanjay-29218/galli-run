// Tal Barahi's pagoda after the photographs: white walls with red "broken stone" joints,
// dark carved door front, two low roofs of grey sheet with raised seams, a silver lace
// eave over red cloth, birds on upturned hip ends, gilt bell under four curved arms.
import {statue} from '../../statues.js'
import {frame,craft,pi,signs,tau,hash,dim,rod,bulbs,lamplight} from './lakeside-kit.js'
export const gilt=0xe8b040,dark=0x7d5a48,sheet=0xb4aba0,silver=0xc9ccca,cloth=0x9c2b31
// Wall [half width, height] and eave [half width, height above the wall foot, rise] per storey.
const lower={w:1.95,foot:0,eave:3.86,low:3.12,rise:1.42},upper={w:1.06,foot:4.46,eave:2.16,low:5.72,rise:.92}
export function roofs(b,p,y,near){
  for(const [level,o] of [lower,upper].entries()){
    const top=level?.3:upper.w*.98,n=level?5:7
    // Sheet planes with a faint hollow; the hips turn up only in the last half metre.
    const at=(g,u,t)=>{const k=o.eave+(top-o.eave)*t,hip=.17*Math.abs(u)**8*(1-t)**3;return [g(u*k,k),y+o.low+.16+o.rise*(t-.13*Math.sin(t*pi))+hip]}
    for(let i=0;i<4;i++){
      const a=i*pi/2,g=frame(...p,a),N=near?2*n:2,M=near?4:1
      for(let j=0;j<N;j++)for(let m=0;m<M;m++){
        const u=2*j/N-1,v=u+2/N,c=dim(sheet,.9+.17*hash(j*3+m*7+i*11+level))
        b.quad([at(g,u,m/M),at(g,v,m/M),at(g,v,(m+1)/M),at(g,u,(m+1)/M)],near?c:sheet,50,.5,.5,j*.37,m*.31)
      }
      // Underside, dark boards, and the rafters' ends.
      b.quad([[g(-o.w,o.w),y+o.low+.2],[g(o.w,o.w),y+o.low+.2],at(g,1,0),at(g,-1,0)].map(([q,h],k)=>k<2?[q,h]:[q,h-.05]),0x5d463a,30,o.eave,1)
      if(!near){b.wall(g(-o.eave,o.eave),g(o.eave,o.eave),y+o.low-.18,y+o.low+.17,silver,50);continue}
      for(let j=0;j<=n;j++){
        const u=(j/n*2-1)*.985
        if(j===0)continue
        for(let m=0;m<4;m++){const [P,h]=at(g,u,m/4),[Q,k]=at(g,u,(m+1)/4);b.beam(P,Q,h+.055,k+.055,j===n?.13:.075,j===n?0xa79e92:0xc3bcb2,j===n?56:50)}
        // Little bronze leaf standing at the foot of each seam.
        if(j<n){const [P,h]=at(g,u,.03);for(const [r,H] of [[.085,.19],[.05,.25]])b.quad([[[P[0]-r*Math.cos(a),P[1]-r*Math.sin(a)],h+.09],[[P[0]+r*Math.cos(a),P[1]+r*Math.sin(a)],h+.09],[[P[0]+r*.65*Math.cos(a),P[1]+r*.65*Math.sin(a)],h+H],[[P[0]-r*.65*Math.cos(a),P[1]-r*.65*Math.sin(a)],h+H]],0x9a7a4c,56)}
      }
      lace(b,g,o,y,at)
      struts(b,g,o,y,i)
      // Hip end: two curling steps and the bird that looks out over the lake.
      const e=o.eave,q=[[e,.2],[e+.1,.21],[e+.19,.27],[e+.23,.36]].map(([r,h])=>[g(r,r),y+o.low+h+.14])
      for(let k=1;k<4;k++)b.beam(q[k-1][0],q[k][0],q[k-1][1],q[k][1],.15-.03*k,0xa89a80,56)
      bird(b,g(e+.23,e+.23),q[3][1],a-pi/4,level?.8:1)
    }
  }
}
// Silver lace: a rolled border, a row of pierced leaves, red cloth gathered behind.
function lace(b,g,o,y,at){
  const n=Math.round(o.eave*9),e=o.eave,h0=y+o.low+.17
  const lift=u=>.17*Math.abs(u)**8,P=(u,d,h)=>[g(u*(e+d),e+d),h0+lift(u)+h]
  for(let k=0;k<8;k++){const u=k/4-1,v=u+.25;b.quad([P(u,.02,-.13),P(v,.02,-.13),P(v,.035,.02),P(u,.035,.02)],silver,56,1,1);b.quad([P(u,.04,-.045),P(v,.04,-.045),P(v,.04,-.02),P(u,.04,-.02)],0xe4e4de,56)}
  for(let k=0;k<n;k++){
    const u=2*k/n-1,v=u+2/n,m=(u+v)/2,w=(v-u)/2,c=k%2?silver:0xb9bdba
    b.quad([P(m-w*.97,.02,-.13),P(m-w*.36,.02,-.13),P(m-w*.28,.02,-.27),P(m-w*.86,.02,-.24)],c,50)
    b.quad([P(m+w*.36,.02,-.13),P(m+w*.97,.02,-.13),P(m+w*.86,.02,-.24),P(m+w*.28,.02,-.27)],c,50)
    b.quad([P(m-w*.86,.02,-.24),P(m+w*.86,.02,-.24),P(m,.02,-.34),P(m,.02,-.34)],c,50)
    const d=.4+.03*Math.sin(k*1.9)
    b.quad([P(u,-.04-.035*(k%2),-d),P(v,-.04-.035*((k+1)%2),-d),P(v,-.03,-.12),P(u,-.03,-.12)],k%2?cloth:0x7a2329,50,.4,.5)
  }
  // Coloured bulbs dangle all along the cloth.
  for(let k=0;k<Math.round(e*3);k++){const [q,h]=P((k+.5)/Math.round(e*3)*2-1,-.02,-.52-.05*(k%2)),r=.032;for(const [s,t] of [[r,0],[0,r]])b.quad([[[q[0]-s,q[1]-t],h],[q,h-.06],[[q[0]+s,q[1]+t],h],[q,h+.05]],k%3?lamplight:0xffb85c,89)}
}
function struts(b,g,o,y,i){
  const n=o.w>1.5?5:3
  for(let k=0;k<n;k++){
    const u=(k/(n-1)*2-1)*.94,p=g(u*o.w,o.w+.05),q=g(u*(o.eave-.55),o.eave-.62),lo=y+o.low-.86*(o.w>1.5?1:.72),hi=y+o.low+.02
    b.beam(p,q,lo,hi,.15,0x6a4a3a,27)
    // The standing figure on the strut, in faded paint.
    const m=t=>[[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],lo+(hi-lo)*t-.09]
    const [c,h]=m(.52);b.blob(...c,h,.06,.17,.06,[0x9c4a38,0x4f6f66,0xa9803e][(k+i)%3],50,6);const [d,H]=m(.72);b.blob(...d,H,.045,.055,.045,0xb98a5a,50,5)
  }
}
export function bird(b,p,y,a,k=1){
  const f=frame(...p,a),c=0xa3906c
  rod(b,p,y,p,y+.12*k,.018,c,56,.014,5)
  b.blob(...f(0,.02*k),y+.18*k,.055*k,.06*k,.14*k,c,56,8,a);rod(b,f(0,.12*k),y+.2*k,f(0,.22*k),y+.28*k,.03*k,c,56,.02*k,5)
  b.blob(...f(0,.25*k),y+.29*k,.026*k,.028*k,.045*k,c,56,6,a);rod(b,f(0,.28*k),y+.285*k,f(0,.35*k),y+.265*k,.012*k,c,56,.003,4)
  for(const s of signs)b.quad([[f(s*.04*k,.08*k),y+.21*k],[f(s*.04*k,-.1*k),y+.22*k],[f(s*.24*k,-.3*k),y+.34*k],[f(s*.2*k,-.12*k),y+.31*k]],dim(c,1.1),56)
  b.quad([[f(-.03*k,-.1*k),y+.2*k],[f(.03*k,-.1*k),y+.2*k],[f(.09*k,-.32*k),y+.2*k],[f(-.09*k,-.32*k),y+.2*k]],c,56)
}
// Broken-stone joints painted red on limewash: jittered cells, only their outlines.
function broken(b,g,x0,x1,z,y0,y1,seed){
  const nx=Math.max(2,Math.round((x1-x0)/.3)),ny=Math.max(2,Math.round((y1-y0)/.27))
  const P=(i,j)=>[x0+(x1-x0)*Math.min(1,Math.max(0,(i+(i&&i<nx?.62*(hash(seed+i*7+j*13)-.5):0))/nx)),y0+(y1-y0)*Math.min(1,Math.max(0,(j+(j&&j<ny?.62*(hash(seed+i*5+j*17)-.5):0))/ny))]
  const line=(A,B)=>{const l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,r=.014,X=(B[1]-A[1])/l*r,Y=(A[0]-B[0])/l*r;b.quad([[g(A[0]-X,z),A[1]-Y],[g(B[0]-X,z),B[1]-Y],[g(B[0]+X,z),B[1]+Y],[g(A[0]+X,z),A[1]+Y]],0xc04438,50)}
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){if(i<nx&&j&&j<ny)line(P(i,j),P(i+1,j));if(j<ny&&i&&i<nx&&hash(seed+i+j*3)>.18)line(P(i,j),P(i,j+1))}
}
export function* barahi(b,p,y,near){
  const f=frame(...p),L=lower,U=upper
  b.box(...p,2*L.w+.5,2*L.w+.4,y,.16,0xb9b0a4,0,53,54)
  const base=y+.16
  b.box(...p,2*L.w,2*L.w,base,L.low-.1,0xf1ede4,0,51,51);b.box(...p,2*U.w,2*U.w,y+U.foot-.2,U.low-U.foot+.35,0xe9e2d6,0,51,51)
  if(near)yield
  for(let i=0;i<4;i++){
    const a=i*pi/2,g=frame(...p,a),{box,panel}=craft(b,g),w=L.w
    if(!near){panel(0,w+.02,1.5,base,2.3,0x3a2a22,30);continue}
    // Timber: corner posts, three carved courses, the jutting bracket that carries the eave.
    broken(b,g,-w+.04,-1.02,w+.012,base+.1,base+2.05,i*9+1);broken(b,g,1.02,w-.04,w+.012,base+.1,base+2.05,i*9+5)
    broken(b,g,-w+.2,w-.2,w+.012,base+2.36,y+L.low,i*9+7)
    box(0,w+.02,2*w+.12,.16,base+2.06,.14,dark,27);box(0,w+.1,2*w+.36,.3,base+2.2,.1,0x5f4538,28);box(0,w+.06,2*w+.2,.2,base+2.3,.07,dark,30)
    for(const s of signs)for(let k=0;k<3;k++)box(s*(w+.12),w+.12,.22+.12*k,.22+.12*k,base+1.98+.09*k,.09,0x634738,30)
    const door=i===0
    // Stepped frame, two carved leaves (open on the lake side), sill and lintel with long ears.
    panel(0,w+.03,1.5,base,1.98,0x2a1d18,30)
    if(!door){for(const s of signs)panel(s*.36,w+.06,.66,base+.18,1.6,0x6f4d3d,29,2,4);box(0,w+.07,.08,.06,base+.16,1.64,dark,27)}
    else{
      for(const s of signs)b.quad([[g(s*.5,w+.05),base+.1],[g(s*.62,w+.42),base+.1],[g(s*.62,w+.42),base+1.72],[g(s*.5,w+.05),base+1.72]],0x6f4d3d,29,1,3)
      // The dark cell with the goddess in silver and red, lit by butter lamps.
      box(0,w+.045,.5,.02,base+.1,.5,0x6e2a28,50);b.blob(...g(0,w+.08),base+.78,.13,.2,.05,0xb63a30,50,9);b.blob(...g(0,w+.12),base+.98,.075,.09,.05,0xc9ccca,56,8);b.lathe(...g(0,w+.09),[[.09,base+1.06],[.07,base+1.12],[0,base+1.24]],gilt,56,8)
      for(const u of [-.3,-.18,.18,.3])b.blob(...g(u,w+.1),base+.64,.02,.034,.02,0xffc860,89,5)
    }
    for(const [k,r] of [.56,.7,.84].entries())for(const s of signs)box(s*r,w+.07+.035*k,.14,.1,base+.05,1.85-.02*k,k%2?0x5f4538:dark,27)
    box(0,w+.16,2.2,.3,base,.12,0x8d7a68,54);box(0,w+.13,2.5,.24,base+1.84,.15,dark,27);box(0,w+.15,2.9,.2,base+1.99,.08,0x5f4538,28)
    // Side wings in carved steps, cloth pinned between them on the front.
    for(const s of signs){
      const q=[[1,.2],[1.05,1.25],[1.28,1.5],[1.62,1.78],[1.62,1.86],[.93,1.86],[.93,.2]]
      for(let k=0;k<3;k++)b.quad([[g(s*.93,w+.1),base+q[k][1]],[g(s*q[k][0],w+.1),base+q[k][1]],[g(s*q[k+1][0],w+.1),base+q[k+1][1]],[g(s*.93,w+.1),base+q[k+1][1]]],0x654a3b,27,.6,.6)
      if(door)for(const h of [1.62,1.2]){b.quad([[g(s*1.02,w+.14),base+h-.1],[g(s*1.62,w+.14),base+h-.34],[g(s*1.7,w+.14),base+h-.12],[g(s*1.02,w+.14),base+h+.1]],0xf0e6cf,50);b.quad([[g(s*1.02,w+.15),base+h-.03],[g(s*1.62,w+.15),base+h-.27],[g(s*1.64,w+.15),base+h-.2],[g(s*1.02,w+.15),base+h+.03]],0xe3b13c,50)}
    }
    // Half-round tympanum; on the front it is gilt, with the face of glory on top.
    const c=door?0xc9984a:0x7a5644,id=door?32:27
    for(let k=0;k<8;k++){const A=t=>[g(.78*Math.cos(t*pi/8),w+.2),base+1.98+.66*Math.sin(t*pi/8)],B=t=>[g(.5*Math.cos(t*pi/8),w+.23),base+1.98+.42*Math.sin(t*pi/8)];b.quad([A(k),A(k+1),B(k+1),B(k)],k%2?c:dim(c,.85),id,.4,.4);b.quad([B(k),B(k+1),[g(0,w+.21),base+1.98],[g(0,w+.21),base+1.98]],dim(c,.8),id,.4,.4)}
    if(door)statue(b,'mask',g(0,w+.2),base+2.32,a,.26,gilt,56,2,true)
    // Upper storey: a lattice window on each side.
    const h=y+U.foot
    box(0,U.w+.03,.78,.08,h+.32,.6,0x6f4d3d,29);box(0,U.w+.06,1.06,.12,h+.92,.09,dark,27);box(0,U.w+.06,1.02,.12,h+.22,.09,dark,27);box(0,U.w+.08,2*U.w+.36,.26,h+.02,.15,0x5f4538,28);box(0,U.w+.1,2*U.w+.5,.2,h+.17,.05,dark,30)
    broken(b,g,-U.w+.03,-.5,U.w+.012,h+.25,y+U.low,i*5+3);broken(b,g,.5,U.w-.03,U.w+.012,h+.25,y+U.low,i*5+4)
    yield
  }
  roofs(b,p,y,near);if(near)yield
  // Pinnacle: gilt lotus base, bell, and four curved arms holding the parasol.
  const t=y+U.low+.16+U.rise
  if(!near){b.lathe(...p,[[.42,t-.1],[.34,t+.2],[.14,t+.7],[.05,t+1.2],[0,t+1.9]],gilt,56,8);return}
  b.box(...p,.86,.86,t-.12,.14,gilt,0,56,56);b.box(...p,.7,.7,t+.02,.1,0xd19a34,0,56,56)
  b.lathe(...p,[[.36,t+.12],[.4,t+.18],[.32,t+.24],[.33,t+.4],[.27,t+.58],[.17,t+.7],[.2,t+.74],[.2,t+.78],[.1,t+.86],[.075,t+1.02],[.12,t+1.08],[.05,t+1.16],[0,t+1.32]],gilt,56,18,.8)
  for(let i=0;i<4;i++){const g=frame(...p,pi/4+i*pi/2),q=[[.52,.06],[.56,.34],[.42,.74],[.22,1.12],[.16,1.42]];for(let k=1;k<5;k++)rod(b,g(q[k-1][0],0),t+q[k-1][1],g(q[k][0],0),t+q[k][1],.034,gilt,56,.03,6);for(const k of [1,2,3])b.blob(...g(q[k][0]+.03,0),t+q[k][1],.05,.06,.05,0xf0c050,56,6)}
  b.lathe(...p,[[.17,t+1.42],[.24,t+1.44],[.25,t+1.5],[.08,t+1.56],[.03,t+1.6]],gilt,56,14);b.lathe(...p,[[.03,t+1.6],[.03,t+1.7],[.11,t+1.72],[.1,t+1.8],[.075,t+1.94],[.03,t+1.99],[0,t+2.06]],0xc89a48,56,12)
  // Pataka: hinged silver plates from the pinnacle over both roofs to the door.
  const run=[[.3,t+.05],[U.eave+.04,y+U.low+.24],[U.eave+.1,y+U.low-.1],[U.eave+.1,y+L.low+1.02],[L.eave+.05,y+L.low+.26],[L.eave+.1,y+L.low-.42]]
  for(let k=1;k<run.length;k++){
    const [A,h]=run[k-1],[B,H]=run[k],l=Math.hypot(B-A,H-h),m=Math.max(1,Math.round(l/.24))
    for(let j=0;j<m;j++){const s=j/m,e=(j+.93)/m;b.quad([[f(-.085,A+(B-A)*e),h+(H-h)*e+.04],[f(.085,A+(B-A)*e),h+(H-h)*e+.04],[f(.085,A+(B-A)*s),h+(H-h)*s+.04],[f(-.085,A+(B-A)*s),h+(H-h)*s+.04]],j%2?0xaeb4b6:0x9aa0a4,56)}
  }
  const e=y+L.low-.42;b.quad([[f(-.17,L.eave+.11),e-.12],[f(0,L.eave+.11),e-.32],[f(.17,L.eave+.11),e-.12],[f(0,L.eave+.11),e+.08]],0xaeb4b6,56)
}
// Brick gate the size of a man with a bell in it, one on either hand of the door.
export function bellGate(b,p,y,near){
  const f=frame(...p),{box}=craft(b,f)
  for(const s of signs){box(s*.4,0,.3,.52,y,1.32,0xb5644e,37);if(near){box(s*.4,.02,.36,.58,y,.18,0xa9583f,59);box(s*.4,.265,.12,.03,y+.45,.42,0x9a4c3a,59)}}
  for(const [w,h,k] of [[1.18,1.32,.12],[1.3,1.44,.09],[1.14,1.53,.12],[.8,1.65,.1]])box(0,0,w,w*.5+.05,y+h,k,k>.1?0xb5644e:0xa9583f,59)
  b.lathe(...p,[[.13,y+1.75],[.16,y+1.8],[.07,y+1.9],[.09,y+1.95],[0,y+2.1]],gilt,56,near?10:5)
  if(!near)return
  b.lathe(...p,[[.185,y+.62],[.19,y+.66],[.15,y+.72],[.125,y+.92],[.08,y+1],[0,y+1.02]],0x9a7a44,56,14);rod(b,p,y+1,p,y+1.33,.018,0x4a4744,56);b.blob(...p,y+.6,.035,.06,.035,0x5a4a34,56,6)
}
export function lion(b,p,y,a=0){b.box(...p,.46,.6,y,.3,0xb5644e,a,37,54);b.box(...p,.52,.66,y+.3,.06,0xc9c0b2,a,54,54);statue(b,'singha',p,y+.36,a,.58,0xc09445,56,1)}
