import {mirror} from './characters/mirror.js'
import * as T from 'three'
import {hero,heroes} from './people.js'

// The GLBs are templates. The skinned meshes belong to a particular runner,
// while the bag, bikes and their textures are also used in the streets.
export function cast(people,models,lit,renderer,initialId){
  // While the title is up there is no visible body and no skin to warm.
  let player={id:initialId,root:new T.Group(),pose:()=>{},release(){}}
  function make(id,light){
    const choice=heroes.find(h=>h.id===id)??heroes[0],root=new T.Group()
    // A mirror or a portrait has no vehicles. Keep the fine model live as it arrives.
    const detail=choice.id+'Detail'
    const assets=light===lit?models:{[choice.id]:models[choice.id],bag:models.bag,[choice.animation]:models[choice.animation],
      get [detail](){return models[detail]}}
    const pose=hero(root,assets,light,choice.animation,choice.id)
    function release(){
      root.removeFromParent()
      pose.kit.undress()
      const resources=new Set()
      root.traverse(o=>{
        if(!o.isMesh)return
        resources.add(o.material)
        if(o.skeleton)resources.add(o.skeleton)
        if(o.userData.personal)resources.add(o.geometry)
        if(o.userData.ownMap&&o.material.map)resources.add(o.material.map)
      })
      // No shared textures, GLB buffers, wardrobe cuts or bike meshes.
      for(const item of resources)item.dispose()
    }
    return {id:choice.id,pose,root,release}
  }
  function setHero(id){
    if(player.id===id&&player.pose.kit)return
    const next=make(id,lit)
    player?.release();people.add(next.root);player=next
  }
  if(models[initialId??heroes[0].id])setHero(initialId??heroes[0].id)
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
      target.dispose();actor.release()
    }
  }
  return {setHero,portrait,mirror:(id,canvas)=>mirror(renderer,lit,make,id,canvas),warmBikes:()=>player.pose.warmBikes?.(),get id(){return player.id},get pose(){return player.pose},get root(){return player.root}}
}
