import {plan,mix} from './houses-plan.js'
import {faces} from './houses-map.js'
import {ringPoints,center,offsets} from './batch.js'

function quad(out,a,b,c,d,id){
  for(const [p,u,v] of [[a,0,0],[b,1,0],[c,1,1],[a,0,0],[c,1,1],[d,0,1]])out.push(...p,u,v,id)
}

// Centre, bearing, width, step rise, tiers, setback, timber sanctum width.
const patan=[
  [1596,3560.16,.274,11.4,.37,2,.54,7.5],[1591.22,3578.08,.268,11.5,.66,2,.82,4.36],
  [1574.5,3587.9,.261,14.22,.75,3,.88,0],[1568.35,3607.25,.155,11.18,.83,3,.78,6.62],
  [1573.71,3633.66,.273,12.85,.76,3,.82,4.4],[1567.05,3621.64,.259,4.25,.2,3,.22,0]
]
export function quarter(data,index,i,j,small){
  const lights=[],mats=[],wires=[]
  function diyo(at,u,y,d,wall=false){
    const p=at(u,d,y+.108)
    lights.push(...p,1,0,u*23+y)
    const point=(a,b)=>at(u+a,d+b,y+.009)
    quad(mats,point(-.48,-.35),point(.48,-.35),point(.48,.35),point(-.48,.35),1+u)
    if(wall){
      const corner=(a,b)=>at(u+a,.039,y+b)
      quad(mats,corner(-.49,-.4),corner(.49,-.4),corner(.49,.6),corner(-.49,.6),1+u)
    }
  }
  function shrine(x,z,r,w,y,depth=w,margin=.18){
    for(let k=0;k<4;k++){
      const a=r+k*Math.PI/2,L=k%2?depth:w,D=k%2?w:depth
      const at=(u,d,h)=>{
        const [px,pz]=offsets(x,z,u-L/2,D/2-margin+d,a)
        return [px,h,pz]
      }
      for(let u=.32;u<L-.25;u+=small?.72:.46)if(k!==3||Math.abs(u-L/2)>1.34)diyo(at,u,y,0)
    }
  }
  const front=(x,z,r)=>(u,d,y)=>{
    const [px,pz]=offsets(x,z,d,u,r)
    return [px,y,pz]
  }
  function toran(at,d,y,w,h){
    const n=small?22:38
    for(let k=0;k<=n;k++){
      const a=Math.PI*k/n
      lights.push(...at(w*Math.cos(a),d,y+h*Math.sin(a)),2,k%8<3?1:0,0)
    }
  }
  for(const [x,z,r,w,rise,n,inset,core] of patan){
    if(Math.floor(x/64)!==i||Math.floor(z/64)!==j)continue
    for(let t=0;t<n;t++)shrine(x,z,r,w-2*t*inset,rise*(t+1))
    const at=front(x,z,r),top=n*rise,count=Math.ceil(top/.235)
    if(rise>.3)for(let k=0;k<count;k+=2)for(const side of [-1,1])
      diyo(at,1.11*side,top*(count-k)/count,w/2-(n-1)*inset+.29*(k+.5))
    if(core){
      toran(at,core/2+.27,top+2.37,1.06,.84)
      if(core>6)for(const side of [-1,1])for(let k=-1;k<=1;k++)
        diyo(at,side*core*.34+k*.4,top+.70,core/2+.2)
    }
  }
  for(const b of data.tile(i,j)){
    // Annapurna Ajima's lower stone step, then Akash Bhairav's seven shop pads.
    if(b[5]===-1&&b[0][0]===3155){
      shrine(318,-151.5,0,4.9,.16)
      shrine(318,-151.5,0,4.04,.34,4.04,.11)
      toran(front(318,-151.5,-Math.PI/2),1.73,2.64,.96,.65)
      continue
    }
    if(b[5]===38659&&b[0].length===8){
      const pts=ringPoints(b[0]),[x,z]=center(pts)
      if(Math.hypot(x+278.8,z-192.4)<2){
        const r=Math.atan2(pts[0][1]-pts[3][1],pts[0][0]-pts[3][0])
        const at=front(x,z,r)
        for(let k=0;k<9;k+=2)shrine(x,z,r,22.4-1.4*k,.8*(k+1))
        for(let k=1;k<36;k+=3)for(const side of [-1,1])diyo(at,side*.83,.2*(k+1),11.2-.175*(k+.5))
        for(const [w,y] of [[10.1,11.26],[6.38,15.4],[3.7,19.3]])shrine(x,z,r,w,y,w,.116)
        toran(at,3.78,10.14,1.23,-.36)
        continue
      }
    }
    if(b[5]===46237&&b[0].length===8){
      const pts=ringPoints(b[0]),[x,z]=center(pts)
      if(Math.hypot(x-42.1,z+.4)<1){
        const r=Math.atan2(pts[2][1]-pts[3][1],pts[2][0]-pts[3][0])
        const at=(u,d,y)=>{
          const [px,pz]=offsets(x,z,u-7.315,d,r)
          return [px,y,pz]
        }
        for(let l=0;l<7;l++)for(let m=0;m<5;m++)diyo(at,l*2.09+.25+m*.4,.25,3.39)
        continue
      }
    }
    if(b[6]<0||b[5]<0||index.opening(b))continue
    const pts=ringPoints(b[0])
    if(b[3]){
      const [x,z]=center(pts),r=Math.atan2(pts[1][1]-pts[0][1],pts[1][0]-pts[0][0])
      const local=pts.map(([a,c])=>offsets(0,0,a-x,c-z,-r))
      const extent=k=>Math.max(2.8,...local.map(v=>Math.abs(v[k])*2))
      const base=b[5]===34097?1.16:Math.min(b[2]*.018,3.8)
      shrine(x,z,r,extent(0)*1.005,base/Math.max(3,Math.round(base/.2)),extent(1)*1.005,.035)
      continue
    }
    const {x,z,h,ground:g,floors,cap,kind,seed,s,old,start,roof}=plan(b,pts)
    if(kind===1||roof===57)continue
    const market=(x-188)**2+(z+25)**2<485**2||(x-244)**2+(z+1060)**2<425**2||(x-1570)**2+(z-3645)**2<410**2
    for(let k=0;k<pts.length;k++){
      const flags=faces[start+1+k]
      if(flags&1||!(flags&44))continue
      const [a,c]=pts[k],[b0,b1]=pts[(k+1)%pts.length],L=Math.hypot(b0-a,b1-c)
      if(L<2.6||L>68)continue
      const dx=(b0-a)/L,dz=(b1-c)/L,r=mix(seed+k*497)
      const shop=![2,3,5].includes(kind)&&(flags&12||kind===4||old&&flags&2)
      if(r%100>=(market?91:shop?76:52))continue
      const at=(u,d,y)=>[a+dx*u+s*dz*d,y,c+dz*u-s*dx*d]
      const n=Math.max(1,Math.round(L/(old?3.19:3.03+(seed%8)*.155)))
      const balcony=L>2.85&&kind!==4&&kind!==3&&(kind===2||kind===5||seed%10<(old?2:7))
      const depth=balcony?(kind===2?1.36:old?.61:.79+(seed%5)*.09):.28
      const hue=(r>>>9)%10,colour=hue<5?0:hue-4
      let last
      function bulb(u,d,y,m,col=colour){
        const p=at(u,d,y)
        if(last&&!small)wires.push(...last,0,0,0,...p,0,0,0)
        last=p
        lights.push(...p,0,col,m*.72+r%71)
      }
      const spacing=small?.59:.36,top=h+cap+.025
      const count=Math.ceil(L/spacing)
      for(let m=0;m<=count;m++)bulb(L*m/count,.163,top-.13*Math.sin(Math.PI*m/count),m)
      if(floors&&((r>>>6)%3||market)){
        const drops=Math.ceil(L/(small?1.65:market?.93:1.28))
        for(let m=0;m<drops;m++){
          last=undefined
          const u=(m+.5)*L/drops,stop=g+.08+(r%3===1?mix(r+m)%28*.08:0)
          const dropDepth=depth+.067
          if(!small)wires.push(...at(u,.16,top),0,0,0,...at(u,dropDepth,top),0,0,0)
          for(let y=top;y>stop;y-=spacing*(.91+.018*(m%8))){
            const bow=Math.sin((top-y)*Math.PI/(top-stop))
            bulb(u+.09*bow*Math.sin(m*7),dropDepth+.095*bow,y,m+y*.63,hue===9?1+m%4:colour)
          }
        }
      }
      for(let f=0;f<floors;f++){
        last=undefined
        const y=g+f*(h-g)/floors
        if(balcony||r%3===0)for(let m=1;m<count;m++){
          const t=m/count
          bulb(t*L,depth+.06,y+(balcony?.98:0)-.19*Math.abs(Math.sin(t*Math.PI*n)),m+f,hue%2?0:colour)
        }
        if(!old&&!balcony&&kind===0&&n*floors<=30&&f<2&&r%2)
          for(let m=0;m<n;m++)for(let l=-1;l<=1;l++)diyo(at,(m+.5)*L/n+l*.36,y+.27*(h-g)/floors+.02,.115)
      }
      if(kind===2||kind===3||kind===4&&!shop)continue
      const bays=shop?Math.max(Math.round(L/3.62),Math.ceil(L/4.5)):n,w=L/bays
      for(let m=0;m<bays;m++){
        if(!shop&&m!==seed%n)continue
        const mid=(m+.5)*w,span=(shop?w:Math.min(2.55,w))-.26
        const height=shop?g-.17:Math.min(g,3.02)-.08
        const flowers=Math.ceil(span/(small?.105:.078))
        for(let l=0;l<=flowers;l++){
          const t=l/flowers,y=height-.32*Math.abs(Math.sin(t*Math.PI*(shop?3:2)))
          lights.push(...at(mid+(t-.5)*span,shop?.32:.13,y),2,l%9<3?1:0,0)
        }
        const step=shop?(flags&16?.23:.145):.012
        for(let u=.34;u<w-.2;u+=small?.57:.37)if(shop||Math.abs(u-w/2)>.42)diyo(at,m*w+u,step,.235,true)
        if((r+m)%3===0&&w>1.7){
          const p=(u,v)=>at(mid+u,v,.066)
          quad(mats,p(-.65,2.33),p(.65,2.33),p(.65,.38),p(-.65,.38),0)
          for(const side of [-1,1])diyo(at,mid+side*.57,.065,1.68)
        }
      }
    }
  }
  return [new Float32Array(lights),new Float32Array(mats),new Float32Array(wires)]
}

// Read packed rings directly. Avoid triangulating thousands of offscreen houses.
export function skyline(data,i,j,out,small){
  const {xy,start,seed,tops}=data
  for(const [a,b] of data.ranges(i,j))for(let n=a;n<b;n++){
    const r=mix(seed[n]+37)
    if(r%(small?7:4)||data.hidden(n)||tops[n]<47)continue
    const k=start[n]*2,x=xy[k]*.1,z=xy[k+1]*.1
    const dx=xy[k+2]*.1-x,dz=xy[k+3]*.1-z
    const count=Math.min(8,Math.floor(Math.hypot(dx,dz)/1.22))
    const adjust=data.kind[n]&12?0:[-1.9,0,2.6,-.6,1.4,-.3,.55][r%7]
    for(let m=0;m<count;m++)out.push(x+dx*m/count,Math.max(2.8,tops[n]*.1+adjust)+.88,z+dz*m/count,3,r%13<8?0:1+(r>>>7)%5,m+r%90)
  }
}
