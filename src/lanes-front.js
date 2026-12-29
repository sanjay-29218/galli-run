// Shop fronts as a narrow lane wears them. src/houses-front.js draws every front alike; while
// it draws, this stands between it and the tile and refits a few parts to the free width:
// awnings, roller shutters, corner posts and the cheeks of the open shops.
import {hash} from './streets-mesh.js'

const paint=[0x4d7488,0x6d8f80,0x8a9295,0x9b5145,0xa7a08d,0x54708f,0x7b8a5e,0x86695a,0x5d6a72,0xb58f4c,0x3f6f66,0x9aa3a6]
const far=(p,a,b)=>[p[0]+a*b[0],p[1]+a*b[1]]
// Free width from a wall out to whatever stands opposite, at most 7.2 m.
export function across(index,[x,z],[u,v]){
  for(let t=.45;t<7.2;t+=.25)if(index.inside(x+u*t,z+v*t))return t
  return 7.2
}
const own={
  wall(p,q,y,top,c,id=40,repeat=1,levels=1,up,vq){
    const raw=this.fronts,cheek=raw.cheek
    if(up&&id===57&&top<y){
      // The cloth of an awning. Its valance (one or two strips) and two braces follow.
      const L=Math.hypot(q[0]-p[0],q[1]-p[1]),d=Math.hypot(up[0]-p[0],up[1]-p[1]),n=[(up[0]-p[0])/d,(up[1]-p[1])/d]
      const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2],W=across(raw.index,mid,n),wide=y-top<.2
      const s=hash(Math.round(mid[0]*13+mid[1]*29))
      raw.walls=wide?2:1;raw.beams=2
      if(W<3.6){
        raw.off=true
        // Rolled up and tied under the board, or not there at all.
        if(s<.45&&L>1.2){
          const a=far(p,.08,n),e=far(q,.08,n)
          raw.beam.call(this,a,e,y-.03,y-.03,.13,c,57)
          for(const k of [.2,.8])this.box(a[0]+(e[0]-a[0])*k,a[1]+(e[1]-a[1])*k,.03,.16,y-.18,.17,0xd8cfb8,Math.atan2(q[1]-p[1],q[0]-p[0]))
        }
        return
      }
      raw.off=false
      const to=Math.min(d,W<5?W*.17:W*.21),lift=wide?0:.17
      raw.n=n;raw.back=to-d;raw.lift=lift
      return raw.wall.call(this,p,q,y,top+lift,c,57,repeat,levels,far(p,to,n),far(q,to,n))
    }
    if(raw.walls){
      raw.walls--
      if(raw.off)return
      return raw.wall.call(this,far(p,raw.back,raw.n),far(q,raw.back,raw.n),y+raw.lift,top+raw.lift,c,id,repeat,levels)
    }
    // The cheek of an end shop lay in the very plane of the side wall and showed through it.
    if(cheek&&(q===cheek.D||p===cheek.C)){
      const k=q===cheek.D?1:-1
      if(k<0)raw.cheek=null
      return raw.wall.call(this,far(p,k,cheek.e),far(q,k,cheek.e),y,top,c,id,repeat,levels)
    }
    return raw.wall.call(this,p,q,y,top,c,id,repeat,levels,up??p,vq??q)
  },
  beam(p,q,bottom,top,width,c,id=40){
    const raw=this.fronts
    if(raw.beams){
      raw.beams--
      if(raw.off)return
      return raw.beam.call(this,p,far(q,raw.back,raw.n),bottom+raw.lift*.5,top+raw.lift,width,c,id)
    }
    return raw.beam.call(this,p,q,bottom,top,width,c,id)
  },
  quad(k,c,id=40,u=1,v=1,ox=0,oy=0){
    const raw=this.fronts
    if(id>8&&id<26&&u===1&&k[0][1]<.4&&k[2][1]>1.9){
      const D=k[0][0],C=k[1][0],L=Math.hypot(C[0]-D[0],C[1]-D[1]),e=[(C[0]-D[0])/L*.03,(C[1]-D[1])/L*.03]
      raw.cheek={D,C,e}
      const a=far(D,1,e),z=far(C,-1,e)
      return raw.quad.call(this,[[a,k[0][1]],[z,k[1][1]],[z,k[2][1]],[a,k[3][1]]],c,id,u,v,ox,oy)
    }
    if(id===87&&v>1.2){
      // Whole number: which shutter it is (0-63) and how wide in decimetres, for the shader.
      const L=Math.hypot(k[1][0][0]-k[0][0][0],k[1][0][1]-k[0][0][1])
      const s=Math.floor(hash(Math.round(k[0][0][0]*17+k[0][0][1]*31))*64),m=Math.min(60,Math.round(L*10))
      const col=s%5===4?c:paint[s%12]
      if(s%8===3){
        // Left a hand's breadth or a good way open, with the shop dark behind it.
        const rise=.35+.5*(s>>3)/8,lo=k[0][1]
        raw.quad.call(this,[k[0],k[1],[k[1][0],lo+rise],[k[0][0],lo+rise]],0x55493d,s&16?14:22,.5,rise/2.6,.42,.9-rise/2.6)
        return raw.quad.call(this,[[k[0][0],lo+rise],[k[1][0],lo+rise],k[2],k[3]],col,118,.998,v-rise,s+64*m)
      }
      return raw.quad.call(this,k,col,118,.998,v,s+64*m)
    }
    return raw.quad.call(this,k,c,id,u,v,ox,oy)
  },
  box(x,z,w,d,y,h,c,a=0,side=40,roof=40,shrink=1){
    const raw=this.fronts
    if(w===.16&&(d===.23||d===.24)&&h>1.5){
      // A post between two shops: the grain runs its length instead of being pulled over it.
      const C=Math.cos(a),S=Math.sin(a),at=(u,v)=>[x+u*C-v*S,z+u*S+v*C],o=Math.floor(hash(Math.round(x*23+z*41))*8)/8
      const f=[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)],n=Math.max(2,Math.round(h/.85))
      const hold=this.walls;this.walls=null // too slim to hide anything
      for(let i=0;i<4;i++)raw.quad.call(this,[[f[i],y],[f[(i+1)%4],y],[f[(i+1)%4],y+h],[f[i],y+h]],c,side,.21,n,o+i*.21)
      this.walls=hold
      if(side===30&&!globalThis.__galliBake){
        raw.box.call(this,x,z,.21,.28,0,y+.2,0xb7ada0,a,49,49,.9)
        raw.box.call(this,x,z,.22,.29,y+Math.min(h-.16,1.98),.1,0xd2b69c,a,28,30)
      }
      return
    }
    return raw.box.call(this,x,z,w,d,y,h,c,a,side,roof,shrink)
  }
}
export function refit(b,index){
  const p=Object.getPrototypeOf(b)
  b.fronts={index,wall:p.wall,beam:p.beam,quad:p.quad,box:p.box,walls:0,beams:0,off:false,cheek:null}
  Object.assign(b,own)
}
export function unfit(b){for(const k of [...Object.keys(own),'fronts'])delete b[k]}
