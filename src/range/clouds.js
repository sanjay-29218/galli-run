// Clouds that hang at the faces and drift, and the snow the wind tears off the summits: a few
// upright cards, soft all round, drawn after the solid land and before everything see-through.
import * as T from 'three'
import {depthOf} from './look.js'
import {air} from './air.js'

export function hangings({uniforms,horizon,clouds,peaks}){
  const cards=[...clouds.map(([x,y,z,size],i)=>[x,y,z,size,size*(.095+.03*Math.sin(i*2.4)),0,i]),
    ...peaks.map(([x,y,z],i)=>[x,y,z,3000,1100,1,i])]
  if(!cards.length)return null
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
  g.setAttribute('spot',new T.InstancedBufferAttribute(new Float32Array(cards.flatMap(c=>c.slice(0,3).concat(c[6]))),4))
  g.setAttribute('shape',new T.InstancedBufferAttribute(new Float32Array(cards.flatMap(c=>c.slice(3,6))),3))
  g.instanceCount=cards.length
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      ${depthOf}
      attribute vec4 spot;attribute vec3 shape;
      uniform float time,wind;
      varying vec3 site;varying vec2 q;varying float kind,seed;
      void main(){
        vec3 p=spot.xyz;kind=shape.z;seed=spot.w;q=position.xy;
        vec2 to=normalize(p.xz-cameraPosition.xz);
        vec3 side=vec3(-to.y,0.,to.x);
        if(kind<.5){
          // Drifts to and fro along its slope, a kilometre or so in some minutes.
          p+=side*shape.x*.16*sin(time*.004+seed*2.1);
          p.xz-=to*shape.x*.34;
          p+=side*position.x*shape.x*.5+vec3(0.,position.y*shape.y,0.);
        }else{
          // Westerlies: the plume streams away east of the crest.
          vec2 lee=vec2(.96,.28);
          float away=position.x*.5+.5;
          p+=vec3(lee.x,.04,lee.y)*(away*shape.x)+vec3(0.,(position.y*.5+.12)*shape.y,0.);
          p.xz-=to*420.;
        }
        site=p;
        vec2 d=p.xz-cameraPosition.xz;p.y-=dot(d,d)*6.82e-8;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_Position.z=gl_Position.w*rangeDepth(gl_Position.w);
      }`,
    fragmentShader:`
      ${horizon}
      uniform sampler2D vapour,shade;
      uniform vec4 shadeBox;
      uniform vec3 fogColor,direct,bounce,skyTop,peakSun,sunDir;
      uniform float time,cloud,mist,damp,rainfall,afterDark,wind;
      varying vec3 site;varying vec2 q;varying float kind,seed;
      ${air}
      void main(){
        float a,body;
        vec3 view=normalize(site-cameraPosition);
        if(kind<.5){
          vec2 uv=vec2(q.x*.17+seed*.37-time*.00035,q.y*.062+seed*.21);
          float big=texture(vapour,uv).r-.5,small=texture(vapour,uv*vec2(2.3,3.1)+vec2(time*.0006,seed)).r-.5,
            wisp=texture(vapour,uv*vec2(6.1,7.3)+vec2(-time*.0009,seed*.7)).r-.5;
          // A bank with a level foot, torn on top, thinning out to nothing at both ends.
          float wide=1.-q.x*q.x,top=-.05+1.9*big+1.1*small+.5*wisp;
          float form=smoothstep(-.95,-.25,q.y+.4*small)*(1.-smoothstep(top-.6,top+.45,q.y))*wide*wide;
          float some=.75+.5*sin(seed*1.7+time*.0021)+1.2*cloud;
          a=clamp(form*(some+2.4*big+2.3*small+1.8*wisp),0.,1.);a*=.60*a*(1.5-.5*a);
          body=clamp(.42+.45*q.y+1.3*small+1.1*wisp,0.,1.);
          a*=1.-smoothstep(.55,.9,cloud);
        }else{
          // At the edge of a card a sample can lie just outside it: pow() of less than 0 is no number.
          float x=clamp(q.x*.5+.5,0.,1.),rise=q.y*.5+.12-.10*x;
          float flow=texture(vapour,vec2(x*.10-time*.0021+seed*.3,rise*.10+seed*.17)).r-.5;
          float fine=texture(vapour,vec2(x*.34-time*.0062,rise*.42+seed*.4)).r-.5;
          float wide=.06+.42*x;
          float core=1.-smoothstep(0.,wide,abs(rise+.24*flow*x));
          a=core*core*smoothstep(0.,.03,x)*pow(1.-x,1.6)*clamp(.62+2.6*fine+1.5*flow,0.,1.)*.75*wind*(1.-smoothstep(.3,.7,cloud));
          body=.9;
        }
        if(a<.004)discard;
        vec3 sun=mix(direct,peakSun,smoothstep(900.,3600.,site.y));
        float lit=smoothstep(-200.,200.,site.y-texture(shade,(site.xz-shadeBox.xy)*shadeBox.zw).r);
        float through=pow(max(0.,dot(view,sunDir)),6.);
        vec3 c=bounce*vec3(.86,.96,1.08)*(.62+.35*body)+sun*lit*(.34+.42*body+.9*through*(1.-a));
        vec4 way=airBetween(site.y,length(site-cameraPosition),view,fogColor,.4);
        gl_FragColor=vec4(c*way.a+way.rgb,a);
      }`})
  const mesh=new T.Mesh(g,material)
  mesh.frustumCulled=false;mesh.renderOrder=-60;mesh.matrixAutoUpdate=false
  return mesh
}
