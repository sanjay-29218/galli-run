// Phewa Lake Love Garden. The photos show a stone lookout with a narrow
// entrance, a heart arch and three fixed hearts on the green rail. Keep the
// platform on the dry side of the game's shoreline, with a clear way through.
import {frame,craft,signs,pi,rod,text,someone,dim,hash} from './lakeside-kit.js'
import {rect,inside,stairs} from './site.js'
import {heart} from './sheds.js'

const f=frame(-1267.1,-56,-pi/2),Y=.34,red=0xd22332,green=0x19654f,gold=0xf1b329,steel=0xa6aeab
// The old deck ended 1.32–1.54 m before the lake. A short masonry
// apron follows the last bend in the bank below the level coping.
const depth=7.36,back=.1-depth
const deck=rect(f(0,-depth/2),9.8,depth,f.a),approach=rect(f(0,4.55),2.5,9.1,f.a)
const rails=[[-4.82,back,4.82,back]]
for(const s of signs)rails.push([4.82*s,back,4.82*s,-.12],[4.82*s,-.12,1.18*s,-.12],[1.18*s,-.12,1.18*s,9])
const pots=signs.flatMap(s=>[.19,2.15,7.97].map(v=>[s*.92,v]))
const ramp=[9.1,9.62,10.14]
const steps=stairs(f(6.09,-7.16),f(6.09,-.4),2.34,0,Y,3)
export const lookout={
  trees:pots.map(([u,v])=>[...f(u,v),'shrub',.72+.23*hash(u+v*7),Y+.35]),
  solids:[...rails.map(([u,v,x,z])=>rect(f((u+x)/2,(v+z)/2),Math.abs(x-u)+.07,Math.abs(z-v)+.07,f.a)),
    ...pots.map(([u,v])=>rect(f(u,v),.4,.45))],
  visitors:[someone(f,-2.65,back+.53,'talk',{level:Y,night:true}),someone(f,-1.88,back+.52,'listen',{level:Y}),
    someone(f,-2.71,-1.85,'photo',{turn:pi,level:Y,night:true}),someone(f,3.7,-3.4,'phone',{turn:pi*.57,level:Y})],
  floor(x,z){
    if(inside(deck,x,z)||inside(approach,x,z))return Y
    const v=x+1267.1
    if(Math.abs(z+56)<=1.25&&v>=ramp[0]&&v<ramp[2])return v<ramp[1]?.22:.11
    return steps.floor(x,z)
  },
  draw(b,near,bank){
    const {box}=craft(b,f),rich=near&&globalThis.galliLevel!==0
    box(0,-depth/2,9.8,depth,-.16,.49,0xa19889,53)
    const edge=[-60.9,-52.8,-51.1]
    for(let i=1;i<edge.length;i++){
      const a=edge[i-1],e=edge[i],x=f(0,-depth)[0]
      b.quad([[[x,a],.33],[[x,e],.33],[[bank(e)+.01,e],.023],[[bank(a)+.01,a],.023]],0xaca594,53,(e-a)/2,.23)
    }
    steps.draw(b,near)
    box(0,4.55,2.5,9.1,-.1,.43,0xa49d8f,53)
    b.flat(approach,Y,0xa29f98,54,undefined,2.55)
    for(let i=0;i<2;i++)box(0,ramp[i]+.26,2.5,.52,0,.22-i*.11,0xada798,54)
    if(near){
      const n=rich?18:10,m=rich?14:8
      for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        const x=9.8/n,z=depth/m
        b.flat(rect(f((i+.5-n/2)*x,-(j+.5)*z),x-.022,z-.022,f.a),Y,dim(0x64676a,.92+.2*hash(i*m+j)),49)
      }
    }else b.flat(deck,Y,0x737577,54)
    for(const [u,v,x,z] of rails){
      const p=f(u,v),q=f(x,z),n=Math.ceil(Math.hypot(x-u,z-v)/(rich?.21:near?.4:1.35))
      for(const h of [.13,.76,.98])rod(b,p,Y+h,q,Y+h,h===.98?.033:.022,green,50,undefined,5)
      if(near&&z>0)rod(b,p,Y+.68,q,Y+.68,.012,gold,50,undefined,4)
      for(let j=0;j<=n;j++){
        const a=f(u+(x-u)*j/n,v+(z-v)*j/n)
        rod(b,a,Y+(j%4?.13:0),a,Y+(j%4?.76:.98),j%4?.012:.026,green,50,undefined,4)
      }
    }
    // Three hearts across the western edge. The pair crosses at different depths.
    for(const [x,z,w] of [[-3.49,back-.04,2.31],[-1.21,back+.06,2.12],[.21,back-.02,2.12]])
      heart(b,f,x,z,Y+.78,w,1.99,.105,red,{near})
    for(const x of [1.6,4.43])box(x,back+.04,.045,.05,Y+.87,1.08,green,50)
    for(const y of [1.18,1.86])box(3.04,back+.04,3.08,.05,Y+y,.05,gold,50)
    text(b,f,'फेवाताल',3.04,back+.057,Y+1.52,2.63,gold)
    // Heart portal and its planters. The opening remains clear through the centre.
    heart(b,f,0,.12,Y-.18,3.56,3.42,.21,red,{open:true,near})
    for(const s of signs){
      box(s*.99,.12,.16,.09,Y+.28,1.02,red,50)
      box(s*.76,.12,.046,.07,Y+3,.73,red,50)
    }
    for(const y of [3.16,3.72])box(0,.12,1.57,.07,Y+y,.04,gold,50)
    text(b,f,'पोखरा',0,.17,Y+3.44,1.32,gold)
    for(const [u,v] of pots){
      box(u,v,.4,.49,Y,.38,green,50)
      box(u,v,.434,.51,Y+.34,.045,0x33805f,50)
    }
    // Small double pennant, on the north rail.
    const p=f(4.81,-3.2)
    rod(b,p,Y,p,Y+4,.024,steel,56,.024,6)
    for(let i=0;i<2;i++){
      const y=Y+4-.51*i
      const at=(u,v,d)=>[f(4.81-.65*u+.72*d,-3.2+.72*u+.65*d),y-v]
      const pennon=(u,v,d,c)=>b.quad([at(u,3*v,d),at(.81-2*u,.59-v,d),at(u,.59-v,d),at(u,3*v,d)],c,50)
      pennon(0,0,0,0x163c83)
      for(const s of signs){
        pennon(.038,.035,.009*s,0xc12337)
        if(!near)continue
        const emblem=(t,r)=>at(.217+r*Math.cos(t),.386+r*Math.sin(t),.017*s)
        if(i)for(let j=0;j<8;j++){
          const a=j*pi/4
          b.quad([emblem(a,.099),emblem(a+pi/8,.064),emblem(a+pi/4,.099),emblem(0,0)],0xf8f6ed,50)
        }else for(let j=0;j<8;j++){
          const a=j*pi/8,e=a+pi/8
          b.quad([emblem(a,.102),emblem(e,.102),emblem(e,.062),emblem(a,.062)],0xf8f6ed,50)
        }
      }
    }
  }
}
