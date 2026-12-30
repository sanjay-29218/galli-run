import {ShapeUtils,Vector2} from 'three'
export const tau=Math.PI*2, white=0xf5f2e9,gold=0xe8b040,wood=0x633c2c,red=0xb63829,steel=0x9faab1
export const frame=([x,z],a=0)=>(u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
export const rect=(p,w,d,a=0)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>frame(p,a)(u/2,v/2))
export const ring=([x,z],r,n=32,a=0)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(a+i*tau/n),z+r*Math.sin(a+i*tau/n)])
export const mix=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t)
export const length=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])
export const edges=(points,fn)=>points.forEach((p,i)=>fn(p,points[(i+1)%points.length],i))
export function slab(b,points,y,h,c,id,top=id){
  edges(points,(p,q)=>b.wall(p,q,y,y+h,c,id,length(p,q)/2,h/2))
  b.flat(points,y+h,c,top,ShapeUtils.triangulateShape(points.map(p=>new Vector2(...p)),[]).flat(),2)
}
export function inside(poly,x,z){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
// A flight runs from the outer toe towards the landing. Same treads for feet and drawing.
export function stairs(toe,end,w,y,h,n=Math.ceil(Math.abs(h)/.18),c=white){
  const d=length(toe,end),a=Math.atan2(end[1]-toe[1],end[0]-toe[0]),P=frame(toe,a)
  return {
    floor(x,z){
      const [u,v]=frame([0,0],-a)(x-toe[0],z-toe[1])
      if(u>=0&&u<=d&&Math.abs(v)<=w/2)return y+h*Math.min(n,1+Math.floor(u*n/d))/n
      return null
    },
    draw(b,near){
      const count=near?n:Math.min(n,8)
      for(let i=1;i<=count;i++){
        const low=Math.min(y,y+h)-.04
        b.box(...P((i-.5)*d/count,0),d/count,w,low,y+i*h/count-low,c,a,53,54)
      }
    }
  }
}
export function site(name,ne,at,radius,stop,draw,extra={}){
  return {name,ne,at,radius,stops:[stop],solids:[],ids:[],trees:[],draw,...extra}
}
