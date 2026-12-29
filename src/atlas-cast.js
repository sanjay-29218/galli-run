import * as T from 'three'
import {hero,heroes} from './people.js'

// The GLBs are templates. The skinned meshes belong to a particular runner,
// while the bag, bikes and their textures are also used in the streets.
export function cast(people,models,lit,renderer,initialId){
  let player
  function make(id,light){
    const choice=heroes.find(h=>h.id===id)??heroes[0],root=new T.Group()
    const pose=hero(root,models,light,choice.animation,choice.id)
    function release(shared=false){
      root.removeFromParent()
      const resources=new Set()
      root.traverse(o=>{
        if(!o.isMesh)return
        resources.add(o.material)
        if(o.isSkinnedMesh){
          resources.add(o.skeleton)
          if(!shared)resources.add(o.geometry)
        }
      })
      if(!shared)models[choice.id].scene.traverse(o=>{
        if(o.isMesh)for(const v of Object.values(o.material))if(v?.isTexture)resources.add(v)
      })
      for(const item of resources)item.dispose()
    }
    return {id:choice.id,pose,root,release}
  }
  function setHero(id){
    if(player?.id===id)return
    const next=make(id,lit)
    player?.release();people.add(next.root);player=next
  }
  setHero(initialId??heroes[0].id)
  // Print each portrait once in the game's GL context, independently of
  // the street's hour, weather and the placement of its shadow maps.
  async function portrait(id){
    const n=192,scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.05,6)
    const sun=new T.Vector3(-.56,.64,.8).normalize()
    const actor=make(id,{...lit,night:{value:0},sunDir:{value:sun},solarDir:{value:sun},
      sunPower:{value:0},direct:{value:new T.Color(1.02,.91,.76)},bounce:{value:new T.Color(.64,.61,.58)},
      skyTop:{value:new T.Color(.68,.8,.97)},beamCount:{value:0}})
    const target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace,samples:4})
    const old=renderer.getRenderTarget()
    try{
      scene.background=new T.Color(0xceb88d)
      scene.add(actor.root,new T.HemisphereLight(0xfff7ed,0x879aae,1))
      const angle=Math.PI+.23
      actor.pose([0,0],0,angle,0,.14,null,angle)
      const head=actor.root.getObjectByName('Bip01_Head').getWorldPosition(new T.Vector3())
      camera.position.set(0,head.y+.035,1.37);camera.lookAt(0,head.y-.11,0)
      renderer.setRenderTarget(target)
      try{renderer.render(scene,camera)}finally{renderer.setRenderTarget(old)}
      const pixels=new Uint8Array(n*n*4)
      // Do not stall the pause menu on the entire street draw queued before
      // this thumbnail. Release the target only once the read has completed.
      await renderer.readRenderTargetPixelsAsync(target,0,0,n,n,pixels)
      const pic=new ImageData(n,n)
      for(let y=0;y<n;y++)pic.data.set(pixels.subarray(y*n*4,(y+1)*n*4),(n-1-y)*n*4)
      return pic
    }finally{
      target.dispose();actor.release(actor.id===player.id)
    }
  }
  return {setHero,portrait,warmBikes:()=>player.pose.warmBikes?.(),get id(){return player.id},get pose(){return player.pose},get root(){return player.root}}
}
