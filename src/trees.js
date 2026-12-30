import {terrainVertex,terrainUniforms,rise,STEP} from './terrain.js'
import {Q,room} from './quality.js'
import {cityMaterial} from './quality-shaders.js'
import * as T from 'three'
import {shadows,lighting} from './sunlight.js'
import {LENS} from './lens.js'

const names=['pipal','jacaranda','bottlebrush','silkoak','pine','ashoka','camphor','palm','bamboo','shrub','hedge','marigold','rose','eucalyptus','bare','lalupate']
const heights=[14,11,6,17,18,9,10,7,9,1.2,1,.5,.63,21,11,2.1]
/*city*/// Phewa's shore has weeping willows and no eucalyptus, so they take its place.
if(globalThis.POKHARA){names[13]='willow';heights[13]=8.4}
/*end*/// Potted tulsi stands in for some marigolds and has no name or impostor of its own.
const TULSI=names.length
const {sin,cos,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const offset=(p,a,r,h)=>v(p.x+sin(a)*r,p.y+h,p.z+cos(a)*r)
const mix=(a,b,t)=>a.clone().lerp(b,t)
export const patch=t=>t<8?[t%4*512,(t>>2)*512,512]:[(t-8)*256,1024,256]

// Outline of the broad crowns in metres and shares of the height: `r` half the spread,
// `up` where the crown begins, `flat` how flat its underside is, `open` how deep the
// outline swells and sinks. `sheets` are the leaf sprays by number of the atlas.
const CROWN={
  0:{r:6.6,up:.27,flat:.62,from:.22,reach:7.2,leaves:236,size:2.3,sheets:[0],girth:.60,sway:.3,open:.26,limbs:{n:7,pitch:.42,bend:.18,forks:4,leader:.66}},
  1:{r:5.0,up:.44,flat:.45,from:.28,reach:6.0,leaves:128,size:2.0,sheets:[1,1,3],girth:.26,sway:.25,open:.38,limbs:{n:6,pitch:.72,bend:-.22,forks:4,leader:.62}},
  6:{r:3.9,up:.27,flat:.75,from:.25,reach:4.4,leaves:196,size:1.75,sheets:[0,0,13],girth:.30,sway:.12,open:.30,limbs:{n:8,pitch:.58,bend:.16,forks:4,leader:.78}},
  3:{r:2.9,up:.17,flat:1,from:.16,reach:3.1,leaves:172,size:1.65,sheets:[3],girth:.24,sway:.08,open:.22,cone:.52,limbs:{n:13,pitch:.42,bend:.35,forks:2,leader:.93}},
  13:{r:3.2,up:.38,flat:1,from:.34,reach:3.9,leaves:196,size:1.6,sheets:[3],girth:.27,sway:.14,open:.42,cone:.22,droop:.75,limbs:{n:9,pitch:.86,bend:.12,forks:3,leader:.9}},
  14:{r:3.7,up:.30,flat:.8,from:.28,reach:4.7,leaves:104,size:1.5,sheets:[12],girth:.27,sway:.28,open:.34,limbs:{n:8,pitch:.66,bend:.2,forks:6,leader:.8}}
}

// Each quad occupies 4 vertices of 3 RGBA texels. The same models drive the
// offline orthographic bake and both instanced mesh levels.
function grow(kind,low){
  let seed=204+kind*19
  const rand=(a=0,b=1)=>a+(b-a)*(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const faces=[],H=kind===TULSI?.52:heights[kind]
  const vert=(p,n,u,w,t,light,flex=0)=>[p.x,p.y,p.z,flex,n.x,n.y,n.z,light,u,w,t,kind]
  function limb(points,radii,sides,light=.92,flare=false){
    let last,basis,along=points[0].y*.5
    for(let i=0;i<points.length;i++){
      const p=points[i],r=radii[i],ring=[]
      if(i)along+=p.distanceTo(points[i-1])/1.8
      const axis=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(i-1,0)]).normalize()
      basis??=Math.abs(axis.x)<.9?v(1,0,0):v(0,0,1)
      basis.addScaledVector(axis,-basis.dot(axis)).normalize()
      const cross=axis.clone().cross(basis)
      for(let k=0;k<=sides;k++){
        const a=2*PI*k/sides,n=basis.clone().multiplyScalar(cos(a)).addScaledVector(cross,sin(a))
        const rough=1+.085*sin(5*a+i*.4)+.04*sin(3*a)
        ring.push(vert(p.clone().addScaledVector(n,r*rough),n,k/sides*Math.max(1,Math.round(radii[0]*3.2)),along,-1,light*(p.y<.15?.65:1)))
        if(last&&k&&!(flare&&i===1))faces.push([last[k-1],last[k],ring[k],ring[k-1]])
      }
      if(flare&&i===1){
        // Loft six buttresses directly into the first trunk ring, with
        // shared smooth normals. The bottom ring lies below the soil.
        let prev
        for(const [y,r,bulge,tilt] of [[-.13,.77,.29,.95],[.1,.72,.23,.68],[.32,.68,.1,.33],[0,0,0,0]]){
          const row=[]
          for(let j=0;j<=24;j++){
            const a=j*PI/12,k=j>>1
            if(!r)row.push(j%2?ring[k].map((x,l)=>(x+ring[k+1][l])*.5):ring[k])
            else{
              const wave=6*a+.35*sin(a*3),b=bulge*(.5+.5*cos(wave))
              const radial=v(cos(a),0,-sin(a)),tangent=v(-sin(a),0,-cos(a))
              const point=radial.clone().multiplyScalar(r+b).add(v(0,y,0))
              const normal=radial.addScaledVector(tangent,3*bulge*sin(wave)).add(v(0,tilt*(.48+2*b),0)).normalize()
              row.push(vert(point,normal,j/8,y*.55,-1,.71+y*.51))
            }
            if(prev&&j)faces.push([prev[j-1],prev[j],row[j],row[j-1]])
          }
          prev=row
        }
      }
      last=ring
    }
  }
  // The card grows out of its stem. Bend normals around the local spray, with
  // a second, broader component for the convex envelope of the whole crown.
  function spray(p,a,angle,len,width,t,light,roll=0,center=v(0,H*.63,0)){
    const dir=offset(v(),a,cos(angle),sin(angle)),side=offset(v(),a+PI/2,1,0).applyAxisAngle(dir,roll)
    const face=[]
    for(const [s,f] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const q=p.clone().addScaledVector(dir,len*f).addScaledVector(side,width*.5*s)
      const n=q.clone().sub(center).normalize().addScaledVector(side,.68*s).addScaledVector(dir,.5*f)
      n.y+=.36
      face.push(vert(q,n.normalize(),(s+1)*.5,1-f,t,light*(.54+f*.57),f*Math.min(.09,len*.038)))
    }
    faces.push(face)
  }
  // Turned terracotta and stone coping. Keep the lip and top normals
  // separate from the vertical faces so they catch the low sun.
  function lathe(profile,n,tag){
    for(let i=0;i<n;i++){
      const a=2*PI*i/n,b=2*PI*(i+1)/n
      for(let j=1;j<profile.length;j++){
        const [r,y]=profile[j-1],[s,h]=profile[j]
        const corner=(t,u,z)=>vert(offset(v(),t,u,z),offset(v(),t,h-y,r-s).normalize(),t,z*3,tag,.89+.11*sin(i*47))
        faces.push([corner(a,r,y),corner(b,r,y),corner(b,s,h),corner(a,s,h)])
      }
    }
  }
  const root=v(0,-.12,0)
  // Broad crowns: scaffold limbs that fork twice, and leaves on the outline this
  // species has, each hung on the nearest wood. The outline swells and sinks, so
  // sky shows between the masses without the crown falling into separate balls.
/*city*/  if(kind===13&&globalThis.POKHARA){
    // Uneven leaders from a low fork. The finer sprays use the narrow
    // olive and needle leaves already on the atlas, stretched down the twigs.
    const fork=v(.13,1.63,.085),left=v(-.68,2.97,.26),right=v(.74,3.62,-.28),spur=v(.59,2.77,1.12)
    limb(low?[root,fork]:[root,v(.067,.21,.04),v(.09,.9,.07),fork],
      low?[.212,.13]:[.294,.187,.148,.129],low?4:7,.82)
    for(const tip of [left,right,spur]){
      const knee=mix(fork,tip,.51),main=tip===right
      knee.x+=main?.26:-.19
      knee.z+=main?.06:.13
      limb(low?[fork,tip]:[fork,knee,tip],low?[.098,.058]:main?[.126,.098,.072]:[.095,.073,.053],low?3:4,.83)
    }
    const center=v(.16,4.33,0),n=low?5:8
    for(let i=0;i<n;i++){
      const a=i*2.4+rand(-.2,.2),tip=cos(a)>.67?spur:sin(a)<0?left:right,out=rand(1.92,3.23),up=rand(2.16,4.43)
      const at=t=>offset(tip,a+.31*t,out*t*(.46+.54*t),up*t*(1.96-t))
      const arm=low?[at(0),at(1)]:[at(0),at(.51),at(1)]
      limb(arm,low?[.057,.014]:[.072,.047,.012],low?3:4,.81)
      const m=low?3:10
      for(let j=0;j<m;j++){
        const t=(.12+.88*(j+rand(0,1))/m)*(arm.length-1),angle=a+rand(-2.1,2.1)
        const o=mix(arm[t|0],arm[(t|0)+1],t%1)
        const end=j>=m-2&&i%3===0?rand(1.38,2.06):rand(2.12,3.91)
        const len=Math.max(1.61,o.y-end),k=low||len<3.25?1:2,step=len/k
        const w=low?rand(1.28,1.84):rand(.77,1.19),tone=rand(.93,1.24)
        for(let q=0;q<k;q++){
          const p=offset(o,angle,q*step*.125,-step*q)
          spray(p,angle,-1.44,step*1.14,w*(1-.21*q),j%5===1?4:3,tone,rand(-1.5,1.5),center)
        }
      }
      for(let j=0;j<(low?1:3);j++){
        const t=(arm.length-1)*rand(.38,1),bud=j?mix(arm[t|0],arm[(t|0)+1],t%1):arm.at(-1)
        spray(bud,a+rand(-1.6,1.6),rand(-1.24,-.31),low?2.38:rand(1.47,1.87),low?1.89:1.22,3,rand(.89,1.12),rand(-1,1),center)
      }
      if(!low)for(const side of [-1,1])spray(arm.at(-1),a+side*.87,-1.31,2.57+.32*sin(a+side),1.04,3,1,.44*side,center)
    }
  }else/*end*/  if(CROWN[kind]){
    const {r:R,up,flat,from,limbs,reach,leaves,size,sheets,girth,sway,open:gap,droop=0,cone=0}=CROWN[kind]
    const nodes=[],axis=rand(0,6.28),lean=H*rand(.01,.05)
    const trunk=f=>offset(v(0,H*f,0),axis+f*3,lean*f+sway*sin(f*7),0)
    const rise=[0,.03,.12,from*.6,from],pts=rise.map(trunk);pts[0]=root
    const rs=[girth*1.7,girth*1.18,girth*1.02,girth*.92,girth*.86],top=limbs.leader??.8
    for(let i=1;i<=3;i++){pts.push(trunk(from+(top-from)*i/3));rs.push(girth*(.80-.24*i))}
    if(low)limb([pts[0],pts[4],pts[7]],[rs[0],rs[4],.02],5,.92)
    else{
      limb(pts,rs,kind===0?12:9,.92,kind===0)
      if(kind!==0)for(let i=0;i<5;i++)limb([trunk(.028),offset(root,i*1.257+.3,girth*1.2,girth*.4),offset(root,i*1.257+.3,girth*(2.2+cos(i*7)*.7),-.02)],[girth*.5,girth*.4,.02],4)
    }
    for(let i=1;i<=6;i++)nodes.push([trunk(from+(top-from)*i/6),girth*.2])
    for(let i=0;i<limbs.n;i++){
      const f=i/limbs.n,a=i*2.4+rand(-.35,.35),p=trunk(from+(top-from)*.86*f),L=reach*rand(.8,1.1)*(1-.5*f)
      const pitch=limbs.pitch+f*.45+rand(-.12,.12),rad=girth*(.56-.32*f)
      const m=offset(p,a+rand(-.25,.25),L*.42*cos(pitch),L*.42*sin(pitch)+.05*L)
      const e=offset(m,a+rand(-.35,.35),L*.5*cos(pitch+limbs.bend),L*.5*sin(pitch+limbs.bend))
      if(!low)limb([p,mix(p,m,.5).add(v(rand(-.1,.1),rand(-.16,.02)*L*.2,rand(-.1,.1))),m,e],[rad,rad*.84,rad*.66,rad*.3],5,.8)
      else if(i<5)limb([p,e],[rad,.02],3,.8)
      nodes.push([mix(p,m,.7),rad*.5],[m,rad*.4],[mix(m,e,.5),rad*.3],[e,rad*.2])
      for(let j=0;j<limbs.forks;j++){
        const q=mix(m,e,.15+.8*j/limbs.forks),b=a+(j%2?1:-1)*rand(.5,1.2),l=L*rand(.32,.52),t=pitch+limbs.bend*.6+rand(-.2,.5)
        const w=offset(q,b,l*.55*cos(t),l*.55*sin(t)),z=offset(w,b+rand(-.5,.5),l*.5*cos(t+.1),l*.5*sin(t+.1))
        if(!low)limb([q,w,z],[rad*.34,rad*.2,.008],3,.76)
        nodes.push([w,rad*.18],[z,.02])
      }
    }
    const middle=v(0,H*(up+(1-up)*.42),0),tall=H*(1-up)*.5,centre=v(0,H-tall*1.04,0).add(offset(v(),axis,lean*.7,0))
    const every=low?Math.max(1,Math.round(leaves/(kind===14?52:78))):1
    for(let i=0;i<leaves;i++){
      // Even over the shell, a third of them inside.
      const h=1-2*(i+.5)/leaves,a=i*2.39996+rand(-.2,.2),inner=i%4===3
      const swell=1+gap*(sin(a*2+axis)*.5+sin(a*3.1+h*4+axis*2)*.5)+.10*sin(h*9+a*2)
      const c=Math.sqrt(Math.max(0,1-h*h)),depth=inner?rand(.42,.72):rand(.84,1.04)
      const y=h<0?h*flat:h,at=offset(centre,a,c*R*swell*depth*(1-cone*h),y*tall*(1+.5*(swell-1))*depth)
      const l=size*rand(.78,1.2),out=Math.atan2(at.x-centre.x,at.z-centre.z)+rand(-.85,.85)
      const pitch=(h*.95+.12+rand(-.45,.45))-droop*rand(.6,1.5),roll=rand(-1.25,1.25),k=rand(),tone=rand(.9,1.1)
      if(at.y<H*up*.72)at.y=H*up*.72+rand(0,.5)
      let best=nodes[0],d=1e9
      for(const n of nodes){const g=n[0].distanceToSquared(at);if(g<d){d=g;best=n}}
      const base=offset(at,out,-l*.42*cos(pitch),-l*.42*sin(pitch))
      if(!low&&i%3===0&&d<R*R)limb([best[0],mix(best[0],base,.55).add(v(0,.06*Math.sqrt(d),0)),offset(base,out,l*.3*cos(pitch),l*.3*sin(pitch))],[Math.min(.05,.02+best[1]*.3),.016,.004],3,.74)
      if(i%every)continue
      // Shade gathers underneath and inside; the outside catches the sky.
      const light=tone*(inner?.62:.80+.20*h+.16*c)
      const sheet=low&&(kind===0||kind===6)?14:low&&kind===1&&k<.6?15:sheets[Math.floor(k*sheets.length)]
      spray(base,out,pitch,l*(low?1.42:1),l*(low?1.5:1.06),sheet,light*(low?.93:1),roll,middle)
    }
  }else if(kind<8){
    const radius=[.61,.28,.127,.235,.31,.125,.34,.163][kind]
    const start=[.21,.26,.31,.27,.36,.11,.26,.75][kind]
    const axis=kind===7?.61:rand(0,6.28),lean=kind===7?.79:H*rand(.012,.039)
    const trunk=f=>offset(v(0,H*f,0),axis+f*3.7,lean*f+(kind===0?.34:kind===1?.25:.08)*sin(f*9),0)
    const first=trunk(start),tip=trunk(kind===7?start:.94)
    const roots=Array.from({length:kind===0?9:5},()=>rand(.23,.51))
    if(low)limb([root,first,...(kind===7?[]:[tip])],[radius*1.3,radius*.87,.015],5)
    else{
      const pts=[root,trunk(.027),trunk(start*.63),first],rs=[radius*1.54,radius*1.14,radius*.94,radius*.88]
      if(kind!==7)for(let i=1;i<=5;i++){
        pts.push(trunk(start+(.94-start)*i/5))
        rs.push(radius*(.88-.166*i))
      }
      if(kind===0){pts[1]=trunk(.048);rs[1]=radius*1.03}
      limb(pts,rs,kind===0?12:8,.92,kind===0)
      if(kind!==0)for(let i=0;i<roots.length;i++){
        const a=i*2.4
        limb([trunk(start*roots[i]),offset(root,a,radius*1.1,radius*.44),offset(root,a,radius*(2.6+.85*cos(i*7)),-.025)],
          [radius*.34,radius*.42,.025],4)
      }
    }
    if(kind===7){
      for(let i=0;i<23;i++){
        const a=i*2.4,k=i/22,l=rand(2.1,2.85),angle=1.51-k*2.15
        const middle=offset(tip,a,l*.46*cos(angle),l*.46*sin(angle))
        if(!low)limb([tip,middle],[.043,.018],3,1.33)
        spray(tip,a,angle,l*.56,.77,5,.88,PI/2)
        spray(middle,a,angle-.91,l*.71,1.23,5,1.02,PI/2+rand(-.48,.48))
      }
    }else{
      const n=[11,10,10,21,20,31,12][kind],spreading=[0,1,2,6].includes(kind)
      const radiusMax=[6.1,4.55,1.85,2.5,3.05,.65,3.85][kind]
      const size=[2.54,2.26,1.41,1.8,2.44,1.46,1.92][kind]
      for(let i=0;i<n;i++){
        const f=i/n,a=i*2.4+rand(-.4,.4)
        const y=start+f*((spreading?.72:.92)-start)
        const origin=trunk(y),r=radiusMax*rand(.74,1.08)*Math.pow(1-f,kind===5?.44:.54)
        const rise=spreading?H*rand(.135,.235):kind===5?.64:rand(.29,1.24)
        const elbow=offset(origin,a+rand(-.56,.56),r*.47,rise*rand(.25,.72))
        const knee=offset(mix(origin,elbow,.47),a+PI/2,.089*sin(i*3.7),.115*cos(i*4))
        const wrist=offset(mix(elbow,offset(origin,a,r*.88,rise),.54),a-PI/2,.17*sin(i*1.8),.19*cos(i*2))
        const end=offset(origin,a,r*.88,rise)
        const rad=radius*(spreading?.52:.29)*(1-.66*f)
        if(!low&&spreading)limb([origin,knee,elbow,wrist,end],[rad,rad*.88,rad*.69,rad*.47,rad*.24],5,.76)
        else if(!low)limb([origin,elbow,end],[rad,rad*.66,rad*.23],3)
        else if(spreading){
          // Keep a second section in the most visible low forks.
          if(i<2)limb([origin,elbow,end],[rad,rad*.64,.015],3)
          else limb([origin,end],[rad,.015],3)
        }
        const forks=spreading?4:kind===5?1:3
        for(let j=0;j<forks;j++){
          const b=a+(j-(forks-1)/2)*rand(.52,1.17)
          const from=kind===5?end:j===0?elbow:j===2&&spreading?wrist:end
          const out=offset(from,b,size*rand(.12,kind===5?.22:.54),size*rand(kind===1?.14:-.12,kind===5?.24:.56))
          if(!low&&kind===5)for(let h=0;h<4;h++)spray(origin,a+h*1.57,-.87,1.13,.98,7,.82,h*.78)
          if(!low)limb([from,out],[rad*.36,.01],3)
          const count=spreading?(kind===1?8:9):kind===5?11:6
          for(let k=0;k<count;k++){
            const dir=b+rand(-1.96,1.96),roll=rand(-1.36,1.36)
            let pitch=rand(-.56,1.23)
            if(kind===2||kind===5)pitch=rand(-1.55,kind===5?-.84:-.32)
            if(kind===4)pitch=rand(-.35,.49)
            if(kind===1)pitch=rand(.15,1.43)
            const length=size*rand(.51,kind===1?.92:1.01),light=rand(.78,1.19)*(.87+f*.2)
            const tile=kind===6?(k%3===0?13:0):kind===5?7:kind===1&&k%5===0?3:kind===0&&k%3===0?12:kind
            if(!low&&spreading&&k%6===0){
              const twig=offset(out,dir,length*.45*cos(pitch),length*.45*sin(pitch))
              limb([out,twig],[rad*.17,.005],3,.72)
            }
            if(!low||k<(spreading?(j===0||j===2||i<2?2:3):kind===5?5:2)){
              const scale=low?1.24:1
              const sheet=low&&spreading&&kind!==2?(tile===1?15:14):tile
              const anchor=kind===5&&k%2?elbow:low&&spreading&&k===0?from:out
              spray(anchor,dir,pitch,length*scale,length*(kind===5?.77:1.03)*scale,sheet,light*(low?.87:1),roll)
            }
          }
        }
      }
    }
  }else if(kind===8){
    // A clump of culms from one foot that arch outward under their own plumes.
    const culms=low?9:15
    for(let i=0;i<culms;i++){
      const a=i*2.4+rand(-.2,.2),p=offset(root,a,rand(.08,.62),0),tall=rand(6.6,9.4)*(1-.018*i),bow=rand(.45,.95)+(i%3===0?.75:.2)
      const at=t=>offset(p,a+.25*t,bow*1.7*t*t,tall*(t-.16*t*t*t))
      limb([at(0),at(.35),at(.68),at(1)],[.052,.046,.032,.008],low?3:5,1.38)
      const twigs=low?4:9
      for(let j=0;j<twigs;j++){
        const f=.3+.7*Math.sqrt((j+rand(0,.7))/twigs),o=at(Math.min(1,f)),b=a+j*2.4+rand(-.4,.4),l=.42+.5*(1-f)
        const t=offset(o,b,l,.18)
        if(!low&&j%2)limb([o,t],[.013,.004],3,1.1)
        for(let k=0;k<(low?1:2);k++)spray(low?o:t,b+rand(-.8,.8),rand(-1.05,.35),low?2.1:rand(1.05,1.5),low?1.7:rand(.8,1.1),6,rand(.72,1.08)*(.72+.34*f),rand(-1.3,1.3))
      }
    }
  }else if(kind===TULSI){
    // Tulsi opposite leaf pairs with a raised flowering spike.
    for(let i=0;i<(low?3:7);i++){
      const a=i*2.4,p=offset(v(),a,.016,0),q=offset(p,a,.12,.34+.17*cos(i*5))
      if(!low)limb([p,q],[.006,.002],3)
      for(let j=0;j<(low?2:6);j++){
        const o=mix(p,q,.29+.115*j)
        for(const side of [0,PI])spray(o,a+j*PI/2+side,rand(.04,.68),low?.23:.14,.102,9,rand(.87,1.28),1.18)
      }
    }
  }else if(kind===10){
    for(let k=0;k<(low?2:5);k++){
      const d=low?.88:1.04
      if(!low)for(let i=0;i<4;i++)spray(offset(v(0,-.04,0),i*PI/2,.16,0),i*PI/2+k*.35,1.38,.94,.78,9,.77,k*.67)
      for(let j=0;j<4;j++){
        const a=j*PI/2
        for(let i=0;i<4;i++)spray(offset(v(0,k*.15-.06,0),a,rand(.34,.4),0).add(offset(v(),a+PI/2,(i-1.5)*.24+rand(-.04,.04),0)),a,rand(1.4,1.62),low?1.06:rand(.44,.52),.61,k%2?9:13,d,rand(-.67,.67))
      }
      for(let i=0;i<4;i++)spray(offset(v(0,.91,0),k*1.26,.18,0),i*PI/2,rand(-.1,.15),.38,.58,8,1,1.57)
    }
  }else{
    const flower=kind>=11,red=kind===15
    for(let i=0;i<(flower?22:42);i++){
      const a=i*2.4,r=Math.sqrt(rand()),p=offset(v(),a,r*(red?.34:flower?.133:.31),0)
      const length=H*(1.12-r*.25)*rand(.72,1.15)
      const angle=1.57-r*(red?.5:flower?.24:.48)
      if(!low||i%3===0){
        if(!flower&&!low)limb([p,offset(p,a,.12,.42)],[.016,.005],3)
        if(flower){
          const o=offset(p,a,length*.59*cos(angle),length*.59*sin(angle))
          if(!low)limb([p,o],[.004,.002],3)
          spray(p,a,angle,length*.79,length*.52,kind===11?8:9,.9)
          if(red){for(let k=0;k<(low?1:3);k++)spray(offset(o,a+k*2.1,.10,rand(-.02,.12)),a+k*2.1,rand(.1,.6),.44,.44,11,1.05,1.2)}
          else for(let k=0;k<(low?1:2);k++)spray(o,a+k*PI/2,angle-.24,length*.32,length*.32,kind-1,1,0)
        }else for(let j=0;j<(low?1:3);j++)spray(p,a+j,angle-j*.16,length*(j?.58:1),length*.63*(low?1.37:1),8,1,j*.6)
      }
    }
  }
  let max=0,width=0
  for(const quad of faces)for(const p of quad){
    max=Math.max(max,p[1]);width=Math.max(width,Math.hypot(p[0],p[2]))
  }
  for(const p of new Set(faces.flat()))p[1]*=H/max
  const plain=faces.length*2
  if(!low&&kind===0){
    lathe([[1.55,-.12],[1.55,.17],[1.59,.235],[1.06,.235],[1.06,-.04]],10,-2)
    lathe([[1.08,.032],[0,.03]],10,-4)
  }
  if(!low&&(kind===11||kind===TULSI))lathe([[.115,-.33],[.169,-.06],[.18,-.055],[.18,.006],[.15,.006],[.15,-.03],[0,-.03]],12,-3)
  return {faces,plain,width:width*2.12,height:H*1.05}
}
export function treeModels(){
  return names.map((name,i)=>({name,full:grow(i,false),light:grow(i,true)}))
}

export async function treeAssets(files){
  // Premultiply before generating mips so sky holes cannot darken the edges.
  async function load(name){
    const img=await files['tree-'+name+'.webp']
    const tex=new T.Texture(img)
    tex.flipY=false;tex.anisotropy=4;tex.needsUpdate=true
    if(name==='bark')tex.wrapS=tex.wrapT=T.RepeatWrapping
    return tex
  }
  const [leaves,bark,geometry]=await Promise.all([load('leaves'),load('bark'),files.trees])
  // Growth runs only in the tier-two worker. If the worker is unavailable,
  // keep the eight-view crowns instead of blocking Play to regrow the forest.
  const {specs,array}=geometry??{array:new Float32Array(4096),specs:heights.map((h,i)=>({
    width:[16,12,6,7,8,4,11,7,7,2,1.6,.55,.6,8,10,2][i],height:h*1.05,levels:[0,1].map(()=>({start:0,count:0}))
  }))}
  const modelsTex=new T.DataTexture(array,1024,array.length/4096,T.RGBAFormat,T.FloatType)
  modelsTex.needsUpdate=true
  return {specs,leaves,bark,modelsTex,branches:geometry?.branches,shade:geometry?.shade,silhouettes:!geometry}
}
export function treeGeometry(){
  const models=treeModels()
  models.push({full:grow(TULSI,false),light:grow(TULSI,true)})
  const floats=models.reduce((n,m)=>n+(m.full.faces.length+m.light.faces.length)*48,0)
  const array=new Float32Array(Math.ceil(floats/4096)*4096)
  let cursor=0
  const specs=models.map(({full,light}/*city*/,kind/*end*/)=>{
    function pack(model){
      const start=cursor/4
      let radius=0,low=0,high=0
      for(const face of model.faces)for(const p of face){
        if(p[10]>=0){
          const [x,y,s]=patch(p[10])
          p[8]=(x+2+p[8]*(s-4))/2048
          p[9]=(y+2+p[9]*(s-4))/2304
        }
        // Include the shader's widest crown, lean and maximum gust.
        radius=Math.max(radius,1.06*Math.hypot(p[0],p[2])+.025*Math.abs(p[1])+4.7*Math.abs(p[3]))
        low=Math.min(low,p[1]-5*Math.abs(p[3]));high=Math.max(high,p[1]+2*Math.abs(p[3]))
        array.set(p,cursor);cursor+=p.length
      }
/*city*/      if(globalThis.POKHARA&&kind===13)radius+=.83
/*end*/      return {start,count:model.faces.length*2,plain:model.plain,radius,low,high}
    }
    return {width:full.width,height:full.height,levels:[pack(full),pack(light)]}
  })
  return {specs,array,branches:`
    #if LEVEL == 0
      coverage=vec2(0.,1.-a);
    #else
      coverage=vec2(1.-a,1.-b);
    #endif
    // Pad each bucket to its longest mesh with degenerate triangles.
    if(float(gl_VertexID)>=style.y){gl_Position=vec4(2.,2.,2.,1.);return;}
    int i=int(style.x)+gl_VertexID*3;
    vec4 p=readVertex(i),n=readVertex(i+1),st=readVertex(i+2);
    #ifdef BOTANY
      if(st.w==8.&&st.z<0.)colour*=(.8+.35*smoothstep(.02,.09,fract(st.y*5.)));
      if(st.z>=0.){
        // Twist opposite tips in depth and hang the bottlebrush ends.
        p.xyz+=n.xyz*p.w*(st.z==2.?1.4:.86);
        p.y-=p.w*(st.z==2.?2.8:st.z==6.?1.9:.3);
      }
      if(st.z<-1.5){
        // Only raised pots and the level square get a base, never hillside trees.
        if(st.z==-3.?site.y<.31:site.y>.01){gl_Position=vec4(2.);return;}
      }
    #endif
    // Bark: pale for eucalyptus, grey for the big shade trees, green for bamboo.
    if(st.z==-1.)colour*=st.w==13.?vec3(1.55,1.50,1.38):st.w==4.?vec3(1.06,.86,.72):st.w==8.?vec3(.92,1.12,.62):vec3(.94,.90,.86);
    mat2 rot=mat2(style.z,-style.w,style.w,style.z);
    p.xz=rot*p.xz;n.xz=rot*n.xz;
    wn=n.xyz;
    // Vary the crown spread and lean without breaking branch junctions.
    p.xz*=.96+.10*tint;
    p.xz+=vec2(.032,-.023)*p.y*(tint-.5);
/*city*/${globalThis.POKHARA?`    if(st.w==13.){
      // Vary the lean and height of each fork without separating the leaders.
      float fork=smoothstep(.21,1.51,p.y),side=style.z;
      p.xz+=fork*(vec2(.50,-.35)*side+vec2(.21,.34)*(tint-.5));
      p.y+=1.16*(tint-.5)*fork*(1.-smoothstep(1.72,4.,p.y));
      colour*=st.z<0.?vec3(.62,.65,.72):vec3(.82,.91,1.14);
    }
`:''}/*end*/    world=site.xyz+site.w*p.xyz;
    #if defined(BOTANY) && LEVEL == 0
      float wind=.78+.78*wet;
      float pulse=sin(clock*2.3+world.x*.71+world.z*.39);
      p.w*=wind*(.88+.12*pulse);
      world.xz+=vec2(.62,.32)*p.w*wet;
    #endif
    float wave=sin(dot(world.xz,vec2(.87,.48))+clock*1.67);
    float gust=sin(site.x*.43+site.z*.16+clock*.93);
    world.xz+=vec2(.83,.48)*site.w*(p.w*(wave+.62*gust)+.0027*p.y*gust);
    world.y+=.31*site.w*p.w*sin(3.7*clock+world.x);
    uvt=vec3(st.xy,min(1.,st.z+1.));
/*city*/${globalThis.POKHARA?`    // Paint follows the actual bark on a minority of the lakeside trees.
    if(st.w==13.&&st.z==-1.&&tint<.34)uvt.z=-.25;
    // The bare trunk on the raised chautari at Barahi Ghat. Colour the
    // bark itself so the bands follow the lean at either mesh detail.
    if(st.w==14.&&st.z==-1.&&abs(site.y-.64)<.001)uvt.z=-.375;
`:''}/*end*/    colour*=n.w;
`,shade:`
  #if LEVEL != 2
  n=normalize(wn);vec3 eye=normalize(cameraPosition-world);
  float ndl=dot(n,sunDir);
  float transmission=pow(max(dot(-eye,sunDir),0.),3.);
  diffuse=max(ndl,0.);
  if(uvt.z>.5)diffuse=.14+.76*diffuse+(.20+.44*transmission)*max(-ndl,0.);

  #if defined(BOTANY) && LEVEL == 0
    if(uvt.z>.5){
      float light=transmission*(.25+.75*max(0.,-ndl));
      base*=vec3(1.+.25*light,1.+.21*light,1.-.13*light);
      diffuse+=.49*light;
    }else{
      vec3 fissure=texture(bark,uvt.xy*3.9).rgb;
      base*=.74+.88*fissure;
      if(uvt.z<-.5){
        float stone=step(-1.5,uvt.z);
        vec3 clay=mix(vec3(.69,.31,.17),vec3(.87,.6,.32),step(.93,fract(uvt.y*4.)));
        vec3 paving=mix(vec3(.49,.29,.22),vec3(.55,.52,.46),step(.5,uvt.y));
        vec2 mortar=fract(vec2(uvt.x*3.1831+.5*floor(uvt.y*6.),uvt.y*6.));
        paving*=.67+.33*smoothstep(.0,.045,min(mortar.x,uvt.y>.5?1.:mortar.y));
        paving*=.72+.74*texture(bark,world.xz*1.44).g;
        base=mix(clay,paving,stone)*(.69+.65*fissure.r);
        if(uvt.z< -2.5)base=vec3(.35,.245,.16)*(.48+1.25*fissure.g);
      }
    }
  #endif
/*city*/${globalThis.POKHARA?`    if(uvt.z==-.25||uvt.z==-.375){
      float band=world.y-groundRise+.036*sin(uvt.x*6.283);
      if(uvt.z==-.375){
        if(band<1.92)base=mix(base,band>1.27?vec3(.99,.78,.22):vec3(.81,.18,.095),.89);
      }else if(band>.59&&band<1.18)base=mix(base,abs(band-.89)<.104?vec3(.91,.67,.18):vec3(.72,.21,.14),.84);
    }
`:''}/*end*/    block=cityShade(world,n);
  #endif
`}
}

const vertexShader=`
${terrainVertex}
uniform sampler2D shapes;
uniform vec2 focus,cutoffs;
uniform float clock,depthOnly,reach,wet,yonder;
attribute vec4 site;
attribute vec4 style;
varying vec3 world,wn,uvt;
varying vec3 colour;
varying vec2 coverage;
vec4 readVertex(int i){return texelFetch(shapes,ivec2(i&1023,i>>10),0);}
void main(){
  float dist=length(site.xz-focus);
  float a=smoothstep(cutoffs.x-4.,cutoffs.x,dist);
  float b=smoothstep(cutoffs.y-10.,cutoffs.y,dist);
  float tint=fract(sin(dot(site.xz,vec2(.39,.71)))*918.2);
  colour=mix(vec3(.79,.82,.92),vec3(1.08,.96,.81),tint);
  #if LEVEL == 2
    coverage=vec2(1.-b,1.-smoothstep(reach-26.,reach,dist));
    #ifdef YONDER
      // The far wood takes over dot by dot where the near one ends.
      coverage=vec2(1.-smoothstep(reach-26.,reach,dist),1.-smoothstep(yonder*.8,yonder,dist));
      // Nor is anything drawn that stands behind the eye.
      if(dist<reach-26.||dist>yonder||(viewMatrix*vec4(site.xyz,1.)).z>25.){gl_Position=vec4(2.,2.,2.,1.);return;}
    #endif
    vec2 eye=normalize(cameraPosition.xz-site.xz+vec2(0.0001));
    float angle=atan(eye.x,eye.y)-style.w;
    float azimuth=mod(angle*1.27323954,8.);
    float page=floor(azimuth);
    vec2 corner=position.xy;
    world=site.xyz+site.w*vec3(eye.y*(corner.x-.5)*style.x,(corner.y-.025)*style.y,-eye.x*(corner.x-.5)*style.x);
    uvt=vec3((vec2(style.z,page+10.)+mix(vec2(.012),vec2(.988),vec2(corner.x,1.-corner.y)))/vec2(16.,18.),2.);
    wn=vec3(page,fract(azimuth),1.);
    if(depthOnly>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
  #else
    /* branches */
  #endif
  world=drape(world);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragmentShader=`
#include <common>
${shadows}
${LENS}
#ifdef CITY_LIGHT
  ${lighting}
  uniform float night;
#else
  #include <lights_pars_begin>
#endif
uniform sampler2D leaves,bark;
uniform float depthOnly,sight;
uniform vec3 cityFog;
varying vec3 world,wn,uvt,colour;
varying vec2 coverage;
void main(){
  float hash=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(hash<coverage.x||hash>=coverage.y||depthOnly<.5&&inWay(world,hash))discard;
  vec3 base;
  if(uvt.z>.5){
    vec2 st=uvt.xy;
    #if LEVEL == 2
      // Cross the seam between neighbouring viewpoints with independent noise.
      float turn=smoothstep(.41,.59,wn.y);
      vec2 dx=dFdx(st),dy=dFdy(st);
      if(fract(hash*17.13)<turn)st.y+=(wn.x>6.5?-7.:1.)/18.;
      vec4 tex=textureGrad(leaves,st,dx*.81,dy*.81);
    #else
      vec4 tex=texture(leaves,st,-.44);
    #endif
    #if LEVEL == 1
      if(tex.a<(depthOnly>.5?.54:.31))discard;
    #else
      if(tex.a<(depthOnly>.5?.59:.39))discard;
    #endif
    base=tex.rgb/tex.a;
    base=mix(base,vec3(dot(base,vec3(.25,.65,.10))),.20)*vec3(1.,.97,.96);
  }else{base=texture(bark,uvt.xy).rgb;base=mix(base,vec3(dot(base,vec3(.35,.5,.15))),.62)*.72;}
  if(depthOnly>.5){gl_FragColor=vec4(1.);return;}
  vec3 n=vec3(0.,.37,0.);
  float diffuse=.39,block=0.;
  /* foliage */
  #ifdef CITY_LIGHT
    vec3 albedo=sRGBTransferEOTF(vec4(base*colour,1.)).rgb;
    vec3 fill=bounce*(.84+.21*n.y)*(1.-.12*block);
    vec3 c=albedo*(fill+direct*(1.-block)*diffuse+localLight(world,n,night));
/*city*/${globalThis.POKHARA?`    // The wood behind them (pokhara/canopy.js) has its own colour and only air before it: so do they.
    float far=length(world-cameraPosition);
    vec3 shown=vec3(0.);
    if(far<.5*sight)shown=cityAir(c,world,far,sight,cityFog);
    if(far>.18*sight){
      vec4 way=airBetween(world.y,far,(world-cameraPosition)/far,cityFog,.75);
      shown=mix(shown,c*way.a+way.rgb,smoothstep(.18,.5,far/sight));
    }
    gl_FragColor=vec4(shown,1.);
`:`/*end*/    float away=length(world-cameraPosition),f=away/sight;
    vec3 seen=cityAir(c,world,away,sight,cityFog);
    // A tree stays a tree to the horizon: it only takes on more and more air.
    if(f>.74){vec4 way=airBetween(groundRise,away,(world-cameraPosition)/away,cityFog,.7);seen=mix(seen,c*1.3*way.a+way.rgb,smoothstep(.74,.94,f));}
    gl_FragColor=vec4(seen,1.);
/*city*/`}/*end*/  #else
  vec3 sky=vec3(.78,.82,.88),sun=vec3(1.,.84,.61)*sunPower;
  #if NUM_HEMI_LIGHTS > 0
    vec3 hemi=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.62+.31*n.y);
    sky=.71*sqrt(hemi);
  #endif
  #if NUM_DIR_LIGHTS > 0
    sun=directionalLights[0].color*vec3(.26,.25,.235);
  #endif
  vec3 c=base*colour*(sky*(1.-.18*block*sunPower)+sun*(1.-block)*diffuse);
  c=c*(1.+c*.42)/(1.+c*.58);
  float h=length(world-cameraPosition)/sight;
  gl_FragColor=vec4(mix(c,cityFog,clamp(.4*h+smoothstep(.29,1.,h)*.8,0.,1.)),1.);
  #endif
}`

// Bound each model on the same grid as the terrain vertex shader. A
// triangulated height field has no extrema between its grid vertices.
function treeBox(t,model){
  const {x,z,s,y}=t,r=s*model.radius+.12
  let min=Infinity,max=-Infinity
  for(let i=Math.floor((x-r)/STEP);i<=Math.ceil((x+r)/STEP);i++)
    for(let j=Math.floor((z-r)/STEP);j<=Math.ceil((z+r)/STEP);j++){
      const h=rise(i*STEP,j*STEP)
      min=Math.min(min,h);max=Math.max(max,h)
    }
  const box=new T.Box3()
  box.min.set(x-r,y+min+s*model.low-.12,z-r)
  box.max.set(x+r,y+max+s*model.high+.12,z+r)
  return box
}
function treeCulling(b,scene){
  const {mesh,buffer,level}=b
  mesh.geometry.boundingSphere=new T.Sphere()
  // Distant silhouettes never cast. Keep them in a single static draw.
  if(level===2){mesh.intersectsFrustum=()=>!scene.overrideMaterial;return}
  const input=b.input=new Float32Array(buffer.array.length),boxes=b.boxes=[]
  const slots=b.slots=new Int32Array(input.length/8),range={start:0,count:0}
  mesh.intersectsFrustum=frustum=>{
    let count=0,changed=false
    for(let k=0;k<b.n;k++)if(frustum.intersectsBox(boxes[k])){
      if(slots[count]!==k){
        slots[count]=k;changed=true
        for(let j=0;j<8;j++)buffer.array[count*8+j]=input[k*8+j]
      }
      count++
    }
    mesh.geometry.instanceCount=count
    if(changed){
      range.count=count*8;buffer.updateRanges[0]=range;buffer.updateRanges.length=1;buffer.needsUpdate=true
    }
    return count>0
  }
}

// A few indexed instanced draws cover all species. A vertex texture lets each
// instance pick its own model, without requiring WEBGL_multi_draw on phones.
export function createTrees(scene,assets,uniforms,small){
  const {specs,leaves,bark,modelsTex}=assets,fine=()=>!small&&Q.shader===2
  let detail=fine()
  const span={value:0},horizon={value:0},clock={value:0},focus=new T.Vector2(),cutoffs=new T.Vector2()
  const wide=small?430:600,most=small?110000:220000,capacity=room(most,'leaves')
  let reach=wide*Q.trees,budget=Math.min(capacity,most*Q.leaves),turn=Q.turn
  const batches=[],byLevel=[[],[],[]],wood=farWood()
  const limits=small?[[280,1650,2450],[102,260,340],[2]]:[[280,504,1650,2100,2450],[32,102,180,260,284,340],[2]]
  function foliage(level,defines){
    const cityLight=!!uniforms.direct
    const mat=cityMaterial(new T.ShaderMaterial({lights:!cityLight,side:T.DoubleSide,defines:{LEVEL:level,CITY_LIGHT:cityLight,BOTANY:detail,...defines},vertexShader:vertexShader.replace('/* branches */',assets.branches??''),fragmentShader:fragmentShader.replace('/* foliage */',assets.shade??''),
      uniforms:{wet:{value:0},...terrainUniforms,...(cityLight?{}:T.UniformsUtils.clone(T.UniformsLib.lights)),...uniforms,clock,focus:{value:focus},cutoffs:{value:cutoffs},
        shapes:{value:modelsTex},leaves:{value:leaves},bark:{value:bark},depthOnly:{value:0},lens:uniforms.lens??{value:new T.Vector4()},reach:span,yonder:horizon,sunDepth:{value:null},wideDepth:{value:null}}}),next=>({BOTANY:!small&&next===2}))
    // Keep the actual cutout shader in sunlight.js's override pass. Unbind
    // the sampled depth attachment while it is the active render target.
    mat.allowOverride=false
    mat.onBeforeRender=(_renderer,group)=>{
      const depth=!!group.overrideMaterial
      mat.uniforms.depthOnly.value=+depth
      mat.uniforms.sunDepth.value=depth?null:uniforms.sunDepth.value
      mat.uniforms.wideDepth.value=depth?null:uniforms.wideDepth?.value
    }
    return mat
  }
  for(const [level,sizes] of limits.entries()){
    const mat=foliage(level)
    for(const size of sizes){
      const geo=new T.InstancedBufferGeometry(),idx=[]
      const pos=new Float32Array(size*6)
      for(let i=0;i<size*2;i+=4)idx.push(i,i+1,i+2,i,i+2,i+3)
      pos.set([0,0,0,1,0,0,1,1,0,0,1,0])
      geo.setIndex(idx)
      geo.setAttribute('position',new T.BufferAttribute(pos,3))
      const buffer=new T.InstancedInterleavedBuffer(new Float32Array(Math.floor(capacity/size)*8),8)
      buffer.setUsage(T.DynamicDrawUsage)
      geo.setAttribute('site',new T.InterleavedBufferAttribute(buffer,4,0))
      geo.setAttribute('style',new T.InterleavedBufferAttribute(buffer,4,4))
      const mesh=new T.Mesh(geo,mat)
      mesh.matrixAutoUpdate=false;mesh.visible=false;scene.add(mesh)
      const batch={mesh,buffer,size,level,n:0,range:{start:0,count:0}}
      treeCulling(batch,scene)
      byLevel[level].push(batch);batches.push(batch)
    }
  }
  const modelsOf=(levels,i)=>levels.map(({start,count,plain,radius,low,high},level)=>{
    if(!detail)count=plain??count
    const batch=byLevel[level].find(b=>b.size>=count)
    if(!batch)throw Error('Tree exceeds draw bucket '+names[i])
    return {start,count,batch,radius,low,high}
  })
  const kinds=specs.map(({levels,width,height},i)=>({i:i===TULSI?11:i,width,height,models:modelsOf(levels,i)}))
  const tiles=new Map(),last=new T.Vector2(Infinity,Infinity)
  const rings=Array.from({length:Math.ceil((wide*1.4+3)/2)+1},()=>[])
  const costs=new Int32Array(rings.length*2)
  let dirtyKey=0,summary={}
  function loadTile(i,j,source){
    const tile=[]
    for(const [x,z,name,s=1,a=0,base=0] of source(i,j)){
      let y=base
      const tulsi=name==='marigold'&&y>.31&&detail&&sin(x*7+z*13)>.3
      const kind=tulsi&&kinds[TULSI]||kinds[names.indexOf(name)]
      if(kind&&detail&&name==='marigold'&&y>=.31)y+=s*.31
      if(kind)tile.push({x,z,s,a,y,kind,C:cos(a),S:sin(a)})
    }
    return {i,j,tile}
  }
  function emit(b,t,x,y,z,w){
    if(b.boxes){
      const boxes=t.boxes??=[]
      b.boxes[b.n]=boxes[b.level]??=treeBox(t,t.kind.models[b.level])
    }
    const arr=b.input??b.buffer.array,i=b.n++*8
    arr[i]=t.x;arr[i+1]=t.y;arr[i+2]=t.z;arr[i+3]=t.s
    arr[i+4]=x;arr[i+5]=y;arr[i+6]=z;arr[i+7]=w
  }
  // Beyond the near trees every crown is one card, kept in tiles of 256 m and drawn
  // together. Nothing is sorted or sent while the player walks: a tile is planted once,
  // one square of 64 m per picture, and the buffer is laid out anew when one is complete.
  function farWood(){
    const BIG=256,room=small?7000:26000,done=new Map(),yonder=()=>small?850:[480,1000,1300][Q.shader]*Math.max(1,Q.trees)
    const geo=new T.InstancedBufferGeometry(),data=new T.InstancedInterleavedBuffer(new Float32Array(room*8),8)
    data.setUsage(T.DynamicDrawUsage)
    geo.setIndex([0,1,2,0,2,3]);geo.setAttribute('position',new T.BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3))
    geo.setAttribute('site',new T.InterleavedBufferAttribute(data,4,0));geo.setAttribute('style',new T.InterleavedBufferAttribute(data,4,4))
    geo.boundingSphere=new T.Sphere();geo.instanceCount=0
    let mesh=null,work=null,list=[],at=[Infinity,Infinity],dirty=false
    function plant(source){
      const {i,j,k,out}=work
      for(const [x,z,name,s=1,a=0,base=0] of source(i*4+(k&3),j*4+(k>>2))){
        const kind=kinds[names.indexOf(name)]
        // Shrubs and flowers are less than a dot here.
        if(kind&&kind.height>4&&(Q.shader||(z*8&1)))out.push(x,base,z,s,kind.width,kind.height,kind.i,a)
      }
      if(++work.k<16)return
      done.set(i+','+j,Float32Array.from(out));work=null;dirty=true
    }
    return {
      get count(){return geo.instanceCount},
      update(p,source,ms){
        if(!mesh){
          mesh=new T.Mesh(geo,foliage(2,{YONDER:1}));mesh.matrixAutoUpdate=false;mesh.intersectsFrustum=()=>!scene.overrideMaterial;mesh.renderOrder=1;scene.add(mesh)
        }
        const r=horizon.value=yonder()
        let tries=0
        if(Math.abs(p[0]-at[0])+Math.abs(p[1]-at[1])>90||at[2]!==r){
          at=[p[0],p[1],r];list=[]
          const gap=(i,j)=>Math.hypot(Math.max(0,Math.abs(i*BIG+128-p[0])-128),Math.max(0,Math.abs(j*BIG+128-p[1])-128))
          for(const key of done.keys())if(gap(...key.split(',').map(Number))>r+BIG){done.delete(key);dirty=true}
          for(let i=Math.floor((p[0]-r)/BIG);i<=Math.floor((p[0]+r)/BIG);i++)for(let j=Math.floor((p[1]-r)/BIG);j<=Math.floor((p[1]+r)/BIG);j++){
            const d=gap(i,j);if(d<r&&!done.has(i+','+j))list.push([d,i,j])
          }
          list.sort((a,b)=>b[0]-a[0])
          if(work&&gap(work.i,work.j)>r)work=null
        }
        for(const begin=performance.now(),n=ms?1e9:1;;){
          if(tries++>=n||ms&&performance.now()-begin>ms)break
          if(!work){
            let next=list.pop()
            while(next&&done.has(next[1]+','+next[2]))next=list.pop()
            if(!next)break
            work={i:next[1],j:next[2],k:0,out:[]}
          }
          plant(source)
        }
        if(dirty&&(!work&&!list.length||done.size%6===0)){
          dirty=false
          let n=0
          for(const part of done.values()){if(n+part.length>room*8)break;data.array.set(part,n);n+=part.length}
          geo.instanceCount=n/8;mesh.visible=n>0
          data.clearUpdateRanges();data.addUpdateRange(0,n);data.needsUpdate=true
        }
      }
    }
  }
  // A fast flight brings a whole row of tiles into reach at once. Look a little further than
  // that and plant one tile per picture.
  const soon=[],stale=[],planned=[Infinity,Infinity]
  function prepare(p,source){
    if(Math.abs(p[0]-planned[0])+Math.abs(p[1]-planned[1])>12){
      planned[0]=p[0];planned[1]=p[1];soon.length=0
      const far=reach+75
      for(let i=Math.floor((p[0]-far)/64);i<=Math.floor((p[0]+far)/64);i++)for(let j=Math.floor((p[1]-far)/64);j<=Math.floor((p[1]+far)/64);j++){
        const d=Math.hypot(Math.max(0,Math.abs(i*64+32-p[0])-32),Math.max(0,Math.abs(j*64+32-p[1])-32))
        if(d<far&&(/*city*/globalThis.POKHARA||/*end*/d>reach)&&!tiles.has(i+','+j))soon.push([d,i,j])
      }
      soon.sort((a,b)=>b[0]-a[0])
    }
    const next=soon.pop(),old=!next&&stale.pop()
    if(old&&tiles.has(old[0])){tiles.set(old[0],loadTile(old[1],old[2],source));if(!stale.length)last.x=Infinity}
    if(next&&!tiles.has(next[1]+','+next[2]))tiles.set(next[1]+','+next[2],loadTile(next[1],next[2],source))
  }
  function update(p,camera,dt,source){
    clock.value+=dt
    focus.set(p[0],p[1])
    if(turn!==Q.turn){turn=Q.turn;reach=wide*Q.trees;budget=Math.min(capacity,most*Q.leaves);last.x=Infinity
      // Leaner or fuller models at once; the tiles, whose pots differ, are planted anew one per picture.
      if(detail!==fine()){
        detail=fine();specs.forEach(({levels},i)=>kinds[i].models=modelsOf(levels,i))
        stale.length=0;for(const [k,{i,j}] of tiles)stale.push([k,i,j])
      }
    }
    span.value=reach
    prepare(p,source)
    wood.update(p,source,dt?0:4)
    if(last.distanceToSquared(focus)<4)return false
    const px=p[0],pz=p[1],range=reach+3,begin=performance.now()
/*city*/    // On the hills a jump can leave hundreds of tiles to plant. Fill
    // from the eye out and show the trees already standing on each pass.
    let incomplete=false
    if(globalThis.POKHARA&&dt)while(soon.length&&soon.at(-1)[0]<range&&performance.now()-begin<6){
      const [,i,j]=soon.pop(),key=i+','+j
      if(!tiles.has(key))tiles.set(key,loadTile(i,j,source))
    }
/*end*/
    costs.fill(0)
    for(const ring of rings)ring.length=0
    for(const [key,{i,j}] of tiles)if(Math.abs(i*64+32-px)>range+130||Math.abs(j*64+32-pz)>range+130)tiles.delete(key)
    for(let i=Math.floor((px-range)/64);i<=Math.floor((px+range)/64);i++){
      for(let j=Math.floor((pz-range)/64);j<=Math.floor((pz+range)/64);j++){
        const dx=Math.max(0,Math.abs(i*64+32-px)-32),dz=Math.max(0,Math.abs(j*64+32-pz)-32)
        if(dx*dx+dz*dz>range*range)continue
        const key=i+','+j
        let cell=tiles.get(key)
        if(!cell){
          // After a jump all are missing: go on in the next picture.
          if(dt&&performance.now()-begin>7){
/*city*/            if(globalThis.POKHARA){incomplete=true;continue}
/*end*/            return false
          }
          cell=loadTile(i,j,source);tiles.set(key,cell)
        }
        for(const t of cell.tile){
          const x=px-t.x,z=pz-t.z,d=x*x+z*z
          if(d>=range*range)continue
          const k=Math.floor(Math.sqrt(d)*.5)
          rings[k].push(t)
          if(k<70){
            costs[k*2]+=t.kind.models[0].batch.size
            costs[k*2+1]+=t.kind.models[1].batch.size
          }
        }
      }
    }
    /*city*/if(!incomplete)/*end*/last.copy(focus)
    // In dense woods shorten the two fades first and keep a reserve for
    // distant silhouettes. Include a two-metre motion guard on both sides.
    function fit(level,start,end,room){
      for(let k=start;k<end;k++)if((room-=costs[k*2+level])<0)return k
      return end
    }
    const full=assets.silhouettes?0:fit(0,0,Math.ceil((small?18:25)*Math.min(1.2,Q.trees)),budget*.46),midStart=Math.max(0,full-4)
    const mid=assets.silhouettes?0:fit(1,midStart,Math.ceil((small?52:69)*Math.min(1,Q.trees)),budget*.36),farStart=Math.max(0,mid-7)
    cutoffs.set(full*2-2,mid*2-2)
    for(const b of batches)b.n=0
    let total=0,key=0
    for(let level=0;level<2;level++){
      const end=level===0?full:mid
      for(let k=level===0?0:midStart;k<end;k++)for(const t of rings[k]){
        const {start,batch,count}=t.kind.models[level]
        total+=batch.size
        emit(batch,t,start,count*2,t.C,t.S)
        if(k<32)key=(key+Math.imul(1+level,((t.x*9173+t.z*7919)|0)+1))|0
      }
    }
    const far=byLevel[2][0]
    outer:for(let k=farStart;k<rings.length;k++)for(const t of rings[k]){
      if(total+2>budget)break outer
      emit(far,t,t.kind.width,t.kind.height,t.kind.i,t.a);total+=2
    }
    const counts=[0,0,0]
    let calls=0
    for(const {mesh,level,n,buffer,slots,range} of batches){
      mesh.visible=n>0
      if(!n)continue
      if(slots)slots.fill(-1)
      else{
        mesh.geometry.instanceCount=n
        range.count=n*8;buffer.updateRanges[0]=range;buffer.updateRanges.length=1;buffer.needsUpdate=true
      }
      calls++;counts[level]+=n
    }
    summary={calls:calls+1,triangles:total+wood.count*2,counts,tiles:tiles.size,ranges:[cutoffs.x,cutoffs.y,reach]}
    const changed=key!==dirtyKey
    dirtyKey=key
    return changed
  }
  return {update,stats:()=>summary}
}
