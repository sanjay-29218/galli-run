// The town around the listener, on top of the beds and engines of sound.js: a television and a
// kitchen behind real walls, dogs that answer each other at night, pigeons, tin roofs, wet fields.
// `loop` keeps one looping clip (silent ones cost nothing), `shot` plays a single one.
import {acoustics} from './space.js'
const spot=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)}
const rnd=(a,b)=>a+Math.random()*(b-a)
export function street({loop,shot}){
  const rooms=[0,0,0,0,0]
  let window=null,kitchen=8,dogs=5,answer=null,birds=6,plates=5,wet=0,tried=0
  // Which side a place is on, and how far.
  let x0=0,z0=0,turn=0
  const far=p=>Math.hypot(p[0]-x0,p[1]-z0)
  const side=p=>((p[0]-x0)*Math.cos(turn)+(p[1]-z0)*Math.sin(turn))/Math.max(2,far(p))
  return {
    // For the echo of the street: the array of acoustics().
    room:(space,indoors)=>acoustics(space,indoors,rooms),
    update(dt,pos,yaw,space,outside,hour,night,rain,open,old,court,ride,crowd,speed,water){
      x0=pos[0];z0=pos[1];turn=yaw
      const evening=hour>=17.5&&hour<22.5,home=space.walls>.3&&!ride
      // Behind one lit window in a few there is a television. It stays where it is as one walks by.
      if(home&&evening&&space.wall&&(!window||far(window)>17)&&(tried-=dt)<=0){
        tried=1.1
        const [x,z]=space.wall
        window=spot(Math.round(x/19),Math.round(z/19))<.42?[x,z]:null
      }
      let tv=0,pan=0
      if(window&&evening){const d=far(window);pan=side(window)*.8;tv=d<17?.11*outside*(1-d/17)*(ride?.3:1):0}
      loop('television',tv,1,900,pan)
      if((kitchen-=dt)<=0){
        kitchen=rnd(14,38)
        const cooking=hour>=17.5&&hour<20.5||hour>=8&&hour<10
        if(home&&cooking&&space.wall){
          shot('cooker',.12*outside/(1+far(space.wall)*.07),side(space.wall)*.8,rnd(.93,1.05),1900)
        }
      }
      if((plates-=dt)<=0){
        plates=rnd(16,44)
        if(home&&hour>=19&&hour<21.5&&space.wall)shot('steelplates',.05*outside,side(space.wall)*.8,rnd(.9,1.12),2300)
      }
      // One dog begins; the others have an opinion, further away and on the other side.
      if((dogs-=dt)<=0){
        dogs=night>.6?rnd(9,26):60
        if(night>.6&&!ride){
          const pan=rnd(-1,1),near=rnd(.35,1)
          shot('bark'+(Math.random()*3|0),.1*near*outside,pan,rnd(.92,1.06),900+1700*near)
          answer=[rnd(1.1,2.6),-pan,1+Math.random()*3|0]
        }
      }
      if(answer&&(answer[0]-=dt)<=0){
        shot(answer[2]>1?'dogs':'bark'+(Math.random()*3|0),.055*outside,answer[1]+rnd(-.3,.3),rnd(.86,1),1000)
        if(--answer[2]>0)answer[0]=rnd(.7,2.4);else answer=null
      }
      // Pigeons live on squares and courts, and sleep at night.
      if((birds-=dt)<=0){
        birds=rnd(6,16)
        const square=space.width>18&&space.walls>.3&&(old||court)
        if(square&&night<.3&&rain<.4&&!ride){
          const pan=rnd(-1,1)
          shot('coo',.1*outside,pan,rnd(.94,1.05),4200)
          if(speed>4||crowd>.5&&Math.random()<.4)shot('flutter',.13*outside,pan*.6,rnd(.95,1.08),6000)
        }
      }
      loop('tinroof',rain>.15?rain*outside*(space.roofed?.13:old||open?.05:.085)*(ride?.4:1):0,1,space.roofed?5200:3300,.28)
      // The fields stay wet for a while, and that is when the frogs are happiest.
      wet=rain>.15?1:Math.max(0,wet-dt/240)
      const dusk=night>.35||hour<5.5||hour>=18.5
      loop('paddyfrogs',open||water>.4?wet*(dusk?.13:.035)*outside*(1-.45*rain)*(ride?.35:1):0,1,5200,-.22)
    }
  }
}
