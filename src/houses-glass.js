// At valley coordinates, screen-space position differences can quantize
// the face normal enough to break a reflected skyline into speckles.
// Supply the exact same normal at all six vertices of a curtain wall.
export function glazing(b,p,q,y,h,tint,panes,floors=1,offset=0,mask=0,a=p,d=q){
  const n=[q[1]-p[1],0,p[0]-q[0]],id=81+mask
  b.vert(p,y,tint,id,offset,floors,n)
  b.vert(q,y,tint,id,offset+panes,floors,n)
  b.vert(d,h,tint,id,offset+panes,0,n)
  b.vert(d,h,tint,id,offset+panes,0,n)
  b.vert(a,h,tint,id,offset,0,n)
  b.vert(p,y,tint,id,offset,floors,n)
}
