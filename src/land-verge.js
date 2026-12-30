import {aprons,taxiways} from './places/airport-art.js'
// Rough grass of the airfield: clear of its runway, taxiways and aprons. Nothing
// else stands there, so the player always walks through some of it.
const runway=[[5519.31,-366.99],[4273.51,2706.85]]
function turf(x,z){
  const off=([ax,az],[bx,bz])=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-ax-t*dx,z-az-t*dz)}
  if(off(...runway)<34)return false
  for(const path of taxiways)for(let i=1;i<path.length;i++)if(off(path[i-1],path[i])<13.5)return false
  for(const f of aprons){
    let odd=false
    for(let i=0,j=f.length-1;i<f.length;j=i++)if(f[i][1]>z!==f[j][1]>z&&x<(f[j][0]-f[i][0])*(z-f[i][1])/(f[j][1]-f[i][1])+f[i][0])odd=!odd
    if(odd||f.some((p,i)=>off(p,f[(i+1)%f.length])<2))return false
  }
  return true
}
// The same paving on the map of the city from above (far-map.js).
export function airfield(draw,k,x0,z0){
  const line=(path,w)=>{draw.lineWidth=w*k;draw.beginPath();path.forEach(([x,z],i)=>draw[i?'lineTo':'moveTo']((x-x0)*k,(z-z0)*k));draw.stroke()}
  draw.strokeStyle=draw.fillStyle='rgb(0,255,0)'
  line(runway,46);for(const path of taxiways)line(path,20)
  for(const f of aprons){draw.beginPath();f.forEach(([x,z],i)=>draw[i?'lineTo':'moveTo']((x-x0)*k,(z-z0)*k));draw.fill()}
}
// Draw a few different tufts once, with a transparent gutter for mipmaps.
// The seed is local: switching quality or revisiting a street preserves it.
function meadow(T){
  const c=document.createElement('canvas'),p=c.getContext('2d')
  c.width=512;c.height=256
  let seed=71
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<8;i++){
    p.save();p.translate(i%4*128,(i>>2)*128)
    if(i<5){
      for(let j=0;j<(i===4?9:23);j++){
        const x=15+rand()*98,d=(rand()-.5)*28,h=22+rand()*(94-Math.abs(d)),w=i===4?6+rand()*8:.75+2*rand()
        p.fillStyle='hsl(0 0% '+(52+rand()*47)+'%)'
        p.beginPath();p.moveTo(x,125)
        p.quadraticCurveTo(x+d*.18-w,120-h*.68,x+d,123-h)
        p.quadraticCurveTo(x+d*.18+w,120-h*.61,x+w*.4,125)
        p.fill()
        if(i===3&&j%6===0){
          p.fillStyle='#fff';p.beginPath();p.ellipse(x+d,119-h,2,8,d*.02,0,6.29);p.fill()
        }
      }
    }else{
      const points=i===5?[[7,67],[27,42],[65,34],[119,64],[77,90],[45,94]]:
        i===6?[[16,38],[60,16],[104,35],[114,84],[53,110],[12,76]]:[[8,23],[118,15],[108,96],[38,112]]
      for(let j=0;j<points.length;j++){
        p.fillStyle=['#aaa','#fff','#ddd','#777','#999','#bbb'][j]
        p.beginPath();p.moveTo(63,60);p.lineTo(...points[j]);p.lineTo(...points[(j+1)%points.length]);p.fill()
      }
    }
    p.restore()
  }
  const tex=new T.CanvasTexture(c);tex.flipY=false;return tex
}

const vertex=`
attribute vec4 site,shape;
attribute vec3 dye;
uniform float time,reach,eyeRise;
varying vec2 st;
varying vec3 tint,world;
void main(){
  vec2 d=shape.xy;
  float h=shape.z,k=shape.w,t=uv.y;
  float fade=1.-smoothstep(reach*.54,reach,length(vec3(site.x,eyeRise,site.y)-cameraPosition));
  vec2 pos=site.xy+d*(uv.x-.5)*fade;
  float lift=t*h;
  if(k<5.){
    pos+=vec2(.14,.057)*sin(time*2.1+dot(site.xy,vec2(.91,.74)))*h*t*t;
  }else if(k>7.5){
    // Two sloping faces of each root, tapering to a point in the soil.
    float w=(1.-t)*site.w;
    pos=site.xy+fade*(d*uv.x+vec2(-d.y,d.x)*w*(1.-uv.x*.79));
    lift=t*h*(1.-.96*uv.x);
  }else{
    pos+=vec2(-d.y,d.x)*(t-.5)*fade;
    lift=h*t;
  }
  world=drape(vec3(pos.x,site.z+lift*fade,pos.y));
  st=(vec2(mod(k,4.),floor(k*.25))+vec2(uv.x,1.-t))*vec2(.25,.5);
  tint=dye*(k<5.?.37+.7*t:.9);
  if(k>7.5){
    st=vec2(-1.);
    tint=dye*(.68+.46*t);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragment=`
uniform sampler2D tuft;
uniform vec3 bounce,direct;
uniform sampler2D lightField;
uniform vec2 fieldAt;
uniform vec4 evening;
varying vec2 st;
varying vec3 tint,world;
void main(){
  vec4 c=st.x<0.?vec4(1.):texture(tuft,st,-.38);
  float a=smoothstep(.17,.52,c.a);
  if(a<.04)discard;
  float shade=cityShade(world,vec3(0.,1.,0.));
  vec3 light=bounce+direct*(.64*(1.-shade));
  if(evening.x>.001){
    vec2 uv=(world.xz-fieldAt)/384.+.5;
    vec2 lamp=textureLod(lightField,uv,0.).rg*1.4+textureLod(lightField,uv,4.6).rg*.35;
    vec3 near=vec3(1.75,.95,.4)*lamp.x+vec3(1.2,1.4,1.5)*lamp.y;
    light+=evening.x*near/(1.+.55*max(near.r,near.g));
  }
  gl_FragColor=vec4(tint*light*min(1.,c.r/max(.35,c.a)),a);
}`

// One draw. Cache 4 m squares of clumps and rebuild only the new strip
// when walking. The outside squares sit beyond the end of the fade.
export function verge(T,scene,lit,terrain,shadows,Q,index,green,small,reserved,oldTown,inYard){
  const pitches=index.places.filter(p=>p.fieldGrass)
  let mesh,site,shape,dye,last='',cache=new Map()
  function make(){
    const geo=new T.InstancedBufferGeometry(),max=21000
    geo.setIndex([0,1,2,2,1,3])
    geo.setAttribute('position',new T.Float32BufferAttribute(12,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2))
    const attr=(name,n)=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(max*n),n)
      geo.setAttribute(name,a);return a
    }
    site=attr('site',4);shape=attr('shape',4);dye=attr('dye',3)
    const mat=new T.ShaderMaterial({uniforms:{...lit,tuft:{value:meadow(T)},reach:{value:0}},
      vertexShader:terrain+vertex,fragmentShader:shadows+fragment,side:T.DoubleSide,alphaToCoverage:true})
    mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.name='Winter grass'
    scene.add(mesh)
  }
  function patch(i,j){
    const sites=[],shapes=[],colours=[]
    let seed=Math.imul(i,374761393)^Math.imul(j,668265263)
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const put=(x,z,w,h,k,r,g,b,y=-.012)=>{
      const a=rand()*6.283
      sites.push(x,z,y,0);shapes.push(Math.cos(a)*w,Math.sin(a)*w,h,k);colours.push(r,g,b)
    }
    const x0=i*4,z0=j*4
    const lawn=reserved(x0,z0,x0+4,z0+4)
    // Little grows where houses stand close (the ground there: `built` in ground-near.js).
    let walls=0
    for(let n=0;n<8;n++)if(index.inside(x0+2+11*Math.cos(n*.785),z0+2+11*Math.sin(n*.785),.1))walls++
    const trodden=walls>(lawn?2:1)?.8:walls&&!lawn?.45:0
    const field=lawn&&x0>3900&&x0<5700&&index.places.some(p=>p.radius>2000&&p.bare?.(x0+2,z0+2))&&Math.hypot(x0-4692,z0-740)>330
    const pitch=pitches.find(p=>p.fieldGrass(x0+2,z0+2)/*city*/||
      globalThis.POKHARA&&p.grassyBank&&Math.abs(x0-p.at[0])<p.radius+4&&
      (p.fieldGrass(x0+3.65,z0+2)||p.fieldGrass(x0+.35,z0+2))/*end*/)
    if(pitch){
      // Kept short where people play. Only clumps off the worn tracks.
      for(let k=0;k<86;k++){
        const x=x0+4*rand(),z=z0+4*rand()
        if(!pitch.fieldGrass(x,z)||index.onRoad(x,z,.19,true)||index.inside(x,z,.18))continue
        const dry=.46+.23*Math.sin(x*.66+z*.2)+.34*rand()
/*city*/        // Four-metre tiles can have their centre in the water. Test the
        // banks above at both edges too, then root taller clumps on the lip.
        const bank=globalThis.POKHARA&&pitch.grassyBank?(pitch.floor(x,z)??.036)-.009:.027
/*end*/        put(x,z,.24+rand()*.21,.055+rand()*.063/*city*/+Math.max(0,bank-.06)*.42/*end*/,rand()*3|0,.084+.22*dry,.18+.12*dry,.048+.085*dry,/*city*/globalThis.POKHARA?bank:/*end*/.027)
      }
    }else if(!oldTown(x0+2,z0+2)&&!(lawn&&!field&&index.places.some(p=>p.bare?p.bare(x0+2,z0+2):(p.at[0]-x0)**2+(p.at[1]-z0)**2<(p.radius+6)**2))){
      const drives=[]
      for(let a=(i>>6)-1;a<=(i>>6)+1;a++)for(let b=(j>>6)-1;b<=(j>>6)+1;b++)
        for(const l of index.closedIn(a,b)){
          const [x,z]=l.a,[X,Z]=l.b,r=l.w*.5+.5
          if(Math.min(x,X)>x0+4+r||Math.min(z,Z)>z0+4+r||Math.max(x,X)<x0-r||Math.max(z,Z)<z0-r)continue
          const dx=X-x,dz=Z-z
          drives.push({x,z,r,dx,dz,d:dx*dx+dz*dz||1})
        }
      for(let n=0;n<49;n++){
        const x=x0+(n%7+rand())*4/7,z=z0+((n/7|0)+rand())*4/7
        const l=index.nearest(x,z)
        if(!l&&!field||field&&!turf(x,z))continue
        const edge=field?9:l.d-l.lane.w*.5-(l.lane.k>=2?2.04:0)
        const yard=inYard(x,z)
        if(edge<(l?.lane.k>=2?.07:-.08)||(!lawn&&!yard&&edge>5.4&&(walls||rand()>.17))||index.onRoad(x,z,2.09)||index.inside(x,z,.18)||index.wet(x,z)||index.raised(x,z)!=null)continue
        if(drives.some(d=>{
          const u=x-d.x,v=z-d.z,t=Math.min(1,Math.max(0,(u*d.dx+v*d.dz)/d.d))
          return (u-t*d.dx)**2+(v-t*d.dz)**2<d.r*d.r
        }))continue
        const lush=.46+.19*Math.sin(1.54*x+.53*z)+.2*Math.sin(z*2.32-x*.9)+.16*Math.sin(.16*x-.093*z)
        // Out in the open, only what the hoe has missed.
        const vigour=Math.min(1,.18+edge*1.2,lawn?1:yard?.8:Math.max(.34,(5.4-edge)*.67))*lush
        if(yard&&rand()>.16)continue
        if(trodden&&rand()<trodden)continue
        if(rand()<.44&&edge>.15){
          const k=rand()<.035?7:rand()<.53?6:5
          const colour=k===5?[.45,.22,.055]:k===6?[.26,.22,.18]:rand()<.5?[.72,.68,.61]:[.06,.22,.35]
          put(x,z,.05+rand()*.13,k===6?.045:.012,k,...colour,.009)
        }
        if(rand()>.32+vigour*1.75)continue
        const dry=Math.min(1,Math.max(0,.99-.85*lush+rand()*.29))
        for(let m=0;m<5+vigour*6;m++){
          const weed=!lawn&&rand()<.047
          const size=(.67+rand()*.77)*(.57+vigour*.82)*(lawn?1.18:1)
          const c=dry+rand()*.18
          put(x+rand()*.53-.265,z+rand()*.53-.265,.32*size*(weed?.6:1),(weed?.13:.112)*size,weed?4:rand()*4|0,
            .093+.27*c,.157+.135*c,.059+.09*c,lawn||yard?.014:edge<.17?.012:-.006)
        }
      }
    }
    // The tree generator can push its final row into an adjacent tile.
    // Assign each trunk to exactly one square by its actual coordinates.
    for(let a=(i>>4)-1;a<=i>>4;a++)for(let b=(j>>4)-1;b<=j>>4;b++)
      for(const [x,z,kind,scale,angle,y] of green.source(a,b)){
        if(x<x0||x>=x0+4||z<z0||z>=z0+4||y>.02)continue
        const r=({pipal:.61,jacaranda:.28,bottlebrush:.127,silkoak:.235,pine:.31,ashoka:.125,camphor:.34,palm:.163,eucalyptus:.27,/*city*/willow:.185,/*end*/bare:.27})[kind]*scale
        if(!r)continue
        const l=index.nearest(x,z)
        const room=l?l.d-l.lane.w*.5-(l.lane.k>=2?2.04:0):3
        if(room<r*1.55)continue
        for(let m=0;m<7;m++){
          const t=angle+m*.898+rand()*.21,c=Math.cos(t),s=Math.sin(t)
          const len=Math.min(room-r*.72,r*(1.45+rand()*1.2)),h=r*(.76+.39*rand())
          for(const side of [-1,1]){
            sites.push(x+c*r*.66,z+s*r*.66,-.035,side*.43*r/len)
            shapes.push(c*len,s*len,h,8)
            colours.push(.106,.059,.033)
          }
        }
        for(let m=0;m<53;m++){
          const t=rand()*6.283,d=r*(1.33+rand()*3.9)
          if(d>room-.13)continue
          put(x+Math.sin(t)*d,z+Math.cos(t)*d,.072+rand()*.14,.016,5,.19+.24*rand(),.105+.071*rand(),.025,.016)
        }
      }
    return [new Float32Array(sites),new Float32Array(shapes),new Float32Array(colours)]
  }
  return ({x,z},altitude)=>{
    if(!Q.shader||altitude>21){if(mesh)mesh.visible=false;return}
    if(!mesh)make()
    const u=Math.floor(x/4),v=Math.floor(z/4),r=small||Q.shader===1?2:3,key=u+','+v+','+r
    mesh.visible=true
    if(key===last)return
    last=key
    const next=new Map()
    let n=0
    for(let i=u-r;i<=u+r;i++)for(let j=v-r;j<=v+r;j++){
      const id=i*8192+j,chunk=cache.get(id)??patch(i,j)
      next.set(id,chunk)
      if(n+chunk[0].length/4>site.count)continue
      site.array.set(chunk[0],n*4);shape.array.set(chunk[1],n*4);dye.array.set(chunk[2],n*3)
      n+=chunk[0].length/4
    }
    cache=next
    for(const a of [site,shape,dye]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,n*a.itemSize)
      a.needsUpdate=true
    }
    mesh.geometry.instanceCount=n
    mesh.material.uniforms.reach.value=r*4-.4
  }
}
