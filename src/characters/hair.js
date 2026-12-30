// A card holds a bundle of fibres. Their density, colour, direction and length
// vary across the lock. Draw the underlying scalp first, then the locks, then flyaways.
import * as T from 'three'
import {receiveCityShadows} from '../sunlight.js'
import {characterLight, finish} from '../skin.js'
import {tailorHair} from './cuts.js'
const {sin} = Math, mix = T.MathUtils.lerp
let fibres,geometry
function brush(random) {
  const w = 512,
    h = 512,
    pixels = new Uint8Array(w * h * 4)
  const band = Array.from({length: w}, () => random())
  function sample(x) {
    const i = Math.floor(x)
    return mix(band[i & 511], band[(i + 1) & 511], x - i)
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const t = j / h,
        k = (j * w + i) * 4
      const x = i + sin(t * 8 + i * 0.055) * 1.35 + sin(t * 16 + i * 0.19) * 0.47
      const fine = sample(x * 0.5),
        group = sample(x * 0.085 + 133),
        m = sample(x * 0.2 + 182)
      pixels[k] = 255 * (fine * 0.46 + m * 0.28 + group * 0.26)
      pixels[k + 1] = 255 * sample(x * 0.5 + 208)
      pixels[k + 2] = 255 * (0.7 * sample(x * 0.18 + 45) + 0.3 * group)
      pixels[k + 3] = 255 * (0.7 * fine + 0.3 * m)
    }
  const t = new T.DataTexture(pixels, w, h)
  t.wrapS = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}

export function scalp(s, look) {
  s.uniforms.origin = {value: new T.Vector3(0,1.612077,.033371)}
  s.uniforms.ink = look.u.hairInk
  s.uniforms.cut = look.u.cut
  s.vertexShader =
    'varying vec3 skull;uniform vec3 origin;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nskull=1000.*(position-origin);')
  s.fragmentShader =
    'varying vec3 skull;uniform vec3 ink;uniform vec4 cut;\n' +
    s.fragmentShader.replace(
      'vec2 grain=',
      `
    vec3 p=skull;
    float side=abs(p.x);
    float angle=abs(atan(p.x,p.z+71.));
    float edge=63.-14.*smoothstep(.1,.62,angle)-33.*smoothstep(.5,1.05,angle)
      -26.*smoothstep(.95,1.35,angle)+27.*smoothstep(1.36,1.55,angle)-58.*smoothstep(1.63,2.44,angle);
    edge+=.94*sin(angle*21.+p.x*.14)+.63*sin(p.x*1.21)+1.3*sin(p.x*.23);
    float small=fract(52.982*fract(dot(floor(vMapUv*6144.),vec2(.06711,.005837))));
    float softness=6.5;
    edge+=1.8+3.*sin(.088*p.x+.58)-2.3*cos(p.x*.044)-3.*smoothstep(.67,.88,angle);
    float root=smoothstep(-softness,softness+5.,p.y-edge+6.*small)*smoothstep(-78.,-50.,p.y);
    root*=1.-smoothstep(75.,81.,side)*(1.-smoothstep(5.,22.,p.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,ink*(.56+small*.56),root);
    float fwd=smoothstep(-52.,-16.,p.z);
    float flush=exp(-pow(abs(side-42.)/23.,2.)-pow(abs(p.y+23.)/13.,2.))*fwd;
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.055,.885,.875),flush);
    float orbit=exp(-pow(abs(side-31.)/15.,2.)-pow(abs(p.y-4.)/9.,2.))*fwd;
    diffuseColor.rgb*=1.-.17*orbit;
    // Recesses of the nose, lower lid and brow. Keep the crease more
    // pronounced at the outer eye and soften it toward the nose.
    float lower=abs(p.y+6.9-.014*(side-29.)*(side-29.));
    float lidFold=exp(-.49*lower*lower)*smoothstep(19.,31.,side)*(1.-smoothstep(36.,46.,side));
    float browFall=exp(-pow(abs(p.y-12.)/4.6,2.)-pow(abs(side-28.)/19.,2.));
    float nostril=exp(-pow(abs(side-10.)/4.7,2.)-pow(abs(p.y+42.)/4.2,2.));
    diffuseColor.rgb*=1.-fwd*(.13*lidFold+.11*browFall+.34*nostril);
    // The diffuse map covers both sides of each lip. The return into the
    // mouth receives no sun or rim light, even at grazing angles.
    float lipArea=smoothstep(9.,21.,p.z)*(1.-smoothstep(21.,29.,side))*
      (1.-smoothstep(8.,15.,abs(p.y+62.)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.96,.85,.87),lipArea);
    float tika=length((p.xy-vec2(0.,23.))/vec2(3.8,5.1));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.013,.006),features.z*(1.-smoothstep(.68,1.,tika))*fwd);
    if(cut.x<.5||cut.x>2.5){
      // Bare skin shows along a loose cut's parting.
      float part=(cut.x<.5?-11.:24.)*(1.-.8*smoothstep(20.,130.,-p.z));
      root*=1.-.62*(1.-smoothstep(.7,2.1,abs(p.x-part-.5*sin(p.z*.31))))*smoothstep(40.,60.,p.y);
    }
    skin=1.-root;oil*=skin;
    vec2 grain=`
    )
  s.fragmentShader = s.fragmentShader.replace(
    'outgoingLight=aerial(',
    `
    float seam=max(1.-smoothstep(.21,.71,cavity),smoothstep(.15,.71,fres));
    outgoingLight=mix(outgoingLight,vec3(.045,.009,.008),lipArea*seam);
    if(vMapUv.y<.2&&p.y< -42.&&p.y> -86.&&side<30.&&p.z>0.)outgoingLight=vec3(.04,.007,.006);
    float wetLip=1.-smoothstep(.8,6.,abs(vMapUv.x*2048.-1861.));
    outgoingLight=mix(outgoingLight,vec3(.048,.008,.007),wetLip*lipArea);
    outgoingLight=aerial(`
  )
}

function cards(lit, texture) {
  const mat = receiveCityShadows(
    new T.MeshStandardMaterial({

      map: texture,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      roughness: 0.92,
      name: 'opacity'
    }),
    lit
  )
  mat.forceSinglePass = true
  const patch = mat.onBeforeCompile
  mat.onBeforeCompile = (s) => {
    patch(s)
    s.vertexShader =
      'attribute vec3 bundle,flow;varying vec3 lock,strand;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlock=bundle;strand=mat3(modelViewMatrix)*mat3(skinMatrix)*flow;'
      )
    s.fragmentShader =
      '#define CARDS\nvarying vec3 lock,strand;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        float t=vMapUv.y;
        float u=vMapUv.x+.028*sin(t*8.+lock.x*18.)+.009*sin(t*15.+vMapUv.x*5.);
        float turns=lock.x+u*.285;
        vec4 fibre=texture2D(map,vec2(turns,t));
        float alpha=smoothstep(0.,.26,u)*smoothstep(0.,.26,1.-u);
        alpha*=smoothstep(0.,.124,t+.078*(fibre.g-.55));
        alpha*=1.-smoothstep(.69+.22*fibre.a,.91+.09*fibre.a,t);
        diffuseColor.a=clamp(alpha*lock.z*(.08+1.39*fibre.a),0.,1.);
        if(diffuseColor.a<.036)discard;
        diffuseColor.a=min(1.,diffuseColor.a*1.19);
        float sheenMask=.49+1.01*fibre.r;
        diffuseColor.rgb*=lock.y*sheenMask*sheenMask*(.49+.51*smoothstep(.0,.33,t));
        float skin=0.,eye=0.,hair=1.,groom=.68;
        `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        vec3 tangentHair=normalize(strand);
        normal=normalize(normal+cross(normal,tangentHair)*(fibre.g-.5)*.41);
      `
        )
        .replace('outgoingLight=aerial(', finish + '\noutgoingLight=aerial(')
    characterLight(s)
  }
  mat.customProgramCacheKey = () => 'guide-cards'
  return mat
}

export function groom(model,lit,female,look){
  geometry??=tailorHair({Vector3:T.Vector3,CatmullRomCurve3:T.CatmullRomCurve3,BufferGeometry:T.BufferGeometry,
    Float32BufferAttribute:T.Float32BufferAttribute,Uint16BufferAttribute:T.Uint16BufferAttribute,MathUtils:T.MathUtils})
  let seed=143
  fibres??=brush(()=> (seed=seed*16807%2147483647)/2147483647)
  const mat=cards(lit,fibres)
  mat.color=look.u.hairInk.value
  const mesh=new T.SkinnedMesh(geometry(female,0,2),mat)
  mesh.frustumCulled=false
  mesh.bind(new T.Skeleton(['Head','Spine2'].map(n=>model.getObjectByName('Bip01_'+n))))
  model.add(mesh)
  let last=-1
  return (style,level,swimming,covered)=>{
    mesh.visible=!covered
    if(covered)return
    // Tie long hair above the nape during a crawl. Nothing below the
    // shoulders has to pass through the shirt as the head turns to breathe.
    if(swimming&&female)style=4
    if(last===style+5*level)return
    mesh.geometry=geometry(female,style,level)
    last=style+5*level
  }
}
