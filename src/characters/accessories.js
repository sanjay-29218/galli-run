// Measured in metres in the Rocketbox rest pose. Attach a single group
// before the mixer starts. The lens openings are clear, including at night.
import * as T from 'three'
import {receiveCityShadows} from '../sunlight.js'
const stock=new Map()
function piece(name,woman){
  const key=name+woman
  if(stock.has(key))return stock.get(key)
  const pos=[],color=[],index=[],ink=new T.Color()
  const rim=name==='round'?0x473834:0x202027,gold=0xe6ad50
  function grid(cols,rows,f){
    const first=pos.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,c]=f(i/cols,j/rows,i,j)
      pos.push(x,y,z);ink.set(c);color.push(ink.r,ink.g,ink.b)
      if(i&&j){const b=first+j*(cols+1)+i,a=b-cols-1;index.push(a-1,a,b,b,b-1,a-1)}
    }
  }
  const tau=2*Math.PI,{sin,cos}=Math
  if(name==='cap'){
    const navy=0x212e43
    const rows=[[.026,.95],[.022,1],[.026,1.01],[.034,1.01],[.036,1],[.06,.966],[.082,.88],[.104,.71],[.117,.54],[.128,.32],[.131,0]]
    grid(48,rows.length-1,(u,v,i,j)=>{
      const [y,k]=rows[j],a=tau*u,r=k*(1+.006*cos(6*a))
      return [.112*r*sin(a),y+.007*cos(a),.139*r*cos(a)-.007,j===1||j===4||i%8===0?0x384358:navy]
    })
    grid(30,5,(u,v,i,j)=>{
      const a=(u-.5)*2.36,c=cos(a),s=sin(a),k=[0,.5,.96,1,1,0][j]
      return [(.106+.01*k)*s,.035-.023*s*s-.014*k*c-(j>3?.004:0),.123*c+.083*k*c*c,j===3?0xbd9c66:navy]
    })
  }else for(const sign of [-1,1]){
    if(name==='stud'||name==='hoop'){
      const hoop=name==='hoop'
      grid(20,7,(u,v)=>{
        const a=tau*u,b=tau*v,k=hoop?.012+.0016*cos(b):.005*sin(b*.5)
        return [sign*((woman?.070:.082)+k*sin(a)),(woman?-.052:-.044)+k*cos(a)-(hoop?.009:0),-.012+(hoop?.0016*sin(b):.005*cos(b*.5)),gold]
      })
      continue
    }
    const flat=name==='square',offset=woman?.035:.037,front=woman?.034:.033
    grid(40,6,(u,v)=>{
      const a=tau*u,b=tau*v
      const shape=x=>Math.sign(x)*Math.pow(Math.abs(x),flat?.59:.96)
      const x=offset+(.026+.0014*cos(b))*shape(sin(a))
      return [sign*x,(flat?.017:.021)*shape(cos(a))+.0015*cos(b)*cos(a)+.003,front-x*x*2.6+.0016*sin(b),rim]
    })
    grid(7,2,(u,v)=>[sign*(.059+.025*v),.009+.0017*cos(tau*u),front-.009-.13*v+.0017*sin(tau*u),v<.1?gold:rim])
    grid(8,3,(u,v)=>[sign*.013*v,.009-.004*v*v+.0015*cos(tau*u),front+.002+.0015*sin(tau*u),rim])
  }
  const g=new T.BufferGeometry().setIndex(index)
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.computeVertexNormals();stock.set(key,g);return g
}
export function accessories(head,lit,woman){
  const frame=new T.Group()
  frame.position.set(0,woman?1.612:1.686,woman?.029:.094)
  const material=receiveCityShadows(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.44}),lit)
  function part(name){
    const o=new T.Mesh(piece(name,woman),material)
    o.visible=false;o.frustumCulled=false;frame.add(o);return o
  }
  const cap=part('cap'),glasses=part('round'),ears=woman&&part('stud')
  cap.position.z=woman?-.072:-.085
  if(woman)cap.scale.set(.937,.97,.94)
  head.attach(frame)
  return {
    change(p){
      glasses.visible=!!p.glasses
      if(glasses.visible)glasses.geometry=piece(p.glasses===1?'round':'square',woman)
      if(ears){
        ears.visible=!!p.detail;ears.position.z=-.053
        if(ears.visible)ears.geometry=piece(p.detail===1?'stud':'hoop',true)
      }
    },
    hat(on){cap.visible=on}
  }
}
