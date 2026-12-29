// Runs in the page before the game: for every picture that took over 70 ms, how long the
// driver was busy with which call and how long the page's own script ran.
export function watchFrames(){
  const spent={},P=WebGL2RenderingContext.prototype,long=window.__long=[]
  const names=['texImage2D','texSubImage2D','texImage3D','texSubImage3D','texStorage2D','texStorage3D','generateMipmap','bufferData','bufferSubData','compileShader','linkProgram','getProgramParameter','getProgramInfoLog','getActiveUniform','getUniformLocation','useProgram','readPixels','clientWaitSync','fenceSync','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','deleteTexture','deleteBuffer','flush','finish','renderbufferStorageMultisample','blitFramebuffer','getParameter','getError']
  for(const name of names){
    const f=P[name];if(!f)continue
    P[name]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{spent[name]=(spent[name]??0)+performance.now()-t}}
  }
  const raf=window.requestAnimationFrame.bind(window)
  let last=0,script=0,heap=0
  window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now();try{cb(t)}finally{script+=performance.now()-s}})
  const tick=t=>{
    const h=performance.memory?.usedJSHeapSize??0
    if(last&&t-last>70)long.push({at:t,ms:Math.round(t-last),script:Math.round(script),freed:Math.round(Math.max(0,heap-h)/1048576),gl:Object.fromEntries(Object.entries(spent).filter(e=>e[1]>2).map(([k,v])=>[k,Math.round(v)]))})
    if(long.length>200)long.shift()
    last=t;script=0;heap=h;for(const k in spent)delete spent[k]
    raf(tick)
  }
  raf(tick)
}
