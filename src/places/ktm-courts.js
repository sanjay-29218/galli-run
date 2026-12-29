// Each group is built independently, in small batches, near the visitor.
// No collision surfaces. Doorways, mapped lanes and stairs stay open.
import {frame,craft,pi,signs,brass,copper,iron,wood,red} from './ktm-craft.js'
import {annapurnaDetails} from './ktm-annapurna.js'
import {vendor,furniture} from './ktm-market.js'

export function courts(statue,index,furnish){
  const sites=[]
  function site(x,z,a,radius,make,near=47,f=frame(x,z,a)){
    function* steps(b){yield* make(craft(b,f),f,b)}
    function draw(b){for(const _ of steps(b)){}}
    draw.steps=steps
    const p={at:[x,z],decor:true,radius,near,far:0,draw}
    sites.push(p)
    return (u,v,type,seat,level=.055,turn=0)=>{
      const [x,z]=f(u,v)
      ;(p.visitors??=[]).push({x,z,type,yaw:a+pi+turn,level,seat})
    }
  }
  function shop(x,z,a,kind,tint){
    const guest=site(x,z,a,1.8,function*(_,f,b){yield* vendor(b,f,statue,kind,tint)},34)
    guest(.46,-.82,'sort',undefined,.002)
  }

  // The east stair of Maju Dega interrupts all nine courses.
  for(let k=0;k<4;k++){
    const a=.294+(k-1)*pi/2
    // This plinth is a surveyed quadrilateral. A rigid rotation leaves
    // a gap up to 18 cm under the lowest course on the south face.
    const surface=(u,v)=>{
      const [x,z]=[[v,-u],[u,v],[-v,u],[-u,-v]][k]
      const l=.5+x/22.4,t=.5+z/22.4
      return [-286.1+21.3*l+t*(-6.7+.2*l),178.6+6.4*l+21.2*t]
    }
    surface.a=a
    site(-278.75,192.4,a,16,function*({wear,perch,swag,box,fringe,panel},f,b){
      for(let j=0;j<9;j++){
        const z=11.2-.7*j,y=.8*j
        for(const s of signs){
          const u=s*(z-1.66)
          wear(u,z+.012,3.09,y,.43,7)
          if((j+k)%3===1)panel(u+.43,z+.015,1.02,y+.46,.166,0xffceae,59,.59,.089)
          if(j<2&&s>0&&k<2)perch(3.6+j*.38,z-.199,y+.8,j)
        }
      }
      yield
      fringe(0,7.716,15.34,12.49,.293,.19,62)
      yield
      // Tufts take root in joints a course up from the tile ends.
      // The first slope rises .307 m for every metre behind the drip.
      for(let j=0;j<6;j++){
        const u=5.9*Math.sin(k*17+j*3.6),v=7.37-.136*Math.cos(j)
        for(let i=0;i<17;i++){
          const x=u+.185*Math.sin(i*7),z=v+.08*Math.cos(i*3)
          const h=12.576+.307*(7.68-z),w=.029+.009*Math.sin(12*i)
          const tip=f(x+.117*Math.sin(11*i),z+.076*Math.cos(5*i))
          const blade=i%2?0x728447:0xb4a45d
          b.vert(f(x-w,z),h,blade,50,0,0)
          b.vert(f(x+w,z),h,blade,50,1,0)
          b.vert(tip,h+.198+.096*Math.cos(j+i),blade,50,.5,1)
        }
      }
      for(const s of signs)perch(s*(3.18+.413*k),7.44,12.686,k)
      yield
      if(k===0||k===1){
        swag(0,5.075,1.96,10.06,.47)
        for(const s of signs){
          box(s*.97,5.038,.162,.105,8.34,.47,red,50)
          b.beam(f(s*2.23,4.97),f(s*2.71,7.13),11.3,12.91,.19,wood,27)
          yield
          statue(b,'vishnu',f(s*2.32,5.38),11.32,a,.631,wood,27,2,true)
        }
      }
    },41,surface)
  }
  site(-317.7,228.975,.198-pi/2,17,function*({bell,swag,box,perch,stones,lamps},f,b){
    for(let j=0;j<6;j++)stones(0,10.71*(1.005-j*.02)+.031,20-j*.42,1.16*(j+1)/6,15)
    yield
    for(const s of signs){
      const x=s*4.36
      box(x,8.76,5.09,.16,2.22,.067,iron,56)
      for(let i=0;i<12;i++)box(s*(2.1+i*.421),8.768,.035,.035,1.321,.93,iron,56)
      swag(x,8.84,4.34,5.22,.74)
      bell(s*2.21,8.74,5.39,1.16)
      yield
      lamps(x,8.76,2.287,5)
      perch(s*5.07,10.59,1.16/6,2)
      yield
    }
    for(let k=0;k<4;k++){
      const p=frame(...f(0,0),f.a+k*pi/2),r=k%2?11.81:11.6
      craft(b,p).fringe(0,r,23.17,5.832,.315,.298,88)
      yield
    }
  })
  shop(-304.5,224.1,-1.34,'flower',0)
  shop(-281.8,205.18,.3,'corn',3)

  const west=site(-245.9,217,1.76,14,function*({plaque},f,b){
    const {chain,bench,drain,bin}=furniture(b,f)
    chain(-10.5,0,5);yield
    chain(3.3,0,5);yield
    drain(-9,-.41,8);yield
    drain(3,-.41,8);yield
    bench(5.36,1.12);bench(8.23,1.12);bin(10,1.06)
    plaque(-6.2,.42,0)
    yield
    // Downpipes follow the portico returns, jog over the cornice and
    // turn out again to clear the square pedestal at street level.
    const wall=frame(-239.6,219.85,1.765),{line,box,pot}=craft(b,wall)
    for(const s of signs){
      const x=s*8.44
      line(x,-.22,13.69,x,.043,13.34,.138,iron)
      b.drum(...wall(x,.043),5.77,.078,7.57,iron,56,.078,10)
      line(x,.043,5.85,x,.838,5.315,.138,iron)
      b.drum(...wall(x,.838),.342,.078,4.973,iron,56,.078,10)
      line(x,.838,.413,x,1.031,.216,.138,iron)
      for(const y of [1.16,3.29,5.11,6.14,9.31,12.29]){
        const z=y<5.4?.838:.043
        box(x,z-.139,.098,.328,y,.054,iron,56)
        pot(x,z,y-.024,.091,.105,copper,56,8)
      }
      yield
    }
  })
  west(5.4,1.21,'phone',.424);west(7.75,1.21,'tea',.424)
  shop(-250.4,211,1.73,'fruit',1)
  shop(-250.9,214,1.64,'cloth',0)
  const south=site(-221.8,233.91,.1873,19,function*({plaque},f,b){
    const {chain,bench,bin,drain}=furniture(b,f)
    chain(-15,0,5);yield
    chain(3,0,6);yield
    bench(5,1.025);bench(8,1.025)
    bin(10.1,1.08);plaque(-11,1.21,0)
    yield
    drain(-14,.419,8);yield
    drain(3,.419,11)
  })
  south(5.42,1.121,'read',.424)
  shop(-214,241.7,.23,'brass',0)
  shop(-211,242,.12,'cloth',3)

  site(-188.1,141.35,.213,5,function*({arch,box,ball,swag,lamps,chest,wear,fringe}){
    arch(0,.19,3.83,2.36,2.14)
    for(let i=1;i<18;i++){
      const t=i*pi/18
      ball(2.44*Math.cos(t),.225,3.83+2.21*Math.sin(t),.063,.062,.042,0xffe3a7)
    }
    yield
    box(0,2.416,4.5,.344,.732,.115,iron,56)
    box(0,2.389,4.64,.06,1.606,.056,brass,56)
    for(const s of signs){
      swag(s*1.131,2.44,2.19,1.67,.347)
      fringe(s*1.69,2.419,.68,1.6,.553,0,7)
      lamps(s*1.068,2.477,.847,7)
      yield
    }
    chest(2.21,1.89,.59)
    wear(0,2.764,5.49,.02,.32,19)
  })
  site(-263.3,193.52,.347,4,function*({swag,bell},f,b){
    for(let i=1;i<4;i++){
      const g=frame(...f(0,0),f.a+i*pi/2)
      const {arch,panel,box,wear,grille}=craft(b,g)
      for(const s of signs){
        const x=i===2?0:s*.635
        panel(x,1.754,.749,.759,.918,0x563f33,29)
        arch(x,1.797,1.72,.354,.527)
        grille(x,1.806,.803,.74,.87)
        box(x,1.768,1.031,.244,.644,.141,0xb89e87,53)
        panel(x,1.81,.099,1.196,.26,red)
        if(i===2)break
      }
      wear(0,1.96,3.53,0,.17)
      yield
    }
    swag(0,2.09,1.884,2.874,.404);bell(0,2.05,2.986,.673)
  })
  site(-247.4,175.9,.342,9,function*({arch,swag,grille,fringe,lamps,box}){
    for(let i=-2;i<=2;i++){
      arch(2.04*i,3.531,4.102,.78,.63,copper)
      if(i)grille(2.04*i,3.445,1.79,1.68,2.15)
      yield
    }
    fringe(0,5.11,15.66,7.532,.23,.171)
    yield
    swag(0,3.636,1.976,4.12,.414)
    box(0,3.646,2.15,.203,1.681,.141,wood)
    lamps(0,3.646,1.822,7)
  })
  site(-250.35,250.44,pi+.181,18,function*({swag,arch,box,lamps,panel,wear,plaque,bell},f,b){
    arch(0,12.969,3.232,1.32,.84)
    yield
    swag(0,12.948,2.86,3.165,.4)
    statue(b,'mask',f(0,12.96),3.802,f.a,.483,brass,56,2,true)
    yield
    for(const s of signs){
      const x=s*1.606
      box(x,12.754,.136,.116,.091,3.2,copper,32)
      box(x,12.846,.197,.166,1.997,.535,red,50)
      bell(s*1.32,12.977,3.11,.58)
      wear(s*5.19,12.436,6.4,.073,.614,21)
      panel(s*5.9,12.47,1.109,.51,.417,0xeab797,59)
      box(s*3.092,12.673,.848,.394,.002,.375,wood)
      lamps(s*3.092,12.673,.377,3)
      yield
    }
    plaque(4.57,13.13,0)
  })
  site(-189.04,229.05,.154,18,function*({grille,panel,wear,box,fringe,plaque}){
    for(const x of [-4,0,4,7.79,11.09,14.39]){
      const z=x>5?5.63:5.67,y=x>5?3.54:3.74
      grille(x,z+.247,y+.19,1.226,1.16)
      box(x,z+.23,1.56,.181,y-.177,.079,0xc4af96,53)
      wear(x,z+.02,2.83,.31,.38,12)
      panel(x+.3,z+.028,1.21,.721,.33,0xeabd97,59,.61,.15)
      if(x!==14.39)yield
    }
    fringe(0,7.78,16.34,10.417,.26,.33)
    plaque(-3.17,6.47,0)
  })
  site(-197.14,188.27,1.766,9,function*({arch,bell,swag,box,plaque,wear}){
    arch(0,4.019,3.558,1.986,.861)
    for(const s of signs){
      swag(s*1.058,4.09,2.031,3.53,.49)
      bell(s*1.461,4.067,3.576,.873)
      box(s*2.082,4.094,.234,.112,2.413,1.19,red,50)
      wear(s*3.43,3.319,2.45,0,.7)
      yield
    }
    plaque(5.26,4.071,.078)
  })
  const jagan=site(-175.56,149.975,.191,11,function*({arch,swag,box,lamps,stones,wear,perch}){
    for(let j=0;j<4;j++){
      const z=7.17-j*.41
      stones(0,z+.021,2*z,.245+.182*j,16)
      wear(0,z+.065,2*z,.09+.182*j,.091,20)
    }
    yield
    for(const s of signs){
      arch(s*2.13,4.647,2.829,.658,.566,copper)
      box(s*2.13,4.753,1.65,.324,.791,.223,iron,56)
      lamps(s*2.13,4.753,1.014,5)
      perch(s*4.73,5.84,.791,1)
      yield
    }
    swag(0,4.698,2.436,3.628,.487)
  })
  jagan(3,6.333,'phone',.364,.245);jagan(-3.31,6.333,'read',.364,.245)
  const column=site(-192.33,150.06,.192,4,function*({perch},f,b){
    for(let i=0;i<4;i++){
      const {box,panel,wear,stones}=craft(b,frame(...f(0,0),f.a+i*pi/2))
      stones(0,1.834,3.6,.19,6);stones(0,1.531,3,.38,5)
      wear(0,.932,1.8,.38,.38)
      box(0,.927,1.182,.057,.573,.526,iron,53)
      for(let j=0;j<7;j++)panel(0,.961,.95-j%3*.12,.619+j*.063,.027,brass,28,6)
    }
    yield
    for(let i=0;i<4;i++)perch(i*.336-1.046,1.32,.38,i)
  })
  column(.55,1.473,'tea',.325)
  // Trailokya Mohan and Gopinath. The galleries and their doorsteps have
  // different dimensions even though the roofs use the same construction.
  for(const [x,z,a,w,d,y,n] of [[-268.1,171.65,.362,12.41,12.69,3.25,8],[-167,134.15,.217,10.24,10.35,1.79,5]]){
    site(x,z,a,10,function*({fringe,swag,lamps,box,stones,wear,panel}){
      const j=d*.96*.546/2
      for(let i=0;i<n;i++){
        const r=.976-.29*i/n
        stones(0,d*r/2+.027,w*r,y*(i+1)/n,9)
      }
      wear(0,d*.488+.03,w*.974,.012,.21,22)
      fringe(0,d*.48+.044,w*.96,y+3.014,.209,.13,44)
      yield
      for(const s of signs){
        swag(s*w*.122,j*1.198,w*.227,y+2.77,.356)
        box(s*1.02,j+.29,.93,.31,y,.24,wood)
        lamps(s*1.02,j+.29,y+.24,3)
        panel(s*1.12,j+.062,.081,y+1.55,.31,red)
      }
    })
  }
  site(-227.26,158.08,.374,6,function*({box,swag,stones,fringe,wear,panel}){
    fringe(0,2.302,7.56,4.53,.204,.125,32)
    box(0,.651,5.53,.092,4.114,.16,copper,28)
    for(const s of signs){
      box(1.91*s,.554,.782,.163,2.635,.214,red,50)
      box(1.91*s,.562,.79,.173,2.714,.057,brass,56)
      panel(1.91*s,.531,.089,1.663,.341,red)
      swag(1.023*s,.702,1.726,4.175,.318)
      wear(1.91*s,.529,.72,.984,.28)
    }
    stones(0,3.58,7.722,.981,10)
  })
  // Taleju's long metal strips fold over the hips. Small punched tabs
  // follow the rise at the outer corners rather than a horizontal datum.
  site(-102.7,121.7,.221,20,function*(_,f,b){
    for(let j=0;j<4;j++){
      const g=frame(...f(0,0),f.a+j*pi/2)
      const {fringe,line,panel,box}=craft(b,g)
      fringe(0,11.681,23.25,19.64,.25,.39,84)
      for(const s of signs){
        const x=4.51*s
        line(x,7.43,26.49,x,11.81,20.04,.088,brass)
        box(x,11.815,.214,.076,18.21,1.89,brass,32)
        panel(x,11.872,.089,18.224,1.821,0x796c42,28,1,8)
      }
      yield
    }
  },72)
  // Annapurna and the vegetable traders of Asan.
  annapurnaDetails(site)
  shop(314.04,-153.36,2.78,'fruit',0)
  shop(315.82,-155.24,3.19,'flower',1)
  shop(318.66,-147.46,-.4,'fruit',3)
  site(314,-151.1,pi/2,4,function*(_,f,b){
    const {drain,bin}=furniture(b,f)
    drain(-2.64,1.61,6);bin(2.75,1.52)
  })
  // Indra Chowk. The ends of the shop canopy carry the festival horns.
  site(42.1,-.4,-1.174,11,function*({line,swag,fringe,panel,lamps,box},f,b){
    fringe(0,4.73,13.94,2.6,.204,0,84)
    panel(0,4.381,12.13,3.28,.074,0x477567,56)
    for(const s of signs){
      for(let i=0;i<3;i++)swag(s*(1.12+2.224*i),4.775,2.198,2.56,.289)
      lamps(s*2.433,4.276,3.855,6)
      box(s*4.82,4.25,.043,.074,3.371,1.166,iron,56)
      yield
      for(let i=0;i<16;i++){
        const rim=(j,r,z)=>[f(s*4.82+r*Math.cos(j*pi/8),z),4.46+r*Math.sin(j*pi/8)]
        b.quad([rim(i,.086,4.237),rim(i+1,.086,4.237),rim(i+1,.246,4.74),rim(i,.246,4.74)],0xcac5ac,56)
        b.quad([rim(i,.246,4.74),rim(i+1,.246,4.74),rim(i+1,.04,4.38),rim(i,.04,4.38)],0x746e62,56)
      }
      yield
    }
    for(let i=-10;i<10;i++){
      const h=t=>4.026+.89*(t/10)**2
      line(.784*i,3.24,h(i),.784*(i+1),3.24,h(i+1),.023,iron)
    }
  })
  const indra=frame(42.1,-.4,-1.174)
  for(const [x,kind,t] of [[-5.65,'cloth',0],[-2.69,'flower',2],[2.59,'brass',3],[5.67,'cloth',1]])
    shop(...indra(x,4.55),indra.a,kind,t)

  site(120.085,-74.655,.297-pi/2,8,function*(_,f,b){
    for(let j=0;j<4;j++){
      const {arch,swag,stones,wear,box,lamps,bell}=craft(b,frame(...f(0,0),f.a+j*pi/2))
      arch(0,4.69,3.23,1.377,.74)
      swag(0,4.799,2.86,3.17,.38)
      stones(0,5.645,11.13,.26,11)
      wear(0,4.454,8.73,.621,.195,23)
      yield
      if(j%2===0)for(const s of signs){
        box(s*2.65,4.739,1.624,.265,.62,.192,iron,56)
        lamps(s*2.65,4.749,.812,5)
        bell(s*1.516,4.716,3.201,.631)
        yield
      }
      yield
    }
  })
  site(74.59,-392.49,.14-pi/2,16,function*({wear,stones,lamps,swag,box,perch,panel}){
    for(let i=0;i<11;i++){
      const y=.081+(2.15-.081)*(i+1)/11
      stones(0,12.941-i*.32,2.244,y,3)
    }
    for(const s of signs){
      wear(s*5.475,9.99,7.7,.081,.716,17)
      panel(s*4.465,9.998,1.34,.697,.331,0xdc9c7d,59,.68,.18)
      box(s*1.467,8.085,1.52,.36,2.15,.22,iron,56)
      lamps(s*1.467,8.085,2.37,5)
      yield
      for(let i=0;i<4;i++){perch(s*(3.14+.421*i),9.746,1.36,i);if(i===1)yield}
      yield
    }
    swag(0,7.992,2.11,4.69,.441)
  })
  const nara=site(-173.38,-190.12,-1.297,9,function*(_,f,b){
    for(let i=0;i<4;i++){
      const {arch,swag,bell,fringe,wear,grille,box,lamps,chest,stones}=craft(b,frame(...f(0,0),f.a+i*pi/2))
      fringe(0,5.925,11.78,3.874,.223,.387,58)
      yield
      for(const s of signs){
        grille(s*3.34,4.434,.76,1.38,1.145)
        arch(s*3.34,4.454,3.014,.661,.41,copper)
        swag(s*2.51,4.512,1.646,3.502,.59)
        bell(s*2.49,4.591,3.689,.893)
        if(i===0){
          yield
          box(s*2.815,4.71,1.228,.31,.46,.387,copper,56)
          lamps(s*2.815,4.71,.847,4)
        }
        yield
      }
      if(i===0){
        chest(-3.894,4.798,.46)
        swag(0,4.758,2.103,3.088,.41)
        stones(0,5.616,10.85,.23,15)
        wear(0,5.638,10.72,0,.15,26)
      }
    }
  })
  nara(4.54,5.193,'tea',.405)

  // Thamel. Woven lamps are hung below both ends of the gallery.
  site(186.54,-986,.282,15,function*({line,box,ball,pot},f,b){
    for(const [z,x,w] of [[8.25,.65,6.16],[-9.12,-.1,5.84]]){
      for(const s of signs){
        const v=z+s*.974
        box(x,v,w,.129,4.819,.135,wood,27)
        box(x,v,w,.109,5.408,.094,0xbf855e,28)
        for(let i=-3;i<=3;i++){
          const u=x+i*.688,h=4.163+.156*(i%2)
          box(u,v,.024,.024,h,4.83-h,iron,56)
          ball(u,v,h,.154,.196,.148,i%2?0xff9343:0xffcf78,89,10)
          for(const k of signs)pot(u,v,h+.151*k,.111,.046,wood,30)
          box(u,v,.04,.039,h-.335,.196,red,50)
          yield
        }
        for(const t of signs){
          line(x+t*w*.44,v,3.157,x+t*w*.29,v,4.781,.149,wood,27)
          box(x+t*w*.443,v,.23,.26,2.99,1.98,wood,30)
          box(x+t*w*.44,v,.334,.346,3.303,.22,brass,28)
        }
      }
    }
  })
  shop(375.67,-1188.86,1.606,'brass',0)
  shop(375.47,-1181.36,1.616,'cloth',3)
  shop(367.18,-1192.81,.044,'cloth',2)
  site(365,-1181,.067,17,function*({line,box,ball,pot},f,b){
    const {bin,drain}=furniture(b,f)
    drain(-2.3,-6.311,5);bin(-2.61,-.15)
    yield
    for(let j=0;j<3;j++){
      const u=i=>i*(i>0?1.655:.963),t=i=>-3.51-j*.59+.065*i,h=i=>5.45+j*.301+.016*i*i
      for(let i=-8;i<8;i++){
        if(!i)yield
        line(u(i),t(i),h(i),u(i+1),t(i+1),h(i+1),.026,iron)
        if(!j&&i%2){
          box(u(i),t(i),.029,.034,h(i)-.23,.23,iron,56)
          pot(u(i),t(i),h(i)-.268,.067,.092,copper)
          ball(u(i),t(i),h(i)-.332,.088,.109,.088,0xffdda8,89)
        }
      }
      yield
    }
  })
  // Use the normal rideable fleet so a parked machine can be borrowed.
  // Leave room for a rider, the mapped lane, and any existing street props.
  if(furnish)for(const [x,z,a] of [[-244.8,218,.36],[-214,238,-.67],[375,-1184,2.83]]){
    const hit=index.nearest(x,z)
    if(hit&&hit.d<hit.lane.w/2+1.7||index.inside(x,z,1.6)||furnish.clutterHit(x,z,1.6)||index.level(x,z)>.1)continue
    furnish.park('moto',x,z,a)
  }
  return sites
}
