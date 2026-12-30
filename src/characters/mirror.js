import * as T from 'three'
import {rise} from '../terrain.js'

// One isolated turntable in the existing context. The street can render
// between reads. Never start a second read while the first is in flight.
export function mirror(renderer,lit,make,id,canvas){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,.8,.03,8)
  const sun=new T.Vector3(-.5,.62,.8).normalize(),clear=new T.Matrix4().makeTranslation(20,20,20)
  const actor=make(id,{...lit,night:{value:0},sunDir:{value:sun},solarDir:{value:sun},sunPower:{value:1},
    direct:{value:new T.Color(1.04,.94,.81)},bounce:{value:new T.Color(.56,.56,.58)},shadowMatrix:{value:clear},wideMatrix:{value:clear},
    skyTop:{value:new T.Color(.68,.8,.97)},evening:{value:new T.Vector4()},damp:{value:0},beamCount:{value:0}})
  const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const target=new T.WebGLRenderTarget(w,h,{colorSpace:T.SRGBColorSpace,samples:4})
  const pixels=new Uint8Array(w*h*4),pic=new ImageData(w,h),point=new T.Vector3()
  scene.add(actor.root,new T.HemisphereLight(0xfff7ed,0x879aae,.76))
  scene.background=new T.Color(0xc7b598)
  const pose=actor.pose
  let pending=false,dirty,closed=false
  function release(){actor.release();target.dispose()}
  async function draw(){
    if(pending||closed)return
    pending=true
    try{
      while(dirty&&!closed){
        const {angle,face,code,wear}=dirty
        dirty=null
        pose.kit.customise(code);pose.kit.wear(wear,true)
        pose([0,0],0,Math.PI,0,0,null,Math.PI)
        if(face){pose.kit.head.getWorldPosition(point);point.y+=.078}
        else point.set(0,id==='heroHood'?.88:.93,0)
        point.y+=rise(0,0)
        const distance=face?.88:4.14
        camera.position.set(Math.sin(angle)*distance,face?.046:.21,Math.cos(angle)*distance).add(point)
        camera.lookAt(point)
        const old=renderer.getRenderTarget()
        renderer.setRenderTarget(target)
        try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(old)}
        await renderer.readRenderTargetPixelsAsync(target,0,0,w,h,pixels)
        if(closed)return
        for(let y=0;y<h;y++)pic.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4)
        ctx.putImageData(pic,0,0)
        canvas.dataset.framing=face?'face':'body'
        canvas.dataset.style=code
      }
    }finally{pending=false;if(closed)release()}
  }
  return {paint(options){dirty=options;return draw()},close(){closed=true;if(!pending)release()}}
}
