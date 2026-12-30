import {hospitals} from './health-places.js'

export function health(){
  let hp=100,quiet=0,down=0
  return {
    get hp(){return Math.ceil(hp)},get down(){return down},
    hurt(amount){
      if(!hp||amount<=0)return false
      hp=Math.max(0,hp-amount);quiet=0
      if(!hp)down=3.6
      return true
    },
    heal(amount){if(hp)hp=Math.min(100,hp+amount)},
    reset(){hp=100;quiet=down=0},
    tick(dt){
      if(down){
        down=Math.max(0,down-dt)
        if(!down){this.reset();return true}
      }else if(hp<100){
        quiet+=dt
        hp=Math.min(100,hp+4*Math.max(0,Math.min(dt,quiet-7)))
      }
      return false
    }
  }
}
export const fallDamage=speed=>Math.max(0,Math.round((speed-8)*5))
export function recovery([x,z],places){
  let best,d=/*city*/globalThis.POKHARA?Infinity:/*end*/1500
  for(const [a,b,name] of hospitals){
    const r=Math.hypot(a-x,b-z)
    if(r<d){best={at:[a,b],name};d=r}
  }
  if(best)return best
  d=Infinity
  for(const {name,stops} of places)for(const [a,b] of stops){
    const r=Math.hypot(a-x,b-z)
    if(r<d){best={at:[a,b],name};d=r}
  }
  return best
}
