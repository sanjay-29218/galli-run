import * as T from 'three'
import {farLand,valleyGrid} from './far-land.js'
import {horizon} from './sunlight.js'

// Tileable density field shared by two cloud decks. Bake the octaves once,
// so moving the cloud layers only costs filtered lookups on a phone.
function cloudField(){
  const size=256,field=new Float32Array(size*size)
  let seed=958
  for(let n=4,weight=.42;n<=128;n*=2,weight*=.65){
    const a=Float32Array.from({length:n*n},()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      return seed/4294967296-.5
    })
    for(let y=0,i=0;y<size;y++){
      const v=y*n/size,j=v|0,r=v-j,t=r*r*(3-2*r),row=j*n,next=(j+1)%n*n
      for(let x=0;x<size;x++,i++){
        const u=x*n/size,k=u|0,f=u-k,s=f*f*(3-2*f),l=(k+1)%n
        field[i]+=weight*((1-t)*(a[row+k]*(1-s)+a[row+l]*s)+t*(a[next+k]*(1-s)+a[next+l]*s))
      }
    }
  }
  return valleyGrid(field)
}
export const cloudDeck=`
uniform float cloud;
vec2 cloudUV(vec3 d,float h,float t){
  return d.xz*(.115/sqrt(h*h+.008))+vec2(.0016,.00041)*t;
}`
const skyFragment=`
${horizon}
${cloudDeck}
uniform sampler2D vapour;
varying vec3 vDir;
uniform float time,night,wet,mist,flash;
uniform vec3 skyTop,fogColor;
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec3 d=normalize(vDir);

  float h=max(0.,d.y);
  // Project onto horizontal sheets. Curvature limits the footprint at the
  // horizon, where distant clouds flatten, overlap and disappear into haze.
  vec2 uv=cloudUV(d,h,time);
  vec2 high=d.xz*vec2(.17,.28)/sqrt(h*h+.018)-vec2(.00044,.00027)*time;
  float deck=texture(vapour,uv).r;
  float highVeil=texture(vapour,high+.4).r;
  float fringe=texture(vapour,uv*6.3+vec2(.19,.81)).r-.5;
  float mass=deck+.19*(highVeil-.5)+cloud*.34+.15*fringe;
  float density=smoothstep(.571,.666,mass)*smoothstep(.04,.245,h);
  float sun=max(0.,dot(d,solarDir)),moon=max(0.,-dot(d,solarDir));
  float clear=(1.-.94*mist)*(1.-.92*wet)*(1.-cloud*.76);
  float noon=smoothstep(.035,.56,solarDir.y);
  vec3 beam=mix(vec3(1.,.34,.096),vec3(1.,.88,.70),noon);
  vec3 haze=horizonTint(fogColor,d);
  vec3 sky=mix(haze,skyTop,1.-exp(-h*4.75));
  sky+=beam*clear*dusk*pow(sun,5.)*1.15;
  sky=mix(sky,haze*1.25,.29*smoothstep(.51,.81,highVeil)*smoothstep(.07,.36,h));
  float rim=deck-texture(vapour,uv+.024*solarDir.xz).r;
  float lit=clamp(.66+rim*3.3-.85*(mass-.52)-cloud*.19+.24*fringe,0.,1.);
  vec3 clouds=haze*mix(.44,1.86,lit);
  clouds+=vec3(1.,.43,.155)*dusk*(.08+.92*sun)*lit*clear;
  clouds+=flash*vec3(.56,.73,1.)*pow(max(d.z*.5+.5,0.),3.);
  sky=mix(sky,clouds,density*.93);
  float transmittance=clear*(1.-density*.83);
  float up=smoothstep(-.045,.03,solarDir.y);
  sky+=beam*up*transmittance*(.37*pow(sun,18.)+1.35*pow(sun,490.)+15.*smoothstep(.99990,.999966,sun));
  if(night>.01&&h>.0){
    vec2 st=d.xz/(h+1.)*360.;
    vec2 id=floor(st),pt=fract(st)-.5;
    float size=hash(id);
    float star=smoothstep(.985,1.,size)*(1.-smoothstep(.015,.28,length(pt)));
    sky+=night*transmittance*(vec3(.69,.82,1.)*(star*smoothstep(.05,.4,h)+.076*pow(moon,81.))
      +vec3(2.1,2.5,3.)*smoothstep(.99984,.99992,moon));
  }
  gl_FragColor=vec4(mix(sky,fogColor,mist*(1.-smoothstep(.01,.48,h))),1.);
}`

// The measured valley profiles are in front of this relief. Outline in
// degrees east of north and rise/run, from Ganesh Himal through Langtang,
// Dorje Lakpa and Gaurishankar. Each shoulder joins a much wider foothill.
function mountains(){
  const vertices=[],shade=[],r=520
  const profile=[[-40,.04],[-32,.071],[-27,.104],[-24,.11],[-22,.138],
    [-20,.132],[-18,.164],[-15,.14],[-13,.146],[-12,.129],[-10,.113],
    [-7,.119],[-3,.093],[1,.113],[3,.121],[5,.146],[7,.138],[11,.178],
    [12,.157],[15,.147],[16,.151],[19,.119],[23,.154],[25,.141],[26,.143],[30,.111],
    [35,.092],[39,.115],[45,.081],[53,.112],[58,.151],[61,.133],[65,.105],[80,.03]]
  function point(x,y,t){
    const a=(x+(Math.sin(x*.23)*3.25+Math.sin(x*.71)*1.3)*t)*Math.PI/180
    const q=x+t*1.6
    const ridge=.0025*Math.sin(q*2.7)+.0013*Math.sin(q*6.8)+.0006*Math.sin(q*16)
    const hill=y*(1-t)+ridge+.006*t*Math.sin(.51*x+t*4)
    return [r*Math.sin(a),hill*r,-r*Math.cos(a)]
  }
  for(let i=1;i<profile.length;i++){
    const [x,y]=profile[i-1],[end,height]=profile[i]
    const width=end-x,n=Math.ceil(width*4),slope=(height-y)/(width*Math.PI/180)
    const before=profile[i-2],after=profile[i+1]
    const left=before?(y-before[1])/((x-before[0])*Math.PI/180):slope
    const right=after?(after[1]-height)/((after[0]-end)*Math.PI/180):slope
    const at=(k,j)=>point(x+width*k/n,y+(height-y)*k/n,j/6)
    for(let k=0;k<n;k++)for(let j=0;j<6;j++){
      const a=at(k,j),b=at(k+1,j),c=at(k,j+1),d=at(k+1,j+1)
      for(const p of [a,b,c,b,d,c]){
        const fraction=(k+(p===b||p===d?1:0))/n
        const u=x+fraction*width+j*.45
        const face=slope+.5*(left-slope)*Math.max(0,1-fraction*width*1.7)
          +.5*(right-slope)*Math.max(0,1-(1-fraction)*width*1.7)
        vertices.push(...p)
        // Unwarped longitude and distance below the crest let snow follow
        // the folds of this particular shoulder all the way to the valley.
        shade.push(face+.21*Math.sin(u*2.1)+.14*Math.cos(u*4.51),
          p[1]/r+.007*Math.cos(u*1.34)+.004*Math.sin(u*4.5),
          x+fraction*width,(j+(p===c||p===d?1:0))/6)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('snow',new T.Float32BufferAttribute(shade,4))
  return g
}

export function skyline(scene,profiles,_photo,u){
  const group=new T.Group()
  const {geometry,tex}=cloudField()
  u.vapour={value:tex};u.afterDark=u.night;u.rainfall=u.wet
  farLand(scene,geometry,u,horizon)
  function layer(geometry,order,fragmentShader,extra={}){
    const material=new T.ShaderMaterial({
      side:order===-6?T.BackSide:T.DoubleSide,depthWrite:false,
      uniforms:{...u,...extra},
      vertexShader:`varying vec3 vDir;
        ${order===-5?'attribute vec4 snow;varying vec4 frost;':''}
        void main(){
          vDir=position;
          ${order===-5?'frost=snow;':''}
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position.z=gl_Position.w;
        }`,fragmentShader})
    const mesh=new T.Mesh(geometry,material)
    // After opaque surfaces, before transparencies. Only uncovered pixels
    // need to run the cloud and scattering shader.
    mesh.renderOrder=100+order;mesh.frustumCulled=false;group.add(mesh)
  }
  layer(new T.SphereGeometry(600,48,24),-6,skyFragment)
  layer(mountains(),-5,`
    varying vec4 frost;varying vec3 vDir;
    ${horizon}
    uniform vec3 fogColor,bounce,direct;
    uniform sampler2D vapour;
    uniform float mist,cloud,night;
    void main(){
      vec2 uv=vec2(atan(vDir.x,-vDir.z),vDir.y/520.);
      uv.x+=uv.y*.47*sin(uv.x*13.);
      float gully=texture(vapour,uv*vec2(7.,4.)).r-.5;
      float rock=texture(vapour,uv*vec2(16.,9.)).r-.5;
      float snow=smoothstep(.089,.134,frost.y-.014*abs(frost.x)+gully*.09+rock*.065);
      float sun=smoothstep(-.58,.61,.08-(frost.x+gully*1.9)*(solarDir.x+.31));
      // The high snowfields still catch the sun while the valley is in shade.
      vec3 alpine=direct+vec3(1.,.38,.17)*dusk*1.15;
      vec3 shadow=bounce*vec3(.47,.71,1.16);
      vec3 c=mix(shadow*.44,shadow+alpine*sun,snow)*(.9+.55*rock);
      float h=vDir.y/520.;
      float low=(1.-smoothstep(.29,.42,solarDir.y))*smoothstep(-.15,-.055,solarDir.y);
      if(low>0.){
        // The east and west faces exchange roles at sunset. Long incisions
        // cut through the snow along the fall line, with shorter cross spurs.
        vec2 flank=vec2(frost.z+frost.w*frost.x*2.8+.36*rock,frost.w);
        float spur=texture(vapour,flank*vec2(.15,.49)).r-.5;
        float crack=texture(vapour,flank*vec2(.51,2.4)).r-.5;
        float stria=texture(vapour,vec2(frost.z-frost.w*3.4,2.9*frost.w)).r-.5;
        float slope=frost.x+2.8*spur+1.18*crack+.63*stria;
        float lightSide=smoothstep(-.08,.20,-solarDir.x*slope);
        float ledge=.54*spur+.55*crack+.29*rock+.52*stria-.16*abs(slope);
        float ice=smoothstep(-.209,-.124,ledge+(h-.14)*3.-.25*frost.w);
        // The valley shadow rises up the shoulders as the sun sets.
        float boundary=.13-.16*solarDir.y;
        float exposed=smoothstep(boundary-.018,boundary+.012,h+.018*rock);
        float sunlit=lightSide*exposed*smoothstep(-.087,-.014,solarDir.y);
        vec3 glow=mix(vec3(1.18,.22,.115),vec3(1.60,.88,.37),smoothstep(.006,.28,solarDir.y));
        vec3 cold=mix(vec3(.026,.046,.092),vec3(.112,.184,.312),ice);
        vec3 face=cold+glow*sunlit*mix(.14,.97,ice);
        face*=.87+.63*rock+.49*crack;
        c=mix(c,face,low*smoothstep(.065,.12,h));
      }
      float visibility=(1.-smoothstep(.1,.72,cloud+mist))*(1.-night*.85);
      // Folds below the snow line fall into cooler, darker foothills.
      vec3 haze=horizonTint(fogColor,normalize(vDir));
      vec3 foothill=haze*vec3(.41,.52,.69)*(.94+.25*gully+.08*sun);
      vec3 snowline=mix(foothill,c,.94*smoothstep(.045,.122,h));
      float shoulder=smoothstep(.023,.067,h);
      gl_FragColor=vec4(mix(haze,snowline,visibility*shoulder),1.);
    }`)
  // A single outer silhouette fills saddles beyond the elevation grid.
  // Its nearer two profiles are now part of the measured mesh.
  const profile=profiles[2],positions=[],r=449
  const point=i=>{
    const a=i/profile.length*2*Math.PI,elevation=profile[i%profile.length]*.0001
    return [r*Math.sin(a),r*(elevation*1.08-.003),-r*Math.cos(a)]
  }
  for(let i=0;i<profile.length;i++){
    const a=point(i),b=point(i+1),ab=[a[0],-76,a[2]],bb=[b[0],-76,b[2]]
    positions.push(...a,...b,...bb,...bb,...ab,...a)
  }
  const rim=new T.BufferGeometry()
  rim.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  layer(rim,-4,`
    ${horizon}
    varying vec3 vDir;
    uniform vec3 fogColor;uniform float mist,wet,night;
    void main(){
      vec3 haze=horizonTint(fogColor,normalize(vDir));
      vec3 ridge=haze*vec3(.45,.56,.69)*(1.-.7*night);
      gl_FragColor=vec4(mix(ridge,haze,max(mist,.54*wet)),1.);
    }`)
  scene.add(group)
  return {group}
}
