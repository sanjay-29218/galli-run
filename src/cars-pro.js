import {fitStruts,settleWheels,settleVertex} from './struts.js'
import {wearShader} from './damage/shader.js'
// The cars of today's Kathmandu, close up. Bundled after Play with src/fleet-view.js,
// which hands over every car whose body is listed here. Built by
// assets/source/vehicles/cars; strong computers only.
// _RIG.x: surface (+32 swings with the driver's door, +64 stand-in driver).
// _RIG.yzw: wheel centre, or wiper pivot, or detail chart (z = w = 0), or -1-n for plate digit n.
import {Q,room} from './quality.js'
// Clear coat, flakes, detail maps: off on the lowest level of the shader. Changes with the level.
export let PRO_COAT=Q.shader>0
const coated=new Set()
globalThis.addEventListener?.('galli-level',()=>{
  if(PRO_COAT===Q.shader>0)return
  PRO_COAT=Q.shader>0
  for(const mat of coated)mat.needsUpdate=true
})

// Which body a car of the fleet wears.
const BODIES={taxi:'maya',hatch:'chital',sedan:'mayur',suv:'sagar',jeep:'pahad',pickup:'gurans',micro:'yatri'}
// Bodies that share the microbus: its common meshes and those marked with the letter, brought to the size
// of the fleet's van (4.59 x 1.76 x 2.08 m).
const WEARS={yatri:'m',van:'c',ambulance:'a'},SHORT=[.936,.929,.885],AMBULANCE=0xaeb5b5 // paints.van[1] of src/traffic.js
// Fit the chassis to the four contact heights. Individual wheel travel
// takes up any remaining twist, including one wheel on a dropped kerb.
export function footing(index,c,keep=c){
  const l=c.k?.wheelbase*.5||c.l*.65,w=c.w*.85
  const level=index.tyreLevel??index.level
  const h=(f,a)=>level(c.x+c.fx*f*l+c.fz*a*w,c.z+c.fz*f*l-c.fx*a*w)
  const a=h(1,1),b=h(1,-1),d=h(-1,1),e=h(-1,-1)
  const plane=keep.tyreContact??=[0,0,0]
  plane[0]=(a+b+d+e)*.25
  plane[1]=-Math.atan2(a+b-d-e,4*l)
  plane[2]=Math.atan2(a+d-b-e,4*w)
  return plane
}
const shared='varying vec4 finish; varying vec3 site,axisX,axisZ; varying vec2 sheet; varying float cavity;\n'
export function proCars(T,{receiveCityShadows,LENS}){
  function material(lit,car,textures,{glass=false,coat:fine=true,far=false}={}){
    const mat=receiveCityShadows(new T.MeshLambertMaterial({vertexColors:true,side:glass?T.DoubleSide:0}),lit)
    if(glass){mat.transparent=true;mat.depthWrite=false;mat.premultipliedAlpha=true}
    const city=mat.onBeforeCompile
    /*city*/    const roof=globalThis.POKHARA&&car.cab // Pokhara's taxis have yellow roofs
/*end*/    mat.customProgramCacheKey=()=>'car-pro-5'+glass+(fine&&PRO_COAT)+far/*city*/+(roof?'roof':'')/*end*/
    if(fine&&!glass)coated.add(mat)
    mat.onBeforeCompile=shader=>{
      const coat=fine&&PRO_COAT
      city(shader)
      Object.assign(shader.uniforms,{panorama:{value:textures.sky},marks:{value:textures['cars-marks']},detail:{value:car.detail??textures['cars-marks']},
        hinge:{value:car.hinge},screen:{value:car.screen},time:lit.time,wet:lit.wet})
      shader.vertexShader=shared+`attribute vec4 _rig,controls,outfit,struts; attribute vec3 twins;
        #define TWIN_TYRES
        uniform vec3 hinge,screen; uniform float time,wet;
        mat3 turnY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
        `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        mat3 pose=mat3(1.);vec3 pivot=vec3(0.);
        if(_rig.z>.001&&tag!=12.){
          float a=controls.x,b=_rig.w>0.?-controls.y*.49:0.;
          pose=turnY(b)*mat3(1.,0.,0.,0.,cos(a),sin(a),0.,-sin(a),cos(a));pivot=_rig.yzw;
        }
        if(tag==12.&&wet>.05&&controls.w>0.){
          // Both blades sweep together about the normal of the screen.
          float a=(.5-.5*cos(time*(3.4+2.2*wet)))*1.62,c=cos(a),s=sin(a);vec3 n=screen;
          pose=mat3(c+n.x*n.x*(1.-c),n.x*n.y*(1.-c)+n.z*s,n.x*n.z*(1.-c)-n.y*s,
            n.x*n.y*(1.-c)-n.z*s,c+n.y*n.y*(1.-c),n.y*n.z*(1.-c)+n.x*s,
            n.x*n.z*(1.-c)+n.y*s,n.y*n.z*(1.-c)-n.x*s,c+n.z*n.z*(1.-c));pivot=_rig.yzw;
        }
        if(leaf&&outfit.y>.001){pose=turnY(outfit.y);pivot=hinge;}
        objectNormal=pose*objectNormal;`).replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed=pose*(position-pivot)+pivot;
        // Wheels stay round on a body that is shortened.
        if(_rig.z>.001&&tag!=12.)transformed.z=pivot.z+(transformed.z-pivot.z)*length(instanceMatrix[1].xyz)/length(instanceMatrix[2].xyz);
        if(_rig.z>.001&&tag!=12.){ ${settleVertex} }
        if(driver&&(controls.w<=0.||controls.w>=1.9))transformed=vec3(0.,.4,0.);
        finish=vec4(tag,mod(controls.z,2.),clamp(controls.w,0.,1.),fract(outfit.z*.6180339));
        float blink=floor(mod(controls.z,8.)*.5)-1.;
        if(tag==8.&&position.x*blink<0.)finish.x=13.;
        if(tag==9.&&mod(controls.z,16.)>=8.)finish.x=14.;
        if(tag==15.){
          // The light bar on a call: two quick flashes on the blue side, then two on the red.
          float t=fract(time*1.15+finish.w+(color.b>color.r?0.:.5));
          finish.z=step(16.,controls.z)*(step(t,.09)+step(.16,t)*step(t,.25));
        }
        site=tag==11.?vec3(length(position.yz-_rig.zw),atan(position.y-_rig.z,position.z-_rig.w),position.x-_rig.y):position;
        axisX=normalize(mat3(instanceMatrix)*vec3(1.,0.,0.));axisZ=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));
        sheet=uv;cavity=color.a;
        if(tag==5.&&_rig.y<-.5)sheet.x+=mod(floor(outfit.z/pow(10.,-1.-_rig.y)),10.)/16.;
        if(tag==1.&&_rig.y>.5&&_rig.z==0.)cavity+=2.*_rig.y;`).replace('#include <color_vertex>',`
        float tag=mod(_rig.x,32.);bool driver=_rig.x>63.5,leaf=!driver&&_rig.x>31.5;
        vColor=vec4(color.rgb,1.);
        if(tag==1.)vColor.rgb*=instanceColor*.74;
        if(driver&&color.b>color.r)vColor.rgb*=1.4;`)
      shader.fragmentShader=shared+'uniform sampler2D panorama,marks,detail; uniform vec3 hinge;\n'+shader.fragmentShader
        .replace('#include <common>','#include <common>\n'+LENS+`
        float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
        float soft(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
          return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
        .replace('#include <color_fragment>',`
        float grainy=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(tooClose(actualWorld,grainy))discard;
        #include <color_fragment>
/*city*/        ${roof&&!glass?'if(floor(finish.x+.5)==1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.46,.018),smoothstep(1.235,1.25,site.y));':''}
/*end*/        float tag=floor(finish.x+.5),chart=floor(cavity*.5+.001),shade=cavity-2.*chart;
        float dirt=0.,open=1.;vec3 bump=vec3(0.);
        if(tag==5.||tag==10.){vec4 m=texture2D(marks,sheet);diffuseColor.rgb*=m.rgb;if(m.a<.5)discard;}
        ${coat&&!glass?`
        if(chart>.5){
          vec3 d=texture2D(detail,sheet).rgb;open=d.b;vec2 g=(d.rg-.5)*2.;
          float s=sign(site.x);
          bump=chart<1.5?axisZ*g.x+vec3(0.,g.y,0.):chart<2.5?axisZ*g.x+axisX*s*g.y:axisX*s*g.x+vec3(0.,g.y,0.);
          diffuseColor.rgb*=mix(.035,1.,open);
        }`:''}
        if(tag==11.){
          // Tread blocks and raised rings on the tyre wall.
          float r=site.x,a=site.y,w=site.z;
          float block=step(.23,fract(a*13.+abs(w)*17.))*smoothstep(.0,.004,abs(abs(w)-.022)-.004);
          float shoulder=smoothstep(.955,.985,r/hinge.y);
          diffuseColor.rgb*=mix(.92+.25*step(.5,fract(r*95.))*step(.8,r/hinge.y),.45+.75*block,shoulder);
          dirt=.05+.13*soft(vec3(sin(a)*4.,cos(a)*4.,r*22.))*(1.-.5*shoulder);
        }
        ${glass?'':`
        if(tag<=2.||tag==9.||tag==12.){
          // Two octaves on turned lattices, so no cell edge ever lines up with the body.
          mat3 askew=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);vec3 q=askew*site;
          float n=soft(q*8.+finish.w*37.),f=.6*soft(askew*q*27.)+.4*soft(q.zxy*71.);
          // Road dust climbs from the sills, thickest behind the wheels, and settles on flat tops.
          float low=1.-smoothstep(.16,.50+.22*n,site.y);
          float up=smoothstep(.72,.98,(vec4(normalize(vNormal),0.)*viewMatrix).y);
          dirt=low*(tag==2.?.35:tag==1.?1.:.42)*(.16+.42*f*n)*(.45+.9*finish.w)+.10*n*finish.w*step(.6,site.y)*up+.10*(1.-open);
        }
        dirt*=1.-.65*damp;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.20,.15)*(1.-.45*damp),clamp(dirt,0.,.75));`}
        diffuseColor.rgb*=mix(1.,shade,.86);`)
        .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(dot(bump,bump)>0.)normal=normalize(normal+(viewMatrix*vec4(bump*1.35,0.)).xyz);
        if(tag==3.){
          // The lens is flat, its fluted bowl is not.
          vec3 dish=axisX*(sheet.x*-.7+.05*sin(sheet.x*42.))+vec3(0.,sheet.y*-.45,0.);normal=normalize(normal+(viewMatrix*vec4(dish,0.)).xyz);
        }
        if(tag==4.||tag==8.||tag==13.||tag==9.||tag==14.){
          vec2 q=sin(site.xy*420.);normal=normalize(normal+(viewMatrix*vec4(axisX*q.x*.16+vec3(0.,q.y*.16,0.),0.)).xyz);
        }`)
        .replace('#include <opaque_fragment>',`
        #include <opaque_fragment>`)
        .replace('outgoingLight=aerial(',`
        vec3 N=surfaceNormal,I=normalize(actualWorld-cameraPosition),R=reflect(I,N);
        float fres=pow(1.-clamp(-dot(N,I),0.,1.),5.);
        // What stands round a car in Kathmandu: sky overhead, a jagged row of brick
        // and plaster fronts, a sunlit road below.
        float turn=atan(R.z,R.x);
        vec3 above=pow(texture2D(panorama,vec2(.5+turn/6.283185,.5-asin(clamp(R.y,-1.,1.))/3.14159),1.5).rgb,vec3(2.2));
        float lot=floor(turn*7.),h=.16+.20*hash(vec3(lot,3.,1.));
        vec3 wall=mix(vec3(.30,.13,.075),vec3(.42,.37,.30),hash(vec3(lot,9.,4.)))*(.45+.35*step(.4,fract(R.y*26.)));
        vec3 light=bounce*1.1+direct*.30;
        vec3 mirror=mix(vec3(.17,.155,.14)*light*(1.+.4*damp),wall*light,smoothstep(-.05,.02,R.y));
        mirror=mix(mirror,above*(1.-.92*night)+localLight(actualWorld,N,night)*.05,smoothstep(h-.03,h+.05,R.y));
        float sun=max(dot(R,sunDir),0.),lit=1.-block,seen=mix(shade,1.,.35);
        ${glass?`
        float film=mix(.10,.92,fres)+.05;
        vec3 tint=diffuseColor.rgb*cityIrradiance(actualWorld,N,block,1.,night);
        float veil=.30;
        outgoingLight=tint*veil+mirror*film+direct*lit*pow(sun,900.)*14.;
        diffuseColor.a=clamp(veil+film*.55,0.,1.);`:`
        bool lamp=tag==3.||tag==4.||tag==8.||tag==9.||tag==13.||tag==14.;
        if(tag==1.){
          float k=(.075+.925*pow(1.-clamp(-dot(N,I),0.,1.),3.6))*(1.-.8*dirt)*open*seen;
          ${coat?`
          // Aluminium flakes in every colour but plain white.
          vec3 body=diffuseColor.rgb;float metal=1.-smoothstep(.45,.6,min(body.r,min(body.g,body.b)));
          float dist=length(actualWorld-cameraPosition),spark=step(.92,hash(floor(site*900.)))*smoothstep(5.,1.,dist);
          outgoingLight+=metal*lit*direct*body*(pow(sun,9.)*.55+spark*pow(sun,3.)*.9);
          outgoingLight+=direct*lit*(pow(sun,1100.)*16.+pow(sun,70.)*.16)*(1.-dirt)*open;`:`
          outgoingLight+=direct*lit*pow(sun,120.)*.5*(1.-dirt);`}
          outgoingLight=mix(outgoingLight,mirror,k);
        }
        if(tag==2.){
          vec3 f=mix(diffuseColor.rgb,vec3(1.),fres);
          outgoingLight=outgoingLight*.62+mirror*f*.5*seen+f*direct*lit*pow(sun,60.)*.9;
        }
        if(tag==6.)outgoingLight=outgoingLight*.5+mirror*(.16+.84*fres);
        if(tag==0.||tag==12.||tag==11.||tag==5.)outgoingLight=mix(outgoingLight,mirror,(.012+.16*fres)*seen*(1.+1.5*damp))+direct*lit*pow(sun,14.)*.018;
        if(lamp){
          outgoingLight=outgoingLight*(tag==3.?.45:.85)+mirror*(tag==3.?.62:.07+.5*fres)+direct*lit*pow(sun,400.)*5.;
          if(tag!=3.){
            // Prisms on the lens, and a stepped reflector that slides behind it as the eye moves.
            float ax=dot(I,axisX),rib=abs(fract(site.y*95.)-.5)*2.;
            float cell=sin((site.x+ax*.022)*230.)*sin((site.y+I.y*.022)*150.);
            outgoingLight*=(.50+.42*rib)*(.86+.34*cell);
          }
          float on=finish.z;
          if(tag==3.){
            // Bulb and shield in the middle of the bowl, darker towards the rim, fluted glass over it.
            float r=length(sheet*vec2(1.,1.15)),flute=.86+.14*sin(sheet.x*42.);
            outgoingLight*=(.55+.6*smoothstep(.95,.25,r))*flute;
            outgoingLight=mix(outgoingLight,vec3(.10,.10,.11)*light,.75*smoothstep(.30,.26,r)*smoothstep(.17,.21,r));
            outgoingLight+=.35*light*smoothstep(.17,.10,r);
          }
          if(tag==3.){float r=length(sheet);outgoingLight+=on*night*vec3(1.5,1.28,.92)*(.16+1.5*exp(-r*r*5.)+.22*smoothstep(1.,.5,r))*(.8+.2*sin(sheet.x*42.));}
          if(tag==4.)outgoingLight+=on*(.5*night+1.5*finish.y)*vec3(1.,.03,.012);
          if(tag==13.)outgoingLight+=vec3(3.4,1.15,.03);
          if(tag==14.)outgoingLight+=vec3(1.05,1.02,.92)*(.35+.75*abs(fract(site.y*95.)-.5)*2.)*(.8+.35*sin(site.x*230.));
        }
        if(tag==15.)outgoingLight=outgoingLight*.7+mirror*(.10+.6*fres)+(diffuseColor.rgb*3.+.10)*finish.z*(1.8+1.4*night);
        if(tag==10.)outgoingLight+=diffuseColor.rgb*finish.z*(.10+1.25*night);`}
        outgoingLight=aerial(`)
      if(glass)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
      wearShader(shader,{pro:true,glass}) // dents and scratches, src/damage
    }
    return mat
  }

  const LIMITS=[3,12,40,60].map((n,i)=>i?room(n,'traffic'):n)
  return function(scene,assets,uniforms,index){
    const textures=assets.textures??assets,cars={},batches=[]
    for(const model of assets.pro){
      const name=model.name,car=cars[name]={levels:[],hinge:new T.Vector3(...model.meta.door),screen:new T.Vector3(...model.meta.screen),detail:model.detail,meta:model.meta/*city*/,cab:name==='maya'/*end*/}
      if(model.meta.seat){const [across,hip,seat]=model.meta.seat;car.sit={across,hip,seat}}
      const solid=material(uniforms,car,textures),plain=material(uniforms,car,textures,{coat:false}),pane=material(uniforms,car,textures,{glass:true})
      for(const obj of model.meshes){
        const [,lv,glass,wear]=obj.name.match(/_(\d)(g?)([mca]?)$/),limit=LIMITS[lv]
        const mesh=new T.InstancedMesh(obj.geometry,glass?pane:lv<2?solid:plain,limit)
        mesh.setColorAt(0,new T.Color())
        for(const key of ['controls','outfit'])mesh.geometry.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(limit*4),4))
        fitStruts(T,mesh.geometry,limit,true)
        mesh.name='pro-'+obj.name;mesh.wear=wear;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
        if(glass)mesh.renderOrder=3
        ;(lv<2&&!glass?scene:scene.parent??scene).add(mesh)
        ;(car.levels[lv]??=[]).push(mesh);batches.push(mesh)
      }
    }
    const last={},white=new T.Color(1,1,1),size=new T.Matrix4(),short=new T.Matrix4().makeScale(...SHORT);let near=0
    const base=name=>cars[WEARS[name]?'yatri':name]
    const named=c=>c.kind==='van'?c.colour===AMBULANCE?'ambulance':'van':BODIES[c.kind]
    if(cars.yatri?.sit){const {across,hip,seat}=cars.yatri.sit;cars.yatri.near={across:across*SHORT[0],hip:hip*SHORT[1],seat:seat*SHORT[2]}}
    return {
      sit:name=>name==='van'||name==='ambulance'?cars.yatri?.near:cars[name]?.sit,
      body(c){const name=named(c);return Q.rich&&base(name)&&name},
      reset(){near=0;for(const m of batches)m.count=0;for(const k in last)delete last[k]},
      // Two cars in full detail, ten more for the street round the player, the rest light.
      put(name,c,matrix,color,occupancy,signal,own){
        const car=base(name),d=c.distance,wear=WEARS[name],medical=wear==='a'
        if(wear==='c'||medical){matrix=size.multiplyMatrices(matrix,short);if(medical)color=white}
        let lv=own||d<(8.5*Q.cars)**2&&near<3?0:d<(30*Q.cars)**2?1:d<(78*Q.cars)**2?2:3
        if(lv===0)near++
        if(lv>1&&last[name])lv=last[name]
        if(lv>1)last[name]=lv
        while(lv<3&&car.levels[lv][0].count>=LIMITS[lv])lv++
        const reverse=c.reversing||own&&c.v<-.2?8:0
        const call=medical&&(c.hasPatient||own&&c.beacon>performance.now())?16:0
        for(const m of car.levels[lv]){
          if(m.wear&&m.wear!==wear)continue
          const n=m.count
          if(n>=LIMITS[lv])continue
          m.count++
          settleWheels(index,m.geometry,n,matrix)
          m.setMatrixAt(n,matrix);m.setColorAt(n,color)
          m.geometry.attributes.controls.setXYZW(n,c.spin??0,c.steer??0,(c.braking?1:0)+2+2*signal+reverse+call+32*(c.wound?.slot??0),occupancy)
          m.geometry.attributes.outfit.setXYZW(n,c.shirt??0x557087,c.door?.angle??0,1000+((c.id??7)*2741+(c.colour??0))%8999,own?-1:0)
        }
      },
      finish(){
        for(const m of batches){
          m.visible=m.count>0
          if(!m.visible)continue
          m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
          m.geometry.attributes.twins.needsUpdate=m.geometry.attributes.struts.needsUpdate=m.geometry.attributes.controls.needsUpdate=m.geometry.attributes.outfit.needsUpdate=true
        }
      }
    }
  }
}
