import {bikeFooting} from './vehicle-bounds.js'
import {Q,room} from './quality.js'
import {driverDoor} from './takeover-door.js'
import {fitStruts,settleWheels,settleVertex} from './struts.js'
import {footing} from './cars-pro.js'
import {coachFleet,loadBodies} from './big-pro.js'
import {together} from './bikes-pro.js'
import {scooterLoads} from './scooters-pro.js'
import {wearShader} from './damage/shader.js'
fleetView.loadBodies=loadBodies
// Bundled with the other post-Play vehicle code. Graphics classes come from the host.
export function fleetView(T,{terrainUniforms,terrainVertex,receiveCityShadows,LENS,clip,step,shape,CARS,paints}){
// One instanced draw per active kind and detail level. The front axle steers
// and both axles spin in the vertex shader, independent of the body pose.
function finishMaterial(lit,signs,sky,small,door){
  const mat=receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaToCoverage:true}),lit)
  const city=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'vehicle-finish-5-'+small
  mat.onBeforeCompile=shader=>{
    city(shader)
    shader.uniforms.livery={value:signs}
    shader.uniforms.panorama={value:sky??signs}
    shader.uniforms.doorBounds=door.bounds
    const vary='varying vec4 treatment; varying vec3 localSite; varying vec2 lettering;\n'
    shader.vertexShader=vary+`attribute vec4 _rig,controls,outfit,struts;
      vec3 cloth(float rgb){
        vec3 srgb=mod(floor(rgb/vec3(65536.,256.,1.)),256.)/255.;
        return srgb*srgb;
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      mat3 axle=mat3(1.);
      if(_rig.z>.001){
        float a=controls.x,b=_rig.w>0.?-controls.y*.49:0.;
        axle=mat3(cos(b),0.,-sin(b),0.,1.,0.,sin(b),0.,cos(b))*
             mat3(1.,0.,0.,0.,cos(a),sin(a),0.,-sin(a),cos(a));
        objectNormal=axle*objectNormal;
      }`).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed=axle*(position-_rig.yzw)+_rig.yzw;
      if(_rig.z>.001){ ${settleVertex} }
      // The bicycle advances 0.95 m per crank radian. Keep platform
      // pedals level as their pins orbit the bottom bracket.
      if(${!small}&&_rig.y>=2.){
        float phase=controls.x*(.35/.95),s=sin(phase),c=cos(phase);
        vec2 p=_rig.y==2.?position.yz-vec2(.28,0.):vec2(0.,-.17*sign(position.x));
        transformed.yz+=mat2(c,s,-s,c)*p-p;
      }
      float part=_rig.x;
      if(part>=11.){
        bool show=part<=12.?outfit.w==1.||outfit.w==2.:
          part==13.?outfit.w==1.:part==14.?outfit.w==2.:outfit.w==3.;
        transformed=show?(position-vec3(0.,.62,-.32))*8.:vec3(0.);
      }
      float seated=max(controls.w-1.,0.);
      bool figure=part<0.||(_rig.y==1.&&_rig.z==0.)||(part>=11.&&part<=14.);
      if(figure&&(seated>=1.||controls.w<=0.))transformed=vec3(0.);
      float blink=floor(mod(controls.z,8.)*.5)-1.;
      // Body local X points to the driver's left.
      bool amber=(part==2.&&color.r>.95&&color.g<.55&&color.g>.32&&color.b<.06)
        ||(part==0.&&distance(color,vec3(.85,.36,.02))<.015);
      if(amber&&position.x*blink<0.)part=10.;
      if(part==4.&&controls.z>=8.)part=17.;
      treatment=vec4(part==9.?2.:part,mod(controls.z,2.),max(0.,min(1.,controls.w)),controls.w<0.?-2.:(figure?seated:-seated));
      localSite=position;lettering=uv;`).replace('#include <color_vertex>',`
      vColor=vec4(color,1.);
      if(_rig.x==1.)vColor.xyz*=instanceColor;
      if(_rig.x==8.||_rig.x==-9.)vColor.xyz*=cloth(outfit.x);
      if(_rig.x==9.)vColor.xyz*=cloth(outfit.y);
      if(_rig.x==12.||_rig.x==16.)vColor.xyz*=cloth(outfit.z);
      if(_rig.x==14.&&color.g>.8)vColor.xyz*=cloth(outfit.x);
      if(_rig.x<0.&&controls.w<.5)vColor.xyz=vec3(.01);`)
    shader.fragmentShader=vary+'uniform vec3 doorBounds;uniform sampler2D livery,panorama;\n'+shader.fragmentShader.replace('#include <common>','#include <common>\n'+LENS).replace('#include <color_fragment>',`
      float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      if(seed<treatment.w||tooClose(actualWorld,seed))discard;
      if(treatment.w < -1.5){
        if(localSite.x < -doorBounds.x && abs(localSite.z-doorBounds.y+.51)<.51 && localSite.y>.26 && localSite.y<doorBounds.z)discard;

      }
      #include <color_fragment>
      float tag=floor(treatment.x+.5);
      if(tag<0.){
        if(treatment.z<.5)discard;
        tag=-tag-1.;
      }
      if(tag==5.)diffuseColor.rgb=pow(texture2D(livery,lettering).rgb,vec3(2.2));
      if(tag==6.){
        diffuseColor.a=.65+.29*max(-1.,treatment.w);
        ${small?'if(seed>diffuseColor.a)discard;':''}
      }
      if(tag<3.){
        vec3 grit=floor(localSite*vec3(79.,134.,79.));
        float grain=fract(sin(dot(grit,vec3(7.31,45.9,12.8)))*4375.4);
        float splash=${small?'0.':'fract(sin(dot(floor(localSite*vec3(19.,28.,19.)),vec3(7.7,19.2,8.5)))*153.8)'};
        float dust=1.-smoothstep(.12,.72,localSite.y+.14*grain-.18*splash);
        float scuff=step(.992,fract(sin(dot(floor(localSite*vec3(7.,320.,7.)),vec3(3.,27.,81.)))*571.4));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.213,.125),dust*(.04+.13*grain+.085*splash)+scuff*.16);
      }`).replace('#include <opaque_fragment>',`
      if(tag==1.||tag==2.||tag==6.){
        vec3 N=normalize(transformNormalByInverseViewMatrix(normal,viewMatrix));
        vec3 I=normalize(actualWorld-cameraPosition);
        vec3 ray=reflect(I,N);
        float fres=pow(max(0.,1.-abs(dot(N,I))),4.);
        vec2 uvSky=vec2(.5+atan(ray.z,ray.x)/6.283185,.5-asin(clamp(ray.y,-1.,1.))/3.14159);
        vec3 reflected=pow(texture2D(panorama,uvSky).rgb,vec3(2.2))*(1.-.91*night);
        // The dark reflected street below the skyline anchors the bright
        // clear-coat band as an observer walks past a curved panel.
        reflected*=.32+.68*smoothstep(-.18,.18,ray.y);
        outgoingLight=mix(outgoingLight,reflected,(tag==6.?.27:.089)+.44*fres);
        outgoingLight+=vec3(.62,.56,.46)*pow(max(0.,dot(ray,sunDir)),96.)*sunPower;
      }
      if(${!small}&&(tag==3.||tag==4.)){
        float flute=sin(680.*localSite.x+31.*localSite.y);
        outgoingLight*=.91+.09*flute;
      }
      if(tag==3.)outgoingLight+=treatment.z*night*vec3(2.,1.71,1.16);
      if(tag==17.&&fract(localSite.y*9.)<.35)outgoingLight=vec3(2.,1.93,1.8);
      if(tag==4.)outgoingLight+=treatment.z*(.54*night+1.3*treatment.y)*vec3(1.,.026,.009);
      if(tag==10.)outgoingLight+=vec3(3.5,1.16,.019);
      if(tag==7.)outgoingLight+=treatment.z*diffuseColor.rgb;
      #include <opaque_fragment>`)
    wearShader(shader) // dents and scratches, src/damage
  }
  return mat
}
function drawing(scene,assets,uniforms,small,index,riders){
  const models=assets.models??assets,textures=assets.textures??assets,limit=room(small?42:86,'traffic')
  const door=driverDoor(T,scene,uniforms,receiveCityShadows)
  const material=finishMaterial(uniforms,textures[small?'car-signs':'car-signs-hd'],textures.sky,small,door)
  const groups={},batches=[],byKind=new Map()
  // Detailed cars take over the bodies they know; everything else stays as it was.
  const coachwork=!small&&assets.pro?.length?coachFleet(T,{receiveCityShadows,LENS},scene,assets,uniforms,index,paints):null
  const pro=together(coachwork,assets.bikes?.fleet(scene,assets.fleet,material))
  const loads=!small&&(models.chari||models.maiti)?scooterLoads(T,scene,receiveCityShadows,uniforms):null
  const proBody=c=>pro?.body(c)
  for(const obj of assets.fleet){
    const mesh=new T.InstancedMesh(obj.geometry,material,limit)
    // The fleet shader needs USE_INSTANCING_COLOR even before the first car spawns.
    mesh.setColorAt(0,new T.Color())
    // vehicles.mjs emits the entire rider between the first shirt and
    // the loadout. Mark the untagged hands, trousers, etc. too. Only
    // wheels use the pivot field and their pivot height is nonzero.
    if(small&&riders&&/^(moto|scooter)_/.test(obj.name)){
      const rig=obj.geometry.attributes._rig
      let rider=false
      for(const i of obj.geometry.index.array){
        const tag=rig.getX(i)
        if(tag>=11)break
        if(tag===8)rider=true
        if(rider)rig.setY(i,1)
      }
      rig.needsUpdate=true
    }
    fitStruts(T,mesh.geometry,limit)
/*city*/    // Pokhara's taxis have yellow roofs.
    if(globalThis.POKHARA&&/^(taxi|cab)_/.test(obj.name)){
      const g=obj.geometry,a=g.attributes
      for(let i=0;i<a.position.count;i++)if(a._rig.getX(i)===2&&a.position.getY(i)>1.3)a.color.setXYZ(i,.80,.46,.018)
      a.color.needsUpdate=true
    }
/*end*/    const controls=new T.InstancedBufferAttribute(new Float32Array(limit*4),4)
    mesh.geometry.setAttribute('controls',controls)
    mesh.geometry.setAttribute('outfit',new T.InstancedBufferAttribute(new Float32Array(limit*4),4))
    mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.visible=false;mesh.name=obj.name;mesh.count=0
    // Only nearby models need the moving shadow pass.
    const layer=obj.name.endsWith('_0')?scene:scene.parent??scene
    layer.add(mesh)
    groups[obj.name]=mesh;batches.push(mesh)
  }
  const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:terrainUniforms,vertexShader:`${terrainVertex}
    varying vec2 q;void main(){q=uv-.5;
      gl_Position=projectionMatrix*viewMatrix*vec4(drape((modelMatrix*instanceMatrix*vec4(position,1.)).xyz),1.);
    }`,
    fragmentShader:`varying vec2 q;void main(){vec2 d=abs(q);float a=1.-smoothstep(.24,.49,max(d.x,d.y));
    gl_FragColor=vec4(.026,.02,.019,.55*a);}`,transparent:true,depthWrite:false}),limit)
  shade.frustumCulled=false;shade.matrixAutoUpdate=false;shade.count=0;(scene.parent??scene).add(shade)
  const m=new T.Matrix4(),e=new T.Euler(),color=new T.Color(),unit=new T.Vector3(1,1,1)
  let hero=null
  const wheels={}
  // Same wheelbase, collider and cabin. The paint travels with the vehicle
  // through takeover and parking, so its coachwork does too.
  const styles={
    taxi:[null,'cab'],hatch:['sedan','ev',null,null,'sedan',null,'sedan',null,'ev',null,null,'ev'],
    bus:[null,'coach',null,null,'coach'],private:[null,'school'],
    tipper:[null,'tanker','freight','tanker',null,'freight'],van:[null,'ambulance']
  }
  const model=c=>small?c.k.twin??c.kind:styles[c.kind]?.[paints[c.kind].indexOf(c.colour)]??c.k.twin??c.kind
  // What people call it, for the prompt beside the door.
  const called={tanker:'water tanker',freight:'cargo truck',school:'school bus',coach:'tourist coach',ambulance:'ambulance'}
  function draw(c,lod){
    if(!small&&styles[c.kind])c.called=called[model(c)]
    const body=proBody(c),mesh=body?null:groups[model(c)+'_'+lod]??groups[c.k.family+'_'+lod]
    if(!body&&(!mesh||mesh.count>=limit))return
    // A vehicle that pulls up behind must not wrap itself round the camera.
    const eye=assets.camera?.position
    if(eye&&!c.taking&&c!==hero&&eye.y<c.y+3.6){
      const x=eye.x-c.x,z=eye.z-c.z
      const margin=c.speed>3.34?.5:.12
      if(Math.abs(x*c.fx+z*c.fz)<c.l+margin&&Math.abs(z*c.fx-x*c.fz)<c.w+margin)return
    }
    let y=c.y,slope=0,lean=0
    if(!c.bike)[y,slope,lean]=footing(index,c,c===hero?wheels:c)
    if(c.bike){
      const axles=mesh?.geometry.userData.axles,rig=body&&pro.axles?.(body)
      const line=bikeFooting(index.tyreLevel??index.level,c.x,c.z,c.fx,c.fz,rig?.[1].z??axles?.[0]?.z,rig?.[2].z??axles?.[2]?.z)
      y=line[0];slope=-line[1]
      if(c===hero)slope-=c.lift??0
      lean=c.bank??clip(c.steer*c.speed*.09,-.3,.3)
    }
    const own=c===hero&&!c.bike
    if(own){
      // Combined braking and cornering must stop at the end of the strut.
      const travel=Math.abs(c.pitch)*c.k.wheelbase*.56+Math.abs(c.roll)*c.w*.84
      const scale=Math.min(1,c.k.wheel*.17/(travel||1))
      e.set(slope+c.pitch*scale,Math.PI-c.heading,lean+c.roll*scale,'YXZ')
    }else e.set(slope+(c.dip||0),Math.PI-c.heading,c.roll??lean,'YXZ')
    m.makeRotationFromEuler(e).setPosition(c.x,y,c.z)
    color.set(c.colour??paints[c.kind]?.[0]??0xc4c8cb)
    const signal=c===hero?indicator(c,uniforms):c.signal??0
    if(c===hero&&c.wheelSteer!=null)c.steer=c.wheelSteer
    c.sit=coachwork?.sit(body)
    const occupancy=!body&&door.show(c)?-1:c.parked||c.taking?0:c.bike&&c===hero?2:1+(riders?.draw(c,m)??0)
    if(body&&c!==hero)loads?.put(c,m)
    if(body)pro.put(body,c,m,color,occupancy,signal,c===hero)
    else{
    const n=mesh.count++
    if(!c.bike||!c.lift)settleWheels(index,mesh.geometry,n,m)
    else mesh.geometry.attributes.struts.setXYZW(n,0,0,0,0)
    mesh.setMatrixAt(n,m);mesh.setColorAt(n,color)
    mesh.geometry.attributes.controls.setXYZW(n,c.spin??0,c.steer??0,(c.braking?1:0)+2+2*signal+(own&&c.v<-.2?8:0)+(c.bike?0:32*(c.wound?.slot??0)),occupancy)
    mesh.geometry.attributes.outfit.setXYZW(n,c.shirt??0x557087,c.helmet??0x222838,c.fabric??0xb4431c,own?-1:c.load??0)
    }
    if(lod<2&&shade.count<limit){
      m.makeRotationY(Math.PI-c.heading).scale(unit.set(c.w*2.84,1,c.l*2.49)).setPosition(c.x,y+.017,c.z)
      shade.setMatrixAt(shade.count++,m)
    }
  }
  const sorted=[],casters=new Set()
  // still: cars of a far car park, only drawn
  function update(cars,p,still=[]){
    for(const mesh of batches)mesh.count=0
    door.hide();riders?.reset();pro?.reset();loads?.reset()
    byKind.clear();shade.count=0
    sorted.length=0;casters.clear()
    for(const list of [cars,still])for(const c of list){
      const d=(c.x-p[0])**2+(c.z-p[1])**2
      if(d>216**2)continue
      c.distance=d
      if(c.y===undefined||Math.abs(c.sampleI-c.i)*step>(d>65**2?1:.22)){
        c.y=index.level(c.x,c.z);c.sampleI=c.i
      }
      sorted.push(c)
    }
    sorted.sort((a,b)=>a.distance-b.distance)
    if(hero){hero.y=index.level(hero.x,hero.z);hero.distance=0;sorted.unshift(hero)}
    // Reserve one base draw per kind and one contact pass. The other ten
    // are shared between near shadow casters and additional LODs.
    const close=(Q.cars*(small?15:25))**2,middle=(Q.cars*(small?44:71))**2
    for(const c of sorted){
      if(c.distance>=close||casters.size>=10)break
      if(!proBody(c))casters.add(model(c))
    }
    let extra=10-casters.size
    for(const c of sorted){
      if(proBody(c)){draw(c,c.distance<middle?1:2);continue}
      let lod=c.distance<close&&casters.has(model(c))?0:c.distance<middle?1:2
      const prev=byKind.get(model(c))
      if(prev!=null&&prev!==lod){
        if(extra>0)extra--
        else lod=prev
      }
      byKind.set(model(c),lod)
      draw(c,lod)
    }
    riders?.finish();pro?.finish();loads?.finish()
    shade.instanceMatrix.needsUpdate=true;shade.visible=shade.count>0
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
      mesh.geometry.attributes.struts.needsUpdate=mesh.geometry.attributes.controls.needsUpdate=true
      mesh.geometry.attributes.outfit.needsUpdate=true
    }
  }
  function player(s){
    hero=s&&(CARS[s.kind]||s.fleet)?{...shape(s.kind,...s.pos,s.heading,s.colour),...s}:null
    if(hero?.bike){
      hero.spin=s.roll/hero.k.wheel;hero.roll=s.lean;hero.pitch=-s.slope-s.lift;hero.speed=Math.abs(s.v)
    }
  }
  return {update,player}
}

return drawing
}

function indicator(r,lit){
  return Math.abs(r.steer)>.22&&lit.time.value%1<.52?Math.sign(r.steer):0
}

// Parked bikes stay unlit. Each mounted rider owns its brake and indicator
// state, including remote riders. The original lightweight bikes use named
// lens materials, the new single-material meshes encode lenses in spare UVs.
export function bikeLamps(lit){
  const brake={value:0},signal={value:0}
  return {
    state:{brake,signal},
    update(r){brake.value=+!!r.braking;signal.value=indicator(r,lit)},
    bind(mat){
      const enamel=mat.name==='enamel',head=mat.name==='lamp',tail=mat.name==='red'
      if(!enamel&&!head&&!tail)return
      const city=mat.onBeforeCompile
      mat.customProgramCacheKey=()=>'bike-lamps-'+mat.name
      mat.onBeforeCompile=shader=>{
        city(shader)
        Object.assign(shader.uniforms,{brake,signal})
        shader.vertexShader='varying vec2 lensData;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nlensData='+(enamel?'uv':head?'vec2(3.,0.)':'vec2(4.,0.)')+';')
        shader.fragmentShader='uniform float brake,signal; varying vec2 lensData;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          if(lensData.x==3.)outgoingLight+=night*vec3(2.,1.71,1.16);
          if(lensData.x==4.)outgoingLight+=(.54*night+1.3*brake)*vec3(1.,.026,.009);
          if(lensData.x==2.&&lensData.y*signal<0.)outgoingLight+=vec3(3.5,1.16,.019);
          #include <opaque_fragment>`)
      }
    }
  }
}
