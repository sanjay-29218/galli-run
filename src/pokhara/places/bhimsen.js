// Bhimsen's temple in the middle of the junction it gives its name to: two tiled roofs over
// brick on a stepped stone base. The merchants' god of trade.
import {site,frame,rect} from './site.js'
import {rings} from './rings.js'
import {letters} from '../letters.js'
import {pagoda,lampStand} from '../../places/devotion.js'
import {statue} from '../../statues.js'
import {festoon} from '../../places/pashupatinath-craft.js'
const at=[1603.1,-2352.3],a=-Math.PI/2-.1,F=Object.assign(frame(at,a),{a}),foot=[1603.1,-2352.3]
function draw(b,near){
  // The lowest course follows the slope of the street, so it reaches down.
  b.box(...foot,6.7,6.7,-.5,.72,0xb7b4aa,a,53,54)
  const o={tiers:[[1.82,2.55,3.15,1.55],[1.05,1.35,2.05,1.5]],plinth:[[1.15,.3],[.8,.3],[.42,.3]],door:0,open:true,fringe:0xb52a22,brick:0xc7705a}
  const g=pagoda(b,...at,a,.22,o,near);while(!g.next().done);
  for(let i=0;i<4;i++)b.box(...F(0,3.55-i*.27),1.7,.29,-.3,.3+.22+.225*(i+1),0xc9c5bb,a,53,54)
  if(!near)return
  for(const s of [-1,1]){
    statue(b,s<0?'singha':'singhini',F(s*1.42,2.8),.52,a,.62,0xb5b0a4,53,1)
    b.box(...F(s*2.9,2.9),.2,.2,.1,2.3,0x8a644b,a,27)
    lampStand(b,F(s*.95,2.35),1.12,.9,[])
  }
  b.beam(F(-3.05,2.9),F(3.05,2.9),2.46,2.46,.16,0x8a644b,28)
  for(let i=0;i<7;i++){const p=F(-2.4+i*.8,2.9),r=i===3?.2:.12,y=i===3?1.72:1.95;b.box(...p,.015,.015,y+r*1.4,2.3-y-r*1.4,0x3a3836,a,56);b.lathe(...p,[[r*.95,y],[r,y+r*.15],[r*.7,y+r*.4],[r*.5,y+r*1.1],[0,y+r*1.5]],0xd6a356,56,9,.4)}
  b.box(...F(0,1.96),2.5,.05,3.02,.34,0x6b2119,a,50);letters(b,'bhimsen',(x,y)=>[F(x,1.995),3.1+y],.24,0xf4dca0)
  festoon(b,t=>F(-1.6+3.2*t,2.06),2.98,1,.4,0xf08a1c,.11)
  // Brass lanterns under the eave and butter lamps on the top step.
  for(const [u,v] of [[-1.55,2.5],[1.55,2.5],[-2.5,-1.55],[-2.5,1.55],[2.5,-1.55],[-1.4,-2.5],[1.4,-2.5]]){const q=F(u,v);b.beam(q,q,2.2,2.75,.018,0x34322f,56);b.blob(...q,2.05,.065,.1,.065,0xffb45e,89,7);b.lathe(...q,[[.11,2.15],[.04,2.25]],0xd6a356,56,8)}
  for(let i=0;i<6;i++){const p=F(-.62+i*.25,2.32);b.drum(...p,1.12,.04,.04,0xb07a35,56,.06,6);b.blob(...p,1.2,.016,.04,.016,0xffc36a,89,4)}
  // Vermilion and marigolds on the sill, an iron rail for butter lamps.
  for(let i=0;i<9;i++)b.blob(...F(-.8+i*.2,1.98),1.17,.06,.035,.06,[0xf08a1c,0xf4c22e,0xc3341f][i%3],50,5)
  b.box(...F(2.45,.2),.22,3,.95,.05,0x34322f,a,56);for(const v of [-1.1,1.5])b.box(...F(2.45,v),.05,.05,.3,.66,0x34322f,a,56)
  for(let i=0;i<10;i++){const p=F(2.45,-1.05+i*.28);b.drum(...p,1,.045,.05,0xb07a35,56,.075,6);if(i%3)b.blob(...p,1.09,.016,.04,.016,0xffc36a,89,4)}
}
export const bhimsen=site('Bhimsen Mandir','भीमसेन मन्दिर',at,11,[1610.4,-2342.5,'Bhimsen Tole'],draw,{ids:[420509986],solids:[rect(foot,6.4,6.4,a)],
  visitors:[{x:1608.6,z:-2350.4,yaw:-1.5,type:'offer'},{x:1609.4,z:-2347.2,yaw:.6,type:'talk'},{x:1610.1,z:-2346.2,yaw:-2.5,type:'talk'}]})
