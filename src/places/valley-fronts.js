// Use the same decimetre corners for walls, roofs and collision. The public
// face is measured independently so a sign can span several adjoining ways.
import {ShapeUtils,Vector2} from 'three'
import {precinct} from './golden-temple.js'
import {craft,signs,frame} from './ktm-craft.js'
import {visitor} from './civic.js'
import {withStatues} from '../statues.js'
import {lettering} from './valley-signs.js'

export const ivory=0xf2ece0,steel=0xb8c2c6,slate=0x454953,rust=0x99473b,glass=0xa5c5d7
export function front(x,z,a){
  const s=precinct(x,z,a),{p,steps,solids}=s,trees=[],visitors=[]
  function walk(x,w,n,tread,rise,landing){
    for(let i=0;i<n;i++){
      const d=landing+tread*(n-i-1)
      steps.push([x,d/2,w-.043*i,d,rise*(i+1),i%3?0xd3c9be:0xc6bbae,54])
    }
  }
  function plant(x,z,kind,scale=1,h=0){trees.push([...p(x,z),kind,scale,h])}
  function guest(x,z,type,turn=0,night=false){visitors.push(visitor(p(x,z),a+turn,type,undefined,night))}
  function place(name,ne,at,radius,ids,stop,fact,draw,group='sight'){
    return {name,ne,at,fact,group,icon:group==='temple'?'pagoda':'palace',radius,ids,solids,trees,visitors,floor:s.floor,
      stops:[[...p(...stop),fact]],draw:withStatues(draw,group==='temple'?28000:9000)}
  }
  function tools(b,near){
    const t=s.tools(b,near),c=craft(b,p)
    const label=(...args)=>{if(near)lettering(b,p,...args)}
    function doors(x,z,y,w,h,n){
      c.panel(x,z,w,y,h,0x8199a5,64,n,2)
      if(!near)return
      for(let i=0;i<=n;i++)c.box(x+w*(i/n-.5),z+.04,.083,.11,y,h,steel,56)
      c.box(x,z+.08,w,.13,y,.17,slate,56)
      c.box(x,z+.12,w,.083,y+h*.71,.081,steel,56)
      for(const side of signs){
        c.box(x+side*.16,z+.11,.04,.11,y+.82,.66,ivory,56)
        c.box(x+side*w*.25,z+.065,w*.46,.04,y+1.17,.063,ivory,50)
      }
      c.box(x,z+.08,w,.16,y+h-.16,.11,0xffefcf,89)
    }
    return {...t,...c,label,doors}
  }
  return {...s,walk,plant,guest,place,tools}
}

export function shell(b,ring,h,col,id=51){
  for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length]
    b.wall(p,q,.01,h,col,id,Math.hypot(q[0]-p[0],q[1]-p[1])/(id===59?1.6:3),h/(id===59?1.6:3))
  }
  b.flat(ring,h,0xd4cfc7,48,ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]).flat(),3)
}

// Side elevations use the actual outside of each edge, including the
// reversed Academy ring. Keep returns and party walls free of windows.
export function* windows(b,ring,edges,levels,spacing=3.2){
  const area=ring.reduce((sum,[x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length]
    return sum+x*v-z*u
  },0)
  for(const i of edges){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],length=Math.hypot(u-x,v-z)
    const face=frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x)+(area>0?Math.PI:0))
    const {box,panel}=craft(b,face),n=Math.max(1,Math.floor(length/3.86)),bay=length/n
    for(let j=0;j<n;j++){
      const at=(j-(n-1)/2)*bay
      for(let k=0;k<levels;k++){
        const y=1.21+k*spacing,w=Math.min(2.8,bay*.68)
        panel(at,.05,w,y,1.78,slate,49)
        panel(at,.083,w-.18,y+.09,1.58,(j+2*k)%5?glass:0x85989e,64,3,2)
        box(at,.13,w+.19,.38,y-.085,.13,0xddd4c5,49)
        box(at,.21,w+.28,.52,y+1.76,.11,steel,49)
      }
      if(j%3===2)yield
    }
    yield
  }
}
