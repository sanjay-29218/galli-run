// Low steel cafés seen from the promenade. The frames face west, so u increases
// towards Barahi Ghat. Posts, roofs, fascia and table legs share the same levels.
import {frame,craft,pi,signs,hash,rod,text,bulbs,iron,slack} from './lakeside-kit.js'
import {slab} from './site.js'
const pale=0xf1eee4,blue=0x235798,black=0x282b2d,steel=0x52585a,warm=0xffd18b
const colours=[0x315aa5,0xeeeae1,0xc6372e,0x318b55,0xeeb433]
const lite=()=>globalThis.galliLevel===0

// A length of bent painted strip. The same shape, left open at the foot,
// makes the walk-through arch at the head of the garden.
export function heart(b,f,u,v,y,w,h,thick,colour,{open=false,near=true,lit=false}={}){
  const n=near?16:8
  for(const s of signs){
    let last
    for(let i=0;i<=n;i++){
      const a=i*pi/n,x=Math.sin(a)**3,z=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)+17)/29
      if(open&&i>n/2&&x<.52)break
      const q=[f(u+s*x*w/2,v),y+z*h],r=[f(u+s*x*(w/2-thick),v),y+thick+z*(h-2*thick)]
      if(last){
        const edge=[last[0],q,r,last[1]]
        if(lit)b.quad(edge,colour,89,-1)
        else b.quad(edge,colour,50)
      }
      // Small bunches of leaves and flowers tied around the entrance.
      if(near&&open&&!lite()&&i>0&&i<10){
        const p=f(u+s*x*(w-thick)/2,v+.036),h=(q[1]+r[1])/2
        b.blob(...p,h,.127,.153,.08,i%2?0x4d7134:0x678333,61,4)
        b.blob(p[0]+.065,p[1]+s*.087,h-.028,.073,.081,.062,i%4?0xe43145:0xf7c786,50,5)
      }
      last=[q,r]
    }
  }
}

// On the surveyed footprint, one continuous corrugated hall under the roof.
export function hall(b,outline,h,c){
  slab(b,outline,0,h,c,57,57)
  slab(b,outline,h,.115,0x767779,57,57)
}

// An open hatch in painted corrugated sheet, with stone counter, back shelves,
// glass-front drinks cooler, a few bottles and tall black stools.
function hatch(b,f,u,v,w,c,near){
  const {box,panel}=craft(b,f)
  box(u,v-.96,w,1.92,0,1.06,c,57)
  box(u,v-.96,w,1.92,2.32,.38,c,57)
  for(const s of signs)box(u+s*(w/2-.19),v-.96,.38,1.92,1.06,1.26,c,57)
  panel(u,v-1.86,w-.72,1.06,1.27,near?0xbb8965:warm,near?50:89)
  if(near)panel(u,v-1.84,w-.765,1.082,1.21,0xffaa59,89,-1)
  box(u,v+.045,w-.37,.48,1.06,.065,0xb6a486,50)
  if(!near)return
  panel(u,v-1.52,w-.76,2.234,.058,0xffe1a0,89)
  panel(u-.88,v-1.80,1.56,1.07,.17,0xffd78c,89)
  panel(u,v+.293,w-.45,1.075,.024,warm,89)
  box(u+.42,v-1.6,.77,.52,1.06,1.25,0xe1ded6,50)
  panel(u+.42,v-1.33,.62,1.12,1.04,0xa4d9ff,89)
  panel(u+.42,v-1.32,.62,2.03,.11,0xd4ebfc,89)
  for(let j=0;j<3;j++){
    const y=1.2+j*.26
    panel(u+.42,v-1.32,.62,y-.02,.023,pale,50)
    if(!lite())for(let k=0;k<5;k++)panel(u+.18+k*.12,v-1.305,.082,y,.155,colours[(j+k)%5],50)
  }
  for(const y of [1.36,1.78]){
    box(u-.87,v-1.65,1.55,.31,y,.033,0x754b2d,30)
    if(!lite())for(let k=0;k<8;k++)b.drum(...f(u-1.42+.16*k,v-1.59),y+.033,.05,.23,colours[(k+1)%5],50,.03,5)
  }
  for(const x of [u-w*.26,u+w*.26]){
    const q=f(x,v+.82)
    b.drum(...q,.73,.19,.06,black,50,.18,9)
    for(const s of signs)for(const t of signs)rod(b,f(x+s*.14,v+.82+t*.14),.02,f(x+s*.105,v+.82+t*.1),.74,.016,black,50,.016,4)
    box(x,v+.95,.26,.03,.26,.03,iron,56)
  }
}

// One row behind the guardrail on the upper floor. The stairs climb from
// the gravel beside the shed to its outside corner.
function stairs(b,f,x,v,H,c,near){
  const {box}=craft(b,f),n=16,d=4.16
  if(!near){
    b.quad([[f(x-.51,v+d),0],[f(x+.51,v+d),0],[f(x+.51,v),H],[f(x-.51,v),H]],c,50)
    return
  }
  for(let i=1;i<=n;i++)box(x,v+d-(i-.5)*d/n,1.02,d/n+.012,i*H/n-.052,.052,c,50)
  for(const s of signs){
    const at=t=>f(x+s*.475,v+d*(1-t))
    b.beam(at(0),at(1),.02,H-.08,.084,c,50)
    rod(b,at(0),.91,at(1),H+.91,.032,c,50,.032,5)
    for(let i=0;i<=4;i++)rod(b,at(i/4),i/4*H,at(i/4),i/4*H+.91,.022,c,50,.022,4)
  }
}
function terrace(b,f,a,e,v,Y,near,covered){
  const {box,panel}=craft(b,f),m=(a+e)/2,w=e-a,top=Y+2.55,c=covered?steel:blue
  box(m,v/2-.6,w,v+1.2,Y-.18,.18,c,57)
  for(const x of [a+.05,m,e-.05])for(const z of [-1.1,v-.07]){
    const y=z>0?0:Y
    box(x,z,.08,.08,y,top-y+(covered&&z<0?.58:0),black,50)
  }
  for(const y of [.25,.59,.96])box(m,v,w,.046,Y+y,.044,c,50)
  if(!covered){
    for(const z of [-1.1,v-.07])box(m,z,w,.05,top,.055,black,50)
    for(const x of [a+.05,m,e-.05])box(x,v/2-.58,.05,v+1.06,top,.05,black,50)
    heart(b,f,m,v+.04,Y+.9,2.18,1.69,.078,0xf83253,{lit:true,near})
    panel(m+.67,v+.03,w-1.49,Y+.958,.025,0xffb365,89,-1)
  }else{
    b.quad([[f(a-.44,v+.66),top],[f(e+.44,v+.66),top],[f(e+.44,-1.51),top+.63],[f(a-.44,-1.51),top+.63]],0x96928b,57,w/1.3,3)
    b.wall(f(a,-1.12),f(e,-1.12),Y,top+.56,0x3e6d74,57,w/1.6,2)
    b.wall(f(e,-1.11),f(e,v*.6),Y,top+.15,0x34896f,50)
  }
  if(!near)return
  for(let x=a+.12;x<e;x+=.76)box(x,v,.031,.04,Y,.98,c,50)
  for(let x=a+1.7;x<e-1;x+=3.1){
    const z=v-1.16
    box(x,z,.8,.73,Y+.7,.04,0x93634a,30);box(x,z,.08,.08,Y,.71,iron,56)
    b.drum(...f(x,z),Y+.74,.065,.145,warm,89,.077,5)
    for(const s of signs){
      box(x+s*.71,z,.42,.43,Y+.4,.054,covered?0xa93630:pale,50)
      box(x+s*.9,z,.055,.42,Y+.41,.45,covered?0x90332d:pale,50)
      for(const t of signs)box(x+s*.71,z+.17*t,.32,.034,Y,.4,iron,56)
    }
  }
  if(covered)for(let j=0;j<(lite()?1:4);j++){
    const z=v-.3-j*1.08,y=top-.04+.075*j
    slack(b,f(a,z),y,f(e,z),y,.14,6,iron,.012)
    const n=Math.floor(w/.43)
    for(let i=0;i<n;i++){
      const x=a+w*i/n,h=y-.14*4*i/n*(1-i/n)
      b.quad([[f(x,z+.04),h-.25],[f(x+.33,z-.03),h-.28],[f(x+.33,z),h],[f(x,z),h]],colours[(i+j*2)%5],115)
    }
  }
  bulbs(b,f(a,v),top-.03,f(e,v),top-.03,Math.round(w*1.4),.19)
  if(!lite()){
    bulbs(b,f(a,-1.05),top,f(e,-1.05),top,Math.round(w),.23)
    for(const x of [a+.05,e-.05])bulbs(b,f(x,-1.05),top,f(x,v),top,Math.ceil(v*1.6),.09)
  }
}

export function highTide(b,f,near){
  const {box,panel}=craft(b,f),v=6.2,c=0x474e53
  // The front counter sits further forward than the balcony to its north.
  box(4.33,2.15,9.4,4.3,0,2.72,c,57)
  for(const x of [1.98,6.68])hatch(b,f,x,v,4.7,c,near)
  box(4.33,v+.09,9.65,.2,2.44,.98,0x1b1e23,50)
  text(b,f,'HIGH TIDE',2.24,v+.208,3.12,2.8,0xe9f3ff,89)
  text(b,f,'RESTRO & LOUNGE',2.24,v+.208,2.695,4.52,0xe9f3ff,89)
  panel(4.33,v+.206,9.58,2.45,.037,0xff572a,89,-1)
  panel(-4.77,4.87,8.46,2.736,.026,0x19cfa2,89,-1)
  box(4.33,v+.035,9.69,.29,3.4,.07,iron,56)
  for(const x of [2.22,6.7]){
    rod(b,f(x,v+.1),3.42,f(x,v+.54),3.58,.022,steel,56,.022,5)
    box(x,v+.54,.43,.22,3.535,.057,0xe2edff,89)
  }
  // The round café sign hangs below the fascia. Only descriptive words.
  const q=frame(...f(5.56,v+.3),f.a+.19)
  for(const [z,r,col,id] of [[0,.48,0xebac76,89],[.055,.433,0x532436,50]])
    b.blob(...q(0,z),2.35,r,r,.055,col,id,near?14:7,q.a)
  if(near){
    text(b,q,'CAFE',0,.12,2.21,.51,0xffdfae,89)
    text(b,q,'COFFEE',0,.12,2.34,.61,0xffdfae,89)
    craft(b,q).panel(0,.12,.19,2.46,.1,pale)
    for(const x of [.08,4.32,8.75]){
      rod(b,f(x,v+.28),2.83,f(x,v+.28),2.23,.011,black,50,.011,4)
      b.blob(...f(x,v+.28),2.22,.063,.082,.063,warm,89,6)
    }
  }
  box(-4.75,1,8.62,2,0,2.75,c,57)
  hatch(b,f,-6.96,3.79,4.26,0x536166,near)
  hatch(b,f,-2.65,3.79,4.36,0x4d666a,near)
  terrace(b,f,-9.03,-.48,4.83,2.91,near,true)
  if(!near)return
  // A narrow standing menu and drink stand at the north corner.
  box(-1.24,5.83,1.32,.16,0,2.47,0x355d55,50)
  panel(-1.24,5.92,1.23,.08,2.28,0x85b8a2)
  panel(-1.24,5.93,1.23,.97,.91,0xeacea2)
  text(b,f,'COFFEE',-1.24,5.955,1.5,.97,0x563f2e)
  text(b,f,'BUBBLE TEA',-1.24,5.955,.79,1.09,pale,89)
  for(const x of [-1.52,-1.03]){
    panel(x,5.95,.23,.18,.38,0xeee5bd)
    panel(x+.05,5.95,.027,.56,.12,black)
    for(let k=0;k<4;k++)panel(x-.08+.047*k,5.957,.032,.21+.06*(k%2),.036,black)
  }
  box(-2.94,5.7,1.78,.7,0,.94,0x597980,57)
  box(-2.94,5.7,1.95,.86,.94,.05,0xa5aaa9,56)
  for(let k=0;k<3;k++)b.drum(...f(-3.51+k*.5,5.7),.99,.16,.37,0xd0d0c7,56,.155,9)
  bulbs(b,f(-9,4.81),2.69,f(-.52,4.81),2.69,13,.17)
}

export function lakeYard(b,f,near){
  const {box,panel}=craft(b,f),v=1.94
  for(const x of [-5.7,-1.23])hatch(b,f,x,v,4.48,blue,near)
  box(-3.46,v+.08,9.1,.19,2.32,.67,0x1555ad,50)
  text(b,f,'CAFE LAKE YARD',-2.95,v+.188,2.662,5.61,0xf8faff,89)
  // Leave the entire stair bay clear. Negative U is coloured strip light.
  panel(-3.38,v+.19,8.45,2.34,.041,0x187afc,89,-1)
  terrace(b,f,-9.12,1,2.08,3.09,near,false)
  stairs(b,f,-8.52,2.09,3.09,blue,near)
  // The neighbouring dark sign and low tin awning on the same run of sheet.
  box(5.07,.76,8.08,1.52,0,2.77,0x363737,57)
  box(5.07,1.63,7.96,.15,2.27,.59,0x22272b,50)
  text(b,f,'FULL POWER',5.07,1.724,2.58,4.13,0xe7f4ff,89)
  for(const x of [2.06,8.08])panel(x,1.727,1.48,2.55,.051,0xff385e,89,-1)
  for(const x of [1.24,8.91])box(x,3.66,.074,.074,0,2.38,black,50)
  b.quad([[f(.98,4),2.37],[f(9.19,4),2.37],[f(9.19,1.72),2.22],[f(.98,1.72),2.22]],0x78827e,57,4,1.2)
  if(!near)return
  for(const x of [2.48,5.02,7.56]){
    panel(x,1.532,2.11,.86,1.17,0x513931,50)
    panel(x,1.55,2.03,1.83,.13,warm,89)
    box(x,1.66,2.14,.29,.84,.08,0x825039,30)
  }
  bulbs(b,f(1.24,3.66),2.335,f(8.91,3.66),2.335,10,.13,.81)
}

// A pair of face-to-face seats with a table between. Frame +z is towards
// the opposite seat. Lake Yard's white slats, High Tide's coloured cushions.
export function pair(b,f,style,i,near){
  const {box}=craft(b,f),white=style==='yard',c=white?0xe1e2dd:style==='dark'?0x316558:
    i%3===1?0x226291:0xa52d32,top=white?0x474440:0x56443a
  if(!near){
    b.flat([f(-.64,-.32),f(.64,-.32),f(.64,.32),f(-.64,.32)],.7,top,50)
    b.wall(f(0,-.24),f(0,.24),0,.7,black,50)
    for(const s of signs){
      b.wall(f(-.75,s*1.18),f(.75,s*1.18),0,.9,c,50)
      b.flat([f(-.75,s*.69),f(.75,s*.69),f(.75,s*1.18),f(-.75,s*1.18)],.49,c,50)
    }
    return
  }
  box(0,0,1.28,.63,.65,.052,top,50)
  for(const s of signs){
    box(s*.52,0,.063,.5,.025,.625,black,50)
    const z=s*.94
    if(lite()||!white){
      box(0,z,1.51,.51,.395,.095,c,50)
      box(0,z+s*.236,1.51,.071,.49,.41,c,50)
    }else{
      for(let k=0;k<5;k++)box(0,z+s*(k-2)*.103,1.51,.074,.45,.04,c,50)
      for(const h of [.57,.71,.85])box(0,z+s*.25,1.51,.04,h,.062,c,50)
    }
    for(const t of signs){
      box(t*.68,z,.053,.43,0,.451,white?c:steel,50)
      box(t*.73,z+s*.25,.041,.05,.04,.88,c,50)
      box(t*.73,z,.041,.52,.65,.041,c,50)
      box(t*.73,z-s*.22,.041,.042,.44,.237,c,50)
    }
  }
  for(const s of signs)b.drum(...f(s*.22,s*.14),.705,.044,.12,s>0?pale:0xc98642,50,.048,6)
  b.drum(...f(0,0),.705,.052,.093,warm,89,.048,6)
}
// Two or three slates against each other with the offers of the day in chalk.
export function slates(b,f,n=2,seed=1){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*.86,at=(u,v)=>[f(x+u,.24-.22*v),.05+1.08*v]
    b.quad([at(-.4,0),at(.4,0),at(.4,1),at(-.4,1)],0x8a6540,50)
    const q=(u,v,U,V,c)=>{const P=(a,k)=>{const [,y]=at(a,k),g=f(x+a,.262-.22*k);return [g,y+.004]};b.quad([P(u,v),P(U,v),P(U,V),P(u,V)],c,50)}
    q(-.35,.06,.35,.95,0x1c2220)
    // Reuse the sign glyphs. Slant the chalk against the plane of the slate
    // with a different tilt on each line. No new text texture or draw.
    const menu=[['COFFEE','चिया','JUICE'],['मःमः','JUICE','COFFEE'],['चिया','COFFEE','मःमः']][(i+seed)%3]
    for(let j=0;j<(lite()?2:3);j++){
      const slope=.14*(hash(seed+i*7+j)-.45),mid=.78-j*.268
      const chalk=(u,h)=>{
        const v=mid+h+slope*u
        return [f(x+u+.18*h,.272-.22*v),.05+1.08*v]
      }
      const pen={wall:(l,r,t,u,c)=>b.quad([chalk(l,t),chalk(r,t),chalk(r,u),chalk(l,u)],c,50)}
      text(pen,u=>u,menu[j],0,0,0,menu[j]==='चिया'?.43:.56,[0xffd275,0xf8f5db,0xadead8][j])
    }
    q(-.245,.631,.241,.645,0xc68965)
    b.quad([[f(x-.4,-.3),0],[f(x+.4,-.3),0],[f(x+.4,.02),1.12],[f(x-.4,.02),1.12]],0x5d4630,50)
  }
}
