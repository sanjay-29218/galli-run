// Small reliefs used on both sides of Mrigasthali. The face frame takes
// horizontal position and distance towards the viewer.
export function torana(b,f,y,w,h,metal=0xc99541){
  const arch=(x,k)=>y+h*k*(1-Math.abs(x)**1.65)**.72
  for(let j=0;j<16;j++){
    const a=j/8-1,d=a+.125,p=f(w*a,0),q=f(w*d,0)
    b.quad([[p,y],[q,y],[q,arch(d,1)],[p,arch(a,1)]],0xd7ae77,32,.35,1)
    for(const k of [.72,1])b.beam(f(w*a,.045),f(w*d,.045),arch(a,k)+.06,arch(d,k)+.06,w*.069,metal,56)
  }
  b.beam(f(-w,0),f(w,0),y+.03,y+.03,w*.12,0xf7d890,28)
  b.box(...f(0,.08),w*.24,w*.24,y+h*.52,h*.7,metal,0,32,56,.12)
}
export function bell(b,p,y,r){
  b.lathe(...p,[[.92,0],[1,.12],[.77,.27],[.56,1.02],[.39,1.26],[.14,1.31],[.1,1.61],[0,1.66]].map(([x,z])=>[x*r,y+r*z]),0xd6a356,56,24,.45)
  b.drum(...p,y-r*.33,r*.13,r*.75,0x957453,56,r*.08)
}
export function festoon(b,f,y,l,drop,c=0xbb3626,width=.12){
  const point=t=>[f(t*l),y-drop*(1-4*(t-.5)**2)]
  for(let j=0;j<12;j++){
    const [p,h]=point(j/12),[q,k]=point((j+1)/12)
    b.quad([[p,h-width],[q,k-width],[q,k],[p,h]],j%2?c:c&0xeedddd,50,.33,1)
    b.beam(p,q,h-width+.026,k-width+.026,.034,0xe3ae53,56)
  }
}
export function linga(b,p,y,s=1){
  b.lathe(...p,[[.49,0],[.46,.11],[.32,.15],[.48,.24],[.48,.29],[.18,.3],[.175,.64],[.14,.72],[.08,.756],[0,.77]].map(([r,h])=>[s*r,y+s*h]),0x585352,49,24,.8)
  b.drum(...p,y+.757*s,.085*s,.025*s,0xc44521,50,.045*s,10)
}
