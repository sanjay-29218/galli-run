// Late coachwork, shared by the traffic and player. The optional packs are
// independent so one failed download leaves the original vehicle in service.
import {proCars,PRO_COAT} from './cars-pro.js'
import {Q} from './quality.js'
const big={bus:'pipal',private:'neel',tempo:'bijuli',tipper:'makar'}
const makes=['maya','chital','mayur','sagar','pahad','gurans','yatri']
export async function loadBodies(art,here,nextFrame,upload){
  const pro=[],seen=new Set()
  for(const large of [false,true]){
    const prefix=large?'big-':'cars-',sheet=large?'big-art':'cars-marks'
    if(!here(sheet+'.webp'))continue
    for(const name of large?[...Object.values(big),'sindhu']:makes){
      const file=prefix+name,maps=large?[sheet]:[sheet,file+'-detail']
      if(!here(file+'.glb')||!maps.every(n=>here(n+'.webp')))continue
      try{
        const {scene:car}=await art.loadModel(file)
        await nextFrame()
        for(const map of maps)if(!seen.has(map)){
          const tex=await art.loadTexture(map)
          await nextFrame()
          await upload(tex)
          seen.add(map)
          await nextFrame()
        }
        pro.push({name,large,meta:car.userData,meshes:[...car.children],detail:art.textures[file+'-detail']})
      }catch{ /* The light fleet is already loaded. */ }
    }
  }
  return pro
}

const liveries={
  pipal:[0x049549,0x008f4a,0x0e9f51,0x138742,0x078443],
  neel:[0x164f9e,0x0961b0,0x164782,0x12619a,0x165999]
}
export function coachFleet(T,options,scene,assets,lit,index,paints){
  const cars=assets.pro.filter(m=>!m.large),heavy=assets.pro.filter(m=>m.large)
  const light=cars.length?proCars(T,options)(scene,{...assets,pro:cars},lit,index):null
  if(!heavy.length)return light||null
  const available=new Set(heavy.map(m=>m.name)),scratch=new T.Color()
  // Ride the same suspension, animate the same wheel, door, and wiper rigs.
  // Passengers (15), conductor (16) and bag (7) leave when parked but stay
  // when a player takes the place of the stand-in driver.
  const passengers={value:Q.people}
  function receiveCityShadows(mat,uniforms){
    options.receiveCityShadows(mat,uniforms)
    mat.defines={...mat.defines,COACH:1}
    const city=mat.onBeforeCompile
    mat.onBeforeCompile=shader=>{
      shader.uniforms.passengerShare=passengers
      shader.vertexShader='uniform float passengerShare;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        if(_rig.x==15.&&_rig.y>passengerShare)transformed=vec3(0.);
        if(_rig.x==16.)transformed.x+=_rig.y*fract(controls.w);
        if((_rig.x==7.||_rig.x==15.||_rig.x==16.)&&controls.w<=0.)transformed=vec3(0.);
        #include <project_vertex>`)
      city(shader)
      if(!mat.transparent)shader.fragmentShader=shader.fragmentShader
        .replace('#include <alphatest_fragment>',`
          #include <alphatest_fragment>
          if(tag==15.||tag==16.)diffuseColor.rgb*=texture2D(marks,sheet).rgb;`)
        .replace('outgoingLight=aerial(',`
          // Warm light baked into the ceiling lining, fabric and route blinds.
          float cabinOn=night*finish.z;
          if(tag==18.)outgoingLight+=cabinOn*vec3(2.4,1.62,.67);
          if(tag==17.)outgoingLight+=cabinOn*vec3(.57,.308,.101)*(.08+diffuseColor.r*1.73);
          if(tag==10.){
            // Lower the white backing on printed blinds. Keep the gold LED text bright.
            if(sheet.y>.0625)diffuseColor.rgb*=1.-.59*cabinOn;
            else outgoingLight+=cabinOn*vec3(.8,.65,.32)*diffuseColor.rgb;
          }
          if(tag==15.||tag==16.)outgoingLight+=diffuseColor.rgb*vec3(.41,.255,.126)*cabinOn*(.45+.4*surfaceNormal.y);
          outgoingLight=aerial(`)
      if(mat.transparent){
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          #include <opaque_fragment>
          // Tinted laminated glass attenuates the bright view through the
          // opposite bank of windows, particularly at a grazing angle.
          gl_FragColor.a+=.14*(1.-gl_FragColor.a);
          gl_FragColor.rgb*=vec3(.82,.91,.92);
          if(abs(hinge.y-.528)>.001){
            float peak=hinge.y<.3?1.8:hinge.y<.5?2.77:2.95;
            gl_FragColor.rgb+=night*finish.z*vec3(.11,.061,.019)*smoothstep(peak-1.04,peak,site.y);
          }
        `)
      }else if(PRO_COAT&&(globalThis.galliLevel??2)>0)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(tag==1.){
          // Road grit, panel ripples and shallow impact marks below the windows.
          vec3 q=site+vec3(finish.w*5.,0.,0.);
          float wash=soft(q*vec3(4.,1.6,3.)),chips=soft(q*vec3(17.,189.,24.));
          float dirtLine=1.-smoothstep(.36,.84,q.y+.21*(wash-.5));
          float scrape=smoothstep(.8,.95,chips)*smoothstep(.56,.76,wash);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.152,.08),(.19*dirtLine+.33*scrape)*(1.-.55*damp));
          float dent=smoothstep(.695,.895,wash)*(1.-smoothstep(.95,1.6,q.y));
          vec3 buckle=axisZ*(.009*sin(q.z*14.)+.123*dent)+vec3(0.,.035*dent+.002*chips,0.);
          normal=normalize(normal+(viewMatrix*vec4(buckle,0.)).xyz);
        }`)

    }
    return mat
  }
  const heavyFleet=proCars(T,{...options,receiveCityShadows})(scene,{
    pro:heavy,textures:{...assets.textures,'cars-marks':assets.textures['big-art']}
  },lit,index)
  // Use the unused fraction of occupancy for a pair of taps on departure.
  // fleetView rebuilds the player's display object every frame.
  const stops=new WeakMap(),player={}
  function tap(c,key){
    const now=lit.time?.value??0
    const stop=stops.get(key)
    if(Math.abs(c.v??c.speed)<.18){
      if(!stop||stop.left!=null)stops.set(key,{since:now})
      return 0
    }
    if(!stop)return 0
    stop.left??=now
    const t=now-stop.left
    if(t>.64||stop.left-stop.since<.5){stops.delete(key);return 0}
    return .089*Math.sin(t*2*Math.PI/.64)**2
  }
  let close=0
  const of=name=>available.has(name)?heavyFleet:light
  return {
    body(c){
      if(!Q.rich)return null
      // A protected school run must still be identifiable before takeover.
      if(c.kind==='private'&&(c.schoolBus||paints.private.indexOf(c.colour)===1))return null
      const variant=c.kind==='tipper'&&[1,3].includes(paints.tipper.indexOf(c.colour))?'sindhu':big[c.kind]
      return available.has(variant)?variant:light?light.body(c):null
    },
    sit:name=>of(name)?.sit?.(name),
    reset(){passengers.value=Q.people;close=0;if(light)light.reset();heavyFleet.reset()},
    put(name,c,m,color,occupancy,signal,own){
      // The caller submits vehicles front to back, player first. Share the
      // twelve detailed slots with the cars even though the atlases differ.
      const near=(30*Q.cars)**2
      if(c.distance<near&&++close>12&&!own)c={...c,distance:near}
      const paint=liveries[name]
      if(paint&&occupancy>0&&c.distance<near)occupancy+=tap(c,own?player:c)
      if(paint)color=scratch.set(paint[paints[c.kind].indexOf(c.colour)]??paint[0])
      of(name).put(name,c,m,color,occupancy,signal,own)
    },
    finish(){if(light)light.finish();heavyFleet.finish()}
  }
}
