// The five places a driver can sit in: old taxi, modern car, SUV and pickup, old jeep, van.
// scripts/cabins.mjs models them and bakes daylight into their colours; here they are drawn,
// one at a time, on strong computers. The plain dashboard of cockpit.js stands in elsewhere.
// Colours are stored as square roots, times the share of daylight that reaches the spot.
export const PLASTIC=0,CHROME=1,SATIN=2,MIRROR=3,CLOTH=4,ENAMEL=5,WOOD=6,LEATHER=7,PRINT=8,PETAL=9,BODY=10,LINING=11,SKIN=12,RUBBER=13
const {PI,sin,cos,abs,min,max}=Math
export const PLACE={taxi:'maya',hatch:'chital',sedan:'chital',suv:'sagar',pickup:'sagar',police:'sagar',jeep:'pahad',tempo:'pahad',
  micro:'yatri',van:'yatri',bus:'yatri',private:'yatri',tipper:'yatri'}
// How far ahead of the middle the eyes are, and how high above the road, where the class rules in cockpit.js do not fit.
export const EYE={taxi:[.02,1.17],hatch:[.10,1.20],sedan:[.10,1.18],suv:[.12,1.36],pickup:[.42,1.42],police:[.42,1.42],jeep:[.10,1.48],micro:[1.38,1.62],van:[1.14,1.52]}
export const AMBULANCE=0xaeb5b5
export const isAmbulance=r=>r?.kind==='van'&&r.fleet?.colour===AMBULANCE

// The first centimetres of the depth buffer belong to the cabin; its own near plane is 2 cm.
const foreground=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <clipping_planes_vertex>','gl_Position.z=-.76*gl_Position.w-.0048;\n#include <clipping_planes_vertex>')
}
const noise=`
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float soft(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}`

export function driverPlaces(T,{receive,lit,sky}){
  const own={toCabin:{value:new T.Matrix4()},sunLocal:{value:new T.Vector3()},boxA:{value:[0,1,1,0]},boxB:{value:[0,0,0,0]},boxC:{value:[0,0,0,0]},
    paint:{value:new T.Color(0xffffff)},prints:{value:null},lampOn:{value:[0,0,0,0]},glow:{value:new T.Color(0xffb060)},cluster:{value:new T.Vector3(0,-.35,-.69)},panorama:{value:sky},beacon:{value:new T.Vector3()}}
  const vec4=(k,...v)=>{own[k].value=v}
  const material=receive(new T.MeshLambertMaterial({vertexColors:true}),lit),city=material.onBeforeCompile
  material.customProgramCacheKey=()=>'cabin-1'
  material.onBeforeCompile=shader=>{
    city(shader);foreground(shader)
    // The cabin has its own light below: shadows of the city only where the sun gets in at all.
    const a='float block=cityShade(actualWorld,geometricNormal);',cut=shader.fragmentShader.indexOf(a),end=shader.fragmentShader.indexOf('#include <opaque_fragment>',cut)
    shader.fragmentShader=shader.fragmentShader.slice(0,cut)+'float open=sunlit(inCabin);float block=open>.004?cityShade(actualWorld,geometricNormal):1.;\n'+shader.fragmentShader.slice(end)
    Object.assign(shader.uniforms,own)
    const vary='varying float stuff; varying vec3 spot,inCabin;\n'
    shader.vertexShader=vary+'attribute float finish; uniform mat4 toCabin;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nstuff=finish;spot=position*.0001;inCabin=(toCabin*(modelViewMatrix*vec4(position,1.))).xyz;')
      .replace('actualWorld=drape((modelMatrix*site).xyz);','actualWorld=(modelMatrix*site).xyz;')
    shader.fragmentShader=vary+`uniform sampler2D panorama,prints; uniform mat4 toCabin; uniform vec3 sunLocal,paint,glow,cluster,beacon; uniform vec4 boxA,boxB,boxC,lampOn;${noise}
      // How much of the sun comes through a window to this spot. A: middle, half width at the belt and at the
      // roof, belt. B: roof, header z and y, foot of the glass y. C: foot z, bulge, middle pillar, tail.
      float sunlit(vec3 p){
        if(sunLocal.y<.02)return 0.;
        vec3 d=sunLocal,a=abs(d)+1e-4;float x=p.x-boxA.x,far=9.;
        float top=(boxB.x-p.y)/a.y;
        float side=(boxA.y-x*sign(d.x))/a.x;
        vec3 e=p+d*max(side,0.);float w=mix(boxA.y,boxA.z,clamp((e.y-boxA.w)/(boxB.x-boxA.w),0.,1.));side=(w-x*sign(d.x))/a.x;
        // The screen leans: a plane through its foot and its header.
        float lean=(boxB.y-boxC.x+boxC.y*.6)/(boxB.z-boxB.w),gap=p.z-(boxC.x-boxC.y*.6)-(p.y-boxB.w)*lean,run=-(d.z-d.y*lean);
        float front=run>.001?max(gap,0.)/run:far;
        vec3 q=p+d*min(front,side);
        float ok;
        if(front<side)ok=smoothstep(boxB.z+.015,boxB.z-.015,q.y)*smoothstep(.0,.03,boxA.y-.06-abs(q.x-boxA.x)-(q.y-boxB.w)*.25);
        else ok=smoothstep(boxA.w,boxA.w+.02,q.y)*smoothstep(boxB.x-.02,boxB.x-.05,q.y)*smoothstep(.055,.075,abs(q.z-boxC.z))*step(q.z,boxC.w)*smoothstep(-.02,.02,q.z-boxC.x-(q.y-boxB.w)*lean);
        return top<min(front,side)?0.:ok;
      }
      `+shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vColor.rgb*vColor.rgb;')
      .replace('#include <opaque_fragment>',`
      float kind=floor(stuff+.5);
      vec3 N=surfaceNormal,I=normalize(actualWorld-cameraPosition),base=diffuseColor.rgb;
      float gloss=.02,sharp=14.,edge=.10;
      if(kind==12.){gloss=.05;sharp=22.;}
      if(kind==0.||kind==7.||kind==13.){
        // Grained skin of the mouldings, coarser on leather.
        vec3 q=floor(spot*900.);float n=hash(q);
        N=normalize(N+(n-.5)*(kind==0.?.22:.12)*vec3(.7,.5,.6));base*=.92+.16*n;
        gloss=kind==0.?.045:kind==7.?.075:.02;sharp=kind==7.?26.:18.;
      }
      if(kind==2.){gloss=.07;sharp=60.;edge=.20;}
      if(kind==5.){gloss=.20;sharp=220.;edge=.4;}
      if(kind==10.){base*=paint*.72;gloss=.13;sharp=260.;edge=.5;}
      if(kind==4.||kind==11.){
        vec3 q=spot*(kind==11.?700.:900.);float weave=sin(q.x+q.z*.3)*sin(q.y+q.z);
        base*=kind==11.?.97+.025*weave:.93+.16*weave;gloss=.0;edge=.03;
      }
      if(kind==6.){
        float g=soft(vec3(spot.x*9.,spot.y*120.,spot.z*120.)),r=soft(vec3(spot.x*5.+g,spot.y*46.,spot.z*46.));
        base*=mix(.42,1.55,smoothstep(.2,.8,r))*(.82+.34*g);gloss=.17;sharp=240.;edge=.45;
      }
      float face=max(0.,dot(N,sunDir)),pour=(1.-block)*open;
      vec3 day=bounce*(1.12+.16*N.y)+direct*.045*vec3(1.05,1.,.9)*(1.-.6*night);
      vec3 light=day+direct*face*pour*1.25+localLight(actualWorld,N,night)*.42;
      // The ambulance's lights come back from the street through the glass.
      light+=beacon*(.35+.65*max(0.,N.y));
      // Lit dials throw a little colour on the wheel and the hands.
      vec3 to=cluster-inCabin;float r2=dot(to,to);
      light+=glow*night*(.02+.0085/(.02+r2));
      vec3 R=reflect(I,N);
      if(kind==8.){
        float code=floor(vColor.b*255.+.5);vec3 ink=texture2D(prints,vec2(vColor.r,1.-vColor.g)).rgb;
        outgoingLight=ink*light*.55;
        if(code==0.)outgoingLight+=ink*glow*night*.75;
        else if(code==5.)outgoingLight+=ink*mix(.62,.40,night);
        else outgoingLight=ink*light*.10+ink*1.9*(code==1.?lampOn.x:code==2.?lampOn.y:code==3.?lampOn.z:lampOn.w);
        // The glass over it.
        outgoingLight+=vec3(.012)*light+direct*pour*pow(max(0.,dot(R,sunDir)),90.)*.5;
      }else{
        float fres=pow(1.-clamp(-dot(N,I),0.,1.),4.);
        // What a shiny part sees: the bright windows all round, cloth above, dark carpet below.
        float turn=atan(R.z,R.x),lot=floor(turn*9.);
        vec3 out0=pow(texture2D(panorama,vec2(.5+turn/6.283185,.5-asin(clamp(R.y,-1.,1.))/3.14159),2.).rgb,vec3(2.2))*(1.-.94*night);
        vec3 fronts=mix(vec3(.30,.15,.09),vec3(.40,.36,.30),hash(vec3(lot,9.,4.)))*light*(.5+.3*step(.4,fract(R.y*24.)));
        float h=.10+.16*hash(vec3(lot,3.,1.));
        float dull=sharp<30.?.34:0.; // grained and leather: no sharp horizon in them
        vec3 view=mix(vec3(.13,.12,.11)*light,mix(fronts,out0,smoothstep(h-.02-dull,h+.02+dull,R.y)),smoothstep(-.06-dull,dull,R.y));
        if(kind==3.){
          // The street behind, drawn in perspective: road, a row of fronts on each side, sky.
          vec3 b=mat3(toCabin)*(viewMatrix*vec4(R,0.)).xyz;float back=max(.05,b.z);
          vec2 s2=b.xy/back;float reach=.10/max(.02,abs(s2.x)),along=log(reach+.3)*7.+(s2.x>0.?40.:0.),plot=floor(along);
          float high=(.75+.7*hash(vec3(plot,2.,5.)))*(.05+abs(s2.x)*1.15);
          vec3 front2=mix(vec3(.33,.16,.10),vec3(.46,.42,.35),hash(vec3(plot,9.,4.)))*(1.-.5*step(.45,fract(s2.y/(.05+abs(s2.x))*3.4))*step(.3,fract(along*3.)));
          vec3 road=vec3(.115,.112,.108)*(.8+.4*soft(vec3(s2.x/min(s2.y,-.01)*3.,.6/min(s2.y,-.01),1.)))*(1.+.8*step(abs(s2.x/min(s2.y,-.01)+.4),.03)*step(.5,fract(.35/min(s2.y,-.01))));
          vec3 there=s2.y<0.?road*light*1.3:mix(front2*light,out0*1.1+vec3(.02)*light,smoothstep(high-.006,high+.006,s2.y));
          // Inside the car the mirror shows the rear window in its dark frame.
          if(abs(inCabin.x-boxA.x)>.5)there=mix(there,paint*.6*light,smoothstep(.0,-.012,s2.x*sign(inCabin.x-boxA.x)-.01-.05*max(0.,s2.y)));
          bool inner=abs(inCabin.x-boxA.x)<.25;
          float pane=inner?smoothstep(.02,.0,max(abs(s2.x+.02)-.30,max(s2.y-.115,-.10-s2.y))):1.;
          outgoingLight=mix(vec3(.05,.048,.045)*light*(1.+.6*smoothstep(-.12,-.3,s2.y)),there,pane)*.86;
        }
        else{
          vec3 room=mix(view*.55,vec3(.16,.15,.14)*light,smoothstep(.42,.6,R.y));
          float shine=pow(max(0.,dot(R,sunDir)),sharp)*pour;
          if(kind==1.){
            vec3 metal=base*1.25;outgoingLight=metal*(light*.32+room*1.15)+direct*shine*metal*1.6;
          }else{
            outgoingLight=base*light;
            outgoingLight=mix(outgoingLight,room,gloss*.5+edge*fres*.6);
            outgoingLight+=direct*shine*gloss*(sharp>100.?5.:1.4);
          }
        }
      }
      #include <opaque_fragment>`)
  }
  // Windscreen: dust the blades do not reach, a faint picture of the dash, rain that runs and is wiped.
  const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{night:lit.night,wet:lit.wet,time:lit.time,bounce:lit.bounce,direct:lit.direct,blades:{value:[0,0,0,0]},swing:{value:0},since:{value:0}},
    vertexShader:`varying vec2 q;varying vec3 e;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);e=v.xyz;gl_Position=projectionMatrix*v;gl_Position.z=-.76*gl_Position.w-.0048;}`,
    fragmentShader:`varying vec2 q;varying vec3 e;uniform float night,wet,time,swing,since;uniform vec3 bounce,direct;uniform vec4 blades;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      // One size of drops: xy where on the drop, z how much of one.
      vec3 drops(vec2 p,float cell,float keep){
        vec2 g=p/cell,i=floor(g),f=fract(g)-.5;float h=hash(i),slow=floor(time*.35+h*7.),k=hash(i+slow*3.7);
        vec2 o=vec2(hash(i+7.1+slow),hash(i+3.3+slow))*.5-.25;
        vec2 d=(f-o)*vec2(1.,.82);float r=(.13+.19*k)*step(1.-keep,k);
        return vec3(d/max(r,.01),smoothstep(r,r*.72,length(d))*step(.01,r));
      }
      void main(){
        float a=0.;vec3 c=bounce*.9+direct*.06;
        // Swept by the blades: x of both pivots, reach.
        vec2 u=q-vec2(blades.x,-.01),v=q-vec2(blades.y,-.01);
        float swept=max(smoothstep(blades.z+.008,blades.z-.008,length(u))*step(-.25*blades.z,u.x+u.y*.5),smoothstep(blades.z+.008,blades.z-.008,length(v)));
        float dust=hash(floor(q*900.))*.5+.5;
        a=(.026+.05*(1.-swept)*(1.-.8*wet))*dust*(.4+.9*smoothstep(.35,.0,q.y))*(1.-.75*night);
        if(wet>.02){
          float keep=.75*wet*mix(1.,.15,swept);
          vec3 b=drops(q,.021,keep),s=drops(q+.37,.0095,keep),n=b.z>s.z?b:s;
          // A drop turns the street over: bright below, dark above.
          float lit=smoothstep(.75,-.75,n.y);
          c=mix(c,(bounce*mix(.18,1.25,lit)+vec3(.5,.42,.3)*night*.18*lit),n.z);a=mix(a,.62,n.z*.9);
        }
        gl_FragColor=vec4(c,a);
      }`})
  const needleGeo=new T.BufferGeometry()
  needleGeo.setAttribute('position',new T.Float32BufferAttribute([-.045,-.16,0,.045,-.16,0,-.012,1,0,.045,-.16,0,.012,1,0,-.012,1,0],3))
  const needles=new T.InstancedMesh(needleGeo,new T.MeshBasicMaterial({color:0xe8401c}),5);needles.frustumCulled=false;needles.name='needles'
  const needleMat=needles.material;needleMat.onBeforeCompile=foreground

  let parts=null,shown=null,fresh=0,swing=0,sway=0,asked=false
  const root=new T.Group();root.name='Driver place';root.visible=false
  const cap={};for(const k of ['wheel','hang'])cap[k]=new T.Group()
  function read(bytes){
    const data=bytes.buffer,head=new DataView(data).getUint32(0,true);parts={}
    let at=4+head+head%2
    for(const [name,n,count,meta] of JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+head)))){
      const p=parts[name]={meta,arrays:[]}
      p.arrays.push(new Uint16Array(data,at,n));at+=2*n
      for(const [A,size] of [[Int16Array,3],[Int8Array,3],[Uint8Array,3],[Uint8Array,1]]){const a=new A(data,at,count*size);p.arrays.push(a);at+=a.byteLength}
      at+=count%2
    }
  }
  function mesh(name,parent){
    const [index,pos,norm,rgb,fin]=parts[name].arrays,g=new T.BufferGeometry()
    g.setIndex(new T.BufferAttribute(index,1))
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3,true))
    g.setAttribute('color',new T.BufferAttribute(rgb,3,true));g.setAttribute('finish',new T.BufferAttribute(fin,1))
    g.boundingSphere=new T.Sphere(new T.Vector3(),28000)
    const o=new T.Mesh(g,material);o.name=name;o.scale.setScalar(.0001);o.frustumCulled=false;o.renderOrder=-90;parent.add(o)
    return o
  }
  function pane(m){
    const [s,W,Wr,,,hz,hy,by,bz,bulge]=m.sun,pos=[],uv=[],index=[],a=20,b=5
    for(let i=0;i<=a;i++)for(let j=0;j<=b;j++){
      const u=2*i/a-1,t=j/b,x=(1-t)*u*(W-.03)+t*u*(Wr-.03),y=by+(hy+.02*(1-u*u)-by)*t,z=(1-t)*(bz-bulge*(1-u*u))+t*(hz-.05*(1-u*u))
      pos.push(s+x,y,z);uv.push(s+x,t*Math.hypot(hy-by,hz-bz+bulge*.6))
      if(i<a&&j<b){const k=i*(b+1)+j;index.push(k,k+1,k+b+1,k+1,k+b+2,k+b+1)}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index)
    const o=new T.Mesh(g,glass);o.renderOrder=6;o.frustumCulled=false;return o
  }
  const sheet=document.createElement('canvas');sheet.width=1020;sheet.height=510
  let tex=null
  function clear(){
    root.traverse(o=>{if(o.isMesh&&o!==needles&&o.name!=='wiper-mesh')o.geometry.dispose()})
    for(const c of [...root.children])root.remove(c)
    shown=null
  }
  // Built over a few pictures, so that getting in costs none of them much.
  let steps=[]
  function plan(name,use,wiper){
    clear();const m=parts[name].meta,now={name,use,meta:m,hands:[],wipers:[]}
    const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
    steps=[()=>{paintSheet(sheet,name);if(!tex){tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;own.prints.value=tex}tex.needsUpdate=true},
      ()=>{
        now.body=mesh(name,root)
        if(parts[name+'-'+use])mesh(name+'-'+use,root)
      },()=>{
        const [x,y,z,tilt,r]=m.wheel,hub=group(root,x,y,z);hub.rotation.x=tilt
        now.wheel=group(hub);now.hub=hub;mesh(name+'-wheel',now.wheel)
        for(const [i,k] of [1,-1].entries()){const g=now.hands[i]=group(hub);g.k=k;g.r=r;g.lean=-.42-tilt;mesh('hand-'+(k>0?'R':'L'),g)}
        now.hang=group(root,...m.hang);mesh(name+'-hang',now.hang)
        root.add(needles);needles.count=m.dials.length
        const [,,,,,hz,hy,by,bz,bulge]=m.sun,lean=Math.atan2(hz-bz+bulge*.8,hy-by)
        for(const [x,y,z] of m.wipers){const g=group(root,x,y,z-.012);g.rotation.x=lean;const w=wiper(g);now.wipers.push(w)}
        root.add(now.pane=pane(m))
        glass.uniforms.blades.value=[m.wipers[0][0],m.wipers[1][0],.60,0]
        vec4('boxA',m.sun[0],m.sun[1],m.sun[2],m.sun[3]);vec4('boxB',m.sun[4],m.sun[5],m.sun[6],m.sun[7]);vec4('boxC',m.sun[8],m.sun[9],m.sun[10],m.sun[11])
        const s=m.dials.find(d=>d[0]==='speed');own.cluster.value.set(0,s[2],s[3]+.03)
        shown=now
      }]
  }
  const spin=new T.Matrix4(),twist=new T.Matrix4(),size=new T.Vector3(),turn=new T.Quaternion(),view=new T.Matrix4()
  return {root,material,
    // Something small of each material, so that they are linked while the city loads.
    sample(){
      const g=new T.Group(),q=new T.PlaneGeometry(1,1),n=q.attributes.position.count
      q.setAttribute('color',new T.BufferAttribute(new Uint8Array(n*3),3,true));q.setAttribute('finish',new T.BufferAttribute(new Uint8Array(n),1))
      for(const m of [material,glass])g.add(new T.Mesh(q,m))
      needles.count=1;g.add(needles)
      return g
    },
    beacon(red,blue){const k=.03+.10*lit.night.value;own.beacon.value.set(red*k,(red*.05+blue*.16)*k,blue*k)},
    get ready(){return !!parts},read,
    wants(r){return r?.type==='car'?PLACE[r.kind]??'chital':null},
    // One step per picture as soon as one drives, whatever the view. True once it can be drawn.
    prepare(r,wiper){
      const name=parts&&this.wants(r);if(!name)return false
      const use=isAmbulance(r)?'ambulance':r.kind==='van'?'van':'micro'
      if(now0?.[0]!==name||now0[1]!==use){now0=[name,use];plan(name,use,wiper)}
      else if(steps.length)steps.shift()()
      return !!shown&&!steps.length
    },
    draw(r,dt,{fuel,phase}){
      const s=shown,t=lit.time.value,night=lit.night.value,steer=r.steer||0,speed=abs(r.v)*3.6
      s.wheel.rotation.z=-steer*1.35
      for(const g of s.hands){
        // The hands go along for a third of a turn, then let the rim slide.
        const a=(g.k>0?.42:PI-.42)-steer*.40;g.position.set(g.r*cos(a),g.r*sin(a),0);g.rotation.set(g.lean,0,-steer*.30)
      }
      const top=r.kind==='taxi'||PLACE[r.kind]==='yatri'?140:PLACE[r.kind]==='pahad'?140:180
      const gear=min(4,Math.floor(speed/21)),rev=.13+min(.8,(speed/21-gear)*.42+gear*.05+abs(r.throttle||0)*.14)
      s.rev=(s.rev??rev)+(rev-(s.rev??rev))*(1-Math.exp(-dt*7))
      s.meta.dials.forEach(([kind,x,y,z,len,tilt],i)=>{
        spin.makeRotationX(tilt).multiply(twist.makeRotationZ(kind==='speed'?2.29-min(1.03,speed/top)*4.58:kind==='rev'?2.29-s.rev*4.58:kind==='fuel'?1-2*fuel:.18)).scale(size.set(len,len,1)).setPosition(x,y,z);needles.setMatrixAt(i,spin)
      })
      needles.instanceMatrix.needsUpdate=true
      const v=r.v,push=dt>0?(v-(s.v??v))/dt:0;s.v=v
      sway+=(-sway*42-swing*3.2-max(-9,min(9,push))*2.6)*dt;swing+=sway*dt;swing=max(-.7,min(.7,swing))
      s.hang.rotation.set(-swing,0,max(-.5,min(.5,-steer*min(1,speed/30)*.35))+.02*sin(t*2.1)*min(1,speed/8))
      for(const w of s.wipers)w.rotation.z=.84*(1-cos(phase))
      const blink=abs(steer)>.22&&t%1<.52
      own.lampOn.value=[blink&&steer<0?1:0,blink&&steer>0?1:0,night>.01?1:0,r.braking?1:0]
      needleMat.color.set(0xe8401c).multiplyScalar(.75+.35*night)
      own.paint.value.set(isAmbulance(r)?0xf4f4f2:r.fleet?.colour??0xf4f4f0)
    },
    // After the camera stands: the way from what it sees to the cabin, and the sun in there.
    aim(camera,cockpit){
      if(!shown)return
      view.compose(cockpit.position,cockpit.quaternion,cockpit.scale).invert()
      camera.updateMatrixWorld();own.toCabin.value.multiplyMatrices(view,camera.matrixWorld)
      own.sunLocal.value.copy(lit.sunDir.value).applyQuaternion(turn.copy(cockpit.quaternion).invert())
    }
  }
}
let now0=null

// ------------------------------------------------------------ the printed faces
const LOOK={
  maya:{face:'#14161a',ink:'#e6e2d2',rim:'#3a3d40',top:140},
  chital:{face:'#0b1016',ink:'#e8f1f6',rim:'#6fb4dd',top:180},
  sagar:{face:'#101113',ink:'#f1ece0',rim:'#b98b4e',top:180},
  pahad:{face:'#ded6bd',ink:'#1b1a17',rim:'#5b574a',top:140},
  yatri:{face:'#15171a',ink:'#d8e6d0',rim:'#3e4245',top:140}
}
function paintSheet(canvas,name){
  const c=canvas.getContext('2d'),L=LOOK[name]
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#08090a';c.fillRect(0,0,1020,510);c.textBaseline='middle';c.lineCap='butt'
  const text=(s,x,y,n,col,align='center',f='600 ')=>{c.fillStyle=col;c.textAlign=align;c.font=f+n+'px "Barlow Condensed",Barlow,"DM Sans",sans-serif';c.fillText(s,x,y)}
  const line=(x,y,u,v,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
  function gauge(x,y,r,full,every,small,unit,red=2){
    disc(x,y,r,L.face);c.strokeStyle=L.rim;c.lineWidth=r*.022;c.beginPath();c.arc(x,y,r*.93,0,2*PI);c.stroke()
    const n=full/small
    for(let i=0;i<=n;i++){
      const a=-2.29+i/n*4.58,u=sin(a),v=-cos(a),big=i*small%every===0
      line(x+u*r*(big?.76:.82),y+v*r*(big?.76:.82),x+u*r*.9,y+v*r*.9,big?r*.034:r*.016,i*small>=red?'#e2432a':L.ink)
      if(big)text(String(i*small),x+u*r*.59,y+v*r*.59,r*.2,L.ink)
    }
    text(unit,x,y+r*.40,r*.145,L.ink)
  }
  gauge(120,120,118,L.top,20,name==='chital'?5:10,'km/h',999)
  c.fillStyle='#050505';c.fillRect(88,176,64,18);text('0 8 4 2 1 7',120,186,15,'#e8e6dc')
  gauge(360,120,118,8,1,.5,'x1000 r/min',6)
  // Small ones: fuel, water, and a clock.
  for(const [x,a,b,sign] of [[680,'E','F','PETROL'],[800,'C','H','TEMP']]){
    disc(x,60,59,L.face);c.strokeStyle=L.rim;c.lineWidth=2;c.beginPath();c.arc(x,60,55,0,2*PI);c.stroke()
    for(let i=0;i<=8;i++){const t=-1+i/4,u=sin(t),v=-cos(t);line(x+u*(i%4?43:38),60+v*(i%4?43:38),x+u*50,60+v*50,i%4?2:4,(sign==='PETROL'?i<1:i>7)?'#e2432a':L.ink)}
    text(a,x-34,84,19,L.ink);text(b,x+34,84,19,L.ink);text(sign,x,91,12,L.ink)
  }
  disc(920,60,59,L.face)
  for(let i=0;i<12;i++){const a=i*PI/6,u=sin(a),v=-cos(a);line(920+u*43,60+v*43,920+u*52,60+v*52,i%3?2:5,L.ink)}
  if(name==='sagar'){for(const [s,x,y] of [['N',920,30],['E',950,61],['S',920,92],['W',890,61]])text(s,x,y,20,s==='N'?'#e2432a':L.ink)}
  else{line(920,60,944,50,5,L.ink);line(920,60,904,22,3,L.ink);disc(920,60,4,L.ink)}
  // The screen between the dials, or the fan of the radio.
  c.fillStyle='#07131c';c.fillRect(500,0,120,120);text('24°C',560,26,26,'#bfe6ff');text('D3',560,62,40,'#ffffff');text('12.4 km/l',560,98,19,'#8fc4e2')
  // Lamps.
  const L0=(n,col,f)=>{c.save();c.translate(780+n*48+24,168);c.fillStyle='#0a0a0a';c.fillRect(-24,-24,48,48);c.fillStyle=c.strokeStyle=col;c.lineWidth=4;f();c.restore()}
  const arrow=k=>()=>{c.scale(k,1);c.beginPath();c.moveTo(-20,0);c.lineTo(2,-17);c.lineTo(2,-8);c.lineTo(19,-8);c.lineTo(19,8);c.lineTo(2,8);c.lineTo(2,17);c.fill()}
  L0(0,'#35ff6a',arrow(1));L0(1,'#35ff6a',arrow(-1))
  L0(2,'#4aa0ff',()=>{c.beginPath();c.arc(2,0,13,-PI/2,PI/2);c.closePath();c.fill();for(const y of [-10,-3,4,11]){c.beginPath();c.moveTo(-3,y);c.lineTo(-20,y);c.stroke()}})
  L0(3,'#ff3520',()=>{c.beginPath();c.arc(0,0,14,0,2*PI);c.stroke();c.font='800 24px sans-serif';c.textAlign='center';c.fillText('!',0,1)})
  if(name==='maya'||name==='yatri'){
    c.fillStyle='#0c0e10';c.fillRect(500,144,276,84);c.fillStyle='#12261d';c.fillRect(548,154,180,44)
    text('FM 100.0',638,177,34,'#7dffb0');for(let i=0;i<6;i++){c.fillStyle='#34383c';c.fillRect(550+i*30,206,24,14);text(String(i+1),562+i*30,213,11,'#d8d8d2')}
  }else{
    // Map with the way ahead, the time and the song.
    const g=c.createLinearGradient(0,144,0,300);g.addColorStop(0,'#12202b');g.addColorStop(1,'#0c161e');c.fillStyle=g;c.fillRect(500,144,276,156)
    c.save();c.beginPath();c.rect(500,166,186,134);c.clip();c.fillStyle='#1b2f38';c.fillRect(500,166,186,134);c.fillStyle='#21433a';c.fillRect(520,176,38,30)
    for(const [a,b,d,e,w] of [[500,196,690,226,7],[540,160,560,300,6],[610,160,626,300,9],[500,262,690,250,6],[655,160,668,300,4],[500,230,620,236,4]])line(a,b,d,e,w,'#4a606c')
    c.strokeStyle='#39b6ff';c.lineWidth=6;c.beginPath();c.moveTo(622,300);c.lineTo(618,240);c.lineTo(612,214);c.lineTo(553,204);c.lineTo(546,166);c.stroke()
    c.fillStyle='#fff';c.beginPath();c.moveTo(619,248);c.lineTo(628,270);c.lineTo(619,264);c.lineTo(610,270);c.fill();c.restore()
    text('GALLI NAV',508,155,15,'#a9c4d2','left');text('9:15',768,155,17,'#fff','right')
    c.fillStyle='#17252f';c.fillRect(690,170,82,126);c.fillStyle='#b43a52';c.fillRect(702,178,58,46);text('Resham',731,238,16,'#fff');text('FM 100',731,254,13,'#9fb6c3')
    c.fillStyle='#fff';c.beginPath();c.moveTo(725,268);c.lineTo(740,277);c.lineTo(725,286);c.fill()
  }
  c.fillStyle='#0d0f11';c.fillRect(500,304,276,44);for(let i=0;i<6;i++){c.fillStyle='#24282c';c.beginPath();c.roundRect(506+i*45,310,40,32,5);c.fill();text(['A/C','≋','▲','❄','⇅','OFF'][i],526+i*45,327,17,'#dfe6ea')}
  if(name==='maya'){
    c.fillStyle='#17181a';c.fillRect(500,232,252,120);c.fillStyle='#1a0504';c.fillRect(512,242,228,62);text('रु 185.00',626,275,46,'#ff4326','center','700 ');text('भाडा  FARE',560,326,20,'#e8e4d4');c.fillStyle='#b5241c';c.fillRect(664,314,72,26);text('HIRED',700,328,19,'#fff')
  }
  if(name==='yatri'){
    // Lettered for the street: from in here the board reads backwards, through the paper.
    c.save();c.translate(408,384);c.scale(-1,1);c.fillStyle='#cfc8b4';c.fillRect(0,0,408,124);c.globalAlpha=.5;c.fillStyle='#14502f';c.fillRect(10,10,388,104);c.globalAlpha=.75
    text('रत्नपार्क • पाटन',204,48,50,'#f3e7b0');text('RATNAPARK – PATAN',204,94,27,'#f3e7b0');c.restore()
    c.fillStyle='#16181a';c.fillRect(0,250,240,72);['WAIL','YELP','HI-LO','PA'].forEach((s,i)=>{c.fillStyle=i===2?'#c9281c':'#33383c';c.beginPath();c.roundRect(8+i*46,262,42,28,4);c.fill();text(s,29+i*46,277,15,'#fff')})
    c.fillStyle='#ff3b22';c.beginPath();c.arc(208,276,11,0,2*PI);c.fill();text('AMBULANCE  एम्बुलेन्स',118,307,15,'#d8dcd8')
  }
}
