import * as T from 'three'
import {finish, characterLight, clothLight} from '../skin.js'
import {receiveCityShadows} from '../sunlight.js'
import {scalp} from './hair.js'

function material(part,map,lit,female,look,dye) {
  const soft = part === 'cornea' || part === 'brow' || part === 'lash',
    face = part === 'skin' || part === 'eye'
  const mat = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    roughness: 0.76,
    name: face ? 'head' : part,
    transparent: soft,
    depthWrite: !soft
  })
  if (soft) {
    mat.forceSinglePass = true
    mat.opacity = part === 'lash' ? (female ? 0.46 : 0.26) : 1
  }
  if(part==='skin')mat.color.setHex(female?0xe5d8cc:0xae9079)
  if (part === 'eye') mat.color.setHex(0xe0dcd4)
  receiveCityShadows(mat, lit)
  const patch = mat.onBeforeCompile
  mat.onBeforeCompile = (s) => {
    patch(s)
    Object.assign(s.uniforms,look.u,{clothDye:{value:dye}})
    s.fragmentShader='uniform vec4 features;uniform vec3 pigment,irisInk,denimInk,shoeInk,jacketInk,clothDye;\n'+s.fragmentShader
    if(part==='coat'){
      s.vertexShader='attribute float _leg; varying float leg; varying vec3 rest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nleg=_leg;rest=position;')
      s.fragmentShader='varying float leg; varying vec3 rest;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        // Red and blue carry the folds, green the light. Dyes are separate.
        vec3 woven=pow(diffuseColor.rgb,vec3(1./2.2));
        float light=diffuseColor.g*2.78;
        vec3 cloth=jacketInk*1.2;
        if(features.w>.5){
          float stripe=smoothstep(.45,.53,fract(rest.y*18.));
          cloth*=mix(.63,1.25,stripe);
        }
        if(clothDye.r<0.)cloth=-.8*clothDye;
        else if(clothDye.g>2.)cloth=clothDye.g>2.65?vec3(.67,.31,.03):vec3(.018,.23,.21);
        cloth=mix(cloth,vec3(.55,.52,.46),1.-smoothstep(.2,.3,abs(leg-.5)));
        diffuseColor.rgb=light*mix(cloth,denimInk*${female?'1.2':'.95'},step(.75,leg));
      `)
    }
    if(part==='coat')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {
          // Folds from the packed texture, in the frame of its own seams.
          vec2 bend=(woven.rb-.502)*2.2;
          vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
          vec2 tx=dFdx(vMapUv),ty=dFdy(vMapUv);
          vec3 a=cross(py,normal),b=cross(normal,px);
          vec3 T=a*tx.x+b*ty.x,B=a*tx.y+b*ty.y;
          float size=max(dot(T,T),dot(B,B));
          if(size>0.)normal=normalize(normal+(T*bend.x+B*bend.y)*inversesqrt(size));
        }
      `)
    if(part==='shoes')s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=shoeInk*1.27;')
    if(female&&face){
      s.vertexShader='uniform vec4 features;\n'+s.vertexShader.replace('#include <skinning_vertex>',`
        float jaw=smoothstep(1.465,1.515,position.y)*(1.-smoothstep(1.545,1.612,position.y));
        transformed.x*=1.+jaw*features.x*.09;
        #include <skinning_vertex>`)
    }
    s.vertexShader =
      'attribute float _shade;varying float cavity;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncavity=_shade;')
    s.fragmentShader =
      'varying float cavity;\n' +
      s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=cavity;')
    if (part === 'cornea') {
      s.fragmentShader = s.fragmentShader.replace(
        'outgoingLight=aerial(',
        `
        vec3 V=normalize(vViewPosition);
        vec3 k=normalize(V+mat3(viewMatrix)*sunDir);
        float glint=pow(saturate(dot(normal,k)),630.);
        float wet=pow(saturate(dot(normal,normalize(V+vec3(-.38,.34,.9)))),130.);
        vec2 c=vMapUv-vec2(.936,.069);
        float light=1.-smoothstep(.0012,.0032,length(c-vec2(-.008,.006)));
        diffuseColor.a=.01+.77*glint+.085*wet+.79*light;
        outgoingLight=vec3(.8,.88,1.)*(.45+.9*glint+.54*light);
        outgoingLight=aerial(`
      )
    } else if (face) {
      s.fragmentShader =
        '#define FACE\n' +
        s.fragmentShader
          .replace(
            '#include <map_fragment>',
            `#include <map_fragment>
        float eye=${part === 'eye' ? '1.' : '0.'},skin=1.-eye,oil=skin*.64,hair=0.,mouth=0.,groom=0.;
        vec3 tangentHair=vec3(0.,1.,0.),albedo=diffuseColor.rgb;
        vec4 fibre=vec4(0.);
        vec2 grain=fract(52.982*fract(vec2(dot(floor(vMapUv*6400.),vec2(.06711,.005837)),dot(floor(vMapUv*6400.),vec2(.043,.019)))))-.5;
        diffuseColor.rgb*=mix(vec3(1.),pigment,skin)*(1.+skin*.18*grain.x);
        vec2 iris=vMapUv-(vMapUv.y>.5?vec2(.706,.704):vec2(.289,.292));
        float lid=smoothstep(-.034,.088,iris.y);
        float pupil=1.-smoothstep(.092,.119,length(iris));
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.43,1.18,1.25),eye*pupil);
        diffuseColor.rgb*=mix(vec3(1.),irisInk/vec3(.054,.021,.009),eye*pupil*.57);
        diffuseColor.rgb*=1.-eye*(.51*lid+.34*smoothstep(.11,.21,abs(iris.x)));
        `
          )
          .replace(
            '#include <normal_fragment_maps>',
            '#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(grain,0.)*.083*skin);'
          )
          .replace('outgoingLight=aerial(', finish + '\noutgoingLight=aerial(')
    } else if (!soft) {
      s.fragmentShader = s.fragmentShader.replace(
        'outgoingLight=aerial(',
        `
        float clothMask=1.,fabricRough=.83;
        vec2 fabricUV=vMapUv*831.;
        ${clothLight}
        outgoingLight=aerial(`
      )
    }
    if(female&&part==='skin')scalp(s,look)
    characterLight(s, face ? '1.' : '0.')
  }
  mat.customProgramCacheKey = () => 'hero-' + part + female
  return mat
}


export function surfaces(model,lit,female,look,dye,live){
  const meshes=[],pieces=[]
  let portrait
  model.traverse(o=>{
    if(!o.isSkinnedMesh)return
    const {geometry,material:m}=o,part=m.name
    if(part==='m024_head'){
      o.material=live(m,lit,true,dye)
      portrait=o.material.userData.portrait
    }else{
      if(m.map)m.map.anisotropy=8
      o.material=material(part,m.map,lit,female,look,dye)
      pieces.push({o,part,map:m.map,geometry})
    }
    o.frustumCulled=false
    meshes.push(o)
  })
  let shown,wear
  function update(detail,dressed){
    if(shown===detail&&wear===dressed.now)return
    shown=detail;wear=dressed.now
    if(portrait){
      if(detail)portrait.map.value=detail.skin.material.emissiveMap
      portrait.mix.value=detail?1:0
    }
    const formal=(wear&7)===1||(wear&7)===2
    for(const {o,part,map,geometry} of pieces){
      const high=detail?.[part],g=high?.geometry??geometry
      o.geometry=part==='coat'?dressed.trim(g):g
      if(part==='shoes')o.visible=!formal&&!(wear>>7)
      o.material.map=high?.material.map??map
    }
  }
  return {meshes,update}
}
