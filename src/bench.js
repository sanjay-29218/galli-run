// A test of the graphics chip that takes a few hundredths of a second, run while the game opens:
// milliseconds for a fixed piece of work (shading with texture reads, like the city's walls).
// The first pictures of the city are not a fair test, as shaders and models still arrive then.
const vertex=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`
const fragment=`#version 300 es
precision highp float;uniform sampler2D tex;uniform float seed;out vec4 colour;
void main(){
  vec2 p=gl_FragCoord.xy*.0137+seed;vec4 c=vec4(0.);
  for(int i=0;i<24;i++){vec4 t=texture(tex,p);p=p*1.21+t.xy*.37;c+=t*inversesqrt(1.+dot(p,p))+sin(p.xyxy)*.1;}
  colour=c*.1;
}`
export const SIDE=768
export function bench(gl,limit=25){
  const made=[]
  try{
    const program=gl.createProgram();made.push(()=>gl.deleteProgram(program))
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
    const tex=gl.createTexture(),out=gl.createTexture(),target=gl.createFramebuffer(),empty=gl.createVertexArray()
    made.push(()=>{gl.deleteTexture(tex);gl.deleteTexture(out);gl.deleteFramebuffer(target);gl.deleteVertexArray(empty)})
    const data=new Uint8Array(256*256*4);for(let i=0,s=7;i<data.length;i++){s=Math.imul(s,1664525)+1013904223>>>0;data[i]=s>>>24}
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,out);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,SIDE,SIDE)
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.generateMipmap(gl.TEXTURE_2D)
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,out,0)
    gl.bindVertexArray(empty);gl.useProgram(program)
    gl.disable(gl.DEPTH_TEST)
    // Blended, or a tile chip leaves out every pass that a later one covers.
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.disable(gl.CULL_FACE);gl.disable(gl.SCISSOR_TEST)
    const seed=gl.getUniformLocation(program,'seed'),px=new Uint8Array(4)
    const round=(size,n)=>{
      const t=performance.now();gl.viewport(0,0,size,size)
      for(let i=0;i<n;i++){gl.uniform1f(seed,i*.31);gl.drawArrays(gl.TRIANGLES,0,3)}
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
      return performance.now()-t
    }
    round(64,1) // links and wakes the chip
    // A very slow chip shows itself on a sixteenth of the work.
    const first=round(SIDE/4,2)
    if(first>12)return first*8
    // A resting chip runs slowly at first: the quickest round counts.
    // Rounds of a few milliseconds, as browsers round their clocks.
    const began=performance.now();let best=Infinity,n=2
    for(let i=0;i<14&&performance.now()-began<limit;i++){
      const ms=round(SIDE,n);best=Math.min(best,ms/n)
      if(ms<4&&n<64)n*=2
    }
    return Number.isFinite(best)?best:null
  }catch{return null}finally{gl.disable(gl.BLEND);for(const undo of made)undo()}
}
