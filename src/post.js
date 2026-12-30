import * as T from 'three'
import {Q} from './quality.js'
import {look} from './look.js'

const vertexShader=`varying vec2 st;
void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
// Half resolution: gather bright neighbours and estimate contact occlusion
// from pairs of opposing depths. Opposed slopes cancel on continuous planes.
const gather=`
varying vec2 st;
uniform sampler2D frame,zbuffer;
uniform vec2 pixel;
uniform float nearZ,farZ;
float z(vec2 uv){
  return nearZ/(1.-texture(zbuffer,uv).r*(1.-nearZ/farZ));
}
float occlude(vec2 off,float center){
  vec2 diff=center-vec2(z(st+off),z(st-off));
  vec2 weight=1.-smoothstep(vec2(.23),vec2(1.4),abs(diff));
  return max(0.,dot(clamp(diff*4.-.05,-1.,1.),weight));
}
void main(){
  float center=z(st),ao=0.;
  if(center<65.){
    vec2 r=pixel*clamp(108./center,2.,13.);
    ao=occlude(vec2(r.x,0.),center)+occlude(vec2(0.,r.y),center)
       +occlude(r*.36,center)+occlude(vec2(r.x,-r.y)*.36,center);
    ao*=.078*(1.-smoothstep(20.,65.,center));
  }
  vec3 c=texture(frame,st).rgb;
  gl_FragColor=vec4(max(c-.83,0.),1.-ao);
}`
const finish=`
varying vec2 st;
uniform sampler2D frame,soft;
uniform vec2 pixel;
uniform float sharpness,night,brightness,contrast,colour;
vec3 film(vec3 x){
  // ACES-style shoulder. A softer toe keeps cool shadows open at night; by day a firm one
  // keeps shade, dark wood and wet joints dark instead of grey.
  x=max(vec3(0.),x*.78);
  float toe=mix(.06,.16,night);
  return (x*(2.51*x+toe))/(x*(2.43*x+mix(.62,.82,night))+mix(.14,.16,night));
}
void main(){
  vec3 c=texture(frame,st).rgb;
  #ifndef LOW
    vec4 sample0=texture(soft,st);
    vec3 light=sample0.rgb*.25;
    for(int i=0;i<5;i++){
      float a=float(i)*2.4;
      vec2 offset=vec2(cos(a),sin(a))*pixel*(2.+float(i)*1.86);
      light+=texture(soft,st+offset).rgb*.15;
    }
    if(sharpness>0.){
      vec2 r=pixel*.78;
      vec3 blur=texture(frame,st-r).rgb+texture(frame,st+r).rgb+
        texture(frame,st+vec2(-r.x,r.y)).rgb+texture(frame,st+vec2(r.x,-r.y)).rgb;
      c+=clamp(c-blur*.25,-.06,.06)*sharpness;
    }
    c=c*sample0.a+light*.14;
  #endif
  vec2 q=st-.5;
  c*=1.-.32*dot(q,q);
  c=film(c*brightness);
  c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,mix(1.07,.944,night)*colour);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  c=sRGBTransferOETF(vec4(max(c,0.),1.)).rgb;
  gl_FragColor=vec4((c-.46)*contrast+.46+grain*.006,1.);
}`

export function picture(renderer,camera,small,night={value:0}){
  const gl=renderer.getContext(),hdr=!!gl.getExtension('EXT_color_buffer_float')
  const type=hdr?T.HalfFloatType:T.UnsignedByteType
  const support=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)
  const samples=Math.min(4,support[0]??0)
  // The inner picture can be smaller than the canvas; the last pass spreads it out.
  let low=!Q.post,scale=Q.start
  const count=()=>small&&!Q.post?0:Math.min(samples,Q.samples)
  // The depth is copied out of the smoothed picture only for the passes that read it.
  const frame=new T.WebGLRenderTarget(1,1,{type,samples:count(),resolveDepthBuffer:!low,depthTexture:low?null:new T.DepthTexture(1,1)})
  const soft=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false})
  const pixel=new T.Vector2(),flat=new T.Camera(),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const uniforms={frame:{value:frame.texture},soft:{value:soft.texture},zbuffer:{value:frame.depthTexture},
    pixel:{value:pixel},nearZ:{value:camera.near},farZ:{value:camera.far},...look,night}
  const pass=(fragmentShader,defines={})=>{
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,defines,vertexShader,fragmentShader,depthTest:false,depthWrite:false}))
    mesh.frustumCulled=false
    return mesh
  }
  const half=pass(gather),final=pass(finish),simple=pass(finish,{LOW:1})
  // Link the passes ahead of the first picture, against the targets they draw to.
  function warm(simply=low){
    const saved=renderer.getRenderTarget(),work=[]
    for(const [mesh,target] of simply?[[simple,null]]:[[half,soft],[final,null]]){
      renderer.setRenderTarget(target);work.push(renderer.compileAsync(mesh,flat))
    }
    renderer.setRenderTarget(saved)
    return Promise.all(work)
  }
  function resize(inner=scale){
    scale=inner
    if(low===Q.post||frame.samples!==count()){
      low=!Q.post
      frame.dispose()
      frame.samples=count();frame.resolveDepthBuffer=!low
      frame.depthTexture?.dispose()
      frame.depthTexture=low?null:new T.DepthTexture(1,1)
      uniforms.zbuffer.value=frame.depthTexture
    }
    const w=Math.round(renderer.domElement.width*scale),h=Math.round(renderer.domElement.height*scale)
    frame.setSize(w,h)
    const divisor=Q.name==='medium'?2.5:2
    soft.setSize(low?1:Math.ceil(w/divisor),low?1:Math.ceil(h/divisor))
    pixel.set(1/w,1/h)
  }
  // #qa only. Do not force a GPU sync or include shader compilation in
  // the normal render path. Read queries on later event-loop turns.
  let timer=null,queries=null,active=null,start=0,whole=false
  const px=new Uint8Array(4)
  function mark(name){
    if(!queries||whole&&name&&name!=='finish')return
    if(timer){
      if(active){
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        queries[name]=active
        active=null
      }
      if(name!=='finish'){
        active=gl.createQuery()
        gl.beginQuery(timer.TIME_ELAPSED_EXT,active)
      }
    }else{
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
      const t=performance.now()
      if(name)queries[name]=t-start
      start=t
    }
  }
  async function measurePasses(records){
    try{
      for(let i=0;i<200;i++){
        await new Promise(resolve=>setTimeout(resolve,4))
        if(gl.getParameter(timer.GPU_DISJOINT_EXT))throw Error('Disjoint GPU clock')
        if(Object.values(records).every(q=>gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))){
          return Object.fromEntries(Object.entries(records).map(([key,q])=>[key,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6]))
        }
      }
      throw Error('No GPU timing result')
    }finally{for(const q of Object.values(records))gl.deleteQuery(q)}
  }
  function render(scene,first,after){
    uniforms.nearZ.value=camera.near;uniforms.farZ.value=camera.far
    renderer.setRenderTarget(frame)
    const clear=renderer.autoClear
    if(first){first.render(camera);renderer.autoClear=false}
    try{renderer.render(scene,camera)}finally{renderer.autoClear=clear}
    renderer.setRenderTarget(null);mark('scene')
    after?.(frame,camera)
    compose()
  }
  function compose(){
    // Both triangles overwrite every pixel and never test depth.
    const clear=renderer.autoClear
    renderer.autoClear=false
    try{
      if(!low){
        renderer.setRenderTarget(soft);renderer.render(half,flat)
        renderer.setRenderTarget(null);mark('half')
      }
      renderer.render(low?simple:final,flat);mark('finish')
    }finally{renderer.autoClear=clear}
  }
  function inspect(draw,measure=false){
    if(measure){
      whole=measure==='whole'||measure==='post'
      timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
      queries={}
    }
    // Time a replay of just the post passes on a completed HDR image.
    // With a tile GPU, drawing the scene in the same command buffer can
    // otherwise charge its MSAA resolve to every subsequent timer.
    if(measure==='post'){mark();compose()}
    else draw()
    const result={timings:queries,hdr,samples:frame.samples,width:frame.width,height:frame.height,invalid:0}
    queries=null
    if(measure&&timer)return measurePasses(result.timings).then(timings=>({...result,timings}))
    if(hdr&&!measure){
      const pixels=new Uint16Array(frame.width*frame.height*4)
      renderer.readRenderTargetPixels(frame,0,0,frame.width,frame.height,pixels)
      for(let i=0;i<pixels.length;i++)if((pixels[i]&0x7c00)===0x7c00){
        if(!result.invalid)result.first={x:(i>>2)%frame.width,y:frame.height-1-Math.floor(i/4/frame.width),rgba:Array.from(pixels.subarray(i&~3,(i&~3)+4))}
        result.invalid++
      }
    }
    return result
  }
  return {render,warm,resize,mark,inspect}
}
