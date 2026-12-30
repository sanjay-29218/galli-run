import {terrainVertex,terrainUniforms} from './terrain.js'
import * as T from 'three'

// A wrapping world-space volume. Each line integrates a short part of a
// drop's trajectory. The same velocity is used as it enters the next cell.
export function rainSystem(scene,u,small){
  const geo=new T.BufferGeometry(),count=small?3200:8300
  const points=new Float32Array(count*6)
  for(let i=0;i<count;i++){
    const x=Math.random()*29,y=Math.random()*18,z=Math.random()*29
    points.set([x,y,z,x,y,z],i*6)
  }
  geo.setAttribute('position',new T.BufferAttribute(points,3))
  const rain=new T.LineSegments(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...terrainUniforms,time:u.time,wet:u.wet,fogColor:u.fogColor,
      evening:u.evening,beamCount:u.beamCount,beamPos:u.beamPos,beamAxis:u.beamAxis,lightField:u.lightField,fieldAt:u.fieldAt},
    vertexShader:`
      ${terrainVertex}
      uniform float time,wet;
      uniform vec4 evening,beamPos[6],beamAxis[6];
      uniform int beamCount;
      uniform sampler2D lightField;
      uniform vec2 fieldAt;
      uniform vec3 fogColor;
      varying vec4 streak;
      void main(){
        float tail=float(gl_VertexID%2);
        float size=fract(position.y*.618+position.z*2.71);
        vec3 velocity=vec3(1.13,-7.5-5.5*size,.67);
        vec3 span=vec3(29.,18.,29.);
        vec3 p=mod(position+velocity*time-cameraPosition+span*.5,span)-span*.5;
        float r=length(p);
        vec3 origin=p+cameraPosition;
        vec3 c=fogColor*1.46+.044;
        float night=evening.x;
        if(night>.001){
          for(int i=0;i<beamCount;i++){
            // Drops flash white as they cross a headlight.
            vec3 d=origin-beamPos[i].xyz;d.y-=elevation(origin.xz);
            float z=length(d);
            c+=vec3(1.,.93,.8)*beamPos[i].w*smoothstep(beamAxis[i].w-.05,1.,dot(d/z,beamAxis[i].xyz))*9./(5.+z*z*.35);
          }
          vec2 light=textureLod(lightField,(origin.xz-fieldAt)/384.+.5,0.).rg;
          c+=night*1.5*(light.x*vec3(1.5,.79,.3)+light.y*vec3(.95,1.15,1.3))*(1.-smoothstep(5.,11.,origin.y-elevation(origin.xz)));
        }
        // Subpixel coverage and a fading shutter trail instead of solid white lines.
        float coverage=smoothstep(1.1,2.7,r)*(1.-smoothstep(5.,14.,r));
        streak=vec4(c,coverage*(.055+.15*size)*(.54+.46*wet)*(1.-.93*tail));
        gl_Position=projectionMatrix*viewMatrix*vec4(origin-velocity*tail*(.012+.014*wet),1.);
      }`,
    fragmentShader:`
      varying vec4 streak;
      void main(){gl_FragColor=streak;}`
  }))
  rain.frustumCulled=false;rain.matrixAutoUpdate=false;scene.add(rain)
  return (/*city*/dry/*end*/)=>{rain.visible=/*city*/!dry&&/*end*/u.wet.value>.01;geo.setDrawRange(0,Math.round(count*u.wet.value)*2)}
}
