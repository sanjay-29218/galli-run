// Annapurna Ajima, lower repoussé work. Measurements share the frame and
// the lifted cornice of landmarks/annapurna.js. One near mesh per side.
import {pi,signs,brass,copper} from './ktm-craft.js'

const glint=0xf9ce77,patina=0x77502e,shadow=0x493229
export function annapurnaDetails(site){
  for(let side=0;side<4;side++){
    site(318,-151.5,pi-side*pi/2,4,function*({box,ball,panel,line},f,b){
      // Hammered pipal leaves. The centre rib projects, the edges turn
      // backwards, and the long narrow tip bends away from the viewer.
      const e=3.05,h=x=>3.057+.2*Math.pow(Math.abs(x/e),9)
      const outline=[0,.034,.053,.064,.056,.037,.018,.007,0]
      for(let i=0;i<40;i++){
        const x=((i+.5)/20-1)*e,y=h(x),length=.202+.017*Math.sin(i*1.59)
        const p=(j,s)=>{
          const t=j/8,w=outline[j],u=x+w*s+.009*t*Math.sin(i)
          return [f(u,e+.042*Math.min(1,j*.5)+.032*Math.sin(t*pi)-Math.abs(s)*w*.307+.012*Math.sin(6*t+i)*t),y-length*t]
        }
        for(const s of signs)for(let j=0;j<8;j++){
          const tint=s===1?(i%3?0xe6b762:0xcf9146):(i%4?0xa9753d:patina)
          if(j===0||j===7){
            const t=j?7:1
            b.vert(...p(j?8:0,0),tint,56,0,0)
            b.vert(...p(t,j?s:0),tint,56,.3,0)
            b.vert(...p(t,j?0:s),tint,56,.3,.17)
          }else b.quad([p(j,0),p(j,s),p(j+1,s),p(j+1,0)],j===1&&s>0?glint:tint,56,.3,.17)
        }
        // Bridge the turned edge to the inscription band.
        const root=(s,r,dy)=>[f(x+s*.008,e+r),y+dy]
        b.quad([root(-1,-.009,.072),root(1,-.009,.072),root(1,.034,-.026),root(-1,.034,-.026)],i%2?brass:glint,56)
        if(i%8===7)yield
      }
      // A dark inside ring beneath the flared lip surrounds
      // the clapper, with a brighter band just above the striking edge.
      const bell=(x,z,y,k,n)=>{
        const q=f(x,z)
        const profile=[[.093,.023],[.12,0],[.128,.013],[.127,.028],[.094,.067],[.079,.164],[.062,.212],[.027,.242],[.012,.274]]
        b.lathe(...q,profile.map(([r,v])=>[r*k,y+v*k]),brass,56,n,.37)
        b.lathe(...q,[[0,y+.035*k],[.104*k,y+.012*k]],shadow,56,n,.32)
        ball(x,z,y-.021*k,.026*k,.062*k,.026*k,patina,56,6)
      }
      if(side!==2)for(const x of side?[-1.1,-.37,.37,1.1]:[-1.34,1.34]){
        bell(x,1.82,2.29,1,24)
        yield
        // Edge-on links alternate with open oval links.
        for(let j=0;j<12;j++){
          const y=2.57+j*.044
          if(j%2)box(x,1.82,.009,.031,y-.031,.065,copper,56)
          else{
            const point=(i,s)=>[f(x+(.013+.004*s)*Math.cos(i*pi/4),1.833),y+(.029+.004*s)*Math.sin(i*pi/4)]
            for(let i=0;i<8;i++)b.quad([point(i,-1),point(i,1),point(i+1,1),point(i+1,-1)],i<3?glint:patina,56)
          }
        }
        line(x,1.83,3.073,x,1.702,3.073,.027,patina)
        yield
      }
      for(const i of [8,31]){
        const x=((i+.5)/20-1)*e,y=h(x)
        box(x,e+.052,.009,.011,y-.279,.361,patina,56)
        bell(x,e+.052,y-.367,.388,12)
        yield
      }
      if(side===2)return
      // Gold textile over the brackets, gathered at the outer tips. Three
      // horizontal borders cross the folds without flattening the pleats.
      for(const s of signs){
        const edge=[2.05,2.38,2.42,2.74,3.08],top=[2.98,2.95,2.93,3.02,3.08],span=[0,.22,.47,.72,.83]
        const sample=(arr,j)=>{const i=Math.min(3,Math.floor(j/8));return arr[i]+(arr[i+1]-arr[i])*(j/8-i)}
        const point=(j,t)=>{
          const lo=sample(edge,j),hi=sample(top,j),u=sample(span,j)
          const fold=.027*Math.cos(j*1.57+.28*t)+.012*Math.sin(j*.59)
          return [f(s*(1.7+u),1.771+fold*(1-.4*t)),lo+(hi-lo)*t]
        }
        const rows=[0,.056,.084,.14,.91,1]
        for(let j=0;j<32;j++){
          const c=[0xcb9847,0xa5702f,0xf2c36c,0x906232][j%4]
          for(let k=0;k<5;k++){
            const a=rows[k],v=rows[k+1]
            b.quad([point(j,a),point(j+1,a),point(j+1,v),point(j,v)],k===1?shadow:k===2||k===4?glint:c,56,.19,v-a)
          }
        }
        yield
        // The reverse is visible through the next bay.
        const back=(j,t)=>{
          const [q,y]=point(j,t)
          return [[q[0]+.123*Math.sin(f.a),q[1]-.123*Math.cos(f.a)],y]
        }
        for(let j=0;j<32;j++)b.quad([back(j,0),back(j+1,0),back(j+1,1),back(j,1)],j%2?0xb68849:patina,56,.1,.88)
        yield
      }
      // Two depths of narrow red muntins, with brass rosettes at their
      // intersections. Keep the doorway and the shelves unobstructed.
      for(const s of signs){
        const a=side?0:.66,w=1.42-a,x=s*(a+w/2)
        for(const y of [1.54,2.082,2.584]){
          box(x,1.52,w,.045,y,.036,0x761d18,50)
          panel(x,1.545,w,y+.023,.009,0xd49748,56)
        }
        const count=side?5:3
        for(let j=0;j<count;j++){
          const u=s*(a+(j+.5)*w/count)
          box(u,1.513,.026,.042,1.558,1.028,0x922d1f,50)
          // A punched flower has an embossed centre and eight scallops.
          for(const y of [1.56,2.097,2.59]){
            const rim=j=>{
              const r=j%2?.023:.034
              return [f(u+r*Math.cos(j*pi/8),1.543),y+r*Math.sin(j*pi/8)]
            }
            for(let i=0;i<16;i++){
              const gilt=i%2?glint:brass
              b.vert(...rim(i),gilt,56,.2,0)
              b.vert(...rim(i+1),gilt,56,.4,0)
              b.vert(f(u,1.569),y,gilt,56,.3,.25)
            }
          }
        }
        yield
      }
    },29)
  }
}
