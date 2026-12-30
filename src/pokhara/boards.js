// Painted boards with real lettering, one small sheet per place, hung on the place's own mesh.
// board: {at:[x,z], y, w, h, yaw, bg, lines:[[text, share of the height, colour]…], edge}
// yaw: the way the board looks, x = sin, z = cos. y: height of its lower edge.
import * as T from 'three'
import {receiveCityShadows} from '../sunlight.js'
import {hang} from './mist.js'
const kept=new Map()
function paint(list){
  const wide=1024,row=[],gap=6
  let x=0,y=0,tall=0
  for(const s of list){
    const h=Math.round(Math.min(230,Math.max(56,s.h*150))),w=Math.min(wide,Math.round(h*s.w/s.h))
    if(x+w>wide){x=0;y+=tall+gap;tall=0}
    row.push([x,y,w,h]);x+=w+gap;tall=Math.max(tall,h)
  }
  const c=document.createElement('canvas');c.width=wide;c.height=Math.max(64,y+tall)
  const g=c.getContext('2d')
  list.forEach((s,i)=>{
    const [x,y,w,h]=row[i]
    g.fillStyle=s.bg??'#f4efe0';g.fillRect(x,y,w,h)
    if(s.edge){g.strokeStyle=s.edge;g.lineWidth=Math.max(3,h*.035);g.strokeRect(x+h*.045,y+h*.045,w-h*.09,h-h*.09)}
    const sum=s.lines.reduce((a,l)=>a+l[1],0);let top=y+h*(1-sum)/2
    for(const [text,share,color] of s.lines){
      const size=h*share
      g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
      g.font=/[\u0900-\u097f]/.test(text)?`${size*.84}px Yatra,sans-serif`:`800 ${size*.84}px Barlow,sans-serif`
      g.fillText(text,x+w/2,top+size*.53,w*.92);top+=size
    }
    // Weather: dust from below, runs from the upper edge.
    for(let k=0;k<26;k++){g.fillStyle=`rgba(60,45,30,${.02+.03*Math.abs(Math.sin(k*7+i))})`;g.fillRect(x+w*Math.abs(Math.sin(k*91.7+i*3)),y,1+3*Math.abs(Math.sin(k*3)),h*(.2+.8*Math.abs(Math.sin(k*17))))}
  })
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const pos=[],uv=[],nor=[],index=[]
  list.forEach((s,i)=>{
    const [x,y,w,h]=row[i],r=[Math.cos(s.yaw),-Math.sin(s.yaw)],k=i*4
    for(const [a,b] of [[-.5,0],[.5,0],[.5,1],[-.5,1]]){
      pos.push(s.at[0]+r[0]*s.w*a,s.y+s.h*b,s.at[1]+r[1]*s.w*a)
      nor.push(Math.sin(s.yaw),0,Math.cos(s.yaw))
      uv.push((x+1+(w-2)*(a+.5))/wide,1-(y+h-1-(h-2)*b)/c.height)
    }
    index.push(k,k+1,k+2,k,k+2,k+3)
  })
  const g3=new T.BufferGeometry()
  g3.setAttribute('position',new T.Float32BufferAttribute(pos,3));g3.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g3.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g3.setIndex(index);g3.computeBoundingSphere();g3.boundingSphere.radius+=4000 // the relief is added in the shader
  return {g:g3,map}
}
export function signs(b,key,list){
  hang(b,u=>{
    if(!kept.has(key)){
      const {g,map}=paint(list)
      kept.set(key,{g,mat:receiveCityShadows(new T.MeshLambertMaterial({map,side:T.DoubleSide}),{...u,cityFog:u.fogColor})})
      document.fonts?.ready.then(()=>{const {map:m}=paint(list);const old=kept.get(key).mat.map;kept.get(key).mat.map=m;old.dispose()})
    }
    const {g,mat}=kept.get(key)
    return new T.Mesh(g,mat)
  })
}
