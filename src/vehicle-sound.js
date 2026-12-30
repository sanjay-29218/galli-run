import {gearbox,exhaust} from './powertrain.js'
import {rnd,clamp} from './bank.js'

// Close sounds share the street's early reflections. Changing camera alters
// the levels and low passes on the existing sources, without restarting them.
export function roadMix(voice,shot,phone){
  const step=gearbox()
  let previous,rolling=0,locked=false,slide=false,cooldown=0,bump=0,slope=0
  return function drive({dt,kind,key,clips,v,top,load,up,down,age,inside,ground,wet,braking,handbrake,skid,gear,grade}){
    if(!kind&&previous===kind)return
    if(previous!==kind){
      previous=kind;rolling=cooldown=bump=0;slide=locked=false;slope=grade
    }
    const s=step(kind,key,v,top,load,up,dt,gear)
    const {m,torque,steady}=s,cycle=key==='cycle',tempo=kind==='tempo'
    const car=tempo||m?.cyl>1
    const cabin=inside?(car?.62:.82):1
    const fast=clamp(v/top),moving=clamp(v/4),loose=ground==='grass'||ground==='dirt'
    const wind=kind?(car?.066:cycle?.089:.098)*clamp(v/22)*(.91+.09*Math.sin(age*1.3)):0
    voice('roadWind',wind>.003?'air':null,wind*cabin,.9,360+38*v)
    const rollingGain=(cycle?.054:.092)+.019*fast+.027*wet
    voice('tyre',kind&&v>.25?(ground==='stone'?'pave':ground==='asphalt'?'road':'rough'):null,
      rollingGain*moving*cabin,.81+.38*fast,(500+v*83)*cabin)
    voice('spray',!phone&&kind&&wet*moving>.1?'streetRain':null,.068*wet*moving*cabin,.89+.2*fast,3200*cabin,.2)
    const coast=load<.1||down>.4
    voice('chain',cycle&&v>.1?'chain':null,moving*(.046+.14*torque)*(kind==='rickshaw'?1.23:1),.81+.37*fast,coast?1550:2600,-.18)
    voice('pawl',cycle&&coast&&v>.5?'freewheel':null,.074*moving,.3+.87*fast,2550,.14)

    const electric=key==='electric'
    // The field scooter's inverter peaks near 7.8 kHz. Keep that take
    // low behind a broader winding and bearing sound, even with no pack.
    const hum=clamp(v/2)*cabin*(.036+.157*torque)*(tempo?1.15:1)
    voice('electric',electric&&v>.1?'coil':null,hum,(tempo?.8:.85)+fast*(tempo?.24:.34),inside?810:1440)
    voice('bearing',!phone&&electric&&v>.1?'tempo':null,.24*hum,.8+.35*fast,1800)
    voice('inverter',!phone&&electric&&v>.1?'motorWhir':null,.19*hum,.81+.38*fast,1330,.15)

    if(m){
      const {change,power,rev,overrun,boost}=s
      const starter=car?Math.max(clamp(v/2),clamp((age-.38)/.82)):1
      const level=cabin*starter*power*(car?m.diesel?.91:.84:1.21)
      const gain=level*(.079+.18*torque+.044*overrun+.031*rev-.041*steady)
      const hz=(inside?880:1440)+(inside?620:1160)*torque
      exhaust(s,key,voice,gain,hz)
      // The actual engine's inlet chatter rides over the tuned exhaust.
      // Slightly different, slowly drifting periods hide repeat points.
      const mix=clamp(rev*1.25+.09*torque)
      const air=level*(.086+.087*torque+.025*overrun-.048*steady)
      const pitch=.82+.35*rev+.013*Math.sin(age*2.48)
      if(phone){
        voice('intake',clips[mix>.5?1:0],air,pitch,hz,.1)
      }else{
        voice('intake',mix<.995?clips[0]:null,air*Math.sqrt(1-mix),.88+.3*rev,hz,.1)
        voice('pull',mix>.005?clips[1]:null,air*Math.sqrt(mix),pitch,hz,.14)
      }
      if(change)shot('shift',.098*cabin,-.12,rnd(.93,1.04),0,0,2100)
      const turbo=!phone&&m.diesel&&boost>.06
      voice('boost',turbo?'spool':null,.041*cabin*boost,.81+boost*.38,hz,.18)
      voice('gears',!phone&&m.diesel&&v>1?'mesh':null,.013*rev*(torque+overrun)*cabin,.8+.4*rev,1400,-.13)
    }else{
      for(const k of ['exhaust00','exhaust01','exhaust10','exhaust11','intake','pull','boost','gears'])voice(k,null)
    }
    if(!kind)return
    if(handbrake&&!locked&&car)shot('ratchet',.18,-.09)
    locked=handbrake
    // Braking alone does not imply locked wheels. Require actual slip,
    // with a lower threshold on an intentional handbrake slide.
    cooldown-=dt;bump-=dt
    if(!slide&&cooldown<=0&&v>5&&skid>(handbrake?.39:.74)){
      shot(loose?'gravel':'skid',(.12+.13*skid)*cabin,0,.84,0,0,2350)
      slide=true;cooldown=1.3
    }
    if(skid<.2)slide=false
    if(braking&&!cycle&&rolling>5&&v<2.3&&v>.45){
      shot('brakes',.073*cabin,0,.91,0,0,1650)
      rolling=4
    }
    if(v<.4&&rolling>2&&key==='truck')shot('airBrake',.16*cabin,.1,rnd(.94,1.03),0,0,4300)
    rolling=v<.4?0:Math.max(rolling,v)
    const shock=Math.abs(grade-slope)*v
    slope=grade
    if(bump<=0&&shock>.39&&v>2){
      shot('spring',cabin*Math.min(.26,.09+.07*shock),rnd(-.24,.24))
      bump=.36
    }
  }
}
