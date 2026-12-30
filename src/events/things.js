// The big and small things of festivals and street events, modelled in code: the three famous
// chariots, the pole of Indra, bamboo swings, a water tanker, fires, wickets, lamps. Each is one
// mesh in its own metres (+z is its front) with an optional second one for its wheels.
//   make(name) → {body, wheels:[[x,y,z,r]], wheel, solid:[[x,z,r]], half:[l,w], lamps:[[x,y,z,size,colour]]}
const TAU=Math.PI*2
// What a surface is made of, for the little pattern in the shader.
const PAINT=0,WOOD=1,GOLD=2,CLOTH=3,LEAVES=4,GLOW=5
export function workshop(kit){
  const {T,lit,receiveCityShadows}=kit,made=new Map()
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  material.allowOverride=false
  receiveCityShadows(material,lit)
  const city=material.onBeforeCompile
  material.onBeforeCompile=s=>{
    city(s)
    s.vertexShader='attribute float stuff;varying float made;varying vec3 own;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmade=stuff;own=position;')
    s.fragmentShader='varying float made;varying vec3 own;float grainOf(vec3 p){return fract(sin(dot(floor(p),vec3(12.99,78.23,37.72)))*43758.5);}\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float near=1.-smoothstep(9.,34.,length(vViewPosition));
        if(made>.5&&made<1.5)diffuseColor.rgb*=1.+near*(.34*grainOf(vec3(own.x*16.,own.y*1.6,own.z*16.))-.2+.12*sin(own.y*31.+own.x*47.+own.z*43.));
        else if(made>2.5&&made<3.5)diffuseColor.rgb*=.93+.1*near*sin((own.x+own.z)*90.)*sin(own.y*90.);
        else if(made>3.5&&made<4.5)diffuseColor.rgb*=.45+.95*grainOf(own*13.)*(.5+.5*grainOf(own*31.));`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        if(made>4.5)totalEmissiveRadiance+=vColor.rgb*(.35+2.2*night);`)
      .replace('outgoingLight=aerial(',`if(made>1.5&&made<2.5){
          vec3 look=reflect(normalize(actualWorld-cameraPosition),normalize(surfaceNormal));
          float sheen=.5+.5*look.y,spark=pow(max(0.,dot(look,sunDir)),22.);
          outgoingLight=outgoingLight*(.5+.75*sheen*sheen)+diffuseColor.rgb*(direct*spark*(1.-block)*1.3+bounce*.5*sheen);
        }
        outgoingLight=aerial(`)
  }
  material.customProgramCacheKey=()=>'festival-things'
  function shape(){
    const pos=[],nor=[],col=[],stuff=[],c=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler()
    const s={
      add(g,colour,what,at=[0,0,0],turn=[0,0,0],scale=[1,1,1]){
        const f=g.index?g.toNonIndexed():g
        f.applyMatrix4(m.compose(new T.Vector3(...at),q.setFromEuler(e.set(...turn)),new T.Vector3(...scale)))
        const p=f.attributes.position,n=f.attributes.normal;c.set(colour)
        for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);stuff.push(what)}
        g.dispose();if(f!==g)f.dispose();return s
      },
      box:(w,h,d,colour,what,at,turn)=>s.add(new T.BoxGeometry(w,h,d),colour,what,at,turn),
      cyl:(a,b,h,colour,what,at,turn,n=14)=>s.add(new T.CylinderGeometry(a,b,h,n),colour,what,at,turn),
      ball:(r,colour,what,at,scale)=>s.add(new T.SphereGeometry(r,...(r<.035?[6,4]:r<.08?[8,5]:r<.16?[10,7]:[14,10])),colour,what,at,[0,0,0],scale),
      lathe:(p,colour,what,at,n=20,turn)=>s.add(new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),n),colour,what,at,turn),
      rope:(pts,r,colour,what=WOOD,k=24)=>s.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),k,r,6),colour,what),
      // A sloping roof with a skirt of cloth or gilt bells under its eaves.
      roof(w,d,y,h,top,colour,what,edge){
        const g=new T.CylinderGeometry(Math.SQRT1_2*top,Math.SQRT1_2,1,4,1);g.rotateY(Math.PI/4)
        s.add(g,colour,what,[0,y+h/2,0],[0,0,0],[w,h,d])
        s.box(w*1.01,.07,d*1.01,edge,GOLD,[0,y,0])
        return s
      },
      done(){
        const g=new T.BufferGeometry()
        for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['stuff',stuff,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
        g.computeBoundingSphere();return g
      }
    }
    return s
  }
  // A solid timber wheel with the three painted eyes of Bhairav, axis along x.
  function wheel(r,w){
    const s=shape()
    s.cyl(r,r,w,0x5a3520,WOOD,[0,0,0],[0,0,Math.PI/2],28).cyl(r*1.012,r*1.012,w*.34,0x2c211c,WOOD,[0,0,0],[0,0,Math.PI/2],28)
    for(const f of [-1,1]){
      const x=f*(w/2+.012)
      s.cyl(r*.9,r*.9,.02,0x9e1f1c,PAINT,[x*.99,0,0],[0,0,Math.PI/2],26).cyl(r*.2,r*.23,.14,0xc99a3a,GOLD,[x+f*.05,0,0],[0,0,Math.PI/2],14)
      for(let i=0;i<3;i++){
        const a=TAU*i/3+Math.PI/2,y=Math.sin(a)*r*.55,z=Math.cos(a)*r*.55
        s.ball(r*.23,0xf5f0e2,PAINT,[x,y,z],[.09,.66,1.15]).ball(r*.1,0x12100f,PAINT,[x+f*.02,y,z],[.12,1,1])
      }
    }
    return s.done()
  }
  const garland=(s,w,d,y,n,colour=0xf08c14)=>{for(let i=0;i<n;i++)for(const f of [-1,1]){const t=(i+.5)/n-.5;s.ball(.055,i%2?colour:0xd9471a,LEAVES,[t*w,y-.05*Math.abs(Math.sin(t*n*3.14)),f*d/2]);s.ball(.055,i%2?colour:0xd9471a,LEAVES,[f*w/2,y,t*d])}}
  // Timber underframe with four wheels and the long bow at the front.
  function carriage(s,{l,w,r,floor,bow}){
    for(const x of [-1,1])s.box(.24,.26,l,0x6b4128,WOOD,[x*w*.3,floor-.2,0])
    for(const z of [-1,0,1])s.box(w*.96,.2,.22,0x74482c,WOOD,[0,floor-.02,z*l*.42])
    for(const z of [-1,1])s.cyl(.09,.09,w*1.24,0x3d2a1e,WOOD,[0,r,z*l*.34],[0,0,Math.PI/2])
    s.box(w,.1,l*.96,0x87583a,WOOD,[0,floor+.1,0])
    if(bow)s.rope([[0,floor-.2,l*.1],[0,floor-.12,l*.55],[0,floor+.3,l*.55+bow*.55],[0,floor+1.25,l*.55+bow]],.16,0x6b3c23,WOOD,26)
  }
  const make={
    // Kumari's chariot: a two-tiered gilt shrine. Its doorway is hung with brocade: the living
    // goddess sits inside, and one does not model a child for that.
    kumari(){
      const s=shape(),floor=1.15;carriage(s,{l:4,w:2.1,r:.62,floor,bow:2.6})
      s.box(1.7,.42,1.9,0x9c2d22,PAINT,[0,floor+.35,-.2]).box(1.82,.08,2.02,0xd9a83c,GOLD,[0,floor+.58,-.2])
      for(const x of [-1,1])for(const z of [-1,1])s.cyl(.065,.08,1.55,0xd4a23a,GOLD,[x*.72,floor+1.36,-.2+z*.8],[0,0,0],10)
      s.box(1.3,1.5,1.45,0x7e1420,CLOTH,[0,floor+1.34,-.3]).box(.72,1.18,.05,0xe0b045,GOLD,[0,floor+1.22,.45]).box(.52,1.02,.06,0xa3122b,CLOTH,[0,floor+1.16,.47])
      s.lathe([[.02,0],[.42,.02],[.46,.2],[.3,.46],[0,.58]],0xe4b54a,GOLD,[0,floor+1.72,.5],16,[0,0,0])
      s.roof(2.5,2.6,floor+2.15,.75,.5,0xd9a23a,GOLD,0xe8bd55).box(1.05,.5,1.1,0x93261f,PAINT,[0,floor+3.1,0]).roof(1.65,1.75,floor+3.35,.7,.12,0xdda93f,GOLD,0xe8bd55)
      s.lathe([[.16,0],[.2,.1],[.08,.2],[.13,.34],[.04,.48],[.02,.72],[0,.75]],0xf0c65c,GOLD,[0,floor+4.03,0],14)
      for(const x of [-1,1])for(const z of [-1,1])s.box(.2,.62,.02,z>0?0xb8182a:0xe9c14d,CLOTH,[x*1.18,floor+1.86,z*1.22])
      garland(s,2.45,2.55,floor+2.1,11);garland(s,2.05,3.8,floor+.18,13,0xe0a81f)
      s.ball(.3,0xc8952f,GOLD,[0,floor+1.1,4.2],[.75,1.05,.5])
      return {geometry:s.done(),wheel:wheel(.62,.2),wheels:[[-1.2,.62,1.36],[1.2,.62,1.36],[-1.2,.62,-1.36],[1.2,.62,-1.36]],solid:[[0,1.1,1.35],[0,-1.1,1.35],[0,2.9,.35],[0,3.9,.35]],half:[2.2,1.35],height:6.2,rope:[0,floor+.2,3.6],lamps:[[-1,floor+2,1.2,.16],[1,floor+2,1.2,.16],[0,floor+1.9,.62,.2]]}
    },
    // Bunga Dyah's chariot: gilt shrine below, above it some fifteen metres of cane, green boughs
    // and streamers, always a little out of plumb.
    machhindra(){
      const s=shape(),floor=1.75;carriage(s,{l:4.7,w:2.5,r:1,floor,bow:4})
      s.box(2.1,.5,2.2,0x8f2a1f,PAINT,[0,floor+.4,-.1]).box(2.25,.09,2.35,0xd9a83c,GOLD,[0,floor+.68,-.1])
      for(const x of [-1,1])for(const z of [-1,1])s.cyl(.08,.09,1.9,0xd4a23a,GOLD,[x*.92,floor+1.6,-.1+z*.96],[0,0,0],10)
      s.box(1.6,1.8,1.6,0x8d1f1c,CLOTH,[0,floor+1.6,-.15]).box(.86,1.4,.06,0xe0b045,GOLD,[0,floor+1.45,.68]).box(.6,1.2,.07,0xb5122a,CLOTH,[0,floor+1.38,.7])
      s.roof(3.1,3.2,floor+2.6,.85,.5,0xd09a35,GOLD,0xe8bd55);garland(s,3,3.1,floor+2.52,13)
      const top=17.4,base=floor+3.2,h=top-base
      // The tower: four bent corner canes and rings, dressed in juniper and willow.
      for(let i=0;i<4;i++){const a=TAU*i/4+.78;s.rope([0,.25,.5,.75,1].map(t=>{const r=1.12*(1-t)**.8+.16;return [Math.cos(a)*r+.5*t*t,base+h*t,Math.sin(a)*r]}),.05,0xb08a4c,WOOD,18)}
      for(let i=0;i<17;i++){
        const t=i/17,r=1.18*(1-t)**.8+.2,y=base+h*t
        s.add(new T.ConeGeometry(r*1.13,h/17*1.75,11,1,true),i%4===3?0x5d8433:0x35602a,LEAVES,[.5*t*t,y+.45,0],[0,i*1.1,0])
        if(i%2===0)s.add(new T.TorusGeometry(r*1.02,.04,5,18),0xd8c79a,WOOD,[.5*t*t,y+.1,0],[Math.PI/2,0,0])
      }
      for(let i=0;i<10;i++){const a=TAU*i/10,t=.32+.05*(i%3);s.box(.1,3.1+(i%3)*.8,.015,[0xc1272d,0xf2f0e6,0xe5b433,0x2d6aa3,0x3c8a4a][i%5],CLOTH,[Math.cos(a)*1.02+.05,base+h*t-.6,Math.sin(a)*1.02],[.05*Math.sin(a),-a,-.1*Math.cos(a)])}
      s.lathe([[.62,0],[.6,.05],[.05,.42],[.03,.9],[.09,1],[0,1.16]],0xe4b54a,GOLD,[.52,top,0],16).add(new T.TorusGeometry(.7,.05,6,20),0xe4b54a,GOLD,[.52,top-.12,0],[Math.PI/2,0,0])
      // Bhairav at the tip of the bow.
      s.ball(.42,0xc8952f,GOLD,[0,floor+1.35,6.55],[.85,1.1,.55]).ball(.09,0xf5f0e2,PAINT,[-.14,floor+1.45,6.76]).ball(.09,0xf5f0e2,PAINT,[.14,floor+1.45,6.76]).ball(.09,0xa3122b,PAINT,[0,floor+1.2,6.78],[1.6,.5,.6])
      return {geometry:s.done(),wheel:wheel(1,.26),wheels:[[-1.45,1,1.6],[1.45,1,1.6],[-1.45,1,-1.6],[1.45,1,-1.6]],solid:[[0,1.2,1.65],[0,-1.2,1.65],[0,3.2,.45],[0,4.6,.45],[0,6,.45]],half:[2.7,1.65],height:19,rope:[0,floor+.1,5],lamps:[[-1.3,floor+2.4,1.5,.2],[1.3,floor+2.4,1.5,.2],[0,floor+2.3,.9,.24]]}
    },
    // Bhairav's chariot of Bhaktapur: a pagoda of three roofs, all timber.
    bhairav(){
      const s=shape(),floor=1.6;carriage(s,{l:4.6,w:2.6,r:.95,floor,bow:2.4})
      let y=floor+.15,w=2.3
      for(let i=0;i<3;i++){
        const h=i?1.05:1.75
        s.box(w,h,w,i?0x7a4629:0x6d3b23,WOOD,[0,y+h/2,-.1]);for(const x of [-1,1])for(const z of [-1,1])s.cyl(.08,.09,h,0x532c1a,WOOD,[x*w*.52,y+h/2,-.1+z*w*.52],[0,0,0],8)
        for(const f of [-1,0,1])s.box(w*.24,h*.62,.05,i?0x4a2818:f?0x8a5230:0xa5162a,f||i?WOOD:CLOTH,[f*w*.33,y+h*.48,w/2-.08])
        s.box(w*1.06,.08,w*1.06,0xb5271f,PAINT,[0,y+h-.02,-.1]);s.roof(w*1.62,w*1.62,y+h,.62,.55,0xa8432c,i===2?GOLD:PAINT,0xd9a83c)
        garland(s,w*1.58,w*1.58,y+h-.06,9);y+=h+.6;w*=.7
      }
      s.lathe([[.2,0],[.24,.12],[.1,.24],[.15,.42],[.04,.6],[.02,.95],[0,1]],0xf0c65c,GOLD,[0,y,-.1],14)
      s.ball(.36,0x2b3f7c,PAINT,[0,floor+1.1,4.6],[.8,1.05,.5]).ball(.1,0xf5f0e2,PAINT,[-.13,floor+1.18,4.77]).ball(.1,0xf5f0e2,PAINT,[.13,floor+1.18,4.77]).ball(.09,0xc2182a,PAINT,[0,floor+.92,4.79],[1.7,.6,.5])
      return {geometry:s.done(),wheel:wheel(.95,.24),wheels:[[-1.5,.95,1.5],[1.5,.95,1.5],[-1.5,.95,-1.5],[1.5,.95,-1.5]],solid:[[0,1.2,1.7],[0,-1.2,1.7],[0,3.1,.4],[0,4.4,.4]],half:[2.6,1.7],height:9,rope:[0,floor,3.8],lamps:[[-1.4,floor+1.7,1.5,.2],[1.4,floor+1.7,1.5,.2]]}
    },
    // Yosin, the pole of Indra: one tall pine with its bark off, a flag at the top.
    yosin(){
      const s=shape();s.cyl(.1,.2,15.5,0xb99468,WOOD,[0,7.75,0],[0,0,0],14).box(1.5,.5,1.5,0x8f5a44,PAINT,[0,.25,0]).box(.06,2.7,.62,0xf0ece0,CLOTH,[0,14,.42]).cyl(.03,.03,1,0xe0b045,GOLD,[0,15.9,0])
      for(let i=0;i<8;i++)s.cyl(.215-.01*i,.215-.01*i,.05,i%2?0xc21f2c:0xe9c14d,CLOTH,[0,1.2+i*.14,0]);for(let i=0;i<9;i++)s.ball(.2,0x3f6d2e,LEAVES,[.16*Math.sin(i*2.4),2.55+.09*i,.16*Math.cos(i*2.4)],[1,.7,1])
      return {geometry:s.done(),solid:[[0,0,1]],half:[.8,.8],height:16}
    },
    // A linge ping: four green bamboos tied at the top. The seat and ropes swing as `wheel`.
    ping(){
      const s=shape(),h=7.4
      for(const x of [-1,1])for(const z of [-1,1])s.rope([[x*2.1,0,z*1.5],[x*1.5,h*.5,z*.8],[x*.62,h,z*.06],[x*.4,h+1.3,-z*.4]],.075,0x7d9a48,WOOD,14)
      s.cyl(.09,.09,2,0x8aa653,WOOD,[0,h,0],[0,0,Math.PI/2]);for(const x of [-1,1])s.ball(.17,0xcdb079,CLOTH,[x*.6,h,0])
      const w=shape();for(const x of [-1,1])w.cyl(.022,.022,h-.62,0xc9a86c,WOOD,[x*.27,-(h-.62)/2,0],[0,0,0],7);w.box(.62,.05,.24,0x8a5c36,WOOD,[0,-(h-.62),0])
      return {geometry:s.done(),wheel:w.done(),wheels:[[0,h,0]],swing:true,solid:[[-2.1,-1.5,.18],[2.1,-1.5,.18],[-2.1,1.5,.18],[2.1,1.5,.18]],half:[2.6,2.4],height:9}
    },
    // Chir: the three-tiered pole of Holi with its strips of cloth.
    chir(){
      const s=shape(),cs=[0xd6336c,0xf2c230,0x2f9e58,0x2a6fc0,0xf0f0ea,0xe8662a];s.cyl(.05,.09,9.5,0xa98a55,WOOD,[0,4.75,0]).cyl(.75,.9,.45,0x9c5a45,PAINT,[0,.22,0])
      for(let k=0;k<3;k++){const y=5.2+1.55*k,r=1.25-.34*k;s.add(new T.TorusGeometry(r,.035,5,24),0xb79a62,WOOD,[0,y,0],[Math.PI/2,0,0]);for(let i=0;i<18;i++){const a=TAU*i/18;s.box(.09,1.1,.012,cs[(i+k)%6],CLOTH,[Math.cos(a)*r,y-.55,Math.sin(a)*r],[0,-a,0])}}
      return {geometry:s.done(),solid:[[0,0,.95]],half:[.9,.9],height:10}
    },
    // Butter lamps on three steps.
    lamps(){
      const s=shape(),lamps=[]
      for(let k=0;k<3;k++){s.box(2.6,.34+.24*k,.34,0x7a2b22,PAINT,[0,(.34+.24*k)/2,.34-.34*k]);for(let i=0;i<13;i++){const x=(i-6)*.19,y=.34+.24*k;s.lathe([[.02,0],[.018,.03],[.05,.06],[.055,.075],[0,.07]],0xd9a13c,GOLD,[x,y,.34-.34*k],8).ball(.012,0xffb24a,GLOW,[x,y+.1,.34-.34*k],[1,1.9,1]);if(i%2===0)lamps.push([x,y+.1,.34-.34*k,.11])}}
      return {geometry:s.done(),solid:[[-.95,0,.5],[0,0,.55],[.95,0,.5]],half:[1.3,.6],height:1,lamps}
    },
    // A dhuni: logs, ash and flames.
    fire(){
      const s=shape();s.lathe([[.0,.05],[.5,.05],[.66,.02],[.7,0]],0x8c8478,PAINT,[0,0,0],18)
      for(let i=0;i<7;i++){const a=i*.9;s.cyl(.05,.07,.95,i%2?0x3a261a:0x55371f,WOOD,[Math.cos(a)*.18,.16+.03*i,Math.sin(a)*.18],[Math.PI/2-.35,0,a],8)}
      for(let i=0;i<7;i++)s.add(new T.ConeGeometry(.09+.03*(i%3),.5+.12*(i%4),6),i%2?0xff7a1c:0xffb52e,GLOW,[.17*Math.sin(i*2.4),.45+.07*(i%3),.17*Math.cos(i*2.4)],[.1*Math.sin(i),0,.1*Math.cos(i*3)])
      return {geometry:s.done(),solid:[[0,0,.62]],half:[.7,.7],height:1.2,lamps:[[0,.6,0,.85,1],[.1,.9,.05,.4,1]]}
    },
    tanker(){
      const s=shape(),blue=0x2c66a8
      s.box(2.1,.22,7.4,0x26282c,PAINT,[0,.86,0]).box(2.25,1.75,1.75,blue,PAINT,[0,1.85,2.75]).box(2.05,.72,.05,0x1a2430,PAINT,[0,2.2,3.64]).box(2.28,.28,.12,0xf1c232,PAINT,[0,1.18,3.66]).box(1.9,.3,.5,0xe5e8ea,PAINT,[0,2.86,3])
      for(const x of [-1,1]){s.box(.05,.62,.9,0x1a2430,PAINT,[x*1.13,2.2,2.8]).ball(.12,0xfff3cf,PAINT,[x*.8,1.36,3.64],[1,1,.4]).box(.12,.34,.2,0x15171a,PAINT,[x*1.32,2.2,3.42]);for(const z of [2.55,-1.35,-2.45])s.cyl(.47,.47,.3,0x17181a,PAINT,[x*.92,.47,z],[0,0,Math.PI/2],18).cyl(.2,.22,.32,0xb8bcc0,GOLD,[x*.92,.47,z],[0,0,Math.PI/2],10)}
      s.add(new T.CylinderGeometry(1.02,1.02,5.1,24),0xdfe6ea,PAINT,[0,1.98,-1.1],[Math.PI/2,0,0]);for(const z of [-3.2,-1.1,1])s.add(new T.CylinderGeometry(1.035,1.035,.1,24),blue,PAINT,[0,1.98,z],[Math.PI/2,0,0])
      s.cyl(.26,.3,.2,blue,PAINT,[0,3.05,-1]).cyl(.05,.05,.5,0xb0762c,GOLD,[0,1.0,-3.75],[Math.PI/2,0,0]).rope([[0,1,-3.9],[.15,.75,-4.15],[.3,.5,-4.4],[.42,.55,-4.6]],.04,0x2d7a4f,PAINT,12)
      return {geometry:s.done(),solid:[[0,2.7,1.2],[0,1.2,1.15],[0,-.3,1.15],[0,-1.8,1.15],[0,-2.9,1.1]],half:[3.75,1.15],height:3.1}
    },
    jars(){
      const s=shape(),cs=[0x2f77b8,0xe3b52a,0xb0672f,0x3c9a57,0xb0672f,0xd8dfe3]
      for(let i=0;i<9;i++){const x=.22*Math.sin(i*2.1),z=-i*.52;if(i%3===2)s.lathe([[0,0],[.1,.01],[.16,.1],[.155,.19],[.07,.28],[.06,.31],[.095,.35]],cs[2],GOLD,[x,0,z],14);else s.box(.27,.36,.19,cs[i%6],PAINT,[x,.18,z],[0,i,0]).cyl(.03,.03,.05,0xeeeeee,PAINT,[x,.38,z])}
      return {geometry:s.done(),solid:[],half:[2.4,.4],height:.4}
    },
    wicket(){const s=shape();s.box(.5,.05,.3,0x9a5a3e,PAINT,[0,.03,0]);for(let i=0;i<5;i++)s.box(.36-.02*(i%2),.12,.2,i%2?0xa34b34:0xb4573b,PAINT,[.01*i,.11+.125*i,0],[0,.05*i,0]);return {geometry:s.done(),solid:[[0,0,.22]],half:[.3,.2],height:.7}},
    ball(){const s=shape();s.ball(.034,0xd6e34a,PAINT,[0,0,0]);return {geometry:s.done(),solid:[],half:[.1,.1],height:.1}},
    bricks(){const s=shape();for(let y=0;y<6;y++)for(let x=0;x<7-y*.6;x++)for(let z=0;z<4;z++)s.box(.225,.055,.108,[0xb4573b,0xa34b34,0xc06444][(x*3+y+z)%3],PAINT,[(x-3)*.235+.03*(y%2),.03+.058*y,(z-1.5)*.118],[0,.03*Math.sin(x*9+y*5+z),0]);return {geometry:s.done(),solid:[[-.5,0,.35],[.1,0,.4],[.6,0,.35]],half:[.9,.4],height:.4}},
    // The threshold in the morning: rice flour, vermilion, flowers, one lamp, incense.
    offering(){
      const s=shape();s.cyl(.62,.62,.012,0xf0e6d2,PAINT,[0,.012,0],[0,0,0],26).cyl(.42,.42,.014,0xb8202a,PAINT,[0,.014,0],[0,0,0],8).cyl(.24,.24,.016,0xe9b52c,PAINT,[0,.017,0],[0,0,0],8)
      for(let i=0;i<14;i++)s.ball(.03,i%2?0xf08c14:0xd9471a,LEAVES,[.5*Math.cos(i*.45),.03,.5*Math.sin(i*.45)],[1,.6,1]);s.lathe([[0,0],[.05,.01],[.07,.04],[.06,.035]],0xa0522d,PAINT,[0,.02,0],10).ball(.014,0xffb24a,GLOW,[0,.08,0],[1,1.8,1]);for(const x of [-.03,.03])s.cyl(.003,.003,.24,0x6a4a35,PAINT,[x+.2,.13,.1],[.12,0,x*3],5)
      return {geometry:s.done(),solid:[],half:[.6,.6],height:.3,lamps:[[0,.09,0,.12]]}
    },
    candle(){const s=shape();s.cyl(.02,.022,.13,0xf3ead2,PAINT,[0,.065,0]).ball(.012,0xffc04a,GLOW,[0,.155,0],[1,2,1]);return {geometry:s.done(),solid:[],half:[.1,.1],height:.2,lamps:[[0,.16,0,.2,1]]}},
    throne(){const s=shape();for(const x of [-.9,0,.9])s.box(.62,.42,.5,0x9c2d22,CLOTH,[x,.21,0]).box(.64,.06,.52,0xe0b045,CLOTH,[x,.43,0]);return {geometry:s.done(),solid:[[-.9,0,.36],[0,0,.36],[.9,0,.36]],half:[1.3,.4],height:.5}}
  }
  const get=name=>{let g=made.get(name);if(!g)made.set(name,g=make[name]());return g}
  return {
    get,material,names:Object.keys(make),
    // A mesh that is placed by hand: the scene's groups do not move their children (ENGINE.md, Matrices).
    mesh(geometry,parent){
      const m=new T.Mesh(geometry,material);m.matrixAutoUpdate=m.matrixWorldAutoUpdate=false;m.frustumCulled=false;parent.add(m);return m
    },
    dispose(){for(const g of made.values()){g.geometry.dispose();g.wheel?.dispose()}made.clear();material.dispose()}
  }
}
