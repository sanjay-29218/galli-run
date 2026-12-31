// Local metres, bow along +Z. A seated player's left is +X. These parts are
// made only when someone boards, using the same paint and fittings as the ghat.
import {kayak,pedalo,dinghy,frame,craft,rod,signs,dim} from '../places/lakeside-kit.js'
import {stroke,breeze} from './rules.js'

const {sin,cos,abs,PI}=Math
const origin=frame(0,0),black=0x252e34,white=0xf4f0df,red=0xf35021
const tube=(b,p,q,r,c,n=7)=>rod(b,[p[0],p[2]],p[1],[q[0],q[2]],q[1],r,c,50,r,n)

// Split foam with armholes, webbing, buckles and reflective patches. Origin
// at the hip. Kept apart from the boat so the jacket can follow the torso.
export function jacket(b){
  const {box}=craft(b,origin)
  function panel(side,y,u,d){
    const x=.198*u*(y>.43?1-(y-.43)*1.8:1)
    return [[x,side*(d-.054*u*u)+(side<0?-.012:.006)],y]
  }
  const rim=[-.98,-.68,-.14,.14,.68,.98]
  for(const s of signs){
    const front=s>0,col=front?red:0xef461c
    for(let i=1;i<rim.length;i++){
      const a=rim[i-1],e=rim[i]
      if(i===3&&front)continue
      for(const [y,h,d,c] of [[.07,.39,.171,col],[.39,.47,.171,col],[.47,.536,.159,col],
        [.145,.183,.179,black],[.303,.341,.179,black],[.402,.433,.18,white]]){
        if(i===3&&y>.39)continue
        const at=(x,t)=>panel(s,t,x,d)
        b.quad([at(a,y),at(e,y),at(e,h),at(a,h)],c,50)
      }
    }
    box(s*.104,-.003,.096,.29,.476,.074,red,50)
    box(s*.104,.08,.076,.066,.55,.005,white,50)
    box(s*.188,-.006,.022,.248,.066,.284,dim(red,.76),50)
    for(const h of [.145,.303]){
      box(s*.197,-.006,.016,.26,h,.038,black,50)
      box(s*.061,.18,.061,.018,h-.008,.054,black,50)
      box(s*.065,.193,.024,.009,h+.003,.032,0x626d6c,50)
    }
  }
  box(0,-.026,.343,.24,.064,.022,black,50)
  box(0,-.149,.3,.033,.412,.083,red,50)
  for(const h of [.145,.303])box(0,.179,.1,.019,h,.038,black,50)
}

function sitOnTop(b){
  kayak(b,[0,0],0,-.112,0x167eb5)
  const {box}=craft(b,origin)
  // Pale moulded coaming, a padded seat, foot rests and crossed deck cords.
  for(const s of signs){
    const lip=t=>[s*(.29*(1-abs(t)**2.4)+.01),.098+.059*abs(t)**2,1.5*t]
    for(let j=-7;j<7;j++)tube(b,lip(j/7),lip((j+1)/7),.017,white,5)
    for(const z of [-.78,-1.09])tube(b,[s*.15,.181,z],[-s*.13,.186,z-.147],.007,black,4)
    tube(b,[s*.09,.174,1.276],[s*.052,.178,1.38],.013,black)
    box(s*.133,.65,.118,.045,.151,.07,black,50)
    box(s*.18,-.337,.03,.055,.191,.212,black,50)
  }
  box(0,-.206,.386,.314,.177,.044,black,50)
  box(0,-.378,.365,.055,.2,.209,black,50)
  box(0,-.382,.326,.061,.353,.023,0x45859f,50)
  for(const [z,w] of [[.94,.133],[-.594,.096]]){
    b.drum(0,z,.155,w,.036,black,50,w,12)
    b.drum(0,z,.192,w*.76,.008,0x46606b,50,w*.76,12)
  }
}

// The spoon and the two grip points share a single rigid transform. The
// inside edge of the coloured blade is 82 cm from the middle of the shaft.
function paddle(b){
  tube(b,[-.87,0,0],[.87,0,0],.0155,black,10)
  for(const s of signs){
    const c=s>0?0xc2e532:0xff5229
    tube(b,[s*.274,0,0],[s*.406,0,0],.0195,0x46505a)
    tube(b,[s*.77,0,0],[s*.786,0,0],.041,black,9)
    const edge=[[.814,.017],[.865,.046],[1.078,.092],[1.187,.094],[1.242,.062],[1.251,.012]]
    const at=([l,w],k)=>[[s*l,.025*(1-k*k)*sin((l-.814)*7)],k*w]
    for(const k of signs)for(let i=1;i<edge.length;i++){
      const p=edge[i-1],q=edge[i]
      b.quad([at(p,k),at(q,k),at(q,0),at(p,0)],k===1?c:dim(c,.92),50)
    }
    tube(b,[s*.812,0,0],[s*1.092,0,.022],.009,dim(c,.82),5)
  }
}

function paddler(fixed){
  fixed(sitOnTop)
  const shaft=fixed(paddle)
  const seat={hip:[.303,-.18],lean:.105,elbow:.64,knee:.16,guard:true,grip:true,
    feet:[[.125,.263,.466],[-.125,.263,.466]]}
  return {seat,pose(r,dip){
    const {yaw,tilt,x,y,z,u,v,w}=stroke(r)
    shaft.position.set(x,y,z);shaft.rotation.set(0,yaw,tilt,'YXZ')
    seat.twist=.26*yaw
    seat.hands=[1,-1].map(s=>[x+s*.337*u,y+s*.337*v,z+s*.337*w,u,v,w])
    for(const s of signs)dip(s,x+s*1.24*u,y+s*1.24*v,z+s*1.24*w)
  }}
}

const gold=0xedb52d,steel=0xa3b1b4
const crankY=.315,crankZ=.777,throwR=.133
const wheelY=1.052,wheelZ=.576,rim=.15,rake=.29

function launch(b){
  pedalo(b,[0,0],0,3,true,0,true)
  const {box}=craft(b,origin)
  // A well between the floats. The shaft turns above the lower floor.
  box(0,.738,.69,.68,.11,.036,0x346b66,50)
  for(const s of signs){
    box(s*.405,.73,.337,.64,.24,.09,white,50)
    box(s*.308,.73,.04,.64,.134,.2,0x468379,50)
    for(const z of [-.715,.12]){
      box(s*.249,z,.473,.385,.49,.025,0xba4432,50)
      for(const h of [.586,.698,.81])box(0,z-.222-(h-.45)*.3,1.02,.029,h,.08,0xc95137,50)
    }
    // Blue cloth over four yellow uprights, lashings and the rolled lip.
    for(const z of [-.98,.855]){
      tube(b,[s*.535,.32,z],[s*.568,1.738,z],.022,gold)
      tube(b,[s*.568,1.738,z],[0,1.862,z],.019,gold)
      tube(b,[s*.57,1.61,z],[s*.57,1.747,z],.025,0x25436b)
    }
    tube(b,[s*.552,.763,-.978],[s*.552,.763,.859],.015,gold)
    tube(b,[s*.553,.762,.85],[s*.529,.34,1.05],.016,gold)
    tube(b,[s*.6,1.7,-1.052],[s*.6,1.7,.943],.027,0x184481)
    const edge=z=>[s*(.79-.27*(z/1.45)**4),.158+.13*(abs(z)/1.45)**3,z]
    for(let n=-4;n<4;n++)tube(b,edge(n*.3625),edge((n+1)*.3625),.018,white,5)
    for(const z of [-.83,.32,.81])box(edge(z)[0],z,.038,.125,.163,.044,black,50)
    // The column arches over the pedals, away from the knees.
    tube(b,[s*.338,.32,1],[s*.21,.883,.864],.019,steel)
    tube(b,[s*.21,.883,.864],[0,.965,.79],.025,steel)
    tube(b,[s*.44,.34,-1.02],[s*.155,.076,-1.172],.023,steel)
  }
  tube(b,[0,.95,.84],[0,wheelY,wheelZ],.034,black)
  const at=(u,v)=>[[u*.665,v*1.05-.059],1.882-.139*abs(u)-.024*sin(PI*u)**2-.019*(1-v*v)]
  for(let j=-4;j<4;j++)for(let k=-2;k<2;k++){
    const a=j/4,e=a+.25,t=k/2,h=t+.5
    b.quad([at(a,t),at(e,t),at(e,h),at(a,h)],j===-1||j===0?0x498ace:0x2660ad,50)
    if(k===-2||k===1){
      const t=k===-2?-1:1,p=at(a,t),q=at(e,t)
      b.quad([p,q,[q[0],q[1]-.06],[p[0],p[1]-.06]],0x194a90,50)
    }
  }
  // Grab rails and the pivot of the stern rudder.
  tube(b,[-.4,.344,1.025],[.4,.344,1.025],.018,steel)
  tube(b,[0,.263,-.98],[0,.266,-1.31],.029,steel)
}
function helm(b){
  const edge=a=>[rim*cos(a),rim*sin(a),0]
  for(let i=0;i<20;i++)tube(b,edge(i*PI/10),edge((i+1)*PI/10),.015,black)
  for(let i=0;i<3;i++)tube(b,[0,0,0],edge(2*PI*i/3-PI/2),.012,steel)
  tube(b,[0,0,-.024],[0,0,.054],.037,gold,10)
}
function pedalDrive(b){
  const {box}=craft(b,origin)
  tube(b,[-.34,0,0],[.34,0,0],.018,steel)
  for(const s of signs){
    box(.043*s,-s*throwR/2,.021,throwR+.025,-.014,.028,steel,50)
    tube(b,[.04*s,0,-s*throwR],[.212*s,0,-s*throwR],.012,steel)
  }
}
function blades(b){
  const {box}=craft(b,origin)
  tube(b,[-.216,0,0],[.216,0,0],.032,steel)
  for(const s of signs){
    box(0,s*.113,.232,.146,-.014,.028,0x468379,50)
    box(0,0,.232,.028,s*.113-.073,.146,0x468379,50)
    tube(b,[s*.083,0,-.17],[s*.083,0,.17],.012,steel)
    tube(b,[s*.083,-.17,0],[s*.083,.17,0],.012,steel)
  }
}
function fin(b){
  tube(b,[0,-.135,0],[0,.282,0],.023,steel)
  const {box}=craft(b,origin)
  box(0,-.075,.035,.2,-.19,.295,0x24534c,50)
  box(0,-.083,.04,.206,.092,.032,gold,50)
}
function pedaller(fixed){
  fixed(launch)
  const wheel=fixed(helm),crank=fixed(pedalDrive),paddles=fixed(blades),rudder=fixed(fin)
  const feet=signs.map(()=>fixed(b=>craft(b,origin).box(0,0,.139,.097,-.02,.027,black,50)))
  wheel.position.set(0,wheelY,wheelZ)
  crank.position.set(0,crankY,crankZ)
  paddles.position.set(0,.047,-1.1)
  rudder.position.set(0,0,-1.313)
  const seat={hip:[.61,.078],lean:.087,knee:.23,elbow:.51,guard:true,grip:true,feet:[],hands:[]}
  return {seat,pose(r,dip){
    const a=.69*r.helm,u=cos(a),v=sin(a),p=r.stroke
    wheel.rotation.set(rake,0,a)
    rudder.rotation.y=.54*r.helm
    crank.rotation.x=p;paddles.rotation.x=2*p
    for(let i=0;i<2;i++){
      const s=i?-1:1,d=s*rim*v
      const y=crankY+s*throwR*sin(p),z=crankZ-s*throwR*cos(p)
      feet[i].position.set(.133*s,y,z)
      seat.feet[i]=[.133*s,y+.102,z-.089]
      seat.hands[i]=[s*rim*u,wheelY+d*cos(rake),wheelZ+d*sin(rake),s*v,-s*u*cos(rake),-s*u*sin(rake)]
    }
    if(abs(r.v)>.16)dip(0,0,.047-.186*sin(2*p),-1.1+.186*cos(2*p))
  }}
}

const mast=.535,boomY=1.51,wood=0x976039
function sailboat(b){
  dinghy(b,[0,0],0,1,true,0,true,true)
  const {box}=craft(b,origin)
  // Floorboards, transom fitting, and the two shrouds well ahead of the helm.
  for(let i=-3;i<=3;i++)box(i*.126,-.08,.121,2.37-.052*i*i,.052,.032,0xac8051,50)
  box(0,-1.05,.56,.237,.245,.024,0x264874,50)
  box(0,-2.102,.132,.107,.38,.263,steel,50)
  for(const s of signs){
    tube(b,[s*.655,.35,.414],[0,4.02,.51],.006,steel,4)
    tube(b,[s*.655,.35,.414],[s*.627,.528,.419],.015,black)
    tube(b,[s*.325,.27,.68],[0,.82,mast],.02,wood)
  }
  tube(b,[0,.533,1.917],[0,4.021,.51],.006,steel,4)
  tube(b,[0,.13,.55],[0,.27,.548],.081,black)
  tube(b,[0,boomY-.094,mast],[0,boomY+.066,mast],.056,black)
  // Lead the mainsheet from the block to the sailor's left hand.
  tube(b,[.181,.292,.249],[.324,.386,-.083],.011,white)
  tube(b,[.324,.386,-.083],[.254,.683,-.567],.011,white)
  tube(b,[.254,.683,-.567],[.322,.385,-.66],.012,white)
  tube(b,[.322,.385,-.66],[.336,.09,-.72],.01,white)
  tube(b,[.181,.24,.249],[.181,.316,.249],.044,black)
  tube(b,[.324,.095,-.083],[.324,.386,-.083],.028,steel)
}
function boom(b){
  tube(b,[0,0,0],[0,.087,-2.27],.028,steel)
  tube(b,[0,.08,-2.138],[0,.087,-2.275],.035,black)
  for(let i=1;i<=5;i++)tube(b,[0,.016*i,-.42*i],[0,.072+.016*i,-.42*i],.007,white,4)
}
// The X coordinate is the draft of the sail. One mesh changes camber and
// switches sides with the boom. The tack, clew and head stay fast.
function canvas(b){
  const at=(u,v)=>{
    const depth=.34*sin(PI*u)*sin(PI*(.17+.83*v))*(1-v*.77)
    return [[depth,-.041-u*(2.13-2.055*v)],.064+3.38*v+.092*u*(1-v)]
  }
  const cut=[0,.068,.084,.23,.244,.378,.39,.54,.7,.842,.94,1]
  const colors=[0xc94129,white,gold,white,0xe86230,white,0xf2e7ce,white,0xf3e8d2,white,0xc94129]
  for(let j=0;j<colors.length;j++)for(let k=0;k<8;k++){
    const u=k/8,e=(k+1)/8,v=cut[j],h=cut[j+1]
    b.quad([at(u,v),at(e,v),at(e,h),at(u,h)],colors[j],50)
  }
  for(const t of [.068,.23,.39,.54,.7,.842])for(let k=5;k<8;k++){
    const p=at(k/8,t),q=at((k+1)/8,t)
    b.quad([p,q,[q[0],q[1]+.012],[p[0],p[1]+.012]].map(([[x,z],y])=>[[x+.003,z],y]),0xd4c5aa,50)
  }
}
function tiller(b){
  const knob=[-.426,.686,1.332]
  tube(b,[0,-.228,0],[0,.705,0],.028,steel)
  craft(b,origin).box(0,-.046,.049,.131,-.247,.594,0x2f6085,50)
  // The extension runs below the elbow, then rises to meet the right palm.
  tube(b,[0,.694,0],[-.47,.47,.687],.028,wood)
  tube(b,[-.47,.47,.687],[-.483,.464,1.167],.026,wood)
  tube(b,[-.483,.464,1.167],knob,.025,wood)
  tube(b,knob,[-.239,.686,1.428],.023,black)
}
function sailor(fixed){
  fixed(sailboat)
  const spar=fixed(boom),cloth=fixed(canvas),helm=fixed(tiller)
  const sheet=fixed(b=>tube(b,[0,0,0],[0,1,0],.009,white,5))
  const flag=fixed(b=>b.quad([[[0,0],0],[[0,.477],-.061],[[0,.49],-.081],[[0,0],-.178]],red,50))
  flag.position.set(0,5.097,.5)
  spar.position.set(0,boomY,mast);cloth.position.copy(spar.position)
  helm.position.set(0,0,-2.134)
  sheet.position.set(.181,.306,.249)
  const seat={hip:[.364,-1.035],lean:.074,elbow:.71,knee:.17,guard:true,grip:true,
    feet:[[.163,.185,-.432],[-.163,.185,-.432]],hands:[[.254,.683,-.567,.206,-.91,-.36]]}
  return {seat,pose(r){
    const trim=r.boom??0,angle=r.heading-breeze
    flag.rotation.y=angle
    spar.rotation.y=cloth.rotation.y=-trim
    cloth.scale.x=(trim<0?-1:1)*(.055+.945*(r.fill??0))
    // The block is fixed on the thwart, the upper end moves with the spar.
    const u=.652*sin(trim)-.181,v=mast-.652*cos(trim)-.249,h=boomY+.025-.306
    sheet.rotation.set(Math.atan2(Math.hypot(u,v),h),Math.atan2(u,v),0,'YXZ')
    sheet.scale.y=Math.hypot(u,v,h)
    const a=.149*r.helm,c=cos(a),s=sin(a)
    helm.rotation.y=a
    seat.hands[1]=[-.332*c+1.38*s,.686,-2.134+.332*s+1.38*c,.89*c+.456*s,0,.456*c-.89*s]
    seat.twist=-.084+.143*r.helm
  }}
}

export const models={kayak:paddler,pedalo:pedaller,dinghy:sailor}
