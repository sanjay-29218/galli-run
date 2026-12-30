// What people at a festival wear and carry on top of the avatar's clothes, modelled in code and
// hung on its bones. Every part is written in metres as it sits in one pose of an adult; the
// bone's matrix in that pose takes it back into the avatar's own space.
const TAU=Math.PI*2
export function costumes(name,cast,T){
  const pos=[],nor=[],col=[],idx=[],wei=[],size=cast.size,c=new T.Color(),v=new T.Vector3(),n=new T.Vector3()
  let bones=[],inv=[],weigh=null
  // Bones to hang on, and the pose in which the coordinates are meant.
  function on(list,pose='stand',weights=null){
    bones=[].concat(list).map(b=>cast.bones.indexOf(b));weigh=weights
    const row=cast.first[pose]??cast.first.stand
    inv=bones.map(b=>new T.Matrix4().copy(cast.matrix(b,row)).invert())
  }
  function vert(x,y,z,a,b,d,shade=1){
    const w=weigh?weigh(x,y,z):[1]
    v.set(0,0,0);n.set(0,0,0);let best=0
    for(let i=1;i<w.length;i++)if(w[i]>w[best])best=i
    // One bone gives the place, the weights then share the movement.
    v.set(x,y,z).applyMatrix4(inv[best]);n.set(a,b,d).transformDirection(inv[best])
    pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);col.push(c.r*shade,c.g*shade,c.b*shade)
    for(let i=0;i<4;i++){idx.push(w[i]?bones[i]:0);wei.push(w[i]??0)}
  }
  // A three.js shape, turned and put in place.
  function add(geometry,colour,{at=[0,0,0],turn=[0,0,0],scale=[1,1,1],shade}={}){
    const g=geometry.index?geometry.toNonIndexed():geometry
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at).multiplyScalar(size),new T.Quaternion().setFromEuler(new T.Euler(...turn)),new T.Vector3(...scale).multiplyScalar(size)))
    const p=g.attributes.position,m=g.attributes.normal;c.set(colour)
    for(let i=0;i<p.count;i++)vert(p.getX(i),p.getY(i),p.getZ(i),m.getX(i),m.getY(i),m.getZ(i),shade?shade(p.getX(i),p.getY(i),p.getZ(i)):1)
    geometry.dispose();g.dispose()
  }
  const cyl=(a,b,h,s=14,open=false)=>new T.CylinderGeometry(a,b,h,s,1,open),ball=(r,s=12)=>new T.SphereGeometry(r,s,Math.ceil(s*.7)),box=(x,y,z)=>new T.BoxGeometry(x,y,z)
  const tube=(pts,r,s=6,k=20,closed=false)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed),k,r,s,closed)
  const ring=(r,t,s=20)=>new T.TorusGeometry(r,t,6,s)
  const lathe=(p,s=20)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),s)
  // A skirt or robe: rings from waist to hem, swinging with both legs.
  function skirt(rows,colour,{trim,folds=9,fold=.014,front=1}={}){
    const L=['Pelvis','L_Thigh','R_Thigh'];on(L,'stand',(x,y)=>{
      const down=Math.min(1,Math.max(0,(.92*size-y)/(.34*size))),side=Math.min(1,Math.max(0,.5+x/(.2*size)))
      return [1-down*.82,down*.82*side,down*.82*(1-side)]
    })
    const s=30
    for(let j=1;j<rows.length;j++)for(let i=0;i<s;i++){
      const P=(i,j)=>{const a=TAU*i/s,[y,rx,rz]=rows[j],f=1+fold/rx*Math.sin(folds*a)*(j/rows.length);return [Math.sin(a)*rx*f*size,y*size,(Math.cos(a)*rz*f*front+.005)*size,Math.sin(a),.12,Math.cos(a),.8+.2*Math.sin(folds*a+.6)]}
      c.set(trim&&j===rows.length-1?trim:colour)
      for(const [u,w] of [[i,j-1],[i,j],[i+1,j],[i,j-1],[i+1,j],[i+1,j-1]])vert(...P(u,w))
    }
  }
  const crown=cast.crown/size,[hx,hz]=(cast.face??[0,.02]).map(q=>q/size)
  // Hats: the origin sits at the top of the forehead line.
  const hat=(g,colour,y,opt={})=>add(g,colour,{...opt,at:[hx+(opt.at?.[0]??0),crown+y,hz+(opt.at?.[2]??0)]})
  const drum=(r,half,cloth,skin=0xe9dcc3)=>{
    add(cyl(r,r,half*2,18),cloth,{at:[0,1.0,.33],turn:[0,0,Math.PI/2]})
    for(const s of [-1,1]){add(cyl(r*1.03,r*1.03,.025,18),0xb9893e,{at:[s*half,1.0,.33],turn:[0,0,Math.PI/2]});add(cyl(r*.96,r*.96,.01,18),skin,{at:[s*(half+.014),1.0,.33],turn:[0,0,Math.PI/2]})}
    add(tube([[-half*.8,1.02,.3],[-.17,1.36,.13],[-.05,1.49,-.05],[.13,1.35,-.13],[.19,1.1,.1],[half*.8,1.02,.3]],.012,5,22),0x5a2a1c)
  }
  const make={
    bandcap(){
      on('Head');hat(cyl(.118,.108,.07,18),0x9c1420,-.045,{scale:[1,1,1.14]});hat(cyl(.13,.118,.025,18),0xa81a26,0,{scale:[1,1,1.14]})
      hat(cyl(.111,.109,.02,18),0xe8c96a,-.066,{scale:[1,1,1.14]});hat(cyl(.1,.1,.008,14),0x14110f,-.082,{at:[0,0,.085],turn:[.2,0,0],scale:[1,1,.7]});hat(ball(.018,8),0xe8b84a,-.035,{at:[0,0,.128]})
    },
    // Gold braid, epaulettes and a white cross belt on the red jacket.
    braid(){
      on('Spine2');for(const s of [-1,1]){add(box(.09,.022,.11),0xe3b64e,{at:[s*.165,1.455,-.02],turn:[0,0,-s*.22]});add(box(.018,.05,.1),0xd9a63f,{at:[s*.21,1.425,-.02]})}
      for(let i=0;i<4;i++)add(box(.19-.015*i,.012,.01),0xe3b64e,{at:[0,1.33-.07*i,.137+.004*(i%2)]})
      on('Pelvis');add(cyl(.183,.187,.05,22,true),0xf0eee6,{at:[0,1.015,.0],scale:[1,1,.78]});add(box(.05,.045,.012),0xe3b64e,{at:[0,1.015,.147]})
    },
    topi(){on('Head');hat(cyl(.088,.112,.1,16),0xb8433e,-.02,{scale:[1,1,1.12],turn:[-.1,0,.07],shade:(x,y,z)=>.62+.5*(Math.sin(x*190)*Math.sin(y*230+z*190)>0?1:0)})},
    kalotopi(){on('Head');hat(cyl(.092,.113,.095,16),0x17161a,-.02,{scale:[1,1,1.12],turn:[-.08,0,0]})},
    patuka(){on('Pelvis');add(cyl(.178,.186,.13,20,true),0xf1ece0,{at:[0,1.02,.0],scale:[1,1,.8],shade:(x,y)=>.86+.14*Math.sin(y*150)});add(box(.06,.24,.02),0xe9e2d2,{at:[.12,.92,.13],turn:[.05,0,.1]})},
    dhime(){on('Spine1','drum');drum(.21,.27,0xa3262a)},
    snare(){on('Spine1','drum');add(cyl(.17,.17,.16,18),0xd8d9dc,{at:[0,.98,.32],turn:[.15,0,0]});for(const y of [.905,1.055])add(cyl(.178,.178,.022,18),0xa01c24,{at:[0,y,.32],turn:[.15,0,0]});add(cyl(.165,.165,.006,18),0xf2efe6,{at:[0,1.066,.332],turn:[.15,0,0]})},
    bassdrum(){on('Spine1','drum');drum(.33,.16,0xf0ece2)},
    trumpet(){on('Spine2','horn');add(cyl(.011,.011,.42,8),0xd9a441,{at:[-.01,1.485,.33],turn:[Math.PI/2-.05,0,0]});add(lathe([[.012,0],[.018,.08],[.035,.13],[.07,.165],[.074,.168]],16),0xe2b04c,{at:[-.01,1.475,.53],turn:[Math.PI/2-.05,0,0]});add(tube([[-.01,1.48,.44],[-.01,1.4,.42],[-.01,1.38,.3],[-.01,1.4,.2],[-.01,1.47,.2]],.01,6,20),0xd9a441);for(const z of [.27,.3,.33])add(cyl(.011,.011,.1,8),0xe8c06a,{at:[-.01,1.45,z]})},
    tuba(){on('Spine2','tuba');add(lathe([[.03,0],[.05,.16],[.075,.3],[.15,.42],[.21,.47],[.215,.475]],20),0xdaa643,{at:[.1,1.24,.26],turn:[.12,0,-.12]});add(tube([[.1,1.25,.25],[.1,.92,.25],[0,.84,.27],[-.1,.92,.26],[-.08,1.2,.25],[0,1.38,.2],[0,1.49,.17]],.032,8,26),0xd29d3b);add(tube([[.05,1.2,.3],[.05,1.0,.3],[-.04,.98,.3],[-.04,1.2,.3]],.018,6,16),0xe3b558)},
    cymbals(){for(const [b,s] of [['L_Hand',1],['R_Hand',-1]]){on(b,'cymbal');const x=s*.05;add(lathe([[.0,.03],[.04,.026],[.05,.008],[.145,0]],20),0xd8a94a,{at:[x*.62,1.18,.36],turn:[0,0,s*Math.PI/2]})}},
    stick(){on('R_Hand','drum');add(cyl(.009,.013,.34,6),0xc9a36a,{at:[-.2,1.05,.3],turn:[.5,0,1.1]})},
    marigold(){on('Spine2');const pts=[[.07,1.5,.0],[.125,1.4,.09],[.1,1.22,.158],[0,1.09,.178],[-.1,1.22,.158],[-.125,1.4,.09],[-.07,1.5,0],[0,1.52,-.09]];add(tube(pts,.027,7,46,true),0xf08a12,{shade:(x,y,z)=>.75+.35*Math.sin(y*160+x*140)})},
    // The groom's garland of dubo grass.
    dubo(){on('Spine2');const pts=[[.07,1.5,.0],[.13,1.38,.1],[.1,1.12,.165],[0,.96,.185],[-.1,1.12,.165],[-.13,1.38,.1],[-.07,1.5,0],[0,1.52,-.09]];add(tube(pts,.034,7,46,true),0x3f7a2c,{shade:(x,y,z)=>.7+.45*Math.sin(y*210+x*180)});add(ball(.045,10),0xe8c23c,{at:[0,.94,.19]})},
    chhata(){on('Spine2','lift');add(cyl(.013,.013,1.35,8),0xd1a13c,{at:[.1,1.85,.24]});add(lathe([[.0,.24],[.2,.2],[.45,.08],[.62,-.04],[.62,-.16]],22),0xa8142a,{at:[.1,2.3,.24]});add(ring(.615,.018,26),0xe6b84e,{at:[.1,2.27,.24],turn:[Math.PI/2,0,0]});add(lathe([[.0,.16],[.03,.1],[.05,.03],[.02,0]],10),0xe6b84e,{at:[.1,2.53,.24]})},
    khata(){on('Spine2');for(const s of [-1,1])add(tube([[0,1.52,-.09],[s*.09,1.5,-.02],[s*.11,1.36,.12],[s*.09,1.1,.165],[s*.09,.9,.165]],.022,6,22),0xf6f3e8)},
    tika(){on('Head','stand');hat(ball(.02,8),0xb3121c,-.075,{at:[0,0,.098],scale:[1.1,1,.4]});hat(tube([[0,0,0],[.012,.05,0],[.004,.1,.012]],.012,5,8),0xd9d26a,-.1,{at:[.082,0,.0]})},
    // Majipa Lakhe: red demon face, bulging eyes, tusks, a crown and long tangled hair.
    lakhe(){
      on('Head','stand');const y=crown-.13,face=[hx,y,hz+.05]
      add(ball(.165,18),0xb01518,{at:face,scale:[1,1.12,.95]})
      for(const s of [-1,1]){
        add(ball(.046,12),0xf6efdc,{at:[hx+s*.066,y+.045,hz+.176]});add(ball(.02,8),0x0e0b0a,{at:[hx+s*.066,y+.043,hz+.214]});add(tube([[-.045,0,0],[0,.032,.02],[.05,.022,.0]],.014,6,10),0x161010,{at:[hx+s*.068,y+.092,hz+.17]})
        add(cyl(.002,.014,.075,7),0xf7f1e0,{at:[hx+s*.05,y-.05,hz+.2],turn:[.3,0,0]});add(cyl(.002,.012,.05,7),0xf7f1e0,{at:[hx+s*.022,y-.078,hz+.206],turn:[Math.PI,0,0]});add(ring(.045,.012,14),0xe4b445,{at:[hx+s*.172,y-.03,hz+.03],turn:[0,Math.PI/2,0]})
      }
      add(ball(.034,10),0xc21c1c,{at:[hx,y+.005,hz+.215],scale:[1.1,.9,1]});add(ball(.07,12),0x5b0a0c,{at:[hx,y-.068,hz+.175],scale:[1,.42,.4]});add(ball(.02,8),0xf0c14a,{at:[hx,y+.115,hz+.19]})
      for(let i=-2;i<=2;i++)add(ball(.027,8),i%2?0xe9bd4d:0xf4efe2,{at:[hx+i*.05,y+.165-.012*Math.abs(i),hz+.135-.012*Math.abs(i)]})
      for(let i=0;i<26;i++){const a=(i/25-.5)*4.4+Math.PI,s=Math.sin(a),z=Math.cos(a),l=.5+.16*Math.sin(i*7.3);add(tube([[s*.07,y+.17,z*.07+.01],[s*.17,y+.1,z*.17],[s*.215,y-.2,z*.21-.01],[s*(.2+.04*Math.sin(i*3)),y-l,z*.2-.03]].map(p=>[p[0]+hx,p[1],p[2]+hz]),.02,5,12),i%3?0x6e1210:0x4a0c0c)}
    },
    lakheskirt(){skirt([[1.06,.185,.15],[.98,.23,.2],[.78,.33,.3],[.56,.42,.39],[.42,.46,.43],[.38,.465,.435]],0x1f5a3a,{trim:0xd8a33a,folds:13,fold:.03});on('Pelvis');add(cyl(.19,.195,.06,22,true),0xe0ad3f,{at:[0,1.05,0],scale:[1,1,.82]});for(let i=0;i<14;i++)add(ball(.02,7),0xe0b04a,{at:[.2*Math.sin(TAU*i/14),1.0,.17*Math.cos(TAU*i/14)]})},
    // The Sherpa and Tamang bakhu, with a married woman's striped apron as its own part.
    bakhu(){skirt([[1.08,.18,.142],[1.02,.19,.152],[.8,.225,.19],[.5,.245,.215],[.18,.262,.232],[.13,.262,.232]],0x45202c,{trim:0x8b5a2b,folds:7});on('Pelvis');add(cyl(.186,.192,.07,20,true),0xc2387a,{at:[0,1.05,0],scale:[1,1,.8]})},
    pangden(){const cs=[0xc43b3b,0x2d7a4f,0xe0a02f,0x2b5aa0,0xb43f86,0x3aa0a0];on(['Pelvis','L_Thigh','R_Thigh'],'stand',(x,y)=>{const d=Math.min(1,Math.max(0,(.92*size-y)/(.34*size)))*.82;return [1-d,d*.5,d*.5]});for(let i=0;i<18;i++)add(box(.27,.043,.012),cs[i%6],{at:[0,1.0-.043*i,.168+.0042*i]})},
    furhat(){on('Head');hat(cyl(.13,.122,.075,16),0x6a4327,-.05,{scale:[1,1,1.12],shade:(x,y,z)=>.75+.35*Math.sin(x*150+y*90)*Math.sin(z*170)});hat(ball(.105,14),0xb98c33,-.015,{scale:[1,.62,1.1]})},
    sadhu(){
      on('Head');hat(ball(.112,14),0x3b2a1c,-.01,{scale:[1,.55,1.1]});for(let i=0;i<4;i++)hat(ring(.062-.009*i,.026,14),i%2?0x4a3523:0x3b2a1c,.035+.034*i,{turn:[Math.PI/2+.12*i,0,0]})
      for(let i=0;i<9;i++){const a=(i/8-.5)*2.6+Math.PI;add(tube([[hx+.09*Math.sin(a),crown-.05,hz+.09*Math.cos(a)],[hx+.12*Math.sin(a),crown-.25,hz+.12*Math.cos(a)],[hx+.13*Math.sin(a),crown-.52,hz+.13*Math.cos(a)]],.013,5,8),0x44301f)}
      for(const w of [0,1,2])hat(box(.1-.012*w,.008,.006),0xe9e2d0,-.082-.014*w,{at:[0,0,.104-.001*w]})
      add(tube([[hx-.055,crown-.2,hz+.09],[hx,crown-.31,hz+.14],[hx+.055,crown-.2,hz+.09]],.03,6,10),0x51402f)
      on('Spine2');add(tube([[.07,1.49,.02],[.11,1.38,.12],[.05,1.2,.17],[-.05,1.2,.17],[-.11,1.38,.12],[-.07,1.49,.02],[0,1.52,-.08]],.016,6,44,true),0x5a2f1a,{shade:(x,y)=>.6+.5*Math.sin(y*260+x*200)})
    },
    trishul(){on('Spine2','stand');add(cyl(.013,.013,2,8),0x5b4631,{at:[-.36,1.0,.2]});add(cyl(.004,.013,.22,7),0xb9a06a,{at:[-.36,2.1,.2]});add(tube([[-.45,2.17,.2],[-.45,2.05,.2],[-.36,1.99,.2],[-.27,2.05,.2],[-.27,2.17,.2]],.011,6,16),0xb9a06a);add(ball(.05,9),0xd9671c,{at:[-.36,1.9,.2],scale:[1,1.2,1]})},
    // The Buddhist flag: blue, yellow, red, white, orange and all of them once more in the fly.
    bouddha(){
      on('Spine2','lift');add(cyl(.013,.013,1.7,8),0xb58b52,{at:[.1,1.9,.24]});const cs=[0x2a4fa8,0xf2c92e,0xc02026,0xf5f3ea,0xe8792a]
      for(let i=0;i<5;i++)add(box(.12,.5,.008),cs[i],{at:[.18+.12*i,2.47,.24+.02*Math.sin(i*1.3)]});for(let i=0;i<5;i++)add(box(.12,.1,.008),cs[i],{at:[.78,2.67-.1*i,.225]})
    },
    lungta(){on('Spine2','lift');add(cyl(.013,.013,1.9,8),0xb58b52,{at:[.1,2.0,.24]});[0x2f62b5,0xf1efe6,0xc3282d,0x2f8a4a,0xe8bd2f].forEach((k,i)=>add(box(.34,.2,.008),k,{at:[.29,2.84-.21*i,.24+.012*Math.sin(i)]}))},
    thali(){on('Spine2','carry');add(cyl(.17,.15,.022,20),0xc58a3e,{at:[0,1.09,.37]});add(ball(.03,8),0xb01020,{at:[.07,1.11,.36],scale:[1,.6,1]});add(ball(.035,8),0xf39a1c,{at:[-.06,1.115,.41],scale:[1,.7,1]});add(ball(.03,8),0xe8e2c8,{at:[-.04,1.112,.32],scale:[1.2,.5,1]});add(lathe([[.0,0],[.03,.004],[.034,.02]],10),0xd9a24a,{at:[.03,1.1,.42]})},
    gagri(){on('Spine2','carry');add(lathe([[.0,0],[.09,.01],[.145,.09],[.14,.17],[.07,.25],[.055,.28],[.085,.31]],18),0xb0672f,{at:[0,.97,.38]})},
    gallon(){on('Spine2','carry');add(box(.3,.34,.2),0x2f77b8,{at:[0,1.02,.38]});add(cyl(.028,.028,.04,8),0xd9dee2,{at:[.1,1.21,.38]});add(tube([[-.09,1.19,.38],[-.06,1.25,.38],[.02,1.25,.38],[.05,1.19,.38]],.012,5,12),0x2a69a4)},
    bricks(){on('Spine2','carry');for(let i=0;i<4;i++)for(const s of [-1,1])add(box(.22,.054,.105),i%2?0xa34b34:0xb4573b,{at:[s*.115,1.06+.057*i,.38+.01*s]})},
    bat(){on('R_Hand','bat');add(cyl(.016,.016,.26,8),0x3b3b44,{at:[-.14,.8,.34],turn:[.35,0,.1]});add(box(.1,.5,.035),0xdcc08e,{at:[-.17,.44,.22],turn:[.35,0,.1]})},
    spool(){on('L_Hand','kite');add(cyl(.045,.045,.13,12),0xd8456a,{at:[.09,1.18,.4],turn:[0,0,Math.PI/2]});add(cyl(.011,.011,.34,7),0xc9a36a,{at:[.09,1.18,.4],turn:[0,0,Math.PI/2]})},
    pichkari(){on('Spine2','carry');add(cyl(.03,.03,.5,10),0xe0459a,{at:[0,1.09,.5],turn:[Math.PI/2,0,0]});add(cyl(.012,.02,.1,8),0xf2d23a,{at:[0,1.09,.79],turn:[Math.PI/2,0,0]})},
    plasticcap(){on('Head');hat(cyl(.06,.115,.1,14),0xd63384,.0,{scale:[1,1,1.1]})},
    dungchen(){on('Spine2','horn');add(cyl(.018,.05,1.7,12),0xc98f3c,{at:[0,1.02,1.12],turn:[2.02,0,0]});for(const [y,z] of [[1.27,.6],[1.02,1.12],[.77,1.62]])add(cyl(.05,.055,.05,12),0xd9dadd,{at:[0,y,z],turn:[2.02,0,0]});add(cyl(.05,.13,.2,14),0xd8a045,{at:[0,.62,1.98],turn:[2.02,0,0]})},
    veil(){on('Head');hat(new T.SphereGeometry(.135,18,10,0,TAU,0,1.75),0xb5122a,-.105,{scale:[1,1.02,1.12],turn:[-.42,0,0],shade:(x,y,z)=>.8+.2*Math.sin(x*60)});on('Spine2');add(cyl(.12,.2,.34,18,true),0xb5122a,{at:[0,1.42,-.05],scale:[1,1,.82]})}
  }
  make[name]?.()
  if(!pos.length)throw Error('No costume '+name)
  const g=new T.BufferGeometry()
  for(const [k,a,s] of [['position',pos,3],['normal',nor,3],['color',col,3],['skinIndex',idx,4],['skinWeight',wei,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,s))
  return g
}
