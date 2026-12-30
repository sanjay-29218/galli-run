// Chamero Gupha: a narrower stair into a low dark hall whose ceiling is hung with bats.
// After https://commons.wikimedia.org/wiki/Category:Bat_Cave,_Pokhara
import {rockMouth} from '../mouth.js'
import {random} from '../rock.js'
const LEAF=0x17120f
export const bat=rockMouth({
  key:'bat',name:'Bat Cave',ne:'चमेरे गुफा',toe:[712,-6425.2],yaw:Math.PI-.09,w:2.5,drop:3.9,seed:23,tone:0xc6bfb2,tall:2.45,
  hall:[[-.7,0,0,1.6,2.75],[2,0,.1,1.6,2.6],[6,.4,1.0,2.5,3.2],[11,1.4,2.2,4.6,4.6],[16,2.4,2.9,5.0,5.2],[21,2.2,2.9,3.6,4.2],[25.5,.8,2.7,1.7,2.6],[30,-.4,2.6,2.3,3]],
  lamps:[[3,-.8,2,1.0],[8,2.2,1.0,1.1],[12.6,-1.8,.4,1.35],[17.5,5.4,0,1.35,0xffd29a],[21.5,-.2,-.4,1.1],[27,1.1,-.8,1.1]],
  gate(b,f,w){
    for(const s of [-1,1])b.lathe(...f(s*(w/2+.55),0),[[.3,0],[.3,.3],[.2,.36],[.19,2.3],[.3,2.42],[.3,2.55]],0xb8b0a0,53,12,1)
    b.box(...f(0,0),w+1.9,.34,2.55,.6,0x3a3431,f.a,49,49)
    for(const v of [-.17,.17])b.quad([[f(-w/2-.95,v),3.15],[f(w/2+.95,v),3.15],[f(0,v),3.6],[f(0,v),3.6]],0x3a3431,49)
    for(const s of [-1,1])b.quad([[f(s*(w/2+1.2),.6),3.1],[f(0,.6),3.65],[f(0,-.6),3.65],[f(s*(w/2+1.2),-.6),3.1]],0x7c8a8f,56,3,1)
  },
  boards:(F,face)=>[
    {at:F(-1.49,0),y:2.59,w:3.7,h:.52,yaw:face,bg:'#3a3431',lines:[['चमेरे गुफा   BAT CAVE',.62,'#ffd76a']]},
    {at:F(-.9,3.1),y:.8,w:1.4,h:.95,yaw:face,bg:'#ffd76a',edge:'#3a3431',lines:[['SILENCE',.24,'#3a3431'],['Bats are sleeping',.17,'#3a3431'],['कृपया हल्ला नगर्नुहोस्',.17,'#7a2f22']]}
  ],
  trees:F=>[[...F(6,-5.6),'bamboo',1,0],[...F(11.5,4),'pipal',.95,0],[...F(12,-3),'shrub',1.5,0],[...F(3,3.4),'shrub',1.1,0],[...F(13.4,.6),'bamboo',.9,0]],
  extra:{drip:26,*draw(b,H,cave){
    // Folded wings: a dark drop with two ears, hung in clusters from the vault.
    for(let i=0;i<150;i++){
      const r=n=>random(i*7+5,n),k=Math.floor(cave.st.length*(.26+.5*((Math.floor(i/15)*.37+r(1)*.09)%1))),a=1.571+(((i/15|0)%5)-2)*.27+(r(2)-.5)*.35,p=cave.point(k,a),s=.13+.06*r(3),y=cave.to(p[0],p[2],p[1])-.02,t=r(4)*6.28,C=Math.cos(t)*s,S=Math.sin(t)*s
      b.lathe(p[0],p[2],[[0,y-1.75*s],[.24*s,y-1.6*s],[.42*s,y-1.05*s],[.36*s,y-.4*s],[.05*s,y+.1]],LEAF,50,5,1)
      b.quad([[[p[0]-C*.55,p[2]-S*.55],y-1.15*s],[[p[0]+C*.55,p[2]+S*.55],y-1.15*s],[[p[0]+C*.2,p[2]+S*.2],y-.05],[[p[0]-C*.2,p[2]-S*.2],y-.05]],0x2a2019,50)
      if(i%50===49)yield
    }
  }}
})
